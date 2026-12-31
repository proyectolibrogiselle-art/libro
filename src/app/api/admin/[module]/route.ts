import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z, ZodError } from 'zod';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { sendOrderShippedEmail } from '@/lib/order-emails';
import { requireAdminUser } from '@/lib/supabase/server-auth';
import { NO_STORE_HEADERS, readBoundedJson } from '@/lib/security';
import { BooksService } from '@/lib/supabase/books.service';
import {
  AuthorsService,
  NewsService,
  EventsService,
  GalleryService,
  BookClubService,
} from '@/lib/supabase/modules.service';
import { adminUpdateOrderSchema } from '@/schemas/order.schema';

const uuidSchema = z.uuid('ID inválido');

/** Revalida las rutas públicas y del panel tras cambios editoriales. */
function revalidateEditorialRoutes(slug?: string) {
  try {
    revalidatePath('/');
    revalidatePath('/giselle');
    revalidatePath('/zona-editorial-privada-ci');
    if (slug) {
      revalidatePath(`/subdomains/${slug}`);
      revalidatePath(`/${slug}`);
    }
  } catch (revalErr) {
    console.warn('[AdminAPI] Error revalidando rutas:', revalErr);
  }
}

export type ValidTableName = 'books' | 'autores' | 'noticias' | 'eventos' | 'galeria' | 'club_lectura' | 'pedidos' | 'club_inscritos' | 'historias_editorial';

interface RouteProps {
  params: Promise<{
    module: string;
  }>;
}

function unauthorizedResponse(error: string, status: 401 | 403) {
  return NextResponse.json({ success: false, error }, { status });
}

function formatSafeError(err: unknown, fallbackMessage: string) {
  if (err instanceof ZodError) {
    const firstIssue = err.issues[0]?.message || 'Datos de formulario inválidos.';
    return { status: 400, message: firstIssue };
  }
  return { status: 500, message: fallbackMessage };
}

