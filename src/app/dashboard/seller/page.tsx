"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { api } from "@/lib/api";
import { money } from "@/lib/constants";
import { CatIcon } from "@/components/Icons";
import { ListingCard } from "@/components/ListingCard";
import {
    FREELANCE_GIG_IDEAS,
  isFreelanceCategory,
  type Category,
  type DealStatus,
} from "@/lib/types";
import { dealStatusKey } from "@/lib/i18n/deal-status";
import {
  sellFormForCategory,
  showsMonetized,
} from "@/lib/category-filters";
import { readListingImageFile } from "@/lib/image-upload";

const SELL_BOARDS: [Category, string][] = [
  ["youtube", "YouTube"],
  ["instagram", "Instagram"],
  ["tiktok", "TikTok"],
  ["facebook", "Facebook"],
  ["x", "X (Twitter)"],
  ["freelance", "Freelance service"],
  ["ai", "AI Tools"],
  ["other", "Subscriptions & other"],
];
import { LocaleLink as Link } from "@/components/LocaleLink";
import { StartEscrowChat } from "@/components/StartEscrowChat";
import { useLang } from "@/components/LanguageProvider";
import { withLocalePrefix } from "@/lib/i18n/locale-path";

const emptyForm = () => ({
  title: "",
  cat: "",
  niche: "",
  followers: "",
  monetized: false,
  teaser: "",
  privateHandle: "",
  handlePublic: false,
  price: "",
  desc: "",
  stock: "1",
  listingType: "account",
  deliveryDays: "3",
  revisions: "1",
  img: "",
  /** Extra gallery slots (cover + up to 2 = 3 photos). */
  images: ["", ""] as [string, string],
  seoTags: ["", "", ""] as [string, string, string],
});

