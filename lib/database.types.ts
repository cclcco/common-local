export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string;
          actor_id: string | null;
          at: string;
          details: Json | null;
          id: number;
          target_id: string | null;
          target_table: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          at?: string;
          details?: Json | null;
          id?: never;
          target_id?: string | null;
          target_table: string;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          at?: string;
          details?: Json | null;
          id?: never;
          target_id?: string | null;
          target_table?: string;
        };
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      business_service_areas: {
        Row: {
          business_id: string;
          postcode_id: string;
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          postcode_id: string;
        };
        Update: {
          business_id?: string;
          postcode_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "business_service_areas_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "admin_listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "business_service_areas_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "business_service_areas_postcode_id_fkey";
            columns: ["postcode_id"];
            isOneToOne: false;
            referencedRelation: "postcodes";
            referencedColumns: ["id"];
          },
        ];
      };
      businesses: {
        Row: {
          abn: string | null;
          address: string | null;
          category_id: string | null;
          created_at: string;
          description: string | null;
          email: string | null;
          facebook_url: string | null;
          hours: string | null;
          id: string;
          instagram_url: string | null;
          last_checked_at: string | null;
          listing_type: Database["public"]["Enums"]["listing_type"];
          name: string;
          owner_id: string | null;
          phone: string | null;
          possible_duplicate_of: string | null;
          postcode_id: string | null;
          premise_type: string | null;
          slug: string;
          source: Database["public"]["Enums"]["listing_source"];
          source_detail: string | null;
          source_url: string | null;
          status: Database["public"]["Enums"]["listing_status"];
          suburb: string | null;
          tier_id: number | null;
          town_id: string;
          updated_at: string;
          video_uid: string | null;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          abn?: string | null;
          address?: string | null;
          category_id?: string | null;
          created_at?: string;
          description?: string | null;
          email?: string | null;
          facebook_url?: string | null;
          hours?: string | null;
          id?: string;
          instagram_url?: string | null;
          last_checked_at?: string | null;
          listing_type?: Database["public"]["Enums"]["listing_type"];
          name: string;
          owner_id?: string | null;
          phone?: string | null;
          possible_duplicate_of?: string | null;
          postcode_id?: string | null;
          premise_type?: string | null;
          slug: string;
          source?: Database["public"]["Enums"]["listing_source"];
          source_detail?: string | null;
          source_url?: string | null;
          status?: Database["public"]["Enums"]["listing_status"];
          suburb?: string | null;
          tier_id?: number | null;
          town_id: string;
          updated_at?: string;
          video_uid?: string | null;
          website?: string | null;
        };
        Update: {
          abn?: string | null;
          address?: string | null;
          category_id?: string | null;
          created_at?: string;
          description?: string | null;
          email?: string | null;
          facebook_url?: string | null;
          hours?: string | null;
          id?: string;
          instagram_url?: string | null;
          last_checked_at?: string | null;
          listing_type?: Database["public"]["Enums"]["listing_type"];
          name?: string;
          owner_id?: string | null;
          phone?: string | null;
          possible_duplicate_of?: string | null;
          postcode_id?: string | null;
          premise_type?: string | null;
          slug?: string;
          source?: Database["public"]["Enums"]["listing_source"];
          source_detail?: string | null;
          source_url?: string | null;
          status?: Database["public"]["Enums"]["listing_status"];
          suburb?: string | null;
          tier_id?: number | null;
          town_id?: string;
          updated_at?: string;
          video_uid?: string | null;
          website?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "businesses_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "businesses_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "businesses_possible_duplicate_of_fkey";
            columns: ["possible_duplicate_of"];
            isOneToOne: false;
            referencedRelation: "admin_listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "businesses_possible_duplicate_of_fkey";
            columns: ["possible_duplicate_of"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "businesses_postcode_id_fkey";
            columns: ["postcode_id"];
            isOneToOne: false;
            referencedRelation: "postcodes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "businesses_tier_id_fkey";
            columns: ["tier_id"];
            isOneToOne: false;
            referencedRelation: "ownership_tiers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "businesses_town_id_fkey";
            columns: ["town_id"];
            isOneToOne: false;
            referencedRelation: "towns";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          parent_id: string | null;
          slug: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          name: string;
          parent_id?: string | null;
          slug: string;
          sort_order?: number;
        };
        Update: {
          id?: string;
          name?: string;
          parent_id?: string | null;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      claims: {
        Row: {
          abn: string | null;
          business_id: string;
          contact_email: string | null;
          contact_name: string | null;
          contact_phone: string | null;
          created_at: string;
          evidence: string | null;
          id: string;
          requested_tier_id: number | null;
          review_note: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          role: string | null;
          status: Database["public"]["Enums"]["request_status"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          abn?: string | null;
          business_id: string;
          contact_email?: string | null;
          contact_name?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          evidence?: string | null;
          id?: string;
          requested_tier_id?: number | null;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          role?: string | null;
          status?: Database["public"]["Enums"]["request_status"];
          user_id: string;
        };
        Update: {
          abn?: string | null;
          business_id?: string;
          contact_email?: string | null;
          contact_name?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          evidence?: string | null;
          id?: string;
          requested_tier_id?: number | null;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          role?: string | null;
          status?: Database["public"]["Enums"]["request_status"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "claims_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "admin_listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "claims_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "claims_requested_tier_id_fkey";
            columns: ["requested_tier_id"];
            isOneToOne: false;
            referencedRelation: "ownership_tiers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "claims_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "claims_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      edit_requests: {
        Row: {
          business_id: string;
          changes: NonNullable<Json>;
          created_at: string;
          id: string;
          note: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database["public"]["Enums"]["request_status"];
          submitted_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          changes: NonNullable<Json>;
          created_at?: string;
          id?: string;
          note?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["request_status"];
          submitted_by?: string | null;
        };
        Update: {
          business_id?: string;
          changes?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          note?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["request_status"];
          submitted_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "edit_requests_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "admin_listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "edit_requests_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "edit_requests_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "edit_requests_submitted_by_fkey";
            columns: ["submitted_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      ownership_tiers: {
        Row: {
          description: string | null;
          id: number;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          id: number;
          name: string;
        };
        Update: {
          description?: string | null;
          id?: number;
          name?: string;
        };
        Relationships: [];
      };
      postcodes: {
        Row: {
          id: string;
          postcode: string;
          suburb: string;
          town_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          postcode: string;
          suburb: string;
          town_id: string;
        };
        Update: {
          id?: string;
          postcode?: string;
          suburb?: string;
          town_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "postcodes_town_id_fkey";
            columns: ["town_id"];
            isOneToOne: false;
            referencedRelation: "towns";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string | null;
          id: string;
          role: Database["public"]["Enums"]["user_role"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_name?: string | null;
          id: string;
          role?: Database["public"]["Enums"]["user_role"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_name?: string | null;
          id?: string;
          role?: Database["public"]["Enums"]["user_role"];
          updated_at?: string;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          business_id: string;
          created_at: string;
          id: string;
          note: string | null;
          reason: string;
          reported_by: string | null;
          resolved: boolean;
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          created_at?: string;
          id?: string;
          note?: string | null;
          reason: string;
          reported_by?: string | null;
          resolved?: boolean;
        };
        Update: {
          business_id?: string;
          created_at?: string;
          id?: string;
          note?: string | null;
          reason?: string;
          reported_by?: string | null;
          resolved?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "reports_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "admin_listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_reported_by_fkey";
            columns: ["reported_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      towns: {
        Row: {
          created_at: string;
          id: string;
          is_live: boolean;
          name: string;
          slug: string;
          state: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_live?: boolean;
          name: string;
          slug: string;
          state?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_live?: boolean;
          name?: string;
          slug?: string;
          state?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      admin_listings: {
        Row: {
          abn: string | null;
          category: string | null;
          id: string;
          is_possible_duplicate: boolean | null;
          is_reported: boolean | null;
          is_stale: boolean | null;
          last_checked_at: string | null;
          listing_type: Database["public"]["Enums"]["listing_type"];
          name: string;
          phone: string | null;
          slug: string;
          source: Database["public"]["Enums"]["listing_source"];
          source_detail: string | null;
          status: Database["public"]["Enums"]["listing_status"];
          suburb: string | null;
          tier: string | null;
          town_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "businesses_town_id_fkey";
            columns: ["town_id"];
            isOneToOne: false;
            referencedRelation: "towns";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      approve_claim: {
        Args: { p_claim_id: string; p_note?: string; p_tier_id: number };
        Returns: undefined;
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      reject_claim: {
        Args: { p_claim_id: string; p_note?: string };
        Returns: undefined;
      };
      submit_report: {
        Args: { p_business_id: string; p_note?: string; p_reason: string };
        Returns: undefined;
      };
    };
    Enums: {
      listing_source: "owner" | "public" | "facebook_group" | "admin";
      listing_status: "draft" | "published" | "hidden" | "closed";
      listing_type: "community" | "owner_approved";
      request_status: "pending" | "approved" | "rejected";
      user_role: "resident" | "owner" | "admin";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      listing_source: ["owner", "public", "facebook_group", "admin"],
      listing_status: ["draft", "published", "hidden", "closed"],
      listing_type: ["community", "owner_approved"],
      request_status: ["pending", "approved", "rejected"],
      user_role: ["resident", "owner", "admin"],
    },
  },
} as const;
