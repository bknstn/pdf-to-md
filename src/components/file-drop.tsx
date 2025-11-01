"use client";

import { useCallback, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { motion } from "framer-motion";

import { cn, formatBytes } from "@/lib/utils";

interface FileDropProps {
  file: File | null;
  onFileSelect: (file: File | null) => void;
  disabled?: boolean;
}

function getBadgeForFile(file: File | null) {
  if (!file) return null;
  return `${file.name} • ${formatBytes(file.size)}`;
}

export function FileDrop({ file, onFileSelect, disabled }: FileDropProps) {
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const description = useMemo(() => {
    if (feedback) return feedback;
    if (file) return "Ready to convert";
    return "Drop a PDF here or browse your files";
  }, [feedback, file]);

  const handleFiles = useCallback(
    (candidate: File | null) => {
      if (!candidate) {
        onFileSelect(null);
        setFeedback(null);
        return;
      }

      const isPdf = candidate.type === "application/pdf" ||
        candidate.name.toLowerCase().endsWith(".pdf");

      if (!isPdf) {
        setFeedback("Please choose a .pdf file");
        onFileSelect(null);
        return;
      }

      if (candidate.size === 0) {
        setFeedback("This file appears to be empty");
        onFileSelect(null);
        return;
      }

      setFeedback(null);
      onFileSelect(candidate);
    },
    [onFileSelect]
  );

  const onDrop = useCallback(
    (event: DragEvent<HTMLLabelElement>) => {
      event.preventDefault();
      if (disabled) return;
      setIsDragging(false);
      const droppedFile = event.dataTransfer?.files?.[0] ?? null;
      handleFiles(droppedFile);
    },
    [disabled, handleFiles]
  );

  const onDragOver = useCallback((event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    if (disabled) return;
    setIsDragging(true);
  }, [disabled]);

  const onDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleBrowse = useCallback(() => {
    if (disabled) return;
    inputRef.current?.click();
  }, [disabled]);

  const handleInputChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const nextFile = event.target.files?.[0] ?? null;
    handleFiles(nextFile);
  }, [handleFiles]);

  return (
    <div className="flex flex-col gap-3">
      <motion.label
        htmlFor="pdf-input"
        layout
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        className={cn(
          "group relative flex flex-col items-center justify-center rounded-3xl border border-white/50 bg-white/50 p-10 text-center shadow-xl ring-1 ring-black/5 transition-all",
          "backdrop-blur-2xl dark:border-white/5 dark:bg-zinc-900/60 dark:ring-white/5",
          disabled && "cursor-not-allowed opacity-60",
          !disabled && "cursor-pointer",
          isDragging && "border-blue-400/80 bg-white/70 shadow-blue-200/60 dark:border-blue-500/60"
        )}
      >
        <div className="absolute inset-0 rounded-[28px] bg-gradient-to-br from-white/40 via-white/20 to-white/0 opacity-0 transition-opacity group-hover:opacity-100 dark:from-white/10 dark:via-white/5" />
        <div className="relative flex flex-col items-center gap-4">
          <motion.div
            animate={{ scale: isDragging ? 1.05 : 1 }}
            className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-white/70 shadow-inner shadow-white/40 dark:bg-white/10"
          >
            <span className="text-2xl text-slate-600 dark:text-slate-200">📄</span>
          </motion.div>
          <div className="flex flex-col gap-1">
            <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">
              {file ? "PDF selected" : "Upload your PDF"}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-300">
              {description}
            </p>
          </div>
          <button
            type="button"
            onClick={handleBrowse}
            className="rounded-full bg-slate-900 px-5 py-2 text-sm font-medium text-white shadow-lg transition hover:shadow-xl dark:bg-slate-100 dark:text-slate-900"
            disabled={disabled}
          >
            Browse Files
          </button>
        </div>
        <input
          id="pdf-input"
          ref={inputRef}
          type="file"
          accept="application/pdf"
          className="sr-only"
          onChange={handleInputChange}
          disabled={disabled}
        />
      </motion.label>
      <div className="min-h-[1.5rem] text-center text-sm text-slate-500 dark:text-slate-300">
        {getBadgeForFile(file)}
      </div>
    </div>
  );
}
