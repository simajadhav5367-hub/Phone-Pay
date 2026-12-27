import { useState } from 'react';
import { ArrowRight, Coins, ShieldCheck, TrendingUp } from 'lucide-react';
import { usePhonePe } from '../context/PhonePeContext';
import { APP_IMAGES, formatINR, GOLD_RATE_PER_GRAM } from '../data/initialData';
import type { PaymentIntent } from '../types/phonepe';

interface WealthViewProps {
  onStartPayment: (intent: PaymentIntent) => void;
}

const MUTUAL_FUNDS = [
  {
    name: 'Parag Parikh Flexi Cap Fund',
    category: 'Equity · Large & Flexi Cap',
    cagr: '21.4%',
    minSip: 1000,
    rating: 'Direct Growth',
  },
  {
    name: 'SBI Nifty 50 Index Fund',
    category: 'Index · Low Expense Ratio',
    cagr: '15.8%',
    minSip: 500,
    rating: 'Direct Growth',
  },
  {
    name: 'HDFC Mid-Cap Opportunities',
    category: 'Equity · Mid Cap',
    cagr: '26.2%',
    minSip: 500,
    rating: 'Direct Growth',
  },
  {
    name: 'ICICI Prudential Liquid Fund',
    category: 'Debt · Instant Redemption',
    cagr: '7.1%',
    minSip: 100,
    rating: 'Low Risk',
  },
];

export function WealthView({ onStartPayment }: WealthViewProps) {
  const { primaryAccount, goldGrams, sellGold, showToast } = usePhonePe();
  const [goldMode, setGoldMode] = useState<'buy' | 'sell'>('buy');
  const [inrStr, setInrStr] = useState('500');

  const goldValue = goldGrams * GOLD_RATE_PER_GRAM;
  const amountNum = Number(inrStr);
  const estGrams = Number.isFinite(amountNum) && amountNum > 0 ? amountNum / GOLD_RATE_PER_GRAM : 0;

  const handleGoldAction = () => {
    if (!Number.isFinite(amountNum) || amountNum < 10) {
      showToast('Minimum gold transaction is ₹10');
      return;
    }
    if (goldMode === 'buy') {
      onStartPayment({
        recipientName: 'MMTC-PAMP 24K Gold',
        upiId: 'mmtcgold@phonepe',
        amount: amountNum,
        subtitle: `Buy ${estGrams.toFixed(4)} g · 99.99% pure`,
        category: 'gold',
        sourceId: primaryAccount.id,
        goldGrams: estGrams,
      });
    } else {
      const res = sellGold(estGrams, amountNum);
      if (res.ok) {
        showToast(`Sold ${estGrams.toFixed(4)} g gold · ${formatINR(amountNum)} credited`);
      } else {
        showToast(res.error || 'Unable to sell gold');
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-[#2b1031] text-white min-h-[176px] flex items-center">
        <img
          src={APP_IMAGES.bannerGold}
          alt="24K pure digital gold"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1f0b24]/95 via-[#2a1030]/75 to-transparent" />
        <div className="relative z-10 p-6 max-w-md space-y-1.5">
          <p className="text-xs font-medium text-amber-300">24K 99.99% Pure Digital Gold</p>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            Your Vault: {goldGrams.toFixed(3)} g
          </h1>
          <p className="text-sm text-white/90 tabular-nums">
            Current value {formatINR(goldValue, true)} · Live rate {formatINR(GOLD_RATE_PER_GRAM, true)}/g
          </p>
        </div>
      </div>

      {/* Buy / Sell Card */}
      <div className="bg-white rounded-2xl border border-slate-200/70 p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#1c1626]">Trade Digital Gold</h2>
              <p className="text-xs text-slate-500">Insured vault storage · Zero making charges</p>
            </div>
          </div>

          <div className="flex bg-[#f3f1f6] p-1 rounded-xl shrink-0">
            <button
              onClick={() => setGoldMode('buy')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                goldMode === 'buy' ? 'bg-white text-[#5f259f] shadow-sm' : 'text-slate-600'
              }`}
            >
              Buy
            </button>
            <button
              onClick={() => setGoldMode('sell')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                goldMode === 'sell' ? 'bg-white text-[#5f259f] shadow-sm' : 'text-slate-600'
              }`}
            >
              Sell
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="flex-1">
            <label className="text-xs font-semibold text-slate-600">Amount in INR (₹)</label>
            <input
              type="number"
              min="10"
              value={inrStr}
              onChange={(e) => setInrStr(e.target.value)}
              className="mt-1.5 w-full h-12 rounded-xl border-2 border-[#5f259f] px-3.5 text-xl font-bold text-[#1c1626] tabular-nums focus:outline-none"
            />
          </div>
          <div className="sm:w-44 h-12 rounded-xl bg-[#faf8fc] border border-slate-200 px-3.5 flex flex-col justify-center">
            <span className="text-[10px] text-slate-500">Estimated weight</span>
            <span className="text-sm font-bold text-[#1c1626] tabular-nums">
              {estGrams.toFixed(4)} g
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[100, 500, 1000, 2500].map((amt) => (
            <button
              key={amt}
              onClick={() => setInrStr(String(amt))}
              className="px-3 py-1.5 rounded-lg bg-[#efe8f8] hover:bg-[#e4d7f5] text-xs font-semibold text-[#5f259f] tabular-nums"
            >
              {formatINR(amt)}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <span className="text-xs text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            MMTC-PAMP Certified
          </span>
          <button
            onClick={handleGoldAction}
            className="h-11 px-6 rounded-xl bg-[#5f259f] hover:bg-[#4e1d85] text-white text-xs font-semibold flex items-center gap-2 transition-colors"
          >
            {goldMode === 'buy' ? 'Buy Gold via UPI' : 'Sell to Bank'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mutual Funds SIP */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#1c1626]">Popular Mutual Funds (SIP)</h2>
          <span className="text-xs text-slate-500">3Y annualised returns</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {MUTUAL_FUNDS.map((fund) => (
            <div
              key={fund.name}
              className="bg-white rounded-2xl border border-slate-200/70 p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#1c1626] truncate">{fund.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{fund.category}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-[#1ca85c] tabular-nums flex items-center gap-1 justify-end">
                    <TrendingUp className="w-3.5 h-3.5" />
                    {fund.cagr}
                  </p>
                  <p className="text-[11px] text-slate-400">3Y p.a.</p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-500 tabular-nums">
                  Min SIP {formatINR(fund.minSip)}/mo
                </span>
                <button
                  onClick={() =>
                    onStartPayment({
                      recipientName: fund.name,
                      upiId: 'mutualfunds@phonepe',
                      amount: fund.minSip,
                      subtitle: `First SIP installment · ${fund.rating}`,
                      category: 'bill',
                      sourceId: primaryAccount.id,
                    })
                  }
                  className="px-3.5 h-8 rounded-lg bg-[#efe8f8] hover:bg-[#5f259f] text-[#5f259f] hover:text-white text-xs font-semibold transition-colors"
                >
                  Start SIP
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
