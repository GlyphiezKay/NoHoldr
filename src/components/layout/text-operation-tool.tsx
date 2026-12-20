"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FilePicker } from "@/components/ui/file-picker";
import { ToolPanel, ToolWorkspace } from "./tool-workspace";
import { EmptyOutput } from "./tool-output";
import { workshops } from "@/lib/data-workshops";
import { textOperations } from "@/lib/text-operations";
import { subtitleOperation } from "@/lib/subtitle-operation";
import { downloadFile } from "@/lib/download-manager";

export function TextOperationTool({ slug }: { slug: string }) {
  const tool = slug === "subtitles" ? subtitleOperation : [...textOperations, ...workshops].find(item => item.slug === slug)!;
  const [parameter, setParameter] = useState(tool.parameter?.initial ?? "");
  const media = slug === "subtitles";
  const [source, setSource] = useState("");
  const [mode, setMode] = useState(0);
  const [result, setResult] = useState<string>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function update(text: string) {
    setSource(text);
    setResult(undefined);
    setError("");
  }

  async function open(file: File) {
    setLoading(true);
    try {
      if (file.size > 1024 * 1024) throw new Error("Choose a text file up to 1 MiB.");
      update(new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer()));
      if (media) setMode(file.name.toLowerCase().endsWith(".vtt") ? 1 : 0);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not open the file.");
    } finally { setLoading(false); }
  }

  return <ToolWorkspace category={media ? "Media tools" : "Data tools"} backHref={media ? "/media" : "/data"} title={tool.name} description={tool.description} thumbnails={false}>
    <div className="studio-flow">
      <ToolPanel stage="input" title="Source text" action={<Button variant="ghost" disabled={loading} onClick={() => { update(tool.sample); setMode(0); setParameter(tool.parameter?.initial ?? ""); }}>Use example</Button>}>
        <textarea aria-label="Source text" className="mb-3 min-h-36 w-full rounded-lg border bg-background p-3 font-mono text-sm" value={source} disabled={loading} onChange={e => update(e.target.value)} />
        <FilePicker action="Open text file" hint="Drop a UTF-8 file up to 1 MiB." disabled={loading} onFiles={files => void open(files[0])} />
      </ToolPanel>
      <ToolPanel stage="settings" title="Operation">
        {tool.modes.length > 1 && <label className="mb-4 block text-sm">Mode<select value={mode} disabled={loading} className="mt-1 block w-full rounded-lg border bg-background p-2"
          onChange={e => { setMode(Number(e.target.value)); setResult(undefined); setError(""); }}>
          {tool.modes.map((label, index) => <option key={label} value={index}>{label}</option>)}
        </select></label>}
        {tool.parameter && <label className="mb-4 block text-sm">{tool.parameter.label}<input className="mt-1 block w-full rounded-lg border bg-background p-2" value={parameter} onChange={e => { setParameter(e.target.value); setError(""); setResult(undefined); }} /></label>}
        <Button disabled={!source || loading} onClick={() => {
          try {
            if (new Blob([source]).size > 1024 * 1024) throw new Error("Use up to 1 MiB of text at once.");
            setResult(tool.run(source, mode, parameter)); setError("");
          } catch (reason) { setResult(undefined); setError(reason instanceof Error ? reason.message : "Check the source text."); }
        }}>Run tool</Button>
        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      </ToolPanel>
      <ToolPanel stage="result" title="Result" action={result !== undefined && <Button variant="outline" onClick={() => downloadFile(new Blob([result], { type: "text/plain;charset=utf-8" }), tool.slug + "." + tool.extensions[mode])}>Download result</Button>}>
        {result === undefined ? <EmptyOutput /> : <textarea aria-label="Result text" readOnly value={result} className="min-h-36 w-full rounded-lg border bg-background p-3 font-mono text-sm" />}
      </ToolPanel>
    </div>
  </ToolWorkspace>;
}
