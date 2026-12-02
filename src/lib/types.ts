export type Role = "buyer" | "seller" | "admin";

export type ListingStatus = "pending" | "approved" | "draft" | "rejected";

export type DealStatus =
  | "awaiting_payment"
  | "funds_held"
  | "credentials_shared"
  /** Buyer confirmed receipt and asked escrow to pay the seller. */
  | "release_requested"
  | "completed"
  | "disputed"
  | "cancelled"
  | "refunded";

export type MessageRole = "buyer" | "seller" | "admin";

export type PrivateRequestStatus = "none" | "requested" | "approved" | "denied";

export type PaymentMode = "escrow_crypto";

/** Only USDT on Tron (TRC20) and BNB Smart Chain (BEP20). */
export type CryptoAsset = "USDT_TRC20" | "USDT_BEP20";

export interface CryptoWallet {
  asset: CryptoAsset;
  address: string;
  label: string;
  network: string;
  enabled: boolean;
}

export interface SellerPaymentMethod {
  id: string;
  type: string;
  label: string;
  details: string;
  enabled: boolean;
}

export interface PlatformSettings {
  /** Percent added to every order. Standard rate is 5. */
  fee: number;
  /** Set after the platform fee was moved to 5% so a later admin change is kept. */
  feeRevised?: boolean;
  cryptoWallets: CryptoWallet[];
  allowDirectPayToSeller: boolean;
  autoDetectCrypto: boolean;
  /** Default payment window for new deals (minutes). */
  paymentWindowMins: number;
  /** When buyer submits proof, auto move to funds_held (manual verify still recommended). */
  autoHoldOnProof: boolean;
  /** Hours the seller has to accept a new deal (default 24). Not a delivery limit. */
  deliveryWindowHours: number;
  /** Escrow hold guidance for buyers (days until complete — funds not released early). */
  escrowHoldDays: number;
  /**
   * Google Identity Services OAuth Web Client ID.
   * Ends with `.apps.googleusercontent.com`. Env `GOOGLE_CLIENT_ID` still wins when set.
   */
  googleClientId?: string;
}

export const DEFAULT_CRYPTO_WALLETS: CryptoWallet[] = [
  {
    asset: "USDT_TRC20",
    address: "TLj1Esv4stWJNcimvXZDXkP5W9FZfQVpx7",
    label: "USDT (TRC20)",
    network: "Tron",
    enabled: true,
  },
  {
    asset: "USDT_BEP20",
    address: "0x97ff787aa462141bc27660BFDB8b96728B3e0209",
    label: "USDT (BEP20)",
    network: "BNB Smart Chain",
    enabled: true,
  },
];

export const CRYPTO_COIN_OPTIONS = [
  { value: "USDT (TRC20)", asset: "USDT_TRC20" as CryptoAsset },
  { value: "USDT (BEP20)", asset: "USDT_BEP20" as CryptoAsset },
];

export type Category =
  | "youtube"
  | "facebook"
  | "tiktok"
  | "instagram"
  | "x"
  | "ai"
  | "other"
  | "freelance";

/** Browse board: Fiverr-style gigs live under the Freelance Services category. */
export function isFreelanceCategory(cat: string | undefined | null): boolean {
  return cat === "freelance";
}

export interface User {
  id: number;
  email: string;
  /** Login name. Filled for older accounts from the email. */
  username?: string;
  /** bcrypt hash of the one-time recovery code. The code itself is never stored. */
  backupCodeHash?: string;
  passwordHash: string;
  name: string;
  role: Role;
  country: string;
  bio: string;
  phone: string;
  /** Public avatar (data URL or https). */
  avatarUrl: string;
  verified: boolean;
  rating: number;
  reviewCount: number;
  /** Internal flag — never show “dummy” on the public storefront. */
  dummy: boolean;
  official?: boolean;
  joinedAt: string;
  active: boolean;
  paymentMethods: SellerPaymentMethod[];
  /** Personal USDT balance. Credited only after admin approves a deposit. */
  walletBalance?: number;
  /** Completed escrow deals. Moves with each successful close. */
  completedDeals?: number;
  /** User ids this person blocked. */
  blockedUserIds?: number[];
  /** Emails this person blocked (guest buyers). */
  blockedEmails?: string[];
  /** Google account subject. Set when the user continues with Google. */
  googleSub?: string;
  /** True after Google sign-in or after the signup code is entered. */
  emailVerified?: boolean;
  /** bcrypt hash of the one-time email code. Cleared after a successful check. */
  verifyCodeHash?: string;
  /** Private ID photo. Never sent to other users. */
  idDocument?: string;
  /** When the ID photo was stored. */
  idSubmittedAt?: string;
  /** When the profile should flip to verified. Set 5 minutes after ID submit. */
  idVerifyAt?: string;
  /**
   * How activity alerts behave while browsing.
   * onscreen = toast + optional chime; inbox_only = quiet bell inbox only.
   */
  notifyOnlineStyle?: "onscreen" | "inbox_only";
  /** Soft chime when a new notification arrives (only while onscreen style is on). */
  notifySound?: boolean;
}

