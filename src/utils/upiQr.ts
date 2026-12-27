import type { Contact } from '../types/phonepe';

export interface ParsedQrResult {
  merchant: Contact;
  presetAmount?: number;
  presetNote?: string;
  raw: string;
}

/**
 * Generates an official NPCI-compliant UPI QR URI that is scannable by PhonePe,
 * Google Pay, Paytm, BHIM, and any camera app.
 */
export function buildUpiUri(params: {
  upiId: string;
  name: string;
  amount?: number;
  note?: string;
}): string {
  const query = new URLSearchParams();
  query.set('pa', params.upiId);
  query.set('pn', params.name);
  query.set('cu', 'INR');
  if (params.amount && params.amount > 0) {
    query.set('am', params.amount.toFixed(2));
  }
  if (params.note) {
    query.set('tn', params.note);
  }
  return `upi://pay?${query.toString()}`;
}

/**
 * Parses a scanned QR string from live camera or gallery image into a payable UPI Contact.
 */
export function parseScannedQr(rawInput: string): ParsedQrResult | null {
  const raw = rawInput.trim();
  if (!raw) return null;

  // 1. Official UPI payment URI (upi://pay?pa=...&pn=...&am=...&tn=...)
  if (/^upi:\/\//i.test(raw)) {
    try {
      const normalized = raw.replace(/^upi:\/\//i, 'https://upi.local/');
      const url = new URL(normalized);
      const pa = (url.searchParams.get('pa') || '').trim();
      if (!pa || !pa.includes('@')) return null;

      const pnRaw = (url.searchParams.get('pn') || '').trim();
      const name = pnRaw || prettifyUpiName(pa);
      const amStr = url.searchParams.get('am');
      const amVal = amStr ? Number(amStr) : undefined;
      const tn = (url.searchParams.get('tn') || '').trim() || undefined;
      const mc = (url.searchParams.get('mc') || '').trim();

      return {
        raw,
        presetAmount: amVal && Number.isFinite(amVal) && amVal > 0 ? amVal : undefined,
        presetNote: tn,
        merchant: {
          id: `qr_scan_${Date.now()}`,
          name,
          phone: 'Verified QR',
          upiId: pa,
          initials: makeInitials(name),
          avatarBg: '#5f259f',
          isMerchant: Boolean(mc && mc !== '0000') || /merchant|paytm|bharatpe|q\d+/i.test(pa),
          verifiedName: name,
        },
      };
    } catch {
      return null;
    }
  }

  // 2. Direct UPI ID string (e.g. "shop@ybl" or "9820453671@paytm")
  const upiRegex = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;
  if (upiRegex.test(raw)) {
    const name = prettifyUpiName(raw);
    return {
      raw,
      merchant: {
        id: `qr_upi_${Date.now()}`,
        name,
        phone: 'UPI QR',
        upiId: raw,
        initials: makeInitials(name),
        avatarBg: '#0b8a8f',
        isMerchant: false,
      },
    };
  }

  // 3. Fallback: Embedded UPI URI inside text/URL
  const embeddedMatch = raw.match(/upi:\/\/pay\?[^\s]+/i);
  if (embeddedMatch) {
    return parseScannedQr(embeddedMatch[0]);
  }

  return null;
}

function prettifyUpiName(upiId: string): string {
  const local = upiId.split('@')[0] || 'Merchant';
  const cleaned = local.replace(/[._-]+/g, ' ').trim();
  return cleaned.replace(/\b\w/g, (c) => c.toUpperCase());
}

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'QR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
