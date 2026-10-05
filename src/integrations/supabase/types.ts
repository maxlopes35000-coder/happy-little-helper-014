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
      automation_human_confirmations: {
        Row: {
          confirmation_type: string
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          id: string
          project_id: string
          revoked_at: string | null
          workflow_id: string
        }
        Insert: {
          confirmation_type: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          id?: string
          project_id: string
          revoked_at?: string | null
          workflow_id: string
        }
        Update: {
          confirmation_type?: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          id?: string
          project_id?: string
          revoked_at?: string | null
          workflow_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_human_confirmations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_human_confirmations_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "crm_automation_workflows"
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
      commerce_audit_events: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          entity: string
          entity_id: string | null
          id: string
          origin: string
          project_id: string
          safe_metadata: Json
        }
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          entity: string
          entity_id?: string | null
          id?: string
          origin: string
          project_id: string
          safe_metadata?: Json
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          entity?: string
          entity_id?: string | null
          id?: string
          origin?: string
          project_id?: string
          safe_metadata?: Json
        }
        Relationships: [
          {
            foreignKeyName: "commerce_audit_events_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      commerce_settings: {
        Row: {
          affiliate_refund_window_days: number | null
          project_id: string
          seller_currency: string | null
          updated_at: string
        }
        Insert: {
          affiliate_refund_window_days?: number | null
          project_id: string
          seller_currency?: string | null
          updated_at?: string
        }
        Update: {
          affiliate_refund_window_days?: number | null
          project_id?: string
          seller_currency?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commerce_settings_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_interactions: {
        Row: {
          channel: string
          direction: string
          event_type: string
          id: string
          lead_id: string
          metadata: Json
          occurred_at: string
          project_id: string
          summary: string | null
        }
        Insert: {
          channel: string
          direction?: string
          event_type: string
          id?: string
          lead_id: string
          metadata?: Json
          occurred_at?: string
          project_id: string
          summary?: string | null
        }
        Update: {
          channel?: string
          direction?: string
          event_type?: string
          id?: string
          lead_id?: string
          metadata?: Json
          occurred_at?: string
          project_id?: string
          summary?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contact_interactions_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "crm_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_interactions_project_id_fkey"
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
          channel: string | null
          conditions: Json
          confirmation_scope: string | null
          consent_required: boolean
          created_at: string
          enabled: boolean
          id: string
          name: string
          project_id: string
          requires_human_confirmation: boolean
          trigger: Json
          updated_at: string
          wait_seconds: number
        }
        Insert: {
          actions?: Json
          channel?: string | null
          conditions?: Json
          confirmation_scope?: string | null
          consent_required?: boolean
          created_at?: string
          enabled?: boolean
          id?: string
          name: string
          project_id: string
          requires_human_confirmation?: boolean
          trigger?: Json
          updated_at?: string
          wait_seconds?: number
        }
        Update: {
          actions?: Json
          channel?: string | null
          conditions?: Json
          confirmation_scope?: string | null
          consent_required?: boolean
          created_at?: string
          enabled?: boolean
          id?: string
          name?: string
          project_id?: string
          requires_human_confirmation?: boolean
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
          email_opt_in_at: string | null
          id: string
          name: string
          notes: string | null
          opt_in_source: string | null
          phone: string | null
          project_id: string
          score: number
          session_id: string | null
          sms_opt_in_at: string | null
          source: string | null
          stage: string
          updated_at: string
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          value_cents: number
          visitor_id: string | null
          whatsapp_opt_in_at: string | null
        }
        Insert: {
          created_at?: string
          customer_id?: string | null
          email?: string | null
          email_opt_in_at?: string | null
          id?: string
          name: string
          notes?: string | null
          opt_in_source?: string | null
          phone?: string | null
          project_id: string
          score?: number
          session_id?: string | null
          sms_opt_in_at?: string | null
          source?: string | null
          stage?: string
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          value_cents?: number
          visitor_id?: string | null
          whatsapp_opt_in_at?: string | null
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          email?: string | null
          email_opt_in_at?: string | null
          id?: string
          name?: string
          notes?: string | null
          opt_in_source?: string | null
          phone?: string | null
          project_id?: string
          score?: number
          session_id?: string | null
          sms_opt_in_at?: string | null
          source?: string | null
          stage?: string
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          value_cents?: number
          visitor_id?: string | null
          whatsapp_opt_in_at?: string | null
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
      experiment_results: {
        Row: {
          conversions: number
          experiment_id: string
          id: string
          project_id: string
          sample_size: number
          updated_at: string
          variant: string
        }
        Insert: {
          conversions?: number
          experiment_id: string
          id?: string
          project_id: string
          sample_size?: number
          updated_at?: string
          variant: string
        }
        Update: {
          conversions?: number
          experiment_id?: string
          id?: string
          project_id?: string
          sample_size?: number
          updated_at?: string
          variant?: string
        }
        Relationships: [
          {
            foreignKeyName: "experiment_results_experiment_id_fkey"
            columns: ["experiment_id"]
            isOneToOne: false
            referencedRelation: "experiments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experiment_results_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      experiments: {
        Row: {
          confidence_level: number
          created_at: string
          id: string
          min_sample_per_variant: number
          name: string
          project_id: string
          status: string
          updated_at: string
          variant_a: string
          variant_b: string
          winner: string | null
          winner_reason: string | null
        }
        Insert: {
          confidence_level?: number
          created_at?: string
          id?: string
          min_sample_per_variant?: number
          name: string
          project_id: string
          status?: string
          updated_at?: string
          variant_a: string
          variant_b: string
          winner?: string | null
          winner_reason?: string | null
        }
        Update: {
          confidence_level?: number
          created_at?: string
          id?: string
          min_sample_per_variant?: number
          name?: string
          project_id?: string
          status?: string
          updated_at?: string
          variant_a?: string
          variant_b?: string
          winner?: string | null
          winner_reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "experiments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      fila_publicacao_organica: {
        Row: {
          agendado_para: string
          conta_conectada_id: string | null
          created_at: string
          criado_por: string
          google_resource_id: string | null
          id: string
          log_erro: string | null
          payload_dados: Json
          project_id: string
          status_atual: Database["public"]["Enums"]["status_publicacao"]
          tentativas: number
          ultima_atualizacao: string
          via_utilizada: Database["public"]["Enums"]["via_google"]
          workspace_id: string
        }
        Insert: {
          agendado_para: string
          conta_conectada_id?: string | null
          created_at?: string
          criado_por: string
          google_resource_id?: string | null
          id?: string
          log_erro?: string | null
          payload_dados: Json
          project_id: string
          status_atual?: Database["public"]["Enums"]["status_publicacao"]
          tentativas?: number
          ultima_atualizacao?: string
          via_utilizada: Database["public"]["Enums"]["via_google"]
          workspace_id: string
        }
        Update: {
          agendado_para?: string
          conta_conectada_id?: string | null
          created_at?: string
          criado_por?: string
          google_resource_id?: string | null
          id?: string
          log_erro?: string | null
          payload_dados?: Json
          project_id?: string
          status_atual?: Database["public"]["Enums"]["status_publicacao"]
          tentativas?: number
          ultima_atualizacao?: string
          via_utilizada?: Database["public"]["Enums"]["via_google"]
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fila_publicacao_organica_conta_conectada_id_fkey"
            columns: ["conta_conectada_id"]
            isOneToOne: false
            referencedRelation: "integration_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fila_publicacao_organica_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fila_publicacao_organica_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      funnel_definitions: {
        Row: {
          created_at: string
          id: string
          name: string
          project_id: string
          stages: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          project_id: string
          stages?: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          project_id?: string
          stages?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "funnel_definitions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      funnel_entries: {
        Row: {
          entered_at: string
          exited_at: string | null
          funnel_id: string
          id: string
          lead_id: string
          project_id: string
          stage_id: string
        }
        Insert: {
          entered_at?: string
          exited_at?: string | null
          funnel_id: string
          id?: string
          lead_id: string
          project_id: string
          stage_id: string
        }
        Update: {
          entered_at?: string
          exited_at?: string | null
          funnel_id?: string
          id?: string
          lead_id?: string
          project_id?: string
          stage_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "funnel_entries_funnel_id_fkey"
            columns: ["funnel_id"]
            isOneToOne: false
            referencedRelation: "funnel_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funnel_entries_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "crm_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funnel_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      fx_rates: {
        Row: {
          base_currency: string
          created_at: string
          id: string
          observed_at: string
          project_id: string
          quote_currency: string
          rate: number
          source: string
        }
        Insert: {
          base_currency: string
          created_at?: string
          id?: string
          observed_at: string
          project_id: string
          quote_currency: string
          rate: number
          source: string
        }
        Update: {
          base_currency?: string
          created_at?: string
          id?: string
          observed_at?: string
          project_id?: string
          quote_currency?: string
          rate?: number
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "fx_rates_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          connection_id: string | null
          created_at: string
          id: string
          organization_id: string
          outcome: string
          project_id: string
          provider_id: string
          safe_metadata: Json
        }
        Insert: {
          action: string
          actor_user_id?: string | null
          connection_id?: string | null
          created_at?: string
          id?: string
          organization_id: string
          outcome: string
          project_id: string
          provider_id: string
          safe_metadata?: Json
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          connection_id?: string | null
          created_at?: string
          id?: string
          organization_id?: string
          outcome?: string
          project_id?: string
          provider_id?: string
          safe_metadata?: Json
        }
        Relationships: [
          {
            foreignKeyName: "integration_audit_logs_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "integration_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_audit_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_audit_logs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_connections: {
        Row: {
          access_token_ciphertext: string
          access_token_expires_at: string | null
          account_name: string | null
          created_at: string
          created_by: string
          id: string
          last_error: string | null
          last_refresh_at: string | null
          last_sync_at: string | null
          last_verified_at: string | null
          metadata: Json
          next_refresh_at: string | null
          organization_id: string
          project_id: string
          provider_account_id: string
          provider_id: string
          refresh_attempts: number
          refresh_token_ciphertext: string | null
          refresh_token_expires_at: string | null
          scopes: string[]
          status: string
          sync_status: string
          token_type: string
          updated_at: string
        }
        Insert: {
          access_token_ciphertext: string
          access_token_expires_at?: string | null
          account_name?: string | null
          created_at?: string
          created_by: string
          id?: string
          last_error?: string | null
          last_refresh_at?: string | null
          last_sync_at?: string | null
          last_verified_at?: string | null
          metadata?: Json
          next_refresh_at?: string | null
          organization_id: string
          project_id: string
          provider_account_id: string
          provider_id: string
          refresh_attempts?: number
          refresh_token_ciphertext?: string | null
          refresh_token_expires_at?: string | null
          scopes?: string[]
          status?: string
          sync_status?: string
          token_type?: string
          updated_at?: string
        }
        Update: {
          access_token_ciphertext?: string
          access_token_expires_at?: string | null
          account_name?: string | null
          created_at?: string
          created_by?: string
          id?: string
          last_error?: string | null
          last_refresh_at?: string | null
          last_sync_at?: string | null
          last_verified_at?: string | null
          metadata?: Json
          next_refresh_at?: string | null
          organization_id?: string
          project_id?: string
          provider_account_id?: string
          provider_id?: string
          refresh_attempts?: number
          refresh_token_ciphertext?: string | null
          refresh_token_expires_at?: string | null
          scopes?: string[]
          status?: string
          sync_status?: string
          token_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "integration_connections_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_connections_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_oauth_states: {
        Row: {
          code_verifier_ciphertext: string | null
          consumed_at: string | null
          created_at: string
          expires_at: string
          id: string
          project_id: string
          provider_id: string
          redirect_uri: string
          requested_scopes: string[]
          state_hash: string
          user_id: string
        }
        Insert: {
          code_verifier_ciphertext?: string | null
          consumed_at?: string | null
          created_at?: string
          expires_at: string
          id?: string
          project_id: string
          provider_id: string
          redirect_uri: string
          requested_scopes?: string[]
          state_hash: string
          user_id: string
        }
        Update: {
          code_verifier_ciphertext?: string | null
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          project_id?: string
          provider_id?: string
          redirect_uri?: string
          requested_scopes?: string[]
          state_hash?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "integration_oauth_states_project_id_fkey"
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
      market_radar_observations: {
        Row: {
          ad_age_days: number | null
          ad_delivery_start_at: string | null
          demand_direction: number | null
          demand_unit: string | null
          demand_value: number | null
          evidence_status: string
          id: string
          observed_at: string
          offer_id: string
          raw_evidence: Json
          source: string
          source_url: string | null
        }
        Insert: {
          ad_age_days?: number | null
          ad_delivery_start_at?: string | null
          demand_direction?: number | null
          demand_unit?: string | null
          demand_value?: number | null
          evidence_status: string
          id?: string
          observed_at?: string
          offer_id: string
          raw_evidence?: Json
          source: string
          source_url?: string | null
        }
        Update: {
          ad_age_days?: number | null
          ad_delivery_start_at?: string | null
          demand_direction?: number | null
          demand_unit?: string | null
          demand_value?: number | null
          evidence_status?: string
          id?: string
          observed_at?: string
          offer_id?: string
          raw_evidence?: Json
          source?: string
          source_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "market_radar_observations_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "market_radar_offers"
            referencedColumns: ["id"]
          },
        ]
      }
      market_radar_offers: {
        Row: {
          active_distinct_ads: number | null
          analysis_summary: string | null
          country_code: string | null
          created_by: string | null
          destination_fingerprint: string | null
          first_seen_at: string
          id: string
          last_seen_at: string
          offer_key: string
          offer_name: string
          offer_type: string
          organization_id: string
          project_id: string
          recommendation: Json
          saturation_index: number | null
          saturation_label: string | null
          saturation_status: string
          source: string
          source_url: string | null
          structured_analysis: Json
          trend: string
          trend_basis: string
          trend_score: number | null
          updated_at: string
        }
        Insert: {
          active_distinct_ads?: number | null
          analysis_summary?: string | null
          country_code?: string | null
          created_by?: string | null
          destination_fingerprint?: string | null
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          offer_key: string
          offer_name: string
          offer_type: string
          organization_id: string
          project_id: string
          recommendation?: Json
          saturation_index?: number | null
          saturation_label?: string | null
          saturation_status?: string
          source: string
          source_url?: string | null
          structured_analysis?: Json
          trend?: string
          trend_basis?: string
          trend_score?: number | null
          updated_at?: string
        }
        Update: {
          active_distinct_ads?: number | null
          analysis_summary?: string | null
          country_code?: string | null
          created_by?: string | null
          destination_fingerprint?: string | null
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          offer_key?: string
          offer_name?: string
          offer_type?: string
          organization_id?: string
          project_id?: string
          recommendation?: Json
          saturation_index?: number | null
          saturation_label?: string | null
          saturation_status?: string
          source?: string
          source_url?: string | null
          structured_analysis?: Json
          trend?: string
          trend_basis?: string
          trend_score?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "market_radar_offers_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      market_radar_settings: {
        Row: {
          organization_id: string
          project_id: string
          saturation_healthy_max: number
          saturation_healthy_min: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          organization_id: string
          project_id: string
          saturation_healthy_max?: number
          saturation_healthy_min?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          organization_id?: string
          project_id?: string
          saturation_healthy_max?: number
          saturation_healthy_min?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "market_radar_settings_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ninja_action_idempotency: {
        Row: {
          action_type: string
          completed_at: string | null
          created_at: string
          id: string
          idempotency_key: string
          locked_until: string | null
          project_id: string
          request_hash: string
          resource_id: string | null
          response_body: Json | null
          response_status: number | null
          state: string
          updated_at: string
        }
        Insert: {
          action_type: string
          completed_at?: string | null
          created_at?: string
          id?: string
          idempotency_key: string
          locked_until?: string | null
          project_id: string
          request_hash: string
          resource_id?: string | null
          response_body?: Json | null
          response_status?: number | null
          state?: string
          updated_at?: string
        }
        Update: {
          action_type?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          idempotency_key?: string
          locked_until?: string | null
          project_id?: string
          request_hash?: string
          resource_id?: string | null
          response_body?: Json | null
          response_status?: number | null
          state?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ninja_action_idempotency_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ninja_ai_audit: {
        Row: {
          applied: boolean
          cost_cents: number
          created_at: string
          id: string
          interaction_type: string
          project_id: string
          prompt_sanitized: string | null
          provider: string | null
          response_summary: string | null
          source_ids: Json
          suggested_action: string | null
          tokens_in: number | null
          tokens_out: number | null
          tool_allowed: boolean
          tool_name: string | null
          user_id: string | null
        }
        Insert: {
          applied?: boolean
          cost_cents?: number
          created_at?: string
          id?: string
          interaction_type: string
          project_id: string
          prompt_sanitized?: string | null
          provider?: string | null
          response_summary?: string | null
          source_ids?: Json
          suggested_action?: string | null
          tokens_in?: number | null
          tokens_out?: number | null
          tool_allowed?: boolean
          tool_name?: string | null
          user_id?: string | null
        }
        Update: {
          applied?: boolean
          cost_cents?: number
          created_at?: string
          id?: string
          interaction_type?: string
          project_id?: string
          prompt_sanitized?: string | null
          provider?: string | null
          response_summary?: string | null
          source_ids?: Json
          suggested_action?: string | null
          tokens_in?: number | null
          tokens_out?: number | null
          tool_allowed?: boolean
          tool_name?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ninja_ai_audit_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ninja_ai_governance: {
        Row: {
          alert_threshold_percent: number
          autopilot_modules: Json
          created_at: string
          demo_mode: boolean
          id: string
          monthly_budget_cents: number
          project_id: string
          provider: string | null
          updated_at: string
        }
        Insert: {
          alert_threshold_percent?: number
          autopilot_modules?: Json
          created_at?: string
          demo_mode?: boolean
          id?: string
          monthly_budget_cents?: number
          project_id: string
          provider?: string | null
          updated_at?: string
        }
        Update: {
          alert_threshold_percent?: number
          autopilot_modules?: Json
          created_at?: string
          demo_mode?: boolean
          id?: string
          monthly_budget_cents?: number
          project_id?: string
          provider?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ninja_ai_governance_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ninja_ai_usage: {
        Row: {
          cost_cents: number
          id: string
          period_end: string
          period_start: string
          project_id: string
          provider: string
          requests: number
          tokens_in: number
          tokens_out: number
          updated_at: string
        }
        Insert: {
          cost_cents?: number
          id?: string
          period_end: string
          period_start: string
          project_id: string
          provider: string
          requests?: number
          tokens_in?: number
          tokens_out?: number
          updated_at?: string
        }
        Update: {
          cost_cents?: number
          id?: string
          period_end?: string
          period_start?: string
          project_id?: string
          provider?: string
          requests?: number
          tokens_in?: number
          tokens_out?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ninja_ai_usage_project_id_fkey"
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
      ninja_api_endpoint_registry: {
        Row: {
          created_at: string
          description: string
          id: string
          method: string
          path: string
          resource: string
          status: string
          version: string
        }
        Insert: {
          created_at?: string
          description: string
          id?: string
          method: string
          path: string
          resource: string
          status?: string
          version: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          method?: string
          path?: string
          resource?: string
          status?: string
          version?: string
        }
        Relationships: []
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
      ninja_autopilot_audit: {
        Row: {
          action_name: string
          action_payload: Json
          authorized_at: string | null
          authorized_by: string | null
          changed_summary: string | null
          error: string | null
          executed_at: string
          id: string
          module_key: string
          project_id: string
          rule_id: string
          success: boolean
        }
        Insert: {
          action_name: string
          action_payload?: Json
          authorized_at?: string | null
          authorized_by?: string | null
          changed_summary?: string | null
          error?: string | null
          executed_at?: string
          id?: string
          module_key: string
          project_id: string
          rule_id: string
          success?: boolean
        }
        Update: {
          action_name?: string
          action_payload?: Json
          authorized_at?: string | null
          authorized_by?: string | null
          changed_summary?: string | null
          error?: string | null
          executed_at?: string
          id?: string
          module_key?: string
          project_id?: string
          rule_id?: string
          success?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "ninja_autopilot_audit_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ninja_cleanup_runs: {
        Row: {
          deleted_by_resource: Json
          error_message: string | null
          finished_at: string | null
          id: string
          started_at: string
          status: string
        }
        Insert: {
          deleted_by_resource?: Json
          error_message?: string | null
          finished_at?: string | null
          id?: string
          started_at?: string
          status: string
        }
        Update: {
          deleted_by_resource?: Json
          error_message?: string | null
          finished_at?: string | null
          id?: string
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      ninja_job_attempts: {
        Row: {
          attempt_no: number
          error_message: string | null
          finished_at: string | null
          id: string
          job_id: string
          outcome: string
          provider_id: string | null
          started_at: string
        }
        Insert: {
          attempt_no: number
          error_message?: string | null
          finished_at?: string | null
          id?: string
          job_id: string
          outcome: string
          provider_id?: string | null
          started_at?: string
        }
        Update: {
          attempt_no?: number
          error_message?: string | null
          finished_at?: string | null
          id?: string
          job_id?: string
          outcome?: string
          provider_id?: string | null
          started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ninja_job_attempts_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ninja_job_queue"
            referencedColumns: ["id"]
          },
        ]
      }
      ninja_job_queue: {
        Row: {
          attempts: number
          available_at: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          id: string
          idempotency_key: string | null
          job_type: string
          last_error: string | null
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          payload: Json
          project_id: string | null
          provider_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          attempts?: number
          available_at?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          idempotency_key?: string | null
          job_type: string
          last_error?: string | null
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          payload?: Json
          project_id?: string | null
          provider_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          available_at?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          idempotency_key?: string | null
          job_type?: string
          last_error?: string | null
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          payload?: Json
          project_id?: string | null
          provider_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ninja_job_queue_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ninja_provider_rate_limits: {
        Row: {
          max_requests: number
          provider_id: string
          updated_at: string
          used_requests: number
          window_seconds: number
          window_started_at: string
        }
        Insert: {
          max_requests?: number
          provider_id: string
          updated_at?: string
          used_requests?: number
          window_seconds?: number
          window_started_at?: string
        }
        Update: {
          max_requests?: number
          provider_id?: string
          updated_at?: string
          used_requests?: number
          window_seconds?: number
          window_started_at?: string
        }
        Relationships: []
      }
      ninja_retention_policies: {
        Row: {
          description: string
          enabled: boolean
          id: string
          resource_key: string
          retention_days: number
          updated_at: string
        }
        Insert: {
          description: string
          enabled?: boolean
          id?: string
          resource_key: string
          retention_days: number
          updated_at?: string
        }
        Update: {
          description?: string
          enabled?: boolean
          id?: string
          resource_key?: string
          retention_days?: number
          updated_at?: string
        }
        Relationships: []
      }
      ninja_webhook_events: {
        Row: {
          attempts: number
          event_id: string
          id: string
          last_error: string | null
          payload: Json
          processed_at: string | null
          processing_status: string
          provider_id: string
          received_at: string
          signature_scheme: string | null
          signature_verified: boolean
        }
        Insert: {
          attempts?: number
          event_id: string
          id?: string
          last_error?: string | null
          payload: Json
          processed_at?: string | null
          processing_status?: string
          provider_id: string
          received_at?: string
          signature_scheme?: string | null
          signature_verified?: boolean
        }
        Update: {
          attempts?: number
          event_id?: string
          id?: string
          last_error?: string | null
          payload?: Json
          processed_at?: string | null
          processing_status?: string
          provider_id?: string
          received_at?: string
          signature_scheme?: string | null
          signature_verified?: boolean
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          alert_type: string
          created_at: string
          email: boolean
          id: string
          in_app: boolean
          project_id: string
          push: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          alert_type: string
          created_at?: string
          email?: boolean
          id?: string
          in_app?: boolean
          project_id: string
          push?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          alert_type?: string
          created_at?: string
          email?: boolean
          id?: string
          in_app?: boolean
          project_id?: string
          push?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_project_id_fkey"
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
          buyer_currency: string | null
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
          fulfillment_status: string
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
          quantity: number
          session_id: string | null
          sku_id: string | null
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
          buyer_currency?: string | null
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
          fulfillment_status?: string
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
          quantity?: number
          session_id?: string | null
          sku_id?: string | null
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
          buyer_currency?: string | null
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
          fulfillment_status?: string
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
          quantity?: number
          session_id?: string | null
          sku_id?: string | null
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
          {
            foreignKeyName: "orders_sku_fk"
            columns: ["sku_id"]
            isOneToOne: false
            referencedRelation: "physical_skus"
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
      payment_provider_setups: {
        Row: {
          account_reference: string | null
          created_at: string
          id: string
          last_verified_at: string | null
          mode: string
          notes: string | null
          project_id: string
          provider: string
          required_secret_names: string[]
          status: string
          updated_at: string
          webhook_url: string | null
        }
        Insert: {
          account_reference?: string | null
          created_at?: string
          id?: string
          last_verified_at?: string | null
          mode?: string
          notes?: string | null
          project_id: string
          provider: string
          required_secret_names?: string[]
          status?: string
          updated_at?: string
          webhook_url?: string | null
        }
        Update: {
          account_reference?: string | null
          created_at?: string
          id?: string
          last_verified_at?: string | null
          mode?: string
          notes?: string | null
          project_id?: string
          provider?: string
          required_secret_names?: string[]
          status?: string
          updated_at?: string
          webhook_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_provider_setups_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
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
      physical_skus: {
        Row: {
          created_at: string
          currency: string
          id: string
          price_cents: number
          product_id: string
          project_id: string
          sku: string
          status: string
          stock_on_hand: number
          updated_at: string
          weight_grams: number | null
        }
        Insert: {
          created_at?: string
          currency: string
          id?: string
          price_cents: number
          product_id: string
          project_id: string
          sku: string
          status?: string
          stock_on_hand?: number
          updated_at?: string
          weight_grams?: number | null
        }
        Update: {
          created_at?: string
          currency?: string
          id?: string
          price_cents?: number
          product_id?: string
          project_id?: string
          sku?: string
          status?: string
          stock_on_hand?: number
          updated_at?: string
          weight_grams?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "physical_skus_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "physical_skus_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      plugin_permissions: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          permissions: string[]
          plugin_id: string
          project_id: string
          updated_at: string
          updated_by: string
        }
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          permissions?: string[]
          plugin_id: string
          project_id: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          permissions?: string[]
          plugin_id?: string
          project_id?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "plugin_permissions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plugin_permissions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          affiliate_refund_window_days: number | null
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
          affiliate_refund_window_days?: number | null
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
          affiliate_refund_window_days?: number | null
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
      shipping_rules: {
        Row: {
          active: boolean
          country_code: string
          created_at: string
          currency: string
          id: string
          max_order_cents: number | null
          max_weight_grams: number | null
          method: string
          min_order_cents: number
          min_weight_grams: number
          postal_prefix: string | null
          price_cents: number
          project_id: string
          region: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          country_code: string
          created_at?: string
          currency: string
          id?: string
          max_order_cents?: number | null
          max_weight_grams?: number | null
          method: string
          min_order_cents?: number
          min_weight_grams?: number
          postal_prefix?: string | null
          price_cents: number
          project_id: string
          region?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          country_code?: string
          created_at?: string
          currency?: string
          id?: string
          max_order_cents?: number | null
          max_weight_grams?: number | null
          method?: string
          min_order_cents?: number
          min_weight_grams?: number
          postal_prefix?: string | null
          price_cents?: number
          project_id?: string
          region?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipping_rules_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          actor_user_id: string | null
          created_at: string
          delta: number
          id: string
          kind: string
          order_id: string | null
          project_id: string
          reason: string | null
          sku_id: string
        }
        Insert: {
          actor_user_id?: string | null
          created_at?: string
          delta: number
          id?: string
          kind: string
          order_id?: string | null
          project_id: string
          reason?: string | null
          sku_id: string
        }
        Update: {
          actor_user_id?: string | null
          created_at?: string
          delta?: number
          id?: string
          kind?: string
          order_id?: string | null
          project_id?: string
          reason?: string | null
          sku_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_sku_id_fkey"
            columns: ["sku_id"]
            isOneToOne: false
            referencedRelation: "physical_skus"
            referencedColumns: ["id"]
          },
        ]
      }
      support_articles: {
        Row: {
          body: string
          category: string
          created_at: string
          id: string
          project_id: string | null
          published: boolean
          slug: string
          title: string
          updated_at: string
        }
        Insert: {
          body: string
          category?: string
          created_at?: string
          id?: string
          project_id?: string | null
          published?: boolean
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          category?: string
          created_at?: string
          id?: string
          project_id?: string | null
          published?: boolean
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_articles_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          created_at: string
          id: string
          message: string
          project_id: string
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          project_id: string
          status?: string
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          project_id?: string
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      tax_rules: {
        Row: {
          active: boolean
          country_code: string
          created_at: string
          currency: string | null
          fixed_cents: number | null
          id: string
          max_order_cents: number | null
          min_order_cents: number
          name: string
          project_id: string
          rate_bps: number | null
          region: string | null
          source_note: string
          updated_at: string
          valid_from: string
          valid_until: string | null
        }
        Insert: {
          active?: boolean
          country_code: string
          created_at?: string
          currency?: string | null
          fixed_cents?: number | null
          id?: string
          max_order_cents?: number | null
          min_order_cents?: number
          name: string
          project_id: string
          rate_bps?: number | null
          region?: string | null
          source_note: string
          updated_at?: string
          valid_from: string
          valid_until?: string | null
        }
        Update: {
          active?: boolean
          country_code?: string
          created_at?: string
          currency?: string | null
          fixed_cents?: number | null
          id?: string
          max_order_cents?: number | null
          min_order_cents?: number
          name?: string
          project_id?: string
          rate_bps?: number | null
          region?: string | null
          source_note?: string
          updated_at?: string
          valid_from?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tax_rules_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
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
      trust_policies: {
        Row: {
          body: string
          created_at: string
          effective_from: string | null
          effective_until: string | null
          id: string
          kind: string
          period_days: number | null
          project_id: string
          published_at: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          body: string
          created_at?: string
          effective_from?: string | null
          effective_until?: string | null
          id?: string
          kind: string
          period_days?: number | null
          project_id: string
          published_at?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          effective_from?: string | null
          effective_until?: string | null
          id?: string
          kind?: string
          period_days?: number | null
          project_id?: string
          published_at?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trust_policies_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      trust_seals: {
        Row: {
          created_at: string
          id: string
          label: string
          policy_id: string
          product_id: string | null
          project_id: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          label: string
          policy_id: string
          product_id?: string | null
          project_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          policy_id?: string
          product_id?: string | null
          project_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trust_seals_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "trust_policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trust_seals_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trust_seals_project_id_fkey"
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
      claim_ninja_job: {
        Args: { p_limit?: number; p_worker: string }
        Returns: {
          attempts: number
          available_at: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          id: string
          idempotency_key: string | null
          job_type: string
          last_error: string | null
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          payload: Json
          project_id: string | null
          provider_id: string | null
          status: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "ninja_job_queue"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      commerce_adjust_stock: {
        Args: { _delta: number; _reason: string; _sku: string }
        Returns: number
      }
      commerce_commit_order_stock: { Args: { _order: string }; Returns: string }
      commerce_mark_commission_paid: {
        Args: { _conversion: string; _payout_reference: string }
        Returns: undefined
      }
      commerce_promote_affiliate_commissions: {
        Args: { _project: string }
        Returns: number
      }
      commerce_release_order_stock: {
        Args: { _order: string }
        Returns: string
      }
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
      requeue_ninja_job: {
        Args: { p_error: string; p_job_id: string; p_retry: boolean }
        Returns: undefined
      }
      run_ninja_operational_cleanup: { Args: never; Returns: Json }
      try_consume_ninja_provider_token: {
        Args: { p_provider_id: string }
        Returns: boolean
      }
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
      status_publicacao: "aguardando" | "processando" | "sucesso" | "erro"
      via_google:
        | "search_seo"
        | "merchant_shopping"
        | "youtube_video"
        | "maps_local"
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
      status_publicacao: ["aguardando", "processando", "sucesso", "erro"],
      via_google: [
        "search_seo",
        "merchant_shopping",
        "youtube_video",
        "maps_local",
      ],
    },
  },
} as const
