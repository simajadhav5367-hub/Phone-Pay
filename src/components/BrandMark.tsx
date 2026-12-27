import { useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import type { BankCode } from '../types/phonepe';

export function PhonePeLogo({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="PhonePe logo"
      className="shrink-0"
    >
      <circle cx="24" cy="24" r="24" fill="#5f259f" />
      <text
        x="24"
        y="33"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="Noto Sans Devanagari, Plus Jakarta Sans, sans-serif"
        fontWeight="700"
        fontSize="27"
      >
        पे
      </text>
    </svg>
  );
}

export function BankEmblem({ code, size = 36 }: { code: BankCode; size?: number }) {
  const palette: Record<BankCode, { bg: string; fg: string; ring: string; label: string }> = {
    HDFC: { bg: '#004c8f', fg: '#ffffff', ring: '#ed232a', label: 'H' },
    SBI: { bg: '#22409a', fg: '#ffffff', ring: '#00b5ef', label: 'S' },
    ICICI: { bg: '#f58220', fg: '#ffffff', ring: '#b02a30', label: 'i' },
    AXIS: { bg: '#97144d', fg: '#ffffff', ring: '#c84b7a', label: 'A' },
  };
  const style = palette[code] ?? palette.HDFC;

  return (
    <div
      style={{
        width: size,
        height: size,
        backgroundColor: style.bg,
        borderColor: style.ring,
      }}
      className="rounded-full flex items-center justify-center text-white font-bold border-2 shrink-0 select-none"
    >
      <span style={{ fontSize: Math.round(size * 0.46) }}>{style.label}</span>
    </div>
  );
}

/**
 * Generates a REAL, ISO/IEC 18004 standards-compliant scannable QR code
 * with High (H - 30%) error correction so phones, GPay, Paytm, PhonePe,
 * and our built-in camera scanner read it reliably even with the center badge.
 */
export function UpiQrMatrix({
  value,
  size = 188,
  canvasId,
}: {
  value: string;
  size?: number;
  canvasId?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Render at 2x resolution for ultra crisp scanning on Retina/high-DPI screens
    const renderPx = Math.max(240, size * 2);
    QRCode.toCanvas(
      canvas,
      value,
      {
        width: renderPx,
        margin: 2,
        errorCorrectionLevel: 'H',
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
      },
      () => {
        // Rendered cleanly
      }
    );
  }, [value, size]);

  // Keep center emblem compact (<= 17% of width) so level-H ECC scans effortlessly
  const badgeSize = Math.max(24, Math.round(size * 0.165));

  return (
    <div
      style={{ width: size, height: size }}
      className="relative bg-white p-2 rounded-2xl border border-slate-200/90 shadow-sm shrink-0 flex items-center justify-center"
    >
      <canvas
        id={canvasId}
        ref={canvasRef}
        aria-label={`Scannable UPI QR code for ${value}`}
        className="w-full h-full rounded-lg block"
      />
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="bg-white p-[3px] rounded-full shadow-sm">
          <PhonePeLogo size={badgeSize} />
        </div>
      </div>
    </div>
  );
}
