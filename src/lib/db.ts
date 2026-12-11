import bcrypt from "bcryptjs";
import type {
  Category,
  StoreData,
  User,
  Listing,
  Order,
  ChatMessage,
  DealStatus,
} from "./types";
import { DEFAULT_CRYPTO_WALLETS, isFreelanceCategory } from "./types";
import {
  loadRawStore,
  saveRawStore,
  persistenceMode,
  estimateStoreBytes,
} from "./store-backend";
import { avatarDataUrl, listingCoverDataUrl } from "./placeholders";
import { slimInlineListingMedia } from "./store-slim";

function isFreelanceListing(l: Pick<Listing, "cat" | "listingType">): boolean {
  return (
    isFreelanceCategory(l.cat) || (l.listingType || "account") === "service"
  );
}

let writeQueue: Promise<unknown> = Promise.resolve();

/** Isolate-local cache — avoids repeat Neon fetch + normalize (Worker CPU 1102). */
const STORE_CACHE_TTL_MS = 2_500;
let storeCache: { data: StoreData; expiresAt: number } | null = null;

export function invalidateStoreCache() {
  storeCache = null;
}

function putStoreCache(data: StoreData) {
  storeCache = { data, expiresAt: Date.now() + STORE_CACHE_TTL_MS };
}

async function ensureStore(): Promise<StoreData> {
  // Never invent an offline marketplace. If Postgres is configured, a missing
  // row bootstraps accounts only (createSeed has zero listings). Connection
  // errors must throw — do not fall back to demo cards.
  const existing = await loadRawStore();
  if (existing) return existing;
  const seed = await createSeed();
  await saveRawStore(seed);
  return seed;
}

export { persistenceMode, estimateStoreBytes };

async function createSeed(): Promise<StoreData> {
  const adminHash = await bcrypt.hash("admin123", 10);
  const buyerHash = await bcrypt.hash("buyer123", 10);
  const sellerHash = await bcrypt.hash("seller123", 10);
  const now = new Date().toISOString();

  const users: User[] = [
    {
      id: 1,
      email: "admin@socialsflip.com",
      passwordHash: adminHash,
      name: "SocialsFlip Admin",
      role: "admin",
      country: "",
      bio: "Escrow moderator",
      phone: "",
      avatarUrl: avatarDataUrl("SocialsFlip Admin", true),
      verified: true,
      rating: 5,
      reviewCount: 0,
      dummy: false,
      official: true,
      joinedAt: now,
      active: true,
      paymentMethods: [],
    },
    {
      id: 2,
      email: "store@socialsflip.com",
      passwordHash: sellerHash,
      name: "SocialsFlip",
      role: "seller",
      country: "",
      bio: "Official SocialsFlip store. Items sold by SocialsFlip are sold and delivered directly by us.",
      phone: "",
      avatarUrl: avatarDataUrl("SocialsFlip", true),
      verified: true,
      rating: 5,
      reviewCount: 12,
      dummy: false,
      official: true,
      joinedAt: now,
      active: true,
      paymentMethods: [],
    },
    {
      id: 3,
      email: "buyer@demo.com",
      passwordHash: buyerHash,
      name: "Demo Buyer",
      role: "buyer",
      country: "Pakistan",
      bio: "",
      phone: "",
      avatarUrl: avatarDataUrl("Demo Buyer"),
      verified: false,
      rating: 0,
      reviewCount: 0,
      dummy: false,
      joinedAt: now,
      active: true,
      paymentMethods: [],
    },
  ];

  // Fresh installs start with an empty marketplace — never seed dummy
  // sellers or demo listings into production.
  const listings: Listing[] = [];
  const nid = 10;

  return {
    fee: 5,
    settings: {
      fee: 5,
      feeRevised: true,
      allowDirectPayToSeller: false,
      autoDetectCrypto: false,
      paymentWindowMins: 60,
      autoHoldOnProof: false,
      deliveryWindowHours: 24,
      escrowHoldDays: 7,
      googleClientId: "",
      cryptoWallets: DEFAULT_CRYPTO_WALLETS.map((w) => ({ ...w })),
    },
    nid,
    users,
    applications: [],
    listings,
    orders: [],
    privateRequests: [],
    inquiries: [],
    offers: [],
    reviews: [],
    posts: [
      {
        id: 1,
        title: "How SocialsFlip escrow protects buyers",
        body: "Every marketplace order is held in escrow until you confirm delivery. Our admin moderators sit in the deal chat with you and the seller.",
        createdAt: now,
      },
      {
        id: 2,
        title: "USDT TRC20 vs BEP20 — pay on the right network",
        body: "SocialsFlip escrow accepts USDT on Tron (TRC20) and BNB Smart Chain (BEP20) only. Always match the network shown at checkout. Sending on the wrong network can permanently lose funds.",
        createdAt: now,
      },
    ],
  };
}

