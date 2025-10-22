export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          telegram_id: string | null
          username: string
          first_name: string
          last_name: string | null
          avatar_url: string | null
          level: number
          total_xp: number
          current_xp: number
          rank: string
          reliability_score: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          telegram_id?: string | null
          username: string
          first_name: string
          last_name?: string | null
          avatar_url?: string | null
          level?: number
          total_xp?: number
          current_xp?: number
          rank?: string
          reliability_score?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          telegram_id?: string | null
          username?: string
          first_name?: string
          last_name?: string | null
          avatar_url?: string | null
          level?: number
          total_xp?: number
          current_xp?: number
          rank?: string
          reliability_score?: number
          created_at?: string
          updated_at?: string
        }
      }

      markers: {
        Row: {
          id: string
          type: 'dps' | 'accident' | 'sos' | 'other'
          subtype: string | null
          lat: number
          lng: number
          description: string | null
          user_id: string
          city: string | null
          reliability: number
          created_at: string
          updated_at: string
          deleted_at: string | null
        }
        Insert: {
          id?: string
          type: 'dps' | 'accident' | 'sos' | 'other'
          subtype?: string | null
          lat: number
          lng: number
          description?: string | null
          user_id: string
          city?: string | null
          reliability?: number
          created_at?: string
          updated_at?: string
          deleted_at?: string | null
        }
        Update: {
          id?: string
          type?: 'dps' | 'accident' | 'sos' | 'other'
          subtype?: string | null
          lat?: number
          lng?: number
          description?: string | null
          user_id?: string
          city?: string | null
          reliability?: number
          created_at?: string
          updated_at?: string
          deleted_at?: string | null
        }
      }

      marker_confirmations: {
        Row: {
          id: string
          marker_id: string
          user_id: string
          action: 'confirm' | 'cancel'
          reason: string | null
          created_at: string
        }
        Insert: {
          id?: string
          marker_id: string
          user_id: string
          action: 'confirm' | 'cancel'
          reason?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          marker_id?: string
          user_id?: string
          action?: 'confirm' | 'cancel'
          reason?: string | null
          created_at?: string
        }
      }

      achievements: {
        Row: {
          id: string
          name: string
          description: string
          icon: string
          points: number
          category: string
          requirement: number
          rarity: 'common' | 'rare' | 'epic' | 'legendary'
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          description: string
          icon: string
          points: number
          category: string
          requirement: number
          rarity: 'common' | 'rare' | 'epic' | 'legendary'
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string
          icon?: string
          points?: number
          category?: string
          requirement?: number
          rarity?: 'common' | 'rare' | 'epic' | 'legendary'
          created_at?: string
        }
      }

      user_achievements: {
        Row: {
          id: string
          user_id: string
          achievement_id: string
          progress: number
          unlocked: boolean
          unlocked_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          achievement_id: string
          progress?: number
          unlocked?: boolean
          unlocked_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          achievement_id?: string
          progress?: number
          unlocked?: boolean
          unlocked_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }

      daily_quests: {
        Row: {
          id: string
          user_id: string
          quest_name: string
          description: string
          reward: number
          progress: number
          target: number
          completed: boolean
          expires_at: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          quest_name: string
          description: string
          reward: number
          progress?: number
          target: number
          completed?: boolean
          expires_at: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          quest_name?: string
          description?: string
          reward?: number
          progress?: number
          target?: number
          completed?: boolean
          expires_at?: string
          created_at?: string
        }
      }

      routes: {
        Row: {
          id: string
          user_id: string
          name: string
          points: Json
          color: string
          notifications: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          points: Json
          color?: string
          notifications?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          points?: Json
          color?: string
          notifications?: boolean
          created_at?: string
          updated_at?: string
        }
      }

      push_subscriptions: {
        Row: {
          id: string
          user_id: string
          endpoint: string
          keys: Json
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          endpoint: string
          keys: Json
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          endpoint?: string
          keys?: Json
          created_at?: string
        }
      }
    }
    Views: {
      leaderboard: {
        Row: {
          rank: number | null
          user_id: string | null
          username: string | null
          first_name: string | null
          last_name: string | null
          level: number | null
          total_xp: number | null
          markers_created: number | null
          confirmations: number | null
          reliability_score: number | null
          achievements_count: number | null
        }
      }
    }
    Functions: {
      get_leaderboard: {
        Args: {
          category: string
          period: string
          limit_count: number
        }
        Returns: {
          rank: number
          user_id: string
          username: string
          first_name: string
          last_name: string
          level: number
          total_xp: number
          markers_created: number
          confirmations: number
          reliability_score: number
          achievements_count: number
        }[]
      }

      update_user_xp: {
        Args: {
          user_id: string
          xp_amount: number
        }
        Returns: {
          new_level: number
          new_total_xp: number
          leveled_up: boolean
        }
      }

      sync_offline_data: {
        Args: {
          user_id: string
          offline_data: Json
        }
        Returns: {
          success: boolean
          synced_count: number
        }
      }
    }
    Enums: {
      marker_type: 'dps' | 'accident' | 'sos' | 'other'
      achievement_rarity: 'common' | 'rare' | 'epic' | 'legendary'
      confirmation_action: 'confirm' | 'cancel'
    }
  }
}
