# Lumen PDF -> Markdown Studio

Apple-inspired desktop-class experience for turning PDFs into clean Markdown. Upload a document, process everything locally for GDPR-safe workflows, and preview the result instantly inside an elegant glassmorphism UI.

## Features

- **Heuristic PDF -> Markdown engine** powered by `pdf-parse` with smart paragraph, list, and heading detection.
- **Strictly local processing**: no API keys, no network calls, and no data leaves your machine—ideal for sensitive, GDPR-protected documents.
- **Apple-esque interface** with glass cards, soft gradients, and fluid animations via Tailwind CSS and Framer Motion.
- **Live Markdown preview** with typography styling plus raw source view, copy-to-clipboard, and `.md` download.
- **Conversion insights**: surface document metadata, processing time, and non-blocking warnings.

## Tech Stack

- [Next.js 14 App Router](https://nextjs.org/docs/app) with TypeScript
- Tailwind CSS v4 (via `@tailwindcss/postcss`) + `@tailwindcss/typography`
- Framer Motion for micro-interactions
- `pdf-parse` for text extraction
- React Markdown + remark-gfm for rich preview rendering

## Getting Started

1. **Install dependencies**

	```bash
	npm install
	```

2. **Run the development server**

	```bash
	npm run dev
	```

	Visit [http://localhost:3000](http://localhost:3000) to use the converter.

3. **Verify code quality**

	```bash
	npm run lint
	```

## Usage

1. Drag a PDF onto the drop zone or browse for a file (max 25 MB).
2. Click **Convert to Markdown** to generate output.
3. Inspect the live preview, switch to the raw source tab, copy the markdown, or download it as `*.md`.
4. Review the conversion summary for metadata, processing time, and any warnings.

## Project Structure Highlights

- `src/app/page.tsx` - main UI, drop zone integration, conversion flow, and preview controls.
- `src/app/api/convert/route.ts` - server-side PDF parsing and metadata compilation.
- `src/lib/markdown.ts` - heuristic text -> Markdown transformer.
- `src/lib/pdf.ts` - helpers for parsing PDF metadata timestamps.
- `src/components/file-drop.tsx` - animated drag-and-drop input with validation.

## Deployment

Deploy like any standard Next.js App Router project (Vercel, Netlify, Docker, etc.). The app performs all PDF processing locally by default.

## Next Ideas

- Add queueing with progress indicators for large PDFs.
- Persist conversion history locally (IndexedDB) for quick access.
- Explore local model integration (e.g., GGUF backends) via feature flags.
