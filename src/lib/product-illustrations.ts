/** Browser helpers for Product Factory chapter illustrations (private creator-media, free Cloudflare image). */
import { supabase } from "@/integrations/supabase/client";
import { dataUrlToBlob, generateImage, saveImageAsset } from "@/lib/creator-ai-client";
import { imageKind } from "@/lib/product-pdf";
import type { DocIllustration, ProductDoc } from "@/services/product-doc";

const BUCKET = "creator-media";
const MAX_UPLOAD = 5 * 1024 * 1024;

export async function illustrationUrl(path: string): Promise<string | null> {
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}

/** One free generation per click; the result is saved in the media vault and returned as the chapter illustration. */
export async function generateIllustration(projectId: string, prompt: string, alt: string, onFrame: (url: string) => void): Promise<DocIllustration> {
  const url = await generateImage({ projectId, prompt, aspect: "16:9" }, (u) => onFrame(u));
  const asset = await saveImageAsset(projectId, await dataUrlToBlob(url), `Ilustração — ${alt.slice(0, 60)}`, "ai_image");
  return { path: asset.path, alt, source: "ia" };
}

export async function uploadIllustration(projectId: string, file: File, alt: string): Promise<DocIllustration> {
  if (file.size > MAX_UPLOAD) throw new Error("Imagem acima de 5 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = imageKind(bytes);
  if (!kind) throw new Error("Use uma imagem PNG ou JPG.");
  const asset = await saveImageAsset(projectId, new Blob([bytes as BlobPart], { type: kind === "png" ? "image/png" : "image/jpeg" }), file.name, "upload");
  return { path: asset.path, alt, source: "upload" };
}

/** Downloads every chapter illustration once; failures are skipped (the PDF counts them as missing). */
export async function loadIllustrations(doc: ProductDoc): Promise<{ bytes: Record<string, Uint8Array>; dataUrls: Record<string, string> }> {
  const bytes: Record<string, Uint8Array> = {};
  const dataUrls: Record<string, string> = {};
  await Promise.all(doc.chapters.map(async (c) => {
    if (!c.illustration) return;
    const { data } = await supabase.storage.from(BUCKET).download(c.illustration.path);
    if (!data) return;
    const b = new Uint8Array(await data.arrayBuffer());
    const kind = imageKind(b);
    if (!kind) return;
    bytes[c.id] = b;
    let bin = "";
    for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000));
    dataUrls[c.id] = `data:image/${kind === "png" ? "png" : "jpeg"};base64,${btoa(bin)}`;
  }));
  return { bytes, dataUrls };
}
