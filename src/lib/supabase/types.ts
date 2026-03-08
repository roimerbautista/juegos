export type Database = {
  public: {
    Tables: {
      rooms: {
        Row: {
          id: string;
          code: string;
          host_id: string;
          current_game: string | null;
          status: 'waiting' | 'playing' | 'finished';
          settings: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          host_id: string;
          current_game?: string | null;
          status?: 'waiting' | 'playing' | 'finished';
          settings?: Record<string, unknown>;
          created_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          host_id?: string;
          current_game?: string | null;
          status?: 'waiting' | 'playing' | 'finished';
          settings?: Record<string, unknown>;
          created_at?: string;
        };
      };
      players: {
        Row: {
          id: string;
          room_id: string;
          nickname: string;
          avatar: string;
          score_total: number;
          is_host: boolean;
          is_ready: boolean;
          connected: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          room_id: string;
          nickname: string;
          avatar: string;
          score_total?: number;
          is_host?: boolean;
          is_ready?: boolean;
          connected?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          room_id?: string;
          nickname?: string;
          avatar?: string;
          score_total?: number;
          is_host?: boolean;
          is_ready?: boolean;
          connected?: boolean;
          created_at?: string;
        };
      };
      game_state: {
        Row: {
          id: string;
          room_id: string;
          game_type: string;
          round: number;
          phase: string;
          data: Record<string, unknown>;
          updated_at: string;
        };
        Insert: {
          id?: string;
          room_id: string;
          game_type: string;
          round?: number;
          phase: string;
          data?: Record<string, unknown>;
          updated_at?: string;
        };
        Update: {
          id?: string;
          room_id?: string;
          game_type?: string;
          round?: number;
          phase?: string;
          data?: Record<string, unknown>;
          updated_at?: string;
        };
      };
      game_events: {
        Row: {
          id: string;
          room_id: string;
          player_id: string;
          event_type: string;
          payload: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          room_id: string;
          player_id: string;
          event_type: string;
          payload?: Record<string, unknown>;
          created_at?: string;
        };
        Update: {
          id?: string;
          room_id?: string;
          player_id?: string;
          event_type?: string;
          payload?: Record<string, unknown>;
          created_at?: string;
        };
      };
    };
    Views: {};
    Functions: {};
    Enums: {};
  };
};
