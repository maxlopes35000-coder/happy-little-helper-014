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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      abandoned_carts: {
        Row: {
          amount_cents: number
          created_at: string
          currency: string | null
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
          currency?: string | null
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
          currency?: string | null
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
      ad_reference_collections: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
          project_id: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          project_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          project_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_reference_collections_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_reference_collections_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_reference_items: {
        Row: {
          collection_id: string
          created_at: string
          created_by: string | null
          id: string
          library_id: string | null
          library_url: string | null
          media_type: string | null
          notes: string | null
          page_name: string | null
          platforms: string[]
          project_id: string
          source: string
          structure: Json
          workspace_id: string
        }
        Insert: {
          collection_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          library_id?: string | null
          library_url?: string | null
          media_type?: string | null
          notes?: string | null
          page_name?: string | null
          platforms?: string[]
          project_id: string
          source: string
          structure?: Json
          workspace_id: string
        }
        Update: {
          collection_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          library_id?: string | null
          library_url?: string | null
          media_type?: string | null
          notes?: string | null
          page_name?: string | null
          platforms?: string[]
          project_id?: string
          source?: string
          structure?: Json
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_reference_items_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "ad_reference_collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_reference_items_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_reference_items_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_test_creatives: {
        Row: {
          angle: Json
          copies: Json
          created_at: string
          format: string
          goal: string
          headline: string
          hook: string
          id: string
          plan_id: string
          project_id: string
          results: Json | null
          results_at: string | null
          results_source: string | null
          workspace_id: string
        }
        Insert: {
          angle: Json
          copies: Json
          created_at?: string
          format: string
          goal?: string
          headline: string
          hook: string
          id?: string
          plan_id: string
          project_id: string
          results?: Json | null
          results_at?: string | null
          results_source?: string | null
          workspace_id: string
        }
        Update: {
          angle?: Json
          copies?: Json
          created_at?: string
          format?: string
          goal?: string
          headline?: string
          hook?: string
          id?: string
          plan_id?: string
          project_id?: string
          results?: Json | null
          results_at?: string | null
          results_source?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_test_creatives_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "offer_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_test_creatives_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_test_creatives_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      ads_control_actions: {
        Row: {
          action: string
          campaign_id: string | null
          channel: string
          created_at: string
          evidence: Json
          id: string
          project_id: string
          provider_campaign_id: string | null
          reason: string
          status: string
        }
        Insert: {
          action: string
          campaign_id?: string | null
          channel: string
          created_at?: string
          evidence?: Json
          id?: string
          project_id: string
          provider_campaign_id?: string | null
          reason: string
          status?: string
        }
        Update: {
          action?: string
          campaign_id?: string | null
          channel?: string
          created_at?: string
          evidence?: Json
          id?: string
          project_id?: string
          provider_campaign_id?: string | null
          reason?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ads_control_actions_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ads_control_actions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliate_conversions: {
        Row: {
          affiliate_id: string
          approved_at: string | null
          commission_cents: number
          created_at: string
          currency: string | null
          eligible_at: string | null
          id: string
          order_id: string
          paid_at: string | null
          payout_reference: string | null
          project_id: string
          reversed_reason: string | null
          status: string
        }
        Insert: {
          affiliate_id: string
          approved_at?: string | null
          commission_cents?: number
          created_at?: string
          currency?: string | null
          eligible_at?: string | null
          id?: string
          order_id: string
          paid_at?: string | null
          payout_reference?: string | null
          project_id: string
          reversed_reason?: string | null
          status?: string
        }
        Update: {
          affiliate_id?: string
          approved_at?: string | null
          commission_cents?: number
          created_at?: string
          currency?: string | null
          eligible_at?: string | null
          id?: string
          order_id?: string
          paid_at?: string | null
          payout_reference?: string | null
          project_id?: string
          reversed_reason?: string | null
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
          fingerprint: string | null
          id: string
          project_id: string
          resolved: boolean
          rule_id: string | null
          severity: string
          source: string | null
          title: string
          window_key: string | null
        }
        Insert: {
          created_at?: string
          detail?: string | null
          fingerprint?: string | null
          id?: string
          project_id: string
          resolved?: boolean
          rule_id?: string | null
          severity?: string
          source?: string | null
          title: string
          window_key?: string | null
        }
        Update: {
          created_at?: string
          detail?: string | null
          fingerprint?: string | null
          id?: string
          project_id?: string
          resolved?: boolean
          rule_id?: string | null
          severity?: string
          source?: string | null
          title?: string
          window_key?: string | null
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
      audit_events: {
        Row: {
          action: string
          actor_user_id: string | null
          changed_fields: string[]
          created_at: string
          id: string
          organization_id: string
          project_id: string | null
          target_id: string | null
          target_table: string
        }
        Insert: {
          action: string
          actor_user_id?: string | null
          changed_fields?: string[]
          created_at?: string
          id?: string
          organization_id: string
          project_id?: string | null
          target_id?: string | null
          target_table: string
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          changed_fields?: string[]
          created_at?: string
          id?: string
          organization_id?: string
          project_id?: string | null
          target_id?: string | null
          target_table?: string
        }
        Relationships: []
      }
      automation_rules: {
        Row: {
          action_type: string
          action_value: string
          condition_source: string | null
          created_at: string
          created_by: string | null
          enabled: boolean
          id: string
          name: string
          project_id: string
          requires_approval: boolean
          trigger_stage: string | null
          trigger_type: string
          updated_at: string
        }
        Insert: {
          action_type: string
          action_value: string
          condition_source?: string | null
          created_at?: string
          created_by?: string | null
          enabled?: boolean
          id?: string
          name: string
          project_id: string
          requires_approval?: boolean
          trigger_stage?: string | null
          trigger_type: string
          updated_at?: string
        }
        Update: {
          action_type?: string
          action_value?: string
          condition_source?: string | null
          created_at?: string
          created_by?: string | null
          enabled?: boolean
          id?: string
          name?: string
          project_id?: string
          requires_approval?: boolean
          trigger_stage?: string | null
          trigger_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_rules_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_runs: {
        Row: {
          action_type: string
          action_value: string
          created_at: string
          customer_id: string | null
          decided_at: string | null
          decided_by: string | null
          dedupe_key: string
          detail: string | null
          id: string
          order_id: string | null
          project_id: string
          rule_id: string | null
          rule_name: string
          status: string
          trigger_type: string
        }
        Insert: {
          action_type: string
          action_value: string
          created_at?: string
          customer_id?: string | null
          decided_at?: string | null
          decided_by?: string | null
          dedupe_key: string
          detail?: string | null
          id?: string
          order_id?: string | null
          project_id: string
          rule_id?: string | null
          rule_name: string
          status: string
          trigger_type: string
        }
        Update: {
          action_type?: string
          action_value?: string
          created_at?: string
          customer_id?: string | null
          decided_at?: string | null
          decided_by?: string | null
          dedupe_key?: string
          detail?: string | null
          id?: string
          order_id?: string | null
          project_id?: string
          rule_id?: string | null
          rule_name?: string
          status?: string
          trigger_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_runs_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_runs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_runs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_runs_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "automation_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      caixa_ninja: {
        Row: {
          acao: string | null
          alvo: string | null
          area: string
          criado_em: string
          decidido_em: string | null
          decidido_por: string | null
          explicacao: string
          id: string
          organization_id: string | null
          peso: string
          project_id: string
          ref: string
          resultado: string | null
          selo: string
          status: string
          sugestao: string
          titulo: string
          workspace_id: string | null
        }
        Insert: {
          acao?: string | null
          alvo?: string | null
          area: string
          criado_em?: string
          decidido_em?: string | null
          decidido_por?: string | null
          explicacao?: string
          id?: string
          organization_id?: string | null
          peso: string
          project_id: string
          ref: string
          resultado?: string | null
          selo?: string
          status?: string
          sugestao?: string
          titulo: string
          workspace_id?: string | null
        }
        Update: {
          acao?: string | null
          alvo?: string | null
          area?: string
          criado_em?: string
          decidido_em?: string | null
          decidido_por?: string | null
          explicacao?: string
          id?: string
          organization_id?: string | null
          peso?: string
          project_id?: string
          ref?: string
          resultado?: string | null
          selo?: string
          status?: string
          sugestao?: string
          titulo?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "caixa_ninja_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_drafts: {
        Row: {
          audience_note: string | null
          channel: string
          countries: string[]
          created_at: string
          created_by: string | null
          currency: string | null
          daily_budget_cents: number | null
          descriptions: string[]
          headlines: string[]
          id: string
          keywords: string[]
          landing_url: string | null
          name: string
          objective: string
          prequal: Json | null
          prequal_at: string | null
          product_id: string | null
          project_id: string
          updated_at: string
        }
        Insert: {
          audience_note?: string | null
          channel: string
          countries?: string[]
          created_at?: string
          created_by?: string | null
          currency?: string | null
          daily_budget_cents?: number | null
          descriptions?: string[]
          headlines?: string[]
          id?: string
          keywords?: string[]
          landing_url?: string | null
          name: string
          objective: string
          prequal?: Json | null
          prequal_at?: string | null
          product_id?: string | null
          project_id: string
          updated_at?: string
        }
        Update: {
          audience_note?: string | null
          channel?: string
          countries?: string[]
          created_at?: string
          created_by?: string | null
          currency?: string | null
          daily_budget_cents?: number | null
          descriptions?: string[]
          headlines?: string[]
          id?: string
          keywords?: string[]
          landing_url?: string | null
          name?: string
          objective?: string
          prequal?: Json | null
          prequal_at?: string | null
          product_id?: string | null
          project_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_drafts_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_drafts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_guardrails: {
        Row: {
          auto_pause_on_limit: boolean
          auto_scale_enabled: boolean
          campaign_id: string
          created_at: string
          id: string
          max_daily_budget_cents: number | null
          max_daily_spend_cents: number | null
          max_total_spend_cents: number | null
          min_daily_budget_cents: number
          project_id: string
          scale_min_roas: number | null
          scale_step_percent: number
          updated_at: string
        }
        Insert: {
          auto_pause_on_limit?: boolean
          auto_scale_enabled?: boolean
          campaign_id: string
          created_at?: string
          id?: string
          max_daily_budget_cents?: number | null
          max_daily_spend_cents?: number | null
          max_total_spend_cents?: number | null
          min_daily_budget_cents?: number
          project_id: string
          scale_min_roas?: number | null
          scale_step_percent?: number
          updated_at?: string
        }
        Update: {
          auto_pause_on_limit?: boolean
          auto_scale_enabled?: boolean
          campaign_id?: string
          created_at?: string
          id?: string
          max_daily_budget_cents?: number | null
          max_daily_spend_cents?: number | null
          max_total_spend_cents?: number | null
          min_daily_budget_cents?: number
          project_id?: string
          scale_min_roas?: number | null
          scale_step_percent?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_guardrails_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_guardrails_project_id_fkey"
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
      cerebro_indice: {
        Row: {
          chunks: number
          error: string | null
          files_indexed: number
          files_pending: number
          files_total: number
          ignored: Json
          indexed_at: string | null
          last_commit_sha: string | null
          last_run_deleted: number
          last_run_files: number
          organization_id: string | null
          project_id: string
          started_at: string | null
          status: string
          suspicious: Json
          tree_etag: string | null
          updated_at: string
          workspace_id: string | null
        }
        Insert: {
          chunks?: number
          error?: string | null
          files_indexed?: number
          files_pending?: number
          files_total?: number
          ignored?: Json
          indexed_at?: string | null
          last_commit_sha?: string | null
          last_run_deleted?: number
          last_run_files?: number
          organization_id?: string | null
          project_id: string
          started_at?: string | null
          status?: string
          suspicious?: Json
          tree_etag?: string | null
          updated_at?: string
          workspace_id?: string | null
        }
        Update: {
          chunks?: number
          error?: string | null
          files_indexed?: number
          files_pending?: number
          files_total?: number
          ignored?: Json
          indexed_at?: string | null
          last_commit_sha?: string | null
          last_run_deleted?: number
          last_run_files?: number
          organization_id?: string | null
          project_id?: string
          started_at?: string | null
          status?: string
          suspicious?: Json
          tree_etag?: string | null
          updated_at?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cerebro_indice_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      cerebro_trechos: {
        Row: {
          chunk_no: number
          content: string
          file_sha: string
          id: string
          line_end: number
          line_start: number
          organization_id: string | null
          path: string
          project_id: string
          tsv: unknown
          updated_at: string
          workspace_id: string | null
        }
        Insert: {
          chunk_no: number
          content: string
          file_sha: string
          id?: string
          line_end: number
          line_start: number
          organization_id?: string | null
          path: string
          project_id: string
          tsv?: unknown
          updated_at?: string
          workspace_id?: string | null
        }
        Update: {
          chunk_no?: number
          content?: string
          file_sha?: string
          id?: string
          line_end?: number
          line_start?: number
          organization_id?: string | null
          path?: string
          project_id?: string
          tsv?: unknown
          updated_at?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cerebro_trechos_project_id_fkey"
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
      creator_assets: {
        Row: {
          asset_type: string
          created_at: string
          creator_project_id: string | null
          id: string
          metadata: Json
          name: string
          product_id: string | null
          project_id: string
          rights_note: string | null
          source: string
          storage_path: string | null
          usage_rights: string
        }
        Insert: {
          asset_type: string
          created_at?: string
          creator_project_id?: string | null
          id?: string
          metadata?: Json
          name: string
          product_id?: string | null
          project_id: string
          rights_note?: string | null
          source?: string
          storage_path?: string | null
          usage_rights?: string
        }
        Update: {
          asset_type?: string
          created_at?: string
          creator_project_id?: string | null
          id?: string
          metadata?: Json
          name?: string
          product_id?: string | null
          project_id?: string
          rights_note?: string | null
          source?: string
          storage_path?: string | null
          usage_rights?: string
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
            foreignKeyName: "creator_assets_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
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
          aspect: string
          created_at: string
          format: string
          hook: string
          id: string
          kind: string
          name: string
          preset: string
          project_id: string
          status: string
          timeline: Json
          updated_at: string
        }
        Insert: {
          aspect?: string
          created_at?: string
          format?: string
          hook?: string
          id?: string
          kind?: string
          name: string
          preset?: string
          project_id: string
          status?: string
          timeline?: Json
          updated_at?: string
        }
        Update: {
          aspect?: string
          created_at?: string
          format?: string
          hook?: string
          id?: string
          kind?: string
          name?: string
          preset?: string
          project_id?: string
          status?: string
          timeline?: Json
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
      creator_scene_jobs: {
        Row: {
          aspect: string
          asset_id: string | null
          created_at: string
          created_by: string
          error_message: string | null
          gateway_job_id: string
          id: string
          progress: number
          project_id: string
          prompt: string
          seconds: number
          status: string
          updated_at: string
        }
        Insert: {
          aspect: string
          asset_id?: string | null
          created_at?: string
          created_by?: string
          error_message?: string | null
          gateway_job_id: string
          id?: string
          progress?: number
          project_id: string
          prompt: string
          seconds: number
          status?: string
          updated_at?: string
        }
        Update: {
          aspect?: string
          asset_id?: string | null
          created_at?: string
          created_by?: string
          error_message?: string | null
          gateway_job_id?: string
          id?: string
          progress?: number
          project_id?: string
          prompt?: string
          seconds?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_scene_jobs_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "creator_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_scene_jobs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_message_templates: {
        Row: {
          body: string
          channel: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          project_id: string
          subject: string | null
          updated_at: string
        }
        Insert: {
          body: string
          channel: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          project_id: string
          subject?: string | null
          updated_at?: string
        }
        Update: {
          body?: string
          channel?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          project_id?: string
          subject?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_message_templates_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_funnels: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
          project_id: string
          steps: Json
          updated_at: string
          window_days: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          project_id: string
          steps: Json
          updated_at?: string
          window_days?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          project_id?: string
          steps?: Json
          updated_at?: string
          window_days?: number
        }
        Relationships: [
          {
            foreignKeyName: "custom_funnels_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_interactions: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          customer_id: string
          id: string
          kind: string
          occurred_at: string
          project_id: string
        }
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          customer_id: string
          id?: string
          kind: string
          occurred_at?: string
          project_id: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          customer_id?: string
          id?: string
          kind?: string
          occurred_at?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_interactions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_interactions_project_id_fkey"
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
          revoked_reason: string | null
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
          revoked_reason?: string | null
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
          revoked_reason?: string | null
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
          currency: string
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
          consent_at: string | null
          consent_source: string | null
          consent_status: string
          created_at: string
          created_by: string | null
          email: string | null
          entry_mode: string
          first_source: string | null
          id: string
          name: string | null
          notes: string | null
          phone: string | null
          project_id: string
          stage: string
          tags: string[]
          updated_at: string
        }
        Insert: {
          consent_at?: string | null
          consent_source?: string | null
          consent_status?: string
          created_at?: string
          created_by?: string | null
          email?: string | null
          entry_mode?: string
          first_source?: string | null
          id?: string
          name?: string | null
          notes?: string | null
          phone?: string | null
          project_id: string
          stage?: string
          tags?: string[]
          updated_at?: string
        }
        Update: {
          consent_at?: string | null
          consent_source?: string | null
          consent_status?: string
          created_at?: string
          created_by?: string | null
          email?: string | null
          entry_mode?: string
          first_source?: string | null
          id?: string
          name?: string | null
          notes?: string | null
          phone?: string | null
          project_id?: string
          stage?: string
          tags?: string[]
          updated_at?: string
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
      deliverable_kits: {
        Row: {
          created_at: string
          document: Json
          id: string
          plan_id: string
          project_id: string
          updated_at: string
          version: number
          workspace_id: string
        }
        Insert: {
          created_at?: string
          document: Json
          id?: string
          plan_id: string
          project_id: string
          updated_at?: string
          version?: number
          workspace_id: string
        }
        Update: {
          created_at?: string
          document?: Json
          id?: string
          plan_id?: string
          project_id?: string
          updated_at?: string
          version?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deliverable_kits_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: true
            referencedRelation: "offer_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliverable_kits_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliverable_kits_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      distribution_posts: {
        Row: {
          body: string
          channel: string
          channel_kind: string
          created_at: string
          created_by: string | null
          creator_asset_id: string | null
          final_url: string | null
          id: string
          link_url: string | null
          organic_group_id: string | null
          project_id: string
          published_at: string | null
          published_url: string | null
          scheduled_for: string | null
          status: string
          updated_at: string
          utm_campaign: string | null
        }
        Insert: {
          body: string
          channel: string
          channel_kind?: string
          created_at?: string
          created_by?: string | null
          creator_asset_id?: string | null
          final_url?: string | null
          id?: string
          link_url?: string | null
          organic_group_id?: string | null
          project_id: string
          published_at?: string | null
          published_url?: string | null
          scheduled_for?: string | null
          status?: string
          updated_at?: string
          utm_campaign?: string | null
        }
        Update: {
          body?: string
          channel?: string
          channel_kind?: string
          created_at?: string
          created_by?: string | null
          creator_asset_id?: string | null
          final_url?: string | null
          id?: string
          link_url?: string | null
          organic_group_id?: string | null
          project_id?: string
          published_at?: string | null
          published_url?: string | null
          scheduled_for?: string | null
          status?: string
          updated_at?: string
          utm_campaign?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "distribution_posts_creator_asset_id_fkey"
            columns: ["creator_asset_id"]
            isOneToOne: false
            referencedRelation: "creator_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "distribution_posts_organic_group_id_fkey"
            columns: ["organic_group_id"]
            isOneToOne: false
            referencedRelation: "organic_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "distribution_posts_project_id_fkey"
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
          created_by: string | null
          experiment_id: string
          id: string
          note: string | null
          project_id: string
          recorded_at: string
          sample_size: number
          variant: string
        }
        Insert: {
          conversions: number
          created_by?: string | null
          experiment_id: string
          id?: string
          note?: string | null
          project_id: string
          recorded_at?: string
          sample_size: number
          variant: string
        }
        Update: {
          conversions?: number
          created_by?: string | null
          experiment_id?: string
          id?: string
          note?: string | null
          project_id?: string
          recorded_at?: string
          sample_size?: number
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
          campaign_a_id: string | null
          campaign_b_id: string | null
          created_at: string
          created_by: string | null
          decision_note: string | null
          ended_on: string | null
          hypothesis: string | null
          id: string
          min_sample_per_variant: number
          name: string
          project_id: string
          source: string
          started_on: string
          status: string
          updated_at: string
          variant_a_label: string
          variant_b_label: string
        }
        Insert: {
          campaign_a_id?: string | null
          campaign_b_id?: string | null
          created_at?: string
          created_by?: string | null
          decision_note?: string | null
          ended_on?: string | null
          hypothesis?: string | null
          id?: string
          min_sample_per_variant?: number
          name: string
          project_id: string
          source: string
          started_on?: string
          status?: string
          updated_at?: string
          variant_a_label?: string
          variant_b_label?: string
        }
        Update: {
          campaign_a_id?: string | null
          campaign_b_id?: string | null
          created_at?: string
          created_by?: string | null
          decision_note?: string | null
          ended_on?: string | null
          hypothesis?: string | null
          id?: string
          min_sample_per_variant?: number
          name?: string
          project_id?: string
          source?: string
          started_on?: string
          status?: string
          updated_at?: string
          variant_a_label?: string
          variant_b_label?: string
        }
        Relationships: [
          {
            foreignKeyName: "experiments_campaign_a_id_fkey"
            columns: ["campaign_a_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experiments_campaign_b_id_fkey"
            columns: ["campaign_b_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experiments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      factory_image_runs: {
        Row: {
          aspect: string
          asset_id: string | null
          brief_id: string | null
          created_at: string
          created_by: string | null
          id: string
          mode: string
          model: string
          parent_id: string | null
          project_id: string
          prompt: string
          purpose: string
          workspace_id: string
        }
        Insert: {
          aspect: string
          asset_id?: string | null
          brief_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          mode: string
          model: string
          parent_id?: string | null
          project_id: string
          prompt: string
          purpose?: string
          workspace_id: string
        }
        Update: {
          aspect?: string
          asset_id?: string | null
          brief_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          mode?: string
          model?: string
          parent_id?: string | null
          project_id?: string
          prompt?: string
          purpose?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "factory_image_runs_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "creator_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "factory_image_runs_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "production_briefs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "factory_image_runs_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "factory_image_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "factory_image_runs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "factory_image_runs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      factory_memory_items: {
        Row: {
          created_at: string
          created_by: string | null
          details: string
          id: string
          kind: string
          name: string
          product_id: string | null
          project_id: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          details?: string
          id?: string
          kind: string
          name: string
          product_id?: string | null
          project_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          details?: string
          id?: string
          kind?: string
          name?: string
          product_id?: string | null
          project_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "factory_memory_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "factory_memory_items_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "factory_memory_items_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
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
      geo_demand_index: {
        Row: {
          country_code: string
          intensity: number
          offer_id: string
          organization_id: string
          project_id: string
          signal_count: number
          sources_used: string[]
          updated_at: string
        }
        Insert: {
          country_code: string
          intensity: number
          offer_id: string
          organization_id: string
          project_id: string
          signal_count?: number
          sources_used?: string[]
          updated_at?: string
        }
        Update: {
          country_code?: string
          intensity?: number
          offer_id?: string
          organization_id?: string
          project_id?: string
          signal_count?: number
          sources_used?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "geo_demand_index_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "market_radar_offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "geo_demand_index_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "geo_demand_index_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      github_brain_connections: {
        Row: {
          created_at: string
          created_by: string | null
          default_branch: string | null
          expires_at: string | null
          last_test: Json
          last_test_at: string | null
          level: number
          organization_id: string | null
          project_id: string
          rate_limit: number | null
          rate_remaining: number | null
          rate_reset_at: string | null
          repository: string
          status: string
          updated_at: string
          workspace_id: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          default_branch?: string | null
          expires_at?: string | null
          last_test?: Json
          last_test_at?: string | null
          level?: number
          organization_id?: string | null
          project_id: string
          rate_limit?: number | null
          rate_remaining?: number | null
          rate_reset_at?: string | null
          repository: string
          status?: string
          updated_at?: string
          workspace_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          default_branch?: string | null
          expires_at?: string | null
          last_test?: Json
          last_test_at?: string | null
          level?: number
          organization_id?: string | null
          project_id?: string
          rate_limit?: number | null
          rate_remaining?: number | null
          rate_reset_at?: string | null
          repository?: string
          status?: string
          updated_at?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "github_brain_connections_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      github_brain_secrets: {
        Row: {
          project_id: string
          token_ciphertext: string
          updated_at: string
        }
        Insert: {
          project_id: string
          token_ciphertext: string
          updated_at?: string
        }
        Update: {
          project_id?: string
          token_ciphertext?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "github_brain_secrets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "github_brain_connections"
            referencedColumns: ["project_id"]
          },
        ]
      }
      ia_ferramentas_log: {
        Row: {
          created_at: string
          id: string
          input_summary: string
          ok: boolean
          organization_id: string | null
          project_id: string
          result: string
          tool: string
          user_id: string | null
          workspace_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          input_summary?: string
          ok?: boolean
          organization_id?: string | null
          project_id: string
          result?: string
          tool: string
          user_id?: string | null
          workspace_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          input_summary?: string
          ok?: boolean
          organization_id?: string | null
          project_id?: string
          result?: string
          tool?: string
          user_id?: string | null
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ia_ferramentas_log_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      idea_batches: {
        Row: {
          audience: string
          created_at: string
          created_by: string | null
          created_count: number
          date_keys: string[]
          duplicates: number
          focus: string | null
          id: string
          mode: string
          project_id: string
          provider: string | null
          quantity: number
          workspace_id: string
        }
        Insert: {
          audience: string
          created_at?: string
          created_by?: string | null
          created_count?: number
          date_keys: string[]
          duplicates?: number
          focus?: string | null
          id?: string
          mode?: string
          project_id: string
          provider?: string | null
          quantity: number
          workspace_id: string
        }
        Update: {
          audience?: string
          created_at?: string
          created_by?: string | null
          created_count?: number
          date_keys?: string[]
          duplicates?: number
          focus?: string | null
          id?: string
          mode?: string
          project_id?: string
          provider?: string | null
          quantity?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "idea_batches_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "idea_batches_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      idea_feedback: {
        Row: {
          created_at: string
          id: string
          idea_id: string
          kind: string
          project_id: string
          reason: string | null
          user_id: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          idea_id: string
          kind: string
          project_id: string
          reason?: string | null
          user_id?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          idea_id?: string
          kind?: string
          project_id?: string
          reason?: string | null
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "idea_feedback_idea_id_fkey"
            columns: ["idea_id"]
            isOneToOne: false
            referencedRelation: "offer_ideas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "idea_feedback_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "idea_feedback_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      inbound_webhook_endpoints: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          disabled_at: string | null
          id: string
          label: string
          last_event_at: string | null
          project_id: string
          provider: string
          secret_hint: string | null
        }
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          disabled_at?: string | null
          id?: string
          label: string
          last_event_at?: string | null
          project_id: string
          provider: string
          secret_hint?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          disabled_at?: string | null
          id?: string
          label?: string
          last_event_at?: string | null
          project_id?: string
          provider?: string
          secret_hint?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inbound_webhook_endpoints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      inbound_webhook_events: {
        Row: {
          endpoint_id: string
          event_key: string
          event_type: string | null
          id: string
          is_test: boolean
          project_id: string
          provider: string
          received_at: string
          signed: boolean
          summary: Json
        }
        Insert: {
          endpoint_id: string
          event_key: string
          event_type?: string | null
          id?: string
          is_test?: boolean
          project_id: string
          provider: string
          received_at?: string
          signed?: boolean
          summary?: Json
        }
        Update: {
          endpoint_id?: string
          event_key?: string
          event_type?: string | null
          id?: string
          is_test?: boolean
          project_id?: string
          provider?: string
          received_at?: string
          signed?: boolean
          summary?: Json
        }
        Relationships: [
          {
            foreignKeyName: "inbound_webhook_events_endpoint_id_fkey"
            columns: ["endpoint_id"]
            isOneToOne: false
            referencedRelation: "inbound_webhook_endpoints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inbound_webhook_events_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      inbound_webhook_secrets: {
        Row: {
          created_at: string
          endpoint_id: string
          secret: string
        }
        Insert: {
          created_at?: string
          endpoint_id: string
          secret: string
        }
        Update: {
          created_at?: string
          endpoint_id?: string
          secret?: string
        }
        Relationships: [
          {
            foreignKeyName: "inbound_webhook_secrets_endpoint_id_fkey"
            columns: ["endpoint_id"]
            isOneToOne: true
            referencedRelation: "inbound_webhook_endpoints"
            referencedColumns: ["id"]
          },
        ]
      }
      income_opportunities: {
        Row: {
          commission_text: string | null
          created_at: string
          created_by: string | null
          id: string
          kind: string
          name: string
          notes: string | null
          payout_terms: string | null
          project_id: string
          red_flags: Json
          risk_level: string
          source_url: string | null
          status: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          commission_text?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          name: string
          notes?: string | null
          payout_terms?: string | null
          project_id: string
          red_flags?: Json
          risk_level?: string
          source_url?: string | null
          status?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          commission_text?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          name?: string
          notes?: string | null
          payout_terms?: string | null
          project_id?: string
          red_flags?: Json
          risk_level?: string
          source_url?: string | null
          status?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "income_opportunities_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "income_opportunities_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      infra_estado: {
        Row: {
          assinatura: string
          estado: Json
          organization_id: string | null
          project_id: string
          provedor: string
          selo: string
          verificado_em: string
          workspace_id: string | null
        }
        Insert: {
          assinatura: string
          estado?: Json
          organization_id?: string | null
          project_id: string
          provedor: string
          selo?: string
          verificado_em?: string
          workspace_id?: string | null
        }
        Update: {
          assinatura?: string
          estado?: Json
          organization_id?: string | null
          project_id?: string
          provedor?: string
          selo?: string
          verificado_em?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "infra_estado_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      infra_eventos: {
        Row: {
          coletado_em: string
          id: string
          lido_em: string | null
          mostrado_em: string | null
          ocorrido_em: string
          organization_id: string | null
          project_id: string
          provedor: string
          ref_externa: string
          resumo_redigido: string
          selo: string
          severidade: string
          silenciado_em: string | null
          tipo: string
          titulo: string
          workspace_id: string | null
        }
        Insert: {
          coletado_em?: string
          id?: string
          lido_em?: string | null
          mostrado_em?: string | null
          ocorrido_em?: string
          organization_id?: string | null
          project_id: string
          provedor: string
          ref_externa: string
          resumo_redigido?: string
          selo?: string
          severidade?: string
          silenciado_em?: string | null
          tipo: string
          titulo: string
          workspace_id?: string | null
        }
        Update: {
          coletado_em?: string
          id?: string
          lido_em?: string | null
          mostrado_em?: string | null
          ocorrido_em?: string
          organization_id?: string | null
          project_id?: string
          provedor?: string
          ref_externa?: string
          resumo_redigido?: string
          selo?: string
          severidade?: string
          silenciado_em?: string | null
          tipo?: string
          titulo?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "infra_eventos_project_id_fkey"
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
          refresh_lock_expires_at: string | null
          refresh_lock_owner: string | null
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
          refresh_lock_expires_at?: string | null
          refresh_lock_owner?: string | null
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
          refresh_lock_expires_at?: string | null
          refresh_lock_owner?: string | null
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
      intelligence_engine_runs: {
        Row: {
          error_message: string | null
          finished_at: string | null
          geo_rows_written: number
          id: string
          offers_scanned: number
          offers_without_signals: number
          scores_written: number
          signals_collected: number
          started_at: string
          status: string
        }
        Insert: {
          error_message?: string | null
          finished_at?: string | null
          geo_rows_written?: number
          id?: string
          offers_scanned?: number
          offers_without_signals?: number
          scores_written?: number
          signals_collected?: number
          started_at?: string
          status?: string
        }
        Update: {
          error_message?: string | null
          finished_at?: string | null
          geo_rows_written?: number
          id?: string
          offers_scanned?: number
          offers_without_signals?: number
          scores_written?: number
          signals_collected?: number
          started_at?: string
          status?: string
        }
        Relationships: []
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
          category: string | null
          country_code: string | null
          created_by: string | null
          destination_fingerprint: string | null
          entry_mode: string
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
          saved_product_id: string | null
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
          category?: string | null
          country_code?: string | null
          created_by?: string | null
          destination_fingerprint?: string | null
          entry_mode?: string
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
          saved_product_id?: string | null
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
          category?: string | null
          country_code?: string | null
          created_by?: string | null
          destination_fingerprint?: string | null
          entry_mode?: string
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
          saved_product_id?: string | null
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
          {
            foreignKeyName: "market_radar_offers_saved_product_id_fkey"
            columns: ["saved_product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      market_signals: {
        Row: {
          collected_at: string
          country_code: string | null
          created_at: string
          criterion: string
          id: string
          normalization_method: string
          normalized_value: number
          offer_id: string
          organization_id: string
          project_id: string
          raw_unit: string | null
          raw_value: number | null
          source: string
          source_ref: string
          source_url: string | null
        }
        Insert: {
          collected_at?: string
          country_code?: string | null
          created_at?: string
          criterion: string
          id?: string
          normalization_method: string
          normalized_value: number
          offer_id: string
          organization_id: string
          project_id: string
          raw_unit?: string | null
          raw_value?: number | null
          source: string
          source_ref: string
          source_url?: string | null
        }
        Update: {
          collected_at?: string
          country_code?: string | null
          created_at?: string
          criterion?: string
          id?: string
          normalization_method?: string
          normalized_value?: number
          offer_id?: string
          organization_id?: string
          project_id?: string
          raw_unit?: string | null
          raw_value?: number | null
          source?: string
          source_ref?: string
          source_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "market_signals_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "market_radar_offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "market_signals_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "market_signals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      media_action_logs: {
        Row: {
          account_id: string
          action: string
          campaign_id: string | null
          connection_id: string
          created_at: string
          created_by: string | null
          error_code: string | null
          id: string
          mode: string
          organization_id: string
          outcome: string
          project_id: string
          provider_id: string
          request_fingerprint: string | null
          safe_metadata: Json
        }
        Insert: {
          account_id: string
          action: string
          campaign_id?: string | null
          connection_id: string
          created_at?: string
          created_by?: string | null
          error_code?: string | null
          id?: string
          mode: string
          organization_id: string
          outcome: string
          project_id: string
          provider_id: string
          request_fingerprint?: string | null
          safe_metadata?: Json
        }
        Update: {
          account_id?: string
          action?: string
          campaign_id?: string | null
          connection_id?: string
          created_at?: string
          created_by?: string | null
          error_code?: string | null
          id?: string
          mode?: string
          organization_id?: string
          outcome?: string
          project_id?: string
          provider_id?: string
          request_fingerprint?: string | null
          safe_metadata?: Json
        }
        Relationships: [
          {
            foreignKeyName: "media_action_logs_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "integration_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_action_logs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      media_control_rules: {
        Row: {
          account_id: string
          connection_id: string
          created_at: string
          created_by: string | null
          daily_spend_cap: number | null
          enabled: boolean
          id: string
          max_cpa: number | null
          max_cpc: number | null
          max_daily_increase_percent: number
          min_roas: number | null
          organization_id: string
          pause_on_cap: boolean
          project_id: string
          provider_id: string
          require_confirmation: boolean
          total_spend_cap: number | null
          updated_at: string
        }
        Insert: {
          account_id: string
          connection_id: string
          created_at?: string
          created_by?: string | null
          daily_spend_cap?: number | null
          enabled?: boolean
          id?: string
          max_cpa?: number | null
          max_cpc?: number | null
          max_daily_increase_percent?: number
          min_roas?: number | null
          organization_id: string
          pause_on_cap?: boolean
          project_id: string
          provider_id: string
          require_confirmation?: boolean
          total_spend_cap?: number | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          connection_id?: string
          created_at?: string
          created_by?: string | null
          daily_spend_cap?: number | null
          enabled?: boolean
          id?: string
          max_cpa?: number | null
          max_cpc?: number | null
          max_daily_increase_percent?: number
          min_roas?: number | null
          organization_id?: string
          pause_on_cap?: boolean
          project_id?: string
          provider_id?: string
          require_confirmation?: boolean
          total_spend_cap?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "media_control_rules_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "integration_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_control_rules_project_id_fkey"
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
      ninja_ai_chat_messages: {
        Row: {
          created_at: string
          id: string
          message_id: string
          parts: Json
          project_id: string
          role: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message_id: string
          parts?: Json
          project_id: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message_id?: string
          parts?: Json
          project_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ninja_ai_chat_messages_project_id_fkey"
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
          sales_auto_publish: boolean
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
          sales_auto_publish?: boolean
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
          sales_auto_publish?: boolean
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
          api_key_id: string | null
          id: string
          method: string
          occurred_at: string
          project_id: string
          request_id: string
          resource: string
          response_status: number
        }
        Insert: {
          api_key_id?: string | null
          id?: string
          method: string
          occurred_at?: string
          project_id: string
          request_id: string
          resource: string
          response_status: number
        }
        Update: {
          api_key_id?: string | null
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
          idempotency_key: string
          project_id: string
          request_hash: string
          response_body: Json
          response_status: number
        }
        Insert: {
          created_at?: string
          idempotency_key: string
          project_id: string
          request_hash: string
          response_body?: Json
          response_status: number
        }
        Update: {
          created_at?: string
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
          created_by: string | null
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
          created_by?: string | null
          expires_at?: string | null
          id?: string
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name: string
          project_id: string
          revoked_at?: string | null
          scopes: string[]
        }
        Update: {
          created_at?: string
          created_by?: string | null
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
      ninja_fraud_alerts: {
        Row: {
          buyer_fingerprint: string | null
          created_at: string
          evidence: Json
          id: string
          project_id: string | null
          reason_code: string
          reviewed_at: string | null
          reviewed_by: string | null
          severity: string
          status: string
        }
        Insert: {
          buyer_fingerprint?: string | null
          created_at?: string
          evidence?: Json
          id?: string
          project_id?: string | null
          reason_code: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          severity?: string
          status?: string
        }
        Update: {
          buyer_fingerprint?: string | null
          created_at?: string
          evidence?: Json
          id?: string
          project_id?: string | null
          reason_code?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          severity?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ninja_fraud_alerts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ninja_security_audit: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          id: string
          ip: unknown
          metadata: Json
          project_id: string | null
          request_id: string | null
          target_id: string | null
          target_type: string | null
          user_agent: string | null
        }
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          id?: string
          ip?: unknown
          metadata?: Json
          project_id?: string | null
          request_id?: string | null
          target_id?: string | null
          target_type?: string | null
          user_agent?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          id?: string
          ip?: unknown
          metadata?: Json
          project_id?: string | null
          request_id?: string | null
          target_id?: string | null
          target_type?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ninja_security_audit_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          category: string
          created_at: string
          id: string
          min_severity: string
          panel: boolean
          project_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          min_severity?: string
          panel?: boolean
          project_id: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          min_severity?: string
          panel?: boolean
          project_id?: string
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
      offer_ideas: {
        Row: {
          audience: string
          audience_type: string
          batch_id: string | null
          created_at: string
          date_key: string
          date_label: string
          delivery_format: string
          discard_reason: string | null
          id: string
          price_max_cents: number
          price_min_cents: number
          project_id: string
          promise: string
          quality: number | null
          quality_reasons: string[]
          saturation: string
          seal: string
          status: string
          tags: string[]
          title: string
          updated_at: string
          why_now: string
          workspace_id: string
        }
        Insert: {
          audience: string
          audience_type: string
          batch_id?: string | null
          created_at?: string
          date_key: string
          date_label: string
          delivery_format: string
          discard_reason?: string | null
          id?: string
          price_max_cents: number
          price_min_cents: number
          project_id: string
          promise: string
          quality?: number | null
          quality_reasons?: string[]
          saturation: string
          seal: string
          status?: string
          tags?: string[]
          title: string
          updated_at?: string
          why_now: string
          workspace_id: string
        }
        Update: {
          audience?: string
          audience_type?: string
          batch_id?: string | null
          created_at?: string
          date_key?: string
          date_label?: string
          delivery_format?: string
          discard_reason?: string | null
          id?: string
          price_max_cents?: number
          price_min_cents?: number
          project_id?: string
          promise?: string
          quality?: number | null
          quality_reasons?: string[]
          saturation?: string
          seal?: string
          status?: string
          tags?: string[]
          title?: string
          updated_at?: string
          why_now?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_ideas_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "idea_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_ideas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_ideas_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_plan_versions: {
        Row: {
          author: string
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          plan_id: string
          project_id: string
          snapshot: Json
          version: number
          workspace_id: string
        }
        Insert: {
          author: string
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          plan_id: string
          project_id: string
          snapshot: Json
          version: number
          workspace_id: string
        }
        Update: {
          author?: string
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          plan_id?: string
          project_id?: string
          snapshot?: Json
          version?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_plan_versions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "offer_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_plan_versions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_plan_versions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_plans: {
        Row: {
          blocks: Json
          calc: Json
          created_at: string
          created_by: string | null
          id: string
          idea_id: string | null
          name: string
          project_id: string
          provider: string | null
          status: string
          updated_at: string
          version: number
          workspace_id: string
        }
        Insert: {
          blocks?: Json
          calc?: Json
          created_at?: string
          created_by?: string | null
          id?: string
          idea_id?: string | null
          name: string
          project_id: string
          provider?: string | null
          status?: string
          updated_at?: string
          version?: number
          workspace_id: string
        }
        Update: {
          blocks?: Json
          calc?: Json
          created_at?: string
          created_by?: string | null
          id?: string
          idea_id?: string | null
          name?: string
          project_id?: string
          provider?: string | null
          status?: string
          updated_at?: string
          version?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_plans_idea_id_fkey"
            columns: ["idea_id"]
            isOneToOne: false
            referencedRelation: "offer_ideas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_plans_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_plans_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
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
          currency: string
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
      operating_costs: {
        Row: {
          amount_cents: number
          category: string
          created_at: string
          created_by: string | null
          currency: string
          ends_on: string | null
          id: string
          name: string
          notes: string | null
          project_id: string
          recurrence: string
          starts_on: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          amount_cents: number
          category?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          ends_on?: string | null
          id?: string
          name: string
          notes?: string | null
          project_id: string
          recurrence?: string
          starts_on?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          amount_cents?: number
          category?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          ends_on?: string | null
          id?: string
          name?: string
          notes?: string | null
          project_id?: string
          recurrence?: string
          starts_on?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "operating_costs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operating_costs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_score_weights: {
        Row: {
          criterion: string
          organization_id: string
          updated_at: string
          updated_by: string | null
          weight: number
        }
        Insert: {
          criterion: string
          organization_id: string
          updated_at?: string
          updated_by?: string | null
          weight: number
        }
        Update: {
          criterion?: string
          organization_id?: string
          updated_at?: string
          updated_by?: string | null
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_score_weights_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_scores: {
        Row: {
          calculated_at: string
          criteria_used: string[]
          missing_criteria: string[]
          offer_id: string
          opportunity_score: number
          organization_id: string
          project_id: string
          seasonal_matches: Json
          sources_used: string[]
          trend: string
          trend_basis: string
          weights_applied: Json
        }
        Insert: {
          calculated_at?: string
          criteria_used: string[]
          missing_criteria?: string[]
          offer_id: string
          opportunity_score: number
          organization_id: string
          project_id: string
          seasonal_matches?: Json
          sources_used: string[]
          trend: string
          trend_basis: string
          weights_applied?: Json
        }
        Update: {
          calculated_at?: string
          criteria_used?: string[]
          missing_criteria?: string[]
          offer_id?: string
          opportunity_score?: number
          organization_id?: string
          project_id?: string
          seasonal_matches?: Json
          sources_used?: string[]
          trend?: string
          trend_basis?: string
          weights_applied?: Json
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_scores_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: true
            referencedRelation: "market_radar_offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_scores_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_scores_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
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
      organic_groups: {
        Row: {
          allows_links: boolean
          created_at: string
          created_by: string | null
          id: string
          name: string
          niche: string
          project_id: string
          rules_note: string | null
          url: string
        }
        Insert: {
          allows_links?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          niche: string
          project_id: string
          rules_note?: string | null
          url: string
        }
        Update: {
          allows_links?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          niche?: string
          project_id?: string
          rules_note?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "organic_groups_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          organization_id: string
          revoked_at: string | null
          role: Database["public"]["Enums"]["app_role"]
          token_hash: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          organization_id: string
          revoked_at?: string | null
          role: Database["public"]["Enums"]["app_role"]
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          organization_id?: string
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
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
      product_analyses: {
        Row: {
          candidate_id: string
          created_at: string
          created_by: string | null
          id: string
          inputs: Json
          project_id: string
          result: Json
          verdict: string
        }
        Insert: {
          candidate_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          inputs: Json
          project_id: string
          result: Json
          verdict: string
        }
        Update: {
          candidate_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          inputs?: Json
          project_id?: string
          result?: Json
          verdict?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_analyses_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "product_candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_analyses_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      product_build_versions: {
        Row: {
          build_id: string
          created_at: string
          created_by: string | null
          doc: Json
          file_bytes: number | null
          file_path: string | null
          id: string
          note: string | null
          page_count: number | null
          project_id: string
          version: number
        }
        Insert: {
          build_id: string
          created_at?: string
          created_by?: string | null
          doc: Json
          file_bytes?: number | null
          file_path?: string | null
          id?: string
          note?: string | null
          page_count?: number | null
          project_id: string
          version: number
        }
        Update: {
          build_id?: string
          created_at?: string
          created_by?: string | null
          doc?: Json
          file_bytes?: number | null
          file_path?: string | null
          id?: string
          note?: string | null
          page_count?: number | null
          project_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_build_versions_build_id_fkey"
            columns: ["build_id"]
            isOneToOne: false
            referencedRelation: "product_builds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_build_versions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      product_builds: {
        Row: {
          approval_checks: Json | null
          approved_at: string | null
          approved_by: string | null
          audience: string | null
          candidate_id: string | null
          created_at: string
          created_by: string | null
          currency: string
          depth: string
          doc: Json
          goal: string | null
          id: string
          language: string
          manual_checks: Json
          own_content_confirmed: boolean
          payment_fee_pct: number | null
          planned_price_cents: number | null
          product_type: string
          project_id: string
          published_at: string | null
          quality: Json | null
          quality_checked_at: string | null
          rights_basis: string
          sales_product_id: string | null
          status: string
          tax_pct: number | null
          theme: Json
          title: string
          unit_cost_cents: number | null
          updated_at: string
        }
        Insert: {
          approval_checks?: Json | null
          approved_at?: string | null
          approved_by?: string | null
          audience?: string | null
          candidate_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          depth?: string
          doc?: Json
          goal?: string | null
          id?: string
          language?: string
          manual_checks?: Json
          own_content_confirmed?: boolean
          payment_fee_pct?: number | null
          planned_price_cents?: number | null
          product_type: string
          project_id: string
          published_at?: string | null
          quality?: Json | null
          quality_checked_at?: string | null
          rights_basis?: string
          sales_product_id?: string | null
          status?: string
          tax_pct?: number | null
          theme?: Json
          title: string
          unit_cost_cents?: number | null
          updated_at?: string
        }
        Update: {
          approval_checks?: Json | null
          approved_at?: string | null
          approved_by?: string | null
          audience?: string | null
          candidate_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          depth?: string
          doc?: Json
          goal?: string | null
          id?: string
          language?: string
          manual_checks?: Json
          own_content_confirmed?: boolean
          payment_fee_pct?: number | null
          planned_price_cents?: number | null
          product_type?: string
          project_id?: string
          published_at?: string | null
          quality?: Json | null
          quality_checked_at?: string | null
          rights_basis?: string
          sales_product_id?: string | null
          status?: string
          tax_pct?: number | null
          theme?: Json
          title?: string
          unit_cost_cents?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_builds_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "product_candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_builds_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_builds_sales_product_id_fkey"
            columns: ["sales_product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_candidates: {
        Row: {
          audience: string | null
          category: string | null
          collected_at: string
          confidence: string
          country: string | null
          created_at: string
          created_by: string | null
          currency: string | null
          dedupe_key: string
          description: string | null
          distribution_model: string | null
          format: string
          id: string
          language: string | null
          niche: string | null
          notes: string | null
          observed_price_cents: number | null
          product_kind: string
          project_id: string
          radar_offer_id: string | null
          research_job_id: string | null
          source_id: string
          source_url: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          audience?: string | null
          category?: string | null
          collected_at?: string
          confidence?: string
          country?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          dedupe_key: string
          description?: string | null
          distribution_model?: string | null
          format?: string
          id?: string
          language?: string | null
          niche?: string | null
          notes?: string | null
          observed_price_cents?: number | null
          product_kind?: string
          project_id: string
          radar_offer_id?: string | null
          research_job_id?: string | null
          source_id: string
          source_url?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          audience?: string | null
          category?: string | null
          collected_at?: string
          confidence?: string
          country?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          dedupe_key?: string
          description?: string | null
          distribution_model?: string | null
          format?: string
          id?: string
          language?: string | null
          niche?: string | null
          notes?: string | null
          observed_price_cents?: number | null
          product_kind?: string
          project_id?: string
          radar_offer_id?: string | null
          research_job_id?: string | null
          source_id?: string
          source_url?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_candidates_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_candidates_radar_offer_id_fkey"
            columns: ["radar_offer_id"]
            isOneToOne: false
            referencedRelation: "market_radar_offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_candidates_research_job_id_fkey"
            columns: ["research_job_id"]
            isOneToOne: false
            referencedRelation: "product_research_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      product_launches: {
        Row: {
          build_id: string
          campaign_draft_id: string | null
          created_at: string
          created_by: string | null
          id: string
          offer: Json
          project_id: string
          updated_at: string
        }
        Insert: {
          build_id: string
          campaign_draft_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          offer?: Json
          project_id: string
          updated_at?: string
        }
        Update: {
          build_id?: string
          campaign_draft_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          offer?: Json
          project_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_launches_build_id_fkey"
            columns: ["build_id"]
            isOneToOne: true
            referencedRelation: "product_builds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_launches_campaign_draft_id_fkey"
            columns: ["campaign_draft_id"]
            isOneToOne: false
            referencedRelation: "campaign_drafts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_launches_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      product_research_jobs: {
        Row: {
          blocked_rights: number
          country: string | null
          created_at: string
          created_by: string | null
          duplicates: number
          errors: Json
          found: number
          id: string
          imported: number
          method: string
          needs_review: boolean
          project_id: string
          query: string
          result: Json | null
          sources: string[]
        }
        Insert: {
          blocked_rights?: number
          country?: string | null
          created_at?: string
          created_by?: string | null
          duplicates?: number
          errors?: Json
          found?: number
          id?: string
          imported?: number
          method: string
          needs_review?: boolean
          project_id: string
          query: string
          result?: Json | null
          sources?: string[]
        }
        Update: {
          blocked_rights?: number
          country?: string | null
          created_at?: string
          created_by?: string | null
          duplicates?: number
          errors?: Json
          found?: number
          id?: string
          imported?: number
          method?: string
          needs_review?: boolean
          project_id?: string
          query?: string
          result?: Json | null
          sources?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "product_research_jobs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      product_rights_evidence: {
        Row: {
          approved_by: string | null
          can_distribute: boolean
          can_modify: boolean
          can_resell: boolean
          candidate_id: string
          confirmed: boolean
          created_at: string
          holder: string | null
          id: string
          license_doc_url: string | null
          origin: string | null
          project_id: string
          restrictions: string | null
          rights_class: string
          updated_at: string
          url: string | null
          valid_until: string | null
          verified_at: string | null
        }
        Insert: {
          approved_by?: string | null
          can_distribute?: boolean
          can_modify?: boolean
          can_resell?: boolean
          candidate_id: string
          confirmed?: boolean
          created_at?: string
          holder?: string | null
          id?: string
          license_doc_url?: string | null
          origin?: string | null
          project_id: string
          restrictions?: string | null
          rights_class?: string
          updated_at?: string
          url?: string | null
          valid_until?: string | null
          verified_at?: string | null
        }
        Update: {
          approved_by?: string | null
          can_distribute?: boolean
          can_modify?: boolean
          can_resell?: boolean
          candidate_id?: string
          confirmed?: boolean
          created_at?: string
          holder?: string | null
          id?: string
          license_doc_url?: string | null
          origin?: string | null
          project_id?: string
          restrictions?: string | null
          rights_class?: string
          updated_at?: string
          url?: string | null
          valid_until?: string | null
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_rights_evidence_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: true
            referencedRelation: "product_candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_rights_evidence_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      product_viability_assessments: {
        Row: {
          checklist: Json
          created_at: string
          created_by: string | null
          gate_decision: string
          id: string
          inputs: Json
          manual_stage: string | null
          mode: string
          name: string
          next_action: string | null
          product_id: string | null
          project_id: string
          test_results: Json
          updated_at: string
          validation_criterion: string | null
          validation_period: string | null
          validation_status: string
          workspace_id: string
        }
        Insert: {
          checklist?: Json
          created_at?: string
          created_by?: string | null
          gate_decision?: string
          id?: string
          inputs?: Json
          manual_stage?: string | null
          mode?: string
          name: string
          next_action?: string | null
          product_id?: string | null
          project_id: string
          test_results?: Json
          updated_at?: string
          validation_criterion?: string | null
          validation_period?: string | null
          validation_status?: string
          workspace_id: string
        }
        Update: {
          checklist?: Json
          created_at?: string
          created_by?: string | null
          gate_decision?: string
          id?: string
          inputs?: Json
          manual_stage?: string | null
          mode?: string
          name?: string
          next_action?: string | null
          product_id?: string | null
          project_id?: string
          test_results?: Json
          updated_at?: string
          validation_criterion?: string | null
          validation_period?: string | null
          validation_status?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_viability_assessments_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_viability_assessments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_viability_assessments_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      product_viability_history: {
        Row: {
          assessment_id: string
          changed_at: string
          changed_by: string | null
          gate_decision: string
          id: string
          project_id: string
          validation_status: string
        }
        Insert: {
          assessment_id: string
          changed_at?: string
          changed_by?: string | null
          gate_decision: string
          id?: string
          project_id: string
          validation_status: string
        }
        Update: {
          assessment_id?: string
          changed_at?: string
          changed_by?: string | null
          gate_decision?: string
          id?: string
          project_id?: string
          validation_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_viability_history_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "product_viability_assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_viability_history_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      production_briefs: {
        Row: {
          approved_at: string | null
          created_at: string
          created_by: string | null
          fields: Json
          id: string
          product_id: string | null
          project_id: string
          status: string
          title: string
          updated_at: string
          version: number
          workspace_id: string
        }
        Insert: {
          approved_at?: string | null
          created_at?: string
          created_by?: string | null
          fields?: Json
          id?: string
          product_id?: string | null
          project_id: string
          status?: string
          title: string
          updated_at?: string
          version?: number
          workspace_id: string
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          created_by?: string | null
          fields?: Json
          id?: string
          product_id?: string | null
          project_id?: string
          status?: string
          title?: string
          updated_at?: string
          version?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "production_briefs_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_briefs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_briefs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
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
      radar_collections: {
        Row: {
          error: string | null
          finished_at: string | null
          id: string
          quota_used: number
          requested_by: string | null
          rows_written: number
          source_id: string
          started_at: string
          status: string
          trigger: string
        }
        Insert: {
          error?: string | null
          finished_at?: string | null
          id?: string
          quota_used?: number
          requested_by?: string | null
          rows_written?: number
          source_id: string
          started_at?: string
          status?: string
          trigger?: string
        }
        Update: {
          error?: string | null
          finished_at?: string | null
          id?: string
          quota_used?: number
          requested_by?: string | null
          rows_written?: number
          source_id?: string
          started_at?: string
          status?: string
          trigger?: string
        }
        Relationships: [
          {
            foreignKeyName: "radar_collections_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "radar_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      radar_countries: {
        Row: {
          continent: string
          currencies: string[]
          iso_num: string | null
          iso2: string
          languages: string[]
          lat: number
          lng: number
          name_pt: string
          subregion: string | null
          timezones: string[]
        }
        Insert: {
          continent: string
          currencies?: string[]
          iso_num?: string | null
          iso2: string
          languages?: string[]
          lat: number
          lng: number
          name_pt: string
          subregion?: string | null
          timezones?: string[]
        }
        Update: {
          continent?: string
          currencies?: string[]
          iso_num?: string | null
          iso2?: string
          languages?: string[]
          lat?: number
          lng?: number
          name_pt?: string
          subregion?: string | null
          timezones?: string[]
        }
        Relationships: []
      }
      radar_custom_dates: {
        Row: {
          country_code: string
          created_at: string
          created_by: string | null
          date: string
          id: string
          name: string
          project_id: string
          workspace_id: string
        }
        Insert: {
          country_code: string
          created_at?: string
          created_by?: string | null
          date: string
          id?: string
          name: string
          project_id: string
          workspace_id: string
        }
        Update: {
          country_code?: string
          created_at?: string
          created_by?: string | null
          date?: string
          id?: string
          name?: string
          project_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "radar_custom_dates_country_code_fkey"
            columns: ["country_code"]
            isOneToOne: false
            referencedRelation: "radar_countries"
            referencedColumns: ["iso2"]
          },
          {
            foreignKeyName: "radar_custom_dates_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "radar_custom_dates_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      radar_dates: {
        Row: {
          collected_at: string
          country_code: string
          date: string
          id: string
          kind: string
          local_name: string | null
          name: string
          natural_key: string
          source_id: string
        }
        Insert: {
          collected_at: string
          country_code: string
          date: string
          id?: string
          kind?: string
          local_name?: string | null
          name: string
          natural_key: string
          source_id: string
        }
        Update: {
          collected_at?: string
          country_code?: string
          date?: string
          id?: string
          kind?: string
          local_name?: string | null
          name?: string
          natural_key?: string
          source_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "radar_dates_country_code_fkey"
            columns: ["country_code"]
            isOneToOne: false
            referencedRelation: "radar_countries"
            referencedColumns: ["iso2"]
          },
          {
            foreignKeyName: "radar_dates_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "radar_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      radar_products: {
        Row: {
          affiliate_url: string | null
          commission_pct: number | null
          country_code: string
          created_at: string
          created_by: string | null
          currency: string | null
          id: string
          natural_key: string
          origin: string
          platform: string
          price: number | null
          product_kind: string
          project_id: string
          sales_signal: number | null
          sales_signal_label: string | null
          title: string
          title_lang: string | null
          updated_at: string
        }
        Insert: {
          affiliate_url?: string | null
          commission_pct?: number | null
          country_code: string
          created_at?: string
          created_by?: string | null
          currency?: string | null
          id?: string
          natural_key: string
          origin?: string
          platform: string
          price?: number | null
          product_kind?: string
          project_id: string
          sales_signal?: number | null
          sales_signal_label?: string | null
          title: string
          title_lang?: string | null
          updated_at?: string
        }
        Update: {
          affiliate_url?: string | null
          commission_pct?: number | null
          country_code?: string
          created_at?: string
          created_by?: string | null
          currency?: string | null
          id?: string
          natural_key?: string
          origin?: string
          platform?: string
          price?: number | null
          product_kind?: string
          project_id?: string
          sales_signal?: number | null
          sales_signal_label?: string | null
          title?: string
          title_lang?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      radar_risk_ceilings: {
        Row: {
          currency: string
          daily_cap_cents: number | null
          max_test_cost_cents: number
          monthly_cap_cents: number | null
          project_id: string
          updated_at: string
          updated_by: string | null
          weekly_cap_cents: number | null
          workspace_id: string
        }
        Insert: {
          currency: string
          daily_cap_cents?: number | null
          max_test_cost_cents: number
          monthly_cap_cents?: number | null
          project_id: string
          updated_at?: string
          updated_by?: string | null
          weekly_cap_cents?: number | null
          workspace_id: string
        }
        Update: {
          currency?: string
          daily_cap_cents?: number | null
          max_test_cost_cents?: number
          monthly_cap_cents?: number | null
          project_id?: string
          updated_at?: string
          updated_by?: string | null
          weekly_cap_cents?: number | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "radar_risk_ceilings_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "radar_risk_ceilings_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      radar_signals: {
        Row: {
          category: string | null
          collected_at: string
          confidence: string
          country_code: string | null
          entered_at: string
          id: string
          methodology: string
          natural_key: string
          signal_type: string
          source_id: string
          source_type: string
          source_url: string | null
          term: string
          trend: string | null
          unit: string | null
          updated_at: string
          value: number | null
          window_label: string | null
        }
        Insert: {
          category?: string | null
          collected_at: string
          confidence?: string
          country_code?: string | null
          entered_at?: string
          id?: string
          methodology: string
          natural_key: string
          signal_type: string
          source_id: string
          source_type?: string
          source_url?: string | null
          term: string
          trend?: string | null
          unit?: string | null
          updated_at?: string
          value?: number | null
          window_label?: string | null
        }
        Update: {
          category?: string | null
          collected_at?: string
          confidence?: string
          country_code?: string | null
          entered_at?: string
          id?: string
          methodology?: string
          natural_key?: string
          signal_type?: string
          source_id?: string
          source_type?: string
          source_url?: string | null
          term?: string
          trend?: string | null
          unit?: string | null
          updated_at?: string
          value?: number | null
          window_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "radar_signals_country_code_fkey"
            columns: ["country_code"]
            isOneToOne: false
            referencedRelation: "radar_countries"
            referencedColumns: ["iso2"]
          },
          {
            foreignKeyName: "radar_signals_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "radar_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      radar_sources: {
        Row: {
          cadence_minutes: number | null
          collector_status: string
          coverage: string
          credential_env: string[]
          cursor: number
          daily_quota: number | null
          delivers: string
          doc_confirmed: boolean
          doc_url: string | null
          id: string
          kind: string
          last_error: string | null
          last_ok_at: string | null
          name: string
          next_run_at: string | null
          quota_day: string | null
          quota_unit: string | null
          quota_used_today: number
          site_url: string | null
          slug: string
          sort_order: number
          state: string
          updated_at: string
        }
        Insert: {
          cadence_minutes?: number | null
          collector_status?: string
          coverage: string
          credential_env?: string[]
          cursor?: number
          daily_quota?: number | null
          delivers: string
          doc_confirmed?: boolean
          doc_url?: string | null
          id?: string
          kind: string
          last_error?: string | null
          last_ok_at?: string | null
          name: string
          next_run_at?: string | null
          quota_day?: string | null
          quota_unit?: string | null
          quota_used_today?: number
          site_url?: string | null
          slug: string
          sort_order?: number
          state?: string
          updated_at?: string
        }
        Update: {
          cadence_minutes?: number | null
          collector_status?: string
          coverage?: string
          credential_env?: string[]
          cursor?: number
          daily_quota?: number | null
          delivers?: string
          doc_confirmed?: boolean
          doc_url?: string | null
          id?: string
          kind?: string
          last_error?: string | null
          last_ok_at?: string | null
          name?: string
          next_run_at?: string | null
          quota_day?: string | null
          quota_unit?: string | null
          quota_used_today?: number
          site_url?: string | null
          slug?: string
          sort_order?: number
          state?: string
          updated_at?: string
        }
        Relationships: []
      }
      radar_test_plans: {
        Row: {
          cooling_started_at: string | null
          created_at: string
          created_by: string | null
          currency: string
          duration_days: number
          ended_at: string | null
          escalation_justification: string | null
          evidence_level: number | null
          hypothesis: string
          id: string
          learning: string | null
          max_cost_cents: number
          offer_id: string
          outcome: string | null
          project_id: string
          result: string | null
          revenue_cents: number | null
          risk_ceiling_cents: number
          spent_cents: number | null
          started_at: string | null
          status: string
          stop_rule: string
          target_metric: string | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          cooling_started_at?: string | null
          created_at?: string
          created_by?: string | null
          currency: string
          duration_days: number
          ended_at?: string | null
          escalation_justification?: string | null
          evidence_level?: number | null
          hypothesis: string
          id?: string
          learning?: string | null
          max_cost_cents: number
          offer_id: string
          outcome?: string | null
          project_id: string
          result?: string | null
          revenue_cents?: number | null
          risk_ceiling_cents: number
          spent_cents?: number | null
          started_at?: string | null
          status?: string
          stop_rule: string
          target_metric?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          cooling_started_at?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          duration_days?: number
          ended_at?: string | null
          escalation_justification?: string | null
          evidence_level?: number | null
          hypothesis?: string
          id?: string
          learning?: string | null
          max_cost_cents?: number
          offer_id?: string
          outcome?: string | null
          project_id?: string
          result?: string | null
          revenue_cents?: number | null
          risk_ceiling_cents?: number
          spent_cents?: number | null
          started_at?: string | null
          status?: string
          stop_rule?: string
          target_metric?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "radar_test_plans_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "market_radar_offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "radar_test_plans_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "radar_test_plans_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      radar_translations: {
        Row: {
          created_at: string
          target_lang: string
          text_hash: string
          translated: string
        }
        Insert: {
          created_at?: string
          target_lang?: string
          text_hash: string
          translated: string
        }
        Update: {
          created_at?: string
          target_lang?: string
          text_hash?: string
          translated?: string
        }
        Relationships: []
      }
      sales_page_events: {
        Row: {
          created_at: string
          id: string
          kind: string
          page_id: string
          project_id: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          kind: string
          page_id: string
          project_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          page_id?: string
          project_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_page_events_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "seo_pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_page_events_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_page_events_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_page_operations: {
        Row: {
          created_at: string
          id: string
          intent: string
          message_id: string
          page_id: string | null
          project_id: string
          provider: string | null
          result: Json | null
          status: string
          user_id: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          intent: string
          message_id: string
          page_id?: string | null
          project_id: string
          provider?: string | null
          result?: Json | null
          status?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          intent?: string
          message_id?: string
          page_id?: string | null
          project_id?: string
          provider?: string | null
          result?: Json | null
          status?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_page_operations_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "seo_pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_page_operations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_page_operations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_page_publications: {
        Row: {
          document: Json
          slug: string
          updated_at: string
          verified_at: string | null
          version: number
        }
        Insert: {
          document: Json
          slug: string
          updated_at?: string
          verified_at?: string | null
          version: number
        }
        Update: {
          document?: Json
          slug?: string
          updated_at?: string
          verified_at?: string | null
          version?: number
        }
        Relationships: []
      }
      sales_page_versions: {
        Row: {
          created_at: string
          document: Json
          id: string
          page_id: string
          project_id: string
          version: number
          workspace_id: string
        }
        Insert: {
          created_at?: string
          document: Json
          id?: string
          page_id: string
          project_id: string
          version: number
          workspace_id: string
        }
        Update: {
          created_at?: string
          document?: Json
          id?: string
          page_id?: string
          project_id?: string
          version?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_page_versions_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "seo_pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_page_versions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_page_versions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      seasonal_date_overrides: {
        Row: {
          active: boolean
          ad_days: number | null
          date_key: string
          production_days: number | null
          project_id: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          active?: boolean
          ad_days?: number | null
          date_key: string
          production_days?: number | null
          project_id: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          active?: boolean
          ad_days?: number | null
          date_key?: string
          production_days?: number | null
          project_id?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seasonal_date_overrides_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seasonal_date_overrides_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      seasonal_dates: {
        Row: {
          active: boolean
          ad_days: number | null
          category: string
          confirmed: boolean
          created_at: string
          created_by: string | null
          day: number
          health: boolean
          id: string
          month: number
          name: string
          origin: string
          production_days: number | null
          project_id: string
          strength: string
          workspace_id: string
          year: number | null
        }
        Insert: {
          active?: boolean
          ad_days?: number | null
          category?: string
          confirmed?: boolean
          created_at?: string
          created_by?: string | null
          day: number
          health?: boolean
          id?: string
          month: number
          name: string
          origin?: string
          production_days?: number | null
          project_id: string
          strength: string
          workspace_id: string
          year?: number | null
        }
        Update: {
          active?: boolean
          ad_days?: number | null
          category?: string
          confirmed?: boolean
          created_at?: string
          created_by?: string | null
          day?: number
          health?: boolean
          id?: string
          month?: number
          name?: string
          origin?: string
          production_days?: number | null
          project_id?: string
          strength?: string
          workspace_id?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "seasonal_dates_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seasonal_dates_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      seo_pages: {
        Row: {
          created_at: string
          created_by: string | null
          currency: string | null
          description: string
          id: string
          image_url: string | null
          locale: string
          meta_description: string | null
          price_cents: number | null
          product_id: string | null
          product_name: string
          project_id: string
          public_slug: string | null
          publication_status: string
          sales_document: Json | null
          sales_version: number
          site_url: string
          slug: string
          title: string | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          currency?: string | null
          description: string
          id?: string
          image_url?: string | null
          locale?: string
          meta_description?: string | null
          price_cents?: number | null
          product_id?: string | null
          product_name: string
          project_id: string
          public_slug?: string | null
          publication_status?: string
          sales_document?: Json | null
          sales_version?: number
          site_url: string
          slug: string
          title?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          currency?: string | null
          description?: string
          id?: string
          image_url?: string | null
          locale?: string
          meta_description?: string | null
          price_cents?: number | null
          product_id?: string | null
          product_name?: string
          project_id?: string
          public_slug?: string | null
          publication_status?: string
          sales_document?: Json | null
          sales_version?: number
          site_url?: string
          slug?: string
          title?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seo_pages_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seo_pages_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seo_pages_workspace_id_fkey"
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
      site_search_snapshots: {
        Row: {
          candidates: string[]
          data: Json | null
          id: string
          message: string | null
          period_end: string | null
          period_start: string | null
          project_id: string
          property: string | null
          refreshed_at: string
          site_id: string
          status: string
        }
        Insert: {
          candidates?: string[]
          data?: Json | null
          id?: string
          message?: string | null
          period_end?: string | null
          period_start?: string | null
          project_id: string
          property?: string | null
          refreshed_at?: string
          site_id: string
          status: string
        }
        Update: {
          candidates?: string[]
          data?: Json | null
          id?: string
          message?: string | null
          period_end?: string | null
          period_start?: string | null
          project_id?: string
          property?: string | null
          refreshed_at?: string
          site_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "site_search_snapshots_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "site_search_snapshots_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: true
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      sites: {
        Row: {
          base_url: string
          created_at: string
          created_by: string | null
          id: string
          last_check: Json | null
          last_check_at: string | null
          name: string
          project_id: string
          updated_at: string
        }
        Insert: {
          base_url: string
          created_at?: string
          created_by?: string | null
          id?: string
          last_check?: Json | null
          last_check_at?: string | null
          name: string
          project_id: string
          updated_at?: string
        }
        Update: {
          base_url?: string
          created_at?: string
          created_by?: string | null
          id?: string
          last_check?: Json | null
          last_check_at?: string | null
          name?: string
          project_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sites_project_id_fkey"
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
      taste_settings: {
        Row: {
          forgotten: string[]
          paused: boolean
          project_id: string
          reset_at: string | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          forgotten?: string[]
          paused?: boolean
          project_id: string
          reset_at?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          forgotten?: string[]
          paused?: boolean
          project_id?: string
          reset_at?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "taste_settings_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "taste_settings_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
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
          created_at: string
          data_kind: Database["public"]["Enums"]["data_kind"]
          event_id: string | null
          event_name: string
          id: string
          project_id: string
          properties: Json
          session_id: string | null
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
          created_at?: string
          data_kind?: Database["public"]["Enums"]["data_kind"]
          event_id?: string | null
          event_name: string
          id?: string
          project_id: string
          properties?: Json
          session_id?: string | null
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
          created_at?: string
          data_kind?: Database["public"]["Enums"]["data_kind"]
          event_id?: string | null
          event_name?: string
          id?: string
          project_id?: string
          properties?: Json
          session_id?: string | null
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
      vigia_trava: {
        Row: {
          expira_em: string
          id: string
        }
        Insert: {
          expira_em: string
          id: string
        }
        Update: {
          expira_em?: string
          id?: string
        }
        Relationships: []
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
      radar_globe_points: {
        Row: {
          cadence_minutes: number | null
          iso2: string | null
          last_collected_at: string | null
          lat: number | null
          layer: string | null
          lng: number | null
          name_pt: string | null
          next_date: string | null
          signals: number | null
          sources: string[] | null
          trend_down: number | null
          trend_stable: number | null
          trend_up: number | null
          value_num: number | null
          value_window: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      accept_organization_invitation: {
        Args: { _token: string }
        Returns: string
      }
      automation_execute_action: {
        Args: {
          _action: string
          _customer: string
          _project: string
          _rule: string
          _run: string
          _value: string
        }
        Returns: string
      }
      automation_fire: {
        Args: {
          _customer: string
          _dedupe: string
          _order: string
          _project: string
          _stage: string
          _trigger: string
        }
        Returns: undefined
      }
      can_access_project: { Args: { _project: string }; Returns: boolean }
      can_write_project: { Args: { _project: string }; Returns: boolean }
      cerebro_buscar: {
        Args: { _limit?: number; _project: string; _q: string }
        Returns: {
          content: string
          line_end: number
          line_start: number
          path: string
          rank: number
        }[]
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
      creator_media_project: { Args: { _name: string }; Returns: string }
      decide_automation_run: {
        Args: { _approve: boolean; _run_id: string }
        Returns: string
      }
      has_org_role: {
        Args: {
          _org: string
          _roles: Database["public"]["Enums"]["app_role"][]
        }
        Returns: boolean
      }
      infra_auditar_banco_catalogo: { Args: never; Returns: Json }
      is_org_member: { Args: { _org: string }; Returns: boolean }
      ninja_claim_integration_refresh: {
        Args: {
          p_connection_id: string
          p_lease_seconds?: number
          p_owner: string
        }
        Returns: {
          created_by: string
          id: string
          organization_id: string
          project_id: string
          provider_id: string
          refresh_attempts: number
          refresh_lock_expires_at: string
          status: string
        }[]
      }
      ninja_list_user_sessions: {
        Args: { p_user_id: string }
        Returns: {
          created_at: string
          id: string
          ip: unknown
          not_after: string
          tag: string
          updated_at: string
          user_agent: string
        }[]
      }
      ninja_release_integration_refresh: {
        Args: { p_connection_id: string; p_owner: string }
        Returns: boolean
      }
      ninja_revoke_user_session: {
        Args: { p_session_id: string; p_user_id: string }
        Returns: boolean
      }
      organization_member_directory: {
        Args: { _org: string }
        Returns: {
          email: string
          full_name: string
          is_me: boolean
          joined_at: string
          member_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }[]
      }
      product_dedupe_key: {
        Args: { _title: string; _url: string }
        Returns: string
      }
      sales_page_claim: {
        Args: {
          _intent: string
          _message: string
          _project: string
          _user: string
        }
        Returns: Json
      }
      sales_page_release: {
        Args: {
          _explicit: boolean
          _operation: string
          _page: string
          _version: number
        }
        Returns: string
      }
      sales_page_save: {
        Args: {
          _document: Json
          _expected: number
          _operation: string
          _origin: string
          _page: string
          _product: string
          _provider: string
        }
        Returns: string
      }
      sales_page_track: {
        Args: { _kind: string; _slug: string }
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
