/**
 * Rupiah as people type them in Indonesia: "350.000", "Rp 350.000", "350000", the short forms used
 * in jastip chats ("25rb", "25k", "1,5jt", "1jt 200rb"), and how invoices and bank apps write them
 * ("Rp 350.000,-", "350.000,00", "IDR 1,250,000.00"). Returns whole rupiah, null for an empty
 * field, or NaN when it is not an amount. Anything that could be read two ways (mixed separators,
 * sen, "1,5jt 200rb") is refused rather than guessed.
 */
export function parseRupiah(input: string): number | null {
  let text = input.trim().toLowerCase().replace(/\s+/g, "");
  text = text.replace(/^(rp\.?|idr)/, "");
  if (text === "") return input.trim() === "" ? null : NaN;

  // "1jt 200rb": millions and a remainder in thousands (under a million).
  const compound = /^([0-9]+)(jt|juta)([0-9]{1,3})(rb|ribu|k)$/.exec(text);
  if (compound) return Number(compound[1]) * 1_000_000 + Number(compound[3]) * 1_000;

  const short = /^([0-9]+(?:[.,][0-9]{1,3})?)(rb|ribu|k|jt|juta)$/.exec(text);
  if (short) {
    const value = Number(short[1].replace(",", "."));
    const factor = short[2] === "jt" || short[2] === "juta" ? 1_000_000 : 1_000;
    const result = Math.round(value * factor);
    return Number.isFinite(result) ? result : NaN;
  }

  // "350.000,-": the dash says "no sen". Otherwise zero sen may be written out: ",00" after dot
  // thousands (or none), ".00" after comma thousands (or none). Never both. A short number with
  // zero sen ("350.00") is refused: it is more likely "350.000" with a zero missing than Rp 350.
  const sen = /^(.*?)([.,])00$/.exec(text);
  if (text.endsWith(",-")) text = text.slice(0, -2);
  else if (sen && !sen[1].includes(sen[2]) && !/^[0-9]{1,3}$/.test(sen[1])) text = sen[1];

  // Thousands separators, the same one throughout: "350.000", "1.250.000", "1,250,000".
  if (/^[0-9]{1,3}(\.[0-9]{3})+$/.test(text) || /^[0-9]{1,3}(,[0-9]{3})+$/.test(text)) return Number(text.replace(/[.,]/g, ""));
  if (/^[0-9]+$/.test(text)) return Number(text);
  return NaN;
}

/** "10", "7,5" or "7.5" (percent) → basis points (1000, 750); NaN when not a percentage of 0–100 with up to 2 decimals. */
export function parsePercent(input: string): number {
  const text = input.trim().replace(/%$/, "").trim().replace(",", ".");
  if (!/^[0-9]{1,3}(\.[0-9]{1,2})?$/.test(text)) return NaN;
  const basisPoints = Math.round(Number(text) * 100);
  return basisPoints <= 10_000 ? basisPoints : NaN;
}

/** Basis points back to how a person writes the percentage: 750 → "7,5" (id) / "7.5" (en). */
export function formatPercent(basisPoints: number, locale: "id" | "en"): string {
  const text = String(basisPoints / 100);
  return locale === "id" ? text.replace(".", ",") : text;
}
