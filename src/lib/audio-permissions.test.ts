import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { audioFilename, closeMicrophone, permissionState, requestMicrophone, retainMicrophone } from "./audio-permissions";

describe("shared microphone ownership", () => {
  const stop = vi.fn();
  const track = { readyState: "live", stop };
  const stream = { getAudioTracks: () => [track], getTracks: () => [track] };
  const getUserMedia = vi.fn(async () => stream);
  beforeEach(() => {
    vi.useFakeTimers(); stop.mockClear(); getUserMedia.mockClear();
    const w = { isSecureContext: true, self: null, top: null };
    vi.stubGlobal("window", w); vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.stubGlobal("MediaRecorder", {});
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia }, onLine: true, permissions: { query: vi.fn(async () => ({ state: "prompt" })) } });
  });
  afterEach(() => { closeMicrophone(); vi.useRealTimers(); vi.unstubAllGlobals(); });
  it("deduplicates requests and never requests camera", async () => {
    await Promise.all([requestMicrophone(), requestMicrophone()]);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(getUserMedia).toHaveBeenCalledWith({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
    await requestMicrophone(); expect(getUserMedia).toHaveBeenCalledTimes(1);
  });
  it("keeps active conversation past 3 minutes and releases tracks on explicit end", async () => {
    await requestMicrophone(); const release = retainMicrophone();
    vi.advanceTimersByTime(300_001); expect(stop).not.toHaveBeenCalled();
    release(true); expect(stop).toHaveBeenCalledTimes(1);
    release(true); expect(stop).toHaveBeenCalledTimes(1);
  });
  it("releases idle capture after exactly 3 minutes", async () => {
    await requestMicrophone(); vi.advanceTimersByTime(179_999); expect(stop).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1); expect(stop).toHaveBeenCalledTimes(1);
  });
  it("permission read does not request capture", async () => {
    expect(await permissionState("camera")).toBe("prompt"); expect(getUserMedia).not.toHaveBeenCalled();
  });
  it("rejects a second capture owner so one chat cannot mute the other", async () => {
    await requestMicrophone(); const release = retainMicrophone();
    expect(() => retainMicrophone()).toThrow("já está em uso");
    release(true); const second = retainMicrophone(); second(true);
  });
  it("preserves actual Android recorder extension", () => {
    expect(audioFilename("audio/mp4")).toBe("voz.mp4"); expect(audioFilename("audio/webm;codecs=opus")).toBe("voz.webm"); expect(audioFilename("audio/ogg")).toBe("voz.ogg");
  });
});