/** Flip profiles to verified once their ID wait has passed. */
export function settleIdVerification(data: StoreData): boolean {
  const now = Date.now();
  let changed = false;
  for (const user of data.users) {
    if (user.verified || !user.idVerifyAt) continue;
    const at = Date.parse(user.idVerifyAt);
    if (Number.isFinite(at) && at <= now) {
      user.verified = true;
      changed = true;
    }
  }
  return changed;
}

export async function readStore(): Promise<StoreData> {
  if (storeCache && storeCache.expiresAt > Date.now()) {
    return storeCache.data;
  }
  const data = normalizeStore(await ensureStore());
  const needsPersist =
    purgeDummyMarketplace(data) || settleIdVerification(data);
  if (!needsPersist) {
    putStoreCache(data);
    return data;
  }
  const run = writeQueue.then(async () => {
    const fresh = normalizeStore(await ensureStore());
    const dirty =
      purgeDummyMarketplace(fresh) || settleIdVerification(fresh);
    if (dirty) await saveRawStore(fresh);
    putStoreCache(fresh);
    return fresh;
  });
  writeQueue = run.catch(() => undefined);
  return run;
}

export async function updateStore(
  mutator: (data: StoreData) => void | Promise<void>,
  opts?: { slimBudget?: number }
): Promise<StoreData> {
  const slimBudget = opts?.slimBudget ?? 3;
  const run = writeQueue.then(async () => {
    invalidateStoreCache();
    const data = normalizeStore(await ensureStore());
    purgeDummyMarketplace(data);
    await mutator(data);
    normalizeStore(data);
    purgeDummyMarketplace(data);
    // Peel heavy inline covers off the monolith on write (budgeted).
    if (slimBudget > 0) await slimInlineListingMedia(data, slimBudget);
    await saveRawStore(data);
    putStoreCache(data);
    return data;
  });
  writeQueue = run.catch(() => undefined);
  return run;
}

export function nextId(data: StoreData): number {
  const id = data.nid++;
  return id;
}

export function publicUser(
  u: User,
  includePayMethods = false,
  opts?: { revealDummy?: boolean; includeWallet?: boolean }
) {
  const self = !!opts?.includeWallet;
  return {
    id: u.id,
    email: u.email,
    username: u.username || "",
    name: u.name,
    role: u.role,
    country: u.country,
    bio: u.bio,
    phone: u.phone,
    avatarUrl: u.avatarUrl || avatarDataUrl(u.name, u.verified),
    verified: u.verified,
    rating: u.rating,
    reviewCount: u.reviewCount,
    // Never expose dummy badge on public storefront.
    dummy: opts?.revealDummy ? !!u.dummy : false,
    official: !!u.official,
    joinedAt: u.joinedAt,
    active: u.active,
    completedDeals: u.completedDeals || 0,
    walletBalance: opts?.includeWallet ? Number(u.walletBalance || 0) : undefined,
    emailVerified: !!u.emailVerified,
    google: !!u.googleSub,
    idStatus: self
      ? u.verified
        ? "verified"
        : u.idSubmittedAt
          ? "pending"
          : "none"
      : undefined,
    idVerifyAt: self ? u.idVerifyAt || "" : undefined,
    notifyOnlineStyle: self
      ? u.notifyOnlineStyle === "inbox_only"
        ? "inbox_only"
        : "onscreen"
      : undefined,
    notifySound: self ? u.notifySound !== false : undefined,
    paymentMethods: includePayMethods
      ? (u.paymentMethods || []).filter((m) => m.enabled)
      : undefined,
  };
}

