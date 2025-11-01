const PDF_DATE_PATTERN = /^D:(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?(Z|[-+].*)?/;

export function parsePdfDate(input?: string | null): string | null {
  if (!input) return null;
  const match = input.match(PDF_DATE_PATTERN);
  if (!match) return null;

  const [, year, month = "01", day = "01", hour = "00", minute = "00", second = "00", tz = "Z"] = match;
  const isoString = `${year}-${month}-${day}T${hour}:${minute}:${second}${tz === "Z" ? "Z" : tz}`;

  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString();
}
