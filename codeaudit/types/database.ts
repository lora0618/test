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
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          updated_at?: string
        }
      }
      subscriptions: {
        Row: {
          id: string
          user_id: string
          plan: 'free' | 'pro' | 'team'
          status: 'active' | 'past_due' | 'canceled' | 'trialing'
          paddle_sub_id: string | null
          paddle_customer_id: string | null
          renews_at: string | null
          canceled_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          plan?: 'free' | 'pro' | 'team'
          status?: 'active' | 'past_due' | 'canceled' | 'trialing'
          paddle_sub_id?: string | null
          paddle_customer_id?: string | null
          renews_at?: string | null
          canceled_at?: string | null
        }
        Update: {
          plan?: 'free' | 'pro' | 'team'
          status?: 'active' | 'past_due' | 'canceled' | 'trialing'
          paddle_sub_id?: string | null
          paddle_customer_id?: string | null
          renews_at?: string | null
          canceled_at?: string | null
          updated_at?: string
        }
      }
      scans: {
        Row: {
          id: string
          user_id: string
          mode: 'code' | 'website'
          source_type: 'zip' | 'git_url' | 'url'
          target: string
          status: 'queued' | 'scanning' | 'done' | 'error'
          error_message: string | null
          summary_score: number | null
          summary_text: string | null
          created_at: string
          completed_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          mode: 'code' | 'website'
          source_type: 'zip' | 'git_url' | 'url'
          target: string
          status?: 'queued' | 'scanning' | 'done' | 'error'
          error_message?: string | null
          summary_score?: number | null
          summary_text?: string | null
          created_at?: string
          completed_at?: string | null
        }
        Update: {
          status?: 'queued' | 'scanning' | 'done' | 'error'
          error_message?: string | null
          summary_score?: number | null
          summary_text?: string | null
          completed_at?: string | null
        }
      }
      findings: {
        Row: {
          id: string
          scan_id: string
          engine: 'opengrep' | 'gitleaks' | 'trufflehog' | 'osv' | 'nuclei'
          severity: 'critical' | 'high' | 'medium' | 'low' | 'info'
          category: 'auth' | 'secrets' | 'dependency' | 'injection' | 'headers' | 'exposure' | 'tls' | 'misconfiguration' | 'other'
          location: string
          title: string
          title_plain: string | null
          explanation: string | null
          fix_for_ai: string | null
          raw_data: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          scan_id: string
          engine: 'opengrep' | 'gitleaks' | 'trufflehog' | 'osv' | 'nuclei'
          severity: 'critical' | 'high' | 'medium' | 'low' | 'info'
          category: 'auth' | 'secrets' | 'dependency' | 'injection' | 'headers' | 'exposure' | 'tls' | 'misconfiguration' | 'other'
          location: string
          title: string
          title_plain?: string | null
          explanation?: string | null
          fix_for_ai?: string | null
          raw_data?: Json | null
        }
        Update: {
          title_plain?: string | null
          explanation?: string | null
          fix_for_ai?: string | null
        }
      }
      free_scan_usage: {
        Row: {
          user_id: string
          scans_used: number
          updated_at: string
        }
        Insert: {
          user_id: string
          scans_used?: number
          updated_at?: string
        }
        Update: {
          scans_used?: number
          updated_at?: string
        }
      }
    }
  }
}

export type Scan = Database['public']['Tables']['scans']['Row']
export type Finding = Database['public']['Tables']['findings']['Row']
export type Subscription = Database['public']['Tables']['subscriptions']['Row']
export type Profile = Database['public']['Tables']['profiles']['Row']
