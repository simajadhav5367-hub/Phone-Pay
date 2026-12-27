import { useEffect, useRef } from 'react';
import { Check, Copy, Gift, Share2, Volume2, X } from 'lucide-react';
import { formatFullDate, formatINR } from '../data/initialData';
import type { RewardCard, Transaction } from '../types/phonepe';
import { usePhonePe } from '../context/PhonePeContext';
import { playPaymentSuccessSound } from '../utils/sound';

interface ReceiptScreenProps {
  transaction: Transaction;
  unlockedReward?: RewardCard;
  playSound?: boolean;
  onClose: () => void;
  onViewRewards?: () => void;
  onPayAgain?: () => void;
}

export function ReceiptScreen({
  transaction,
  unlockedReward,
  playSound = false,
  onClose,
  onViewRewards,
  onPayAgain,
}: ReceiptScreenProps) {
  const { showToast } = usePhonePe();
  const isCredit = transaction.type === 'credit';
  const soundedRef = useRef(false);

  useEffect(() => {
    if (playSound && !soundedRef.current && transaction.status === 'SUCCESS') {
      soundedRef.current = true;
      playPaymentSuccessSound(transaction.amount, transaction.title, isCredit);
    }
  }, [playSound, transaction.amount, transaction.title, transaction.status, isCredit]);

  const copyUtr = async () => {
    try {
      await navigator.clipboard.writeText(transaction.utr);
      showToast('UTR copied to clipboard');
    } catch {
      showToast(`UTR: ${transaction.utr}`);
    }
  };

  const shareReceipt = async () => {
    const text = `PhonePe UPI Receipt\n${isCredit ? 'Received from' : 'Paid to'}: ${transaction.title}\nAmount: ${formatINR(transaction.amount)}\nUTR: ${transaction.utr}\nDate: ${formatFullDate(transaction.timestamp)}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'PhonePe Receipt', text });
        return;
      } catch {
        // User canceled share
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast('Receipt summary copied');
    } catch {
      showToast('Receipt ready to share');
    }
  };

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/50 backdrop-blur-[2px] animate-fade-in">
      <div className="w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-md bg-[#f3f1f6] sm:rounded-3xl overflow-hidden shadow-2xl flex flex-col animate-slide-up">
        {/* Authentic Emerald Success Header */}
        <div
          className={`${
            isCredit ? 'bg-[#0b8a8f]' : 'bg-[#1ca85c]'
          } text-white px-5 pt-7 pb-8 flex flex-col items-center text-center relative`}
        >
          <button
            onClick={onClose}
            aria-label="Close receipt"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>

          <button
            data-custom-sound="true"
            onClick={() => playPaymentSuccessSound(transaction.amount, transaction.title, isCredit)}
            aria-label="Replay payment sound"
            className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
          >
            <Volume2 className="w-4 h-4" />
          </button>

          <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center shadow-lg animate-scale-pop mb-4">
            <Check
              className={`w-9 h-9 ${isCredit ? 'text-[#0b8a8f]' : 'text-[#1ca85c]'}`}
              strokeWidth={3.2}
            />
          </div>

          <h2 className="text-lg font-bold tracking-tight">
            {transaction.status === 'SUCCESS'
              ? isCredit
                ? 'Money Received'
                : `Payment of ${formatINR(transaction.amount)} successful`
              : transaction.status}
          </h2>
          <p className="text-xs text-white/90 mt-1">
            {formatFullDate(transaction.timestamp)}
          </p>
        </div>

        {/* Scrollable Details Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {/* Primary Receipt Card */}
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200/60">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="min-w-0">
                <p className="text-xs text-slate-500 font-medium">
                  {isCredit ? 'Received from' : 'Paid to'}
                </p>
                <p className="text-base font-bold text-[#1c1626] mt-0.5 truncate">
                  {transaction.title}
                </p>
                <p className="text-xs text-slate-500 font-mono truncate mt-0.5">
                  {transaction.upiId}
                </p>
              </div>
              <p className="text-2xl font-bold text-[#1c1626] tabular-nums shrink-0">
                {formatINR(transaction.amount)}
              </p>
            </div>

            <div className="pt-3 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 text-xs">
                  {isCredit ? 'Credited to' : 'Debited from'}
                </span>
                <span className="font-semibold text-[#1c1626] text-xs">
                  {transaction.paidFrom}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 text-xs">UTR / Reference No.</span>
                <button
                  onClick={copyUtr}
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#5f259f] hover:underline"
                >
                  {transaction.utr}
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>

              {transaction.note && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 text-xs">Message</span>
                  <span className="text-xs font-medium text-[#1c1626] truncate max-w-[190px]">
                    {transaction.note}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 text-xs">Status</span>
                <span className="text-xs font-semibold text-[#1ca85c]">Completed</span>
              </div>
            </div>
          </div>

          {/* Unlocked Scratch Card Banner */}
          {unlockedReward && (
            <button
              onClick={() => {
                onClose();
                onViewRewards?.();
              }}
              className="w-full text-left bg-[#efe8f8] hover:bg-[#e5daf5] transition-colors rounded-2xl p-4 flex items-center justify-between gap-3 border border-[#5f259f]/15"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#5f259f] text-white flex items-center justify-center shrink-0">
                  <Gift className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#3f1670]">
                    You won a scratch card!
                  </p>
                  <p className="text-xs text-[#5f259f] truncate">
                    Tap to reveal your instant cashback reward
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-[#5f259f] whitespace-nowrap shrink-0">
                Scratch →
              </span>
            </button>
          )}

          {/* Action Row */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={shareReceipt}
              className="h-11 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#1c1626] hover:bg-slate-50 flex items-center justify-center gap-2 transition-colors"
            >
              <Share2 className="w-4 h-4 text-[#5f259f]" />
              Share Receipt
            </button>
            {onPayAgain ? (
              <button
                onClick={onPayAgain}
                className="h-11 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#1c1626] hover:bg-slate-50 flex items-center justify-center gap-2 transition-colors"
              >
                Pay Again
              </button>
            ) : (
              <button
                onClick={copyUtr}
                className="h-11 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#1c1626] hover:bg-slate-50 flex items-center justify-center gap-2 transition-colors"
              >
                <Copy className="w-4 h-4 text-[#5f259f]" />
                Copy UTR
              </button>
            )}
          </div>
        </div>

        {/* Sticky Done CTA */}
        <div className="p-4 bg-white border-t border-slate-200/80 pb-safe">
          <button
            onClick={onClose}
            className="w-full h-12 rounded-xl bg-[#5f259f] hover:bg-[#4e1d85] text-white font-semibold text-sm transition-colors active:scale-[0.99]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
