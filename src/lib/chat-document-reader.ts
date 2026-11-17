import { documentFormat, limitDocumentText, MAX_DOCUMENT_BYTES, MAX_DOCUMENT_CHARS, MAX_DOCX_XML_BYTES, MAX_PDF_PAGES, type ReadDocument } from "@/services/chat-documents";

/** Called only from a browser file gesture. No upload, remote fetch or embedded content execution. */
export async function readChatDocument(file: File): Promise<ReadDocument> {
  if (file.size > MAX_DOCUMENT_BYTES) throw new Error("Arquivo acima de 2 MB.");
  const format = documentFormat(file.name, file.type);
  if (!format) throw new Error("Envie PDF, DOCX ou um arquivo de texto.");
  if (format === "text") return limitDocumentText(await file.text());
  const data = new Uint8Array(await file.arrayBuffer());
  if (format === "docx") {
    const { unzipSync, strFromU8 } = await import("fflate");
    const entries = unzipSync(data, { filter: entry => {
      if (entry.name !== "word/document.xml") return false;
      if (entry.originalSize > MAX_DOCX_XML_BYTES) throw new Error("DOCX expandido acima do limite seguro.");
      return true;
    } });
    const main = entries["word/document.xml"];
    if (!main || main.length > MAX_DOCX_XML_BYTES) throw new Error("DOCX inválido ou acima do limite seguro.");
    const xml = strFromU8(main);
    if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error("DOCX com estrutura XML não permitida.");
    const document = new DOMParser().parseFromString(xml, "application/xml");
    if (document.getElementsByTagName("parsererror").length) throw new Error("Não foi possível ler este DOCX.");
    const ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const paragraphs = Array.from(document.getElementsByTagNameNS(ns, "p"));
    const text = paragraphs.map(p => Array.from(p.getElementsByTagNameNS(ns, "t")).map(t => t.textContent || "").join("")).join("\n");
    return limitDocumentText(text, true, "DOCX: texto principal; imagens, notas, cabeçalhos e formatação não analisados.");
  }
  const pdfjs = await import("pdfjs-dist");
  const { default: workerUrl } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const loading = pdfjs.getDocument({ data, isEvalSupported: false, useSystemFonts: true, disableFontFace: true });
  try {
    const pdf = await loading.promise;
    const pages: string[] = [];
    let length = 0;
    let readPages = 0;
    for (let i = 1; i <= Math.min(pdf.numPages, MAX_PDF_PAGES); i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const text = content.items.map(item => "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "").join("");
      pages.push(`[Página ${i}]\n${text}`);
      length += text.length; readPages = i; page.cleanup();
      if (length >= MAX_DOCUMENT_CHARS) break;
    }
    if (!pages.some(text => text.replace(/\[Página \d+\]/g, "").trim())) return limitDocumentText("");
    return limitDocumentText(pages.join("\n\n"), true, `PDF: texto de ${readPages}/${pdf.numPages} páginas; imagens e layout não analisados.`);
  } catch (error) {
    if (error instanceof Error && error.name === "PasswordException") throw new Error("PDF protegido por senha. Envie uma cópia desbloqueada.");
    throw error;
  } finally { await loading.destroy(); }
}