export type CryptoPayStatus =
  | "waiting"
  | "detected"
  | "confirming"
  | "paid"
  | "expired"
  | "underpaid"
  | "overpaid"
  | "late"
  | "needs_review"
  | "cancelled";

export interface CryptoPayment {
  id: string;
  orderId: number;
  network: CryptoAsset;
  address: string;
  expectedMicro: string;
  receivedMicro: string | null;
  txHash: string | null;
  fromAddress: string | null;
  status: CryptoPayStatus;
  confirmations: number;
  createdAt: string;
  expiresAt: string;
  confirmedAt: string | null;
  blockTime: string | null;
  reason: string | null;
}

export interface UnmatchedTx {
  txHash: string;
  network: CryptoAsset;
  amountMicro: string;
  fromAddress: string;
  toAddress: string;
  blockTime: string | null;
  reason: string;
  confirmations: number;
  createdAt: string;
}

export interface CryptoTxLock {
  txHash: string;
  orderId: number;
}

export interface WalletDeposit {
  id: number;
  userId: number;
  amount: number;
  note: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  network?: CryptoAsset;
  address?: string;
  /** Exact on-chain amount in 6-decimal micro-USDT. */
  expectedMicro?: string;
  txHash?: string | null;
  expiresAt?: string;
  confirmations?: number;
  /** Ledger row created when the deposit was credited. */
  ledgerId?: number | null;
}

export type WalletEntryKind =
  | "deposit"
  | "withdrawal"
  | "withdrawal_cancel"
  | "deal_hold"
  | "deal_refund"
  | "seller_payout"
  | "admin_credit"
  | "admin_debit";

export type WalletEntryStatus =
  | "pending"
  | "confirming"
  | "completed"
  | "failed"
  | "canceled"
  | "refunded";

/** Unified money movement log — marketplace wallet history. */
export interface WalletLedgerEntry {
  id: number;
  userId: number;
  kind: WalletEntryKind;
  status: WalletEntryStatus;
  /** Signed USDT amount (+ credit, − debit). */
  amount: number;
  balanceAfter?: number;
  note: string;
  createdAt: string;
  updatedAt?: string;
  orderId?: number | null;
  depositId?: number | null;
  withdrawalId?: number | null;
  network?: CryptoAsset;
  txHash?: string | null;
  address?: string;
}

export interface WalletWithdrawal {
  id: number;
  userId: number;
  amount: number;
  network: CryptoAsset;
  address: string;
  status: "pending" | "processing" | "paid" | "rejected" | "canceled";
  createdAt: string;
  updatedAt?: string;
  paidAt?: string | null;
  txHash?: string | null;
  note?: string;
  ledgerId?: number | null;
}

export interface SellerApplication {
  id: number;
  name: string;
  email: string;
  phone: string;
  country: string;
  about: string;
  title: string;
  cat: Category;
  price: number;
  desc: string;
  status: "new" | "approved" | "rejected";
  createdAt: string;
}

export type ListingType = "account" | "service" | "tool";

