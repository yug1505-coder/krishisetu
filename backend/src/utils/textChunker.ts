export function chunkText(text: string, chunkSize = 500, overlap = 100): string[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return [];
  }

  const safeChunkSize = Math.max(1, Math.floor(chunkSize));
  const safeOverlap = Math.max(0, Math.min(Math.floor(overlap), safeChunkSize - 1));

  if (normalized.length <= safeChunkSize) {
    return [normalized];
  }

  const chunks: string[] = [];
  let start = 0;

  while (start < normalized.length) {
    let end = Math.min(start + safeChunkSize, normalized.length);

    if (end < normalized.length) {
      const slice = normalized.slice(start, end);
      const minBreakIndex = Math.floor(safeChunkSize * 0.5);

      const paragraphBreak = slice.lastIndexOf('\n\n');
      const sentenceBreak = Math.max(
        slice.lastIndexOf('. '),
        slice.lastIndexOf('? '),
        slice.lastIndexOf('! '),
        slice.lastIndexOf('\n')
      );
      const wordBreak = slice.lastIndexOf(' ');

      if (paragraphBreak >= minBreakIndex) {
        end = start + paragraphBreak + 2;
      } else if (sentenceBreak >= minBreakIndex) {
        end = start + sentenceBreak + 1;
      } else if (wordBreak >= minBreakIndex) {
        end = start + wordBreak;
      }
    }

    const chunk = normalized.slice(start, end).trim();
    if (chunk) {
      chunks.push(chunk);
    }

    if (end >= normalized.length) {
      break;
    }

    const nextStart = end - safeOverlap;
    start = nextStart > start ? nextStart : end;
  }

  return chunks;
}
