import type { ParsedGS1Data } from "@/shared/types/dcms";

const GS_CHAR = "\u001d";

/**
 * Converts a 6-digit GS1 YYMMDD date to ISO YYYY-MM-DD.
 * Per GS1 General Specifications, DD="00" resolves to the last day of the month.
 */
function parseGs1Date(yymmdd: string): string | undefined {
  if (!/^\d{6}$/.test(yymmdd)) return undefined;
  const yy = Number(yymmdd.slice(0, 2));
  const mm = Number(yymmdd.slice(2, 4));
  const dd = Number(yymmdd.slice(4, 6));
  if (mm < 1 || mm > 12) return undefined;

  const year = yy >= 70 ? 1900 + yy : 2000 + yy;
  if (dd === 0) {
    const lastDay = new Date(Date.UTC(year, mm, 0)).getUTCDate();
    return `${year}-${String(mm).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  }
  if (dd > 31) return undefined;
  return `${year}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
}

/**
 * Parses human-readable bracketed GS1 strings like:
 *   (01)08901234567890(17)271231(10)LOT-2025-1049(21)SN123
 */
function parseBracketedGs1(raw: string): ParsedGS1Data | null {
  const aiPattern = /\((\d{2,4})\)([^()]+)/g;
  const matches = Array.from(raw.matchAll(aiPattern));
  if (matches.length === 0) return null;

  let gtin: string | undefined;
  let batchNumber: string | undefined;
  let expiryDate: string | undefined;
  let serialNumber: string | undefined;

  for (const match of matches) {
    const ai = match[1];
    const value = match[2]?.trim();
    if (!ai || !value) continue;

    if (ai === "01" || ai === "02") gtin = value;
    else if (ai === "10") batchNumber = value;
    else if (ai === "17") expiryDate = parseGs1Date(value) ?? value;
    else if (ai === "21") serialNumber = value;
  }

  return {
    raw,
    format: "gs1-bracketed",
    gtin,
    batchNumber,
    expiryDate,
    serialNumber,
  };
}

/**
 * Parses raw FNC1/GS-delimited GS1 DataMatrix / GS1-128 strings like:
 *   ]d201089012345678901727123110LOT1049<GS>21SN99
 */
function parseRawGs1(raw: string): ParsedGS1Data | null {
  // Strip common symbology identifiers (]d2, ]C1, ]Q3)
  const cleaned = raw.replace(/^\](?:d2|C1|Q3|e0)/, "");
  if (!cleaned.startsWith("01") || cleaned.length < 16) return null;

  let index = 0;
  let gtin: string | undefined;
  let batchNumber: string | undefined;
  let expiryDate: string | undefined;
  let serialNumber: string | undefined;

  while (index < cleaned.length) {
    if (cleaned[index] === GS_CHAR) {
      index += 1;
      continue;
    }

    const ai2 = cleaned.slice(index, index + 2);
    if (ai2 === "01" || ai2 === "02") {
      gtin = cleaned.slice(index + 2, index + 16);
      index += 16;
    } else if (ai2 === "17" || ai2 === "11" || ai2 === "13") {
      const dateStr = cleaned.slice(index + 2, index + 8);
      if (ai2 === "17") expiryDate = parseGs1Date(dateStr);
      index += 8;
    } else if (ai2 === "10" || ai2 === "21") {
      const nextGs = cleaned.indexOf(GS_CHAR, index + 2);
      const end = nextGs === -1 ? cleaned.length : nextGs;
      const val = cleaned.slice(index + 2, end).trim();
      if (ai2 === "10") batchNumber = val;
      else serialNumber = val;
      index = end + 1;
    } else {
      break;
    }
  }

  if (!gtin && !batchNumber) return null;

  return {
    raw,
    format: "gs1-raw",
    gtin,
    batchNumber,
    expiryDate,
    serialNumber,
  };
}

/**
 * Parses any barcode input (GS1 DataMatrix, GS1-128, QR, or plain SKU/Batch).
 */
export function parseBarcodePayload(input: string): ParsedGS1Data {
  const raw = input.trim();
  if (!raw) {
    return { raw: "", format: "plain" };
  }

  const bracketed = parseBracketedGs1(raw);
  if (bracketed) return bracketed;

  const gs1Raw = parseRawGs1(raw);
  if (gs1Raw) return gs1Raw;

  // Support pipe/caret/colon delimited test codes like "HIP-STM-04|LOT-2025-1049"
  const parts = raw.split(/[|^]/).map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return {
      raw,
      format: "plain",
      productCode: parts[0],
      batchNumber: parts[1],
      expiryDate: parts[2],
    };
  }

  return {
    raw,
    format: "plain",
    productCode: raw,
    batchNumber: raw,
  };
}
