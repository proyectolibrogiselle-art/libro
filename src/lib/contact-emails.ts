import 'server-only';
import { esc, layout, getTransport } from '@/lib/order-emails';

/**
 * Formulario de contacto: envía el mensaje a la autora y una respuesta automática
 * al visitante. Usa la misma casilla SMTP que los pedidos (SMTP_USER/SMTP_PASS).
 * CONTACT_NOTIFY_TO (opcional) define el destino; por defecto contacto@carmenibanez.cl
 * (que a su vez reenvía copia a angela@).
 *
 * La respuesta automática NO repite el mensaje del visitante: solo su nombre,
 * para que el formulario no sirva para enviar spam a terceros.
 */

export interface ContactMessage {
  nombre: string;
  correo: string;
  mensaje: string;
}

const CONTACT_TO_DEFAULT = 'contacto@carmenibanez.cl';

function oneLine(value: string, max = 100): string {
  return value.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, max);
}

function firstName(nombre: string): string {
  const first = oneLine(nombre).split(' ')[0] || '';
  return first ? first.charAt(0).toLocaleUpperCase('es-CL') + first.slice(1) : '';
}

export function buildContactAutoReply(m: ContactMessage) {
  const name = firstName(m.nombre);
  const hello = name ? `Hola, ${name}:` : 'Hola:';
  const p = (t: string) =>
    `<p style="margin:0 0 16px;font:400 15px/1.75 Helvetica,Arial,sans-serif;color:#4D453D;">${t}</p>`;
  const html = layout({
    preheader: 'Recibí tu mensaje y te responderé personalmente a la brevedad.',
    kicker: 'Mensaje recibido',
    title: esc(hello),
    intro: 'Gracias por escribirme y por tu interés en <em>Giselle</em> y en mi proyecto literario.',
    body: `
      ${p('Recibí tu mensaje y lo leeré con calma. Te responderé personalmente a la brevedad.')}
      ${p('Me alegra que las historias nos hayan acercado. Ojalá este sea el comienzo de una bonita conversación a través de la literatura.')}
      <p style="margin:26px 0 0;font:400 15px/1.6 Helvetica,Arial,sans-serif;color:#4D453D;">Con cariño,</p>
      <p style="margin:6px 0 0;font:400 22px/1.3 Georgia,'Times New Roman',serif;color:#1E1A16;">Carmen Ibáñez</p>
      <p style="margin:4px 0 0;font:400 13px/1.5 Helvetica,Arial,sans-serif;color:#8A6420;">Autora de <em>Giselle</em> · <a href="https://carmenibanez.cl" style="color:#8A6420;">carmenibanez.cl</a></p>`,
    footer:
      'Este es un mensaje automático de confirmación. Si quieres agregar algo, simplemente responde este correo.',
  });
  const text = [
    hello,
    '',
    'Gracias por escribirme y por tu interés en «Giselle» y en mi proyecto literario.',
    '',
    'Recibí tu mensaje y lo leeré con calma. Te responderé personalmente a la brevedad.',
    '',
    'Me alegra que las historias nos hayan acercado. Ojalá este sea el comienzo de una bonita conversación a través de la literatura.',
    '',
    'Con cariño,',
    'Carmen Ibáñez',
    'Autora de «Giselle» · carmenibanez.cl',
  ].join('\n');
  const subject = name ? `Gracias por escribirme, ${name}` : 'Gracias por escribirme';
  return { subject, html, text };
}

export function buildContactNotification(m: ContactMessage) {
  const nombre = oneLine(m.nombre);
  const correo = oneLine(m.correo, 254);
  const html = layout({
    preheader: `${nombre}: ${oneLine(m.mensaje, 90)}`,
    kicker: 'Nuevo mensaje desde la página',
    title: esc(nombre),
    intro: `Escribió desde el formulario de contacto de carmenibanez.cl. Para contestarle, solo responde este correo: le llegará a <a href="mailto:${esc(correo)}" style="color:#8A6420;">${esc(correo)}</a>.`,
    body: `<div style="padding:20px 22px;background:#F4ECDC;border-left:2px solid #C7A36B;font:400 15px/1.75 Helvetica,Arial,sans-serif;color:#1E1A16;white-space:pre-wrap;">${esc(m.mensaje.trim())}</div>
      <p style="margin:18px 0 0;font:400 13px/1.6 Helvetica,Arial,sans-serif;color:#7A6A55;">Ya recibió una respuesta automática diciéndole que le contestarás a la brevedad.</p>`,
    footer: 'Aviso automático del formulario de contacto de carmenibanez.cl',
  });
  const text = [
    `Nuevo mensaje desde carmenibanez.cl`,
    `Nombre: ${nombre}`,
    `Correo: ${correo}`,
    '',
    m.mensaje.trim(),
  ].join('\n');
  return { subject: `Nuevo mensaje de ${nombre} · carmenibanez.cl`, html, text };
}

