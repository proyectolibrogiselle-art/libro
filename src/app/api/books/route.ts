import { NextResponse } from 'next/server';
import { BooksService } from '@/lib/supabase/books.service';

/**
 * Endpoint público de solo lectura para libros publicados.
 * Las operaciones de escritura se realizan exclusivamente vía /api/admin/books con sesión verificada.
 */
export async function GET() {
  try {
    const books = await BooksService.getPublishedBooks();
    return NextResponse.json({ success: true, data: books });
  } catch (error) {
    console.error('[BooksAPI GET] Error obteniendo libros publicados:', error);
    return NextResponse.json(
      { success: false, error: 'No fue posible obtener el catálogo en este momento.' },
      { status: 500 }
    );
  }
}
