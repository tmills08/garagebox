export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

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
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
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
      makes: {
        Row: {
          created_at: string;
          id: number;
          name: string;
          nhtsa_make_id: number | null;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          name: string;
          nhtsa_make_id?: number | null;
          slug: string;
        };
        Update: {
          created_at?: string;
          id?: never;
          name?: string;
          nhtsa_make_id?: number | null;
          slug?: string;
        };
        Relationships: [];
      };
      model_years: {
        Row: {
          created_at: string;
          id: number;
          image_url: string | null;
          model_id: number;
          owner_count: number;
          rating_avg: number | null;
          rating_count: number;
          rating_score: number | null;
          review_count: number;
          year: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          image_url?: string | null;
          model_id: number;
          owner_count?: number;
          rating_avg?: number | null;
          rating_count?: number;
          rating_score?: never;
          review_count?: number;
          year: number;
        };
        Update: {
          created_at?: string;
          id?: never;
          image_url?: string | null;
          model_id?: number;
          owner_count?: number;
          rating_avg?: number | null;
          rating_count?: number;
          rating_score?: never;
          review_count?: number;
          year?: number;
        };
        Relationships: [
          {
            foreignKeyName: "model_years_model_id_fkey";
            columns: ["model_id"];
            isOneToOne: false;
            referencedRelation: "model_year_details";
            referencedColumns: ["model_id"];
          },
          {
            foreignKeyName: "model_years_model_id_fkey";
            columns: ["model_id"];
            isOneToOne: false;
            referencedRelation: "models";
            referencedColumns: ["id"];
          },
        ];
      };
      models: {
        Row: {
          aliases: string[];
          created_at: string;
          id: number;
          image_url: string | null;
          make_id: number;
          name: string;
          nhtsa_model_id: number | null;
          search_text: string;
          slug: string;
          vehicle_type: string;
        };
        ComputedFields: never;
        Insert: {
          aliases?: string[];
          created_at?: string;
          id?: never;
          image_url?: string | null;
          make_id: number;
          name: string;
          nhtsa_model_id?: number | null;
          search_text?: string;
          slug: string;
          vehicle_type?: string;
        };
        Update: {
          aliases?: string[];
          created_at?: string;
          id?: never;
          image_url?: string | null;
          make_id?: number;
          name?: string;
          nhtsa_model_id?: number | null;
          search_text?: string;
          slug?: string;
          vehicle_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "models_make_id_fkey";
            columns: ["make_id"];
            isOneToOne: false;
            referencedRelation: "makes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "models_make_id_fkey";
            columns: ["make_id"];
            isOneToOne: false;
            referencedRelation: "model_year_details";
            referencedColumns: ["make_id"];
          },
        ];
      };
      ownership_problems: {
        Row: {
          ownership_id: string;
          tag_id: number;
        };
        ComputedFields: never;
        Insert: {
          ownership_id: string;
          tag_id: number;
        };
        Update: {
          ownership_id?: string;
          tag_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: "ownership_problems_ownership_id_fkey";
            columns: ["ownership_id"];
            isOneToOne: false;
            referencedRelation: "ownerships";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ownership_problems_tag_id_fkey";
            columns: ["tag_id"];
            isOneToOne: false;
            referencedRelation: "model_year_problem_counts";
            referencedColumns: ["tag_id"];
          },
          {
            foreignKeyName: "ownership_problems_tag_id_fkey";
            columns: ["tag_id"];
            isOneToOne: false;
            referencedRelation: "problem_tags";
            referencedColumns: ["id"];
          },
        ];
      };
      ownerships: {
        Row: {
          created_at: string;
          id: string;
          mileage_end: number | null;
          mileage_start: number | null;
          model_year_id: number;
          owned_from: string;
          owned_until: string | null;
          rating: number;
          review: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          mileage_end?: number | null;
          mileage_start?: number | null;
          model_year_id: number;
          owned_from: string;
          owned_until?: string | null;
          rating: number;
          review?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          mileage_end?: number | null;
          mileage_start?: number | null;
          model_year_id?: number;
          owned_from?: string;
          owned_until?: string | null;
          rating?: number;
          review?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ownerships_model_year_id_fkey";
            columns: ["model_year_id"];
            isOneToOne: false;
            referencedRelation: "model_year_details";
            referencedColumns: ["model_year_id"];
          },
          {
            foreignKeyName: "ownerships_model_year_id_fkey";
            columns: ["model_year_id"];
            isOneToOne: false;
            referencedRelation: "model_years";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ownerships_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      problem_tags: {
        Row: {
          id: number;
          label: string;
          slug: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          id?: never;
          label: string;
          slug: string;
          sort_order?: number;
        };
        Update: {
          id?: never;
          label?: string;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          bio: string | null;
          created_at: string;
          display_name: string | null;
          id: string;
          is_demo: boolean;
          location: string | null;
          updated_at: string;
          username: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          bio?: string | null;
          created_at?: string;
          display_name?: string | null;
          id: string;
          is_demo?: boolean;
          location?: string | null;
          updated_at?: string;
          username: string;
        };
        Update: {
          avatar_url?: string | null;
          bio?: string | null;
          created_at?: string;
          display_name?: string | null;
          id?: string;
          is_demo?: boolean;
          location?: string | null;
          updated_at?: string;
          username?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      model_year_details: {
        Row: {
          image_url: string | null;
          make_id: number;
          make_name: string;
          make_slug: string;
          model_id: number;
          model_name: string;
          model_slug: string;
          model_year_id: number;
          owner_count: number;
          rating_avg: number | null;
          rating_count: number;
          rating_score: number | null;
          review_count: number;
          vehicle_type: string;
          year: number;
        };
        ComputedFields: never;
        Relationships: [];
      };
      model_year_problem_counts: {
        Row: {
          label: string;
          model_year_id: number;
          report_count: number | null;
          slug: string;
          tag_id: number;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "ownerships_model_year_id_fkey";
            columns: ["model_year_id"];
            isOneToOne: false;
            referencedRelation: "model_year_details";
            referencedColumns: ["model_year_id"];
          },
          {
            foreignKeyName: "ownerships_model_year_id_fkey";
            columns: ["model_year_id"];
            isOneToOne: false;
            referencedRelation: "model_years";
            referencedColumns: ["id"];
          },
        ];
      };
      model_year_rating_counts: {
        Row: {
          model_year_id: number;
          rating: number | null;
          rating_count: number | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "ownerships_model_year_id_fkey";
            columns: ["model_year_id"];
            isOneToOne: false;
            referencedRelation: "model_year_details";
            referencedColumns: ["model_year_id"];
          },
          {
            foreignKeyName: "ownerships_model_year_id_fkey";
            columns: ["model_year_id"];
            isOneToOne: false;
            referencedRelation: "model_years";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      is_reserved_username: { Args: { name: string }; Returns: boolean };
      normalize_search: { Args: { input: string }; Returns: string };
      refresh_model_year_stats: { Args: { target_model_year_id: number }; Returns: undefined };
      save_ownership: {
        Args: {
          p_mileage_end?: number;
          p_mileage_start?: number;
          p_model_year_id: number;
          p_owned_from: string;
          p_owned_until?: string;
          p_ownership_id?: string;
          p_problem_slugs?: string[];
          p_rating: number;
          p_review?: string;
        };
        Returns: string;
      };
      search_vehicles: {
        Args: { max_results?: number; query: string };
        Returns: {
          first_year: number;
          kind: string;
          last_year: number;
          make_name: string;
          make_slug: string;
          model_id: number;
          model_name: string;
          model_slug: string;
          model_year_id: number;
          owner_count: number;
          rating_avg: number;
          vehicle_type: string;
          year: number;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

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
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
