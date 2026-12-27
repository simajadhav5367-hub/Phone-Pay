import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Search,
  Smartphone,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { usePhonePe } from '../context/PhonePeContext';
import { formatINR } from '../data/initialData';
import type { Contact, PaymentIntent } from '../types/phonepe';
import { BankEmblem } from './BrandMark';

export type SendMoneyMode = 'mobile' | 'bank' | 'self' | 'balance';

interface SendMoneySheetProps {
  mode: SendMoneyMode;
  preselectedContact?: Contact | null;
  presetAmount?: number;
  presetNote?: string;
  onClose: () => void;
  onStartPayment: (intent: PaymentIntent) => void;
  onCheckBalance: (accountId: string) => void;
  revealedBalanceAccountId?: string | null;
}

const QUICK_AMOUNTS = [100, 500, 1000, 2000];

export function SendMoneySheet({
  mode,
  preselectedContact,
  presetAmount,
  presetNote,
  onClose,
  onStartPayment,
  onCheckBalance,
  revealedBalanceAccountId,
}: SendMoneySheetProps) {
  const { userAccount, accounts, primaryAccount, contacts, upiLiteBalance, walletBalance } = usePhonePe();

  const [query, setQuery] = useState('');
  const [selectedContact, setSelectedContact] = useState<Contact | null>(preselectedContact ?? null);

  // Bank / UPI ID manual entry
  const [bankSubTab, setBankSubTab] = useState<'upi' | 'bank'>('upi');
  const [upiInput, setUpiInput] = useState('');
  const [upiName, setUpiName] = useState('');
  const [accNum, setAccNum] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [holderName, setHolderName] = useState('');

  // Self transfer
  const [selfFromId, setSelfFromId] = useState(primaryAccount.id);
  const [selfToId, setSelfToId] = useState(
    accounts.find((a) => a.id !== primaryAccount.id)?.id ?? primaryAccount.id
  );

  // Shared payment amount step
  const [amountStr, setAmountStr] = useState(
    presetAmount && presetAmount > 0 ? String(presetAmount) : ''
  );
  const [note, setNote] = useState(presetNote ?? '');
  const [sourceId, setSourceId] = useState<string>(primaryAccount.id);
  const [formError, setFormError] = useState<string | null>(null);

  const numericAmount = Number(amountStr);

  const filteredContacts = contacts.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.upiId.toLowerCase().includes(q)
    );
  });

  const handlePaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFormError('Enter an amount greater than ₹0.');
      return;
    }

    if (mode === 'self') {
      if (selfFromId === selfToId) {
        setFormError('Please select two different bank accounts.');
        return;
      }
      const targetAcc = accounts.find((a) => a.id === selfToId)!;
      onStartPayment({
        recipientName: `${targetAcc.bankName} ••${targetAcc.accountLast4}`,
        upiId: targetAcc.upiHandle,
        amount: numericAmount,
        note: note || 'Self transfer',
        category: 'self',
        subtitle: 'Transfer between own accounts',
        sourceId: selfFromId,
        targetAccountId: selfToId,
      });
      return;
    }

    if (selectedContact) {
      onStartPayment({
        recipientName: selectedContact.name,
        upiId: selectedContact.upiId,
        amount: numericAmount,
        note,
        category: selectedContact.isMerchant ? 'merchant' : 'transfer',
        subtitle: selectedContact.isMerchant ? 'Paid to merchant' : `Mobile ${selectedContact.phone}`,
        sourceId,
      });
    }
  };

  const handleProceedManual = () => {
    setFormError(null);
    if (bankSubTab === 'upi') {
      const cleaned = upiInput.trim();
      if (!cleaned.includes('@') || cleaned.length < 5) {
        setFormError('Enter a valid UPI ID (e.g. name@ybl or shop@okaxis).');
        return;
      }
      const derivedName = upiName.trim() || cleaned.split('@')[0].replace(/[._]/g, ' ');
      setSelectedContact({
        id: `manual_${Date.now()}`,
        name: derivedName.replace(/\b\w/g, (ch) => ch.toUpperCase()),
        phone: '—',
        upiId: cleaned,
        initials: derivedName.slice(0, 2).toUpperCase(),
        avatarBg: '#5f259f',
      });
    } else {
      if (accNum.replace(/\D/g, '').length < 9) {
        setFormError('Enter a valid bank account number (9–18 digits).');
        return;
      }
      if (ifsc.trim().length < 8) {
        setFormError('Enter a valid IFSC code (e.g. HDFC0001204).');
        return;
      }
      if (!holderName.trim()) {
        setFormError('Enter the account holder name.');
        return;
      }
      const last4 = accNum.replace(/\D/g, '').slice(-4);
      setSelectedContact({
        id: `bank_${Date.now()}`,
        name: holderName.trim(),
        phone: `A/c ••${last4}`,
        upiId: `${last4}.${ifsc.trim().toLowerCase()}@ifsc.npci`,
        initials: holderName.trim().slice(0, 2).toUpperCase(),
        avatarBg: '#004c8f',
      });
    }
  };

  const titleByMode: Record<SendMoneyMode, string> = {
    mobile: selectedContact ? `Pay ${selectedContact.name}` : 'To Mobile Number',
    bank: selectedContact ? `Pay ${selectedContact.name}` : 'To Bank / UPI ID',
    self: 'To Self Account',
    balance: 'Check Bank Balance',
  };

  const renderSourceSelector = (showLiteAndWallet = true) => (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-slate-600">Pay from</p>
      <div className="space-y-2">
        {accounts.map((acc) => {
          const active = sourceId === acc.id;
          return (
            <button
              key={acc.id}
              type="button"
              onClick={() => setSourceId(acc.id)}
              className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border transition-colors text-left ${
                active
                  ? 'border-[#5f259f] bg-[#efe8f8]/60'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <BankEmblem code={acc.bankCode} size={32} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1c1626] truncate">
                    {acc.bankName} ••{acc.accountLast4}
                  </p>
                  <p className="text-xs text-slate-500">
                    {acc.isPrimary ? 'Primary Account' : acc.accountType} · Balance{' '}
                    <span className="tabular-nums font-medium">{formatINR(acc.balance)}</span>
                  </p>
                </div>
              </div>
              <span
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  active ? 'border-[#5f259f]' : 'border-slate-300'
                }`}
              >
                {active && <span className="w-2.5 h-2.5 rounded-full bg-[#5f259f]" />}
              </span>
            </button>
          );
        })}

        {showLiteAndWallet && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSourceId('upi_lite')}
              className={`p-2.5 rounded-xl border text-left transition-colors ${
                sourceId === 'upi_lite'
                  ? 'border-[#5f259f] bg-[#efe8f8]/60'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1c1626]">
                <Zap className="w-3.5 h-3.5 text-[#5f259f]" />
                UPI Lite
              </div>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {formatINR(upiLiteBalance)} · No PIN
              </p>
            </button>
            <button
              type="button"
              onClick={() => setSourceId('wallet')}
              className={`p-2.5 rounded-xl border text-left transition-colors ${
                sourceId === 'wallet'
                  ? 'border-[#5f259f] bg-[#efe8f8]/60'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1c1626]">
                <Wallet className="w-3.5 h-3.5 text-[#0b8a8f]" />
                Wallet
              </div>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {formatINR(walletBalance)}
              </p>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] animate-fade-in">
      <div className="w-full sm:max-w-lg max-h-[92dvh] bg-[#f3f1f6] sm:rounded-3xl overflow-hidden shadow-2xl flex flex-col animate-slide-up">
        {/* Header */}
        <div className="bg-[#5f259f] text-white px-4 py-3.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => {
                if (selectedContact && !preselectedContact) {
                  setSelectedContact(null);
                  setFormError(null);
                } else {
                  onClose();
                }
              }}
              aria-label="Back"
              className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="text-base font-bold truncate">{titleByMode[mode]}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* CHECK BALANCE MODE */}
          {mode === 'balance' && (
            <div className="space-y-3">
              <div className="bg-white rounded-2xl border border-slate-200/70 divide-y divide-slate-100 overflow-hidden">
                <div className="px-4 py-3 bg-[#faf8fc]">
                  <p className="text-xs font-semibold text-slate-600">
                    UPI Bank Accounts linked to +91 {userAccount.phone}
                  </p>
                </div>
                {accounts.map((acc) => {
                  const isRevealed = revealedBalanceAccountId === acc.id;
                  return (
                    <button
                      key={acc.id}
                      onClick={() => onCheckBalance(acc.id)}
                      className="w-full px-4 py-4 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors text-left"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <BankEmblem code={acc.bankCode} size={40} />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#1c1626] truncate">
                            {acc.bankName} - {acc.accountLast4}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {acc.branch} · {acc.accountType}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        {isRevealed ? (
                          <div>
                            <p className="text-base font-bold text-[#1ca85c] tabular-nums">
                              {formatINR(acc.balance, true)}
                            </p>
                            <p className="text-[11px] text-slate-500">Available</p>
                          </div>
                        ) : (
                          <span className="text-xs font-bold text-[#5f259f] whitespace-nowrap">
                            Check Balance →
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Pre-paid balances */}
              <div className="bg-white rounded-2xl border border-slate-200/70 p-4 space-y-3">
                <p className="text-xs font-semibold text-slate-600">Pre-paid UPI & Wallet</p>
                <div className="flex items-center justify-between py-1">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#efe8f8] text-[#5f259f] flex items-center justify-center">
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#1c1626]">UPI Lite</p>
                      <p className="text-xs text-slate-500">Instant PIN-less payments</p>
                    </div>
                  </div>
                  <p className="text-sm font-bold text-[#1c1626] tabular-nums">
                    {formatINR(upiLiteBalance, true)}
                  </p>
                </div>
                <div className="h-px bg-slate-100" />
                <div className="flex items-center justify-between py-1">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#e6f5f5] text-[#0b8a8f] flex items-center justify-center">
                      <Wallet className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#1c1626]">PhonePe Wallet</p>
                      <p className="text-xs text-slate-500">Cashback & quick top-up</p>
                    </div>
                  </div>
                  <p className="text-sm font-bold text-[#1c1626] tabular-nums">
                    {formatINR(walletBalance, true)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SELF TRANSFER MODE */}
          {mode === 'self' && (
            <form onSubmit={handlePaySubmit} className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/70 p-4 space-y-3">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-600">Transfer From</span>
                  <select
                    value={selfFromId}
                    onChange={(e) => setSelfFromId(e.target.value)}
                    className="mt-1.5 w-full h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-[#5f259f]/30"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.bankName} ••{acc.accountLast4} ({formatINR(acc.balance)})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-slate-600">Transfer To</span>
                  <select
                    value={selfToId}
                    onChange={(e) => setSelfToId(e.target.value)}
                    className="mt-1.5 w-full h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-[#5f259f]/30"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.bankName} ••{acc.accountLast4} ({formatINR(acc.balance)})
                      </option>
                    ))}
                  </select>
                </label>

                <div className="pt-2">
                  <label className="text-xs font-semibold text-slate-600">Amount (₹)</label>
                  <div className="mt-1.5 flex items-center gap-2 border-b-2 border-[#5f259f] pb-2">
                    <span className="text-2xl font-bold text-[#1c1626]">₹</span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={amountStr}
                      onChange={(e) => {
                        setAmountStr(e.target.value);
                        setFormError(null);
                      }}
                      placeholder="0"
                      className="w-full text-3xl font-bold text-[#1c1626] tabular-nums focus:outline-none bg-transparent"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {[500, 1000, 2500, 5000].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setAmountStr(String(v))}
                        className="px-3 py-1.5 rounded-lg bg-[#efe8f8] hover:bg-[#e4d7f5] text-xs font-semibold text-[#5f259f] tabular-nums"
                      >
                        +{formatINR(v)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {formError && <p className="text-xs font-medium text-red-600 px-1">{formError}</p>}

              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-[#5f259f] hover:bg-[#4e1d85] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                Transfer Now
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* MOBILE CONTACT PICKER */}
          {mode === 'mobile' && !selectedContact && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Enter name, 10-digit number or UPI ID"
                  className="w-full h-12 pl-10 pr-4 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#5f259f]/30"
                />
              </div>

              {/^\d{10}$/.test(query.trim()) && (
                <button
                  onClick={() =>
                    setSelectedContact({
                      id: `ph_${query.trim()}`,
                      name: `+91 ${query.trim()}`,
                      phone: query.trim(),
                      upiId: `${query.trim()}@ybl`,
                      initials: query.trim().slice(-2),
                      avatarBg: '#5f259f',
                    })
                  }
                  className="w-full bg-white p-3.5 rounded-2xl border border-[#5f259f]/30 flex items-center justify-between gap-3 hover:bg-[#efe8f8]/40 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#5f259f] text-white flex items-center justify-center">
                      <Smartphone className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-bold text-[#1c1626]">New Number: {query.trim()}</p>
                      <p className="text-xs text-slate-500 font-mono">{query.trim()}@ybl</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#5f259f]">Pay →</span>
                </button>
              )}

              <div className="bg-white rounded-2xl border border-slate-200/70 overflow-hidden divide-y divide-slate-100">
                <div className="px-4 py-2.5 bg-[#faf8fc] text-xs font-semibold text-slate-600">
                  Recent Contacts
                </div>
                {filteredContacts.map((contact) => (
                  <button
                    key={contact.id}
                    onClick={() => setSelectedContact(contact)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        style={{ backgroundColor: contact.avatarBg }}
                        className="w-10 h-10 rounded-full text-white font-bold text-xs flex items-center justify-center shrink-0"
                      >
                        {contact.initials}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-semibold text-[#1c1626] truncate">
                            {contact.name}
                          </p>
                          {contact.isMerchant && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#1ca85c] shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-slate-500 truncate">{contact.phone} · {contact.upiId}</p>
                      </div>
                    </div>
                    {contact.lastPaid && (
                      <span className="text-xs font-medium text-slate-500 tabular-nums shrink-0">
                        {contact.lastPaid}
                      </span>
                    )}
                  </button>
                ))}
                {filteredContacts.length === 0 && (
                  <div className="p-6 text-center text-sm text-slate-500">
                    No matching contacts. Type a full 10-digit mobile number to pay directly.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* BANK / UPI ID FORM */}
          {mode === 'bank' && !selectedContact && (
            <div className="bg-white rounded-2xl border border-slate-200/70 p-4 space-y-4">
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setBankSubTab('upi');
                    setFormError(null);
                  }}
                  className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
                    bankSubTab === 'upi'
                      ? 'bg-white text-[#5f259f] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  UPI ID
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBankSubTab('bank');
                    setFormError(null);
                  }}
                  className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
                    bankSubTab === 'bank'
                      ? 'bg-white text-[#5f259f] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Bank Account & IFSC
                </button>
              </div>

              {bankSubTab === 'upi' ? (
                <div className="space-y-3">
                  <label className="block">
                    <span className="text-xs font-semibold text-slate-600">Beneficiary UPI ID</span>
                    <input
                      type="text"
                      value={upiInput}
                      onChange={(e) => setUpiInput(e.target.value)}
                      placeholder="e.g. rohan.k@okhdfcbank"
                      className="mt-1.5 w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#5f259f]/30"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-slate-600">
                      Nickname (optional)
                    </span>
                    <input
                      type="text"
                      value={upiName}
                      onChange={(e) => setUpiName(e.target.value)}
                      placeholder="Receiver's name"
                      className="mt-1.5 w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#5f259f]/30"
                    />
                  </label>
                </div>
              ) : (
                <div className="space-y-3">
                  <label className="block">
                    <span className="text-xs font-semibold text-slate-600">Account Number</span>
                    <input
                      type="text"
                      value={accNum}
                      onChange={(e) => setAccNum(e.target.value)}
                      placeholder="Enter account number"
                      className="mt-1.5 w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#5f259f]/30"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-slate-600">IFSC Code</span>
                    <input
                      type="text"
                      value={ifsc}
                      onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                      placeholder="HDFC0001204"
                      className="mt-1.5 w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#5f259f]/30"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-slate-600">Account Holder Name</span>
                    <input
                      type="text"
                      value={holderName}
                      onChange={(e) => setHolderName(e.target.value)}
                      placeholder="Full name as in bank records"
                      className="mt-1.5 w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#5f259f]/30"
                    />
                  </label>
                </div>
              )}

              {formError && <p className="text-xs font-medium text-red-600">{formError}</p>}

              <button
                type="button"
                onClick={handleProceedManual}
                className="w-full h-12 rounded-xl bg-[#5f259f] hover:bg-[#4e1d85] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Building2 className="w-4 h-4" />
                Verify & Proceed
              </button>
            </div>
          )}

          {/* SELECTED CONTACT AMOUNT ENTRY */}
          {selectedContact && (mode === 'mobile' || mode === 'bank') && (
            <form onSubmit={handlePaySubmit} className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/70 p-4 space-y-4">
                <div className="flex items-center gap-3">
                  <div
                    style={{ backgroundColor: selectedContact.avatarBg }}
                    className="w-12 h-12 rounded-full text-white font-bold text-sm flex items-center justify-center shrink-0"
                  >
                    {selectedContact.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-base font-bold text-[#1c1626] truncate">
                        {selectedContact.name}
                      </p>
                      {selectedContact.isMerchant && (
                        <CheckCircle2 className="w-4 h-4 text-[#1ca85c] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-slate-500 font-mono truncate">
                      {selectedContact.upiId}
                    </p>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">Enter Amount</label>
                  <div className="mt-1.5 flex items-center gap-2 border-b-2 border-[#5f259f] pb-2">
                    <span className="text-3xl font-bold text-[#1c1626]">₹</span>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      autoFocus
                      value={amountStr}
                      onChange={(e) => {
                        setAmountStr(e.target.value);
                        setFormError(null);
                      }}
                      placeholder="0"
                      className="w-full text-4xl font-bold text-[#1c1626] tabular-nums focus:outline-none bg-transparent"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2 mt-3">
                    {QUICK_AMOUNTS.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setAmountStr(String(v))}
                        className="px-3 py-1.5 rounded-lg bg-[#efe8f8] hover:bg-[#e4d7f5] text-xs font-semibold text-[#5f259f] tabular-nums"
                      >
                        {formatINR(v)}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Add a message (optional)"
                  className="w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#5f259f]/30"
                />
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/70 p-4">
                {renderSourceSelector(true)}
              </div>

              {formError && <p className="text-xs font-medium text-red-600 px-1">{formError}</p>}

              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-[#5f259f] hover:bg-[#4e1d85] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                Pay {numericAmount > 0 ? formatINR(numericAmount) : 'Now'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
