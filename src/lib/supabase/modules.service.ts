import { supabasePublicClient } from './client';
import { getSupabaseAdminClient } from './admin';
import { Author, News, EventItem, GalleryItem, BookClub, GaleriaCategory, ClubLecturaStatus } from '@/types/entities';
import {
  authorSchema,
  AuthorInput,
  newsSchema,
  updateNewsSchema,
  NewsInput,
  eventSchema,
  updateEventSchema,
  EventInput,
  gallerySchema,
  updateGallerySchema,
  GalleryInput,
  bookClubSchema,
  updateBookClubSchema,
  BookClubInput,
} from '@/schemas';

/**
 * ==============================================================================
 * SERVICIOS DE CONSULTA Y MUTACIÓN SUPABASE (SDD)
 * ==============================================================================
 */

// 1. SERVICIO: AUTORES
export class AuthorsService {
  static async getPrimaryAuthor(): Promise<Author | null> {
    const { data, error } = await supabasePublicClient
      .from('autores')
      .select('*')
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error('[AuthorsService] Error consultando autor principal:', error.message);
      return null;
    }
    return data;
  }

  static async upsertAuthor(input: AuthorInput, existingId?: string): Promise<Author> {
    const validated = authorSchema.parse(input);
    const admin = getSupabaseAdminClient();

    // Determinar ID objetivo: si no viene en el argumento, buscar el autor existente para evitar duplicados
    let targetId = existingId;
    if (!targetId) {
      const primary = await this.getPrimaryAuthor();
      if (primary) {
        targetId = primary.id;
      }
    }

    if (targetId) {
      const { data, error } = await admin
        .from('autores')
        .update(validated as any)
        .eq('id', targetId)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return data;
    } else {
      const { data, error } = await admin
        .from('autores')
        .insert(validated as any)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return data;
    }
  }
}

// 2. SERVICIO: NOTICIAS
export class NewsService {
  static async getAllNews(): Promise<News[]> {
    const { data, error } = await supabasePublicClient
      .from('noticias')
      .select('*')
      .order('published_at', { ascending: false });

    if (error) {
      console.error('[NewsService] Error obteniendo noticias:', error.message);
      return [];
    }
    return data || [];
  }

  static async getNewsBySlug(slug: string): Promise<News | null> {
    const { data, error } = await supabasePublicClient
      .from('noticias')
      .select('*')
      .eq('slug', slug.toLowerCase())
      .maybeSingle();

    if (error) return null;
    return data;
  }

