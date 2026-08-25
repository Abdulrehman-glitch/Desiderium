const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

function captureCalendarDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}:\d{2}(?:[+-]\d{2}:\d{2})?$/.exec(value);
  if (match === null) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export function formatPhotographDate(capturedAt: string | null, importedAt: string): string {
  if (capturedAt !== null) {
    const captured = captureCalendarDate(capturedAt);
    if (captured !== null) {
      return `Taken ${DATE_FORMAT.format(captured)}`;
    }
  }

  const imported = new Date(importedAt);
  return Number.isNaN(imported.getTime())
    ? 'Added to Desiderium'
    : `Added ${DATE_FORMAT.format(imported)}`;
}

export function describeDimensions(
  width: number,
  height: number,
  orientation: number | null,
): string {
  const rotated = orientation !== null && [5, 6, 7, 8].includes(orientation);
  const displayWidth = rotated ? height : width;
  const displayHeight = rotated ? width : height;
  const shape =
    displayWidth === displayHeight
      ? 'square'
      : displayWidth > displayHeight
        ? 'landscape'
        : 'portrait';
  return `${String(displayWidth)} × ${String(displayHeight)} · ${shape}`;
}
