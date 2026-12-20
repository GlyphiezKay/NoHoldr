import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import { PDFDocument } from "pdf-lib";

const base = process.env.NOHOLDR_TEST_URL ?? "http://localhost:3000";
let browser, jpeg, pdf;

before(async () => {
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage();
  try {
    const image = await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = 420;
      const ctx = canvas.getContext("2d");
      const data = ctx.createImageData(canvas.width, canvas.height);
      let seed = 42;
      for (let i = 0; i < data.data.length; i += 4) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        data.data.set([seed & 255, (seed >>> 8) & 255, (seed >>> 16) & 255, 255], i);
      }
      ctx.putImageData(data, 0, 0);
      return canvas.toDataURL("image/jpeg", 0.99).split(",")[1];
    });
    jpeg = Buffer.from(image, "base64");
    const document = await PDFDocument.create();
    const sheet = document.addPage();
    sheet.drawImage(await document.embedJpg(jpeg), { x: 20, y: 20, width: 450, height: 300 });
    sheet.drawText("Selectable text");
    const field = document.getForm().createTextField("Title");
    field.setText("NoHoldr");
    field.addToPage(sheet, { x: 20, y: 450, width: 200, height: 20 });
    pdf = Buffer.from(await document.save());
  } finally { await page.close(); }
});

after(async () => { await browser?.close(); });

async function readDownload(page, button) {
  const [download] = await Promise.all([page.waitForEvent("download"), button.click()]);
  return readFile(await download.path());
}

test("automatic PDF compression keeps text and forms, with private and enlarged previews", async () => {
  const page = await browser.newPage();
  try {
    await page.goto(base + "/pdf/compress");
    await page.locator("input[type=file]").setInputFiles({ name: "scan.pdf", mimeType: "application/pdf", buffer: pdf });
    const preview = page.getByRole("button", { name: "Preview scan.pdf", exact: true });
    await preview.click();
    await page.waitForFunction(() => document.querySelector('[role="dialog"] img')?.naturalWidth > 0);
    await page.keyboard.press("Escape");
    await page.getByRole("switch", { name: "File thumbnails" }).click();
    assert.equal(await preview.count(), 0);
    await page.getByRole("button", { name: "Compress PDF", exact: true }).click();
    const bytes = await readDownload(page, page.getByRole("button", { name: "Download compressed PDF" }));
    assert.ok(bytes.length < pdf.length);
    const result = await PDFDocument.load(bytes);
    assert.equal(result.getForm().getTextField("Title").getText(), "NoHoldr");
    const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const task = getDocument({ data: Uint8Array.from(bytes), useSystemFonts: true });
    try {
      const first = await (await task.promise).getPage(1);
      assert.ok((await first.getTextContent()).items.some(item => item.str === "Selectable text"));
    } finally { await task.destroy(); }
    await page.getByRole("radio", { name: /Shrink scanned pages/ }).check();
    await page.getByPlaceholder("e.g. 500").fill("75");
    await page.getByRole("button", { name: "Compress PDF", exact: true }).click();
    const capped = await readDownload(page, page.getByRole("button", { name: "Download compressed PDF" }));
    assert.ok(capped.length <= 75 * 1024);
  } finally { await page.close(); }
});

test("automatic image compression produces a smaller, decodable image with original dimensions", async () => {
  const page = await browser.newPage();
  try {
    await page.goto(base + "/image/compress");
    await page.locator("input[type=file]").setInputFiles({ name: "photo.jpg", mimeType: "image/jpeg", buffer: jpeg });
    await page.getByRole("button", { name: "Compress images", exact: true }).click();
    const bytes = await readDownload(page, page.getByRole("button", { name: /^Download photo/ }));
    assert.ok(bytes.length < jpeg.length);
    const dimensions = await page.evaluate(async bytes => {
      const img = await createImageBitmap(new Blob([Uint8Array.from(bytes)]));
      const size = [img.width, img.height];
      img.close();
      return size;
    }, [...bytes]);
    assert.deepEqual(dimensions, [640, 420]);
  } finally { await page.close(); }
});
