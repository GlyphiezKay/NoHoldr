import { PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import { canvasBytes } from "./pdf-render";

// Only replace ordinary RGB photographs. Leave masks, color-managed images,
// custom decoding and every page's text, forms and links to the PDF engine.
export async function compressPdfPhotos(doc: PDFDocument) {
  let changed = false;
  for (const [ref, object] of doc.context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFRawStream)) continue;
    const dict = object.dict;
    const field = (key: string) => dict.lookup(PDFName.of(key))?.toString();
    if (field("Subtype") !== "/Image" || field("ColorSpace") !== "/DeviceRGB" ||
        field("Filter") !== "/DCTDecode" || field("BitsPerComponent") !== "8" ||
        ["Mask", "SMask", "Decode", "DecodeParms", "Alternates", "SMaskInData"].some(key => dict.has(PDFName.of(key)))) continue;
    const width = Number(field("Width")), height = Number(field("Height"));
    if (object.contents.length < 16384 || width * height > 32_000_000 || width < 1 || height < 1) continue;
    const source = new Blob([Uint8Array.from(object.contents)], { type: "image/jpeg" });
    let image: ImageBitmap;
    try {
      image = await createImageBitmap(source, { imageOrientation: "none" });
    } catch { continue; }
    const canvas = document.createElement("canvas");
    try {
      if (image.width !== width || image.height !== height) continue;
      const scale = Math.min(1, 2400 / Math.max(width, height));
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const context = canvas.getContext("2d");
      if (!context) continue;
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const jpeg = await canvasBytes(canvas, "image/jpeg", 0.72);
      if (jpeg.size >= source.size) continue;
      const next = dict.clone();
      next.set(PDFName.of("Width"), doc.context.obj(canvas.width));
      next.set(PDFName.of("Height"), doc.context.obj(canvas.height));
      doc.context.assign(ref, PDFRawStream.of(next, new Uint8Array(await jpeg.arrayBuffer())));
      changed = true;
    } finally {
      image.close();
      canvas.width = canvas.height = 0;
    }
  }
  return changed;
}
