"use client";

import { useEffect, useRef, useState } from "react";
import { AudioLines, File, FileText, Film, Image as ImageIcon } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatBytes } from "@/lib/download-manager";
import { useThumbnails } from "./thumbnail-preference";

function fileKind(blob: Blob, name: string) {
  if (blob.type === "application/pdf" || /\.pdf$/i.test(name)) return "pdf";
  if (blob.type.startsWith("image/") || /\.(avif|bmp|gif|heic|heif|ico|jpe?g|png|tiff?|webp)$/i.test(name)) return "image";
  if (blob.type.startsWith("video/") || /\.(mp4|m4v|mov|mkv|webm)$/i.test(name)) return "video";
  if (blob.type.startsWith("audio/") || /\.(aac|flac|m4a|mp3|ogg|wav)$/i.test(name)) return "audio";
  return "file";
}

const icons = { pdf: FileText, image: ImageIcon, video: Film, audio: AudioLines, file: File };

export function FileThumbnail({ blob, name }: { blob: Blob; name: string }) {
  const enabled = useThumbnails();
  const kind = fileKind(blob, name);
  const Icon = icons[kind];
  return (
    <span className="studio-thumbnail" data-file-thumbnail={kind}>
      <Icon size={22} aria-hidden="true" />
      {enabled && (kind !== "file") &&
        <FileThumbnailImage key={name} blob={blob} kind={kind} name={name} />}
    </span>
  );
}

function FileThumbnailImage({ blob, kind, name }: { blob: Blob; name: string; kind: "pdf" | "image" | "video" | "audio" }) {
  const root = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState<Blob>();
  const [preview, setPreview] = useState<{ blob: Blob; url: string }>();

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setReady(true);
        observer.disconnect();
      }
    }, { rootMargin: "100px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    let url: string | undefined;
    let destroy: (() => Promise<void>) | undefined;

    function show(source: Blob) {
      if (cancelled) return;
      url = URL.createObjectURL(source);
      setPreview({ blob, url });
    }

    async function firstPage() {
      const { openPdf, renderPdfCanvas, canvasBytes } = await import("@/lib/pdf-render");
      if (cancelled) return;
      const sourceUrl = URL.createObjectURL(blob);
      try {
        const task = await openPdf(sourceUrl);
        let destroyed = false;
        destroy = async () => {
          if (destroyed) return;
          destroyed = true;
          await task.destroy();
        };
        try {
          if (cancelled) { void task.promise.catch(() => {}); return; }
          const document = await task.promise;
          const page = await document.getPage(1);
          if (cancelled) return;
          const { canvas } = await renderPdfCanvas(page, 1000);
          try {
            show(await canvasBytes(canvas));
          } finally {
            canvas.width = canvas.height = 0;
          }
        } finally {
          await destroy();
        }
      } finally { URL.revokeObjectURL(sourceUrl); }
    }

    if (kind === "pdf") void firstPage().catch(() => { if (!cancelled) setFailed(blob); });
    else show(blob);

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
      if (destroy) void destroy().catch(() => {});
    };
  }, [blob, kind, ready]);

  const url = preview?.blob === blob ? preview.url : undefined;
  return (
    <span ref={root} className="studio-thumbnail-image">
      {failed === blob ? <span className="studio-preview-missing">Preview unavailable</span> : url && (
        <Dialog>
          <DialogTrigger asChild>
            <button type="button" className="studio-preview-button" aria-label={"Preview " + name}>
              {kind === "video" ? <video key={url} src={url} muted playsInline preload="metadata"
                onLoadedMetadata={event => { const v = event.currentTarget; if (Number.isFinite(v.duration)) v.currentTime = Math.min(0.5, v.duration / 2); }}
                onError={() => setFailed(blob)} /> : kind !== "audio" &&
                // eslint-disable-next-line @next/next/no-img-element -- The preview uses a local object URL.
                <img key={url} src={url} alt="" onError={() => setFailed(blob)} />}
              <span className="studio-preview-label">{kind === "audio" ? "Listen" : "Preview"}</span>
            </button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-3xl">
            <DialogTitle className="pr-6 wrap-anywhere">{name}</DialogTitle>
            <DialogDescription>{kind === "pdf" ? "First page" : "Local file preview"}</DialogDescription>
            {kind === "video" ? <video src={url} controls playsInline className="mx-auto max-h-[65vh] max-w-full" /> :
              kind === "audio" ? <audio src={url} controls className="w-full" /> :
              // eslint-disable-next-line @next/next/no-img-element -- The preview uses a local object URL.
              <img src={url} alt={name} className="mx-auto max-h-[65vh] max-w-full object-contain" />}
          </DialogContent>
        </Dialog>
      )}
    </span>
  );
}

export function ToolFile({ blob, name, detail }: { blob: Blob; name: string; detail?: string }) {
  return (
    <div className="studio-file">
      <FileThumbnail blob={blob} name={name} />
      <div className="min-w-0">
        <p className="wrap-anywhere text-sm font-semibold">{name}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{formatBytes(blob.size)}{detail && " · " + detail}</p>
      </div>
    </div>
  );
}
