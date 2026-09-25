import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listProducts from "./tools/list-products";
import listOrders from "./tools/list-orders";
import listCampaigns from "./tools/list-campaigns";

const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "ninja-pro-max",
  title: "Ninja Pro max",
  version: "0.1.0",
  instructions:
    "Ferramentas do NINJA PROMAX. Retornam somente dados reais da conta do usuário conectado (produtos, pedidos, campanhas). Nunca invente números.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [listProducts, listOrders, listCampaigns],
});
