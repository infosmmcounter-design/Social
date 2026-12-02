"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { api } from "@/lib/api";
import { money } from "@/lib/constants";
import {
  CATEGORIES,
    isFreelanceCategory,
  type CryptoWallet,
  type DealStatus,
} from "@/lib/types";
import { dealStatusKey } from "@/lib/i18n/deal-status";
import { LocaleLink as Link } from "@/components/LocaleLink";
import { useLang } from "@/components/LanguageProvider";
import { withLocalePrefix } from "@/lib/i18n/locale-path";
import { AdminCrypto } from "@/components/AdminCrypto";
import { readListingImageFile } from "@/lib/image-upload";
import { MAX_BLOG_EXTRA_IMAGES } from "@/lib/blog-constants";

const PHP_BLOG_STARTER = `<?php
$pageUrl = 'https://socialsflip.com/';
$marketplaceUrl = 'https://socialsflip.com/';
$brandName = 'SocialsFlip';
$pageTitle = 'Your PHP blog title | SocialsFlip';
$metaDescription = 'Short description for search engines.';
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= htmlspecialchars($pageTitle, ENT_QUOTES, 'UTF-8') ?></title>
  <meta name="description" content="<?= htmlspecialchars($metaDescription, ENT_QUOTES, 'UTF-8') ?>">
  <style>
    body{margin:0;font:16px/1.6 system-ui,sans-serif;color:#182230;background:#f5f7fb}
    .wrap{max-width:880px;margin:0 auto;padding:40px 20px}
    a{color:#315efb}
  </style>
</head>
<body>
  <div class="wrap">
    <h1><?= htmlspecialchars($pageTitle, ENT_QUOTES, 'UTF-8') ?></h1>
    <p>Write your article HTML here. PHP variables above are filled in automatically.</p>
    <p><a href="<?= htmlspecialchars($marketplaceUrl, ENT_QUOTES, 'UTF-8') ?>">Visit <?= htmlspecialchars($brandName, ENT_QUOTES, 'UTF-8') ?></a></p>
  </div>
</body>
</html>
`;

function todayInputDate() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function emptyBlogForm() {
  return {
    title: "",
    body: "",
    format: "php" as "php" | "plain",
    publishedAt: todayInputDate(),
    thumbnail: "",
    images: Array.from({ length: MAX_BLOG_EXTRA_IMAGES }, () => "") as string[],
  };
}

type Tab =
  | "dash"
  | "apps"
  | "sellers"
  | "listings"
  | "orders"
  | "created"
  | "chats"
  | "dummy"
  | "requests"
  | "reviews"
  | "blog"
  | "people"
  | "crypto"
  | "set";

type OrderBucket = "all" | "pending" | "payout" | "completed" | "disputed" | "unresponded";

type AdminOrder = {
  id: number;
  title: string;
  total: number;
  price?: number;
  status: DealStatus;
  fee: number;
  buyerName?: string;
  buyerEmail?: string;
  sellerId?: number;
  createdAt?: string;
  sellerPaidAt?: string | null;
  msgs?: { id: number; from: string; text: string; createdAt: string }[];
};

const PENDING_STATUSES: DealStatus[] = [
  "awaiting_payment",
  "funds_held",
  "credentials_shared",
  "release_requested",
];

function orderNeedsAdminReply(o: AdminOrder): boolean {
  if (["completed", "cancelled", "refunded"].includes(o.status)) return false;
  const msgs = o.msgs || [];
  if (!msgs.length) {
    return o.status === "disputed" || o.status === "release_requested";
  }
  return msgs[msgs.length - 1].from !== "admin";
}

