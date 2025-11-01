import { NextResponse } from "next/server";
import path from "path";

import { convertTextToMarkdown } from "@/lib/markdown";
import { parsePdfDate } from "@/lib/pdf";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB limit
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
}

function assertPdf(file: File): void {
  if (!file || !(file instanceof File)) {
    throw new Error("No file provided");
  }

  if (file.type && file.type !== "application/pdf") {
    throw new Error("Only PDF files are supported");
  }

  if (!file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("File must have a .pdf extension");
  }
}

export async function POST(request: Request) {
  const startedAt = Date.now();

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Expected a PDF file upload" },
        { status: 400 }
      );
    }

    try {
      assertPdf(file);
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : String(error) },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (buffer.byteLength > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        {
          error: "PDF is too large. Please pick a file under 25 MB.",
        },
        { status: 413 }
      );
    }

    const warnings: string[] = [];

    const { PDFParse } = await import("pdf-parse");
    
    // Set the worker path for PDF.js (used internally by pdf-parse)
    const workerPath = path.join(
      process.cwd(),
      "node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs"
    );
    PDFParse.setWorker(workerPath);
    
    const parser = new PDFParse({ data: buffer });
    
    let textResult: Awaited<ReturnType<typeof parser.getText>> | null = null;
    let infoResult: Awaited<ReturnType<typeof parser.getInfo>> | null = null;

    try {
      console.log("Loading PDF...");
      await parser.load();
      console.log("PDF loaded successfully");
      
      console.log("Getting text...");
      textResult = await parser.getText({ pageJoiner: "" });
      console.log("Got text result:", { total: textResult?.total, textLength: textResult?.text?.length });
      
      try {
        infoResult = await parser.getInfo();
      } catch (metadataError) {
        console.error("Failed to read PDF metadata", metadataError);
        warnings.push("Metadata could not be parsed; some fields were left empty.");
      }
    } catch (parseError) {
      console.error("Failed to parse PDF - Full error:", parseError);
      console.error("Error name:", parseError instanceof Error ? parseError.name : typeof parseError);
      console.error("Error message:", parseError instanceof Error ? parseError.message : String(parseError));
      console.error("Error stack:", parseError instanceof Error ? parseError.stack : "N/A");
      return NextResponse.json(
        {
          error: "Unable to parse the PDF file. It may be corrupted or encrypted.",
        },
        { status: 422 }
      );
    } finally {
      await parser.destroy().catch((cleanupError: unknown) => {
        console.warn("Failed to clean up PDF parser", cleanupError);
      });
    }

    const rawText = textResult?.text?.trim();

    if (!rawText) {
      return NextResponse.json(
        {
          error: "Unable to extract text from the PDF.",
        },
        { status: 422 }
      );
    }

    const markdown = convertTextToMarkdown(rawText);

    const duration = Date.now() - startedAt;

    const metadata: ConversionMetadata = {
      title: infoResult?.info?.Title ?? null,
      author: infoResult?.info?.Author ?? null,
      subject: infoResult?.info?.Subject ?? null,
      keywords: infoResult?.info?.Keywords ?? null,
      creationDate: parsePdfDate(infoResult?.info?.CreationDate),
      modificationDate: parsePdfDate(infoResult?.info?.ModDate),
      pages: textResult?.total ?? 0,
      version: "unknown",
      fileName: file.name,
      fileSize: buffer.byteLength,
      warnings,
      processingMs: duration,
    };

    const responsePayload: ConversionResponse = {
      markdown,
      metadata,
    };

    return NextResponse.json(responsePayload);
  } catch (error) {
    console.error("PDF conversion error", error);
    return NextResponse.json(
      {
        error: "Unexpected error while converting the PDF.",
      },
      { status: 500 }
    );
  }
}
