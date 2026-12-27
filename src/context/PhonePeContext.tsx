import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  APP_IMAGES,
  generateUtr,
  INITIAL_BANK_ACCOUNTS,
  INITIAL_CONTACTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_REWARDS,
  INITIAL_TRANSACTIONS,
  USER_PROFILE,
} from '../data/initialData';
import type {
  BankAccount,
  Contact,
  NotificationItem,
  PaymentIntent,
  RewardCard,
  Transaction,
  UserAccount,
} from '../types/phonepe';

const STORAGE_KEY = 'phonepe_upi_state_v2';

interface PersistedState {
  userAccount: UserAccount;
  accounts: BankAccount[];
  contacts: Contact[];
  transactions: Transaction[];
  rewards: RewardCard[];
  notifications: NotificationItem[];
  walletBalance: number;
  upiLiteBalance: number;
  goldGrams: number;
  upiPin: string;
  city: string;
  totalCashback: number;
}

const DEFAULT_USER_ACCOUNT: UserAccount = {
  isAuthenticated: false,
  phone: '',
  name: '',
  avatarUrl: APP_IMAGES.userAvatar,
  age: null,
  dob: '',
  primaryUpi: USER_PROFILE.primaryUpi,
  altUpis: USER_PROFILE.altUpis,
};

const DEFAULT_STATE: PersistedState = {
  userAccount: DEFAULT_USER_ACCOUNT,
  accounts: INITIAL_BANK_ACCOUNTS,
  contacts: INITIAL_CONTACTS,
  transactions: INITIAL_TRANSACTIONS,
  rewards: INITIAL_REWARDS,
  notifications: INITIAL_NOTIFICATIONS,
  walletBalance: 435.0,
  upiLiteBalance: 760.0,
  goldGrams: 1.425,
  upiPin: '1234',
  city: USER_PROFILE.defaultCity,
  totalCashback: 218,
};

function makeUpiHandles(name: string, phone: string): { primaryUpi: string; altUpis: string[] } {
  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '')
      .slice(0, 14) || `user${phone.slice(-4)}`;
  const cleanPhone = phone.replace(/\D/g, '').slice(-10) || '9820453671';
  return {
    primaryUpi: `${slug}@ybl`,
    altUpis: [`${slug}@ibl`, `${cleanPhone}@axl`],
  };
}

function loadInitialState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      userAccount: parsed.userAccount
        ? { ...DEFAULT_USER_ACCOUNT, ...parsed.userAccount }
        : DEFAULT_USER_ACCOUNT,
      accounts:
        Array.isArray(parsed.accounts) && parsed.accounts.length > 0
          ? parsed.accounts
          : DEFAULT_STATE.accounts,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export interface PaymentExecutionResult {
  ok: boolean;
  error?: string;
  transaction?: Transaction;
  unlockedReward?: RewardCard;
}

interface PhonePeContextValue {
  userAccount: UserAccount;
  accounts: BankAccount[];
  primaryAccount: BankAccount;
  contacts: Contact[];
  transactions: Transaction[];
  rewards: RewardCard[];
  notifications: NotificationItem[];
  unreadAlertsCount: number;
  walletBalance: number;
  upiLiteBalance: number;
  goldGrams: number;
  upiPin: string;
  city: string;
  totalCashback: number;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  completeOnboarding: (payload: {
    phone: string;
    name: string;
    avatarUrl: string;
    age: number;
    dob?: string;
  }) => void;
  updateAvatar: (avatarUrl: string) => void;
  logout: () => void;
  setCity: (city: string) => void;
  setPrimaryAccount: (accountId: string) => void;
  changeUpiPin: (newPin: string) => void;
  verifyPin: (pin: string) => boolean;
  executePayment: (intent: PaymentIntent) => PaymentExecutionResult;
  topUpUpiLite: (amount: number, sourceAccountId: string) => PaymentExecutionResult;
  topUpWallet: (amount: number, sourceAccountId: string) => PaymentExecutionResult;
  scratchReward: (rewardId: string) => RewardCard | undefined;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  sellGold: (grams: number, inrAmount: number) => PaymentExecutionResult;
  resetDemoData: () => void;
}

const PhonePeContext = createContext<PhonePeContextValue | null>(null);

