"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FilePicker({ onFiles, accept, multiple, disabled, action, hint }: {
  onFiles: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  action: string;
  hint: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const [error, setError] = useState("");
  function select(files: File[]) {
    if (!multiple && files.length > 1) {
      setError("Choose one file at a time.");
      return;
    }
    setError("");
    if (files.length) onFiles(files);
  }

  return (
    <div
      data-dragging={dragging}
      className={`studio-dropzone border-2 border-dashed transition-colors motion-reduce:transition-none ${dragging ? "border-primary" : "border-border"}`}
      onDragOver={event => {
        event.preventDefault();
        event.dataTransfer.dropEffect = disabled ? "none" : "copy";
        if (!disabled) setDragging(true);
      }}
      onDragLeave={event => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || !event.currentTarget.contains(next)) setDragging(false);
      }}
      onDrop={event => {
        event.preventDefault();
        setDragging(false);
        if (!disabled && event.dataTransfer.files.length) select(Array.from(event.dataTransfer.files));
      }}
    >
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        className="hidden"
        onChange={event => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = "";
          select(files);
        }}
      />
      <Button type="button" disabled={disabled} onClick={() => input.current?.click()}><Upload size={17} aria-hidden="true" />{action}</Button>
      <p className="max-w-xs text-sm text-muted-foreground">{hint}</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
