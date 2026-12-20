<h1 align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="NoHoldr — Your files. Your browser." />
</h1>

<p align="center">
  <strong>200 browser tools for documents, images, media, data, and AI.</strong>
  <br />
  Process files on your device, with Google Gemini available as an opt-in tool.
</p>

<p align="center">
  <a href="https://noholdr.vercel.app/"><strong>Open NoHoldr</strong></a>
  &nbsp;·&nbsp;
  <a href="#toolbox">Toolbox</a>
  &nbsp;·&nbsp;
  <a href="#run-locally">Run locally</a>
  &nbsp;·&nbsp;
  <a href="#privacy">Privacy</a>
</p>

<p align="center">
  <a href="https://github.com/GlyphiezKay/NoHoldr/actions/workflows/ci.yml">
    <img src="https://github.com/GlyphiezKay/NoHoldr/actions/workflows/ci.yml/badge.svg?branch=main" alt="GitHub Actions CI status" />
  </a>
</p>

## From source file to result

<img src="./assets/readme/pdf-extract.webp" width="100%" alt="NoHoldr’s Extract PDF Pages workspace. The four-page source PDF is on the left, pages 4 and 2 are selected in that order on the right, and the two-page output is ready to download below." />

The example uses a four-page sample PDF. Pick **4** and then **2**, or type `4, 2`, and the new PDF follows that order. Clickable page tiles follow your **Thumbnails** preference and stay usable as numbered buttons when previews are off. [Try Extract PDF](https://noholdr.vercel.app/pdf/extract)

## Toolbox

| Workspace | What you can do |
| --- | --- |
| **[PDF](https://noholdr.vercel.app/pdf)** · 37 tools | Interleave front and back scans, organize pages, compress automatically or to a target size, repair PDFs, run English or Indonesian OCR, fill forms, sign, redact, compare pages, and convert documents. |
| **[Image](https://noholdr.vercel.app/image)** · 18 tools | Batch compress, resize, crop, and convert images. Edit photos, remove a chosen background color, manage metadata, build a contact sheet, or export an animated GIF. |
| **[Media](https://noholdr.vercel.app/media)** · 8 tools | Trim or convert audio and video, compress video, extract an audio track, save a frame, or convert SRT and WebVTT captions. |
| **[Convert](https://noholdr.vercel.app/convert)** | Start with Smart Convert’s file detection or open a dedicated image, audio, video, or document converter. |
| **[Files](https://noholdr.vercel.app/files)** · 6 tools | Split and rejoin binary files, create and extract ZIPs, preview batch renames, compare files for duplicates, and calculate SHA-256 checksums. |
| **[Data](https://noholdr.vercel.app/data)** · 69 tools | Format JSON, inspect CSV, preview Markdown, test regex, generate QR codes, convert timestamps or units, clean text, transpose and filter tables, compare nested JSON, and calculate descriptive statistics. |
| **[AI](https://noholdr.vercel.app/ai)** · 59 tools | Turn notes into action trackers, build flashcards and quizzes, review translations, and read charts or receipts. Edit generated tables and download CSV or JSON. |

<details>
<summary><strong>Conversion formats</strong></summary>

| Tool | Output |
| --- | --- |
| **Smart Convert** | Image to JPEG, PNG, WebP, or PDF. PDF to JPEG, PNG, or WebP. DOCX to PDF. Audio to WAV. Video to WebM or a JPEG/PNG frame. CSV ↔ JSON. |
| **Image Converter** | JPEG, PNG, WebP, BMP, AVIF, ICO, single-frame GIF, or raster-backed SVG. |
| **Audio Converter** | WAV and, where the browser supports encoding, Ogg or WebM with Opus. |
| **Video Converter** | VP8 or VP9 WebM, JPEG, or PNG. Video controls include bitrate, resolution, and frame rate. |
| **Document Converter** | Plain text, HTML, Markdown, CSV ↔ JSON, and JSON → XML. |

</details>

## Run locally

Install **Node.js 24 or later** and [pnpm 12.23.0](https://pnpm.io/installation), the version pinned in [package.json](package.json).

```bash
git clone https://github.com/GlyphiezKay/NoHoldr.git
cd NoHoldr
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). The first run prepares the browser engines, including the pinned LibreOffice WASM assets. For a local production build, run `pnpm build` and then `pnpm start`.

## Browser and format notes

- **Office import.** Word, Excel, PowerPoint, and local HTML to PDF use LibreOffice WASM and require desktop Chromium with WebAssembly JSPI support.
- **Office export.** PDF to Word exports selectable text. Excel infers columns from text positions. PowerPoint uses one page image per slide.
- **PDF compression.** The target-size mode looks for the closest result it can find under the cap. Raster compression turns pages into images, which removes selectable text and interactive elements.
- **OCR and archives.** OCR supports English and Indonesian. PDF translation depends on the browser’s on-device Translator API. PDF/A-2b export flattens pages. Validate archival copies against your requirements.

## Privacy

The file tools process inputs in your browser. Local storage holds preferences such as **Thumbnails**, which you can switch off from supported workspaces. AI requests send the text or images you submit directly to Google Gemini using a key stored in your browser. [Privacy model](PRIVACY.md)

## Development

NoHoldr uses Next.js, TypeScript, and Tailwind CSS. The main processing engines are PDF.js, pdf-lib, qpdf WASM, Tesseract.js, LibreOffice WASM, Canvas, Web Audio, and MediaRecorder.

`pnpm check` runs the same tests, lint, type checks, and production build as [GitHub Actions](https://github.com/GlyphiezKay/NoHoldr/actions/workflows/ci.yml). With NoHoldr running locally and Google Chrome installed, run `pnpm test:browser` to verify PDF and image downloads, PDF text and form preservation, thumbnail privacy, the 44 additional local transforms, and the 55 new AI table workflows. The browser suite uses simulated Gemini responses and runs without an API key. Set `NOHOLDR_TEST_URL` to test a different local port. Tool routes live in [src/app](src/app), shared components in [src/components](src/components), and processing code in [src/lib](src/lib).

## License

[MIT](LICENSE) · [Third-party notices](NOTICE) · [GlyphiezKay](https://github.com/GlyphiezKay)

NoHoldr adopted the MIT License on November 25, 2026, replacing the former NoHoldr Attribution License.
