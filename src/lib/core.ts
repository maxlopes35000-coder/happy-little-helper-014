export type Role="Owner"|"Admin"|"Manager"|"Analyst"|"Operator"|"Viewer";
export type DataKind="OBSERVED DATA"|"NINJA ESTIMATE"|"DEMO DATA";
export type WorkspaceContext={organizationId:string;workspaceId:string;projectId:string};
export const permissions={view_dashboard:["Owner","Admin","Manager","Analyst","Operator","Viewer"],manage_campaigns:["Owner","Admin","Manager","Operator"],manage_integrations:["Owner","Admin"],manage_users:["Owner","Admin"],view_finance:["Owner","Admin","Manager","Analyst"]} as const;