/** Migrate older store files so new fields always exist. */
export function normalizeStore(data: StoreData): StoreData {
  if (!data.settings) {
    data.settings = {
      fee: data.fee ?? 10,
      allowDirectPayToSeller: false,
      autoDetectCrypto: false,
      paymentWindowMins: 60,
      autoHoldOnProof: false,
      deliveryWindowHours: 24,
      escrowHoldDays: 7,
      cryptoWallets: DEFAULT_CRYPTO_WALLETS.map((w) => ({ ...w })),
    };
  }
  if (!data.settings.paymentWindowMins) data.settings.paymentWindowMins = 60;
  if (data.settings.autoHoldOnProof === undefined)
    data.settings.autoHoldOnProof = false;
  if (!data.settings.deliveryWindowHours)
    data.settings.deliveryWindowHours = 24;
  if (!data.settings.escrowHoldDays) data.settings.escrowHoldDays = 7;
  if (data.settings.googleClientId === undefined) data.settings.googleClientId = "";
  if (!data.offers) data.offers = [];
  data.settings.allowDirectPayToSeller = false;
  // Keep only TRC20 + BEP20 USDT. Prefer saved address; else platform defaults.
  const prev = data.settings.cryptoWallets || [];
  data.settings.cryptoWallets = DEFAULT_CRYPTO_WALLETS.map((def) => {
    const old =
      prev.find((w) => w.asset === def.asset) ||
      (def.asset === "USDT_BEP20"
        ? prev.find((w) => String(w.asset).includes("BEP") || String(w.asset).includes("BSC"))
        : undefined);
    return {
      ...def,
      address: (old?.address || def.address || "").trim(),
      enabled: old?.enabled ?? true,
    };
  });
  // Never overwrite an admin-chosen fee. Only default when missing/invalid.
  if (typeof data.settings.fee !== "number" || Number.isNaN(data.settings.fee)) {
    data.settings.fee = typeof data.fee === "number" && !Number.isNaN(data.fee) ? data.fee : 5;
  }
  data.settings.feeRevised = true;
  data.fee = data.settings.fee;
  if (!data.walletDeposits) data.walletDeposits = [];
  if (!data.walletWithdrawals) data.walletWithdrawals = [];
  if (!data.walletLedger) data.walletLedger = [];
  if (!data.notifications) data.notifications = [];
  if (!data.cryptoPayments) data.cryptoPayments = [];
  if (!data.unmatchedTxs) data.unmatchedTxs = [];
  if (!data.cryptoTxLocks) data.cryptoTxLocks = [];
  for (const u of data.users) {
    if (!u.paymentMethods) u.paymentMethods = [];
    if (!u.avatarUrl) u.avatarUrl = avatarDataUrl(u.name, u.verified);
    if (typeof u.walletBalance !== "number" || Number.isNaN(u.walletBalance)) {
      u.walletBalance = 0;
    }
    if (typeof u.completedDeals !== "number") u.completedDeals = 0;
    if (!u.blockedUserIds) u.blockedUserIds = [];
    if (!u.blockedEmails) u.blockedEmails = [];
    if (u.notifyOnlineStyle !== "onscreen" && u.notifyOnlineStyle !== "inbox_only") {
      u.notifyOnlineStyle = "onscreen";
    }
    if (u.notifySound === undefined) u.notifySound = true;
  }
  const taken = new Set<string>();
  for (const u of data.users) {
    let name = (u.username || "").trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(name)) {
      const fromEmail = (u.email || "").split("@")[0] || "";
      name = (fromEmail || u.name || "user")
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, "")
        .slice(0, 16);
      if (name.length < 3) name = `user${u.id}`;
    }
    let pick = name;
    let n = 2;
    while (taken.has(pick)) pick = `${name.slice(0, 16)}${n++}`.slice(0, 20);
    u.username = pick;
    taken.add(pick);
  }
  for (const l of data.listings) {
    if (!l.images) l.images = [];
    if (!Array.isArray(l.seoTags)) l.seoTags = [];
    else {
      l.seoTags = l.seoTags
        .map((t) => String(t || "").trim())
        .filter(Boolean)
        .slice(0, 3);
    }
    if (l.stock === undefined || l.stock === null) l.stock = 1;
    if (l.soldCount === undefined || l.soldCount === null) l.soldCount = 0;
    if (!l.listingType) {
      l.listingType =
        l.cat === "freelance"
          ? "service"
          : l.cat === "other"
            ? "tool"
            : "account";
    }
    // Accept legacy alias
    if ((l.listingType as string) === "freelance") l.listingType = "service";
    if (l.cat === "freelance") l.listingType = "service";
    if (isFreelanceListing(l)) {
      // Gigs are not limited by stock inventory
      if ((l.stock ?? 0) < 100) l.stock = 9999;
    }
    if (l.deliveryDays === undefined || l.deliveryDays === null) {
      l.deliveryDays = l.listingType === "service" ? 3 : 0;
    }
    if (l.revisions === undefined || l.revisions === null) {
      l.revisions = l.listingType === "service" ? 1 : 0;
    }
    if (!l.img) l.img = listingCoverDataUrl(l.cat, l.title);
    if (l.handlePublic === undefined) l.handlePublic = false;
  }
  // Migrate legacy service gigs that lived under platform cats → Freelance board
  for (const l of data.listings) {
    if (
      l.listingType === "service" &&
      l.cat !== "freelance" &&
      l.cat !== "other"
    ) {
      l.cat = "freelance";
    }
  }
  for (const o of data.orders) {
    o.paymentMode = "escrow_crypto";
    if (o.selectedPayMethodId === undefined) o.selectedPayMethodId = null;
    if (!o.paymentInstructions) o.paymentInstructions = "";
    if (!o.paymentProof) o.paymentProof = "";
    if (o.buyerMarkedPaid === undefined) o.buyerMarkedPaid = !!o.paymentProof;
    if (o.paymentWindowMins === undefined) o.paymentWindowMins = data.settings.paymentWindowMins || 60;
    if (o.paymentDueAt === undefined) {
      o.paymentDueAt = o.createdAt
        ? new Date(
            new Date(o.createdAt).getTime() + o.paymentWindowMins * 60_000
          ).toISOString()
        : null;
    }
    if (o.deliveryWindowHours === undefined)
      o.deliveryWindowHours = data.settings.deliveryWindowHours || 24;
    if (o.deliveryDueAt === undefined) o.deliveryDueAt = null;
    if (o.stockReserved === undefined) o.stockReserved = true;
    if (o.deliveredAt === undefined) o.deliveredAt = null;
    if (o.sellerAcceptedAt === undefined) {
      o.sellerAcceptedAt =
        o.status === "credentials_shared" ||
        o.status === "release_requested" ||
        o.status === "completed" ||
        o.deliveredAt
          ? o.deliveredAt || o.createdAt
          : null;
    }
    if (o.buyerConfirmedAt === undefined) {
      o.buyerConfirmedAt =
        o.status === "completed" || o.status === "release_requested"
          ? o.deliveredAt || o.createdAt
          : null;
    }
    if (o.sellerPaidAt === undefined) o.sellerPaidAt = null;
    if (o.sellerPayoutApprovedAt === undefined) {
      o.sellerPayoutApprovedAt = o.sellerPaidAt || null;
    }
    if (o.buyerRefundedAt === undefined) o.buyerRefundedAt = null;
    if (o.offerId === undefined) o.offerId = null;
    if (!o.seen) o.seen = {};
    if (!o.qty || o.qty < 1) o.qty = 1;
  }
  if (!data.inquiries) data.inquiries = [];
  for (const t of data.inquiries) {
    if (!t.kind) t.kind = "seller";
    if (!t.hiddenFor) t.hiddenFor = [];
    if (!t.hiddenEmails) t.hiddenEmails = [];
    if (t.orderId === undefined) t.orderId = null;
    if (!t.seen) t.seen = {};
  }
  for (const r of data.reviews) {
    if (!r.about) r.about = "seller";
    if (r.buyerId === undefined) r.buyerId = null;
    if (!r.locale) r.locale = "en";
  }
  // Demo multilingual public buyer→seller reviews (shown in buyer's language)
  if (!data.reviews.some((r) => (r.about || "seller") === "seller")) {
    const sellerId =
      data.users.find((u) => u.official && u.role === "seller")?.id ||
      data.users.find((u) => u.role === "seller")?.id ||
      2;
    const listingId =
      data.listings.find((l) => l.sellerId === sellerId && l.listed)?.id ||
      data.listings[0]?.id ||
      10;
    const demos: {
      stars: number;
      text: string;
      who: string;
      locale: string;
      date: string;
    }[] = [
      {
        stars: 5,
        text: "Smooth escrow and fast delivery. Thumbnail pack looked pro.",
        who: "ja***",
        locale: "en",
        date: "2026-10-12",
      },
      {
        stars: 5,
        text: "거래가 안전했고 작업 속도가 빨랐어요. 추천합니다!",
        who: "민***",
        locale: "ko",
        date: "2026-10-18",
      },
      {
        stars: 4,
        text: "خدمة ممتازة والدفع عبر الضمان أعطاني ثقة. سأشتري مرة أخرى.",
        who: "أح***",
        locale: "ar",
        date: "2026-10-22",
      },
      {
        stars: 5,
        text: "Escrow klar und Lieferung pünktlich. Gerne wieder.",
        who: "ma***",
        locale: "de",
        date: "2026-11-02",
      },
      {
        stars: 5,
        text: "Pago en escrow sin problemas. El gig de Reels quedó perfecto.",
        who: "lu***",
        locale: "es",
        date: "2026-11-08",
      },
    ];
    for (const d of demos) {
      data.reviews.push({
        id: nextId(data),
        orderId: 0,
        listingId,
        sellerId,
        about: "seller",
        buyerId: null,
        stars: d.stars,
        text: d.text,
        who: d.who,
        date: d.date,
        locale: d.locale,
      });
    }
    const seller = data.users.find((u) => u.id === sellerId);
    if (seller) {
      const revs = data.reviews.filter(
        (r) => r.sellerId === sellerId && (r.about || "seller") === "seller"
      );
      seller.reviewCount = revs.length;
      seller.rating = revs.reduce((a, r) => a + r.stars, 0) / revs.length;
    }
  }
  return data;
}