// GET /api/admin/[module] - Listar registros solo para administrador autenticado
export async function GET(_req: NextRequest, { params }: RouteProps) {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return unauthorizedResponse(auth.error, auth.status);
  }

  const { module } = await params;

  try {
    const admin = getSupabaseAdminClient();
    let query;

    switch (module) {
      case 'books':
        query = admin.from('books').select('*').order('created_at', { ascending: false });
        break;
      case 'autores':
        query = admin.from('autores').select('*').order('created_at', { ascending: false });
        break;
      case 'noticias':
        query = admin.from('noticias').select('*').order('published_at', { ascending: false });
        break;
      case 'eventos':
        query = admin.from('eventos').select('*').order('event_date', { ascending: true });
        break;
      case 'galeria':
        query = admin.from('galeria').select('*').order('created_at', { ascending: false });
        break;
      case 'club_lectura':
        query = admin.from('club_lectura').select('*, books(id, title, slug)').order('created_at', { ascending: false });
        break;
      case 'pedidos':
        query = admin
          .from('pedidos')
          .select(
            'id, order_number, book_slug, book_title, quantity, unit_price_clp, shipping_cost_clp, total_clp, shipping_mode, shipping_courier, buyer_name, buyer_surname, buyer_rut, buyer_email, buyer_phone, shipping_region, shipping_commune, shipping_address, shipping_apartment, shipping_notes, dedication_note, payment_provider, payment_status, fulfillment_status, tracking_code, getnet_request_id, getnet_status_reason, getnet_status_message, getnet_authorization, getnet_payment_method, created_at, updated_at'
          )
          .order('created_at', { ascending: false })
          .limit(100);
        break;
      case 'club_inscritos':
        query = admin
          .from('club_inscritos')
          .select('id, nombre, correo, libro, estado, created_at, updated_at')
          .order('created_at', { ascending: false })
          .limit(5000);
        break;
      case 'historias_editorial':
        query = admin
          .from('historias_editorial')
          .select('id, nombre, correo, linea, mensaje, estado, created_at, updated_at')
          .order('created_at', { ascending: false })
          .limit(2000);
        break;
      default:
        return NextResponse.json({ success: false, error: 'Módulo no válido' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    const { data, error } = await query;
    if (error) {
      console.error(`[AdminAPI GET] Error Supabase en ${module}:`, error.message);
      return NextResponse.json({ success: false, error: 'Error al consultar registros.' }, { status: 500, headers: NO_STORE_HEADERS });
    }

    return NextResponse.json({ success: true, data: data || [] }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error(`[AdminAPI GET] Excepción en ${module}:`, error);
    return NextResponse.json({ success: false, error: 'Error interno al consultar registros.' }, { status: 500 });
  }
}

// POST /api/admin/[module] - Crear o actualizar registro
export async function POST(req: NextRequest, { params }: RouteProps) {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return unauthorizedResponse(auth.error, auth.status);
  }

  const { module } = await params;

  try {
    const bounded = await readBoundedJson(req, 65536);
    if (!bounded.ok) {
      return NextResponse.json(
        { success: false, error: bounded.error },
        { status: bounded.status, headers: NO_STORE_HEADERS }
      );
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- validado con Zod en cada servicio
    const body = bounded.data as any;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, error: 'Datos de formulario inválidos.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    switch (module) {
      case 'books': {
        const result = await BooksService.createBook(body);
        revalidateEditorialRoutes(result.slug);
        return NextResponse.json({ success: true, data: result });
      }
      case 'autores': {
        const result = await AuthorsService.upsertAuthor(body, body.id);
        revalidateEditorialRoutes();
        return NextResponse.json({ success: true, data: result });
      }
      case 'noticias': {
        const result = await NewsService.createNews(body);
        revalidateEditorialRoutes();
        return NextResponse.json({ success: true, data: result });
      }
      case 'eventos': {
        const result = await EventsService.createEvent(body);
        revalidateEditorialRoutes();
        return NextResponse.json({ success: true, data: result });
      }
      case 'galeria': {
        const result = await GalleryService.createGalleryItem(body);
        revalidateEditorialRoutes();
        return NextResponse.json({ success: true, data: result });
      }
      case 'club_lectura': {
        const result = await BookClubService.createClub(body);
        revalidateEditorialRoutes();
        return NextResponse.json({ success: true, data: result });
      }
      case 'pedidos':
        return NextResponse.json(
          { success: false, error: 'Los pedidos solo se crean desde el checkout público.' },
          { status: 405 }
        );
      default:
        return NextResponse.json({ success: false, error: 'Módulo no válido' }, { status: 404 });
    }
  } catch (error) {
    console.error(`[AdminAPI POST] Error en ${module}:`, error);
    const { status, message } = formatSafeError(error, 'Error al guardar el registro.');
    return NextResponse.json({ success: false, error: message }, { status });
  }
}

// DELETE /api/admin/[module]?id=UUID - Eliminar registro
export async function DELETE(req: NextRequest, { params }: RouteProps) {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return unauthorizedResponse(auth.error, auth.status);
  }

  const { module } = await params;
  const { searchParams } = new URL(req.url);
  const idParsed = uuidSchema.safeParse(searchParams.get('id'));

  if (!idParsed.success) {
    return NextResponse.json({ success: false, error: 'ID de registro inválido' }, { status: 400 });
  }

  try {
    const admin = getSupabaseAdminClient();
    const tableMap: Record<string, ValidTableName> = {
      books: 'books',
      autores: 'autores',
      noticias: 'noticias',
      eventos: 'eventos',
      galeria: 'galeria',
      club_lectura: 'club_lectura',
      club_inscritos: 'club_inscritos',
      historias_editorial: 'historias_editorial',
    };

    const tableName = tableMap[module];
    if (!tableName) {
      if (module === 'pedidos') {
        return NextResponse.json(
          { success: false, error: 'Los pedidos no se eliminan para conservar respaldo contable.' },
          { status: 405 }
        );
      }
      return NextResponse.json({ success: false, error: 'Módulo no válido' }, { status: 404 });
    }

    const { error } = await admin.from(tableName).delete().eq('id', idParsed.data);
    if (error) {
      console.error(`[AdminAPI DELETE] Error Supabase en ${module}:`, error.message);
      return NextResponse.json({ success: false, error: 'No se pudo eliminar el registro.' }, { status: 500 });
    }

    revalidateEditorialRoutes();
    return NextResponse.json({ success: true, message: 'Registro eliminado' });
  } catch (error) {
    console.error(`[AdminAPI DELETE] Excepción en ${module}:`, error);
    return NextResponse.json({ success: false, error: 'Error interno al eliminar.' }, { status: 500 });
  }
}

// PUT /api/admin/[module] - Actualizar registro existente
export async function PUT(req: NextRequest, { params }: RouteProps) {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return unauthorizedResponse(auth.error, auth.status);
  }

  const { module } = await params;

  try {
    const bounded = await readBoundedJson(req, 65536);
    if (!bounded.ok) {
      return NextResponse.json(
        { success: false, error: bounded.error },
        { status: bounded.status, headers: NO_STORE_HEADERS }
      );
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- validado con Zod en cada servicio
    const body = bounded.data as any;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, error: 'Datos de formulario inválidos.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }
    const idParsed = uuidSchema.safeParse(body?.id);

    if (!idParsed.success) {
      return NextResponse.json({ success: false, error: 'ID de registro inválido' }, { status: 400 });
    }

    const id = idParsed.data;

    switch (module) {
      case 'books': {
        const result = await BooksService.updateBook({ ...body, id });
        revalidateEditorialRoutes(result.slug);
        return NextResponse.json({ success: true, data: result });
      }
      case 'autores': {
        const result = await AuthorsService.upsertAuthor(body, id);
        revalidateEditorialRoutes();
        return NextResponse.json({ success: true, data: result });
      }
      case 'noticias': {
        const result = await NewsService.updateNews(id, body);
        revalidateEditorialRoutes();
        return NextResponse.json({ success: true, data: result });
      }
      case 'eventos': {
        const result = await EventsService.updateEvent(id, body);
        revalidateEditorialRoutes();
        return NextResponse.json({ success: true, data: result });
      }
      case 'galeria': {
        const result = await GalleryService.updateGalleryItem(id, body);
        revalidateEditorialRoutes();
        return NextResponse.json({ success: true, data: result });
      }
      case 'club_lectura': {
        const result = await BookClubService.updateClub(id, body);
        revalidateEditorialRoutes();
        return NextResponse.json({ success: true, data: result });
      }
      case 'pedidos': {
        const orderUpdate = adminUpdateOrderSchema.parse(body);
        const admin = getSupabaseAdminClient();
        // Estado previo: el correo de despacho solo sale al pasar a 'despachado' por primera vez
        const { data: before } = await admin
          .from('pedidos')
          .select('fulfillment_status, payment_status')
          .eq('id', id)
          .single();
        const { data, error } = await admin
          .from('pedidos')
          .update({
            fulfillment_status: orderUpdate.fulfillment_status,
            tracking_code: orderUpdate.tracking_code ?? null,
          })
          .eq('id', id)
          .select(
            'id, order_number, book_slug, book_title, quantity, unit_price_clp, shipping_cost_clp, total_clp, shipping_mode, shipping_courier, buyer_name, buyer_surname, buyer_rut, buyer_email, buyer_phone, shipping_region, shipping_commune, shipping_address, shipping_apartment, shipping_notes, dedication_note, payment_provider, payment_status, fulfillment_status, tracking_code, getnet_request_id, getnet_status_reason, getnet_status_message, getnet_authorization, getnet_payment_method, created_at, updated_at'
          )
          .single();

        if (error || !data) {
          console.error('[AdminAPI PUT] Error actualizando pedido:', error?.message);
          return NextResponse.json(
            { success: false, error: 'No se pudo actualizar el estado del pedido.' },
            { status: 500 }
          );
        }

        if (
          orderUpdate.fulfillment_status === 'despachado' &&
          before &&
          before.payment_status === 'approved' &&
          before.fulfillment_status !== 'despachado' &&
          before.fulfillment_status !== 'entregado'
        ) {
          await sendOrderShippedEmail(id);
        }

        return NextResponse.json({ success: true, data });
      }
      case 'club_inscritos': {
        const estado = z.object({ estado: z.enum(['activo', 'baja']) }).parse(body).estado;
        const { data, error } = await getSupabaseAdminClient()
          .from('club_inscritos')
          .update({ estado })
          .eq('id', id)
          .select('id, nombre, correo, libro, estado, created_at, updated_at')
          .single();
        if (error || !data) {
          console.error('[AdminAPI PUT] Error actualizando inscrito del club:', error?.message);
          return NextResponse.json({ success: false, error: 'No se pudo actualizar el inscrito.' }, { status: 500 });
        }
        return NextResponse.json({ success: true, data }, { headers: NO_STORE_HEADERS });
      }
      case 'historias_editorial': {
        const estado = z.object({ estado: z.enum(['nueva', 'respondida']) }).parse(body).estado;
        const { data, error } = await getSupabaseAdminClient()
          .from('historias_editorial')
          .update({ estado })
          .eq('id', id)
          .select('id, nombre, correo, linea, mensaje, estado, created_at, updated_at')
          .single();
        if (error || !data) {
          console.error('[AdminAPI PUT] Error actualizando historia:', error?.message);
          return NextResponse.json({ success: false, error: 'No se pudo actualizar la historia.' }, { status: 500 });
        }
        return NextResponse.json({ success: true, data }, { headers: NO_STORE_HEADERS });
      }
      default:
        return NextResponse.json({ success: false, error: 'Módulo no válido' }, { status: 404 });
    }
  } catch (error) {
    console.error(`[AdminAPI PUT] Error actualizando módulo ${module}:`, error);
    const { status, message } = formatSafeError(error, 'Error al actualizar el registro.');
    return NextResponse.json({ success: false, error: message }, { status });
  }
}

export const PATCH = PUT;
