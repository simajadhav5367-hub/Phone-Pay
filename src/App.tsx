import { useEffect, useState } from 'react';
import {
  Bell,
  ChevronDown,
  Clock,
  Copy,
  Gift,
  HelpCircle,
  Home,
  QrCode,
  ScanLine,
  Shield,
  TrendingUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PhonePeProvider, usePhonePe } from './context/PhonePeContext';
import { formatINR, formatRelativeTime, USER_PROFILE } from './data/initialData';
import { buildUpiUri } from './utils/upiQr';
import { isSoundEnabled, playTapSound, setSoundEnabled, unlockAudio } from './utils/sound';
import type {
  BillerId,
  Contact,
  NavTab,
  PaymentIntent,
  PinRequestMode,
  RewardCard,
  Transaction,
} from './types/phonepe';
import { PhonePeLogo, UpiQrMatrix } from './components/BrandMark';
import { AuthFlow } from './components/AuthFlow';
import { HomeView } from './components/HomeView';
import { HistoryView } from './components/HistoryView';
import { RewardsView } from './components/RewardsView';
import { WealthView } from './components/WealthView';
import { InsuranceLoansView } from './components/InsuranceLoansView';
import { SendMoneySheet, type SendMoneyMode } from './components/SendMoneySheet';
import { QrScannerModal } from './components/QrScannerModal';
import { RechargeBillSheet } from './components/RechargeBillSheet';
import { PinPadModal } from './components/PinPadModal';
import { ReceiptScreen } from './components/ReceiptScreen';
import { ProfileDrawer } from './components/ProfileDrawer';
import { AlertsSheet } from './components/AlertsSheet';
import { OfflineIndicator } from './components/OfflineIndicator';