export interface Listing {
  id: number;
  sellerId: number;
  title: string;
  cat: Category;
  niche: string;
  followers: string;
  monetized: boolean;
  teaser: string;
  privateHandle: string;
  /**
   * When true, buyers can see the channel/page URL on the public listing.
   * When false (default), the URL stays hidden until escrow reveals it.
   */
  handlePublic?: boolean;
  price: number;
  desc: string;
  img: string;
  /** Extra gallery images (data URLs / https). */
  images: string[];
  /**
   * Seller-provided Google / SEO search tags for this gig (2–3 short phrases).
   * Used in page keywords and image alt text for Google Images discovery.
   */
  seoTags?: string[];
  /**
   * Units available for accounts/tools (0 = sold out).
   * Freelance gigs ignore stock for buyers — use soldCount instead.
   */
  stock: number;
  /**
   * How many times this gig/listing was purchased (orders opened).
   * Shown on Freelance Services as “X sold” / “purchased by customers”.
   */
  soldCount: number;
  /**
   * account = sell social account
   * service = Fiverr-style freelance gig (growth, editing, AI work…)
   * tool = software / subscription
   */
  listingType: ListingType;
  /** Freelance only: delivery time in days (e.g. 1–14). */
  deliveryDays: number;
  /** Freelance only: included revisions (0 = none). */
  revisions: number;
  status: ListingStatus;
  listed: boolean;
  createdAt: string;
  /** Bumps when cover/details change — used for cover cache busting. */
  updatedAt?: string;
}

export interface ChatMessage {
  id: number;
  from: MessageRole;
  text: string;
  createdAt: string;
}

export interface Order {
  id: number;
  listingId: number;
  /** If opened from a shareable created-deal link. */
  offerId: number | null;
  sellerId: number;
  buyerId: number | null;
  buyerEmail: string;
  buyerName: string;
  title: string;
  /** How many units the buyer reserved in this deal. */
  qty: number;
  det: string;
  coin: string;
  paymentMode: PaymentMode;
  selectedPayMethodId: string | null;
  paymentInstructions: string;
  paymentProof: string;
  /** Buyer clicked “I made the payment”. */
  buyerMarkedPaid: boolean;
  /** ISO deadline for escrow payment window. */
  paymentDueAt: string | null;
  payId?: string | null;
  payStatus?: CryptoPayStatus | null;
  payNetwork?: CryptoAsset | null;
  payAddress?: string | null;
  /** Exact USDT amount in 6-decimal micro units. */
  payExpectedMicro?: string | null;
  payReceivedMicro?: string | null;
  payTxHash?: string | null;
  payConfirmations?: number;
  /** 30 or 60 typical. */
  paymentWindowMins: number;
  /** ISO deadline for the seller to accept. Not a delivery deadline. */
  deliveryDueAt: string | null;
  /** Hours allowed for the seller to respond (copied from settings). */
  deliveryWindowHours: number;
  /** Set when the seller accepts. The deal starts only after this and payment. */
  sellerAcceptedAt?: string | null;
  /** Set when the buyer says the service was received and asks escrow to pay. */
  buyerConfirmedAt?: string | null;
  /** When admin approved and credited the seller wallet (price only; fee stays with platform). */
  sellerPaidAt?: string | null;
  /** When admin approved seller payout (same moment as sellerPaidAt in normal flow). */
  sellerPayoutApprovedAt?: string | null;
  /** When a wallet-paid buyer was refunded back to their balance. */
  buyerRefundedAt?: string | null;
  /** Unit of listing stock reserved for this deal (restored if cancelled/refunded pre-delivery). */
  stockReserved: boolean;
  /** When seller shared credentials / delivered. */
  deliveredAt: string | null;
  price: number;
  fee: number;
  total: number;
  status: DealStatus;
  handleRevealed: boolean;
  privateRequestStatus: PrivateRequestStatus;
  msgs: ChatMessage[];
  createdAt: string;
  /** Last time each person opened this deal room. Keys are u:userId or e:email. */
  seen?: Record<string, string>;
}

export interface PrivateRequest {
  id: number;
  listingId: number;
  buyerEmail: string;
  buyerName: string;
  status: "requested" | "approved" | "denied";
  createdAt: string;
}

/**
 * Pre-deal chat threads:
 * - seller = buyer ↔ named seller ↔ escrow
 * - escrow = buyer ↔ SocialsFlip escrow only (Help & Support)
 */
export interface InquiryThread {
  id: number;
  /** seller = marketplace seller chat; escrow = direct support with escrow */
  kind: "seller" | "escrow";
  /** 0 when kind is escrow (no seller party). */
  sellerId: number;
  listingId: number | null;
  buyerId: number | null;
  buyerEmail: string;
  buyerName: string;
  subject: string;
  status: "open" | "closed";
  msgs: ChatMessage[];
  createdAt: string;
  updatedAt: string;
  /** Linked marketplace order, when this room is about a deal. */
  orderId?: number | null;
  /** Last time each person opened the room. Keys are u:userId or e:email. */
  seen?: Record<string, string>;
  /** User ids who removed this chat from their list. */
  hiddenFor?: number[];
  /** Guest emails who removed this chat from their list. */
  hiddenEmails?: string[];
}

