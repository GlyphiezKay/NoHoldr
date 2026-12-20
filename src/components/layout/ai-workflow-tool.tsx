"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import type { AiWorkflow } from "@/lib/ai-workflows";
import {
  AI_IMAGE_ACCEPT,
  AI_IMAGE_HINT,
  generateWorkflowRows,
  getErrorMessage,
  hasApiKey,
  subscribeToApiKey,
  validAiImage,
} from "@/lib/gemini";
import { jsonToCSV } from "@/lib/csv-utils";
import { downloadFile } from "@/lib/download-manager";
import { ToolWorkspace, ToolPanel } from "./tool-workspace";
import { ToolFile } from "./tool-file";
import { EmptyOutput } from "./tool-output";
import { Button } from "@/components/ui/button";
import { FilePicker } from "@/components/ui/file-picker";
import { Textarea } from "@/components/ui/textarea";

const inputLimit = 30000;

export function AiWorkflowTool({ tool }: { tool: AiWorkflow }) {
  const [source, setSource] = useState("");
  const [file, setFile] = useState<File>();
  const [language, setLanguage] = useState(tool.slug === "segment-translator" ? "English" : "");
  const [limit, setLimit] = useState(8);
  const [rows, setRows] = useState<string[][]>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const configured = useSyncExternalStore(subscribeToApiKey, hasApiKey, () => false);
  function invalidate() {
    setRows(undefined);
    setError("");
  }
  async function select(file: File) {
    invalidate();
    if (tool.image) {
      if (!validAiImage(file)) {
        setFile(undefined);
        setError(AI_IMAGE_HINT);
        return;
      }
      setFile(file);
      return;
    }
    setBusy(true);
    try {
      if (file.size > inputLimit * 4) throw new Error("Choose a shorter UTF-8 text file.");
      const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      if (text.length > inputLimit) throw new Error("Use up to 30,000 characters.");
      setSource(text);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function run() {
    if (busy || !configured) return;
    invalidate();
    setBusy(true);
    try {
      setRows(await generateWorkflowRows(tool, source, language, limit, file));
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  function save(format: "csv" | "json") {
    if (!rows?.length) return;
    const records = rows.map((row) =>
      Object.fromEntries(
        tool.columns.map((column, i) => {
          const value = row[i];
          // Spreadsheet applications can interpret generated text as a formula.
          return [column, format === "csv" && /^\s*[=+@-]/.test(value) ? "'" + value : value];
        }),
      ),
    );
    const data = format === "json" ? JSON.stringify(records, null, 2) : jsonToCSV(records);
    downloadFile(
      new Blob([data], { type: format === "json" ? "application/json" : "text/csv;charset=utf-8" }),
      tool.slug + "." + format,
    );
  }
  return (
    <ToolWorkspace
      category="AI tools"
      backHref="/ai"
      title={tool.name}
      description={tool.description}
      thumbnails={tool.image}
    >
      <div className="studio-flow">
        <ToolPanel
          stage="input"
          title={tool.image ? "Source image" : "Source material"}
          action={
            !tool.image && (
              <Button
                variant="ghost"
                disabled={busy}
                onClick={() => {
                  invalidate();
                  setSource(tool.example);
                }}
              >
                Use example
              </Button>
            )
          }
        >
          {file && (
            <div className="mb-3">
              <ToolFile name={file.name} blob={file} />
            </div>
          )}
          <FilePicker
            accept={tool.image ? AI_IMAGE_ACCEPT : ".txt,.md,.csv,.json,.srt,.vtt,.log,text/plain"}
            disabled={busy}
            action={tool.image ? "Choose image" : "Open text file"}
            hint={tool.image ? AI_IMAGE_HINT : "Open a UTF-8 document or paste text below."}
            onFiles={(files) => void select(files[0])}
          />
          <label className="mt-4 block text-sm">
            {tool.image ? "Focus (optional)" : "Text to analyze"}
            <Textarea
              className="mt-1 min-h-32"
              value={source}
              placeholder={tool.example}
              maxLength={inputLimit}
              disabled={busy}
              onChange={(e) => {
                invalidate();
                setSource(e.target.value);
              }}
            />
          </label>
        </ToolPanel>
        <ToolPanel stage="settings" title="Generate a table">
          <fieldset disabled={busy} className="space-y-4 text-sm">
            <label className="block">
              Output language
              <select
                className="mt-1 block w-full rounded-lg border bg-background p-2"
                value={language}
                onChange={(e) => {
                  invalidate();
                  setLanguage(e.target.value);
                }}
              >
                {tool.slug !== "segment-translator" && <option value="">Match source</option>}
                {[
                  "Indonesian",
                  "English",
                  "Spanish",
                  "French",
                  "German",
                  "Arabic",
                  "Japanese",
                  "Chinese",
                  "Portuguese",
                  "Korean",
                ].map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
            <label className="block">
              Maximum rows
              <select
                className="mt-1 block w-full rounded-lg border bg-background p-2"
                value={limit}
                onChange={(e) => {
                  invalidate();
                  setLimit(Number(e.target.value));
                }}
              >
                {[3, 8, 15].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          </fieldset>
          <p className="my-3 text-sm text-muted-foreground">
            Generate sends the selected material directly to Google Gemini using your key.
          </p>
          {!configured && (
            <Link className="mb-3 block text-sm underline" href="/ai">
              Configure your Gemini API key
            </Link>
          )}
          <Button onClick={run} disabled={busy || !configured || (tool.image ? !file : !source.trim())}>
            {busy ? "Working…" : "Generate"}
          </Button>
          {error && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {error}
            </p>
          )}
        </ToolPanel>
        <ToolPanel
          stage="result"
          title="Result"
          action={
            Boolean(rows?.length) && (
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => save("csv")}>
                  Download CSV
                </Button>
                <Button variant="outline" onClick={() => save("json")}>
                  Download JSON
                </Button>
              </div>
            )
          }
        >
          {rows === undefined ? (
            <EmptyOutput />
          ) : !rows.length ? (
            <p role="status">No matching entries found in the source.</p>
          ) : (
            <>
              <p role="status" className="mb-3 text-sm text-muted-foreground">
                {rows.length} {rows.length === 1 ? "row" : "rows"}. Edit any cell before downloading.
              </p>
              <div className="max-w-full overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr>
                      {tool.columns.map((c) => (
                        <th scope="col" className="border bg-muted p-2" key={c}>
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, r) => (
                      <tr key={r}>
                        {row.map((value, c) => (
                          <td className="min-w-40 border p-1 align-top" key={c}>
                            <Textarea
                              aria-label={tool.columns[c] + " row " + (r + 1)}
                              value={value}
                              onChange={(e) =>
                                setRows(
                                  rows.map((old, i) =>
                                    i !== r ? old : old.map((cell, j) => (j === c ? e.target.value : cell)),
                                  ),
                                )
                              }
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </ToolPanel>
      </div>
    </ToolWorkspace>
  );
}
