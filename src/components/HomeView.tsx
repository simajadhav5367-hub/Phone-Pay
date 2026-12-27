import { useEffect, useState } from 'react';
import {
  Bike,
  Building2,
  Car,
  ChevronRight,
  Coins,
  Copy,
  CreditCard,
  Droplets,
  Flame,
  Gift,
  GraduationCap,
  HeartPulse,
  Home as HomeIcon,
  Landmark,
  Lightbulb,
  MoreHorizontal,
  Plane,
  QrCode,
  RefreshCw,
  Share2,
  Smartphone,
  TrainFront,
  Tv,
  UserRound,
  Wallet,
  Wifi,
  Zap,
} from 'lucide-react';
import { usePhonePe } from '../context/PhonePeContext';
import { BILLERS, formatINR, HERO_BANNERS, USER_PROFILE } from '../data/initialData';
import type { BillerId, Contact, NavTab } from '../types/phonepe';
import type { SendMoneyMode } from './SendMoneySheet';

interface HomeViewProps {
  onOpenTransfer: (mode: SendMoneyMode, contact?: Contact) => void;
  onOpenBiller: (billerId: BillerId) => void;
  onOpenQr: (tab: 'scan' | 'myqr') => void;
  onOpenProfile: () => void;
  onNavigateTab: (tab: NavTab) => void;
}

const BILLER_ICONS: Record<BillerId, typeof Smartphone> = {
  mobile: Smartphone,
  dth: Tv,
  electricity: Lightbulb,
  creditcard: CreditCard,
  rent: HomeIcon,
  loan: Landmark,
  cylinder: Flame,
  broadband: Wifi,
  fastag: Car,
  water: Droplets,
  cable: Tv,
  education: GraduationCap,
};