  static async createNews(input: NewsInput): Promise<News> {
    const validated = newsSchema.parse(input);
    const admin = getSupabaseAdminClient();

    const { data, error } = await admin
      .from('noticias')
      .insert(validated)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  static async updateNews(id: string, input: Partial<NewsInput>): Promise<News> {
    const validated = updateNewsSchema.parse({ ...input, id });
    const { id: targetId, ...fields } = validated;
    const admin = getSupabaseAdminClient();
    const updateData: Record<string, any> = {
      ...fields,
      image_url: fields.image_url === '' ? null : fields.image_url,
      updated_at: new Date().toISOString(),
    };
    const { data, error } = await admin
      .from('noticias')
      .update(updateData as any)
      .eq('id', targetId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data;
  }
}

// 3. SERVICIO: EVENTOS
export class EventsService {
  static async getUpcomingEvents(): Promise<EventItem[]> {
    const { data, error } = await supabasePublicClient
      .from('eventos')
      .select('*')
      .order('event_date', { ascending: true });

    if (error) {
      console.error('[EventsService] Error obteniendo eventos:', error.message);
      return [];
    }
    return data || [];
  }

  static async createEvent(input: EventInput): Promise<EventItem> {
    const validated = eventSchema.parse(input);
    const admin = getSupabaseAdminClient();

    const { data, error } = await admin
      .from('eventos')
      .insert({
        title: validated.title,
        description: validated.description,
        event_date: validated.event_date,
        location: validated.location,
        registration_url: validated.registration_url || null,
        image_url: validated.image_url || null,
      })
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  static async updateEvent(id: string, input: Partial<EventInput>): Promise<EventItem> {
    const validated = updateEventSchema.parse({ ...input, id });
    const { id: targetId, ...fields } = validated;
    const admin = getSupabaseAdminClient();
    const updateData: Record<string, any> = {
      ...fields,
      registration_url: fields.registration_url === '' ? null : fields.registration_url,
      image_url: fields.image_url === '' ? null : fields.image_url,
      updated_at: new Date().toISOString(),
    };
    const { data, error } = await admin
      .from('eventos')
      .update(updateData as any)
      .eq('id', targetId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data;
  }
}

// 4. SERVICIO: GALERÍA
export class GalleryService {
  static async getItemsByCategory(category?: 'Inspiración' | 'Fanart' | 'Eventos'): Promise<GalleryItem[]> {
    let query = supabasePublicClient
      .from('galeria')
      .select('*')
      .order('created_at', { ascending: false });

    if (category) {
      query = query.eq('category', category);
    }

    const { data, error } = await query;
    if (error) {
      console.error('[GalleryService] Error obteniendo galería:', error.message);
      return [];
    }
    return data || [];
  }

  static async createGalleryItem(input: GalleryInput): Promise<GalleryItem> {
    const validated = gallerySchema.parse(input);
    const admin = getSupabaseAdminClient();

    const { data, error } = await admin
      .from('galeria')
      .insert({
        title: validated.title,
        description: validated.description || null,
        image_url: validated.image_url || null,
        category: validated.category as GaleriaCategory,
        // Solo se envían las columnas nuevas para videos: las fotos funcionan aunque
        // la migración 20261207 aún no esté aplicada.
        ...(validated.media_type !== 'image'
          ? { media_type: validated.media_type, video_url: validated.video_url }
          : {}),
      })
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  static async updateGalleryItem(id: string, input: Partial<GalleryInput>): Promise<GalleryItem> {
    const validated = updateGallerySchema.parse({ ...input, id });
    const { id: targetId, ...fields } = validated;
    const admin = getSupabaseAdminClient();
    const updateData: Record<string, any> = { ...fields, updated_at: new Date().toISOString() };
    // Foto editada sin tocar video_url: no enviar columnas nuevas (compatible pre-migración).
    if (updateData.media_type === 'image' && updateData.video_url === undefined) {
      delete updateData.media_type;
    }
    const { data, error } = await admin
      .from('galeria')
      .update(updateData as any)
      .eq('id', targetId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data;
  }
}

// 5. SERVICIO: CLUB DE LECTURA
export class BookClubService {
  static async getAllClubs(): Promise<BookClub[]> {
    const { data, error } = await supabasePublicClient
      .from('club_lectura')
      .select('*, books(id, title, slug, cover_url)')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[BookClubService] Error obteniendo clubes de lectura:', error.message);
      return [];
    }
    return (data || []) as unknown as BookClub[];
  }

  static async createClub(input: BookClubInput): Promise<BookClub> {
    const validated = bookClubSchema.parse(input);
    const admin = getSupabaseAdminClient();

    const payload = {
      name: validated.name,
      description: validated.description,
      status: (validated.status || 'active') as ClubLecturaStatus,
      book_id: validated.book_id || null,
      external_link: validated.external_link || null,
    };

    const { data, error } = await admin
      .from('club_lectura')
      .insert(payload)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  static async updateClub(id: string, input: Partial<BookClubInput>): Promise<BookClub> {
    const { books: _ignoredBooks, ...cleanInput } = input as Record<string, any>;
    const validated = updateBookClubSchema.parse({ ...cleanInput, id });
    const { id: targetId, ...fields } = validated;
    const admin = getSupabaseAdminClient();
    // Normaliza cadenas vacías a null para evitar errores de UUID inválido en PostgreSQL
    const updateData: Record<string, any> = {
      ...fields,
      book_id: fields.book_id ? fields.book_id : null,
      external_link: fields.external_link ? fields.external_link : null,
      updated_at: new Date().toISOString(),
    };
    const { data, error } = await admin
      .from('club_lectura')
      .update(updateData as any)
      .eq('id', targetId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data;
  }
}
