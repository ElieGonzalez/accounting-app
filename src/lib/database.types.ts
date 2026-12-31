export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          role: "super_admin" | "admin" | "assistant";
          is_approved: boolean;
          created_at: string;
        };
        Insert: {
          id: string;
          email: string;
          role?: "super_admin" | "admin" | "assistant";
          is_approved?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          role?: "super_admin" | "admin" | "assistant";
          is_approved?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      accountant_settings: {
        Row: {
          id: string;
          name: string;
          cpc: string;
          address: string | null;
          phone: string | null;
          email: string | null;
          is_app_active: boolean;
        };
        Insert: {
          id?: string;
          name: string;
          cpc: string;
          address?: string | null;
          phone?: string | null;
          email?: string | null;
          is_app_active?: boolean;
        };
        Update: {
          id?: string;
          name?: string;
          cpc?: string;
          address?: string | null;
          phone?: string | null;
          email?: string | null;
          is_app_active?: boolean;
        };
        Relationships: [];
      };
      clients: {
        Row: {
          id: string;
          created_at: string;
          created_by: string | null;
          full_name: string;
          document_id: string;
          nationality: string | null;
          profession: string | null;
          role: string | null;
          company: string | null;
          address: string | null;
          phone: string | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          created_by?: string | null;
          full_name: string;
          document_id: string;
          nationality?: string | null;
          profession?: string | null;
          role?: string | null;
          company?: string | null;
          address?: string | null;
          phone?: string | null;
        };
        Update: {
          id?: string;
          created_at?: string;
          created_by?: string | null;
          full_name?: string;
          document_id?: string;
          nationality?: string | null;
          profession?: string | null;
          role?: string | null;
          company?: string | null;
          address?: string | null;
          phone?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "clients_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      reports: {
        Row: {
          id: string;
          created_at: string;
          created_by: string | null;
          client_id: string | null;
          report_type: string;
          period_start: string;
          period_end: string;
          target_entity: string | null;
          issue_city: string | null;
          issue_date: string;
          bcv_rate: number | null;
          total_bs: number | null;
          total_usd: number | null;
          file_url: string | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          created_by?: string | null;
          client_id?: string | null;
          report_type?: string;
          period_start: string;
          period_end: string;
          target_entity?: string | null;
          issue_city?: string | null;
          issue_date: string;
          bcv_rate?: number | null;
          total_bs?: number | null;
          total_usd?: number | null;
          file_url?: string | null;
        };
        Update: {
          id?: string;
          created_at?: string;
          created_by?: string | null;
          client_id?: string | null;
          report_type?: string;
          period_start?: string;
          period_end?: string;
          target_entity?: string | null;
          issue_city?: string | null;
          issue_date?: string;
          bcv_rate?: number | null;
          total_bs?: number | null;
          total_usd?: number | null;
          file_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "reports_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          }
        ];
      };
      income_items: {
        Row: {
          id: string;
          report_id: string | null;
          description: string;
          amount_bs: number;
          amount_usd: number;
        };
        Insert: {
          id?: string;
          report_id?: string | null;
          description: string;
          amount_bs?: number;
          amount_usd?: number;
        };
        Update: {
          id?: string;
          report_id?: string | null;
          description?: string;
          amount_bs?: number;
          amount_usd?: number;
        };
        Relationships: [
          {
            foreignKeyName: "income_items_report_id_fkey";
            columns: ["report_id"];
            isOneToOne: false;
            referencedRelation: "reports";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

// Helper types
export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type InsertTables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type UpdateTables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
