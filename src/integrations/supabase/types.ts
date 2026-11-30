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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      addresses: {
        Row: {
          city: string
          complement: string | null
          created_at: string
          id: number
          is_default: boolean
          label: string
          neighborhood: string
          number: string
          state: string
          street: string
          type: string
          user_id: string
          zip_code: string
        }
        Insert: {
          city?: string
          complement?: string | null
          created_at?: string
          id?: number
          is_default?: boolean
          label?: string
          neighborhood?: string
          number?: string
          state?: string
          street?: string
          type?: string
          user_id: string
          zip_code?: string
        }
        Update: {
          city?: string
          complement?: string | null
          created_at?: string
          id?: number
          is_default?: boolean
          label?: string
          neighborhood?: string
          number?: string
          state?: string
          street?: string
          type?: string
          user_id?: string
          zip_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliate_campaigns: {
        Row: {
          affiliate_code: string
          affiliate_url: string
          campaign_name: string
          created_at: string
          id: number
          is_active: boolean
          notes: string
          platform: string
          updated_at: string
        }
        Insert: {
          affiliate_code?: string
          affiliate_url?: string
          campaign_name?: string
          created_at?: string
          id?: number
          is_active?: boolean
          notes?: string
          platform: string
          updated_at?: string
        }
        Update: {
          affiliate_code?: string
          affiliate_url?: string
          campaign_name?: string
          created_at?: string
          id?: number
          is_active?: boolean
          notes?: string
          platform?: string
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          emoji: string | null
          id: number
          image_url: string | null
          name: string
          slug: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          emoji?: string | null
          id?: number
          image_url?: string | null
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          emoji?: string | null
          id?: number
          image_url?: string | null
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      coupons: {
        Row: {
          code: string
          created_at: string
          expires_at: string | null
          id: number
          is_active: boolean
          max_uses: number
          min_purchase: number
          type: string
          used_count: number
          value: number
        }
        Insert: {
          code: string
          created_at?: string
          expires_at?: string | null
          id?: number
          is_active?: boolean
          max_uses?: number
          min_purchase?: number
          type?: string
          used_count?: number
          value?: number
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string | null
          id?: number
          is_active?: boolean
          max_uses?: number
          min_purchase?: number
          type?: string
          used_count?: number
          value?: number
        }
        Relationships: []
      }
      email_logs: {
        Row: {
          created_at: string
          error_message: string | null
          id: number
          payload: Json | null
          recipient: string
          resend_id: string | null
          status: string
          subject: string
          template_type: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: number
          payload?: Json | null
          recipient: string
          resend_id?: string | null
          status?: string
          subject: string
          template_type: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: number
          payload?: Json | null
          recipient?: string
          resend_id?: string | null
          status?: string
          subject?: string
          template_type?: string
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          active: boolean
          blocks: Json
          content: string
          created_at: string
          description: string
          id: string
          name: string
          subject: string
          type: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          blocks?: Json
          content?: string
          created_at?: string
          description?: string
          id?: string
          name: string
          subject?: string
          type: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          blocks?: Json
          content?: string
          created_at?: string
          description?: string
          id?: string
          name?: string
          subject?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      marketplace_clicks: {
        Row: {
          clicked_at: string
          id: number
          platform: string
          product_id: number
        }
        Insert: {
          clicked_at?: string
          id?: number
          platform: string
          product_id: number
        }
        Update: {
          clicked_at?: string
          id?: number
          platform?: string
          product_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_clicks_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_links: {
        Row: {
          affiliate_code: string
          created_at: string
          id: number
          is_active: boolean
          link_type: string
          platform: string
          product_id: number
          show_on_product: boolean
          updated_at: string
          url: string
        }
        Insert: {
          affiliate_code?: string
          created_at?: string
          id?: number
          is_active?: boolean
          link_type?: string
          platform: string
          product_id: number
          show_on_product?: boolean
          updated_at?: string
          url?: string
        }
        Update: {
          affiliate_code?: string
          created_at?: string
          id?: number
          is_active?: boolean
          link_type?: string
          platform?: string
          product_id?: number
          show_on_product?: boolean
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_links_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          id: number
          order_id: number
          product_id: number | null
          product_name: string
          quantity: number
          total_price: number
          unit_price: number
        }
        Insert: {
          id?: number
          order_id: number
          product_id?: number | null
          product_name: string
          quantity?: number
          total_price?: number
          unit_price?: number
        }
        Update: {
          id?: number
          order_id?: number
          product_id?: number | null
          product_name?: string
          quantity?: number
          total_price?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          delivery_fee: number
          discount: number
          id: number
          notes: string | null
          order_number: string
          payment_method: string | null
          referral_code: string | null
          shipping_carrier: string | null
          shipping_cep: string | null
          shipping_estimated_days: number | null
          shipping_method_id: string | null
          shipping_method_name: string | null
          shipping_service_code: string | null
          status: string
          subtotal: number
          total: number
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          delivery_fee?: number
          discount?: number
          id?: number
          notes?: string | null
          order_number: string
          payment_method?: string | null
          referral_code?: string | null
          shipping_carrier?: string | null
          shipping_cep?: string | null
          shipping_estimated_days?: number | null
          shipping_method_id?: string | null
          shipping_method_name?: string | null
          shipping_service_code?: string | null
          status?: string
          subtotal?: number
          total?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          delivery_fee?: number
          discount?: number
          id?: number
          notes?: string | null
          order_number?: string
          payment_method?: string | null
          referral_code?: string | null
          shipping_carrier?: string | null
          shipping_cep?: string | null
          shipping_estimated_days?: number | null
          shipping_method_id?: string | null
          shipping_method_name?: string | null
          shipping_service_code?: string | null
          status?: string
          subtotal?: number
          total?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_gateway_config: {
        Row: {
          access_token: string
          created_at: string
          environment: string
          id: string
          is_configured: boolean
          public_key: string
          updated_at: string
          webhook_enabled: boolean
          webhook_secret: string
        }
        Insert: {
          access_token?: string
          created_at?: string
          environment?: string
          id?: string
          is_configured?: boolean
          public_key?: string
          updated_at?: string
          webhook_enabled?: boolean
          webhook_secret?: string
        }
        Update: {
          access_token?: string
          created_at?: string
          environment?: string
          id?: string
          is_configured?: boolean
          public_key?: string
          updated_at?: string
          webhook_enabled?: boolean
          webhook_secret?: string
        }
        Relationships: []
      }
      payment_methods: {
        Row: {
          created_at: string
          description: string
          gateway: string
          icon: string
          id: string
          is_enabled: boolean
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string
          gateway?: string
          icon?: string
          id: string
          is_enabled?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          gateway?: string
          icon?: string
          id?: string
          is_enabled?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      payment_transactions: {
        Row: {
          amount: number
          created_at: string
          external_id: string
          gateway: string
          id: number
          method: string
          order_id: number | null
          pix_copy_paste: string | null
          pix_qr_code: string | null
          pix_qr_code_base64: string | null
          raw_response: Json | null
          status: string
          updated_at: string
        }
        Insert: {
          amount?: number
          created_at?: string
          external_id?: string
          gateway?: string
          id?: number
          method?: string
          order_id?: number | null
          pix_copy_paste?: string | null
          pix_qr_code?: string | null
          pix_qr_code_base64?: string | null
          raw_response?: Json | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          external_id?: string
          gateway?: string
          id?: number
          method?: string
          order_id?: number | null
          pix_copy_paste?: string | null
          pix_qr_code?: string | null
          pix_qr_code_base64?: string | null
          raw_response?: Json | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category_id: string
          created_at: string
          description: string
          height_cm: number
          id: number
          image_url: string | null
          is_featured: boolean
          length_cm: number
          name: string
          page_content: Json | null
          price: number
          sale_price: number | null
          sku: string | null
          slug: string
          stock: number
          updated_at: string
          weight: string | null
          width_cm: number
        }
        Insert: {
          category_id: string
          created_at?: string
          description?: string
          height_cm?: number
          id?: number
          image_url?: string | null
          is_featured?: boolean
          length_cm?: number
          name: string
          page_content?: Json | null
          price?: number
          sale_price?: number | null
          sku?: string | null
          slug: string
          stock?: number
          updated_at?: string
          weight?: string | null
          width_cm?: number
        }
        Update: {
          category_id?: string
          created_at?: string
          description?: string
          height_cm?: number
          id?: number
          image_url?: string | null
          is_featured?: boolean
          length_cm?: number
          name?: string
          page_content?: Json | null
          price?: number
          sale_price?: number | null
          sku?: string | null
          slug?: string
          stock?: number
          updated_at?: string
          weight?: string | null
          width_cm?: number
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["slug"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          birthday: string | null
          cpf: string
          created_at: string
          email: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          birthday?: string | null
          cpf?: string
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          birthday?: string | null
          cpf?: string
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      referral_codes: {
        Row: {
          code: string
          created_at: string
          id: number
          user_id: string
          uses: number
        }
        Insert: {
          code: string
          created_at?: string
          id?: number
          user_id: string
          uses?: number
        }
        Update: {
          code?: string
          created_at?: string
          id?: number
          user_id?: string
          uses?: number
        }
        Relationships: []
      }
      shipping_gateway_config: {
        Row: {
          access_token: string
          client_id: string
          client_secret: string
          created_at: string
          environment: string
          id: string
          is_configured: boolean
          origin_zip_code: string
          refresh_token: string
          sender_name: string
          sender_phone: string
          updated_at: string
          webhook_enabled: boolean
        }
        Insert: {
          access_token?: string
          client_id?: string
          client_secret?: string
          created_at?: string
          environment?: string
          id?: string
          is_configured?: boolean
          origin_zip_code?: string
          refresh_token?: string
          sender_name?: string
          sender_phone?: string
          updated_at?: string
          webhook_enabled?: boolean
        }
        Update: {
          access_token?: string
          client_id?: string
          client_secret?: string
          created_at?: string
          environment?: string
          id?: string
          is_configured?: boolean
          origin_zip_code?: string
          refresh_token?: string
          sender_name?: string
          sender_phone?: string
          updated_at?: string
          webhook_enabled?: boolean
        }
        Relationships: []
      }
      shipping_methods: {
        Row: {
          created_at: string
          description: string
          gateway: string
          icon: string
          id: string
          is_enabled: boolean
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string
          gateway?: string
          icon?: string
          id: string
          is_enabled?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          gateway?: string
          icon?: string
          id?: string
          is_enabled?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      shipping_rules: {
        Row: {
          config: Json
          created_at: string
          description: string
          id: string
          is_enabled: boolean
          rule_type: string
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          config?: Json
          created_at?: string
          description?: string
          id: string
          is_enabled?: boolean
          rule_type?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Update: {
          config?: Json
          created_at?: string
          description?: string
          id?: string
          is_enabled?: boolean
          rule_type?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      uai_coin_config: {
        Row: {
          conversion_rate: number
          description: string
          earn_rules: Json
          id: number
          is_active: boolean
          min_redemption: number
          program_name: string
          updated_at: string
        }
        Insert: {
          conversion_rate?: number
          description?: string
          earn_rules?: Json
          id?: number
          is_active?: boolean
          min_redemption?: number
          program_name?: string
          updated_at?: string
        }
        Update: {
          conversion_rate?: number
          description?: string
          earn_rules?: Json
          id?: number
          is_active?: boolean
          min_redemption?: number
          program_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      uai_coin_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          id: number
          order_id: number | null
          type: string
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: number
          order_id?: number | null
          type?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: number
          order_id?: number | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "uai_coin_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uai_coin_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
