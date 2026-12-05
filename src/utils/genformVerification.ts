import { OfficialGenformDocument } from '../types/navy';
import {
  consolidateGenformsBySerial,
  extractGenformCycleYear,
  normalizeGenformSerialKey,
  toEnglishDigits,
} from './genformGenerator';

export interface ParsedGenformQrPayload {
  isVerificationLink: boolean;
  id?: string;
  serial: string;
  year?: number;
  raw: string;
}

/**
 * Builds the canonical verification URL embedded inside every Genform QR code.
 * Linking directly opens the Genform Verification View (`?verify=genform&...`).
 */
export function buildGenformVerificationUrl(
  genform: Pick<OfficialGenformDocument, 'id' | 'genformSlNo' | 'annualCycleYear' | 'signDate' | 'publishedAt'>
): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://bn-automation.navy.local';

  const url = new URL(origin);
  url.searchParams.set('verify', 'genform');

  const sl = (genform.genformSlNo || '').trim();
  const yr = extractGenformCycleYear(genform);

  if (genform.id) {
    url.searchParams.set('id', genform.id.trim());
  }
  if (sl) {
    url.searchParams.set('sl', sl);
  }
  if (yr) {
    url.searchParams.set('yr', String(yr));
  }

  return url.toString();
}

/**
 * Reads verification parameters from the current browser window URL if present.
 */
export function readVerificationParamsFromLocation(
  searchStr: string = typeof window !== 'undefined' ? window.location.search : ''
): { active: boolean; id?: string; serial?: string; year?: number } {
  if (!searchStr) return { active: false };
  try {
    const params = new URLSearchParams(searchStr);
    const verifyFlag = (params.get('verify') || '').trim().toLowerCase();
    const id = (params.get('id') || '').trim() || undefined;
    const serial = (
      params.get('sl') ||
      params.get('serial') ||
      params.get('slNo') ||
      ''
    ).trim() || undefined;
    const yrRaw = (params.get('yr') || params.get('year') || '').trim();
    const yrParsed = yrRaw ? parseInt(toEnglishDigits(yrRaw), 10) : undefined;
    const year = yrParsed && !Number.isNaN(yrParsed) ? yrParsed : undefined;

    const active =
      verifyFlag === 'genform' ||
      verifyFlag === '1' ||
      verifyFlag === 'true' ||
      Boolean((id || serial) && params.has('verify'));

    return { active, id, serial, year };
  } catch {
    return { active: false };
  }
}

/**
 * Parses either a full verification URL, JSON payload, pipe-delimited BN238 string,
 * or raw serial number scanned from a Genform QR code.
 */
