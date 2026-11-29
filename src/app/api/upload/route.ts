import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { requireAdminUser } from '@/lib/supabase/server-auth';

const VALID_BUCKETS = new Set(['autores', 'noticias', 'galeria', 'book-covers']);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB máximo

type AllowedMime = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/avif';

const MIME_TO_EXT: Record<AllowedMime, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

/** Verifica la firma binaria real del archivo para evitar archivos HTML/SVG/JS disfrazados. */
function matchesImageSignature(buffer: Buffer, mime: AllowedMime): boolean {
  if (buffer.length < 12) return false;
  switch (mime) {
    case 'image/jpeg':
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case 'image/png':
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    case 'image/webp':
      return (
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'image/avif': {
      const boxType = buffer.subarray(4, 8).toString('ascii');
      const brand = buffer.subarray(8, 12).toString('ascii');
      return boxType === 'ftyp' && (brand === 'avif' || brand === 'avis' || brand === 'mif1');
    }
    default:
      return false;
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const bucket = (formData.get('bucket') as string) || 'galeria';

    if (!VALID_BUCKETS.has(bucket)) {
      return NextResponse.json(
        { success: false, error: 'Destino de almacenamiento inválido.' },
        { status: 400 }
      );
    }

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No se proporcionó ningún archivo.' },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, error: 'La imagen debe pesar menos de 5 MB.' },
        { status: 400 }
      );
    }

    const mime = file.type.toLowerCase() as AllowedMime;
    const ext = MIME_TO_EXT[mime];
    if (!ext) {
      return NextResponse.json(
        { success: false, error: 'Formato no permitido. Usa únicamente JPG, PNG, WEBP o AVIF.' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!matchesImageSignature(buffer, mime)) {
      return NextResponse.json(
        { success: false, error: 'El contenido del archivo no corresponde a una imagen válida.' },
        { status: 400 }
      );
    }

    const cleanFileName = `${Date.now()}_${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const admin = getSupabaseAdminClient();

    const { data, error } = await admin.storage
      .from(bucket)
      .upload(cleanFileName, buffer, {
        contentType: mime,
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      console.error('[UploadAPI] Error en Supabase Storage:', error.message);
      return NextResponse.json(
        { success: false, error: 'No fue posible subir la imagen al almacenamiento.' },
        { status: 500 }
      );
    }

    const { data: publicUrlData } = admin.storage
      .from(bucket)
      .getPublicUrl(cleanFileName);

    return NextResponse.json({
      success: true,
      url: publicUrlData.publicUrl,
      path: data.path,
    });
  } catch (error) {
    console.error('[UploadAPI] Excepción capturada:', error);
    return NextResponse.json(
      { success: false, error: 'Error interno al procesar la imagen.' },
      { status: 500 }
    );
  }
}
