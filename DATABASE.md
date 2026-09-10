# Database

Planned tenancy hierarchy: users → organizations → workspaces → projects.

Critical indexes should cover organization_id, workspace_id, project_id, created_at, event_id, visitor_id, session_id, campaign_id, customer_id and order_id when those tables are implemented.

No production schema is claimed by this document; migrations must define the actual schema safely.
