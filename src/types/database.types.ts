/**
 * Tipos generados para la base de datos de Supabase.
 * Proyecto Supabase ID: zflljndvanqcnfcpciqb
 * Enfoque: Schema-Driven Development (SDD)
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type BookStatus = 'draft' | 'writing' | 'published';
export type GaleriaCategory = 'Inspiración' | 'Fanart' | 'Eventos';
export type GaleriaMediaType = 'image' | 'instagram' | 'youtube';
export type ClubLecturaStatus = 'active' | 'completed' | 'upcoming' | 'archived';
export type PedidoPaymentStatus = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'awaiting_gateway' | 'failed';
export type PedidoFulfillmentStatus = 'nuevo' | 'preparando' | 'despachado' | 'entregado' | 'cancelado';
export type ShippingCourier = 'starken' | 'chilexpress' | 'retiro';

export interface Database {
  public: {
    Tables: {
      books: {
        Row: {
          id: string;
          title: string;
          slug: string;
          synopsis: string;
          subtitle: string | null;
          hero_quote: string | null;
          status: BookStatus;
          cover_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          slug: string;
          synopsis: string;
          subtitle?: string | null;
          hero_quote?: string | null;
          status?: BookStatus;
          cover_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          slug?: string;
          synopsis?: string;
          subtitle?: string | null;
          hero_quote?: string | null;
          status?: BookStatus;
          cover_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      autores: {
        Row: {
          id: string;
          name: string;
          bio_short: string | null;
          bio_long: string | null;
          profile_image_url: string | null;
          twitter_url: string | null;
          instagram_url: string | null;
          facebook_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          bio_short?: string | null;
          bio_long?: string | null;
          profile_image_url?: string | null;
          twitter_url?: string | null;
          instagram_url?: string | null;
          facebook_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          bio_short?: string | null;
          bio_long?: string | null;
          profile_image_url?: string | null;
          twitter_url?: string | null;
          instagram_url?: string | null;
          facebook_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      noticias: {
        Row: {
          id: string;
          title: string;
          slug: string;
          content: string;
          image_url: string | null;
          published_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          slug: string;
          content: string;
          image_url?: string | null;
          published_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          slug?: string;
          content?: string;
          image_url?: string | null;
          published_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      eventos: {
        Row: {
          id: string;
          title: string;
          description: string;
          event_date: string;
          location: string;
          registration_url: string | null;
          image_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description: string;
          event_date: string;
          location: string;
          registration_url?: string | null;
          image_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string;
          event_date?: string;
          location?: string;
          registration_url?: string | null;
          image_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      galeria: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          /** Foto, o miniatura opcional si es video. */
          image_url: string | null;
          /** Opcionales en el tipo: pueden no existir si la migración 20261207 aún no se aplicó (tratar como 'image'). */
          media_type?: GaleriaMediaType;
          video_url?: string | null;
          category: GaleriaCategory;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          image_url?: string | null;
          media_type?: GaleriaMediaType;
          video_url?: string | null;
          category: GaleriaCategory;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string | null;
          image_url?: string | null;
          media_type?: GaleriaMediaType;
          video_url?: string | null;
          category?: GaleriaCategory;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      club_lectura: {
        Row: {
          id: string;
          book_id: string | null;
          name: string;
          description: string;
          status: ClubLecturaStatus;
          external_link: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          book_id?: string | null;
          name: string;
          description: string;
          status?: ClubLecturaStatus;
          external_link?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          book_id?: string | null;
          name?: string;
          description?: string;
          status?: ClubLecturaStatus;
          external_link?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'club_lectura_book_id_fkey';
            columns: ['book_id'];
            isOneToOne: false;
            referencedRelation: 'books';
            referencedColumns: ['id'];
          }
        ];
      };
      contact_rate_limits: {
        Row: {
          ip_hash: string;
          attempt_count: number;
          first_attempt_at: string;
          last_attempt_at: string;
        };
        Insert: {
          ip_hash: string;
          attempt_count?: number;
          first_attempt_at?: string;
          last_attempt_at?: string;
        };
        Update: {
          ip_hash?: string;
          attempt_count?: number;
          first_attempt_at?: string;
          last_attempt_at?: string;
        };
        Relationships: [];
      };
      historias_editorial: {
        Row: {
          id: string;
          nombre: string;
          correo: string;
          linea: string | null;
          mensaje: string;
          estado: 'nueva' | 'respondida';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          correo: string;
          linea?: string | null;
          mensaje: string;
          estado?: 'nueva' | 'respondida';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          nombre?: string;
          correo?: string;
          linea?: string | null;
          mensaje?: string;
          estado?: 'nueva' | 'respondida';
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      club_inscritos: {
        Row: {
          id: string;
          nombre: string;
          correo: string;
          libro: string;
          estado: 'activo' | 'baja';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          correo: string;
          libro?: string;
          estado?: 'activo' | 'baja';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          nombre?: string;
          correo?: string;
          libro?: string;
          estado?: 'activo' | 'baja';
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      pedidos: {
        Row: {
          id: string;
          order_number: string;
          book_slug: string;
          book_title: string;
          quantity: number;
          unit_price_clp: number;
          shipping_cost_clp: number;
          total_clp: number;
          shipping_mode: string;
          shipping_courier: ShippingCourier;
          buyer_name: string;
          buyer_surname: string;
          buyer_rut: string;
          buyer_email: string;
          buyer_phone: string;
          shipping_region: string;
          shipping_commune: string;
          shipping_address: string;
          shipping_apartment: string | null;
          shipping_notes: string | null;
          dedication_note: string | null;
          payment_provider: string;
          payment_status: PedidoPaymentStatus;
          fulfillment_status: PedidoFulfillmentStatus;
          tracking_code: string | null;
          getnet_request_id: number | null;
          getnet_process_url: string | null;
          getnet_status_reason: string | null;
          getnet_status_message: string | null;
          getnet_authorization: string | null;
          getnet_payment_method: string | null;
          status_token: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_number: string;
          book_slug?: string;
          book_title?: string;
          quantity: number;
          unit_price_clp: number;
          shipping_cost_clp?: number;
          total_clp: number;
          shipping_mode?: string;
          shipping_courier?: ShippingCourier;
          buyer_name: string;
          buyer_surname: string;
          buyer_rut: string;
          buyer_email: string;
          buyer_phone: string;
          shipping_region: string;
          shipping_commune: string;
          shipping_address: string;
          shipping_apartment?: string | null;
          shipping_notes?: string | null;
          dedication_note?: string | null;
          payment_provider?: string;
          payment_status?: PedidoPaymentStatus;
          fulfillment_status?: PedidoFulfillmentStatus;
          tracking_code?: string | null;
          getnet_request_id?: number | null;
          getnet_process_url?: string | null;
          getnet_status_reason?: string | null;
          getnet_status_message?: string | null;
          getnet_authorization?: string | null;
          getnet_payment_method?: string | null;
          status_token: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_number?: string;
          book_slug?: string;
          book_title?: string;
          quantity?: number;
          unit_price_clp?: number;
          shipping_cost_clp?: number;
          total_clp?: number;
          shipping_mode?: string;
          shipping_courier?: ShippingCourier;
          buyer_name?: string;
          buyer_surname?: string;
          buyer_rut?: string;
          buyer_email?: string;
          buyer_phone?: string;
          shipping_region?: string;
          shipping_commune?: string;
          shipping_address?: string;
          shipping_apartment?: string | null;
          shipping_notes?: string | null;
          dedication_note?: string | null;
          payment_provider?: string;
          payment_status?: PedidoPaymentStatus;
          fulfillment_status?: PedidoFulfillmentStatus;
          tracking_code?: string | null;
          getnet_request_id?: number | null;
          getnet_process_url?: string | null;
          getnet_status_reason?: string | null;
          getnet_status_message?: string | null;
          getnet_authorization?: string | null;
          getnet_payment_method?: string | null;
          status_token?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      check_and_consume_contact_rate_limit: {
        Args: {
          p_ip_hash: string;
          p_max_attempts?: number;
          p_window_hours?: number;
        };
        Returns: Json;
      };
    };
    Enums: {
      book_status: BookStatus;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
