import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  Gift,
  Receipt,
  Search,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { usePhonePe } from '../context/PhonePeContext';
import { formatINR, formatRelativeTime } from '../data/initialData';
import type { Transaction, TransactionCategory } from '../types/phonepe';

interface HistoryViewProps {
  onSelectTransaction: (txn: Transaction) => void;
}

export function HistoryView({ onSelectTransaction }: HistoryViewProps) {
  const { transactions } = usePhonePe();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'debit' | 'credit' | 'bills'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      if (filter === 'debit' && t.type !== 'debit') return false;
      if (filter === 'credit' && t.type !== 'credit') return false;
      if (filter === 'bills' && !['recharge', 'bill'].includes(t.category)) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        t.upiId.toLowerCase().includes(q) ||
        t.utr.includes(q)
      );
    });
  }, [transactions, search, filter]);

  const totals = useMemo(() => {
    let sent = 0;
    let received = 0;
    for (const t of transactions) {
      if (t.type === 'debit') sent += t.amount;
      else received += t.amount;
    }
    return { sent, received };
  }, [transactions]);

  const renderCategoryIcon = (cat: TransactionCategory, type: 'debit' | 'credit') => {
    if (cat === 'recharge') return <Smartphone className="w-4 h-4 text-[#5f259f]" />;
    if (cat === 'bill') return <Receipt className="w-4 h-4 text-amber-600" />;
    if (cat === 'cashback') return <Gift className="w-4 h-4 text-[#1ca85c]" />;
    if (cat === 'gold') return <Coins className="w-4 h-4 text-amber-700" />;
    if (cat === 'wallet') return <Wallet className="w-4 h-4 text-[#0b8a8f]" />;
    return type === 'credit' ? (
      <ArrowDownLeft className="w-4 h-4 text-[#1ca85c]" />
    ) : (
      <ArrowUpRight className="w-4 h-4 text-[#5f259f]" />
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1c1626] tracking-tight">Transaction History</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {transactions.length} transactions recorded · Tap any row for receipt & UTR
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <div>
            <span className="text-slate-500">Total Paid</span>
            <p className="font-bold text-[#1c1626] tabular-nums">{formatINR(totals.sent)}</p>
          </div>
          <div className="w-px h-7 bg-slate-200" />
          <div>
            <span className="text-slate-500">Total Received</span>
            <p className="font-bold text-[#1ca85c] tabular-nums">{formatINR(totals.received)}</p>
          </div>
        </div>
      </div>

      {/* Search & Segmented Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/70 p-3 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, mobile, UPI ID or UTR"
            className="w-full h-10 pl-10 pr-3 rounded-xl bg-[#f3f1f6] text-sm focus:outline-none focus:ring-2 focus:ring-[#5f259f]/30"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'debit', label: 'Paid' },
              { id: 'credit', label: 'Received' },
              { id: 'bills', label: 'Recharges & Bills' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                filter === f.id
                  ? 'bg-[#5f259f] text-white'
                  : 'bg-[#f3f1f6] text-slate-600 hover:text-slate-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Transactions List */}
      <div className="bg-white rounded-2xl border border-slate-200/70 overflow-hidden divide-y divide-slate-100">
        {filtered.map((txn) => {
          const isCredit = txn.type === 'credit';
          return (
            <button
              key={txn.id}
              onClick={() => onSelectTransaction(txn)}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#faf8fc] transition-colors text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isCredit ? 'bg-emerald-50' : 'bg-[#efe8f8]/70'
                  }`}
                >
                  {renderCategoryIcon(txn.category, txn.type)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1c1626] truncate">{txn.title}</p>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {formatRelativeTime(txn.timestamp)} · {txn.paidFrom}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p
                  className={`text-sm font-bold tabular-nums ${
                    isCredit ? 'text-[#1ca85c]' : 'text-[#1c1626]'
                  }`}
                >
                  {isCredit ? '+' : ''}
                  {formatINR(txn.amount)}
                </p>
                <p className="text-[11px] text-slate-400">
                  {isCredit ? 'Credited' : 'Debited'}
                </p>
              </div>
            </button>
          );
        })}

        {filtered.length === 0 && (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-[#1c1626]">No transactions found</p>
            <p className="text-xs text-slate-500 mt-1">
              Try clearing your search or switching category filters.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
