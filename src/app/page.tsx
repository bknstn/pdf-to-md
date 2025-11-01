"use client";

import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useCallback, useMemo, useState } from "react";

import { FileDrop } from "@/components/file-drop";
import { cn, formatBytes, formatDuration } from "@/lib/utils";

type Status = "idle" | "processing" | "success" | "error";

interface ConversionMetadata {
  title: string | null;
  author: string | null;
  subject: string | null;
  keywords: string | null;
  creationDate: string | null;
  modificationDate: string | null;
  pages: number;
  version: string;
  fileName: string;
  fileSize: number;
  warnings: string[];
  processingMs: number;
}

interface ConversionResponse {
  markdown: string;
  metadata: ConversionMetadata;
  error?: string;
}

const STATUS_LABELS: Record<Status, string> = {
  idle: "Waiting for a PDF",
  processing: "Converting...",
  success: "Conversion complete",
  error: "Something went wrong",
};

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [statusMessage, setStatusMessage] = useState("Drop a PDF to get started");
  const [markdown, setMarkdown] = useState("");
  const [metadata, setMetadata] = useState<ConversionMetadata | null>(null);
  const [viewMode, setViewMode] = useState<"preview" | "raw">("preview");

  const isProcessing = status === "processing";
  const hasResult = markdown.length > 0;

  const formattedMetadata = useMemo(() => {
    if (!metadata) return null;
    const created = metadata.creationDate
      ? new Date(metadata.creationDate).toLocaleString()
      : null;
    const modified = metadata.modificationDate
      ? new Date(metadata.modificationDate).toLocaleString()
      : null;

    return {
      ...metadata,
      created,
      modified,
    };
  }, [metadata]);

  const handleFileSelect = useCallback((next: File | null) => {
    setFile(next);
    setMetadata(null);
    setMarkdown("");
    if (next) {
      setStatus("idle");
      setStatusMessage("Ready to convert");
    } else {
      setStatus("idle");
      setStatusMessage("Drop a PDF to get started");
    }
  }, []);

  const handleConvert = useCallback(async () => {
    if (!file) return;

    setStatus("processing");
    setStatusMessage("Extracting text from your PDF...");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/convert", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const details = await response.json().catch(() => ({}));
        const message = typeof details.error === "string" ? details.error : "Failed to convert PDF";
        setStatus("error");
        setStatusMessage(message);
        return;
      }

      const data = (await response.json()) as ConversionResponse;
      setMarkdown(data.markdown);
      setMetadata(data.metadata);
      setStatus("success");
      setStatusMessage("Conversion complete. You can preview or copy the Markdown below.");
      setViewMode("preview");
    } catch (error) {
      console.error(error);
      setStatus("error");
      setStatusMessage("Unexpected error during conversion. Please try again.");
    }
  }, [file]);

  const handleDownload = useCallback(() => {
    if (!markdown) return;
    const name = file?.name.replace(/\.pdf$/i, "") ?? "document";
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${name}.md`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }, [markdown, file]);

  const handleCopy = useCallback(async () => {
    if (!markdown || typeof navigator === "undefined" || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(markdown);
      setStatusMessage("Markdown copied to clipboard");
    } catch (error) {
      console.error(error);
      setStatusMessage("Unable to copy Markdown to clipboard");
    }
  }, [markdown]);

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute -left-32 top-10 h-72 w-72 rounded-full bg-white/60 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 top-40 h-96 w-96 rounded-full bg-blue-200/40 blur-3xl" />
      <main className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-12 px-6 pb-16 pt-20 sm:px-10">
        <motion.header
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="flex flex-col gap-6 text-center sm:text-left"
        >
          <div className="flex flex-col gap-3 text-center">
            <h1 className="text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
              PDF to Markdown
            </h1>
            <p className="text-lg leading-relaxed text-slate-600 sm:text-xl">
              Drag in a PDF and receive Markdown.
            </p>
          </div>
        </motion.header>

        <section className="grid gap-10 lg:grid-cols-[420px,1fr]">
          <motion.div
            layout
            transition={{ type: "spring", stiffness: 160, damping: 24 }}
            className="relative flex flex-col gap-6 rounded-[32px] border border-white/50 bg-white/70 p-8 shadow-2xl shadow-slate-900/10 ring-1 ring-slate-900/5 backdrop-blur-3xl dark:border-white/10 dark:bg-zinc-900/80 dark:ring-white/10"
          >
            <FileDrop file={file} onFileSelect={handleFileSelect} disabled={isProcessing} />

            <div className="flex flex-col gap-4 rounded-[26px] bg-white/80 p-5 shadow-inner shadow-slate-900/5 ring-1 ring-slate-900/5 backdrop-blur-xl dark:bg-zinc-900/60 dark:ring-white/5">
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={handleConvert}
                  disabled={!file || isProcessing}
                  className={cn(
                    "inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-6 py-3 text-base font-semibold text-white shadow-xl shadow-slate-900/20 transition hover:shadow-slate-900/30 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900",
                    isProcessing && "animate-pulse"
                  )}
                >
                  {isProcessing ? "Converting" : "Convert to Markdown"}
                </button>
                <div className="rounded-2xl border border-slate-200/60 bg-white/70 px-4 py-2 text-sm text-slate-600 shadow-inner shadow-white/40 dark:border-white/10 dark:bg-zinc-900/70 dark:text-slate-200">
                  <span className="font-medium text-slate-700 dark:text-slate-100">{STATUS_LABELS[status]}</span>
                  <span className="ml-2 text-slate-500">{statusMessage}</span>
                </div>
              </div>
            </div>

            {formattedMetadata && (
              <div className="space-y-4 rounded-[26px] bg-white/70 p-5 shadow-inner shadow-slate-900/5 ring-1 ring-slate-900/5 backdrop-blur-xl dark:bg-zinc-900/60 dark:ring-white/5">
                <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Conversion summary
                </h2>
                <dl className="grid grid-cols-1 gap-3 text-sm text-slate-600 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">File</dt>
                    <dd className="mt-1 font-medium text-slate-700">
                      {formattedMetadata.fileName}
                    </dd>
                    <dd className="text-xs text-slate-500">
                      {formatBytes(formattedMetadata.fileSize)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Pages</dt>
                    <dd className="mt-1 font-medium text-slate-700">{formattedMetadata.pages}</dd>
                    <dd className="text-xs text-slate-500">Version {formattedMetadata.version}</dd>
                  </div>
                  {formattedMetadata.title && (
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Title</dt>
                      <dd className="mt-1 font-medium text-slate-700">{formattedMetadata.title}</dd>
                    </div>
                  )}
                  {formattedMetadata.author && (
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Author</dt>
                      <dd className="mt-1 font-medium text-slate-700">{formattedMetadata.author}</dd>
                    </div>
                  )}
                  {formattedMetadata.created && (
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Created</dt>
                      <dd className="mt-1 font-medium text-slate-700">{formattedMetadata.created}</dd>
                    </div>
                  )}
                  {formattedMetadata.modified && (
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Modified</dt>
                      <dd className="mt-1 font-medium text-slate-700">{formattedMetadata.modified}</dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Processing time</dt>
                    <dd className="mt-1 font-medium text-slate-700">{formatDuration(formattedMetadata.processingMs)}</dd>
                  </div>
                </dl>
                {formattedMetadata.warnings.length > 0 && (
                  <div className="rounded-2xl border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-xs text-amber-800 shadow-inner">
                    <span className="font-semibold uppercase tracking-wide">Notes:</span>
                    <ul className="mt-2 list-disc space-y-1 pl-4">
                      {formattedMetadata.warnings.map((warning) => (
                        <li key={warning}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </motion.div>

          <motion.div
            layout
            transition={{ type: "spring", stiffness: 160, damping: 24, delay: 0.05 }}
            className="relative flex flex-col gap-4 rounded-[32px] border border-white/50 bg-white/70 p-8 shadow-2xl shadow-slate-900/10 ring-1 ring-slate-900/5 backdrop-blur-3xl dark:border-white/10 dark:bg-zinc-900/80 dark:ring-white/10"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-col">
                <h2 className="text-xl font-semibold text-slate-900">Markdown output</h2>
                <p className="text-sm text-slate-500">
                  Preview the generated Markdown instantly or switch to raw mode to inspect the source.
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-full bg-white/70 p-1 shadow-inner shadow-white/60 ring-1 ring-slate-900/5">
                <button
                  type="button"
                  onClick={() => setViewMode("preview")}
                  className={cn(
                    "rounded-full px-4 py-1.5 text-sm font-medium transition",
                    viewMode === "preview"
                      ? "bg-slate-900 text-white shadow"
                      : "text-slate-500"
                  )}
                >
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("raw")}
                  className={cn(
                    "rounded-full px-4 py-1.5 text-sm font-medium transition",
                    viewMode === "raw" ? "bg-slate-900 text-white shadow" : "text-slate-500"
                  )}
                >
                  Raw
                </button>
              </div>
            </div>

            <div className="flex flex-1 flex-col overflow-hidden rounded-[26px] border border-slate-200/60 bg-white/85 shadow-inner shadow-white/50 ring-1 ring-slate-900/10 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-900/70 dark:ring-white/5">
              {hasResult ? (
                viewMode === "preview" ? (
                  <div className="markdown-view max-w-none flex-1 overflow-auto px-6 py-6 text-base leading-relaxed text-slate-700 dark:text-slate-100">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
                  </div>
                ) : (
                  <textarea
                    className="h-full min-h-[420px] w-full flex-1 resize-none bg-transparent px-6 py-6 font-mono text-sm leading-relaxed text-slate-700 outline-none dark:text-slate-100"
                    value={markdown}
                    readOnly
                  />
                )
              ) : (
                <div className="flex h-full min-h-[420px] flex-col items-center justify-center gap-3 text-center text-slate-400">
                  <span className="text-4xl">*</span>
                  <p className="text-base font-medium text-slate-500">
                    Your Markdown will appear here.
                  </p>
                  <p className="text-sm text-slate-400">
                    Drop a PDF on the left and click convert to see a live preview or raw Markdown output.
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!hasResult}
                className="rounded-full bg-white/80 px-5 py-2 text-sm font-semibold text-slate-600 shadow ring-1 ring-slate-900/10 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:bg-zinc-800/80 dark:text-slate-200"
              >
                Copy Markdown
              </button>
              <button
                type="button"
                onClick={handleDownload}
                disabled={!hasResult}
                className="rounded-full bg-slate-900 px-6 py-2 text-sm font-semibold text-white shadow-lg shadow-slate-900/20 transition hover:shadow-slate-900/30 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900"
              >
                Download .md
              </button>
            </div>
          </motion.div>
        </section>
      </main>
    </div>
  );
}