export function parseGenformQrPayload(rawText: string): ParsedGenformQrPayload {
  const raw = rawText.trim();
  if (!raw) return { isVerificationLink: false, serial: '', raw: '' };

  // 1. JSON format e.g. {"id":"...","serial":"O/1","year":2026}
  if (raw.startsWith('{')) {
    try {
      const obj = JSON.parse(raw);
      const id = String(obj.id || '').trim() || undefined;
      const serial = String(obj.genformSlNo || obj.serial || obj.sl || '').trim();
      const yr = obj.year || obj.yr ? parseInt(toEnglishDigits(String(obj.year || obj.yr)), 10) : undefined;
      if (serial || id) {
        return {
          isVerificationLink: Boolean(obj.verify),
          id,
          serial,
          year: yr && !Number.isNaN(yr) ? yr : undefined,
          raw,
        };
      }
    } catch {
      // fall through
    }
  }

  // 2. URL or query-string verification format e.g. https://.../?verify=genform&id=...&sl=O/1&yr=2026
  if (
    /^https?:\/\//i.test(raw) ||
    raw.includes('verify=') ||
    raw.includes('sl=') ||
    raw.includes('serial=')
  ) {
    try {
      const normalizedUrl = /^https?:\/\//i.test(raw)
        ? raw
        : raw.startsWith('?')
        ? `https://navy.local/${raw}`
        : raw.includes('?')
        ? `https://navy.local/${raw.replace(/^\/+/, '')}`
        : `https://navy.local/?${raw}`;
      const url = new URL(normalizedUrl);
      const id = (url.searchParams.get('id') || '').trim() || undefined;
      const s = (
        url.searchParams.get('sl') ||
        url.searchParams.get('serial') ||
        url.searchParams.get('slNo') ||
        ''
      ).trim();
      const yRaw = (url.searchParams.get('yr') || url.searchParams.get('year') || '').trim();
      const yParsed = yRaw ? parseInt(toEnglishDigits(yRaw), 10) : undefined;
      if (s || id) {
        return {
          isVerificationLink: true,
          id,
          serial: s,
          year: yParsed && !Number.isNaN(yParsed) ? yParsed : undefined,
          raw,
        };
      }
    } catch {
      // fall through
    }
  }

  // 3. Pipe-delimited format e.g. BN238|O/1|2026
  if (raw.includes('|')) {
    const parts = raw.split('|').map((s) => s.trim());
    const serialCandidate =
      parts.find((p) => /^(?:O\/|নৌ\/|অ\/)/i.test(p)) || parts[1] || parts[0];
    const yearCandidate = parts.find((p) => /^(?:19|20)\d{2}$/.test(toEnglishDigits(p)));
    return {
      isVerificationLink: false,
      serial: serialCandidate,
      year: yearCandidate ? parseInt(toEnglishDigits(yearCandidate), 10) : undefined,
      raw,
    };
  }

  // 4. Prefixed label e.g. "BN-238: O/1" or "Sl No: নৌ/১"
  const prefixMatch = raw.match(/(?:BN-?238\s*[:#-]\s*|Sl\s*No\s*[:#-]\s*)(.+)$/i);
  if (prefixMatch?.[1]) {
    return { isVerificationLink: false, serial: prefixMatch[1].trim(), raw };
  }

  // 5. Direct serial string
  return { isVerificationLink: false, serial: raw, raw };
}

/**
 * Deterministic verification digest used to display an official authenticity seal code
 * for any issued Genform BN-238 document.
 */
export function computeGenformVerificationCode(
  genform: Pick<
    OfficialGenformDocument,
    'id' | 'genformSlNo' | 'pNo' | 'signDate' | 'shipOrBaseBn' | 'signatoryName' | 'paragraphs'
  >
): string {
  const input = [
    (genform.genformSlNo || '').trim(),
    (genform.pNo || '').trim(),
    (genform.signDate || '').trim(),
    (genform.shipOrBaseBn || '').trim(),
    (genform.signatoryName || '').trim(),
    (genform.paragraphs || []).join('|').trim(),
  ].join('::');

  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + ((i + 1) * 31);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(16).toUpperCase().padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).toUpperCase().padStart(8, '0');
  return `BN238-${part1.slice(0, 4)}-${part2.slice(0, 4)}-${part1.slice(4, 6)}${part2.slice(4, 6)}`;
}

/**
 * Matches a Genform document from a pool by document ID first, then serial + year, then serial.
 */
export function findMatchingGenformRecord(
  genforms: OfficialGenformDocument[],
  lookup: { id?: string; serial?: string; year?: number }
): OfficialGenformDocument | null {
  if (!genforms || genforms.length === 0) return null;
  const consolidated = consolidateGenformsBySerial(genforms);

  if (lookup.id) {
    const exactId = lookup.id.trim();
    const byId =
      consolidated.find((g) => g.id === exactId) ||
      genforms.find((g) => g.id === exactId);
    if (byId) {
      // Return consolidated version sharing the same serial if available
      const bySerial = consolidated.find(
        (c) =>
          normalizeGenformSerialKey(c.genformSlNo, extractGenformCycleYear(c)) ===
          normalizeGenformSerialKey(byId.genformSlNo, extractGenformCycleYear(byId))
      );
      return bySerial || byId;
    }
  }

  const serial = (lookup.serial || '').trim();
  if (!serial) return null;

  const keyWithYear = normalizeGenformSerialKey(serial, lookup.year);
  const keyNoYear = normalizeGenformSerialKey(serial);

  if (lookup.year) {
    const exactYear = consolidated.find(
      (g) =>
        normalizeGenformSerialKey(g.genformSlNo, extractGenformCycleYear(g)) ===
        keyWithYear
    );
    if (exactYear) return exactYear;
  }

  return (
    consolidated.find((g) => normalizeGenformSerialKey(g.genformSlNo) === keyNoYear) ||
    null
  );
}