function SellerDashboardInner() {
  const { user, loading, refresh: refreshAuth, setUser } = useAuth();
  const { locale, t } = useLang();
  const router = useRouter();
  const search = useSearchParams();
  const [listings, setListings] = useState<
    {
      id: number;
      title: string;
      price: number;
      status: string;
      listed: boolean;
      cat: string;
      stock?: number;
      soldCount?: number;
      listingType?: string;
      isFreelance?: boolean;
      img?: string;
      coverUrl?: string;
      seller?: {
        id?: number;
        name: string;
        verified?: boolean;
        official?: boolean;
        avatarUrl?: string;
      } | null;
    }[]
  >([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [orders, setOrders] = useState<
    { id: number; title: string; total: number; status: DealStatus }[]
  >([]);
  const [offers, setOffers] = useState<
    {
      id: number;
      token: string;
      title: string;
      price: number;
      stock: number;
      status: string;
      sharePath: string;
      createdAt: string;
    }[]
  >([]);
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
  const [chats, setChats] = useState<
    {
      id: number;
      source: "inquiry" | "deal";
      kind: string;
      subject: string;
      buyerName: string;
      buyerEmail: string;
      sellerName: string;
      updatedAt: string;
    }[]
  >([]);
  const [form, setForm] = useState(emptyForm);
  const [successOpen, setSuccessOpen] = useState(false);
  const [successGig, setSuccessGig] = useState(false);
  const sellSpec = sellFormForCategory(form.cat);
  const isFreelanceForm = sellSpec?.kind === "freelance";
  const isAiForm = sellSpec?.kind === "ai";
  const isSubForm = sellSpec?.kind === "subscription";
  const canList = !!(user?.verified || user?.role === "admin");
  const [listMode, setListMode] = useState<"one" | "stock">("one");
  const [msg, setMsg] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [feePct, setFeePct] = useState(5);

  useEffect(() => {
    api<{ fee?: number }>("/api/settings/public")
      .then((d) => {
        if (typeof d.fee === "number" && Number.isFinite(d.fee)) setFeePct(d.fee);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push(withLocalePrefix("/auth/login", locale));
      return;
    }
    if (user.role === "buyer") {
      api<{ user: NonNullable<typeof user> }>("/api/account/become-seller", {
        method: "POST",
      })
        .then((d) => setUser(d.user))
        .catch(() => undefined);
    }
  }, [user, loading, router, locale, setUser]);

  async function refresh() {
    const [l, o, of, r, ch] = await Promise.all([
      api<{ listings: typeof listings }>("/api/listings?mine=1&lite=0"),
      api<{ orders: typeof orders }>("/api/orders?scope=seller"),
      api<{ offers: typeof offers }>("/api/offers"),
      api<{ requests: typeof requests }>("/api/private-requests"),
      api<{ chats: typeof chats }>("/api/chats"),
    ]);
    setListings(l.listings);
    setOrders(o.orders);
    setOffers(of.offers || []);
    setRequests(r.requests);
    setChats((ch.chats || []).filter((c) => c.kind !== "escrow"));
  }

  useEffect(() => {
    if (user && user.role !== "buyer") refresh().catch(() => {});
  }, [user]);

  async function startEdit(id: number) {
    setMsg("");
    try {
      const d = await api<{
        listing: {
          id: number;
          title: string;
          cat: string;
          niche?: string;
          followers?: string;
          monetized?: boolean;
          teaser?: string;
          privateHandle?: string | null;
          handlePublic?: boolean;
          price: number;
          desc?: string;
          stock?: number;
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
      const freelance = isFreelanceCategory(l.cat) || l.listingType === "service";
      const gallery = (l.images || []).filter(Boolean).slice(0, 2);
      const tags = (l.seoTags || []).filter(Boolean).slice(0, 3);
      setEditingId(l.id);
      setListMode(!freelance && (l.stock ?? 1) > 1 ? "stock" : "one");
      setForm({
        title: l.title || "",
        cat: l.cat || "",
        niche: l.niche || "",
        followers: l.followers || "",
        monetized: !!l.monetized,
        teaser: l.teaser || "",
        privateHandle: l.privateHandle || "",
        handlePublic: !!l.handlePublic,
        price: String(l.price ?? ""),
        desc: l.desc || "",
        stock: String(l.stock ?? 1),
        listingType: l.listingType || "account",
        deliveryDays: String(l.deliveryDays ?? 3),
        revisions: String(l.revisions ?? 1),
        img: l.coverUrl || l.img || "",
        images: [gallery[0] || "", gallery[1] || ""],
        seoTags: [tags[0] || "", tags[1] || "", tags[2] || ""],
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not open listing for edit");
    }
  }

  useEffect(() => {
    const raw = search.get("edit");
    if (!raw || !user || user.role === "buyer") return;
    const id = Number(raw);
    if (Number.isFinite(id) && id > 0) startEdit(id).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, user?.id]);

  async function deleteListing(id: number, title: string) {
    if (!window.confirm(t("listing.deleteConfirm"))) return;
    setDeletingId(id);
    setMsg("");
    try {
      await api(`/api/listings/${id}`, { method: "DELETE" });
      setMsg(`${t("listing.deleted")} ${title}`);
      await refresh();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setDeletingId(null);
    }
  }

  async function saveListing(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    if (!canList) {
      setMsg(t("listing.needVerifyBody"));
      return;
    }
    if (!SELL_BOARDS.some(([k]) => k === form.cat)) {
      setMsg("Choose what you are listing.");
      return;
    }
    const freelance = isFreelanceCategory(form.cat);
    const spec = sellFormForCategory(form.cat);
    const stock = freelance
      ? 9999
      : listMode === "one"
        ? 1
        : Math.max(1, Math.floor(Number(form.stock)) || 1);
    const freshImg =
      form.img.startsWith("data:image/") ? form.img : "";
    const galleryPayload = form.images.filter(Boolean);
    const seoTags = form.seoTags.map((t) => t.trim()).filter(Boolean).slice(0, 3);
    setSaving(true);
    try {
      if (editingId) {
        await api("/api/listings", {
          method: "PATCH",
          json: {
            id: editingId,
            title: form.title,
            niche: form.niche,
            teaser: form.teaser,
            desc: form.desc,
            price: Number(form.price),
            ...(freshImg ? { img: freshImg } : {}),
            images: galleryPayload,
            seoTags,
            followers: spec?.audience ? form.followers : "",
            monetized: spec?.monetized ? form.monetized : false,
            privateHandle: spec?.urlField ? form.privateHandle : "",
            handlePublic:
              freelance || !spec?.urlVisibility ? false : !!form.handlePublic,
            stock,
            deliveryDays: freelance ? Number(form.deliveryDays) || 3 : 0,
            revisions: freelance ? Number(form.revisions) || 1 : 0,
          },
        });
        setMsg(`Updated: ${form.title}`);
        setEditingId(null);
        setForm(emptyForm());
        setListMode("one");
      } else {
        await api("/api/listings", {
          method: "POST",
          json: {
            title: form.title,
            cat: form.cat,
            niche: form.niche,
            teaser: form.teaser,
            desc: form.desc,
            price: Number(form.price),
            img: freshImg,
            images: galleryPayload,
            seoTags,
            listingType: freelance
              ? "service"
              : form.cat === "ai" || form.cat === "other"
                ? "tool"
                : "account",
            followers: spec?.audience ? form.followers : "",
            monetized: spec?.monetized ? form.monetized : false,
            privateHandle: spec?.urlField ? form.privateHandle : "",
            handlePublic:
              freelance || !spec?.urlVisibility ? false : !!form.handlePublic,
            stock,
            deliveryDays: freelance ? Number(form.deliveryDays) || 3 : 0,
            revisions: freelance ? Number(form.revisions) || 1 : 0,
          },
        });
        setSuccessGig(freelance);
        setSuccessOpen(true);
        setMsg("");
        refreshAuth().catch(() => undefined);
        setForm(emptyForm());
        setListMode("one");
      }
      await refresh();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !user) return <p className="sec mut">Loading…</p>;

  return (
    <section className="sec">
      {successOpen ? (
        <div
          className="dep-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="list-success-title"
          onClick={() => setSuccessOpen(false)}
        >
          <div
            className="dep-modal-card list-success-card"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="crypto-kicker">SocialsFlip</p>
            <h2 id="list-success-title" style={{ marginTop: 4 }}>
              {successGig ? t("listing.successGigTitle") : t("listing.successTitle")}
            </h2>
            <p className="sm" style={{ marginTop: 8 }}>
              {successGig ? t("listing.successGigBody") : t("listing.successBody")}
            </p>
            <div className="row" style={{ marginTop: 16 }}>
              <button
                className="btn buy-go"
                type="button"
                onClick={() => setSuccessOpen(false)}
              >
                {t("listing.successOk")}
              </button>
              <Link className="btn o" href="/" onClick={() => setSuccessOpen(false)}>
                {t("home.browse")}
              </Link>
            </div>
          </div>
        </div>
      ) : null}
      <h1 style={{ fontSize: "2rem" }}>List anything</h1>
      <p className="mut">
        Post one account or a batch in stock. Photo, name, and verification stay in{" "}
        <Link href="/account" style={{ color: "var(--a)", fontWeight: 700 }}>
          Account
        </Link>
        .
      </p>
      <div className="row" style={{ marginTop: 12, alignItems: "center" }}>
        <StartEscrowChat />
        <span className="sm mut">Escrow is always available, before and after a listing.</span>
      </div>
      {msg ? <p className="okmsg">{msg}</p> : null}

      <h2>{editingId ? "Edit listing" : "New listing"}</h2>
      {!canList ? (
        <div className="card list-form" style={{ marginBottom: 18 }}>
          <h3 style={{ marginTop: 0 }}>{t("listing.needVerifyTitle")}</h3>
          <p className="sm mut">{t("listing.needVerifyBody")}</p>
          <Link className="btn" href="/account">
            {t("listing.needVerifyCta")}
          </Link>
        </div>
      ) : (
        <>
      <p className="sm mut">
        {editingId
          ? "Update your title, price, cover photo, and details. Changes go live right away."
          : "This goes live immediately. Buyers pay into escrow."}
      </p>
      {editingId ? (
        <div className="row" style={{ marginBottom: 10 }}>
          <button
            type="button"
            className="btn s o"
            onClick={() => {
              setEditingId(null);
              setForm(emptyForm());
              setListMode("one");
            }}
          >
            Cancel edit
          </button>
        </div>
      ) : null}
      <form className="card list-form" onSubmit={saveListing}>
        <p className="list-step">1 · What are you listing?</p>
        <div className="cat-pick" role="radiogroup" aria-label="Listing category">
          {SELL_BOARDS.map(([k, n]) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={form.cat === k}
              className={`cat-pick-btn ${form.cat === k ? "on" : ""}`}
              onClick={() => {
                if (editingId) return;
                const freelance = isFreelanceCategory(k);
                setListMode("one");
                setForm({
                  ...emptyForm(),
                  cat: k,
                  listingType: freelance
                    ? "service"
                    : k === "ai" || k === "other"
                      ? "tool"
                      : "account",
                  stock: "1",
                  img: form.img,
                });
              }}
            >
              <CatIcon cat={k} size={22} />
              <span>{n}</span>
            </button>
          ))}
        </div>
        {!form.cat ? (
          <p className="sm mut">Pick a board, then fill in the listing.</p>
        ) : null}
        {form.cat && sellSpec ? (
          <>
        <p className="list-step">2 · Complete the listing</p>
        {isFreelanceForm ? (
          <p className="sm mut">
            Freelance gig only — delivery time and revisions. No channel or stock fields.
          </p>
        ) : isAiForm ? (
          <p className="sm mut">
            AI Tools board — tool name, optional product link, and stock. No freelance fields.
          </p>
        ) : isSubForm ? (
          <p className="sm mut">
            Subscriptions & other — Netflix, Spotify, software seats, and similar. Stock and optional product link.
          </p>
        ) : (
          <p className="sm mut">
            Social account listing — audience and URL for this platform only.
          </p>
        )}
        {sellSpec.stockMode ? (
          <div className="list-mode">
            <p className="sm" style={{ marginTop: 0 }}>
              <b>What are you listing?</b>
            </p>
            <div className="row">
              <button
                type="button"
                className={`btn s ${listMode === "one" ? "" : "o"}`}
                onClick={() => {
                  setListMode("one");
                  setForm({ ...form, stock: "1" });
                }}
              >
                {isSubForm
                  ? "One subscription"
                  : isAiForm
                    ? "One tool"
                    : "One account"}
              </button>
              <button
                type="button"
                className={`btn s ${listMode === "stock" ? "" : "o"}`}
                onClick={() => {
                  setListMode("stock");
                  setForm({ ...form, stock: form.stock === "1" ? "100" : form.stock });
                }}
              >
                {isSubForm
                  ? "Stock of similar subscriptions"
                  : isAiForm
                    ? "Stock of similar tools"
                    : "Stock of similar accounts"}
              </button>
            </div>
            <p className="sm mut">
              {listMode === "one"
                ? isSubForm
                  ? "One subscription or seat. Buyers see 1 available."
                  : isAiForm
                    ? "One tool or subscription. Buyers see 1 available."
                    : "One channel or page, with its audience count and link. Buyers see 1 available."
                : isSubForm
                  ? "Many similar subscriptions, written once. Each sale takes one from stock."
                  : isAiForm
                    ? "Many similar tools, written once. Each sale takes one from stock."
                    : "Many similar accounts, written once. Each sale takes one. Send that buyer’s link in the deal chat."}
            </p>
          </div>
        ) : null}
        {listMode === "stock" && sellSpec.stockMode ? (
          <>
            <label>Available stock</label>
            <input
              type="number"
              min={1}
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              placeholder="100"
            />
            <p className="sm mut">
              Buyers see this count at the top of the listing, for example “{form.stock || "100"} available”.
            </p>
          </>
        ) : null}
        <label>Title</label>
        <input
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder={
            isFreelanceForm
              ? "e.g. YouTube Thumbnail Pack (5 designs)"
              : isSubForm
                ? listMode === "stock"
                  ? "e.g. Netflix premium seats"
                  : "e.g. Spotify Family plan"
                : isAiForm
                  ? listMode === "stock"
                    ? "e.g. ChatGPT Plus accounts"
                    : "e.g. Midjourney account"
                  : listMode === "stock"
                    ? "e.g. Monetized YouTube channels"
                    : "e.g. YouTube channel — 1,000 subscribers"
          }
          required
        />
        <label>
          {isFreelanceForm
            ? "Gig niche / skill"
            : isSubForm
              ? "Subscription type"
              : isAiForm
                ? "Tool type"
                : "Niche"}
        </label>
        <input
          value={form.niche}
          onChange={(e) => setForm({ ...form, niche: e.target.value })}
          placeholder={
            isFreelanceForm
              ? "e.g. Thumbnail design"
              : isSubForm
                ? "e.g. Streaming / software"
                : isAiForm
                  ? "e.g. Image generation"
                  : form.cat === "youtube"
                    ? "e.g. Gaming"
                    : ""
          }
        />
        {sellSpec.gigIdeas ? (
          <div className="row" style={{ flexWrap: "wrap", gap: 6 }}>
            {FREELANCE_GIG_IDEAS.map((idea) => (
              <button
                key={idea}
                type="button"
                className="btn s o"
                onClick={() =>
                  setForm({
                    ...form,
                    niche: idea,
                    title: form.title || idea,
                  })
                }
              >
                {idea}
              </button>
            ))}
          </div>
        ) : null}
        {sellSpec.audience ? (
          <>
            <label>
              {sellSpec.audience === "subscribers"
                ? "Subscribers"
                : "Followers"}
            </label>
            <input
              value={form.followers}
              onChange={(e) => setForm({ ...form, followers: e.target.value })}
              placeholder={listMode === "stock" ? "e.g. 1,000 each" : "1,000"}
            />
          </>
        ) : null}
        {sellSpec.monetized || showsMonetized(form.cat) ? (
          <label>
            <input
              type="checkbox"
              checked={form.monetized}
              onChange={(e) =>
                setForm({ ...form, monetized: e.target.checked })
              }
              style={{ width: "auto", marginRight: 8 }}
            />
            Monetized
          </label>
        ) : null}
        {sellSpec.urlField ? (
          <>
            <label>
              {listMode === "stock"
                ? "Sample link (optional)"
                : sellSpec.urlField === "product"
                  ? "Product / login URL (optional)"
                  : sellSpec.urlField === "channel"
                    ? t("listing.channelUrl")
                    : "Profile URL"}
            </label>
            <input
              value={form.privateHandle}
              onChange={(e) =>
                setForm({ ...form, privateHandle: e.target.value })
              }
              placeholder={
                form.cat === "youtube"
                  ? "https://youtube.com/@channel"
                  : form.cat === "instagram"
                    ? "https://instagram.com/username"
                    : form.cat === "tiktok"
                      ? "https://tiktok.com/@username"
                      : form.cat === "facebook"
                        ? "https://facebook.com/page"
                        : "https://"
              }
            />
            {listMode === "one" && sellSpec.urlVisibility ? (
              <div className="handle-vis" role="radiogroup" aria-label="URL visibility">
                <label className={`handle-vis-opt ${!form.handlePublic ? "on" : ""}`}>
                  <input
                    type="radio"
                    name="handleVis"
                    checked={!form.handlePublic}
                    onChange={() => setForm({ ...form, handlePublic: false })}
                  />
                  <span>
                    <b>{t("listing.hideUrl")}</b>
                    <small>{t("listing.hideUrlHint")}</small>
                  </span>
                </label>
                <label className={`handle-vis-opt ${form.handlePublic ? "on" : ""}`}>
                  <input
                    type="radio"
                    name="handleVis"
                    checked={!!form.handlePublic}
                    onChange={() => setForm({ ...form, handlePublic: true })}
                  />
                  <span>
                    <b>{t("listing.showUrl")}</b>
                    <small>{t("listing.showUrlHint")}</small>
                  </span>
                </label>
              </div>
            ) : listMode === "stock" ? (
              <p className="sm mut">
                Leave blank if each unit has its own link. After payment, send that
                buyer’s link in the deal chat.
              </p>
            ) : null}
          </>
        ) : null}
        {sellSpec.gigMeta ? (
          <>
            <label>Delivery time (days)</label>
            <input
              type="number"
              min={1}
              max={60}
              value={form.deliveryDays}
              onChange={(e) =>
                setForm({ ...form, deliveryDays: e.target.value })
              }
            />
            <label>Revisions included</label>
            <input
              type="number"
              min={0}
              max={20}
              value={form.revisions}
              onChange={(e) => setForm({ ...form, revisions: e.target.value })}
            />
            <p className="sm mut">
              No stock limit — buyers see how many times this gig was purchased
              (total sold), not inventory.
            </p>
          </>
        ) : null}
        <label>Teaser description</label>
        <textarea
          rows={2}
          value={form.teaser}
          onChange={(e) => setForm({ ...form, teaser: e.target.value })}
        />
        {sellSpec.stockMode && listMode === "one" ? (
          <p className="sm mut">
            Stock for this listing is 1.
          </p>
        ) : null}
        <label>{t("listing.photosLabel")}</label>
        <p className="sm mut" style={{ marginTop: 0 }}>
          {t("listing.photosHint")}
        </p>
        <div
          className="row"
          style={{ gap: 12, flexWrap: "wrap", alignItems: "flex-start" }}
        >
          {[0, 1, 2].map((slot) => {
            const isCover = slot === 0;
            const src = isCover ? form.img : form.images[slot - 1];
            return (
              <div key={slot} style={{ width: 140 }}>
                <label className="sm" style={{ display: "block" }}>
                  {isCover
                    ? t("listing.photoCover")
                    : t("listing.photoExtra").replace("{n}", String(slot + 1))}
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label={
                    isCover
                      ? t("listing.photoCover")
                      : t("listing.photoExtra").replace("{n}", String(slot + 1))
                  }
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (!f) return;
                    setMsg(t("listing.photoCompressing"));
                    try {
                      const dataUrl = await readListingImageFile(f);
                      if (isCover) {
                        setForm({ ...form, img: dataUrl });
                      } else {
                        const next = [...form.images] as [string, string];
                        next[slot - 1] = dataUrl;
                        setForm({ ...form, images: next });
                      }
                      setMsg(t("listing.photoReady"));
                    } catch (err) {
                      if (isCover) {
                        setForm({
                          ...form,
                          img: form.img.startsWith("data:image/") ? "" : form.img,
                        });
                      }
                      setMsg(
                        err instanceof Error ? err.message : t("listing.photoFailed")
                      );
                    }
                  }}
                />
                {src ? (
                  <div style={{ position: "relative", marginTop: 6 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt=""
                      style={{
                        width: "100%",
                        height: 90,
                        objectFit: "cover",
                        borderRadius: 10,
                        border: "1px solid var(--line)",
                      }}
                    />
                    {!isCover ? (
                      <button
                        type="button"
                        className="btn s o"
                        style={{ marginTop: 4, width: "100%" }}
                        onClick={() => {
                          const next = [...form.images] as [string, string];
                          next[slot - 1] = "";
                          setForm({ ...form, images: next });
                        }}
                      >
                        {t("listing.photoRemove")}
                      </button>
                    ) : null}
                  </div>
                ) : (
                  <p className="sm mut" style={{ marginTop: 4 }}>
                    {isCover ? t("listing.photoCoverEmpty") : t("listing.photoOptional")}
                  </p>
                )}
              </div>
            );
          })}
        </div>
        <label style={{ marginTop: 14 }}>{t("listing.seoTagsLabel")}</label>
        <p className="sm mut" style={{ marginTop: 0 }}>
          {t("listing.seoTagsHint")}
        </p>
        <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
          {form.seoTags.map((tag, i) => (
            <input
              key={i}
              value={tag}
              maxLength={48}
              placeholder={t("listing.seoTagPlaceholder").replace(
                "{n}",
                String(i + 1)
              )}
              style={{ maxWidth: 200 }}
              onChange={(e) => {
                const next = [...form.seoTags] as [string, string, string];
                next[i] = e.target.value;
                setForm({ ...form, seoTags: next });
              }}
            />
          ))}
        </div>
        <label>Price (USD)</label>
        <input
          type="number"
          value={form.price}
          onChange={(e) => setForm({ ...form, price: e.target.value })}
          required
        />
        <label>Full description</label>
        <textarea
          rows={3}
          value={form.desc}
          onChange={(e) => setForm({ ...form, desc: e.target.value })}
        />
        <button className="btn" type="submit" disabled={saving}>
          {saving
            ? "Saving…"
            : editingId
              ? "Save changes"
              : "Publish listing"}
        </button>
          </>
        ) : null}
      </form>
      <p className="note sm">
        Payments are crypto-only (USDT TRC20 / BEP20) into SocialsFlip escrow.
        Buyers do not pay you via local methods.
      </p>
        </>
      )}

      <h2 style={{ marginTop: 24 }}>Your listings</h2>
      <p className="sm mut" style={{ marginTop: 0 }}>
        Same cards buyers see on the homepage — edit cover, price, and details anytime.
      </p>
      <div className="grid seller-mine-grid">
        {listings.map((l) => {
          const freelance =
            isFreelanceCategory(l.cat) ||
            l.isFreelance ||
            l.listingType === "service";
          return (
            <div key={l.id} className="seller-mine-card">
              <ListingCard
                feePct={feePct}
                listing={{
                  ...l,
                  img: l.coverUrl || l.img || `/api/listings/${l.id}/cover`,
                  seller: l.seller || {
                    id: user.id,
                    name: user.name,
                    verified: user.verified,
                    official: user.official,
                    avatarUrl: user.avatarUrl,
                  },
                }}
              />
              <div className="seller-mine-actions">
                <span className={`pill ${l.listed ? "g" : "w"}`}>
                  {l.status}
                  {l.listed ? " · live" : ""}
                  {!freelance && (l.stock ?? 1) <= 0 ? " · sold out" : ""}
                </span>
                {!freelance ? (
                  <label className="sm seller-stock-edit">
                    Stock
                    <input
                      key={`${l.id}-${l.stock ?? 0}`}
                      type="number"
                      min={0}
                      defaultValue={l.stock ?? 1}
                      aria-label={`Stock for ${l.title}`}
                      onBlur={async (e) => {
                        const stock = Number(e.target.value);
                        if (!Number.isFinite(stock) || stock < 0) return;
                        try {
                          await api("/api/listings", {
                            method: "PATCH",
                            json: { id: l.id, stock },
                          });
                          setMsg(`Stock updated: ${l.title} → ${stock}`);
                          await refresh();
                        } catch (err) {
                          setMsg(
                            err instanceof Error
                              ? err.message
                              : "Stock update failed"
                          );
                        }
                      }}
                    />
                  </label>
                ) : (
                  <span className="sm mut">{l.soldCount ?? 0} sold</span>
                )}
                <button
                  type="button"
                  className="btn s"
                  onClick={() => startEdit(l.id)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="btn s d"
                  disabled={deletingId === l.id}
                  onClick={() => deleteListing(l.id, l.title)}
                >
                  {deletingId === l.id ? "…" : t("listing.delete")}
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {!listings.length ? <p className="mut">No listings yet.</p> : null}

      <h2 style={{ marginTop: 24 }}>Created deal links</h2>
      <div className="tbl">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Price</th>
              <th>Stock left</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {offers.map((o) => (
              <tr key={o.id}>
                <td>{o.title}</td>
                <td>{money(o.price)}</td>
                <td>{o.stock}</td>
                <td>
                  <span className={`pill ${o.status === "open" ? "g" : "w"}`}>
                    {o.status}
                  </span>
                </td>
                <td className="row">
                  <Link className="btn s" href={`/offer/${o.token}`}>
                    Open
                  </Link>
                  <button
                    className="btn s o"
                    type="button"
                    onClick={async () => {
                      const full =
                        typeof window !== "undefined"
                          ? `${window.location.origin}${o.sharePath || `/offer/${o.token}`}`
                          : o.sharePath || `/offer/${o.token}`;
                      await navigator.clipboard.writeText(full);
                      setMsg("Deal link copied.");
                    }}
                  >
                    Copy link
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!offers.length ? (
          <p className="mut">
            No created deals yet.{" "}
            <Link href="/create-deal">Create a private deal link</Link>
          </p>
        ) : null}
      </div>

      <h2 style={{ marginTop: 24 }}>Private detail requests</h2>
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
                        onClick={async () => {
                          await api("/api/private-requests", {
                            method: "PATCH",
                            json: { id: r.id, approve: true },
                          });
                          refresh();
                        }}
                      >
                        Approve
                      </button>{" "}
                      <button
                        className="btn s o"
                        onClick={async () => {
                          await api("/api/private-requests", {
                            method: "PATCH",
                            json: { id: r.id, approve: false },
                          });
                          refresh();
                        }}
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
        {!requests.length ? <p className="mut">No requests.</p> : null}
      </div>

      <h2 style={{ marginTop: 24 }}>Buyer chats and deal rooms</h2>
      <div className="tbl">
        <table>
          <thead>
            <tr>
              <th>Buyer</th>
              <th>Topic</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {chats.map((c) => (
              <tr key={`${c.source}-${c.id}`}>
                <td>
                  {c.buyerName}
                  <br />
                  <span className="mut sm">{c.buyerEmail}</span>
                </td>
                <td>{c.subject}</td>
                <td>
                  <Link className="btn s" href={c.source === "deal" ? `/deal/${c.id}` : c.id ? `/chat/${c.id}` : "/chats?start=escrow"}>
                    Reply as {c.sellerName || user.name || "you"}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!chats.length ? (
          <p className="mut">No pre-deal chats yet.</p>
        ) : null}
      </div>

      <h2 style={{ marginTop: 24 }}>Deals</h2>
      <div className="tbl">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Item</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>{o.id}</td>
                <td>{o.title}</td>
                <td>{t(dealStatusKey(o.status))}</td>
                <td>
                  <Link className="btn s o" href={`/deal/${o.id}`}>
                    Chat
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!orders.length ? <p className="mut">No deals yet.</p> : null}
      </div>
    </section>
  );
}

export default function SellerDashboard() {
  return (
    <Suspense fallback={<p className="sec mut">Loading…</p>}>
      <SellerDashboardInner />
    </Suspense>
  );
}
