export type NavTab = 'home' | 'history' | 'wealth' | 'insurance' | 'rewards';

export interface UserAccount {
  isAuthenticated: boolean;
  phone: string; // 10-digit Indian mobile number
  name: string;
  avatarUrl: string;
  age: number | null;
  dob?: string; // YYYY-MM-DD
  primaryUpi: string;
  altUpis: string[];
}

export type BankCode = 'HDFC' | 'SBI' | 'ICICI' | 'AXIS';

export interface BankAccount {
  id: string;
  bankName: string;
  shortName: string;
  bankCode: BankCode;
  accountLast4: string;
  accountType: 'Savings' | 'Current';
  ifsc: string;
  branch: string;
  balance: number;
  upiPinLength: 4 | 6;
  isPrimary: boolean;
  accentColor: string;
  upiHandle: string;
}

export interface Contact {
  id: string;
  name: string;
  phone: string;
  upiId: string;
  initials: string;
  avatarBg: string;
  lastPaid?: string;
  isMerchant?: boolean;
  verifiedName?: string;
}

export type TransactionType = 'debit' | 'credit';
export type TransactionCategory =
  | 'transfer'
  | 'merchant'
  | 'recharge'
  | 'bill'
  | 'cashback'
  | 'gold'
  | 'self'
  | 'wallet';

export interface Transaction {
  id: string;
  title: string;
  subtitle: string;
  amount: number;
  type: TransactionType;
  category: TransactionCategory;
  status: 'SUCCESS' | 'PENDING' | 'FAILED';
  timestamp: string; // ISO string
  utr: string;
  upiId: string;
  paidFrom: string; // e.g., "HDFC Bank ••4821" or "UPI Lite"
  note?: string;
  cashbackEarned?: number;
}

export interface RewardCard {
  id: string;
  title: string;
  partner: string;
  amount: number; // 0 if coupon only
  couponCode?: string;
  description: string;
  scratched: boolean;
  earnedDate: string;
  expiryText: string;
  accent: 'purple' | 'teal' | 'amber';
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timeAgo: string;
  read: boolean;
  kind: 'payment' | 'offer' | 'alert' | 'bill';
}

export interface RechargePlan {
  id: string;
  operator: 'Jio' | 'Airtel' | 'Vi' | 'BSNL';
  price: number;
  validity: string;
  data: string;
  category: 'Popular' | 'Data' | 'Unlimited' | 'Annual';
  benefits: string;
}

export type BillerId =
  | 'mobile'
  | 'dth'
  | 'electricity'
  | 'creditcard'
  | 'rent'
  | 'loan'
  | 'cylinder'
  | 'broadband'
  | 'water'
  | 'fastag'
  | 'cable'
  | 'education';

export interface BillerConfig {
  id: BillerId;
  label: string;
  shortLabel: string;
  group: 'popular' | 'more';
  placeholder: string;
  inputLabel: string;
  providers: string[];
  sampleBillAmount: number;
  sampleName: string;
}

export interface PaymentIntent {
  recipientName: string;
  upiId: string;
  amount: number;
  note?: string;
  category: TransactionCategory;
  subtitle?: string;
  sourceId: string; // bankAccount.id | 'upi_lite' | 'wallet'
  targetAccountId?: string; // for self transfer
  goldGrams?: number;
  isCredit?: boolean;
}

export type PinRequestMode =
  | { kind: 'payment'; intent: PaymentIntent }
  | { kind: 'balance'; accountId: string }
  | { kind: 'topup_lite'; amount: number; sourceAccountId: string }
  | { kind: 'topup_wallet'; amount: number; sourceAccountId: string };
