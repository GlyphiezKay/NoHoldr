"use client";

import { useState } from "react";
import { ToolPanel, ToolWorkspace } from "@/components/layout/tool-workspace";
import { EmptyOutput } from "@/components/layout/tool-output";
import { ToolFile } from "@/components/layout/tool-file";
import { FilePicker } from "@/components/ui/file-picker";
import { Button } from "@/components/ui/button";
import { downloadFile } from "@/lib/download-manager";
import { joinParts, splitFile } from "@/lib/file-parts";

export default function Page() {
  const [join, setJoin] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [size, setSize] = useState("10");
  const [result, setResult] = useState<{ name: string; blob: Blob }[]>([]);
  const [error, setError] = useState("");
  function clear() { setResult([]); setError(""); }

  return <ToolWorkspace category="File tools" backHref="/files" title="Split and Join Files" description="Break a file into numbered parts for transfer. Select all parts to restore the original file in order.">
    <div className="studio-flow">
      <ToolPanel stage="input" title="Source files">
        <label className="mb-3 block">Operation<select className="ml-2 rounded-lg border p-2" value={join ? "join" : "split"} onChange={e => { setJoin(e.target.value === "join"); setFiles([]); clear(); }}>
          <option value="split">Split a file</option><option value="join">Join numbered parts</option>
        </select></label>
        <FilePicker multiple={join} action={join ? "Choose all parts" : "Choose file"} hint={join ? "Drop the complete set in any order." : "Drop any non-empty file."} onFiles={selected => { setFiles(selected); clear(); }} />
        <ul className="mt-3 max-h-72 space-y-2 overflow-auto">{files.map((file, i) => <li key={i}><ToolFile name={file.name} blob={file} /></li>)}</ul>
      </ToolPanel>
      <ToolPanel stage="settings" title={join ? "Restore file" : "Part size"}>
        {!join && <label className="mb-3 block">MiB per part<input className="ml-2 w-24 rounded-lg border p-2" type="number" min="1" step="1" value={size} onChange={e => { setSize(e.target.value); clear(); }} /></label>}
        <Button disabled={!files.length} onClick={() => {
          try {
            if (!join && (!Number.isSafeInteger(Number(size)) || Number(size) < 1)) throw new Error("Enter a positive whole number of MiB.");
            setResult(join ? [joinParts(files)] : splitFile(files[0], Number(size) * 1024 * 1024)); setError("");
          } catch (reason) { setError(reason instanceof Error ? reason.message : "Check the files."); setResult([]); }
        }}>{join ? "Join files" : "Create parts"}</Button>
        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      </ToolPanel>
      <ToolPanel stage="result" title="Result">
        {result.length ? <ul className="max-h-96 space-y-2 overflow-auto">{result.map(item => <li key={item.name} className="flex items-center gap-2"><div className="min-w-0 flex-1"><ToolFile {...item} /></div><Button variant="outline" onClick={() => downloadFile(item.blob, item.name)}>Download</Button></li>)}</ul> : <EmptyOutput />}
      </ToolPanel>
    </div>
  </ToolWorkspace>;
}