export function matchWalletAsset(coin: string): "USDT_TRC20" | "USDT_BEP20" {
  const c = coin.toUpperCase();
  if (c.includes("BEP") || c.includes("BSC") || c.includes("BNB")) return "USDT_BEP20";
  return "USDT_TRC20";
}

function coverVersion(
  l: Pick<Listing, "id" | "updatedAt" | "createdAt" | "img">
) {
  const raw = (l.updatedAt || l.createdAt || String(l.id)).trim();
  return encodeURIComponent(raw.slice(0, 32));
}

export function listingCoverPath(
  l: Pick<Listing, "id" | "updatedAt" | "createdAt" | "img">
) {
  return `/api/listings/${l.id}/cover?v=${coverVersion(l)}`;
}

/** Feed/card image: keep JSON small — real uploads go through /cover. */
function feedSafeImage(
  l: Pick<Listing, "id" | "img" | "cat" | "title" | "updatedAt" | "createdAt">
) {
  const value = (l.img || "").trim();
  if (!value) return listingCoverPath(l);
  if (/^https?:\/\//i.test(value)) return value;
  // Uploaded covers (inline legacy data: or dedicated blob marker) → cover route
  if (
    value.startsWith("data:") ||
    value === "stored" ||
    value === "stored:v1" ||
    value.startsWith("/api/listings/")
  ) {
    return listingCoverPath(l);
  }
  return value;
}

/** Stable public avatar URL for feeds — never embed large JPEG/PNG data URLs. */
export function sellerAvatarFeedUrl(u: {
  id: number;
  name: string;
  verified?: boolean;
  avatarUrl?: string;
  joinedAt?: string;
}) {
  const value = (u.avatarUrl || "").trim();
  if (/^https?:\/\//i.test(value)) return value;
  // Photos (and SVG placeholders) are served from a dedicated route so gig cards
  // always get a real <img> URL instead of a stripped/hidden data URL.
  const stamp = `${value.length}-${(u.joinedAt || "").slice(0, 10)}-${value.slice(5, 28)}`;
  const v = encodeURIComponent(stamp.replace(/[^a-zA-Z0-9._-]+/g, "").slice(0, 40) || String(u.id));
  return `/api/sellers/${u.id}/avatar?v=${v}`;
}

function feedSafeAvatar(
  url: string | undefined,
  name: string,
  verified: boolean,
  userId?: number,
  joinedAt?: string
) {
  if (userId) {
    return sellerAvatarFeedUrl({
      id: userId,
      name,
      verified,
      avatarUrl: url,
      joinedAt,
    });
  }
  const value = (url || "").trim();
  if (!value) return avatarDataUrl(name, verified);
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("data:image/")) return value;
  return avatarDataUrl(name, verified);
}

export function publicListing(
  l: Listing,
  revealHandle = false,
  opts?: { lite?: boolean }
) {
  const freelance = isFreelanceListing(l);
  const handlePublic = !!l.handlePublic;
  const showHandle = revealHandle || handlePublic;
  const lite = !!opts?.lite;
  return {
    id: l.id,
    sellerId: l.sellerId,
    title: l.title,
    cat: l.cat,
    niche: l.niche,
    followers: l.followers,
    monetized: l.monetized,
    teaser: l.teaser,
    price: l.price,
    desc: lite ? "" : l.desc,
    // Always expose the cover route for uploads — raw data: URLs break cards/feeds.
    img: feedSafeImage(l),
    coverUrl: listingCoverPath(l),
    images: lite ? [] : (l.images || []).slice(0, 8),
    seoTags: lite ? [] : (l.seoTags || []).slice(0, 3),
    stock: freelance ? undefined : l.stock ?? 1,
    soldCount: l.soldCount ?? 0,
    listingType: l.listingType || "account",
    deliveryDays: l.deliveryDays ?? (freelance ? 3 : 0),
    revisions: l.revisions ?? (freelance ? 1 : 0),
    isFreelance: freelance,
    soldOut: freelance ? false : (l.stock ?? 1) <= 0,
    status: l.status,
    listed: l.listed,
    createdAt: l.createdAt,
    updatedAt: l.updatedAt || l.createdAt,
    privateHandle: showHandle ? l.privateHandle || null : null,
    handleHidden: !!l.privateHandle && !showHandle,
    handlePublic,
  };
}

export function publicSellerCard(u: User) {
  const base = publicUser(u);
  return {
    ...base,
    avatarUrl: feedSafeAvatar(
      u.avatarUrl,
      u.name,
      u.verified,
      u.id,
      u.joinedAt
    ),
    bio: (u.bio || "").slice(0, 160),
  };
}

export { isFreelanceListing };

export function calcTotals(price: number, _seller: User, feePct: number) {
  const pct = Number.isFinite(feePct) && feePct >= 0 ? feePct : 5;
  const fee = Math.round(price * pct) / 100;
  return { price, fee, total: Math.round((price + fee) * 100) / 100 };
}

export function addSystemMessage(
  order: Order,
  text: string,
  from: ChatMessage["from"] = "admin"
) {
  order.msgs.push({
    id: Date.now() + Math.floor(Math.random() * 1000),
    from,
    text,
    createdAt: new Date().toISOString(),
  });
}

export function setDealStatus(order: Order, status: DealStatus, note?: string) {
  order.status = status;
  // Only reveal private handle once seller shares credentials / delivery starts
  if (status === "credentials_shared") {
    order.handleRevealed = true;
  }
  if (note) addSystemMessage(order, note);
}

/** Put reserved stock back when a deal dies before delivery. */
export function restoreOrderStock(
  data: StoreData,
  order: Order,
  reason: string
) {
  if (order.deliveredAt) return;
  const qty = Math.max(1, Math.floor(order.qty || 1));
  const listing = data.listings.find((l) => l.id === order.listingId);
  if (listing) {
    listing.soldCount = Math.max(0, (listing.soldCount ?? 0) - qty);
  }
  if (!order.stockReserved) {
    addSystemMessage(order, reason);
    return;
  }
  if (listing) {
    listing.stock = (listing.stock ?? 0) + qty;
    if (listing.status === "approved") listing.listed = true;
  }
  if (order.offerId) {
    const offer = data.offers.find((o) => o.id === order.offerId);
    if (offer) {
      offer.stock = (offer.stock ?? 0) + qty;
      if (offer.status === "ordered") offer.status = "open";
    }
  }
  order.stockReserved = false;
  addSystemMessage(order, reason);
}

export const DUMMY_NAMES = [
  "Ayesha Media",
  "Omar Growth Lab",
  "Nova Social Co",
  "PixelReach Studio",
  "BluePeak Creators",
  "Lumen Digital",
  "Crafted Audience",
  "Summit Socials",
  "Orbit Content Hub",
  "Vera Brand Pages",
];

/** True for admin-created / seed dummy sellers (never show on the public storefront). */
export function isDummySeller(
  u: Pick<User, "dummy" | "email" | "name">
): boolean {
  if (u.dummy) return true;
  const email = String(u.email || "").toLowerCase();
  // Seed + admin dummy accounts always use this mailbox pattern.
  if (email.startsWith("dummy.seller.") && email.endsWith("@socialsflip.local")) {
    return true;
  }
  return false;
}

const SEED_OFFICIAL_DEMO_TITLES = new Set(
  [
    "YouTube Gaming Channel — 85K Subs",
    "Instagram Fashion Page — 42K Followers",
    "YouTube Thumbnail Pack (5 designs)",
    "Instagram Reels Editing (up to 60s)",
    "AI Content System Setup (ChatGPT + Sheets)",
    "AI Content System Setup",
  ].map((t) => t.toLowerCase())
);

function isSeedDemoListing(l: Listing, seller: User | undefined): boolean {
  if (seller && isDummySeller(seller)) return true;
  const handle = String(l.privateHandle || "");
  if (/@dummy_/i.test(handle) || /@demo_/i.test(handle)) return true;
  if (/sf-gaming-demo|@sf_fashion_demo/i.test(handle)) return true;
  // Official store seed catalog titles only (not arbitrary seller titles).
  if (seller?.official) {
    const title = String(l.title || "").toLowerCase();
    if (SEED_OFFICIAL_DEMO_TITLES.has(title)) return true;
  }
  // createSeed / admin dummy templates: "… · Nova" / "… · Ayesha" etc.
  if (/ · (nova|ayesha|omar|pixelreach)\b/i.test(String(l.title || ""))) {
    return true;
  }
  return false;
}

/**
 * Strip dummy sellers + seed/demo listings from the live store.
 * Returns true when anything was removed (caller should persist).
 */
export function purgeDummyMarketplace(data: StoreData): boolean {
  const beforeUsers = data.users.length;
  const beforeListings = data.listings.length;
  const byId = new Map(data.users.map((u) => [u.id, u]));
  const dummyIds = new Set(
    data.users.filter((u) => isDummySeller(u)).map((u) => u.id)
  );
  data.listings = data.listings.filter(
    (l) => !dummyIds.has(l.sellerId) && !isSeedDemoListing(l, byId.get(l.sellerId))
  );
  data.users = data.users.filter((u) => !dummyIds.has(u.id));
  return (
    data.users.length !== beforeUsers || data.listings.length !== beforeListings
  );
}

export const DUMMY_LISTING_TEMPLATES: {
  cat: Category;
  title: string;
  niche: string;
  followers: string;
  price: number;
  monetized: boolean;
}[] = [
  {
    cat: "youtube",
    title: "YouTube Tech Reviews — Mid Size",
    niche: "Tech",
    followers: "28,500",
    price: 1299,
    monetized: true,
  },
  {
    cat: "instagram",
    title: "Instagram Lifestyle Page",
    niche: "Lifestyle",
    followers: "61,200",
    price: 750,
    monetized: false,
  },
  {
    cat: "tiktok",
    title: "TikTok Viral Clips Account",
    niche: "Entertainment",
    followers: "190,000",
    price: 2100,
    monetized: true,
  },
  {
    cat: "x",
    title: "X News & Trends Account",
    niche: "News",
    followers: "44,000",
    price: 480,
    monetized: false,
  },
  {
    cat: "other",
    title: "Canva Pro Shared Seat (30 days)",
    niche: "Subscriptions",
    followers: "N/A",
    price: 199,
    monetized: false,
  },
  {
    cat: "freelance",
    title: "YouTube Thumbnail Pack (5 designs)",
    niche: "Thumbnail design",
    followers: "",
    price: 49,
    monetized: false,
  },
  {
    cat: "freelance",
    title: "Instagram Reels Editing (up to 60s)",
    niche: "Reels editing",
    followers: "",
    price: 35,
    monetized: false,
  },
];
