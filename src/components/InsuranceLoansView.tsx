import { useState } from 'react';
import { Bike, Car, HeartPulse, Shield, Umbrella } from 'lucide-react';
import { usePhonePe } from '../context/PhonePeContext';
import { APP_IMAGES, formatINR } from '../data/initialData';
import type { PaymentIntent } from '../types/phonepe';

interface InsuranceLoansViewProps {
  onStartPayment: (intent: PaymentIntent) => void;
}

const POLICIES = [
  {
    id: 'pol_bike',
    title: 'Bike Insurance',
    price: 538,
    note: 'Starting ₹538/yr · Zero paperwork',
    icon: Bike,
    color: 'text-[#5f259f] bg-[#efe8f8]',
  },
  {
    id: 'pol_car',
    title: 'Car Insurance',
    price: 2094,
    note: 'Up to 80% off · 6,000+ cashless garages',
    icon: Car,
    color: 'text-[#0b8a8f] bg-[#e6f5f5]',
  },
  {
    id: 'pol_health',
    title: 'Health Insurance',
    price: 499,
    note: '₹10 Lakh cover · Cashless hospitalisation',
    icon: HeartPulse,
    color: 'text-rose-600 bg-rose-50',
  },
  {
    id: 'pol_life',
    title: 'Term Life Cover',
    price: 650,
    note: '₹1 Crore cover starting ₹650/month',
    icon: Umbrella,
    color: 'text-indigo-700 bg-indigo-50',
  },
];

export function InsuranceLoansView({ onStartPayment }: InsuranceLoansViewProps) {
  const { primaryAccount } = usePhonePe();
  const [loanAmount, setLoanAmount] = useState(150000);
  const [months, setMonths] = useState(24);
  const annualRate = 0.135;
  const r = annualRate / 12;
  const emi = Math.round(
    (loanAmount * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1)
  );

  return (
    <div className="space-y-5">
      {/* Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-[#1e1b4b] text-white min-h-[176px] flex items-center">
        <img
          src={APP_IMAGES.bannerInsurance}
          alt="Car and bike insurance coverage"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#141236]/95 via-[#1c1847]/70 to-transparent" />
        <div className="relative z-10 p-6 max-w-md space-y-1.5">
          <p className="text-xs font-medium text-purple-200 inline-flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" />
            PhonePe Insurance Broking
          </p>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            Instant protection in 2 minutes
          </h1>
          <p className="text-xs text-white/85">
            Compare top Indian insurers and pay securely via UPI.
          </p>
        </div>
      </div>

      {/* Policies Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {POLICIES.map((p) => {
          const Icon = p.icon;
          return (
            <div
              key={p.id}
              className="bg-white rounded-2xl border border-slate-200/70 p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${p.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#1c1626] truncate">{p.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">{p.note}</p>
                </div>
              </div>
              <button
                onClick={() =>
                  onStartPayment({
                    recipientName: `PhonePe ${p.title}`,
                    upiId: 'insurance@phonepe',
                    amount: p.price,
                    subtitle: 'Instant digital policy premium',
                    category: 'bill',
                    sourceId: primaryAccount.id,
                  })
                }
                className="px-3.5 h-9 rounded-lg bg-[#efe8f8] hover:bg-[#5f259f] text-[#5f259f] hover:text-white text-xs font-semibold transition-colors shrink-0"
              >
                {formatINR(p.price)}
              </button>
            </div>
          );
        })}
      </div>

      {/* Instant Personal Loan EMI Calculator */}
      <div className="bg-white rounded-2xl border border-slate-200/70 p-5 space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#1c1626]">Personal Loan EMI Estimator</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Indicative rate 13.5% p.a. · Flexible 6–48 months tenure
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-xl font-bold text-[#5f259f] tabular-nums">{formatINR(emi)}</p>
            <p className="text-[11px] text-slate-500">Monthly EMI</p>
          </div>
        </div>

        <div className="space-y-3 pt-1">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-600 font-medium">Loan Amount</span>
              <span className="font-bold text-[#1c1626] tabular-nums">{formatINR(loanAmount)}</span>
            </div>
            <input
              type="range"
              min="25000"
              max="500000"
              step="5000"
              value={loanAmount}
              onChange={(e) => setLoanAmount(Number(e.target.value))}
              className="w-full accent-[#5f259f]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-600 font-medium">Repayment Tenure</span>
              <span className="font-bold text-[#1c1626] tabular-nums">{months} months</span>
            </div>
            <input
              type="range"
              min="6"
              max="48"
              step="6"
              value={months}
              onChange={(e) => setMonths(Number(e.target.value))}
              className="w-full accent-[#5f259f]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