export function PhonePeProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const primaryAccount = state.accounts.find((a) => a.isPrimary) ?? state.accounts[0];
  const unreadAlertsCount = state.notifications.filter((n) => !n.read).length;

  const completeOnboarding = useCallback(
    (payload: { phone: string; name: string; avatarUrl: string; age: number; dob?: string }) => {
      const cleanPhone = payload.phone.replace(/\D/g, '').slice(-10);
      const cleanName = payload.name.trim();
      const { primaryUpi, altUpis } = makeUpiHandles(cleanName, cleanPhone);

      setState((prev) => ({
        ...prev,
        userAccount: {
          isAuthenticated: true,
          phone: cleanPhone,
          name: cleanName,
          avatarUrl: payload.avatarUrl || APP_IMAGES.userAvatar,
          age: payload.age,
          dob: payload.dob,
          primaryUpi,
          altUpis,
        },
        accounts: prev.accounts.map((acc, idx) => ({
          ...acc,
          upiHandle: idx === 0 ? primaryUpi : altUpis[idx - 1] || primaryUpi,
        })),
      }));
      showToast(`Welcome to PhonePe, ${cleanName.split(' ')[0]}!`);
    },
    [showToast]
  );

  const updateAvatar = useCallback(
    (avatarUrl: string) => {
      setState((prev) => ({
        ...prev,
        userAccount: { ...prev.userAccount, avatarUrl },
      }));
      showToast('Profile picture updated');
    },
    [showToast]
  );

  const logout = useCallback(() => {
    setState((prev) => ({
      ...prev,
      userAccount: { ...prev.userAccount, isAuthenticated: false },
    }));
    showToast('Logged out successfully');
  }, [showToast]);

  const setCity = useCallback(
    (city: string) => {
      setState((prev) => ({ ...prev, city }));
      showToast(`Location updated to ${city}`);
    },
    [showToast]
  );

  const setPrimaryAccount = useCallback(
    (accountId: string) => {
      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((acc) => ({
          ...acc,
          isPrimary: acc.id === accountId,
        })),
      }));
      showToast('Primary UPI bank account updated');
    },
    [showToast]
  );

  const changeUpiPin = useCallback(
    (newPin: string) => {
      setState((prev) => ({ ...prev, upiPin: newPin }));
      showToast('UPI PIN updated successfully');
    },
    [showToast]
  );

  const verifyPin = useCallback((pin: string) => pin === state.upiPin, [state.upiPin]);

  const executePayment = useCallback(
    (intent: PaymentIntent): PaymentExecutionResult => {
      const amount = Number(intent.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        return { ok: false, error: 'Enter a valid amount greater than ₹0.' };
      }

      let paidFromLabel = '';
      if (intent.sourceId === 'upi_lite') {
        if (state.upiLiteBalance < amount) {
          return {
            ok: false,
            error: 'Insufficient UPI Lite balance. Please top up or select a bank account.',
          };
        }
        paidFromLabel = 'UPI Lite';
      } else if (intent.sourceId === 'wallet') {
        if (state.walletBalance < amount) {
          return {
            ok: false,
            error: 'Insufficient PhonePe Wallet balance. Please add money or pick a bank account.',
          };
        }
        paidFromLabel = 'PhonePe Wallet';
      } else {
        const sourceAcc = state.accounts.find((a) => a.id === intent.sourceId);
        if (!sourceAcc) {
          return { ok: false, error: 'Selected bank account not found.' };
        }
        if (sourceAcc.balance < amount) {
          return {
            ok: false,
            error: `Insufficient balance in ${sourceAcc.shortName} Bank ••${sourceAcc.accountLast4}.`,
          };
        }
        paidFromLabel = `${sourceAcc.shortName} Bank ••${sourceAcc.accountLast4}`;
      }

      const utr = generateUtr();
      const shouldReward =
        !intent.isCredit &&
        amount >= 100 &&
        ['transfer', 'merchant', 'recharge', 'bill'].includes(intent.category);
      const rewardAmount = shouldReward ? Math.floor(Math.random() * 20) + 5 : 0;

      const newTxn: Transaction = {
        id: `txn_${Date.now()}`,
        title: intent.recipientName,
        subtitle:
          intent.subtitle ||
          (intent.category === 'recharge'
            ? 'Mobile recharge'
            : intent.category === 'bill'
            ? 'Bill payment'
            : intent.category === 'gold'
            ? '24K Digital Gold purchase'
            : intent.category === 'self'
            ? 'Self transfer'
            : intent.category === 'merchant'
            ? 'Paid to merchant'
            : 'Paid to'),
        amount,
        type: intent.isCredit ? 'credit' : 'debit',
        category: intent.category,
        status: 'SUCCESS',
        timestamp: new Date().toISOString(),
        utr,
        upiId: intent.upiId,
        paidFrom: paidFromLabel,
        note: intent.note?.trim() || undefined,
      };

      const unlockedReward: RewardCard | undefined = shouldReward
        ? {
            id: `rew_${Date.now()}`,
            title: `₹${rewardAmount} Cashback`,
            partner: intent.category === 'bill' ? 'Bill Pay Reward' : 'PhonePe UPI Reward',
            amount: rewardAmount,
            description: `Unlocked for your payment of ₹${amount.toLocaleString('en-IN')} to ${intent.recipientName}.`,
            scratched: false,
            earnedDate: 'Just now',
            expiryText: 'Expires in 7 days',
            accent: intent.category === 'recharge' ? 'teal' : 'purple',
          }
        : undefined;

      const newNotif: NotificationItem = {
        id: `n_${Date.now()}`,
        title: `Paid ₹${amount.toLocaleString('en-IN')} to ${intent.recipientName}`,
        message: `Debited from ${paidFromLabel} · UTR ${utr}`,
        timeAgo: 'Just now',
        read: false,
        kind: 'payment',
      };

      setState((prev) => {
        const nextAccounts = prev.accounts.map((acc) => {
          if (acc.id === intent.sourceId) {
            return { ...acc, balance: Number((acc.balance - amount).toFixed(2)) };
          }
          if (intent.targetAccountId && acc.id === intent.targetAccountId) {
            return { ...acc, balance: Number((acc.balance + amount).toFixed(2)) };
          }
          return acc;
        });

        const existingContact = prev.contacts.some(
          (c) => c.upiId.toLowerCase() === intent.upiId.toLowerCase()
        );

        const nextContacts =
          !existingContact && intent.category === 'transfer'
            ? [
                {
                  id: `c_${Date.now()}`,
                  name: intent.recipientName,
                  phone: intent.upiId.replace(/\D/g, '').slice(-10) || '—',
                  upiId: intent.upiId,
                  initials: intent.recipientName
                    .split(' ')
                    .map((p) => p[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2),
                  avatarBg: '#5f259f',
                  lastPaid: `₹${amount.toLocaleString('en-IN')}`,
                },
                ...prev.contacts,
              ]
            : prev.contacts.map((c) =>
                c.upiId.toLowerCase() === intent.upiId.toLowerCase()
                  ? { ...c, lastPaid: `₹${amount.toLocaleString('en-IN')}` }
                  : c
              );

        return {
          ...prev,
          accounts: nextAccounts,
          contacts: nextContacts,
          upiLiteBalance:
            intent.sourceId === 'upi_lite'
              ? Number((prev.upiLiteBalance - amount).toFixed(2))
              : prev.upiLiteBalance,
          walletBalance:
            intent.sourceId === 'wallet'
              ? Number((prev.walletBalance - amount).toFixed(2))
              : prev.walletBalance,
          goldGrams: intent.goldGrams
            ? Number((prev.goldGrams + intent.goldGrams).toFixed(4))
            : prev.goldGrams,
          transactions: [newTxn, ...prev.transactions],
          rewards: unlockedReward ? [unlockedReward, ...prev.rewards] : prev.rewards,
          notifications: [newNotif, ...prev.notifications],
        };
      });

      return { ok: true, transaction: newTxn, unlockedReward };
    },
    [state.accounts, state.upiLiteBalance, state.walletBalance]
  );

  const topUpUpiLite = useCallback(
    (amount: number, sourceAccountId: string): PaymentExecutionResult => {
      const sourceAcc = state.accounts.find((a) => a.id === sourceAccountId);
      if (!sourceAcc) return { ok: false, error: 'Source bank account not found.' };
      if (sourceAcc.balance < amount) {
        return { ok: false, error: `Insufficient balance in ${sourceAcc.shortName} Bank.` };
      }
      if (state.upiLiteBalance + amount > 2000) {
        return { ok: false, error: 'UPI Lite balance cannot exceed ₹2,000 limit.' };
      }

      const utr = generateUtr();
      const newTxn: Transaction = {
        id: `txn_${Date.now()}`,
        title: 'UPI Lite Top-up',
        subtitle: 'Added to UPI Lite',
        amount,
        type: 'debit',
        category: 'wallet',
        status: 'SUCCESS',
        timestamp: new Date().toISOString(),
        utr,
        upiId: 'upilite@phonepe',
        paidFrom: `${sourceAcc.shortName} Bank ••${sourceAcc.accountLast4}`,
      };

      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === sourceAccountId
            ? { ...a, balance: Number((a.balance - amount).toFixed(2)) }
            : a
        ),
        upiLiteBalance: Number((prev.upiLiteBalance + amount).toFixed(2)),
        transactions: [newTxn, ...prev.transactions],
      }));

      return { ok: true, transaction: newTxn };
    },
    [state.accounts, state.upiLiteBalance]
  );

  const topUpWallet = useCallback(
    (amount: number, sourceAccountId: string): PaymentExecutionResult => {
      const sourceAcc = state.accounts.find((a) => a.id === sourceAccountId);
      if (!sourceAcc) return { ok: false, error: 'Source bank account not found.' };
      if (sourceAcc.balance < amount) {
        return { ok: false, error: `Insufficient balance in ${sourceAcc.shortName} Bank.` };
      }

      const utr = generateUtr();
      const newTxn: Transaction = {
        id: `txn_${Date.now()}`,
        title: 'PhonePe Wallet Top-up',
        subtitle: 'Added to wallet',
        amount,
        type: 'debit',
        category: 'wallet',
        status: 'SUCCESS',
        timestamp: new Date().toISOString(),
        utr,
        upiId: 'wallet@phonepe',
        paidFrom: `${sourceAcc.shortName} Bank ••${sourceAcc.accountLast4}`,
      };

      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === sourceAccountId
            ? { ...a, balance: Number((a.balance - amount).toFixed(2)) }
            : a
        ),
        walletBalance: Number((prev.walletBalance + amount).toFixed(2)),
        transactions: [newTxn, ...prev.transactions],
      }));

      return { ok: true, transaction: newTxn };
    },
    [state.accounts]
  );

  const sellGold = useCallback(
    (grams: number, inrAmount: number): PaymentExecutionResult => {
      if (grams <= 0 || grams > state.goldGrams) {
        return { ok: false, error: 'Not enough gold balance to sell.' };
      }
      const utr = generateUtr();
      const target = primaryAccount;
      const newTxn: Transaction = {
        id: `txn_${Date.now()}`,
        title: '24K Digital Gold Sold',
        subtitle: `${grams.toFixed(4)} g sold · Credited to ${target.shortName}`,
        amount: inrAmount,
        type: 'credit',
        category: 'gold',
        status: 'SUCCESS',
        timestamp: new Date().toISOString(),
        utr,
        upiId: 'goldvault@phonepe',
        paidFrom: `${target.shortName} Bank ••${target.accountLast4}`,
      };

      setState((prev) => ({
        ...prev,
        goldGrams: Math.max(0, Number((prev.goldGrams - grams).toFixed(4))),
        accounts: prev.accounts.map((a) =>
          a.id === target.id
            ? { ...a, balance: Number((a.balance + inrAmount).toFixed(2)) }
            : a
        ),
        transactions: [newTxn, ...prev.transactions],
      }));

      return { ok: true, transaction: newTxn };
    },
    [primaryAccount, state.goldGrams]
  );

  const scratchReward = useCallback((rewardId: string) => {
    let found: RewardCard | undefined;
    setState((prev) => {
      const target = prev.rewards.find((r) => r.id === rewardId);
      if (!target || target.scratched) {
        found = target;
        return prev;
      }
      found = {
        ...target,
        scratched: true,
        expiryText: target.amount > 0 ? 'Credited to Wallet' : 'Unlocked',
      };
      const bonusTxn: Transaction | null =
        target.amount > 0
          ? {
              id: `txn_cb_${Date.now()}`,
              title: 'Cashback Earned',
              subtitle: target.partner,
              amount: target.amount,
              type: 'credit',
              category: 'cashback',
              status: 'SUCCESS',
              timestamp: new Date().toISOString(),
              utr: generateUtr(),
              upiId: 'rewards@phonepe',
              paidFrom: 'PhonePe Wallet',
            }
          : null;

      return {
        ...prev,
        rewards: prev.rewards.map((r) => (r.id === rewardId ? found! : r)),
        walletBalance:
          target.amount > 0
            ? Number((prev.walletBalance + target.amount).toFixed(2))
            : prev.walletBalance,
        totalCashback: target.amount > 0 ? prev.totalCashback + target.amount : prev.totalCashback,
        transactions: bonusTxn ? [bonusTxn, ...prev.transactions] : prev.transactions,
      };
    });
    return found;
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    setState(DEFAULT_STATE);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    showToast('Account & demo balances reset');
  }, [showToast]);

  return (
    <PhonePeContext.Provider
      value={{
        userAccount: state.userAccount,
        accounts: state.accounts,
        primaryAccount,
        contacts: state.contacts,
        transactions: state.transactions,
        rewards: state.rewards,
        notifications: state.notifications,
        unreadAlertsCount,
        walletBalance: state.walletBalance,
        upiLiteBalance: state.upiLiteBalance,
        goldGrams: state.goldGrams,
        upiPin: state.upiPin,
        city: state.city,
        totalCashback: state.totalCashback,
        toastMessage,
        showToast,
        completeOnboarding,
        updateAvatar,
        logout,
        setCity,
        setPrimaryAccount,
        changeUpiPin,
        verifyPin,
        executePayment,
        topUpUpiLite,
        topUpWallet,
        scratchReward,
        markAllNotificationsRead,
        markNotificationRead,
        sellGold,
        resetDemoData,
      }}
    >
      {children}
    </PhonePeContext.Provider>
  );
}

export function usePhonePe() {
  const ctx = useContext(PhonePeContext);
  if (!ctx) throw new Error('usePhonePe must be used within PhonePeProvider');
  return ctx;
}
