import { beforeEach, describe, expect, it, vi } from "vitest";
const { auth, process } = vi.hoisted(() => ({ auth: vi.fn(), process: vi.fn() }));
vi.mock("@/lib/cron-auth.server", () => ({ authenticateAnyCronRequest: auth }));
vi.mock("@/services/organic-publication.server", () => ({ processOrganicPublicationQueue: process }));
vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => options }));
import { Route } from "./worker";
const handlers = (Route as unknown as { server: { handlers: Record<"GET" | "POST", (input: { request: Request }) => Promise<Response>> } }).server.handlers;
describe("organic scheduler HTTP contract", () => {
  beforeEach(() => { vi.clearAllMocks(); auth.mockResolvedValue(null); process.mockResolvedValue({ processed: 0 }); });
  it.each(["GET", "POST"] as const)("accepts authenticated %s and limits work to two items", async (method) => {
    const result = await handlers[method]({ request: new Request("https://app.example/api/organic-publication/worker", { method }) });
    expect(result.status).toBe(200); expect(process).toHaveBeenCalledWith({ maxItems: 2 }); expect(result.headers.get("Cache-Control")).toBe("no-store");
  });
  it("never processes unauthenticated requests", async () => {
    auth.mockResolvedValue(new Response("Unauthorized", { status: 401 }));
    expect((await handlers.GET({ request: new Request("https://app.example/api/organic-publication/worker") })).status).toBe(401);
    expect(process).not.toHaveBeenCalled();
  });
});