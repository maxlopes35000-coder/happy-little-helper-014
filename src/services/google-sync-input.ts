import { z } from "zod";

const common = { connectionId: z.string().uuid(), projectId: z.string().uuid(), days: z.number().int().min(1).max(90).optional(), discover: z.boolean().optional() };
const numericId = z.string().regex(/^\d{1,30}$/);
const customerId = z.string().regex(/^\d{3}-?\d{3}-?\d{4}$/);
export const googleSyncInput = z.discriminatedUnion("provider", [
  z.object({ ...common, provider: z.literal("google-ads"), customerId: customerId.optional(), loginCustomerId: customerId.optional(), pageToken: z.string().min(1).max(4096).optional() }).strict(),
  z.object({ ...common, provider: z.literal("google-analytics"), propertyId: numericId.optional() }).strict(),
  z.object({ ...common, provider: z.literal("search-console"), siteUrl: z.string().min(1).max(2048).optional(), targetUrl: z.string().url().max(2048).optional(), startRow: z.number().int().min(0).max(50_000).optional() }).strict(),
  z.object({ ...common, provider: z.literal("meta-ads"), adAccountId: z.string().regex(/^(act_)?\d+$/).max(50).optional() }).strict(),
  z.object({ ...common, provider: z.literal("tiktok-ads"), advertiserId: numericId.optional() }).strict(),
]);