export default function AdminPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("dash");
  const [orderBucket, setOrderBucket] = useState<OrderBucket>("pending");
  const [apps, setApps] = useState<
    {
      id: number;
      name: string;
      email: string;
      phone: string;
      country: string;
      about: string;
      title: string;
      cat: string;
      price: number;
      status: string;
    }[]
  >([]);
  const [sellers, setSellers] = useState<
    {
      id: number;
      name: string;
      email?: string;
      country: string;
      bio?: string;
      phone?: string;
      avatarUrl?: string;
      verified: boolean;
      dummy: boolean;
      official: boolean;
      rating: number;
      reviewCount: number;
      listingCount: number;
      joinedAt: string;
    }[]
  >([]);
  const [listings, setListings] = useState<
    {
      id: number;
      title: string;
      cat: string;
      price: number;
      status: string;
      listed: boolean;
      stock?: number;
      soldCount?: number;
      listingType?: string;
      isFreelance?: boolean;
      sellerId?: number;
      niche?: string;
      followers?: string;
      monetized?: boolean;
      teaser?: string;
      desc?: string;
      privateHandle?: string | null;
      deliveryDays?: number;
      revisions?: number;
      coverUrl?: string;
      img?: string;
      images?: string[];
      seoTags?: string[];
      seller?: { name: string; official?: boolean; id?: number } | null;
    }[]
  >([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [requests, setRequests] = useState<
    {
      id: number;
      listingId: number;
      buyerEmail: string;
      buyerName?: string;
      listingTitle?: string;
      status: string;
    }[]
  >([]);
  const [sellerFilter, setSellerFilter] = useState<
    "all" | "real" | "dummy" | "verified"
  >("all");
  const [sellerQ, setSellerQ] = useState("");
  const [posts, setPosts] = useState<
    { id: number; title: string; body?: string; format?: string }[]
  >([]);
  const [settings, setSettings] = useState<{
    fee: number;
    allowDirectPayToSeller: boolean;
    autoDetectCrypto: boolean;
    paymentWindowMins?: number;
    autoHoldOnProof?: boolean;
    deliveryWindowHours?: number;
    escrowHoldDays?: number;
    googleClientId?: string;
    cryptoWallets: (CryptoWallet & { network?: string })[];
  } | null>(null);
  const [offers, setOffers] = useState<
    {
      id: number;
      token: string;
      title: string;
      price: number;
      stock: number;
      status: string;
      orderId: number | null;
      sharePath: string;
      creator: { name: string } | null;
      createdAt: string;
    }[]
  >([]);
  const [reviews, setReviews] = useState<
    {
      id: number;
      orderId: number;
      sellerId: number;
      about?: string;
      stars: number;
      text: string;
      who: string;
      date: string;
      locale?: string;
    }[]
  >([]);
  const [chats, setChats] = useState<
    {
      id: number;
      subject: string;
      sellerName: string;
      buyerName: string;
      buyerEmail: string;
      updatedAt: string;
      status: string;
    }[]
  >([]);
  const [dummyForm, setDummyForm] = useState({
    count: 3,
    listingsPerSeller: 3,
    name: "",
    verified: true,
  });
  const [editingSellerId, setEditingSellerId] = useState<number | null>(null);
  const [editingListingId, setEditingListingId] = useState<number | null>(null);
  const [sellerForm, setSellerForm] = useState({
    name: "",
    email: "",
    password: "seller123",
    country: "Pakistan",
    countryCustom: "",
    bio: "",
    phone: "",
    verified: true,
    dummy: false,
    avatarUrl: "",
    joinedAt: "",
  });
  const emptyListingForm = () => ({
    sellerId: "2",
    title: "",
    cat: "youtube",
    price: "",
    desc: "",
    privateHandle: "",
    niche: "",
    followers: "",
    stock: "1",
    listingType: "account",
    deliveryDays: "3",
    revisions: "1",
    img: "",
    images: ["", ""] as [string, string],
    seoTags: ["", "", ""] as [string, string, string],
    monetized: false,
    teaser: "",
    soldCount: "0",
  });
  const [newListing, setNewListing] = useState(emptyListingForm);
  const [blog, setBlog] = useState(emptyBlogForm);
  const blogBodyRef = useRef<HTMLTextAreaElement | null>(null);
  const [pw, setPw] = useState({ current: "", next: "" });
  const [msg, setMsg] = useState("");

  function insertPhpStarter() {
    const el = blogBodyRef.current;
    const current = blog.body;
    if (!current.trim()) {
      setBlog({ ...blog, format: "php", body: PHP_BLOG_STARTER });
      return;
    }
    if (!el) {
      setBlog({
        ...blog,
        format: "php",
        body:
          current +
          (current.endsWith("\n") ? "" : "\n") +
          PHP_BLOG_STARTER,
      });
      return;
    }
    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const next =
      current.slice(0, start) + PHP_BLOG_STARTER + current.slice(end);
    setBlog({ ...blog, format: "php", body: next });
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + PHP_BLOG_STARTER.length;
      el.setSelectionRange(pos, pos);
    });
  }

  const COUNTRIES = [
    "Pakistan",
    "India",
    "UAE",
    "USA",
    "UK",
    "Saudi Arabia",
    "Bangladesh",
    "Turkey",
    "Other",
  ];
  const STOCK_PRESETS = [1, 5, 10, 25, 30, 50, 100];

  function resetSellerForm() {
    setEditingSellerId(null);
    setSellerForm({
      name: "",
      email: "",
      password: "seller123",
      country: "Pakistan",
      countryCustom: "",
      bio: "",
      phone: "",
      verified: true,
      dummy: false,
      avatarUrl: "",
      joinedAt: "",
    });
  }

  function beginEditSeller(s: (typeof sellers)[number]) {
    setEditingSellerId(s.id);
    const country = s.country || "Pakistan";
    const known = COUNTRIES.includes(country) && country !== "Other";
    setSellerForm({
      name: s.name || "",
      email: s.email || "",
      password: "",
      country: known ? country : country || "",
      countryCustom: known ? "" : country || "",
      bio: s.bio || "",
      phone: s.phone || "",
      verified: !!s.verified,
      dummy: !!s.dummy,
      avatarUrl: s.avatarUrl || "",
      joinedAt: s.joinedAt ? s.joinedAt.slice(0, 10) : "",
    });
    setTab("sellers");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function beginEditListing(id: number) {
    setMsg("");
    try {
      const d = await api<{
        listing: {
          id: number;
          sellerId: number;
          title: string;
          cat: string;
          niche?: string;
          followers?: string;
          monetized?: boolean;
          teaser?: string;
          privateHandle?: string | null;
          price: number;
          desc?: string;
          stock?: number;
          soldCount?: number;
          listingType?: string;
          deliveryDays?: number;
          revisions?: number;
          coverUrl?: string;
          img?: string;
          images?: string[];
          seoTags?: string[];
        };
      }>(`/api/listings/${id}`);
      const l = d.listing;
      const gallery = (l.images || []).filter(Boolean).slice(0, 2);
      const tags = (l.seoTags || []).filter(Boolean).slice(0, 3);
      setEditingListingId(l.id);
      setNewListing({
        sellerId: String(l.sellerId),
        title: l.title || "",
        cat: l.cat || "youtube",
        price: String(l.price ?? ""),
        desc: l.desc || "",
        privateHandle: l.privateHandle || "",
        niche: l.niche || "",
        followers: l.followers || "",
        stock: String(l.stock ?? 1),
        listingType: l.listingType || "account",
        deliveryDays: String(l.deliveryDays ?? 3),
        revisions: String(l.revisions ?? 1),
        img: l.coverUrl || l.img || "",
        images: [gallery[0] || "", gallery[1] || ""],
        seoTags: [tags[0] || "", tags[1] || "", tags[2] || ""],
        monetized: !!l.monetized,
        teaser: l.teaser || "",
        soldCount: String(l.soldCount ?? 0),
      });
      setTab("listings");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not open listing");
    }
  }

  const [err, setErr] = useState("");
  const { t, locale } = useLang();

  useEffect(() => {
    if (!loading && (!user || user.role !== "admin"))
      router.push(withLocalePrefix("/admin/login", locale));
  }, [user, loading, router, locale]);

  const filteredSellers = useMemo(() => {
    const q = sellerQ.trim().toLowerCase();
    return sellers.filter((s) => {
      if (sellerFilter === "real" && s.dummy) return false;
      if (sellerFilter === "dummy" && !s.dummy) return false;
      if (sellerFilter === "verified" && !s.verified) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.country.toLowerCase().includes(q)
      );
    });
  }, [sellers, sellerFilter, sellerQ]);

  async function refresh() {
    const [a, s, l, o, r, b, set, rev, ch, of] = await Promise.all([
      api<{ applications: typeof apps }>("/api/applications"),
      api<{ sellers: typeof sellers }>("/api/admin/sellers"),
      api<{ listings: typeof listings }>("/api/listings?admin=1"),
      api<{ orders: typeof orders }>("/api/orders?scope=admin"),
      api<{ requests: typeof requests }>("/api/private-requests"),
      api<{ posts: typeof posts }>("/api/blog"),
      api<{ settings: NonNullable<typeof settings> }>("/api/admin/settings"),
      api<{ reviews: typeof reviews }>("/api/reviews"),
      api<{ inquiries: typeof chats }>("/api/inquiries?scope=admin"),
      api<{ offers: typeof offers }>("/api/offers?scope=admin"),
    ]);
    setApps(a.applications);
    setSellers(s.sellers);
    setListings(l.listings);
    setOrders(o.orders);
    setRequests(r.requests);
    setPosts(b.posts);
    setSettings(set.settings);
    setReviews(rev.reviews);
    setChats(ch.inquiries);
    setOffers(of.offers);
  }

  async function run(label: string, fn: () => Promise<void>) {
    setErr("");
    setMsg("");
    try {
      await fn();
      if (label) setMsg(label);
      await refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    }
  }

  useEffect(() => {
    if (user?.role === "admin") refresh().catch((e) => setErr(String(e)));
  }, [user]);

  const [people, setPeople] = useState<
    {
      id: number;
      name: string;
      email: string;
      role: string;
      country: string;
      verified: boolean;
      walletBalance: number;
    }[]
  >([]);
  const [deposits, setDeposits] = useState<
    {
      id: number;
      userId: number;
      amount: number;
      note: string;
      status: string;
      network?: string;
      txHash?: string | null;
    }[]
  >([]);
  const [withdrawals, setWithdrawals] = useState<
    {
      id: number;
      userId: number;
      amount: number;
      network: string;
      address: string;
      status: string;
      note?: string;
      txHash?: string | null;
    }[]
  >([]);
  const [walletAmt, setWalletAmt] = useState<Record<number, string>>({});
  const [wdTx, setWdTx] = useState<Record<number, string>>({});

  useEffect(() => {
    setMsg("");
    setErr("");
  }, [tab]);

  async function refreshWallets() {
    const fresh = await api<{
      users: typeof people;
      deposits: typeof deposits;
      withdrawals: typeof withdrawals;
    }>("/api/admin/wallets");
    setPeople(fresh.users || []);
    setDeposits(fresh.deposits || []);
    setWithdrawals(fresh.withdrawals || []);
  }

  useEffect(() => {
    if (tab !== "people" || user?.role !== "admin") return;
    refreshWallets().catch((e) => setErr(e instanceof Error ? e.message : "Failed"));
  }, [tab, user]);

  if (loading || !user) return <p className="sec mut">{t("admin.loading")}</p>;
  if (user.role !== "admin") {
    return <p className="sec mut">{t("admin.redirectLogin")}</p>;
  }

  const held = orders.filter((o) =>
    ["awaiting_payment", "funds_held", "credentials_shared", "release_requested", "disputed"].includes(
      o.status
    )
  );
  const released = orders.filter((o) => o.status === "completed");
  const pendingOrders = orders.filter((o) => PENDING_STATUSES.includes(o.status));
  const payoutOrders = orders.filter((o) => o.status === "completed" && !o.sellerPaidAt);
  const completedOrders = orders.filter((o) => o.status === "completed");
  const disputedOrders = orders.filter((o) => o.status === "disputed");
  const unrespondedOrders = orders.filter(orderNeedsAdminReply);

  const orderBuckets: { key: OrderBucket; label: string; list: AdminOrder[]; hint: string }[] = [
    {
      key: "pending",
      label: t("admin.bucketPending"),
      list: pendingOrders,
      hint: "Payment, escrow, delivery, or release in progress",
    },
    {
      key: "payout",
      label: `${t("admin.bucketPayout")} (${payoutOrders.length})`,
      list: payoutOrders,
      hint: "Deal complete — approve to credit the seller wallet (not automatic)",
    },
    {
      key: "completed",
      label: t("admin.bucketCompleted"),
      list: completedOrders,
      hint: "Finished deals (check payout column / Approve seller payout)",
    },
    {
      key: "disputed",
      label: t("admin.bucketDisputed"),
      list: disputedOrders,
      hint: "Buyer/seller opened a dispute",
    },
    {
      key: "unresponded",
      label: t("admin.bucketUnresponded"),
      list: unrespondedOrders,
      hint: "Last chat message is not from admin, or dispute/release waiting",
    },
    {
      key: "all",
      label: t("admin.bucketAll"),
      list: orders,
      hint: "Every order in the system",
    },
  ];

  const visibleOrders =
    orderBuckets.find((b) => b.key === orderBucket)?.list ?? orders;

  const tabs: [Tab, string][] = [
    ["dash", t("admin.tabDash")],
    ["orders", `${t("admin.tabOrders")}${unrespondedOrders.length ? ` (${unrespondedOrders.length})` : ""}`],
    ["apps", t("admin.tabApps")],
    ["sellers", t("admin.tabSellers")],
    ["people", t("admin.tabPeople")],
    ["listings", t("admin.tabListings")],
    ["crypto", t("admin.tabCrypto")],
    ["created", t("admin.tabCreated")],
    ["chats", t("admin.tabChats")],
    ["dummy", t("admin.tabDummy")],
    ["requests", t("admin.tabRequests")],
    ["reviews", t("admin.tabReviews")],
    ["blog", t("admin.tabBlog")],
    ["set", t("admin.tabSet")],
  ];

  function renderOrderActions(o: AdminOrder) {
    const closed = ["completed", "cancelled", "refunded"].includes(o.status);
    return (
      <td className="row admin-order-actions">
        {o.status === "awaiting_payment" ? (
          <button
            className="btn s"
            type="button"
            onClick={() =>
              run("Funds held. Seller can deliver, then the buyer confirms.", async () => {
                await api(`/api/orders/${o.id}/status`, {
                  method: "POST",
                  json: { status: "funds_held" },
                });
              })
            }
          >
            {t("admin.holdFunds")}
          </button>
        ) : null}
        {o.status === "funds_held" ? (
          <button
            className="btn s buy-go"
            type="button"
            onClick={() =>
              run("Buyer notified to confirm receipt.", async () => {
                await api(`/api/orders/${o.id}/status`, {
                  method: "POST",
                  json: { status: "credentials_shared" },
                });
              })
            }
          >
            {t("admin.delivered")}
          </button>
        ) : null}
        {o.status === "release_requested" || o.status === "credentials_shared" ? (
          <button
            className="btn s g"
            type="button"
            onClick={() =>
              run(
                "Deal marked complete. Seller payout still needs Approve seller payout.",
                async () => {
                  await api(`/api/orders/${o.id}/status`, {
                    method: "POST",
                    json: {
                      status: "completed",
                      note:
                        o.status === "credentials_shared"
                          ? "Admin force-completed after delivery (support). Seller payout not credited yet."
                          : "Admin marked deal complete. Seller payout not credited yet.",
                    },
                  });
                }
              )
            }
          >
            {o.status === "credentials_shared" ? t("admin.forceComplete") : t("admin.markComplete")}
          </button>
        ) : null}
        {o.status === "completed" && !o.sellerPaidAt ? (
          <button
            className="btn s buy-go"
            type="button"
            onClick={() =>
              run("Seller wallet credited for this order.", async () => {
                await api(`/api/orders/${o.id}/status`, {
                  method: "POST",
                  json: { action: "approve_payout" },
                });
              })
            }
          >
            {t("admin.approvePayout")}
          </button>
        ) : null}
        {o.status === "completed" && o.sellerPaidAt ? (
          <span className="pill g" title={o.sellerPaidAt || undefined}>
            {t("admin.payoutApproved")}
          </span>
        ) : null}
        {!closed ? (
          <>
            <button
              className="btn s d"
              type="button"
              onClick={() =>
                run("Deal refunded. Funds returned to the buyer wallet when held.", async () => {
                  await api(`/api/orders/${o.id}/status`, {
                    method: "POST",
                    json: { status: "refunded", note: "Admin refund / return to buyer wallet" },
                  });
                })
              }
            >
              Refund / return
            </button>
            <button
              className="btn s o"
              type="button"
              onClick={() =>
                run("Deal cancelled.", async () => {
                  await api(`/api/orders/${o.id}/status`, {
                    method: "POST",
                    json: { status: "cancelled", note: "Cancelled by admin" },
                  });
                })
              }
            >
              Cancel deal
            </button>
            {o.status !== "disputed" ? (
              <button
                className="btn s"
                type="button"
                onClick={() =>
                  run("Marked disputed.", async () => {
                    await api(`/api/orders/${o.id}/status`, {
                      method: "POST",
                      json: { status: "disputed", note: "Admin opened dispute" },
                    });
                  })
                }
              >
                Dispute
              </button>
            ) : null}
          </>
        ) : null}
        <Link className="btn s o" href={`/deal/${o.id}`}>
          Open chat
        </Link>
      </td>
    );
  }

  return (
    <section className="sec admin-shell">
      <div className="admin-top">
        <div>
          <p className="admin-kicker">SocialsFlip control room</p>
          <h1 className="admin-title">{t("admin.title")}</h1>
          <p className="sm admin-lead">
            Escrow moderation, order queues, approvals, wallets, and seller tools — grouped for faster work.
          </p>
        </div>
        <div className="admin-top-actions">
          <button
            type="button"
            className="btn s o"
            onClick={() => {
              setTab("orders");
              setOrderBucket("unresponded");
            }}
          >
            Needs reply ({unrespondedOrders.length})
          </button>
          <Link className="btn s o" href="/">
            View storefront
          </Link>
        </div>
      </div>
      <div className="tabs admin-tabs">
        {tabs.map(([k, n]) => (
          <button
            key={k}
            className={tab === k ? "on" : ""}
            onClick={() => setTab(k)}
          >
            {n}
          </button>
        ))}
      </div>
      {msg ? <p className="okmsg">{msg}</p> : null}
      {err ? <p className="err">{err}</p> : null}

      {tab === "dash" && (
        <>
          <div className="grid admin-stat-grid">
            <div className="card f admin-stat-card">
              <div className="mut sm">{t("admin.activeEscrow")}</div>
              <div className="price">
                {money(held.reduce((a, o) => a + o.total, 0))}
              </div>
            </div>
            <div className="card f admin-stat-card">
              <div className="mut sm">{t("admin.feeRevenue")}</div>
              <div className="price">
                {money(released.reduce((a, o) => a + (o.fee || 0), 0))}
              </div>
            </div>
            <div className="card f admin-stat-card">
              <div className="mut sm">{t("admin.payoutsPending")}</div>
              <div className="price">{payoutOrders.length}</div>
            </div>
            <div className="card f admin-stat-card">
              <div className="mut sm">{t("admin.newApps")}</div>
              <div className="price">{apps.filter((a) => a.status === "new").length}</div>
            </div>
            <div className="card f admin-stat-card">
              <div className="mut sm">{t("admin.liveListings")}</div>
              <div className="price">
                {listings.filter((l) => l.listed).length}
              </div>
            </div>
          </div>
          <h2 className="admin-section-title">{t("admin.orderQueues")}</h2>
          <p className="sm mut admin-section-lead">
            Jump straight into pending, completed, disputed, or admin-unanswered deals.
          </p>
          <div className="grid admin-queue-grid">
            {orderBuckets
              .filter((b) => b.key !== "all")
              .map((b) => (
                <button
                  key={b.key}
                  type="button"
                  className={`card f admin-queue-card admin-queue-${b.key}`}
                  onClick={() => {
                    setTab("orders");
                    setOrderBucket(b.key);
                  }}
                >
                  <div className="admin-queue-label">{b.label}</div>
                  <div className="price">{b.list.length}</div>
                  <p className="sm mut">{b.hint}</p>
                </button>
              ))}
          </div>
        </>
      )}

      {tab === "apps" && (
        <div className="tbl">
          <table>
            <thead>
              <tr>
                <th>Applicant</th>
                <th>Service</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {apps.map((a) => (
                <tr key={a.id}>
                  <td>
                    {a.name}
                    <br />
                    <span className="mut sm">
                      {a.email} · {a.phone} · {a.country}
                    </span>
                    <br />
                    <span className="sm">{a.about}</span>
                  </td>
                  <td>
                    {a.title}
                    <br />
                    <span className="mut sm">
                      {a.cat} · {money(a.price)}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`pill ${
                        a.status === "new" ? "w" : a.status === "approved" ? "g" : "b"
                      }`}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td>
                    {a.status === "new" ? (
                      <>
                        <button
                          className="btn s"
                          onClick={() =>
                            run("", async () => {
                              const r = await api<{
                                tempPassword?: string | null;
                                message?: string;
                              }>("/api/applications", {
                                method: "PATCH",
                                json: { id: a.id, approve: true },
                              });
                              setMsg(
                                r.tempPassword
                                  ? `${r.message || "Approved"} Temp password: ${r.tempPassword}`
                                  : r.message || "Approved"
                              );
                            })
                          }
                        >
                          Approve
                        </button>{" "}
                        <button
                          className="btn s o"
                          onClick={() =>
                            run("Application rejected", async () => {
                              await api("/api/applications", {
                                method: "PATCH",
                                json: { id: a.id, approve: false },
                              });
                            })
                          }
                        >
                          Reject
                        </button>
                      </>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!apps.length ? <p className="mut">No applications yet.</p> : null}
          <p className="sm mut">
            Approving creates seller access at your discretion. Storefront “Apply
            to sell” only submits the form.
          </p>
        </div>
      )}

      {tab === "sellers" && (
        <>
          <div className="card" style={{ maxWidth: 560, marginBottom: 22 }}>
            <h3>
              {editingSellerId
                ? "Edit seller profile"
                : "Create seller (complete profile)"}
            </h3>
            <p className="sm mut">
              {editingSellerId
                ? "Update this seller’s name, bio, country, phone, and profile photo. Leave password blank to keep the current login."
                : "Register a full seller: name, email, country, description, profile photo. Leave “Dummy” unchecked for a real seller who can log in."}
            </p>
            {editingSellerId ? (
              <div className="row" style={{ marginBottom: 10 }}>
                <button
                  type="button"
                  className="btn s o"
                  onClick={() => resetSellerForm()}
                >
                  Cancel edit
                </button>
              </div>
            ) : null}
            <label>Display name</label>
            <input
              value={sellerForm.name}
              onChange={(e) =>
                setSellerForm({ ...sellerForm, name: e.target.value })
              }
              placeholder="e.g. Ayesha Media"
            />
            <label>Login email</label>
            <input
              type="email"
              value={sellerForm.email}
              onChange={(e) =>
                setSellerForm({ ...sellerForm, email: e.target.value })
              }
              placeholder="seller@email.com"
            />
            <label>
              {editingSellerId ? "New password (optional)" : "Password"}
            </label>
            <input
              value={sellerForm.password}
              onChange={(e) =>
                setSellerForm({ ...sellerForm, password: e.target.value })
              }
              placeholder={editingSellerId ? "Leave blank to keep current" : ""}
            />
            <label>Country</label>
            <select
              value={
                COUNTRIES.includes(sellerForm.country) &&
                sellerForm.country !== "Other"
                  ? sellerForm.country
                  : "Other"
              }
              onChange={(e) => {
                const v = e.target.value;
                if (v === "Other") {
                  setSellerForm({
                    ...sellerForm,
                    country: sellerForm.countryCustom || "",
                  });
                } else {
                  setSellerForm({ ...sellerForm, country: v, countryCustom: "" });
                }
              }}
            >
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {(sellerForm.country === "" ||
              sellerForm.countryCustom !== "" ||
              !COUNTRIES.slice(0, -1).includes(sellerForm.country)) && (
              <>
                <label>Custom country</label>
                <input
                  value={sellerForm.countryCustom || sellerForm.country}
                  onChange={(e) =>
                    setSellerForm({
                      ...sellerForm,
                      countryCustom: e.target.value,
                      country: e.target.value,
                    })
                  }
                  placeholder="Type country name"
                />
              </>
            )}
            <label>Phone (optional)</label>
            <input
              value={sellerForm.phone}
              onChange={(e) =>
                setSellerForm({ ...sellerForm, phone: e.target.value })
              }
            />
            <label>Description / bio</label>
            <textarea
              rows={3}
              value={sellerForm.bio}
              onChange={(e) =>
                setSellerForm({ ...sellerForm, bio: e.target.value })
              }
              placeholder="What this seller offers…"
            />
            <label>Profile photo</label>
            <p className="sm mut" style={{ marginTop: 0 }}>
              JPG, PNG, or WebP under 5MB. Clear error if the file is too large.
            </p>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                try {
                  const dataUrl = await readListingImageFile(f);
                  setSellerForm({ ...sellerForm, avatarUrl: dataUrl });
                  setMsg("Profile photo ready.");
                } catch (err) {
                  setMsg(err instanceof Error ? err.message : "Upload failed");
                }
              }}
            />
            {sellerForm.avatarUrl ? (
              <div className="row" style={{ alignItems: "center", gap: 10, marginTop: 8 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sellerForm.avatarUrl}
                  alt=""
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: "50%",
                    objectFit: "cover",
                  }}
                />
                {editingSellerId ? (
                  <button
                    type="button"
                    className="btn s o"
                    onClick={() =>
                      setSellerForm({ ...sellerForm, avatarUrl: "" })
                    }
                  >
                    Clear photo
                  </button>
                ) : null}
              </div>
            ) : null}
            <label style={{ marginTop: 12 }}>
              <input
                type="checkbox"
                checked={sellerForm.verified}
                onChange={(e) =>
                  setSellerForm({ ...sellerForm, verified: e.target.checked })
                }
                style={{ width: "auto", marginRight: 8 }}
              />
              Verified (blue tick)
            </label>
            <label>
              <input
                type="checkbox"
                checked={sellerForm.dummy}
                onChange={(e) =>
                  setSellerForm({ ...sellerForm, dummy: e.target.checked })
                }
                style={{ width: "auto", marginRight: 8 }}
              />
              Dummy seller (admin replies as them — leave OFF for real sellers)
            </label>
            <label>Registration date buyers will see</label>
            <input
              type="date"
              value={sellerForm.joinedAt}
              onChange={(e) =>
                setSellerForm({ ...sellerForm, joinedAt: e.target.value })
              }
            />
            <button
              className="btn"
              style={{ marginTop: 12 }}
              onClick={async () => {
                try {
                  if (editingSellerId) {
                    await api("/api/admin/sellers", {
                      method: "PATCH",
                      json: {
                        id: editingSellerId,
                        name: sellerForm.name,
                        email: sellerForm.email,
                        ...(sellerForm.password
                          ? { password: sellerForm.password }
                          : {}),
                        country: sellerForm.country,
                        bio: sellerForm.bio,
                        phone: sellerForm.phone,
                        verified: sellerForm.verified,
                        dummy: sellerForm.dummy,
                        avatarUrl: sellerForm.avatarUrl,
                        joinedAt: sellerForm.joinedAt || undefined,
                      },
                    });
                    setMsg("Seller profile updated.");
                    resetSellerForm();
                    refresh();
                    return;
                  }
                  const r = await api<{
                    seller: { name: string };
                    tempPassword: string;
                    message: string;
                  }>("/api/admin/sellers", {
                    method: "POST",
                    json: {
                      name: sellerForm.name,
                      email: sellerForm.email,
                      password: sellerForm.password,
                      country: sellerForm.country,
                      bio: sellerForm.bio,
                      phone: sellerForm.phone,
                      verified: sellerForm.verified,
                      dummy: sellerForm.dummy,
                      avatarUrl: sellerForm.avatarUrl,
                      joinedAt: sellerForm.joinedAt || undefined,
                    },
                  });
                  setMsg(
                    `${r.message} Login: ${sellerForm.email} / ${r.tempPassword}`
                  );
                  resetSellerForm();
                  refresh();
                } catch (e) {
                  setMsg(e instanceof Error ? e.message : "Failed");
                }
              }}
            >
              {editingSellerId ? "Save seller profile" : "Create seller"}
            </button>
          </div>

          {editingSellerId ? (
            <div className="card" style={{ marginBottom: 22 }}>
              <h3>Gigs / services under this seller</h3>
              <p className="sm mut">
                Edit any listing posted under this seller’s name.
              </p>
              <div className="tbl">
                <table>
                  <thead>
                    <tr>
                      <th>Listing</th>
                      <th>Price</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {listings
                      .filter((l) => l.sellerId === editingSellerId)
                      .map((l) => (
                        <tr key={l.id}>
                          <td>{l.title}</td>
                          <td>{money(l.price)}</td>
                          <td>
                            <span className={`pill ${l.listed ? "g" : "w"}`}>
                              {l.status}
                              {l.listed ? " · live" : ""}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn s"
                              onClick={() => beginEditListing(l.id)}
                            >
                              Edit service
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
                {!listings.some((l) => l.sellerId === editingSellerId) ? (
                  <p className="mut">No listings under this seller yet.</p>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="row" style={{ gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
            <input
              placeholder="Search sellers…"
              value={sellerQ}
              onChange={(e) => setSellerQ(e.target.value)}
              style={{ maxWidth: 220 }}
            />
            {(
              [
                ["all", "All"],
                ["real", "Real"],
                ["dummy", "Dummy"],
                ["verified", "Verified"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`btn s ${sellerFilter === k ? "" : "o"}`}
                onClick={() => setSellerFilter(k)}
              >
                {label}
              </button>
            ))}
            <span className="mut sm">
              {filteredSellers.length} / {sellers.length}
            </span>
          </div>
          <div className="tbl">
            <table>
              <thead>
                <tr>
                  <th>Seller</th>
                  <th>Country</th>
                  <th>Listings</th>
                  <th>Rating</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filteredSellers.map((s) => (
                  <tr key={s.id}>
                    <td>
                      {s.name}{" "}
                      {s.official ? (
                        <span className="pill g">Our store</span>
                      ) : null}{" "}
                      {s.dummy ? <span className="pill w">Dummy</span> : null}{" "}
                      {s.verified ? (
                        <span className="pill g">Verified</span>
                      ) : null}
                      <br />
                      <span className="mut sm">
                        Joined {new Date(s.joinedAt).toLocaleDateString()}
                      </span>
                    </td>
                    <td>{s.country}</td>
                    <td>{s.listingCount}</td>
                    <td>
                      {s.official
                        ? "—"
                        : `${s.rating.toFixed(1)} (${s.reviewCount})`}
                    </td>
                    <td className="row">
                      {!s.official ? (
                        <>
                          <button
                            className="btn s"
                            type="button"
                            onClick={() => beginEditSeller(s)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn s"
                            onClick={() =>
                              run(
                                s.verified ? "Seller unverified" : "Seller verified",
                                async () => {
                                  await api("/api/admin/sellers", {
                                    method: "PATCH",
                                    json: { id: s.id, verified: !s.verified },
                                  });
                                }
                              )
                            }
                          >
                            {s.verified ? "Unverify" : "Verify ✓"}
                          </button>
                          <button
                            className="btn s o"
                            onClick={() =>
                              run(
                                s.dummy ? "Marked real" : "Marked dummy",
                                async () => {
                                  await api("/api/admin/sellers", {
                                    method: "PATCH",
                                    json: { id: s.id, dummy: !s.dummy },
                                  });
                                }
                              )
                            }
                          >
                            {s.dummy ? "Mark real" : "Mark dummy"}
                          </button>
                          <button
                            className="btn s o"
                            onClick={() => {
                              if (!confirm("Remove seller and listings?"))
                                return;
                              run("Seller removed", async () => {
                                await api("/api/admin/sellers", {
                                  method: "DELETE",
                                  json: { id: s.id },
                                });
                              });
                            }}
                          >
                            Remove
                          </button>
                        </>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filteredSellers.length ? (
              <p className="mut">No sellers match this filter.</p>
            ) : null}
          </div>
        </>
      )}

      {tab === "people" && (
        <div>
          <h2>Buyer and seller wallets</h2>
          <p className="sm mut">
            Deposits auto-credit after chain confirmations. Use Approve only if auto-match missed.
            Withdrawals hold balance until you mark them paid (paste the send tx).
          </p>
          <h3>Pending deposits</h3>
          {!deposits.filter((d) => d.status === "pending").length ? (
            <p className="mut">No pending deposits — auto-credit is watching open lanes.</p>
          ) : (
            deposits
              .filter((d) => d.status === "pending")
              .map((d) => (
                <div key={d.id} className="card" style={{ marginBottom: 8 }}>
                  <strong>#{d.id}</strong> user {d.userId} · {money(d.amount)}
                  {d.network ? ` · ${d.network === "USDT_BEP20" ? "BEP20" : "TRC20"}` : ""}
                  <p className="sm mut">{d.note}</p>
                  {d.txHash ? <p className="sm">Tx {d.txHash}</p> : null}
                  <div className="row">
                    <button
                      className="btn s"
                      type="button"
                      onClick={() =>
                        run("Deposit approved", async () => {
                          await api("/api/admin/wallets", {
                            method: "POST",
                            json: { action: "approve", depositId: d.id },
                          });
                          await refreshWallets();
                        })
                      }
                    >
                      Approve
                    </button>
                    <button
                      className="btn s o"
                      type="button"
                      onClick={() =>
                        run("Deposit rejected", async () => {
                          await api("/api/admin/wallets", {
                            method: "POST",
                            json: { action: "reject", depositId: d.id },
                          });
                          await refreshWallets();
                        })
                      }
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))
          )}

          <h3 style={{ marginTop: 20 }}>Withdrawals</h3>
          {!withdrawals.filter((w) => w.status === "pending" || w.status === "processing")
            .length ? (
            <p className="mut">No open withdrawals.</p>
          ) : (
            withdrawals
              .filter((w) => w.status === "pending" || w.status === "processing")
              .map((w) => (
                <div key={w.id} className="card" style={{ marginBottom: 8 }}>
                  <strong>#{w.id}</strong> user {w.userId} · {money(w.amount)} ·{" "}
                  {w.network === "USDT_BEP20" ? "BEP20" : "TRC20"} · {w.status}
                  <p className="sm mut" style={{ wordBreak: "break-all" }}>
                    Send to {w.address}
                  </p>
                  <input
                    placeholder="Payment tx hash"
                    value={wdTx[w.id] || ""}
                    onChange={(e) => setWdTx({ ...wdTx, [w.id]: e.target.value })}
                    style={{ marginBottom: 8 }}
                  />
                  <div className="row">
                    {w.status === "pending" ? (
                      <button
                        className="btn s"
                        type="button"
                        onClick={() =>
                          run("Marked processing", async () => {
                            await api("/api/admin/wallets", {
                              method: "POST",
                              json: { action: "process_withdraw", withdrawalId: w.id },
                            });
                            await refreshWallets();
                          })
                        }
                      >
                        Processing
                      </button>
                    ) : null}
                    <button
                      className="btn s g"
                      type="button"
                      onClick={() =>
                        run("Withdrawal paid", async () => {
                          await api("/api/admin/wallets", {
                            method: "POST",
                            json: {
                              action: "pay_withdraw",
                              withdrawalId: w.id,
                              txHash: wdTx[w.id] || "",
                            },
                          });
                          await refreshWallets();
                        })
                      }
                    >
                      Mark paid
                    </button>
                    <button
                      className="btn s o"
                      type="button"
                      onClick={() =>
                        run("Withdrawal rejected — balance restored", async () => {
                          await api("/api/admin/wallets", {
                            method: "POST",
                            json: { action: "reject_withdraw", withdrawalId: w.id },
                          });
                          await refreshWallets();
                        })
                      }
                    >
                      Reject / restore
                    </button>
                  </div>
                </div>
              ))
          )}
          <div className="tbl" style={{ marginTop: 16 }}>
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Wallet</th>
                  <th>Set balance</th>
                </tr>
              </thead>
              <tbody>
                {people.map((p) => (
                  <tr key={p.id}>
                    <td>
                      {p.name}
                      <div className="sm mut">{p.email}</div>
                      {p.verified ? <span className="pill g">Verified</span> : null}
                    </td>
                    <td>{p.role}</td>
                    <td>{money(p.walletBalance)}</td>
                    <td>
                      <div className="row">
                        <input
                          style={{ width: 90 }}
                          value={walletAmt[p.id] || ""}
                          onChange={(e) =>
                            setWalletAmt({ ...walletAmt, [p.id]: e.target.value })
                          }
                          placeholder="0"
                        />
                        <button
                          className="btn s"
                          type="button"
                          onClick={() =>
                            run("Wallet updated", async () => {
                              await api("/api/admin/wallets", {
                                method: "POST",
                                json: {
                                  action: "set",
                                  userId: p.id,
                                  amount: Number(walletAmt[p.id] || 0),
                                },
                              });
                              const fresh = await api<{ users: typeof people }>(
                                "/api/admin/wallets"
                              );
                              setPeople(fresh.users);
                            })
                          }
                        >
                          Save
                        </button>
                        <button
                          className="btn s o"
                          type="button"
                          onClick={() =>
                            run(p.verified ? "Unverified" : "Verified", async () => {
                              await api("/api/admin/wallets", {
                                method: "POST",
                                json: {
                                  action: p.verified ? "unverify" : "verify",
                                  userId: p.id,
                                },
                              });
                              const fresh = await api<{ users: typeof people }>(
                                "/api/admin/wallets"
                              );
                              setPeople(fresh.users);
                            })
                          }
                        >
                          {p.verified ? "Unverify" : "Verify"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "listings" && (
        <>
          <div className="card">
            <h3>{editingListingId ? "Edit listing / gig" : "Add a listing"}</h3>
            <p className="sm mut">
              {editingListingId
                ? "Update title, price, photos, SEO tags, and details for this seller’s listing."
                : "Full listing with description, monetization, and available stock (e.g. 25 / 30 / 50 identical units)."}
            </p>
            {editingListingId ? (
              <div className="row" style={{ marginBottom: 10 }}>
                <button
                  type="button"
                  className="btn s o"
                  onClick={() => {
                    setEditingListingId(null);
                    setNewListing(emptyListingForm());
                  }}
                >
                  Cancel edit
                </button>
              </div>
            ) : null}
            <label>Listed under (seller)</label>
            <select
              value={newListing.sellerId}
              disabled={!!editingListingId}
              onChange={(e) =>
                setNewListing({ ...newListing, sellerId: e.target.value })
              }
            >
              {sellers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.official ? "SocialsFlip (our store)" : s.name}
                  {s.dummy ? " (dummy)" : ""}
                </option>
              ))}
            </select>
            <label>Category board</label>
            <select
              value={newListing.cat}
              onChange={(e) => {
                const cat = e.target.value;
                const freelance = isFreelanceCategory(cat);
                setNewListing({
                  ...newListing,
                  cat,
                  listingType: freelance
                    ? "service"
                    : cat === "other" || cat === "ai"
                      ? "tool"
                      : "account",
                  stock: freelance ? "25" : newListing.stock || "1",
                });
              }}
            >
              {CATEGORIES.map(([k, n]) => (
                <option key={k} value={k}>
                  {n}
                </option>
              ))}
            </select>
            {isFreelanceCategory(newListing.cat) ? (
              <p className="sm mut">
                Posts on the <b>Freelance Services</b> chip (same row as
                YouTube, Facebook, TikTok…). Escrow gig with delivery days.
              </p>
            ) : (
              <>
                <label>Type</label>
                <select
                  value={newListing.listingType}
                  onChange={(e) =>
                    setNewListing({
                      ...newListing,
                      listingType: e.target.value,
                    })
                  }
                >
                  <option value="account">Account for sale</option>
                  <option value="tool">Tool / subscription</option>
                </select>
              </>
            )}
            <label>Title</label>
            <input
              value={newListing.title}
              onChange={(e) =>
                setNewListing({ ...newListing, title: e.target.value })
              }
              placeholder={
                isFreelanceCategory(newListing.cat)
                  ? "e.g. YouTube Thumbnail Pack (5 designs)"
                  : "e.g. YouTube 1K Subs Monetized Channel"
              }
            />
            <label>
              {isFreelanceCategory(newListing.cat)
                ? "Gig niche / skill"
                : "Niche"}
            </label>
            <input
              value={newListing.niche}
              onChange={(e) =>
                setNewListing({ ...newListing, niche: e.target.value })
              }
              placeholder={
                isFreelanceCategory(newListing.cat)
                  ? "Thumbnail design, Reels editing…"
                  : "Gaming, Fashion, Tech…"
              }
            />
            {isFreelanceCategory(newListing.cat) ? (
              <>
                <label>Delivery days</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={newListing.deliveryDays}
                  onChange={(e) =>
                    setNewListing({
                      ...newListing,
                      deliveryDays: e.target.value,
                    })
                  }
                />
                <label>Revisions included</label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={newListing.revisions}
                  onChange={(e) =>
                    setNewListing({ ...newListing, revisions: e.target.value })
                  }
                />
              </>
            ) : (
              <>
                <label>Followers / subscribers</label>
                <input
                  value={newListing.followers}
                  onChange={(e) =>
                    setNewListing({
                      ...newListing,
                      followers: e.target.value,
                    })
                  }
                  placeholder="1,000"
                />
                <label>
                  <input
                    type="checkbox"
                    checked={newListing.monetized}
                    onChange={(e) =>
                      setNewListing({
                        ...newListing,
                        monetized: e.target.checked,
                      })
                    }
                    style={{ width: "auto", marginRight: 8 }}
                  />
                  Monetized
                </label>
                <label>Private handle / URL (optional)</label>
                <input
                  value={newListing.privateHandle}
                  onChange={(e) =>
                    setNewListing({
                      ...newListing,
                      privateHandle: e.target.value,
                    })
                  }
                  placeholder="Optional — can share in deal chat later"
                />
              </>
            )}
            <label>Price (USD)</label>
            <input
              type="number"
              value={newListing.price}
              onChange={(e) =>
                setNewListing({ ...newListing, price: e.target.value })
              }
            />
            {isFreelanceCategory(newListing.cat) ? (
              <>
                <p className="sm mut">
                  Freelance gigs have no stock inventory. Buyers see{" "}
                  <b>total sold / times purchased</b> instead.
                </p>
                <label>Times sold (you can set this even if none sold yet)</label>
                <input
                  type="number"
                  min={0}
                  value={newListing.soldCount}
                  onChange={(e) =>
                    setNewListing({ ...newListing, soldCount: e.target.value })
                  }
                />
              </>
            ) : (
              <>
                <label>Available stock</label>
                <div className="row" style={{ marginBottom: 8 }}>
                  {STOCK_PRESETS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`btn s ${
                        String(n) === newListing.stock ? "" : "o"
                      }`}
                      onClick={() =>
                        setNewListing({ ...newListing, stock: String(n) })
                      }
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={0}
                  value={newListing.stock}
                  onChange={(e) =>
                    setNewListing({ ...newListing, stock: e.target.value })
                  }
                  placeholder="Or type any stock qty"
                />
                <p className="sm mut">
                  This count sits at the top of the public listing. Example:
                  100 similar monetized YouTube channels, written once, stock
                  100. Each sale reduces by 1. One real channel uses stock 1
                  and its link.
                </p>
              </>
            )}
            <label>Short teaser</label>
            <input
              value={newListing.teaser}
              onChange={(e) =>
                setNewListing({ ...newListing, teaser: e.target.value })
              }
            />
            <label>Full description</label>
            <textarea
              rows={4}
              value={newListing.desc}
              onChange={(e) =>
                setNewListing({ ...newListing, desc: e.target.value })
              }
              placeholder="Channel details, niche, transfer method…"
            />
            <label>Photos (up to 3 · JPG/PNG/WebP under 5MB)</label>
            <p className="sm mut" style={{ marginTop: 0 }}>
              First photo is the cover. If a file is too large, you will see a clear size error.
            </p>
            <div
              className="row"
              style={{ gap: 12, flexWrap: "wrap", alignItems: "flex-start" }}
            >
              {[0, 1, 2].map((slot) => {
                const isCover = slot === 0;
                const src = isCover ? newListing.img : newListing.images[slot - 1];
                return (
                  <div key={slot} style={{ width: 140 }}>
                    <label className="sm" style={{ display: "block" }}>
                      {isCover ? "Photo 1 (cover)" : `Photo ${slot + 1}`}
                    </label>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (!f) return;
                        try {
                          const dataUrl = await readListingImageFile(f);
                          if (isCover) {
                            setNewListing({ ...newListing, img: dataUrl });
                          } else {
                            const next = [...newListing.images] as [string, string];
                            next[slot - 1] = dataUrl;
                            setNewListing({ ...newListing, images: next });
                          }
                        } catch (err) {
                          setMsg(
                            err instanceof Error ? err.message : "Upload failed"
                          );
                        }
                      }}
                    />
                    {src ? (
                      <div style={{ marginTop: 6 }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt=""
                          style={{
                            width: "100%",
                            height: 90,
                            objectFit: "cover",
                            borderRadius: 8,
                          }}
                        />
                        {!isCover ? (
                          <button
                            type="button"
                            className="btn s o"
                            style={{ marginTop: 4, width: "100%" }}
                            onClick={() => {
                              const next = [...newListing.images] as [
                                string,
                                string,
                              ];
                              next[slot - 1] = "";
                              setNewListing({ ...newListing, images: next });
                            }}
                          >
                            Remove
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
            <label style={{ marginTop: 12 }}>
              Google search tags (best tags for this service)
            </label>
            <p className="sm mut" style={{ marginTop: 0 }}>
              Add 2–3 short phrases so this gig can show up in Google Images / web search.
            </p>
            <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
              {newListing.seoTags.map((tag, i) => (
                <input
                  key={i}
                  value={tag}
                  maxLength={48}
                  placeholder={`Tag ${i + 1}`}
                  style={{ maxWidth: 200 }}
                  onChange={(e) => {
                    const next = [...newListing.seoTags] as [
                      string,
                      string,
                      string,
                    ];
                    next[i] = e.target.value;
                    setNewListing({ ...newListing, seoTags: next });
                  }}
                />
              ))}
            </div>
            <button
              className="btn"
              style={{ marginTop: 12 }}
              onClick={async () => {
                try {
                  const gallery = newListing.images.filter(Boolean);
                  const seoTags = newListing.seoTags
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .slice(0, 3);
                  const freshImg = newListing.img.startsWith("data:image/")
                    ? newListing.img
                    : "";
                  if (editingListingId) {
                    await api("/api/listings", {
                      method: "PATCH",
                      json: {
                        id: editingListingId,
                        title: newListing.title,
                        niche: newListing.niche,
                        teaser: newListing.teaser,
                        desc: newListing.desc,
                        price: Number(newListing.price),
                        ...(freshImg ? { img: freshImg } : {}),
                        images: gallery,
                        seoTags,
                        followers: newListing.followers,
                        monetized: newListing.monetized,
                        privateHandle: newListing.privateHandle,
                        stock: Math.max(
                          0,
                          Number.isFinite(Number(newListing.stock))
                            ? Math.floor(Number(newListing.stock))
                            : 1
                        ),
                        deliveryDays: Number(newListing.deliveryDays) || 3,
                        revisions: Number(newListing.revisions) || 1,
                      },
                    });
                    setMsg("Listing updated");
                    setEditingListingId(null);
                    setNewListing(emptyListingForm());
                    refresh();
                    return;
                  }
                  await api("/api/listings", {
                    method: "POST",
                    json: {
                      ...newListing,
                      sellerId: Number(newListing.sellerId),
                      price: Number(newListing.price),
                      img: freshImg || newListing.img,
                      images: gallery,
                      seoTags,
                      stock: Math.max(
                        0,
                        Number.isFinite(Number(newListing.stock))
                          ? Math.floor(Number(newListing.stock))
                          : 1
                      ),
                      monetized: newListing.monetized,
                      soldCount: Math.max(
                        0,
                        Math.floor(Number(newListing.soldCount) || 0)
                      ),
                      listed: true,
                    },
                  });
                  setMsg("Listing published");
                  setNewListing({
                    ...emptyListingForm(),
                    sellerId: newListing.sellerId,
                    cat: newListing.cat,
                    listingType: newListing.listingType,
                    stock: isFreelanceCategory(newListing.cat) ? "25" : "1",
                  });
                  refresh();
                } catch (e) {
                  setMsg(e instanceof Error ? e.message : "Failed");
                }
              }}
            >
              {editingListingId ? "Save listing changes" : "Publish now"}
            </button>
          </div>
          <h3 style={{ marginTop: 22 }}>All listings</h3>
          <div className="tbl">
            <table>
              <thead>
                <tr>
                  <th>Listing</th>
                  <th>Owner</th>
                  <th>Price</th>
                  <th>Stock / Sold</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {listings.map((l) => {
                  const freelance =
                    isFreelanceCategory(l.cat) ||
                    l.isFreelance ||
                    l.listingType === "service";
                  return (
                  <tr key={l.id}>
                    <td>{l.title}</td>
                    <td>
                      {l.seller?.official ? (
                        <span className="pill g">SocialsFlip</span>
                      ) : (
                        l.seller?.name
                      )}
                    </td>
                    <td>{money(l.price)}</td>
                    <td>
                      {freelance ? (
                        <span className="sm">{l.soldCount ?? 0} sold</span>
                      ) : (
                        <input
                          key={`${l.id}-${l.stock ?? 0}`}
                          type="number"
                          min={0}
                          defaultValue={l.stock ?? 1}
                          style={{ width: 72 }}
                          onBlur={(e) => {
                            const stock = Number(e.target.value);
                            if (!Number.isFinite(stock) || stock < 0) return;
                            run(`Stock → ${stock}`, async () => {
                              await api("/api/admin/listings", {
                                method: "PATCH",
                                json: { id: l.id, action: "stock", stock },
                              });
                            });
                          }}
                        />
                      )}
                    </td>
                    <td>
                      <span className={`pill ${l.listed ? "g" : "w"}`}>
                        {l.status}
                        {l.listed ? " · live" : ""}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn s"
                        type="button"
                        onClick={() => beginEditListing(l.id)}
                      >
                        Edit
                      </button>{" "}
                      {l.status === "pending" ? (
                        <button
                          className="btn s"
                          onClick={() =>
                            run("Listing approved", async () => {
                              await api("/api/admin/listings", {
                                method: "PATCH",
                                json: { id: l.id, action: "approve" },
                              });
                            })
                          }
                        >
                          Approve
                        </button>
                      ) : (
                        <button
                          className="btn s o"
                          onClick={() =>
                            run(
                              l.listed ? "Listing unpublished" : "Listing published",
                              async () => {
                                await api("/api/admin/listings", {
                                  method: "PATCH",
                                  json: {
                                    id: l.id,
                                    action: l.listed ? "unlist" : "publish",
                                  },
                                });
                              }
                            )
                          }
                        >
                          {l.listed ? "Unlist" : "Publish"}
                        </button>
                      )}{" "}
                      <button
                        className="btn s o"
                        onClick={() => {
                          if (!confirm(`Delete listing “${l.title}”?`)) return;
                          run("Listing deleted", async () => {
                            await api("/api/admin/listings", {
                              method: "PATCH",
                              json: { id: l.id, action: "delete" },
                            });
                          });
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
            {!listings.length ? <p className="mut">No listings yet.</p> : null}
          </div>
        </>
      )}

      {tab === "crypto" && <AdminCrypto />}

      {tab === "orders" && (
        <div className="admin-orders">
          <div className="admin-order-buckets">
            {orderBuckets.map((b) => (
              <button
                key={b.key}
                type="button"
                className={`admin-order-bucket ${orderBucket === b.key ? "on" : ""}`}
                onClick={() => setOrderBucket(b.key)}
              >
                <span className="admin-order-bucket-label">{b.label}</span>
                <span className="admin-order-bucket-count">{b.list.length}</span>
              </button>
            ))}
          </div>
          <p className="sm mut admin-order-hint">
            {orderBuckets.find((b) => b.key === orderBucket)?.hint}
          </p>
          <div className="tbl admin-orders-table">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Item / parties</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Admin reply</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visibleOrders.map((o) => {
                  const last = (o.msgs || [])[(o.msgs || []).length - 1];
                  const needsReply = orderNeedsAdminReply(o);
                  return (
                    <tr key={o.id} className={needsReply ? "admin-row-alert" : ""}>
                      <td>{o.id}</td>
                      <td>
                        <strong>{o.title}</strong>
                        <div className="sm mut">
                          {o.buyerName || o.buyerEmail || "Buyer"}
                          {o.sellerId ? ` · seller #${o.sellerId}` : ""}
                        </div>
                        {last ? (
                          <div className="sm admin-last-msg">
                            Last: {last.from} — {last.text.slice(0, 72)}
                            {last.text.length > 72 ? "…" : ""}
                          </div>
                        ) : null}
                      </td>
                      <td>{money(o.total)}</td>
                      <td>
                        <span
                          className={`pill ${
                            o.status === "disputed"
                              ? "b"
                              : o.status === "completed"
                                ? "g"
                                : "w"
                          }`}
                        >
                          {t(dealStatusKey(o.status))}
                        </span>
                      </td>
                      <td>
                        {needsReply ? (
                          <span className="pill b">Waiting on admin</span>
                        ) : (
                          <span className="pill g">Handled</span>
                        )}
                      </td>
                      {renderOrderActions(o)}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!visibleOrders.length ? (
              <p className="mut">No orders in this queue.</p>
            ) : null}
          </div>
        </div>
      )}

      {tab === "created" && (
        <div className="tbl">
          <p className="sm mut">
            Shareable deal links. When a buyer pays, chat is Deal creator + Buyer
            + Admin/Escrow. Payment goes to SocialsFlip escrow only.
          </p>
          <p style={{ marginBottom: 12 }}>
            <Link className="btn s" href="/create-deal">
              + Create deal link
            </Link>
          </p>
          <table>
            <thead>
              <tr>
                <th>Creator</th>
                <th>Deal</th>
                <th>Stock</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {offers.map((o) => (
                <tr key={o.id}>
                  <td>{o.creator?.name || "—"}</td>
                  <td>
                    {o.title}
                    <br />
                    <span className="mut sm">{money(o.price)}</span>
                  </td>
                  <td>{o.stock} available</td>
                  <td>
                    <span
                      className={`pill ${
                        o.status === "ordered"
                          ? "g"
                          : o.status === "open"
                            ? "w"
                            : "b"
                      }`}
                    >
                      {o.status}
                    </span>
                  </td>
                  <td className="row">
                    <button
                      className="btn s o"
                      type="button"
                      onClick={async () => {
                        const url =
                          typeof window !== "undefined"
                            ? `${window.location.origin}${o.sharePath}`
                            : o.sharePath;
                        await navigator.clipboard.writeText(url);
                        setMsg("Deal link copied");
                      }}
                    >
                      Copy link
                    </button>
                    {o.orderId ? (
                      <Link className="btn s" href={`/deal/${o.orderId}`}>
                        Open chat
                      </Link>
                    ) : (
                      <Link className="btn s o" href={o.sharePath}>
                        Preview
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!offers.length ? (
            <p className="mut">No created deals yet.</p>
          ) : null}
        </div>
      )}

      {tab === "chats" && (
        <div className="tbl">
          <p className="sm mut">
            Pre-deal chats. Reply as Escrow or as the seller by name (for dummy
            sellers too).
          </p>
          <table>
            <thead>
              <tr>
                <th>Seller</th>
                <th>Buyer</th>
                <th>Topic</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {chats.map((c) => (
                <tr key={c.id}>
                  <td>
                    <b>{c.sellerName}</b>
                  </td>
                  <td>
                    {c.buyerName}
                    <br />
                    <span className="mut sm">{c.buyerEmail}</span>
                  </td>
                  <td>
                    {c.subject}
                    <br />
                    <span className="mut sm">
                      {new Date(c.updatedAt).toLocaleString()}
                    </span>
                  </td>
                  <td>
                    <Link className="btn s" href={`/chat/${c.id}`}>
                      Open — {c.sellerName}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!chats.length ? <p className="mut">No seller chats yet.</p> : null}
        </div>
      )}

      {tab === "dummy" && (
        <div className="card" style={{ maxWidth: 520 }}>
          <h3>Dummy Data / Seller Generator</h3>
          <p className="sm mut">
            Create unlimited realistic dummy sellers. When a real buyer starts a
            deal with them, you can reply as seller from the deal chat.
          </p>
          <label>How many sellers?</label>
          <input
            type="number"
            min={1}
            max={50}
            value={dummyForm.count}
            onChange={(e) =>
              setDummyForm({ ...dummyForm, count: Number(e.target.value) })
            }
          />
          <label>Listings per seller</label>
          <input
            type="number"
            min={1}
            max={10}
            value={dummyForm.listingsPerSeller}
            onChange={(e) =>
              setDummyForm({
                ...dummyForm,
                listingsPerSeller: Number(e.target.value),
              })
            }
          />
          <label>Custom name (optional, for 1 seller)</label>
          <input
            value={dummyForm.name}
            onChange={(e) => setDummyForm({ ...dummyForm, name: e.target.value })}
          />
          <label>
            <input
              type="checkbox"
              checked={dummyForm.verified}
              onChange={(e) =>
                setDummyForm({ ...dummyForm, verified: e.target.checked })
              }
              style={{ width: "auto", marginRight: 8 }}
            />
            Verified badge
          </label>
          <div className="row" style={{ marginTop: 12 }}>
            <button
              className="btn"
              onClick={async () => {
                const r = await api<{ created: unknown[] }>("/api/admin/dummy", {
                  method: "POST",
                  json: { ...dummyForm, autoListings: true },
                });
                setMsg(`${r.created.length} dummy seller(s) created with listings.`);
                refresh();
              }}
            >
              Generate sellers + listings
            </button>
            <button
              className="btn o"
              onClick={async () => {
                if (!confirm("Remove ALL dummy sellers?")) return;
                await api("/api/admin/dummy", { method: "DELETE", json: {} });
                setMsg("All dummy sellers removed");
                refresh();
              }}
            >
              Clear all dummies
            </button>
          </div>
          <p className="sm mut" style={{ marginTop: 12 }}>
            Current dummy sellers: {sellers.filter((s) => s.dummy).length}
          </p>
        </div>
      )}

      {tab === "reviews" && (
        <div className="tbl">
          <p className="sm mut">Delete inappropriate buyer↔seller reviews.</p>
          <table>
            <thead>
              <tr>
                <th>About</th>
                <th>Stars</th>
                <th>Who / Lang</th>
                <th>Text (buyer language)</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {reviews.map((r) => (
                <tr key={r.id}>
                  <td>
                    {r.about === "buyer" ? "Buyer" : "Seller"} · order #{r.orderId}
                  </td>
                  <td>{r.stars}</td>
                  <td>
                    {r.who}
                    <br />
                    <span className="mut sm">
                      {r.date}
                      {r.locale ? ` · ${r.locale}` : ""}
                    </span>
                  </td>
                  <td lang={r.locale || undefined}>{r.text}</td>
                  <td>
                    <button
                      className="btn s d"
                      onClick={async () => {
                        if (!confirm("Delete this review?")) return;
                        await api("/api/reviews", {
                          method: "DELETE",
                          json: { id: r.id },
                        });
                        setMsg("Review deleted");
                        refresh();
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!reviews.length ? <p className="mut">No reviews yet.</p> : null}
        </div>
      )}

      {tab === "requests" && (
        <div className="tbl">
          <table>
            <thead>
              <tr>
                <th>Buyer</th>
                <th>Listing</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id}>
                  <td>
                    {r.buyerName ? <b>{r.buyerName}</b> : null}
                    {r.buyerName ? <br /> : null}
                    <span className="mut sm">{r.buyerEmail}</span>
                  </td>
                  <td>{r.listingTitle || `#${r.listingId}`}</td>
                  <td>{r.status}</td>
                  <td>
                    {r.status === "requested" ? (
                      <>
                        <button
                          className="btn s"
                          onClick={() =>
                            run("Reveal approved", async () => {
                              await api("/api/private-requests", {
                                method: "PATCH",
                                json: { id: r.id, approve: true },
                              });
                            })
                          }
                        >
                          Approve reveal
                        </button>{" "}
                        <button
                          className="btn s o"
                          onClick={() =>
                            run("Reveal denied", async () => {
                              await api("/api/private-requests", {
                                method: "PATCH",
                                json: { id: r.id, approve: false },
                              });
                            })
                          }
                        >
                          Deny
                        </button>
                      </>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!requests.length ? (
            <p className="mut">No private-handle requests.</p>
          ) : null}
        </div>
      )}

      {tab === "blog" && (
        <>
          <div className="card">
            <label>{t("admin.blogPostTitle")}</label>
            <input
              value={blog.title}
              onChange={(e) => setBlog({ ...blog, title: e.target.value })}
            />
            <label>{t("admin.blogPublishDate")}</label>
            <input
              type="date"
              value={blog.publishedAt}
              onChange={(e) =>
                setBlog({ ...blog, publishedAt: e.target.value })
              }
            />
            <p className="sm mut" style={{ marginTop: 0 }}>
              {t("admin.blogPublishDateHint")}
            </p>
            <label>{t("admin.blogFormat")}</label>
            <div
              className="blog-format-toggle"
              role="group"
              aria-label={t("admin.blogFormat")}
            >
              <button
                type="button"
                className={`btn s o${blog.format === "php" ? " active" : ""}`}
                onClick={() => setBlog({ ...blog, format: "php" })}
              >
                {t("admin.blogFormatPhp")}
              </button>
              <button
                type="button"
                className={`btn s o${blog.format === "plain" ? " active" : ""}`}
                onClick={() => setBlog({ ...blog, format: "plain" })}
              >
                {t("admin.blogFormatPlain")}
              </button>
            </div>
            <label>
              {blog.format === "php"
                ? t("admin.blogBodyPhp")
                : t("admin.blogBody")}
            </label>
            <p className="sm mut" style={{ marginTop: 0 }}>
              {blog.format === "php"
                ? t("admin.blogPhpHint")
                : t("admin.blogPlainHint")}
            </p>
            {blog.format === "php" ? (
              <div
                className="blog-php-toolbar"
                aria-label={t("admin.blogPhpTools")}
              >
                <button
                  type="button"
                  className="btn s o"
                  onClick={insertPhpStarter}
                >
                  {t("admin.blogPhpStarter")}
                </button>
              </div>
            ) : null}
            <textarea
              ref={blogBodyRef}
              rows={blog.format === "php" ? 18 : 10}
              value={blog.body}
              onChange={(e) => setBlog({ ...blog, body: e.target.value })}
              spellCheck={blog.format !== "php"}
              placeholder={
                blog.format === "php"
                  ? "<?php\n$pageTitle = '…';\n?>\n<!doctype html>…"
                  : undefined
              }
            />
            <label style={{ marginTop: 12 }}>{t("admin.blogPhotosLabel")}</label>
            <p className="sm mut" style={{ marginTop: 0 }}>
              {t("admin.blogPhotosHint")}
            </p>
            <div
              className="row"
              style={{ gap: 12, flexWrap: "wrap", alignItems: "flex-start" }}
            >
              {Array.from({ length: 1 + MAX_BLOG_EXTRA_IMAGES }, (_, slot) => {
                const isThumb = slot === 0;
                const src = isThumb
                  ? blog.thumbnail
                  : blog.images[slot - 1] || "";
                return (
                  <div key={slot} style={{ width: 140 }}>
                    <label className="sm" style={{ display: "block" }}>
                      {isThumb
                        ? t("admin.blogThumb")
                        : t("admin.blogPhotoN").replace(
                            "{n}",
                            String(slot + 1)
                          )}
                    </label>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (!f) return;
                        try {
                          const dataUrl = await readListingImageFile(f);
                          if (isThumb) {
                            setBlog({ ...blog, thumbnail: dataUrl });
                          } else {
                            const next = [...blog.images];
                            next[slot - 1] = dataUrl;
                            setBlog({ ...blog, images: next });
                          }
                        } catch (err) {
                          setMsg(
                            err instanceof Error
                              ? err.message
                              : t("admin.blogPhotoFailed")
                          );
                        }
                      }}
                    />
                    {src ? (
                      <div style={{ marginTop: 6 }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt=""
                          style={{
                            width: "100%",
                            height: 90,
                            objectFit: "cover",
                            borderRadius: 8,
                          }}
                        />
                        <button
                          type="button"
                          className="btn s o"
                          style={{ marginTop: 4, width: "100%" }}
                          onClick={() => {
                            if (isThumb) {
                              setBlog({ ...blog, thumbnail: "" });
                            } else {
                              const next = [...blog.images];
                              next[slot - 1] = "";
                              setBlog({ ...blog, images: next });
                            }
                          }}
                        >
                          {t("admin.blogRemovePhoto")}
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
            <button
              className="btn"
              style={{ marginTop: 12 }}
              onClick={() =>
                run(t("admin.blogPublishedOk"), async () => {
                  const images = blog.images.filter(Boolean);
                  await api("/api/blog", {
                    method: "POST",
                    json: {
                      title: blog.title,
                      body: blog.body,
                      format: blog.format,
                      publishedAt: blog.publishedAt,
                      thumbnail: blog.thumbnail,
                      images,
                    },
                  });
                  setBlog(emptyBlogForm());
                })
              }
            >
              {t("admin.blogPublish")}
            </button>
          </div>
          <div className="tbl" style={{ marginTop: 14 }}>
            <table>
              <tbody>
                {posts.map((p) => (
                  <tr key={p.id}>
                    <td>
                      {p.title}
                      {p.format === "php" ||
                      (!p.format &&
                        /<\?(?:php|=)/i.test(p.body || "")) ? (
                        <span className="mut sm"> · PHP</span>
                      ) : null}
                    </td>
                    <td>
                      <button
                        className="btn s o"
                        onClick={() => {
                          if (!confirm(`Delete post “${p.title}”?`)) return;
                          run(t("admin.blogDeletedOk"), async () => {
                            await api("/api/blog", {
                              method: "DELETE",
                              json: { id: p.id },
                            });
                          });
                        }}
                      >
                        {t("admin.blogDelete")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!posts.length ? (
              <p className="mut">{t("admin.blogEmpty")}</p>
            ) : null}
          </div>
        </>
      )}

      {tab === "set" && !settings ? (
        <p className="mut">Loading settings…</p>
      ) : null}
      {tab === "set" && settings && (
        <div className="card" style={{ maxWidth: 560 }}>
          <h3>Continue with Google</h3>
          <p className="sm mut">
            Paste the Google OAuth Web Client ID here so signup and login show a
            working Continue with Google button. Create it in Google Cloud →
            Credentials → OAuth client ID → Web application. Authorized
            JavaScript origins must include{" "}
            <code>https://socialsflip.com</code> and{" "}
            <code>https://www.socialsflip.com</code>.
          </p>
          <label>Google Client ID</label>
          <input
            value={settings.googleClientId || ""}
            onChange={(e) =>
              setSettings({ ...settings, googleClientId: e.target.value.trim() })
            }
            placeholder="123456789-abc.apps.googleusercontent.com"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
          <button
            className="btn"
            type="button"
            style={{ marginTop: 10 }}
            onClick={() =>
              run("Google Client ID saved", async () => {
                await api("/api/admin/settings", {
                  method: "POST",
                  json: { googleClientId: settings.googleClientId || "" },
                });
              })
            }
          >
            Save Google Client ID
          </button>

          <h3 style={{ marginTop: 28 }}>Escrow & crypto settings</h3>
          <p className="sm mut">
            Payments are crypto-only: USDT TRC20 (Tron) and USDT BEP20 (BNB Smart
            Chain). No JazzCash / bank / local methods.
          </p>
          <label>Escrow fee on every deal (%)</label>
          <input
            type="number"
            min={0}
            max={30}
            value={settings.fee}
            onChange={(e) =>
              setSettings({ ...settings, fee: Number(e.target.value) })
            }
          />
          <div className="note sm">
            <b>Trust Wallet tip:</b> App ko Trust Wallet se “link” nahi karte.
            Trust Wallet mein USDT deposit addresses copy karke yahan paste
            karein. Buyer wahan send karega; aap Trust Wallet / Tronscan /
            BscScan se check karke deal chat mein “Confirm payment” dabayein.
            Auto-confirm ke liye baad mein TronGrid + BscScan API keys chahiye
            hongi — Trust Wallet khud website ko webhook nahi bhejta.
          </div>
          <label>
            <input
              type="checkbox"
              checked={settings.autoDetectCrypto}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  autoDetectCrypto: e.target.checked,
                })
              }
              style={{ width: "auto", marginRight: 8 }}
            />
            Auto-detect crypto (placeholder — needs explorer API keys later)
          </label>
          <label>Payment window (minutes)</label>
          <input
            type="number"
            min={15}
            max={180}
            value={settings.paymentWindowMins ?? 60}
            onChange={(e) =>
              setSettings({
                ...settings,
                paymentWindowMins: Number(e.target.value),
              })
            }
          />
          <label>Seller response window (hours to accept)</label>
          <input
            type="number"
            min={1}
            max={168}
            value={settings.deliveryWindowHours ?? 24}
            onChange={(e) =>
              setSettings({
                ...settings,
                deliveryWindowHours: Number(e.target.value),
              })
            }
          />
          <p className="sm mut">
            Default 24h to accept a new deal. This is not a delivery limit. If the
            seller does not respond, the buyer can cancel from the deal room.
          </p>
          <label>Escrow hold guidance (days)</label>
          <input
            type="number"
            min={1}
            max={60}
            value={settings.escrowHoldDays ?? 7}
            onChange={(e) =>
              setSettings({
                ...settings,
                escrowHoldDays: Number(e.target.value),
              })
            }
          />
          <p className="sm mut">
            Shown to buyers: funds stay held until deal completes (typically up
            to this many days). Release only after buyer confirms delivery.
          </p>
          <label>
            <input
              type="checkbox"
              checked={!!settings.autoHoldOnProof}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  autoHoldOnProof: e.target.checked,
                })
              }
              style={{ width: "auto", marginRight: 8 }}
            />
            Legacy switch. USDT is held only after the blockchain confirms the exact transfer. A pasted hash does not mark an order paid.
          </label>
          <h3 style={{ marginTop: 18 }}>Escrow USDT addresses</h3>
          {settings.cryptoWallets.map((w, i) => (
            <div key={w.asset} style={{ marginBottom: 10 }}>
              <label>
                <input
                  type="checkbox"
                  checked={w.enabled}
                  onChange={(e) => {
                    const cryptoWallets = [...settings.cryptoWallets];
                    cryptoWallets[i] = { ...w, enabled: e.target.checked };
                    setSettings({ ...settings, cryptoWallets });
                  }}
                  style={{ width: "auto", marginRight: 8 }}
                />
                {w.label} {w.network ? `· ${w.network}` : ""}
              </label>
              <input
                placeholder={
                  w.asset === "USDT_TRC20"
                    ? "T… Tron address from Trust Wallet"
                    : "0x… BNB Smart Chain address from Trust Wallet"
                }
                value={w.address}
                onChange={(e) => {
                  const cryptoWallets = [...settings.cryptoWallets];
                  cryptoWallets[i] = { ...w, address: e.target.value.trim() };
                  setSettings({ ...settings, cryptoWallets });
                }}
              />
            </div>
          ))}
          <button
            className="btn"
            onClick={() =>
              run("Crypto settings saved", async () => {
                await api("/api/admin/settings", {
                  method: "POST",
                  json: { ...settings, allowDirectPayToSeller: false },
                });
              })
            }
          >
            Save settings
          </button>

          <h3 style={{ marginTop: 28 }}>Change admin password</h3>
          <p className="sm mut">
            Change this password before the site goes live.
          </p>
          <label>Current password</label>
          <input
            type="password"
            value={pw.current}
            onChange={(e) => setPw({ ...pw, current: e.target.value })}
          />
          <label>New password</label>
          <input
            type="password"
            value={pw.next}
            onChange={(e) => setPw({ ...pw, next: e.target.value })}
          />
          <button
            className="btn o"
            style={{ marginTop: 10 }}
            onClick={() =>
              run("Admin password updated", async () => {
                await api("/api/admin/password", {
                  method: "POST",
                  json: pw,
                });
                setPw({ current: "", next: "" });
              })
            }
          >
            Update password
          </button>
        </div>
      )}
    </section>
  );
}