export function HomeView({
  onOpenTransfer,
  onOpenBiller,
  onOpenQr,
  onOpenProfile,
  onNavigateTab,
}: HomeViewProps) {
  const { primaryAccount, contacts, walletBalance, upiLiteBalance, rewards, showToast } =
    usePhonePe();
  const [bannerIndex, setBannerIndex] = useState(0);
  const [showAllBillers, setShowAllBillers] = useState(false);

  const unscratchedCount = rewards.filter((r) => !r.scratched).length;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setBannerIndex((i) => (i + 1) % HERO_BANNERS.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, []);

  const currentBanner = HERO_BANNERS[bannerIndex];
  const visibleBillers = showAllBillers
    ? BILLERS
    : BILLERS.filter((b) => b.group === 'popular');

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(primaryAccount.upiHandle);
      showToast(`Copied ${primaryAccount.upiHandle}`);
    } catch {
      showToast(`UPI ID: ${primaryAccount.upiHandle}`);
    }
  };

  return (
    <div className="space-y-3.5 pb-4">
      {/* Hero Banner Carousel */}
      <div className="relative rounded-2xl overflow-hidden shadow-sm bg-[#3a1269] min-h-[146px] sm:min-h-[172px]">
        <img
          src={currentBanner.image}
          alt={currentBanner.title}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className={`absolute inset-0 bg-gradient-to-r ${currentBanner.bgFallback} opacity-40 mix-blend-multiply`}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1d0b36]/92 via-[#2b1050]/68 to-transparent" />

        <div className="relative z-10 p-5 sm:p-6 flex flex-col justify-between min-h-[146px] sm:min-h-[172px] max-w-[78%] sm:max-w-[66%]">
          <div>
            <p className="text-[11px] font-semibold text-purple-200 tracking-wide">
              {currentBanner.kicker}
            </p>
            <h2 className="text-base sm:text-xl font-bold text-white leading-tight mt-1 text-balance">
              {currentBanner.title}
            </h2>
            <p className="hidden sm:block text-xs text-white/80 mt-1.5 leading-relaxed">
              {currentBanner.subtitle}
            </p>
          </div>

          <div className="mt-3">
            <button
              onClick={() => onNavigateTab(currentBanner.target)}
              className="px-4 h-8 rounded-lg bg-white text-[#5f259f] hover:bg-purple-50 text-xs font-bold transition-colors whitespace-nowrap"
            >
              {currentBanner.cta}
            </button>
          </div>
        </div>

        {/* Carousel dots */}
        <div className="absolute bottom-3 right-4 z-10 flex items-center gap-1.5">
          {HERO_BANNERS.map((b, idx) => (
            <button
              key={b.id}
              onClick={() => setBannerIndex(idx)}
              aria-label={`Show banner ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                idx === bannerIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/45 hover:bg-white/70'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Transfer Money — Iconic 4-Icon Card */}
      <section className="bg-white rounded-2xl border border-slate-200/70 p-4 shadow-[0_1px_2px_rgba(28,22,38,0.03)]">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-[15px] font-bold text-[#1c1626]">Transfer Money</h2>
          <button
            onClick={() => onOpenQr('myqr')}
            className="text-xs font-semibold text-[#5f259f] hover:underline flex items-center gap-1"
          >
            <QrCode className="w-3.5 h-3.5" />
            Receive Money
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {[
            {
              label: 'To Mobile\nNumber',
              icon: UserRound,
              mode: 'mobile' as const,
            },
            {
              label: 'To Bank /\nUPI ID',
              icon: Building2,
              mode: 'bank' as const,
            },
            {
              label: 'To Self\nAccount',
              icon: RefreshCw,
              mode: 'self' as const,
            },
            {
              label: 'Check Bank\nBalance',
              icon: Landmark,
              mode: 'balance' as const,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.mode}
                onClick={() => onOpenTransfer(item.mode)}
                className="flex flex-col items-center gap-2 py-2 px-1 rounded-xl hover:bg-[#f6f2fb] active:scale-[0.97] transition-all group"
              >
                <span className="w-12 h-12 rounded-2xl bg-[#5f259f] text-white flex items-center justify-center shadow-sm group-hover:bg-[#4e1d85] transition-colors">
                  <Icon className="w-5 h-5" strokeWidth={2} />
                </span>
                <span className="text-[11px] sm:text-xs font-semibold text-[#1c1626] text-center leading-tight whitespace-pre-line">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* UPI Lite & My UPI ID Bar */}
        <div className="mt-3.5 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <button
            onClick={onOpenProfile}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#f3f1f6] hover:bg-[#eae5f2] transition-colors"
          >
            <Zap className="w-3.5 h-3.5 text-[#5f259f]" />
            <span className="text-xs font-semibold text-[#1c1626]">UPI Lite</span>
            <span className="text-xs text-slate-600 tabular-nums">
              {formatINR(upiLiteBalance)}
            </span>
          </button>

          <button
            onClick={copyUpi}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#f3f1f6] hover:bg-[#eae5f2] transition-colors text-xs text-slate-700"
          >
            <span className="text-slate-500">UPI ID:</span>
            <span className="font-mono font-semibold text-[#1c1626]">{primaryAccount.upiHandle}</span>
            <Copy className="w-3.5 h-3.5 text-[#5f259f]" />
          </button>
        </div>
      </section>

      {/* Wallet · Rewards · Refer 3-Tile Strip */}
      <div className="grid grid-cols-3 gap-2.5">
        <button
          onClick={onOpenProfile}
          className="bg-white rounded-2xl border border-slate-200/70 p-3 flex flex-col items-center gap-1.5 hover:border-[#5f259f]/35 transition-colors text-center"
        >
          <span className="w-9 h-9 rounded-xl bg-[#e6f5f5] text-[#0b8a8f] flex items-center justify-center">
            <Wallet className="w-4 h-4" />
          </span>
          <span className="text-[11px] font-bold text-[#1c1626] leading-tight">PhonePe Wallet</span>
          <span className="text-[11px] font-semibold text-[#0b8a8f] tabular-nums">
            {formatINR(walletBalance)}
          </span>
        </button>

        <button
          onClick={() => onNavigateTab('rewards')}
          className="bg-white rounded-2xl border border-slate-200/70 p-3 flex flex-col items-center gap-1.5 hover:border-[#5f259f]/35 transition-colors text-center"
        >
          <span className="w-9 h-9 rounded-xl bg-[#efe8f8] text-[#5f259f] flex items-center justify-center">
            <Gift className="w-4 h-4" />
          </span>
          <span className="text-[11px] font-bold text-[#1c1626] leading-tight">Rewards</span>
          <span className="text-[11px] font-semibold text-[#5f259f]">
            {unscratchedCount > 0 ? `${unscratchedCount} new` : 'View all'}
          </span>
        </button>

        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(USER_PROFILE.referralCode);
            } catch {
              // ignore
            }
            showToast(`Referral code ${USER_PROFILE.referralCode} copied · Get ₹100`);
          }}
          className="bg-white rounded-2xl border border-slate-200/70 p-3 flex flex-col items-center gap-1.5 hover:border-[#5f259f]/35 transition-colors text-center"
        >
          <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Share2 className="w-4 h-4" />
          </span>
          <span className="text-[11px] font-bold text-[#1c1626] leading-tight">Refer & Earn</span>
          <span className="text-[11px] font-semibold text-amber-700">₹100 cashback</span>
        </button>
      </div>

      {/* Quick Pay Recent Contacts Strip (mobile & tablet) */}
      <section className="lg:hidden bg-white rounded-2xl border border-slate-200/70 p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#1c1626]">Quick Pay</h2>
          <button
            onClick={() => onOpenTransfer('mobile')}
            className="text-xs font-semibold text-[#5f259f]"
          >
            All contacts
          </button>
        </div>
        <div className="flex items-start gap-3 overflow-x-auto no-scrollbar pb-1">
          {contacts.slice(0, 6).map((c) => (
            <button
              key={c.id}
              onClick={() => onOpenTransfer('mobile', c)}
              className="flex flex-col items-center gap-1.5 shrink-0 w-14 group"
            >
              <span
                style={{ backgroundColor: c.avatarBg }}
                className="w-11 h-11 rounded-full text-white text-xs font-bold flex items-center justify-center shadow-sm group-active:scale-95 transition-transform"
              >
                {c.initials}
              </span>
              <span className="text-[11px] font-medium text-[#1c1626] truncate w-full text-center">
                {c.name.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Recharge & Pay Bills — Authentic 4x2 Grid */}
      <section className="bg-white rounded-2xl border border-slate-200/70 p-4 shadow-[0_1px_2px_rgba(28,22,38,0.03)]">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-[15px] font-bold text-[#1c1626]">Recharge & Pay Bills</h2>
          <button
            onClick={() => setShowAllBillers((s) => !s)}
            className="text-xs font-semibold text-[#5f259f] hover:underline flex items-center gap-0.5"
          >
            {showAllBillers ? 'Show less' : 'See All'}
            <ChevronRight className={`w-3.5 h-3.5 transition-transform ${showAllBillers ? 'rotate-90' : ''}`} />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-y-4 gap-x-2">
          {visibleBillers.map((b) => {
            const Icon = BILLER_ICONS[b.id];
            return (
              <button
                key={b.id}
                onClick={() => onOpenBiller(b.id)}
                className="flex flex-col items-center gap-1.5 py-1 rounded-xl hover:bg-[#f6f2fb] active:scale-[0.97] transition-all"
              >
                <span className="w-11 h-11 rounded-2xl bg-[#f3f1f6] text-[#5f259f] flex items-center justify-center">
                  <Icon className="w-5 h-5" strokeWidth={1.85} />
                </span>
                <span className="text-[11px] font-medium text-[#1c1626] text-center leading-tight whitespace-pre-line">
                  {b.shortLabel}
                </span>
              </button>
            );
          })}

          {!showAllBillers && (
            <button
              onClick={() => setShowAllBillers(true)}
              className="flex flex-col items-center gap-1.5 py-1 rounded-xl hover:bg-[#f6f2fb] active:scale-[0.97] transition-all"
            >
              <span className="w-11 h-11 rounded-2xl bg-[#5f259f] text-white flex items-center justify-center">
                <MoreHorizontal className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold text-[#5f259f] text-center leading-tight">
                See All
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Insurance & Wealth Split Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <section className="bg-white rounded-2xl border border-slate-200/70 p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#1c1626]">Insurance</h2>
            <button
              onClick={() => onNavigateTab('insurance')}
              className="text-xs font-semibold text-[#5f259f] hover:underline"
            >
              View all
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Bike', icon: Bike },
              { label: 'Car', icon: Car },
              { label: 'Health', icon: HeartPulse },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  onClick={() => onNavigateTab('insurance')}
                  className="flex flex-col items-center gap-1.5 py-2 rounded-xl hover:bg-[#f6f2fb] transition-colors"
                >
                  <span className="w-10 h-10 rounded-xl bg-[#efe8f8] text-[#5f259f] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-[11px] font-semibold text-[#1c1626]">{item.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200/70 p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#1c1626]">Wealth & Travel</h2>
            <button
              onClick={() => onNavigateTab('wealth')}
              className="text-xs font-semibold text-[#5f259f] hover:underline"
            >
              Explore
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: '24K Gold', icon: Coins, action: () => onNavigateTab('wealth') },
              { label: 'Flights', icon: Plane, action: () => showToast('Flight booking offers loaded') },
              { label: 'Trains', icon: TrainFront, action: () => showToast('IRCTC bookings available via Switch') },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  onClick={item.action}
                  className="flex flex-col items-center gap-1.5 py-2 rounded-xl hover:bg-[#f6f2fb] transition-colors"
                >
                  <span className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-[11px] font-semibold text-[#1c1626]">{item.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