/**
 * Devuelve true si el mensaje llegó a la autora. La respuesta automática es
 * secundaria: si falla solo se registra. Nunca lanza.
 */
export async function sendContactEmails(m: ContactMessage): Promise<boolean> {
  try {
    const smtp = getTransport();
    if (!smtp) {
      console.warn('[ContactEmails] SMTP no configurado; se usará el respaldo mailto.');
      return false;
    }
    const from = `"Carmen Ibáñez" <${smtp.user}>`;
    const to = process.env.CONTACT_NOTIFY_TO?.trim() || CONTACT_TO_DEFAULT;
    const visitor = { name: oneLine(m.nombre), address: oneLine(m.correo, 254) };

    await smtp.transport.sendMail({
      from: `"Formulario carmenibanez.cl" <${smtp.user}>`,
      to,
      replyTo: visitor,
      ...buildContactNotification(m),
    });

    try {
      await smtp.transport.sendMail({
        from,
        to: visitor,
        replyTo: CONTACT_TO_DEFAULT,
        headers: { 'Auto-Submitted': 'auto-replied', 'X-Auto-Response-Suppress': 'All' },
        ...buildContactAutoReply(m),
      });
    } catch (err) {
      console.error('[ContactEmails] Falló la respuesta automática:', err);
    }
    return true;
  } catch (err) {
    console.error('[ContactEmails] No se pudo enviar el mensaje a la autora:', err);
    return false;
  }
}

/* ---------- Club de Lectura ---------- */

export interface ClubSignup {
  nombre: string;
  correo: string;
  libro: string;
}

export function buildClubWelcome(m: ClubSignup) {
  const name = firstName(m.nombre);
  const hello = name ? `Hola, ${name}:` : 'Hola:';
  const libro = oneLine(m.libro, 80) || 'Giselle';
  const p = (t: string) =>
    `<p style="margin:0 0 16px;font:400 15px/1.75 Helvetica,Arial,sans-serif;color:#4D453D;">${t}</p>`;
  const html = layout({
    preheader: 'Ya eres parte del Club de Lectura. Te escribiré con novedades, presentaciones y encuentros.',
    kicker: 'Club de Lectura',
    title: esc(hello),
    intro: `Gracias por unirte al Club de Lectura de <em>${esc(libro)}</em> y por ser parte de este viaje literario.`,
    body: `
      ${p('Me alegra contar contigo en este espacio, donde las historias nos invitan a reflexionar, cuestionarnos y descubrir nuevas perspectivas.')}
      ${p('Desde ahora te escribiré con novedades sobre mis libros, próximas presentaciones, encuentros literarios y nuevos proyectos.')}
      ${p('Espero que este sea el comienzo de una bonita conexión a través de la literatura.')}
      <p style="margin:26px 0 0;font:400 15px/1.6 Helvetica,Arial,sans-serif;color:#4D453D;">Con cariño,</p>
      <p style="margin:6px 0 0;font:400 22px/1.3 Georgia,'Times New Roman',serif;color:#1E1A16;">Carmen Ibáñez</p>
      <p style="margin:4px 0 0;font:400 13px/1.5 Helvetica,Arial,sans-serif;color:#8A6420;">Autora de <em>Giselle</em> · <a href="https://carmenibanez.cl" style="color:#8A6420;">carmenibanez.cl</a></p>`,
    footer:
      'Recibes este correo porque te inscribiste en el Club de Lectura en carmenibanez.cl. Si no fuiste tú o prefieres no recibir más mensajes, responde este correo con la palabra <strong>BAJA</strong>.',
  });
  const text = [
    hello,
    '',
    `Gracias por unirte al Club de Lectura de «${libro}» y por ser parte de este viaje literario.`,
    '',
    'Me alegra contar contigo en este espacio, donde las historias nos invitan a reflexionar, cuestionarnos y descubrir nuevas perspectivas.',
    '',
    'Desde ahora te escribiré con novedades sobre mis libros, próximas presentaciones, encuentros literarios y nuevos proyectos.',
    '',
    'Espero que este sea el comienzo de una bonita conexión a través de la literatura.',
    '',
    'Con cariño,',
    'Carmen Ibáñez',
    'Autora de «Giselle» · carmenibanez.cl',
    '',
    'Si no fuiste tú o prefieres no recibir más mensajes, responde este correo con la palabra BAJA.',
  ].join('\n');
  const subject = name ? `Te doy la bienvenida al Club de Lectura, ${name}` : 'Te doy la bienvenida al Club de Lectura';
  return { subject, html, text };
}

