/** The screen redraws about 60 times a second, so updating text more often than this is wasted work. */
export const FRAME_MS = 16;
export const MAX_OUTPUT_CHARS = 20000;

export interface TextBatch {
  push: (text: string) => void;
  /** Deliver anything waiting now. */
  flush: () => void;
  /** Forget anything waiting. */
  clear: () => void;
}

/** Collect a flood of printed text and hand it over at most once per screen frame, oldest text dropped first. */
export function batchText(deliver: (text: string) => void, max = MAX_OUTPUT_CHARS): TextBatch {
  let parts: string[] = [];
  let size = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const take = () => {
    const all = parts.join('').slice(-max);
    parts = [];
    size = 0;
    return all;
  };
  const clear = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    parts = [];
    size = 0;
  };
  const flush = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    if (parts.length) deliver(take());
  };
  return {
    push(text) {
      parts.push(text);
      size += text.length;
      if (size > max * 4) {
        const kept = take();
        parts = [kept];
        size = kept.length;
      }
      timer ??= setTimeout(flush, FRAME_MS);
    },
    flush,
    clear,
  };
}