function PhonePeShell() {
  const {
    userAccount,
    accounts,
    primaryAccount,
    contacts,
    transactions,
    unreadAlertsCount,
    city,
    upiPin,
    toastMessage,
    setCity,
    showToast,
    executePayment,
    topUpUpiLite,
    topUpWallet,
  } = usePhonePe();

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [showCityMenu, setShowCityMenu] = useState(false);
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() => isSoundEnabled());

  // Global tactile touch sound on buttons across the entire app
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      unlockAudio();
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const btn = target.closest('button, [role="button"]') as HTMLElement | null;
      if (!btn) return;
      if (btn.dataset.customSound === 'true' || btn.hasAttribute('disabled')) return;
      playTapSound();
    };
    document.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  // Active Sheets / Modals
  const [transferSheet, setTransferSheet] = useState<{
    mode: SendMoneyMode;
    contact?: Contact | null;
    presetAmount?: number;
    presetNote?: string;
  } | null>(null);
  const [billerSheetId, setBillerSheetId] = useState<BillerId | null>(null);
  const [qrModal, setQrModal] = useState<'scan' | 'myqr' | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [alertsMode, setAlertsMode] = useState<'alerts' | 'help' | null>(null);

  // PIN & Receipt
  const [pinRequest, setPinRequest] = useState<PinRequestMode | null>(null);
  const [revealedBalanceId, setRevealedBalanceId] = useState<string | null>(null);
  const [receiptData, setReceiptData] = useState<{
    transaction: Transaction;
    reward?: RewardCard;
    playSound?: boolean;
  } | null>(null);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabledState(next);
    setSoundEnabled(next);
    if (next) {
      unlockAudio();
      playTapSound();
    }
    showToast(next ? 'Touch & payment sounds ON' : 'Sounds muted');
  };

  const handleStartPayment = (intent: PaymentIntent) => {
    setTransferSheet(null);
    setBillerSheetId(null);

    // UPI Lite executes without PIN entry (just like real PhonePe!)
    if (intent.sourceId === 'upi_lite' && intent.amount <= 500) {
      const res = executePayment(intent);
      if (!res.ok) {
        showToast(res.error || 'Payment failed');
        return;
      }
      setReceiptData({
        transaction: res.transaction!,
        reward: res.unlockedReward,
        playSound: true,
      });
      return;
    }

    setPinRequest({ kind: 'payment', intent });
  };

  const handlePinVerified = () => {
    if (!pinRequest) return;

    if (pinRequest.kind === 'balance') {
      const acc = accounts.find((a) => a.id === pinRequest.accountId);
      setRevealedBalanceId(pinRequest.accountId);
      setPinRequest(null);
      if (acc) {
        showToast(`${acc.shortName} ••${acc.accountLast4} balance: ${formatINR(acc.balance, true)}`);
      }
      if (!transferSheet) {
        setTransferSheet({ mode: 'balance' });
      }
      return;
    }

    if (pinRequest.kind === 'topup_lite') {
      const res = topUpUpiLite(pinRequest.amount, pinRequest.sourceAccountId);
      setPinRequest(null);
      if (!res.ok) {
        showToast(res.error || 'Top-up failed');
        return;
      }
      setReceiptData({ transaction: res.transaction!, playSound: true });
      return;
    }

    if (pinRequest.kind === 'topup_wallet') {
      const res = topUpWallet(pinRequest.amount, pinRequest.sourceAccountId);
      setPinRequest(null);
      if (!res.ok) {
        showToast(res.error || 'Wallet top-up failed');
        return;
      }
      setReceiptData({ transaction: res.transaction!, playSound: true });
      return;
    }

    const res = executePayment(pinRequest.intent);
    setPinRequest(null);
    if (!res.ok) {
      showToast(res.error || 'Payment failed');
      return;
    }
    setReceiptData({
      transaction: res.transaction!,
      reward: res.unlockedReward,
      playSound: true,
    });
  };

  const navItems: Array<{ id: NavTab; label: string; icon: typeof Home }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'wealth', label: 'Wealth', icon: TrendingUp },
    { id: 'insurance', label: 'Insurance', icon: Shield },
    { id: 'rewards', label: 'Rewards', icon: Gift },
    { id: 'history', label: 'History', icon: Clock },
  ];

  const getPinBankInfo = () => {
    if (!pinRequest) return { bankLabel: primaryAccount.bankName, recipientLabel: '', amount: undefined as number | undefined };
    if (pinRequest.kind === 'balance') {
      const acc = accounts.find((a) => a.id === pinRequest.accountId) ?? primaryAccount;
      return {
        bankLabel: `${acc.bankName} ••${acc.accountLast4}`,
        recipientLabel: 'Check Available Balance',
        amount: undefined,
      };
    }
    if (pinRequest.kind === 'topup_lite') {
      return {
        bankLabel: `${primaryAccount.bankName} ••${primaryAccount.accountLast4}`,
        recipientLabel: 'UPI Lite Top-Up',
        amount: pinRequest.amount,
      };
    }
    if (pinRequest.kind === 'topup_wallet') {
      return {
        bankLabel: `${primaryAccount.bankName} ••${primaryAccount.accountLast4}`,
        recipientLabel: 'PhonePe Wallet Top-Up',
        amount: pinRequest.amount,
      };
    }
    const sourceAcc = accounts.find((a) => a.id === pinRequest.intent.sourceId) ?? primaryAccount;
    return {
      bankLabel: `${sourceAcc.bankName} ••${sourceAcc.accountLast4}`,
      recipientLabel: pinRequest.intent.recipientName,
      amount: pinRequest.intent.amount,
    };
  };

  const pinInfo = getPinBankInfo();

  if (!userAccount.isAuthenticated) {
    return (
      <>
        <AuthFlow />
        <OfflineIndicator />
        {toastMessage && (
          <div
            role="status"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] bg-[#1c1626] text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-xl animate-slide-up whitespace-nowrap max-w-[90vw] truncate"
          >
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#f3f1f6] text-[#1c1626] flex">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-white border-r border-slate-200/80 sticky top-0 h-screen">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2.5">
          <PhonePeLogo size={34} />
          <span className="text-xl font-bold tracking-tight text-[#5f259f]">PhonePe</span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full h-11 px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[#efe8f8] text-[#5f259f]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#1c1626]'
                }`}
              >
                <Icon className="w-4.5 h-4.5" strokeWidth={active ? 2.4 : 1.9} />
                {item.label}
              </button>
            );
          })}

          <div className="pt-3">
            <button
              onClick={() => setQrModal('scan')}
              className="w-full h-11 px-3.5 rounded-xl bg-[#5f259f] hover:bg-[#4e1d85] text-white flex items-center justify-center gap-2 text-sm font-semibold transition-colors shadow-sm"
            >
              <ScanLine className="w-4 h-4" />
              Scan & Pay QR
            </button>
          </div>
        </nav>

        {/* Bottom Primary Bank Peek */}
        <div className="p-3 border-t border-slate-100">
          <button
            onClick={() => setProfileOpen(true)}
            className="w-full p-3 rounded-2xl bg-[#f3f1f6] hover:bg-[#eae5f2] transition-colors flex items-center gap-3 text-left"
          >
            <img
              src={userAccount.avatarUrl}
              alt={userAccount.name}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-xl object-cover shrink-0 bg-[#efe8f8]"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#1c1626] truncate">{userAccount.name}</p>
              <p className="text-[11px] text-slate-500 truncate">
                {primaryAccount.shortName} ••{primaryAccount.accountLast4}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Authentic Royal Purple Top App Bar */}
        <header className="sticky top-0 z-30 bg-[#5f259f] text-white h-[52px] px-3 sm:px-5 flex items-center justify-between gap-2 shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setProfileOpen(true)}
              aria-label="Open profile"
              className="lg:hidden relative w-9 h-9 rounded-xl overflow-hidden border border-white/30 shrink-0"
            >
              <img
                src={userAccount.avatarUrl}
                alt={userAccount.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </button>

            <div className="relative">
              <button
                onClick={() => setShowCityMenu((s) => !s)}
                className="flex flex-col items-start leading-tight text-left"
              >
                <span className="inline-flex items-center gap-1 text-sm font-bold text-white whitespace-nowrap">
                  {city}
                  <ChevronDown className="w-3.5 h-3.5 text-white/80" />
                </span>
                <span className="hidden sm:block text-[10px] text-white/75">
                  Add Address · UPI Enabled
                </span>
              </button>

              {showCityMenu && (
                <div className="absolute left-0 top-full mt-2 w-44 bg-white text-[#1c1626] rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50">
                  {USER_PROFILE.cities.map((c) => (
                    <button
                      key={c}
                      onClick={() => {
                        setCity(c);
                        setShowCityMenu(false);
                      }}
                      className={`w-full px-3.5 py-2 text-left text-xs font-medium hover:bg-[#efe8f8] ${
                        c === city ? 'text-[#5f259f] font-bold bg-[#faf8fc]' : 'text-slate-700'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              onClick={toggleSound}
              data-custom-sound="true"
              aria-label={soundEnabled ? 'Mute sounds' : 'Enable sounds'}
              className="w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors"
            >
              {soundEnabled ? <Volume2 className="w-4.5 h-4.5" /> : <VolumeX className="w-4.5 h-4.5 text-white/70" />}
            </button>
            <button
              onClick={() => setQrModal('scan')}
              aria-label="Scan QR Code"
              className="w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors"
            >
              <ScanLine className="w-5 h-5" />
            </button>
            <button
              onClick={() => setAlertsMode('alerts')}
              aria-label="Notifications"
              className="relative w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadAlertsCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-400 text-[#1c1626] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadAlertsCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setAlertsMode('help')}
              aria-label="Help & Support"
              className="w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors"
            >
              <HelpCircle className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-5 pt-3.5 pb-20 lg:pb-8 flex gap-5">
          <div className="flex-1 min-w-0">
            {activeTab === 'home' && (
              <HomeView
                onOpenTransfer={(mode, contact) => setTransferSheet({ mode, contact })}
                onOpenBiller={(id) => setBillerSheetId(id)}
                onOpenQr={(t) => setQrModal(t)}
                onOpenProfile={() => setProfileOpen(true)}
                onNavigateTab={(t) => setActiveTab(t)}
              />
            )}
            {activeTab === 'history' && (
              <HistoryView
                onSelectTransaction={(txn) => setReceiptData({ transaction: txn })}
              />
            )}
            {activeTab === 'rewards' && <RewardsView />}
            {activeTab === 'wealth' && (
              <WealthView onStartPayment={handleStartPayment} />
            )}
            {activeTab === 'insurance' && (
              <InsuranceLoansView onStartPayment={handleStartPayment} />
            )}
          </div>

          {/* Desktop Right Contextual Utility Rail */}
          <aside className="hidden lg:flex flex-col gap-4 w-80 xl:w-[336px] shrink-0">
            {/* My QR Card */}
            <div className="bg-white rounded-2xl border border-slate-200/70 p-4 flex flex-col items-center text-center">
              <div className="w-full flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-[#1c1626]">Receive Money</h3>
                <button
                  onClick={() => setQrModal('myqr')}
                  className="text-xs font-semibold text-[#5f259f] hover:underline"
                >
                  Expand
                </button>
              </div>
              <UpiQrMatrix
                value={buildUpiUri({
                  upiId: primaryAccount.upiHandle,
                  name: userAccount.name,
                })}
                size={156}
              />
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(primaryAccount.upiHandle);
                    showToast(`Copied ${primaryAccount.upiHandle}`);
                  } catch {
                    showToast(primaryAccount.upiHandle);
                  }
                }}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#5f259f] hover:underline"
              >
                {primaryAccount.upiHandle}
                <Copy className="w-3.5 h-3.5" />
              </button>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {primaryAccount.bankName} ••{primaryAccount.accountLast4}
              </p>
            </div>

            {/* Frequent Contacts */}
            <div className="bg-white rounded-2xl border border-slate-200/70 p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-[#1c1626]">Quick Pay</h3>
                <button
                  onClick={() => setTransferSheet({ mode: 'mobile' })}
                  className="text-xs font-semibold text-[#5f259f] hover:underline"
                >
                  View all
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {contacts.slice(0, 4).map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setTransferSheet({ mode: 'mobile', contact: c })}
                    className="flex flex-col items-center gap-1.5 py-1.5 rounded-xl hover:bg-[#faf8fc] transition-colors"
                  >
                    <span
                      style={{ backgroundColor: c.avatarBg }}
                      className="w-10 h-10 rounded-full text-white text-xs font-bold flex items-center justify-center"
                    >
                      {c.initials}
                    </span>
                    <span className="text-[11px] font-medium text-[#1c1626] truncate w-full text-center">
                      {c.name.split(' ')[0]}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-2xl border border-slate-200/70 p-4">
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-sm font-bold text-[#1c1626]">Recent Activity</h3>
                <button
                  onClick={() => setActiveTab('history')}
                  className="text-xs font-semibold text-[#5f259f] hover:underline"
                >
                  See all
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {transactions.slice(0, 4).map((txn) => (
                  <button
                    key={txn.id}
                    onClick={() => setReceiptData({ transaction: txn })}
                    className="w-full py-2.5 flex items-center justify-between gap-2 hover:bg-[#faf8fc] -mx-1 px-1 rounded-lg transition-colors text-left"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1c1626] truncate">{txn.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {formatRelativeTime(txn.timestamp)}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-bold tabular-nums shrink-0 ${
                        txn.type === 'credit' ? 'text-[#1ca85c]' : 'text-[#1c1626]'
                      }`}
                    >
                      {txn.type === 'credit' ? '+' : ''}
                      {formatINR(txn.amount)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </main>
      </div>

      {/* Authentic Mobile Fixed Bottom Navigation Bar with Elevated Center QR Button */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 items-center px-1 pb-safe"
      >
        {[
          { id: 'home' as const, label: 'Home', icon: Home },
          { id: 'wealth' as const, label: 'Wealth', icon: TrendingUp },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 h-full ${
                active ? 'text-[#5f259f]' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
              <span className="text-[10px] font-semibold tracking-tight">{item.label}</span>
            </button>
          );
        })}

        {/* Center Elevated Scan & Pay Button */}
        <div className="flex items-center justify-center relative">
          <button
            onClick={() => setQrModal('scan')}
            aria-label="Scan and pay QR"
            className="w-13 h-13 -mt-5 rounded-full bg-[#5f259f] text-white shadow-lg shadow-[#5f259f]/35 border-4 border-white flex items-center justify-center active:scale-95 transition-transform"
          >
            <QrCode className="w-6 h-6" strokeWidth={2.2} />
          </button>
        </div>

        {[
          { id: 'rewards' as const, label: 'Rewards', icon: Gift },
          { id: 'history' as const, label: 'History', icon: Clock },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 h-full ${
                active ? 'text-[#5f259f]' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
              <span className="text-[10px] font-semibold tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals & Drawers */}
      {transferSheet && (
        <SendMoneySheet
          mode={transferSheet.mode}
          preselectedContact={transferSheet.contact}
          presetAmount={transferSheet.presetAmount}
          presetNote={transferSheet.presetNote}
          onClose={() => {
            setTransferSheet(null);
            setRevealedBalanceId(null);
          }}
          onStartPayment={handleStartPayment}
          onCheckBalance={(accountId) => setPinRequest({ kind: 'balance', accountId })}
          revealedBalanceAccountId={revealedBalanceId}
        />
      )}

      {billerSheetId && (
        <RechargeBillSheet
          billerId={billerSheetId}
          onClose={() => setBillerSheetId(null)}
          onStartPayment={handleStartPayment}
        />
      )}

      {qrModal && (
        <QrScannerModal
          initialTab={qrModal}
          onClose={() => setQrModal(null)}
          onSelectMerchant={(merchant, presetAmount, presetNote) => {
            setQrModal(null);
            setTransferSheet({
              mode: 'mobile',
              contact: merchant,
              presetAmount,
              presetNote,
            });
          }}
        />
      )}

      {profileOpen && (
        <ProfileDrawer
          onClose={() => {
            setSoundEnabledState(isSoundEnabled());
            setProfileOpen(false);
          }}
          onCheckBalance={(accountId) => setPinRequest({ kind: 'balance', accountId })}
          onRequestTopUpLite={(amount, sourceAccountId) =>
            setPinRequest({ kind: 'topup_lite', amount, sourceAccountId })
          }
          onRequestTopUpWallet={(amount, sourceAccountId) =>
            setPinRequest({ kind: 'topup_wallet', amount, sourceAccountId })
          }
        />
      )}

      {alertsMode && (
        <AlertsSheet
          mode={alertsMode}
          onClose={() => setAlertsMode(null)}
          onNavigateTab={(t) => setActiveTab(t)}
        />
      )}

      {pinRequest && (
        <PinPadModal
          bankLabel={pinInfo.bankLabel}
          recipientLabel={pinInfo.recipientLabel}
          amountLabel={pinRequest.kind === 'balance' ? 'Action' : 'Sending'}
          amountValue={pinInfo.amount}
          expectedPin={upiPin}
          modeTitle={pinRequest.kind === 'balance' ? 'ENTER UPI PIN' : 'ENTER 4-DIGIT UPI PIN'}
          onCancel={() => setPinRequest(null)}
          onSuccess={handlePinVerified}
        />
      )}

      {receiptData && (
        <ReceiptScreen
          transaction={receiptData.transaction}
          unlockedReward={receiptData.reward}
          playSound={receiptData.playSound}
          onClose={() => setReceiptData(null)}
          onViewRewards={() => setActiveTab('rewards')}
          onPayAgain={
            receiptData.transaction.type === 'debit'
              ? () => {
                  const t = receiptData.transaction;
                  setReceiptData(null);
                  setTransferSheet({
                    mode: 'mobile',
                    contact: {
                      id: `rep_${t.id}`,
                      name: t.title,
                      phone: '',
                      upiId: t.upiId,
                      initials: t.title.slice(0, 2).toUpperCase(),
                      avatarBg: '#5f259f',
                      isMerchant: t.category === 'merchant',
                    },
                  });
                }
              : undefined
          }
        />
      )}

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[80] bg-[#1c1626] text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-xl animate-slide-up whitespace-nowrap max-w-[90vw] truncate"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <PhonePeProvider>
      <PhonePeShell />
    </PhonePeProvider>
  );
}