export function buildClubNotification(m: ClubSignup) {
  const nombre = oneLine(m.nombre);
  const correo = oneLine(m.correo, 254);
  const libro = oneLine(m.libro, 80) || 'Giselle';
  const html = layout({
    preheader: `${nombre} se unió al Club de Lectura`,
    kicker: 'Nueva inscripción · Club de Lectura',
    title: esc(nombre),
    intro: `Se unió al Club de Lectura de <em>${esc(libro)}</em> desde carmenibanez.cl y ya recibió el correo de bienvenida.`,
    body: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
        <tr><td style="padding:10px 0;border-bottom:1px solid #E6DCC8;font:400 13px/1.5 Helvetica,Arial,sans-serif;color:#7A6A55;width:30%;">Nombre</td><td style="padding:10px 0;border-bottom:1px solid #E6DCC8;font:400 14px/1.5 Helvetica,Arial,sans-serif;color:#1E1A16;">${esc(nombre)}</td></tr>
        <tr><td style="padding:10px 0;border-bottom:1px solid #E6DCC8;font:400 13px/1.5 Helvetica,Arial,sans-serif;color:#7A6A55;">Correo</td><td style="padding:10px 0;border-bottom:1px solid #E6DCC8;font:400 14px/1.5 Helvetica,Arial,sans-serif;"><a href="mailto:${esc(correo)}" style="color:#8A6420;">${esc(correo)}</a></td></tr>
      </table>
      <p style="margin:18px 0 0;font:400 13px/1.6 Helvetica,Arial,sans-serif;color:#7A6A55;">Guarda este correo: es tu registro de inscritos para enviar novedades.</p>`,
    footer: 'Aviso automático del Club de Lectura de carmenibanez.cl',
  });
  const text = [`Nueva inscripción al Club de Lectura de «${libro}»`, `Nombre: ${nombre}`, `Correo: ${correo}`].join('\n');
  return { subject: `Nueva inscripción al Club de Lectura · ${nombre}`, html, text };
}

/** Bienvenida al inscrito + aviso a la autora. true si el aviso a la autora salió. Nunca lanza. */
export async function sendClubEmails(m: ClubSignup): Promise<boolean> {
  try {
    const smtp = getTransport();
    if (!smtp) {
      console.warn('[ClubEmails] SMTP no configurado; se usará el respaldo mailto.');
      return false;
    }
    const to = process.env.CONTACT_NOTIFY_TO?.trim() || CONTACT_TO_DEFAULT;
    const visitor = { name: oneLine(m.nombre), address: oneLine(m.correo, 254) };

    await smtp.transport.sendMail({
      from: `"Club de Lectura carmenibanez.cl" <${smtp.user}>`,
      to,
      replyTo: visitor,
      ...buildClubNotification(m),
    });
    try {
      await smtp.transport.sendMail({
        from: `"Carmen Ibáñez" <${smtp.user}>`,
        to: visitor,
        replyTo: CONTACT_TO_DEFAULT,
        headers: { 'Auto-Submitted': 'auto-replied', 'X-Auto-Response-Suppress': 'All' },
        ...buildClubWelcome(m),
      });
    } catch (err) {
      console.error('[ClubEmails] Falló el correo de bienvenida:', err);
    }
    return true;
  } catch (err) {
    console.error('[ClubEmails] No se pudo enviar el aviso de inscripción:', err);
    return false;
  }
}

/* ---------- Editorial: «Cuéntanos tu historia» ---------- */

export interface EditorialMessage extends ContactMessage {
  linea: string | null;
}

export function buildEditorialAutoReply(m: EditorialMessage) {
  const name = firstName(m.nombre);
  const hello = name ? `Hola, ${name}:` : 'Hola:';
  const parrafos = [
    'Recibí tu mensaje y lo leeré con calma. Te responderé personalmente a la brevedad.',
    'No necesitas ser escritora para comenzar a escribir, ni tener miles de lectores para que tu historia merezca convertirse en un libro.',
  ];
  const html = layout({
    preheader: 'Recibí tu historia y te responderé personalmente a la brevedad.',
    kicker: 'Carmen Ibáñez Editorial',
    title: esc(hello),
    intro: 'Gracias por confiarme tu historia.',
    body: `
      ${parrafos.map((t) => `<p style="margin:0 0 16px;font:400 15px/1.75 Helvetica,Arial,sans-serif;color:#4D453D;">${t}</p>`).join('')}
      <p style="margin:26px 0 0;font:400 15px/1.6 Helvetica,Arial,sans-serif;color:#4D453D;">Siéntete libre de crear y creer.</p>
      <p style="margin:6px 0 0;font:400 22px/1.3 Georgia,'Times New Roman',serif;color:#1E1A16;">Carmen Ibáñez</p>
      <p style="margin:4px 0 0;font:400 13px/1.5 Helvetica,Arial,sans-serif;color:#8A6420;">Fundadora de Carmen Ibáñez Editorial · <a href="https://carmenibanez.cl" style="color:#8A6420;">carmenibanez.cl</a></p>`,
    footer: 'Este es un mensaje automático de confirmación. Si quieres agregar algo, simplemente responde este correo.',
  });
  const text = [
    hello,
    'Gracias por confiarme tu historia.',
    ...parrafos,
    'Siéntete libre de crear y creer.',
    'Carmen Ibáñez\nFundadora de Carmen Ibáñez Editorial · carmenibanez.cl',
  ].join('\n\n');
  return { subject: name ? `Gracias por contarme tu historia, ${name}` : 'Gracias por contarme tu historia', html, text };
}

/** Aviso a la editorial + respuesta automática. true si el aviso salió. Nunca lanza. */
export async function sendEditorialEmails(m: EditorialMessage): Promise<boolean> {
  try {
    const smtp = getTransport();
    if (!smtp) {
      console.warn('[EditorialEmails] SMTP no configurado; se usará el respaldo mailto.');
      return false;
    }
    const to = process.env.CONTACT_NOTIFY_TO?.trim() || CONTACT_TO_DEFAULT;
    const visitor = { name: oneLine(m.nombre), address: oneLine(m.correo, 254) };
    const linea = m.linea ?? 'Aún no lo sabe';
    const aviso = buildContactNotification({ ...m, mensaje: `Línea editorial: ${linea}\n\n${m.mensaje.trim()}` });

    await smtp.transport.sendMail({
      from: `"Editorial carmenibanez.cl" <${smtp.user}>`,
      to,
      replyTo: visitor,
      ...aviso,
      subject: `Historia para la editorial: ${oneLine(m.nombre)} · ${linea}`,
    });
    try {
      await smtp.transport.sendMail({
        from: `"Carmen Ibáñez Editorial" <${smtp.user}>`,
        to: visitor,
        replyTo: CONTACT_TO_DEFAULT,
        headers: { 'Auto-Submitted': 'auto-replied', 'X-Auto-Response-Suppress': 'All' },
        ...buildEditorialAutoReply(m),
      });
    } catch (err) {
      console.error('[EditorialEmails] Falló la respuesta automática:', err);
    }
    return true;
  } catch (err) {
    console.error('[EditorialEmails] No se pudo enviar el aviso:', err);
    return false;
  }
}
