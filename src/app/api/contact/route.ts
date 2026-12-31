import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import { contactSchema } from '@/schemas/contact.schema';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { sendContactEmails, sendClubEmails, sendEditorialEmails } from '@/lib/contact-emails';
import { LINEAS_EDITORIALES } from '@/lib/editorial';

// Hostnames autorizados para Cloudflare Turnstile
const ALLOWED_HOSTNAMES = new Set([
  'carmenibanez.cl',
  'www.carmenibanez.cl',
  // localhost solo se acepta fuera de producción
  ...(process.env.NODE_ENV === 'production' ? [] : ['localhost', '127.0.0.1']),
]);

/**
 * Formulario de contacto: Turnstile + honeypot + rate limit 24h y envío directo por SMTP (respaldo mailto)
 * No almacena mensajes, salvo las historias de la editorial (tabla privada historias_editorial).
 */
export async function POST(req: NextRequest) {
  try {
    // 1. Obtener IP confiable priorizando cabeceras fijadas por Vercel (evita spoofing directo)
    const realIp = req.headers.get('x-real-ip')?.trim();
    const vercelIp = req.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim();
    const forwardedFor = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    const clientIp = realIp || vercelIp || forwardedFor || '127.0.0.1';
    const isProd = process.env.NODE_ENV === 'production';

    // 2. Extracción y parseo seguro del cuerpo JSON
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: 'Cuerpo de solicitud inválido o con formato erróneo.',
        },
        { status: 400 }
      );
    }

    // 2b. Inscripción al Club de Lectura: mismo flujo de seguridad, el mensaje lo fija el servidor
    const raw = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const isClub = raw.tipo === 'club';
    const clubLibro =
      typeof raw.libro === 'string' ? raw.libro.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 80) : '';
    if (isClub) {
      body = { ...raw, mensaje: `Inscripción al Club de Lectura de «${clubLibro || 'Giselle'}».` };
    }

    // 2c. «Cuéntanos tu historia»: la línea editorial solo se acepta si está en la lista
    const isEditorial = raw.tipo === 'editorial';
    const linea = LINEAS_EDITORIALES.find((l) => l === raw.linea) ?? null;

    // 3. Validación Zod en el servidor (SDD)
    const parseResult = contactSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          message: 'Por favor complete todos los campos requeridos con información válida.',
          errors: z.flattenError(parseResult.error).fieldErrors,
        },
        { status: 400 }
      );
    }

    const { nombre, correo, mensaje, turnstileToken, website_hp } = parseResult.data;

    // 4. Protección contra bots automatizados: Honeypot invisible
    if (website_hp && website_hp.length > 0) {
      console.warn(`[Contact API] Solicitud bloqueada silenciosamente por Honeypot desde IP hash.`);
      // No consume cuota de rate limit y simula respuesta positiva para desalentar reintentos
      return NextResponse.json({
        success: true,
        sent: true,
        message: 'Solicitud procesada.',
      });
    }

    // 5. Verificación de Cloudflare Turnstile contra el endpoint oficial Siteverify
    const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;

    if (turnstileSecret) {
      const verifyFormData = new FormData();
      verifyFormData.append('secret', turnstileSecret);
      verifyFormData.append('response', turnstileToken);
      verifyFormData.append('remoteip', clientIp);

      try {
        const turnstileResponse = await fetch(
          'https://challenges.cloudflare.com/turnstile/v0/siteverify',
          {
            method: 'POST',
            body: verifyFormData,
          }
        );

        const turnstileData = (await turnstileResponse.json().catch(() => ({}))) as {
          success?: boolean;
          hostname?: string;
          'error-codes'?: string[];
        };

        if (!turnstileData.success) {
          console.warn('[Contact API] Token Turnstile rechazado por Cloudflare:', {
            errorCodes: turnstileData['error-codes'],
          });
          return NextResponse.json(
            {
              success: false,
              message:
                'La verificación de seguridad de Cloudflare Turnstile ha fallado o ha expirado. Por favor, complete nuevamente el desafío.',
            },
            { status: 403 }
          );
        }

        // Validación de Hostname esperado
        if (turnstileData.hostname && !ALLOWED_HOSTNAMES.has(turnstileData.hostname.toLowerCase())) {
          console.warn('[Contact API] Hostname Turnstile no reconocido:', turnstileData.hostname);
          return NextResponse.json(
            {
              success: false,
              message: 'El origen de la verificación de seguridad no coincide con el dominio oficial.',
            },
            { status: 403 }
          );
        }
      } catch (err) {
        console.error('[Contact API] Error al conectar con Cloudflare Siteverify:', err);
        return NextResponse.json(
          {
            success: false,
            message:
              'No fue posible validar la verificación de seguridad en este momento. Por favor intente más tarde.',
          },
          { status: 502 }
        );
      }
    } else if (isProd) {
      console.error('[Contact API] TURNSTILE_SECRET_KEY faltante en producción.');
      return NextResponse.json(
        {
          success: false,
          message: 'Servicio de verificación temporalmente no disponible. Escríbenos a contacto@carmenibanez.cl.',
        },
        { status: 503 }
      );
    } else {
      console.warn(
        '[Contact API] TURNSTILE_SECRET_KEY no configurada en desarrollo local.'
      );
    }

    // 6. Generación de identificador protegido de IP mediante HMAC SHA-256 (sin almacenar IP en texto plano)
    const hmacSecret =
      process.env.CONTACT_RATE_LIMIT_SECRET ||
      process.env.TURNSTILE_SECRET_KEY ||
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      (!isProd ? 'carmenibanez-dev-rate-limit-salt' : '');

    if (!hmacSecret) {
      return NextResponse.json(
        {
          success: false,
          message: 'Configuración de seguridad incompleta en el servidor.',
        },
        { status: 503 }
      );
    }

    const ipHash = crypto
      .createHmac('sha256', hmacSecret)
      .update(clientIp)
      .digest('hex');

    // 7. Límite persistente y atómico en Supabase: máximo 2 intentos cada 24 horas
    try {
      const supabaseAdmin = getSupabaseAdminClient();
      const { data: limitResult, error: rpcError } = await supabaseAdmin.rpc(
        'check_and_consume_contact_rate_limit',
        {
          p_ip_hash: ipHash,
          p_max_attempts: 2,
          p_window_hours: 24,
        }
      );

      if (rpcError) {
        console.error('[Contact API] Error al ejecutar RPC de rate limit en Supabase:', rpcError.message);
        if (isProd) {
          return NextResponse.json(
            {
              success: false,
              message: 'No fue posible verificar el límite de envíos en este momento. Inténtalo más tarde.',
            },
            { status: 503 }
          );
        }
      } else if (limitResult && typeof limitResult === 'object') {
        const parsed = limitResult as {
          allowed?: boolean;
          attempts?: number;
          remaining?: number;
          reset_at?: string;
        };

        if (parsed.allowed === false) {
          console.warn('[Contact API] Límite de 2 intentos cada 24 horas alcanzado para el hash.');
          return NextResponse.json(
            {
              success: false,
              message:
                'Ha alcanzado el límite máximo de 2 intentos cada 24 horas para este formulario. Para correspondencia adicional, puede escribir directamente a contacto@carmenibanez.cl.',
            },
            { status: 429 }
          );
        }
      }
    } catch (dbErr) {
      console.warn('[Contact API] Error de conexión con Supabase para rate limiting:', dbErr);
      if (isProd) {
        return NextResponse.json(
          {
            success: false,
            message: 'No fue posible procesar el control de seguridad. Escríbenos directo a contacto@carmenibanez.cl.',
          },
          { status: 503 }
        );
      }
    }

    // 8. Envío directo por SMTP (mensaje a la autora + respuesta automática). No se guarda el mensaje.
    //    Si el correo falla, el cliente usa el respaldo mailto (sent: false).
    // 8a. Club: guardar/reactivar al inscrito en la lista privada (no bloquea si falla)
    if (isClub) {
      try {
        const { error: clubErr } = await getSupabaseAdminClient()
          .from('club_inscritos')
          .upsert(
            {
              nombre: nombre.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 100),
              correo: correo.trim().toLowerCase(),
              libro: clubLibro || 'Giselle',
              estado: 'activo',
            },
            { onConflict: 'correo' }
          );
        if (clubErr) console.error('[Contact API] No se pudo guardar inscrito del club:', clubErr.message);
      } catch (clubDbErr) {
        console.error('[Contact API] Error guardando inscrito del club:', clubDbErr);
      }
    }

    // 8b. Editorial: guardar la historia en la lista privada (no bloquea si falla; el correo sale igual)
    if (isEditorial) {
      try {
        const { error: historiaErr } = await getSupabaseAdminClient()
          .from('historias_editorial')
          .insert({
            nombre: nombre.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 100),
            correo: correo.trim().toLowerCase(),
            linea,
            mensaje: mensaje.trim(),
          });
        if (historiaErr) console.error('[Contact API] No se pudo guardar la historia:', historiaErr.message);
      } catch (historiaDbErr) {
        console.error('[Contact API] Error guardando la historia:', historiaDbErr);
      }
    }

    const sent = isClub
      ? await sendClubEmails({ nombre, correo, libro: clubLibro || 'Giselle' })
      : isEditorial
        ? await sendEditorialEmails({ nombre, correo, mensaje, linea })
        : await sendContactEmails({ nombre, correo, mensaje });
    return NextResponse.json(
      {
        success: true,
        sent,
        message: sent
          ? 'Mensaje enviado correctamente.'
          : 'Verificación de seguridad exitosa. Su cliente de correo será abierto para enviar el mensaje.',
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('[Contact API] Error interno no controlado:', error?.message || error);
    return NextResponse.json(
      {
        success: false,
        message:
          'Ocurrió un inconveniente al procesar la solicitud. Por favor intente más tarde o escriba directamente a contacto@carmenibanez.cl.',
      },
      { status: 500 }
    );
  }
}
