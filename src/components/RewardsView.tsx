import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Copy, Gift, TicketPercent } from 'lucide-react';
import { usePhonePe } from '../context/PhonePeContext';
import { formatINR } from '../data/initialData';
import type { RewardCard } from '../types/phonepe';

function ScratchCardItem({
  card,
  onReveal,
}: {
  card: RewardCard;
  onReveal: (id: string) => void;
}) {
  const { showToast } = usePhonePe();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const coverStyles = {
    purple: ['#5f259f', '#7c3aed'],
    teal: ['#0b8a8f', '#14b8a6'],
    amber: ['#b45309', '#d97706'],
  }[card.accent];

  useEffect(() => {
    if (card.scratched) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, coverStyles[0]);
    grad.addColorStop(1, coverStyles[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle geometric motif
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(w * 0.85, h * 0.2, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w * 0.15, h * 0.85, 36, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 15px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Scratch to reveal', w / 2, h / 2 - 4);
    ctx.font = '500 12px Plus Jakarta Sans, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(card.partner, w / 2, h / 2 + 18);
  }, [card.scratched, card.partner, coverStyles]);

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || card.scratched) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fill();

    // Auto-reveal once ~35% scratched
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    for (let i = 3; i < img.length; i += 32) {
      if (img[i] === 0) cleared++;
    }
    const totalSampled = img.length / 32;
    if (cleared / totalSampled > 0.35) {
      onReveal(card.id);
    }
  };

  return (
    <div className="relative rounded-2xl overflow-hidden bg-white border border-slate-200/80 shadow-sm h-48 select-none">
      {/* Revealed reward face */}
      <div className="absolute inset-0 p-4 flex flex-col items-center justify-center text-center">
        <div
          className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-2.5 ${
            card.amount > 0 ? 'bg-emerald-50 text-[#1ca85c]' : 'bg-[#efe8f8] text-[#5f259f]'
          }`}
        >
          {card.amount > 0 ? <Gift className="w-5 h-5" /> : <TicketPercent className="w-5 h-5" />}
        </div>
        <p className="text-lg font-bold text-[#1c1626] tabular-nums">{card.title}</p>
        <p className="text-xs text-slate-500 mt-1 max-w-[180px] leading-snug">
          {card.description}
        </p>

        {card.couponCode ? (
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(card.couponCode!);
              } catch {
                // ignore
              }
              showToast(`Code ${card.couponCode} copied`);
            }}
            className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#efe8f8] text-xs font-mono font-semibold text-[#5f259f]"
          >
            {card.couponCode}
            <Copy className="w-3 h-3" />
          </button>
        ) : (
          <div className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-[#1ca85c]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {card.expiryText}
          </div>
        )}
      </div>

      {/* Scratch Foil Canvas */}
      {!card.scratched && (
        <>
          <canvas
            ref={canvasRef}
            width={300}
            height={200}
            onPointerDown={(e) => {
              setDragging(true);
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!dragging) return;
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => setDragging(false)}
            onPointerLeave={() => setDragging(false)}
            className="absolute inset-0 w-full h-full touch-none cursor-grab active:cursor-grabbing"
          />
          <button
            type="button"
            onClick={() => onReveal(card.id)}
            className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-black/25 hover:bg-black/40 text-[11px] font-semibold text-white backdrop-blur-sm transition-colors"
          >
            Tap to open
          </button>
        </>
      )}
    </div>
  );
}

export function RewardsView() {
  const { rewards, totalCashback, walletBalance, scratchReward, showToast } = usePhonePe();
  const unscratchedCount = rewards.filter((r) => !r.scratched).length;

  const handleReveal = (id: string) => {
    const res = scratchReward(id);
    if (res) {
      if (res.amount > 0) {
        showToast(`${formatINR(res.amount)} cashback credited to PhonePe Wallet!`);
      } else {
        showToast(`Unlocked ${res.title} coupon`);
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* Cashback Summary Banner */}
      <div className="bg-[#5f259f] text-white rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-white/80">Total Cashback Earned</p>
          <p className="text-3xl font-bold mt-1 tabular-nums">{formatINR(totalCashback)}</p>
          <p className="text-xs text-white/75 mt-1">
            {unscratchedCount} scratch {unscratchedCount === 1 ? 'card' : 'cards'} waiting to be revealed
          </p>
        </div>
        <div className="bg-white/12 rounded-2xl px-4 py-3 border border-white/15 shrink-0">
          <p className="text-[11px] text-white/75">PhonePe Wallet Balance</p>
          <p className="text-lg font-bold tabular-nums mt-0.5">{formatINR(walletBalance, true)}</p>
        </div>
      </div>

      {/* Scratch Cards Grid */}
      <div>
        <h2 className="text-sm font-bold text-[#1c1626] mb-3">My Rewards & Scratch Cards</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {rewards.map((card) => (
            <ScratchCardItem key={card.id} card={card} onReveal={handleReveal} />
          ))}
        </div>
      </div>
    </div>
  );
}
