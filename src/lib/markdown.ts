const BULLET_CHARS = /[\u2022\u2023\u25E6\u2043\u2219\u25AA\-–·]/;
const NUMBERED_PATTERN = /^\s*\d+[\.)]\s+/;

function looksLikeHeading(line: string): boolean {
  if (!line) return false;
  if (line.length > 80) return false;

  const trimmed = line.trim();
  if (trimmed.length === 0) return false;
  if (/[:;.!?]$/.test(trimmed)) return false;

  const lettersOnly = trimmed.replace(/[^A-Za-z]/g, "");
  if (lettersOnly.length === 0) return false;

  const uppercase = lettersOnly.replace(/[a-z]/g, "");
  const uppercaseRatio = uppercase.length / lettersOnly.length;

  return uppercaseRatio > 0.75 || /^[A-Z][\w\s'-]+$/.test(trimmed);
}

function normalizeBullet(line: string): string {
  const stripped = line.trim();
  const normalized = stripped.replace(/^[-–·\u2022\u2023\u25E6\u2043\u2219\u25AA]+\s*/, "");
  return `- ${normalized}`;
}

function normalizeNumbered(line: string): string {
  const match = line.match(NUMBERED_PATTERN);
  if (!match) return line.trim();
  const trimmed = line.trim();
  return trimmed.replace(NUMBERED_PATTERN, `${match[0].trim()} `);
}

function collapseWhitespace(segment: string): string {
  return segment
    .replace(/[\t\f\v]+/g, " ")
    .replace(/ {2,}/g, " ")
    .replace(/\s+([.,!?;:])/g, "$1")
    .trim();
}

export function convertTextToMarkdown(text: string): string {
  if (!text) return "";

  const lines = text.replace(/\r/g, "").split(/\n/);
  const output: string[] = [];
  let paragraphBuffer: string[] = [];
  let headingCount = 0;

  const flushParagraph = () => {
    if (paragraphBuffer.length === 0) return;
    const paragraph = collapseWhitespace(paragraphBuffer.join(" "));
    if (paragraph) {
      output.push(paragraph);
    }
    paragraphBuffer = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();

    if (!trimmed) {
      flushParagraph();
      continue;
    }

    if (BULLET_CHARS.test(trimmed[0])) {
      flushParagraph();
      output.push(normalizeBullet(trimmed));
      continue;
    }

    if (NUMBERED_PATTERN.test(trimmed)) {
      flushParagraph();
      const normalized = normalizeNumbered(trimmed);
      output.push(normalized);
      continue;
    }

    if (looksLikeHeading(trimmed)) {
      flushParagraph();
      headingCount += 1;
      const level = headingCount === 1 ? "#" : headingCount === 2 ? "##" : "###";
      output.push(`${level} ${collapseWhitespace(trimmed)}`);
      continue;
    }

    paragraphBuffer.push(trimmed);
  }

  flushParagraph();

  return output
    .map((line) =>
      line
        .replace(/[ ]{2,}/g, " ")
        .replace(/\s+([.,!?;:])/g, "$1")
        .trim()
    )
    .join("\n\n");
}
