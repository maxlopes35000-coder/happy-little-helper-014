import { describe, expect, it } from "vitest";
import { buildMentorNotification, deliverMentorWebhook } from "./ninja-ai-mentor-notifications.server";

describe("NINJA AI proactive notifications", () => {
  it("does not create notifications from non-observed recommendations", () => {
    expect(buildMentorNotification("project-1", {
      headline: "x", recommendations: [{ priority: "high", title: "x", action: "x", reason: "x", evidence: "ESTIMATED" }],
      score: null, proactiveSignals: ["x"], sources: [], generatedAt: new Date().toISOString(),
    }, "request-1")).toBeNull();
  });

  it("requires an explicitly configured HTTPS webhook", async () => {
    const result = await deliverMentorWebhook(undefined, undefined, {
      event: "mentor.proactive_signal", requestId: "request-1", observedAt: new Date().toISOString(),
      projectId: "project-1", headline: "x", priority: "high", recommendation: "x", evidence: "OBSERVED",
    });
    expect(result.status).toBe("not_connected");
    expect(result.delivered).toBe(false);
  });
});
