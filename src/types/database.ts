export type UserRole = "user" | "admin";

export const TICKET_CATEGORIES = [
  "Hardware",
  "Software",
  "Network",
  "Account",
] as const;

export type TicketCategory = (typeof TICKET_CATEGORIES)[number];

export const TICKET_PRIORITIES = ["low", "medium", "high"] as const;

export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export const TICKET_STATUSES = ["open", "in_progress", "resolved"] as const;

export type TicketStatus = (typeof TICKET_STATUSES)[number];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          role: UserRole;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          role?: UserRole;
          created_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          role?: UserRole;
          created_at?: string;
        };
        Relationships: [];
      };
      tickets: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string;
          category: TicketCategory;
          priority: TicketPriority;
          status: TicketStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description: string;
          category: TicketCategory;
          priority?: TicketPriority;
          status?: TicketStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string;
          category?: TicketCategory;
          priority?: TicketPriority;
          status?: TicketStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tickets_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      ticket_comments: {
        Row: {
          id: string;
          ticket_id: string;
          user_id: string;
          message: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          ticket_id: string;
          user_id: string;
          message: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          ticket_id?: string;
          user_id?: string;
          message?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ticket_comments_ticket_id_fkey";
            columns: ["ticket_id"];
            isOneToOne: false;
            referencedRelation: "tickets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ticket_comments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      app_settings: {
        Row: {
          id: number;
          telegram_enabled: boolean;
          telegram_bot_token: string;
          telegram_chat_id: string;
          notify_on_new_ticket: boolean;
          notify_on_status_change: boolean;
          notify_on_comment: boolean;
          updated_at: string;
        };
        Insert: {
          id?: number;
          telegram_enabled?: boolean;
          telegram_bot_token?: string;
          telegram_chat_id?: string;
          notify_on_new_ticket?: boolean;
          notify_on_status_change?: boolean;
          notify_on_comment?: boolean;
          updated_at?: string;
        };
        Update: {
          id?: number;
          telegram_enabled?: boolean;
          telegram_bot_token?: string;
          telegram_chat_id?: string;
          notify_on_new_ticket?: boolean;
          notify_on_status_change?: boolean;
          notify_on_comment?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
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

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type ProfileInsert = Database["public"]["Tables"]["profiles"]["Insert"];
export type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];

export type Ticket = Database["public"]["Tables"]["tickets"]["Row"];
export type TicketInsert = Database["public"]["Tables"]["tickets"]["Insert"];
export type TicketUpdate = Database["public"]["Tables"]["tickets"]["Update"];

export type TicketComment =
  Database["public"]["Tables"]["ticket_comments"]["Row"];
export type TicketCommentInsert =
  Database["public"]["Tables"]["ticket_comments"]["Insert"];
export type TicketCommentUpdate =
  Database["public"]["Tables"]["ticket_comments"]["Update"];

export type AppSettings = Database["public"]["Tables"]["app_settings"]["Row"];
export type AppSettingsInsert =
  Database["public"]["Tables"]["app_settings"]["Insert"];
export type AppSettingsUpdate =
  Database["public"]["Tables"]["app_settings"]["Update"];

export type TicketAuthor = Pick<Profile, "id" | "full_name" | "role">;

export type TicketWithAuthor = Ticket & {
  profiles: TicketAuthor | null;
};

export type TicketCommentWithAuthor = TicketComment & {
  profiles: TicketAuthor | null;
};
