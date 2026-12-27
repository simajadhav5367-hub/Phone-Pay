import { Bell, CheckCheck, Gift, HelpCircle, PhoneCall, Receipt, ShieldAlert, X } from 'lucide-react';
import { usePhonePe } from '../context/PhonePeContext';

interface AlertsSheetProps {
  mode: 'alerts' | 'help';
  onClose: () => void;
  onNavigateTab?: (tab: 'rewards' | 'history') => void;
}

export function AlertsSheet({ mode, onClose, onNavigateTab }: AlertsSheetProps) {
  const { notifications, markAllNotificationsRead, markNotificationRead, showToast } = usePhonePe();

  const iconFor = (kind: string) => {
    switch (kind) {
      case 'offer':
        return <Gift className="w-4 h-4 text-[#5f259f]" />;
      case 'bill':
        return <Receipt className="w-4 h-4 text-amber-600" />;
      case 'alert':
        return <ShieldAlert className="w-4 h-4 text-red-600" />;
      default:
        return <Bell className="w-4 h-4 text-[#0b8a8f]" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] animate-fade-in">
      <div className="w-full sm:max-w-md max-h-[85dvh] bg-[#f3f1f6] sm:rounded-3xl overflow-hidden shadow-2xl flex flex-col animate-slide-up">
        <div className="bg-[#5f259f] text-white px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {mode === 'alerts' ? <Bell className="w-5 h-5" /> : <HelpCircle className="w-5 h-5" />}
            <h2 className="text-base font-bold">
              {mode === 'alerts' ? 'Notifications' : 'Help & Support'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {mode === 'alerts' && (
              <button
                onClick={markAllNotificationsRead}
                className="text-xs font-semibold text-white/90 hover:text-white inline-flex items-center gap-1"
              >
                <CheckCheck className="w-4 h-4" />
                Mark all read
              </button>
            )}
            <button
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {mode === 'alerts' ? (
            notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => {
                  markNotificationRead(n.id);
                  if (n.kind === 'offer') {
                    onClose();
                    onNavigateTab?.('rewards');
                  } else if (n.kind === 'payment') {
                    onClose();
                    onNavigateTab?.('history');
                  }
                }}
                className={`w-full text-left p-3.5 rounded-2xl border transition-colors flex items-start gap-3 ${
                  n.read
                    ? 'bg-white border-slate-200/70'
                    : 'bg-[#efe8f8]/70 border-[#5f259f]/25'
                }`}
              >
                <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm">
                  {iconFor(n.kind)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-[#1c1626] truncate">{n.title}</p>
                    <span className="text-[11px] text-slate-500 shrink-0">{n.timeAgo}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.message}</p>
                </div>
              </button>
            ))
          ) : (
            <div className="space-y-3">
              <div className="bg-white rounded-2xl border border-slate-200/70 divide-y divide-slate-100">
                {[
                  {
                    q: 'What is the default UPI PIN?',
                    a: 'Use 1234 to authorize any payment, top-up, or bank balance check. You can change it anytime from your Profile drawer.',
                  },
                  {
                    q: 'How do scratch cards work?',
                    a: 'Every payment of ₹100 or more unlocks a new cashback scratch card in the Rewards tab. Scratch it to add cashback directly to your PhonePe Wallet.',
                  },
                  {
                    q: 'Are real bank accounts charged?',
                    a: 'No. This is an interactive UPI simulator persisted in your browser localStorage. Reset balances anytime from your Profile.',
                  },
                ].map((faq) => (
                  <div key={faq.q} className="p-4">
                    <p className="text-sm font-bold text-[#1c1626]">{faq.q}</p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{faq.a}</p>
                  </div>
                ))}
              </div>
              <button
                onClick={() => {
                  showToast('Support ticket #PP-8921 raised');
                  onClose();
                }}
                className="w-full h-11 rounded-xl bg-[#5f259f] text-white text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#4e1d85]"
              >
                <PhoneCall className="w-4 h-4" />
                Raise a Payment Issue
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
