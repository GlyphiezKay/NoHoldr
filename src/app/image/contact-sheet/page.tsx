"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FilePicker } from "@/components/ui/file-picker";
import { ToolFile } from "@/components/layout/tool-file";
import { ToolPanel, ToolWorkspace } from "@/components/layout/tool-workspace";
import { ToolOutput, useToolExport } from "@/components/layout/tool-output";
import { encodeCanvas, makeImageCanvas, openLocalImage } from "@/lib/image-processing";

export default function Page() {
  const [files, setFiles] = useState<File[]>([]);
  const [columns, setColumns] = useState(3);
  const [labels, setLabels] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const output = useToolExport(files);

  async function create() {
    setBusy(true);
    setError("");
    try {
      const across = Math.min(files.length, columns);
      const cellHeight = labels ? 232 : 200;
      const { canvas, context } = makeImageCanvas(across * 280, Math.ceil(files.length / across) * cellHeight);
      try {
        context.fillStyle = "white";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.font = "16px sans-serif";
        context.fillStyle = "#202520";
        for (const [i, file] of files.entries()) {
          const image = await openLocalImage(file).catch(() => { throw new Error("Could not read " + file.name); });
          const x = i % across * 280, y = Math.floor(i / across) * cellHeight;
          const fit = Math.min(264 / image.naturalWidth, 184 / image.naturalHeight);
          const w = image.naturalWidth * fit, h = image.naturalHeight * fit;
          context.drawImage(image, x + (280 - w) / 2, y + (200 - h) / 2, w, h);
          if (labels) context.fillText(file.name, x + 8, y + 216, 264);
        }
        output.save(await encodeCanvas(canvas, "image/png"), "contact-sheet.png");
      } finally { canvas.width = canvas.height = 0; }
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not make the sheet."); }
    finally { setBusy(false); }
  }

  return <ToolWorkspace category="Image tools" backHref="/image" title="Photo Contact Sheet" description="Arrange photos on one PNG sheet with optional filenames. Images keep their aspect ratio.">
    <div className="studio-flow">
      <ToolPanel stage="input" title="Photos in sheet order">
        <FilePicker multiple disabled={busy} accept="image/*" action="Choose photos" hint="Drop photos in the order you want them displayed." onFiles={selected => { setFiles(selected); setError(""); }} />
        <ol className="mt-3 max-h-72 space-y-2 overflow-auto">{files.map((file, i) => <li key={i}><ToolFile blob={file} name={file.name} detail={"Position " + (i + 1)} /></li>)}</ol>
      </ToolPanel>
      <ToolPanel stage="settings" title="Sheet layout">
        <label className="block">Columns<select className="ml-2 rounded-lg border p-2" value={columns} disabled={busy} onChange={e => setColumns(Number(e.target.value))}>{[1,2,3,4,5,6].map(n => <option key={n}>{n}</option>)}</select></label>
        <label className="my-4 block"><input type="checkbox" disabled={busy} checked={labels} onChange={e => setLabels(e.target.checked)} /> Include filenames</label>
        <Button disabled={busy || !files.length} onClick={create}>{busy ? "Building sheet…" : "Create and download PNG"}</Button>
        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      </ToolPanel>
      <ToolOutput file={output.file} />
    </div>
  </ToolWorkspace>;
}
