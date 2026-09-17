import { describe, expect, it } from "vitest";
import {
  createCreatorDraftJob,
  markCreatorJobQueued,
  summarizeCreatorJob,
  validateCreatorDraft,
  validateCreatorMedia,
} from "./ninja-creator-engine";

const draft = {
  format: "9:16 Reels",
  preset: "Cinematográfico",
  hook: "Hook real do criativo",
  caption: "Legenda real",
  clips: [{ mediaId: "media-1", startSeconds: 0, endSeconds: 15 }],
};

describe("Stage 9 Creator Studio integrity", () => {
  it("validates media and rejects malformed files", () => {
    expect(validateCreatorMedia({ id: "m1", name: "video.mp4", kind: "video", mimeType: "video/mp4", sizeBytes: 100 })).toBe(true);
    expect(validateCreatorMedia({ id: "", name: "video.mp4", kind: "video", mimeType: "video/mp4", sizeBytes: 100 })).toBe(false);
  });

  it("validates a draft without inventing a render", () => {
    expect(validateCreatorDraft(draft)).toBe(true);
    const job = createCreatorDraftJob({ id: "job-1", draft, now: "2026-09-17T10:00:00Z" });
    expect(job.status).toBe("draft");
    expect(summarizeCreatorJob(job)).toContain("nenhum render");
  });

  it("keeps unconnected rendering explicitly unconfirmed", () => {
    const job = createCreatorDraftJob({ id: "job-2", draft, now: "2026-09-17T10:00:00Z" });
    const queued = markCreatorJobQueued(job);
    expect(queued.status).toBe("not_connected");
    expect(summarizeCreatorJob(queued)).toContain("não conectado");
  });

  it("queues only through an explicitly supplied provider", () => {
    const job = createCreatorDraftJob({ id: "job-3", draft, now: "2026-09-17T10:00:00Z" });
    const queued = markCreatorJobQueued(job, "authorized-provider");
    expect(queued.status).toBe("queued");
    expect(queued.provider).toBe("authorized-provider");
  });
});
