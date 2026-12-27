import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, X } from 'lucide-react';
import { usePhonePe } from '../context/PhonePeContext';
import { BILLERS, formatINR, RECHARGE_PLANS } from '../data/initialData';
import type { BillerId, PaymentIntent } from '../types/phonepe';
import { BankEmblem } from './BrandMark';

interface RechargeBillSheetProps {
  billerId: BillerId;
  onClose: () => void;
  onStartPayment: (intent: PaymentIntent) => void;
}

export function RechargeBillSheet({
  billerId,
  onClose,
  onStartPayment,
}: RechargeBillSheetProps) {
  const { primaryAccount, accounts } = usePhonePe();
  const biller = BILLERS.find((b) => b.id === billerId) ?? BILLERS[0];

  const [provider, setProvider] = useState(biller.providers[0]);
  const [accountRef, setAccountRef] = useState(
    biller.id === 'mobile' ? '9820453671' : ''
  );
  const [planTab, setPlanTab] = useState<'Popular' | 'Unlimited' | 'Data' | 'Annual'>('Popular');
  const [fetchedBill, setFetchedBill] = useState(false);
  const [customAmount, setCustomAmount] = useState(String(biller.sampleBillAmount));
  const [sourceId, setSourceId] = useState(primaryAccount.id);
  const [error, setError] = useState<string | null>(null);

  const plans = RECHARGE_PLANS.filter((p) => {
    const matchOp = p.operator === provider || !RECHARGE_PLANS.some((x) => x.operator === provider);
    return matchOp && (planTab === 'Popular' ? true : p.category === planTab);
  });

  const handleFetchBill = () => {
    setError(null);
    if (accountRef.trim().length < 4) {
      setError(`Please enter a valid ${biller.inputLabel.toLowerCase()}.`);
      return;
    }
    setFetchedBill(true);
  };

  const payAmount = (amount: number, subtitle: string) => {
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter a valid bill amount.');
      return;
    }
    onStartPayment({
      recipientName: `${provider}`,
      upiId: `${provider.toLowerCase().replace(/\s+/g, '')}.bbps@ybl`,
      amount,
      subtitle,
      note: accountRef ? `${biller.inputLabel}: ${accountRef}` : undefined,
      category: biller.id === 'mobile' ? 'recharge' : 'bill',
      sourceId,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] animate-fade-in">
      <div className="w-full sm:max-w-lg max-h-[92dvh] bg-[#f3f1f6] sm:rounded-3xl overflow-hidden shadow-2xl flex flex-col animate-slide-up">
        {/* Header */}
        <div className="bg-[#5f259f] text-white px-4 py-3.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={onClose}
              aria-label="Back"
              className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-base font-bold truncate">{biller.label}</h2>
              <p className="text-[11px] text-white/80">Bharat Bill Payment System</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Provider & Ref Input */}
          <div className="bg-white rounded-2xl border border-slate-200/70 p-4 space-y-3">
            <label className="block">
              <span className="text-xs font-semibold text-slate-600">Select Operator / Biller</span>
              <select
                value={provider}
                onChange={(e) => {
                  setProvider(e.target.value);
                  setFetchedBill(false);
                }}
                className="mt-1.5 w-full h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-[#5f259f]/30"
              >
                {biller.providers.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-600">{biller.inputLabel}</span>
              <input
                type="text"
                value={accountRef}
                onChange={(e) => {
                  setAccountRef(e.target.value);
                  setFetchedBill(false);
                  setError(null);
                }}
                placeholder={biller.placeholder}
                className="mt-1.5 w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#5f259f]/30"
              />
            </label>

            {biller.id !== 'mobile' && !fetchedBill && (
              <button
                type="button"
                onClick={handleFetchBill}
                className="w-full h-11 rounded-xl bg-[#5f259f] hover:bg-[#4e1d85] text-white text-sm font-semibold transition-colors"
              >
                Fetch Bill
              </button>
            )}

            {error && <p className="text-xs font-medium text-red-600">{error}</p>}
          </div>

          {/* MOBILE RECHARGE PLANS */}
          {biller.id === 'mobile' && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {(['Popular', 'Unlimited', 'Data', 'Annual'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setPlanTab(tab)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      planTab === tab
                        ? 'bg-[#5f259f] text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                {plans.map((plan) => (
                  <div
                    key={plan.id}
                    className="bg-white rounded-2xl border border-slate-200/70 p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2.5">
                        <span className="text-lg font-bold text-[#1c1626] tabular-nums">
                          {formatINR(plan.price)}
                        </span>
                        <span className="text-xs font-semibold text-[#5f259f]">{plan.data}</span>
                        <span className="text-xs text-slate-500">· {plan.validity}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{plan.benefits}</p>
                    </div>
                    <button
                      onClick={() =>
                        payAmount(
                          plan.price,
                          `${provider} ${accountRef || 'Mobile'} · ${plan.validity}`
                        )
                      }
                      className="px-4 h-9 rounded-lg bg-[#efe8f8] hover:bg-[#5f259f] text-[#5f259f] hover:text-white text-xs font-bold transition-colors shrink-0"
                    >
                      Recharge
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* FETCHED BILL DETAILS */}
          {biller.id !== 'mobile' && fetchedBill && (
            <div className="bg-white rounded-2xl border border-slate-200/70 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-700 text-xs font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  Bill Fetched Successfully
                </div>
                <span className="text-xs text-slate-500">Due in 4 days</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs border-y border-slate-100 py-3">
                <div>
                  <p className="text-slate-500">Customer Name</p>
                  <p className="font-semibold text-[#1c1626] mt-0.5">{biller.sampleName}</p>
                </div>
                <div>
                  <p className="text-slate-500">{biller.inputLabel}</p>
                  <p className="font-mono font-semibold text-[#1c1626] mt-0.5 truncate">
                    {accountRef}
                  </p>
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-slate-600">Amount Payable (₹)</span>
                <input
                  type="number"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  className="mt-1.5 w-full h-12 rounded-xl border-2 border-[#5f259f] px-3.5 text-xl font-bold text-[#1c1626] tabular-nums focus:outline-none"
                />
              </label>

              <div>
                <p className="text-xs font-semibold text-slate-600 mb-2">Debit From</p>
                <div className="space-y-2">
                  {accounts.slice(0, 2).map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => setSourceId(acc.id)}
                      className={`w-full p-2.5 rounded-xl border flex items-center justify-between ${
                        sourceId === acc.id
                          ? 'border-[#5f259f] bg-[#efe8f8]/50'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <BankEmblem code={acc.bankCode} size={28} />
                        <span className="text-xs font-semibold text-[#1c1626]">
                          {acc.shortName} Bank ••{acc.accountLast4}
                        </span>
                      </div>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {formatINR(acc.balance)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() =>
                  payAmount(
                    Number(customAmount),
                    `${biller.label} · ${accountRef}`
                  )
                }
                className="w-full h-12 rounded-xl bg-[#5f259f] hover:bg-[#4e1d85] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                Pay Bill {formatINR(Number(customAmount) || 0)}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
