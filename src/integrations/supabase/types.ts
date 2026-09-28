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
      abandoned_carts: {
        Row: {
          amount_cents: number
          created_at: string
          currency: string
          customer_id: string | null
          email: string | null
          expires_at: string | null
          id: string
          last_recovery_at: string | null
          offer_id: string | null
          project_id: string
          recovered_order_id: string | null
          recovery_attempts: number
          session_id: string | null
          status: string
          updated_at: string
          visitor_id: string | null
        }
        Insert: {
          amount_cents?: number
          created_at?: string
          currency?: string
          customer_id?: string | null
          email?: string | null
          expires_at?: string | null
          id?: string
          last_recovery_at?: string | null
          offer_id?: string | null
          project_id: string
          recovered_order_id?: string | null
          recovery_attempts?: number
          session_id?: string | null
          status?: string
          updated_at?: string
          visitor_id?: string | null
        }
        Update: {
          amount_cents?: number
          created_at?: string
          currency?: string
          customer_id?: string | null
          email?: string | null
          expires_at?: string | null
          id?: string
          last_recovery_at?: string | null
          offer_id?: string | null
          project_id?: string
          recovered_order_id?: string | null
          recovery_attempts?: number
          session_id?: string | null
          status?: string
          updated_at?: string
          visitor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "abandoned_carts_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "abandoned_carts_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "abandoned_carts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "abandoned_carts_recovered_order_id_fkey"
            columns: ["recovered_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliate_conversions: {
        Row: {
          affiliate_id: string
          commission_cents: number
          created_at: string
          id: string
          order_id: string
          project_id: string
          status: string
        }
        Insert: {
          affiliate_id: string
          commission_cents?: number
          created_at?: string
          id?: string
          order_id: string
          project_id: string
          status?: string
        }
        Update: {
          affiliate_id?: string
          commission_cents?: number
          created_at?: string
          id?: string
          order_id?: string
          project_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_conversions_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliate_partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "affiliate_conversions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "affiliate_conversions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliate_partners: {
        Row: {
          code: string
          commission_type: string
          commission_value: number
          created_at: string
          customer_id: string | null
          email: string | null
          id: string
          name: string
          project_id: string
          status: string
          updated_at: string
        }
        Insert: {
          code: string
          commission_type?: string
          commission_value?: number
          created_at?: string
          customer_id?: string | null
          email?: string | null
          id?: string
          name: string
          project_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          code?: string
          commission_type?: string
          commission_value?: number
          created_at?: string
          customer_id?: string | null
          email?: string | null
          id?: string
          name?: string
          project_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_partners_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "affiliate_partners_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      alerts: {
        Row: {
          created_at: string
          detail: string | null
          id: string
          project_id: string
          resolved: boolean
          severity: string
          title: string
        }
        Insert: {
          created_at?: string
          detail?: string | null
          id?: string
          project_id: string
          resolved?: boolean
          severity?: string
          title: string
        }
        Update: {
          created_at?: string
          detail?: string | null
          id?: string
          project_id?: string
          resolved?: boolean
          severity?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "alerts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      attribution_results: {
        Row: {
          created_at: string
          credit_bps: number
          currency: string
          id: string
          model: string
          order_id: string
          project_id: string
          revenue_cents: number
          touchpoint_id: string | null
        }
        Insert: {
          created_at?: string
          credit_bps: number
          currency?: string
          id?: string
          model: string
          order_id: string
          project_id: string
          revenue_cents?: number
          touchpoint_id?: string | null
        }
        Update: {
          created_at?: string
          credit_bps?: number
          currency?: string
          id?: string
          model?: string
          order_id?: string
          project_id?: string
          revenue_cents?: number
          touchpoint_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attribution_results_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attribution_results_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attribution_results_touchpoint_id_fkey"
            columns: ["touchpoint_id"]
            isOneToOne: false
            referencedRelation: "attribution_touchpoints"
            referencedColumns: ["id"]
          },
        ]
      }
      attribution_settings: {
        Row: {
          default_model: string
          project_id: string
          time_decay_half_life_hours: number
          updated_at: string
        }
        Insert: {
          default_model?: string
          project_id: string
          time_decay_half_life_hours?: number
          updated_at?: string
        }
        Update: {
          default_model?: string
          project_id?: string
          time_decay_half_life_hours?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attribution_settings_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      attribution_touchpoints: {
        Row: {
          campaign: string | null
          click_id: string | null
          content: string | null
          created_at: string
          currency: string | null
          event_id: string | null
          event_name: string
          id: string
          medium: string | null
          metadata: Json
          occurred_at: string
          order_id: string | null
          project_id: string
          session_id: string | null
          source: string | null
          term: string | null
          value_cents: number | null
          visitor_id: string
        }
        Insert: {
          campaign?: string | null
          click_id?: string | null
          content?: string | null
          created_at?: string
          currency?: string | null
          event_id?: string | null
          event_name: string
          id?: string
          medium?: string | null
          metadata?: Json
          occurred_at: string
          order_id?: string | null
          project_id: string
          session_id?: string | null
          source?: string | null
          term?: string | null
          value_cents?: number | null
          visitor_id: string
        }
        Update: {
          campaign?: string | null
          click_id?: string | null
          content?: string | null
          created_at?: string
          currency?: string | null
          event_id?: string | null
          event_name?: string
          id?: string
          medium?: string | null
          metadata?: Json
          occurred_at?: string
          order_id?: string | null
          project_id?: string
          session_id?: string | null
          source?: string | null
          term?: string | null
          value_cents?: number | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attribution_touchpoints_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attribution_touchpoints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_provider_identities: {
        Row: {
          campaign_id: string
          channel: string
          created_at: string
          id: string
          project_id: string
          provider_campaign_id: string
          updated_at: string
        }
        Insert: {
          campaign_id: string
          channel: string
          created_at?: string
          id?: string
          project_id: string
          provider_campaign_id: string
          updated_at?: string
        }
        Update: {
          campaign_id?: string
          channel?: string
          created_at?: string
          id?: string
          project_id?: string
          provider_campaign_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_provider_identities_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_provider_identities_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          channel: string
          clicks: number
          conversions: number
          created_at: string
          daily_budget_cents: number
          data_kind: Database["public"]["Enums"]["data_kind"]
          id: string
          impressions: number
          name: string
          project_id: string
          spend_cents: number
          status: string
        }
        Insert: {
          channel?: string
          clicks?: number
          conversions?: number
          created_at?: string
          daily_budget_cents?: number
          data_kind?: Database["public"]["Enums"]["data_kind"]
          id?: string
          impressions?: number
          name: string
          project_id: string
          spend_cents?: number
          status?: string
        }
        Update: {
          channel?: string
          clicks?: number
          conversions?: number
          created_at?: string
          daily_budget_cents?: number
          data_kind?: Database["public"]["Enums"]["data_kind"]
          id?: string
          impressions?: number
          name?: string
          project_id?: string
          spend_cents?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaigns_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      checkout_offer_steps: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          offer_id: string
          project_id: string
          step_order: number
          step_type: string
          target_offer_id: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          offer_id: string
          project_id: string
          step_order?: number
          step_type: string
          target_offer_id: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          offer_id?: string
          project_id?: string
          step_order?: number
          step_type?: string
          target_offer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checkout_offer_steps_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkout_offer_steps_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkout_offer_steps_target_offer_id_fkey"
            columns: ["target_offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      checkout_sessions: {
        Row: {
          affiliate_code: string | null
          country_code: string | null
          created_at: string
          currency: string | null
          id: string
          idempotency_key: string
          offer_id: string
          order_id: string | null
          payment_method: string | null
          project_id: string
          session_id: string | null
          status: string
          updated_at: string
          visitor_id: string | null
        }
        Insert: {
          affiliate_code?: string | null
          country_code?: string | null
          created_at?: string
          currency?: string | null
          id?: string
          idempotency_key: string
          offer_id: string
          order_id?: string | null
          payment_method?: string | null
          project_id: string
          session_id?: string | null
          status?: string
          updated_at?: string
          visitor_id?: string | null
        }
        Update: {
          affiliate_code?: string | null
          country_code?: string | null
          created_at?: string
          currency?: string | null
          id?: string
          idempotency_key?: string
          offer_id?: string
          order_id?: string | null
          payment_method?: string | null
          project_id?: string
          session_id?: string | null
          status?: string
          updated_at?: string
          visitor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "checkout_sessions_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkout_sessions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkout_sessions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_assets: {
        Row: {
          asset_type: string
          created_at: string
          creator_project_id: string | null
          id: string
          metadata: Json
          name: string
          project_id: string
          source: string
          storage_path: string | null
        }
        Insert: {
          asset_type: string
          created_at?: string
          creator_project_id?: string | null
          id?: string
          metadata?: Json
          name: string
          project_id: string
          source?: string
          storage_path?: string | null
        }
        Update: {
          asset_type?: string
          created_at?: string
          creator_project_id?: string | null
          id?: string
          metadata?: Json
          name?: string
          project_id?: string
          source?: string
          storage_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "creator_assets_creator_project_id_fkey"
            columns: ["creator_project_id"]
            isOneToOne: false
            referencedRelation: "creator_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_assets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_projects: {
        Row: {
          created_at: string
          format: string | null
          hook: string | null
          id: string
          name: string
          preset: string | null
          project_id: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          format?: string | null
          hook?: string | null
          id?: string
          name: string
          preset?: string | null
          project_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          format?: string | null
          hook?: string | null
          id?: string
          name?: string
          preset?: string | null
          project_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_projects_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_renders: {
        Row: {
          created_at: string
          creator_project_id: string | null
          error_code: string | null
          id: string
          output_url: string | null
          project_id: string
          provider: string | null
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          creator_project_id?: string | null
          error_code?: string | null
          id?: string
          output_url?: string | null
          project_id: string
          provider?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          creator_project_id?: string | null
          error_code?: string | null
          id?: string
          output_url?: string | null
          project_id?: string
          provider?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_renders_creator_project_id_fkey"
            columns: ["creator_project_id"]
            isOneToOne: false
            referencedRelation: "creator_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_renders_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_automation_events: {
        Row: {
          created_at: string
          event_key: string
          event_type: string
          id: string
          occurred_at: string
          payload: Json
          project_id: string
        }
        Insert: {
          created_at?: string
          event_key: string
          event_type: string
          id?: string
          occurred_at?: string
          payload?: Json
          project_id: string
        }
        Update: {
          created_at?: string
          event_key?: string
          event_type?: string
          id?: string
          occurred_at?: string
          payload?: Json
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_automation_events_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_automation_runs: {
        Row: {
          created_at: string
          event_id: string
          executed_at: string | null
          id: string
          project_id: string
          result: Json
          scheduled_for: string | null
          status: string
          workflow_id: string
        }
        Insert: {
          created_at?: string
          event_id: string
          executed_at?: string | null
          id?: string
          project_id: string
          result?: Json
          scheduled_for?: string | null
          status: string
          workflow_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          executed_at?: string | null
          id?: string
          project_id?: string
          result?: Json
          scheduled_for?: string | null
          status?: string
          workflow_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_automation_runs_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "crm_automation_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_automation_runs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_automation_runs_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "crm_automation_workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_automation_workflows: {
        Row: {
          actions: Json
          conditions: Json
          created_at: string
          enabled: boolean
          id: string
          name: string
          project_id: string
          trigger: Json
          updated_at: string
          wait_seconds: number
        }
        Insert: {
          actions?: Json
          conditions?: Json
          created_at?: string
          enabled?: boolean
          id?: string
          name: string
          project_id: string
          trigger?: Json
          updated_at?: string
          wait_seconds?: number
        }
        Update: {
          actions?: Json
          conditions?: Json
          created_at?: string
          enabled?: boolean
          id?: string
          name?: string
          project_id?: string
          trigger?: Json
          updated_at?: string
          wait_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "crm_automation_workflows_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_leads: {
        Row: {
          created_at: string
          customer_id: string | null
          email: string | null
          id: string
          name: string
          phone: string | null
          project_id: string
          score: number
          source: string | null
          stage: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          customer_id?: string | null
          email?: string | null
          id?: string
          name: string
          phone?: string | null
          project_id: string
          score?: number
          source?: string | null
          stage?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          email?: string | null
          id?: string
          name?: string
          phone?: string | null
          project_id?: string
          score?: number
          source?: string | null
          stage?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_leads_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_leads_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_stage_changes: {
        Row: {
          from_stage: string | null
          id: string
          lead_id: string
          occurred_at: string
          project_id: string
          to_stage: string
        }
        Insert: {
          from_stage?: string | null
          id?: string
          lead_id: string
          occurred_at?: string
          project_id: string
          to_stage: string
        }
        Update: {
          from_stage?: string | null
          id?: string
          lead_id?: string
          occurred_at?: string
          project_id?: string
          to_stage?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_stage_changes_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "crm_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_stage_changes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_memberships: {
        Row: {
          access_ends_at: string | null
          access_starts_at: string
          created_at: string
          customer_id: string
          id: string
          order_id: string | null
          product_id: string | null
          project_id: string
          status: string
          subscription_id: string | null
          updated_at: string
        }
        Insert: {
          access_ends_at?: string | null
          access_starts_at?: string
          created_at?: string
          customer_id: string
          id?: string
          order_id?: string | null
          product_id?: string | null
          project_id: string
          status?: string
          subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          access_ends_at?: string | null
          access_starts_at?: string
          created_at?: string
          customer_id?: string
          id?: string
          order_id?: string | null
          product_id?: string | null
          project_id?: string
          status?: string
          subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_memberships_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_memberships_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_memberships_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_memberships_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_memberships_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "customer_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_subscriptions: {
        Row: {
          amount_cents: number
          cancel_at_period_end: boolean
          cancelled_at: string | null
          created_at: string
          currency: string
          current_period_end: string | null
          current_period_start: string | null
          customer_id: string
          id: string
          interval: string
          interval_count: number
          metadata: Json
          offer_id: string | null
          project_id: string
          provider: string
          provider_subscription_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          amount_cents: number
          cancel_at_period_end?: boolean
          cancelled_at?: string | null
          created_at?: string
          currency?: string
          current_period_end?: string | null
          current_period_start?: string | null
          customer_id: string
          id?: string
          interval: string
          interval_count?: number
          metadata?: Json
          offer_id?: string | null
          project_id: string
          provider: string
          provider_subscription_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          cancel_at_period_end?: boolean
          cancelled_at?: string | null
          created_at?: string
          currency?: string
          current_period_end?: string | null
          current_period_start?: string | null
          customer_id?: string
          id?: string
          interval?: string
          interval_count?: number
          metadata?: Json
          offer_id?: string | null
          project_id?: string
          provider?: string
          provider_subscription_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_subscriptions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_subscriptions_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_subscriptions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          created_at: string
          email: string | null
          first_source: string | null
          id: string
          name: string | null
          phone: string | null
          project_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          first_source?: string | null
          id?: string
          name?: string | null
          phone?: string | null
          project_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          first_source?: string | null
          id?: string
          name?: string | null
          phone?: string | null
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_metrics: {
        Row: {
          campaign_id: string
          channel: string
          clicks: number
          conversions: number
          created_at: string
          id: string
          impressions: number
          metric_date: string
          project_id: string
          provider_campaign_id: string | null
          revenue_cents: number | null
          source_observed_at: string
          spend_cents: number
        }
        Insert: {
          campaign_id: string
          channel: string
          clicks?: number
          conversions?: number
          created_at?: string
          id?: string
          impressions?: number
          metric_date: string
          project_id: string
          provider_campaign_id?: string | null
          revenue_cents?: number | null
          source_observed_at: string
          spend_cents?: number
        }
        Update: {
          campaign_id?: string
          channel?: string
          clicks?: number
          conversions?: number
          created_at?: string
          id?: string
          impressions?: number
          metric_date?: string
          project_id?: string
          provider_campaign_id?: string | null
          revenue_cents?: number | null
          source_observed_at?: string
          spend_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "daily_metrics_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_metrics_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      integrations: {
        Row: {
          category: string
          config: Json
          created_at: string
          id: string
          last_sync_at: string | null
          project_id: string
          provider: string
          status: string
        }
        Insert: {
          category?: string
          config?: Json
          created_at?: string
          id?: string
          last_sync_at?: string | null
          project_id: string
          provider: string
          status?: string
        }
        Update: {
          category?: string
          config?: Json
          created_at?: string
          id?: string
          last_sync_at?: string | null
          project_id?: string
          provider?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "integrations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ninja_api_audit: {
        Row: {
          api_key_id: string
          created_at: string
          id: string
          method: string
          occurred_at: string
          project_id: string
          request_id: string
          resource: string
          response_status: number
        }
        Insert: {
          api_key_id: string
          created_at?: string
          id?: string
          method: string
          occurred_at?: string
          project_id: string
          request_id: string
          resource: string
          response_status: number
        }
        Update: {
          api_key_id?: string
          created_at?: string
          id?: string
          method?: string
          occurred_at?: string
          project_id?: string
          request_id?: string
          resource?: string
          response_status?: number
        }
        Relationships: [
          {
            foreignKeyName: "ninja_api_audit_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "ninja_api_keys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ninja_api_audit_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ninja_api_idempotency: {
        Row: {
          created_at: string
          id: string
          idempotency_key: string
          project_id: string
          request_hash: string
          response_body: Json
          response_status: number
        }
        Insert: {
          created_at?: string
          id?: string
          idempotency_key: string
          project_id: string
          request_hash: string
          response_body: Json
          response_status: number
        }
        Update: {
          created_at?: string
          id?: string
          idempotency_key?: string
          project_id?: string
          request_hash?: string
          response_body?: Json
          response_status?: number
        }
        Relationships: [
          {
            foreignKeyName: "ninja_api_idempotency_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ninja_api_keys: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          project_id: string
          revoked_at: string | null
          scopes: string[]
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name: string
          project_id: string
          revoked_at?: string | null
          scopes?: string[]
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          project_id?: string
          revoked_at?: string | null
          scopes?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "ninja_api_keys_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      offers: {
        Row: {
          checkout_path: string | null
          created_at: string
          currency: string
          id: string
          metadata: Json
          name: string
          payment_provider: string | null
          price_cents: number
          product_id: string
          project_id: string
          slug: string
          status: string
          updated_at: string
        }
        Insert: {
          checkout_path?: string | null
          created_at?: string
          currency?: string
          id?: string
          metadata?: Json
          name: string
          payment_provider?: string | null
          price_cents: number
          product_id: string
          project_id: string
          slug: string
          status?: string
          updated_at?: string
        }
        Update: {
          checkout_path?: string | null
          created_at?: string
          currency?: string
          id?: string
          metadata?: Json
          name?: string
          payment_provider?: string | null
          price_cents?: number
          product_id?: string
          project_id?: string
          slug?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "offers_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offers_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_progress: {
        Row: {
          completed: boolean
          created_at: string
          current_step: number
          data: Json
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          completed?: boolean
          created_at?: string
          current_step?: number
          data?: Json
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed?: boolean
          created_at?: string
          current_step?: number
          data?: Json
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          affiliate_id: string | null
          amount_cents: number
          billing_interval: string | null
          campaign_id: string | null
          checkout_completed_at: string | null
          checkout_idempotency_key: string | null
          click_id: string | null
          conversion_id: string | null
          created_at: string
          currency: string
          customer_id: string | null
          data_kind: Database["public"]["Enums"]["data_kind"]
          fee_cents: number
          id: string
          offer_id: string | null
          paid_at: string | null
          parent_order_id: string | null
          payment_id: string | null
          payment_metadata: Json
          payment_method: string | null
          payment_provider: string | null
          payment_status: string
          product_id: string | null
          project_id: string
          provider_payment_id: string | null
          session_id: string | null
          status: string
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          visitor_id: string | null
        }
        Insert: {
          affiliate_id?: string | null
          amount_cents?: number
          billing_interval?: string | null
          campaign_id?: string | null
          checkout_completed_at?: string | null
          checkout_idempotency_key?: string | null
          click_id?: string | null
          conversion_id?: string | null
          created_at?: string
          currency?: string
          customer_id?: string | null
          data_kind?: Database["public"]["Enums"]["data_kind"]
          fee_cents?: number
          id?: string
          offer_id?: string | null
          paid_at?: string | null
          parent_order_id?: string | null
          payment_id?: string | null
          payment_metadata?: Json
          payment_method?: string | null
          payment_provider?: string | null
          payment_status?: string
          product_id?: string | null
          project_id: string
          provider_payment_id?: string | null
          session_id?: string | null
          status?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          visitor_id?: string | null
        }
        Update: {
          affiliate_id?: string | null
          amount_cents?: number
          billing_interval?: string | null
          campaign_id?: string | null
          checkout_completed_at?: string | null
          checkout_idempotency_key?: string | null
          click_id?: string | null
          conversion_id?: string | null
          created_at?: string
          currency?: string
          customer_id?: string | null
          data_kind?: Database["public"]["Enums"]["data_kind"]
          fee_cents?: number
          id?: string
          offer_id?: string | null
          paid_at?: string | null
          parent_order_id?: string | null
          payment_id?: string | null
          payment_metadata?: Json
          payment_method?: string | null
          payment_provider?: string | null
          payment_status?: string
          product_id?: string | null
          project_id?: string
          provider_payment_id?: string | null
          session_id?: string | null
          status?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          visitor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_parent_order_id_fkey"
            columns: ["parent_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
        }
        Relationships: []
      }
      payment_webhook_events: {
        Row: {
          id: string
          payload: Json
          processed_at: string | null
          provider: string
          provider_event_id: string
          received_at: string
          status: string
        }
        Insert: {
          id?: string
          payload?: Json
          processed_at?: string | null
          provider: string
          provider_event_id: string
          received_at?: string
          status?: string
        }
        Update: {
          id?: string
          payload?: Json
          processed_at?: string | null
          provider?: string
          provider_event_id?: string
          received_at?: string
          status?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          cost_cents: number
          created_at: string
          currency: string
          description: string | null
          id: string
          name: string
          price_cents: number
          project_id: string
          status: string
          type: string
        }
        Insert: {
          cost_cents?: number
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          name: string
          price_cents?: number
          project_id: string
          status?: string
          type?: string
        }
        Update: {
          cost_cents?: number
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          name?: string
          price_cents?: number
          project_id?: string
          status?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          created_at: string
          id: string
          name: string
          organization_id: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          organization_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          organization_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      tracking_events: {
        Row: {
          click_id: string | null
          conversion_id: string | null
          created_at: string
          currency: string | null
          data_kind: Database["public"]["Enums"]["data_kind"]
          event_id: string | null
          event_name: string
          id: string
          project_id: string
          properties: Json
          session_id: string | null
          source: string | null
          url: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          value_cents: number | null
          visitor_id: string | null
        }
        Insert: {
          click_id?: string | null
          conversion_id?: string | null
          created_at?: string
          currency?: string | null
          data_kind?: Database["public"]["Enums"]["data_kind"]
          event_id?: string | null
          event_name: string
          id?: string
          project_id: string
          properties?: Json
          session_id?: string | null
          source?: string | null
          url?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          value_cents?: number | null
          visitor_id?: string | null
        }
        Update: {
          click_id?: string | null
          conversion_id?: string | null
          created_at?: string
          currency?: string | null
          data_kind?: Database["public"]["Enums"]["data_kind"]
          event_id?: string | null
          event_name?: string
          id?: string
          project_id?: string
          properties?: Json
          session_id?: string | null
          source?: string | null
          url?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          value_cents?: number | null
          visitor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tracking_events_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          created_at: string
          id: string
          name: string
          organization_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          organization_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspaces_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_access_project: { Args: { _project: string }; Returns: boolean }
      create_ninja_organization: {
        Args: {
          p_name: string
          p_project_name?: string
          p_workspace_name?: string
        }
        Returns: Json
      }
      has_org_role: {
        Args: {
          _org: string
          _roles: Database["public"]["Enums"]["app_role"][]
        }
        Returns: boolean
      }
      is_org_member: { Args: { _org: string }; Returns: boolean }
    }
    Enums: {
      app_role:
        | "Owner"
        | "Admin"
        | "Manager"
        | "Analyst"
        | "Operator"
        | "Viewer"
      data_kind: "OBSERVED" | "ESTIMATE" | "DEMO"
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
      app_role: ["Owner", "Admin", "Manager", "Analyst", "Operator", "Viewer"],
      data_kind: ["OBSERVED", "ESTIMATE", "DEMO"],
    },
  },
} as const
