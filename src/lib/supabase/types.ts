export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      admin_audit_log: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          details: NonNullable<Json>
          id: string
          target_id: string
          target_table: string
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_id: string
          target_table: string
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_id?: string
          target_table?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_audit_log_admin_id_fkey"
            columns: ["admin_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          description: string | null
          id: string
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: string
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          description?: string | null
          id?: string
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      cities: {
        Row: {
          county: string
          description: string | null
          id: string
          name: string
          slug: string
          sort_order: number
          state: string
        }
        ComputedFields: never
        Insert: {
          county: string
          description?: string | null
          id?: string
          name: string
          slug: string
          sort_order?: number
          state?: string
        }
        Update: {
          county?: string
          description?: string | null
          id?: string
          name?: string
          slug?: string
          sort_order?: number
          state?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          sender_email: string
          sender_name: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          sender_email: string
          sender_name: string
          subject: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          sender_email?: string
          sender_name?: string
          subject?: string
        }
        Relationships: []
      }
      billing_webhook_events: {
        Row: {
          error_message: string | null
          event_type: string
          id: string
          livemode: boolean
          payload_summary: NonNullable<Json>
          processed_at: string
          provider_id: string | null
          status: string
          stripe_event_id: string
          subscription_id: string | null
        }
        ComputedFields: never
        Insert: {
          error_message?: string | null
          event_type: string
          id?: string
          livemode?: boolean
          payload_summary?: NonNullable<Json>
          processed_at?: string
          provider_id?: string | null
          status?: string
          stripe_event_id: string
          subscription_id?: string | null
        }
        Update: {
          error_message?: string | null
          event_type?: string
          id?: string
          livemode?: boolean
          payload_summary?: NonNullable<Json>
          processed_at?: string
          provider_id?: string | null
          status?: string
          stripe_event_id?: string
          subscription_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "billing_webhook_events_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_webhook_events_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "provider_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      featured_placements: {
        Row: {
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          is_active: boolean
          notes: string | null
          payment_event_id: string | null
          priority_rank: number
          provider_id: string
          source: string
          starts_at: string
          subscription_id: string | null
          tier: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          is_active?: boolean
          notes?: string | null
          payment_event_id?: string | null
          priority_rank?: number
          provider_id: string
          source?: string
          starts_at?: string
          subscription_id?: string | null
          tier?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          is_active?: boolean
          notes?: string | null
          payment_event_id?: string | null
          priority_rank?: number
          provider_id?: string
          source?: string
          starts_at?: string
          subscription_id?: string | null
          tier?: string
        }
        Relationships: [
          {
            foreignKeyName: "featured_placements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "featured_placements_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "featured_placements_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "provider_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_claims: {
        Row: {
          business_email: string
          business_phone: string | null
          claimant_id: string
          created_at: string
          id: string
          provider_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["claim_status"]
          verification_notes: string
        }
        ComputedFields: never
        Insert: {
          business_email: string
          business_phone?: string | null
          claimant_id: string
          created_at?: string
          id?: string
          provider_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["claim_status"]
          verification_notes: string
        }
        Update: {
          business_email?: string
          business_phone?: string | null
          claimant_id?: string
          created_at?: string
          id?: string
          provider_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["claim_status"]
          verification_notes?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_claims_claimant_id_fkey"
            columns: ["claimant_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_claims_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_claims_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      parent_inquiries: {
        Row: {
          child_age_group: string | null
          created_at: string
          desired_start_date: string | null
          id: string
          is_read: boolean
          message: string
          parent_email: string
          parent_name: string
          parent_phone: string | null
          provider_id: string
          request_type: string
        }
        ComputedFields: never
        Insert: {
          child_age_group?: string | null
          created_at?: string
          desired_start_date?: string | null
          id?: string
          is_read?: boolean
          message: string
          parent_email: string
          parent_name: string
          parent_phone?: string | null
          provider_id: string
          request_type?: string
        }
        Update: {
          child_age_group?: string | null
          created_at?: string
          desired_start_date?: string | null
          id?: string
          is_read?: boolean
          message?: string
          parent_email?: string
          parent_name?: string
          parent_phone?: string | null
          provider_id?: string
          request_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "parent_inquiries_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string | null
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: []
      }
      provider_listing_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          provider_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          provider_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          provider_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_listing_events_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_subscriptions: {
        Row: {
          billing_mode: string
          billing_provider: string | null
          cancel_at_period_end: boolean
          canceled_at: string | null
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          external_customer_id: string | null
          external_subscription_id: string | null
          id: string
          last_payment_error: string | null
          last_payment_failed_at: string | null
          monthly_amount_cents: number
          owner_id: string | null
          plan_tier: string
          provider_id: string
          status: string
          stripe_price_id: string | null
          updated_at: string
          verified_payment_at: string | null
        }
        ComputedFields: never
        Insert: {
          billing_mode?: string
          billing_provider?: string | null
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          external_customer_id?: string | null
          external_subscription_id?: string | null
          id?: string
          last_payment_error?: string | null
          last_payment_failed_at?: string | null
          monthly_amount_cents?: number
          owner_id?: string | null
          plan_tier?: string
          provider_id: string
          status?: string
          stripe_price_id?: string | null
          updated_at?: string
          verified_payment_at?: string | null
        }
        Update: {
          billing_mode?: string
          billing_provider?: string | null
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          external_customer_id?: string | null
          external_subscription_id?: string | null
          id?: string
          last_payment_error?: string | null
          last_payment_failed_at?: string | null
          monthly_amount_cents?: number
          owner_id?: string | null
          plan_tier?: string
          provider_id?: string
          status?: string
          stripe_price_id?: string | null
          updated_at?: string
          verified_payment_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "provider_subscriptions_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_subscriptions_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_categories: {
        Row: {
          category_id: string
          provider_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          provider_id: string
        }
        Update: {
          category_id?: string
          provider_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_categories_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_photos: {
        Row: {
          alt_text: string
          created_at: string
          id: string
          is_primary: boolean
          provider_id: string
          sort_order: number
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          alt_text: string
          created_at?: string
          id?: string
          is_primary?: boolean
          provider_id: string
          sort_order?: number
          storage_path: string
        }
        Update: {
          alt_text?: string
          created_at?: string
          id?: string
          is_primary?: boolean
          provider_id?: string
          sort_order?: number
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_photos_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      providers: {
        Row: {
          accepting_inquiries: boolean
          accepts_subsidy: boolean | null
          address_line1: string | null
          age_groups: string[]
          availability: Database["public"]["Enums"]["availability_status"]
          availability_confirmed_at: string | null
          availability_updated_at: string | null
          city_id: string
          created_at: string
          description: string | null
          email: string | null
          hours_text: string | null
          id: string
          latitude: number | null
          license_number: string | null
          license_verified: boolean
          longitude: number | null
          name: string
          offers_evening_care: boolean | null
          offers_infant_care: boolean | null
          offers_part_time: boolean | null
          offers_weekend_care: boolean | null
          open_age_groups: string[]
          operating_hours_type: string | null
          owner_id: string | null
          phone: string | null
          rejection_reason: string | null
          slug: string
          special_needs_experience: boolean | null
          status: Database["public"]["Enums"]["listing_status"]
          submitted_by_email: string | null
          summary: string | null
          updated_at: string
          website_url: string | null
          zip_code: string | null
        }
        ComputedFields: never
        Insert: {
          accepting_inquiries?: boolean
          accepts_subsidy?: boolean | null
          address_line1?: string | null
          age_groups?: string[]
          availability?: Database["public"]["Enums"]["availability_status"]
          availability_confirmed_at?: string | null
          availability_updated_at?: string | null
          city_id: string
          created_at?: string
          description?: string | null
          email?: string | null
          hours_text?: string | null
          id?: string
          latitude?: number | null
          license_number?: string | null
          license_verified?: boolean
          longitude?: number | null
          name: string
          offers_evening_care?: boolean | null
          offers_infant_care?: boolean | null
          offers_part_time?: boolean | null
          offers_weekend_care?: boolean | null
          open_age_groups?: string[]
          operating_hours_type?: string | null
          owner_id?: string | null
          phone?: string | null
          rejection_reason?: string | null
          slug: string
          special_needs_experience?: boolean | null
          status?: Database["public"]["Enums"]["listing_status"]
          submitted_by_email?: string | null
          summary?: string | null
          updated_at?: string
          website_url?: string | null
          zip_code?: string | null
        }
        Update: {
          accepting_inquiries?: boolean
          accepts_subsidy?: boolean | null
          address_line1?: string | null
          age_groups?: string[]
          availability?: Database["public"]["Enums"]["availability_status"]
          availability_confirmed_at?: string | null
          availability_updated_at?: string | null
          city_id?: string
          created_at?: string
          description?: string | null
          email?: string | null
          hours_text?: string | null
          id?: string
          latitude?: number | null
          license_number?: string | null
          license_verified?: boolean
          longitude?: number | null
          name?: string
          offers_evening_care?: boolean | null
          offers_infant_care?: boolean | null
          offers_part_time?: boolean | null
          offers_weekend_care?: boolean | null
          open_age_groups?: string[]
          operating_hours_type?: string | null
          owner_id?: string | null
          phone?: string | null
          rejection_reason?: string | null
          slug?: string
          special_needs_experience?: boolean | null
          status?: Database["public"]["Enums"]["listing_status"]
          submitted_by_email?: string | null
          summary?: string | null
          updated_at?: string
          website_url?: string | null
          zip_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "providers_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "providers_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      provider_inquiry_stats: {
        Row: {
          availability_requests: number | null
          general_inquiries: number | null
          inquiries_last_30_days: number | null
          latest_inquiry_at: string | null
          owner_id: string | null
          provider_id: string | null
          total_inquiries: number | null
          unread_inquiries: number | null
        }
        Relationships: []
      }
      provider_monthly_analytics: {
        Row: {
          availability_requests: number | null
          general_inquiries: number | null
          inquiries: number | null
          month_start: string | null
          owner_id: string | null
          phone_clicks: number | null
          profile_views: number | null
          provider_id: string | null
          read_inquiries: number | null
          website_clicks: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      availability_status: "openings_now" | "waitlist" | "full" | "unknown"
      claim_status: "pending" | "approved" | "rejected"
      listing_status: "pending" | "approved" | "rejected" | "archived"
      user_role: "parent" | "provider" | "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      availability_status: ["openings_now", "waitlist", "full", "unknown"],
      claim_status: ["pending", "approved", "rejected"],
      listing_status: ["pending", "approved", "rejected", "archived"],
      user_role: ["parent", "provider", "admin"],
    },
  },
} as const
