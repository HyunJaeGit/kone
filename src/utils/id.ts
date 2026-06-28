import type { FaqCase } from "../types/faq";
import { toKstIsoString } from "./date";

function dateKeyFromIso(value: string): string {
  return value.slice(0, 10).replace(/-/g, "");
}

export function generateFaqId(existingFaqs: Pick<FaqCase, "id">[], date = new Date()): string {
  const dateKey = dateKeyFromIso(toKstIsoString(date));
  const prefix = `faq-${dateKey}-`;
  const maxSequence = existingFaqs.reduce((max, faq) => {
    if (!faq.id.startsWith(prefix)) {
      return max;
    }

    const sequence = Number(faq.id.slice(prefix.length));
    return Number.isFinite(sequence) ? Math.max(max, sequence) : max;
  }, 0);

  return `${prefix}${String(maxSequence + 1).padStart(4, "0")}`;
}