export interface Review {
  id: number;
  orderId: number;
  listingId: number;
  sellerId: number;
  /** Who is being reviewed. */
  about: "seller" | "buyer";
  buyerId: number | null;
  stars: number;
  /** Review body as written by the author (kept in their selected language). */
  text: string;
  who: string;
  date: string;
  /**
   * Locale the author selected when posting (e.g. en, ar, ko).
   * Public pages show the original text in this language — not auto-translated.
   */
  locale: string;
}

export interface BlogPost {
  id: number;
  title: string;
  body: string;
  /** When the post was written/stored. */
  createdAt: string;
  /**
   * Public publish date shown on the blog. May be backdated.
   * Falls back to createdAt when missing (legacy posts).
   */
  publishedAt?: string;
  /**
   * `php` = full PHP landing-page body (safe interpreter → HTML).
   * `plain` = text / fenced code display. Omitted on legacy posts
   * (auto-detected from body).
   */
  format?: "plain" | "php";
  /** Cover / card thumbnail (API path, https, or stored marker). */
  thumbnail?: string;
  /** Extra blog pictures (up to 6; thumbnail + extras = 7). */
  images?: string[];
}

/**
 * Shareable “created deal” — anyone can draft a deal link for a buyer.
 * Buyer opens the link, sees service/price/desc, pays SocialsFlip escrow.
 */
export interface DealOffer {
  id: number;
  token: string;
  creatorId: number;
  listingId: number;
  title: string;
  cat: Category;
  desc: string;
  price: number;
  stock: number;
  monetized: boolean;
  followers: string;
  niche: string;
  privateHandle: string;
  status: "open" | "ordered" | "closed";
  orderId: number | null;
  createdAt: string;
}

/** In-app activity notification for buyers and sellers. */
export interface AppNotification {
  id: number;
  userId: number;
  kind: string;
  title: string;
  body: string;
  href?: string;
  read: boolean;
  createdAt: string;
}

export interface StoreData {
  fee: number;
  settings: PlatformSettings;
  nid: number;
  users: User[];
  applications: SellerApplication[];
  listings: Listing[];
  orders: Order[];
  privateRequests: PrivateRequest[];
  inquiries: InquiryThread[];
  offers: DealOffer[];
  reviews: Review[];
  posts: BlogPost[];
  walletDeposits?: WalletDeposit[];
  walletWithdrawals?: WalletWithdrawal[];
  walletLedger?: WalletLedgerEntry[];
  notifications?: AppNotification[];
  cryptoPayments?: CryptoPayment[];
  unmatchedTxs?: UnmatchedTx[];
  cryptoTxLocks?: CryptoTxLock[];
}

export const CATEGORIES: [Category, string][] = [
  ["youtube", "YouTube"],
  ["facebook", "Facebook"],
  ["tiktok", "TikTok"],
  ["instagram", "Instagram"],
  ["x", "X (Twitter)"],
  ["ai", "AI Tools"],
  ["freelance", "Freelance Services"],
  ["other", "Subscriptions & Other"],
];

/** UI labels for listing kinds. */
export const LISTING_TYPE_LABEL: Record<ListingType, string> = {
  account: "Account for sale",
  service: "Freelance gig",
  tool: "Tool / subscription",
};

/**
 * Quick-pick gig ideas when posting under Freelance Services
 * (or legacy service listings).
 */
export const FREELANCE_GIG_IDEAS: string[] = [
  "YouTube thumbnail design",
  "YouTube video editing",
  "Instagram Reels editing",
  "Facebook page management",
  "TikTok growth / clips",
  "AI content system setup",
  "Social media management",
  "Custom freelance gig",
];

export const DEAL_STATUS_LABEL: Record<DealStatus, string> = {
  awaiting_payment: "Awaiting Payment",
  funds_held: "Funds Held in Escrow",
  credentials_shared: "Delivered to Buyer",
  release_requested: "Buyer Received",
  completed: "Deal Complete",
  disputed: "Disputed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export const DEAL_FLOW: DealStatus[] = [
  "awaiting_payment",
  "funds_held",
  "credentials_shared",
  "release_requested",
  "completed",
];
