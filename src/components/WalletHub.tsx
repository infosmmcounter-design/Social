"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { money } from "@/lib/constants";
import { LocaleLink as Link } from "@/components/LocaleLink";
import { useLang } from "@/components/LanguageProvider";
import type { MsgKey } from "@/lib/i18n/messages";

type Deposit = {
  id: number;
  amount: number;
  note: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  network?: string;
  address?: string;
  expectedMicro?: string;
  expiresAt?: string;
  confirmations?: number;
  txHash?: string | null;
};

type Withdrawal = {
  id: number;
  amount: number;
  network: string;
  address: string;
  status: "pending" | "processing" | "paid" | "rejected" | "canceled";
  createdAt: string;
  note?: string;
  txHash?: string | null;
};

type Ledger = {
  id: number;
  kind: string;
  status: string;
  amount: number;
  note: string;
  createdAt: string;
  orderId?: number | null;
  network?: string;
  txHash?: string | null;
};

type InProgress = {
  id: string;
  kind: string;
  title: string;
  amount: number;
  status: string;
  createdAt: string;
  meta: string;
  refId: number;
};

type WalletAddr = { asset: string; network: string; address: string; label?: string };

type Tab = "overview" | "progress" | "deposits" | "withdrawals" | "refunds" | "activity";

function exactAmount(d: Deposit) {
  if (!d.expectedMicro) return d.amount.toFixed(2);
  return (Number(d.expectedMicro) / 1_000_000).toFixed(6);
}

function shortAddr(addr: string) {
  const a = (addr || "").trim();
  if (a.length < 16) return a;
  return `${a.slice(0, 8)}…${a.slice(-6)}`;
}

function statusPill(status: string) {
  const s = status.toLowerCase();
  if (["approved", "paid", "completed", "g"].includes(s)) return "g";
  if (["pending", "processing", "confirming", "in_escrow", "pending_payout", "w"].includes(s))
    return "w";
  if (["rejected", "canceled", "failed", "refunded"].includes(s)) return "b";
  return "w";
}

export function WalletHub({
  open,
  onClose,
  onBalance,
}: {
  open: boolean;
  onClose: () => void;
  onBalance?: (n: number) => void;
}) {
  const { t } = useLang();
  const tf = (key: MsgKey, vars: Record<string, string>) => {
    let s = t(key);
    for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(v);
    return s;
  };
  const [tab, setTab] = useState<Tab>("overview");
  const [balance, setBalance] = useState(0);
  const [pendingDeposit, setPendingDeposit] = useState(0);
  const [pendingWithdraw, setPendingWithdraw] = useState(0);
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [ledger, setLedger] = useState<Ledger[]>([]);
  const [inProgress, setInProgress] = useState<InProgress[]>([]);
  const [refunds, setRefunds] = useState<Ledger[]>([]);
  const [wallets, setWallets] = useState<WalletAddr[]>([]);
  const [net, setNet] = useState<"USDT_TRC20" | "USDT_BEP20">("USDT_TRC20");
  const [amount, setAmount] = useState("");
  const [wdAmount, setWdAmount] = useState("");
  const [wdAddress, setWdAddress] = useState("");
  const [mode, setMode] = useState<"deposit" | "withdraw">("deposit");
  const [qr, setQr] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState<"addr" | "amt" | "">("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const d = await api<{
      balance: number;
      pendingDeposit?: number;
      pendingWithdraw?: number;
      deposits: Deposit[];
      withdrawals?: Withdrawal[];
      ledger?: Ledger[];
      inProgress?: InProgress[];
      refunds?: Ledger[];
      wallets?: WalletAddr[];
    }>("/api/wallet");
    setBalance(d.balance);
    setPendingDeposit(d.pendingDeposit || 0);
    setPendingWithdraw(d.pendingWithdraw || 0);
    setDeposits(d.deposits || []);
    setWithdrawals(d.withdrawals || []);
    setLedger(d.ledger || []);
    setInProgress(d.inProgress || []);
    setRefunds(d.refunds || []);
    setWallets(d.wallets || []);
    onBalance?.(d.balance);
  }, [onBalance]);

  useEffect(() => {
    if (!open) return;
    load().catch((e) => setErr(e instanceof Error ? e.message : "Failed"));
  }, [open, load]);

  const openDep = deposits.find(
    (d) =>
      d.status === "pending" &&
      d.expectedMicro &&
      d.address &&
      (!d.network || d.network === net)
  );

  useEffect(() => {
    if (!open || !openDep?.id) return;
    const id = window.setInterval(() => {
      load().catch(() => undefined);
    }, 8000);
    return () => window.clearInterval(id);
  }, [open, openDep?.id, load]);

  const selectedWallet = wallets.find((w) => w.asset === net) || null;
  const showAddress = openDep?.address || selectedWallet?.address || "";
  const isBep = net === "USDT_BEP20";
  const netShort = isBep ? "BEP20" : "TRC20";
  const netDetail = isBep ? "BNB Smart Chain · BSC / BEP20" : "Tron · TRC20";
  const netLabel = isBep
    ? "USDT · BNB Smart Chain (BEP20)"
    : "USDT · Tron (TRC20)";

  useEffect(() => {
    if (!showAddress || !open || mode !== "deposit") {
      setQr("");
      return;
    }
    let stop = false;
    import("qrcode").then((QR) =>
      QR.toString(showAddress, { type: "svg", margin: 1, width: 176 }).then((svg) => {
        if (!stop) setQr(svg);
      })
    );
    return () => {
      stop = true;
    };
  }, [showAddress, open, mode]);

  async function startDeposit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      const d = await api<{ message: string }>("/api/wallet", {
        method: "POST",
        json: { amount: Number(amount), network: net },
      });
      setMsg(d.message);
      setAmount("");
      await load();
      setTab("progress");
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  async function startWithdraw(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      const d = await api<{ message: string }>("/api/wallet", {
        method: "POST",
        json: {
          action: "withdraw",
          amount: Number(wdAmount),
          network: net,
          address: wdAddress,
        },
      });
      setMsg(d.message);
      setWdAmount("");
      await load();
      setTab("withdrawals");
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  async function cancelWithdraw(id: number) {
    setErr("");
    setBusy(true);
    try {
      const d = await api<{ message: string }>("/api/wallet", {
        method: "POST",
        json: { action: "cancel_withdraw", withdrawalId: id },
      });
      setMsg(d.message);
      await load();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;

  const tabs: [Tab, string][] = [
    ["overview", t("wallet.tabOverview")],
    ["progress", `${t("wallet.tabProgress")} (${inProgress.length})`],
    ["deposits", t("wallet.tabDeposits")],
    ["withdrawals", t("wallet.tabWithdrawals")],
    ["refunds", t("wallet.tabRefunds")],
    ["activity", t("wallet.tabActivity")],
  ];

  return (
    <div className="dep-modal wal-hub-modal" role="dialog" aria-label={t("wallet.title")}>
      <div className="dep-modal-card dep-premium wal-hub">
        <div className="dep-premium-head">
          <button type="button" className="btn s o" onClick={onClose}>
            {t("wallet.back")}
          </button>
          <h2>{t("wallet.title")}</h2>
        </div>

        <div className="wal-balance-card">
          <div>
            <p className="acc-kicker dark">{t("wallet.available")}</p>
            <strong className="wal-balance">{money(balance)}</strong>
            <p className="sm mut" style={{ margin: "6px 0 0" }}>
              {tf("wallet.watchingHeld", {
                pendingDeposit: money(pendingDeposit),
                pendingWithdraw: money(pendingWithdraw),
              })}
            </p>
          </div>
          <div className="wal-balance-actions">
            <button
              type="button"
              className={`btn s ${mode === "deposit" ? "" : "o"}`}
              onClick={() => {
                setMode("deposit");
                setTab("overview");
              }}
            >
              {t("wallet.deposit")}
            </button>
            <button
              type="button"
              className={`btn s ${mode === "withdraw" ? "" : "o"}`}
              onClick={() => {
                setMode("withdraw");
                setTab("overview");
              }}
            >
              {t("wallet.withdraw")}
            </button>
          </div>
        </div>

        {msg ? <p className="okmsg">{msg}</p> : null}
        {err ? <p className="err">{err}</p> : null}

        <div className="wal-tabs" role="tablist">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={tab === id ? "on" : ""}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "overview" ? (
          <div className="wal-panel">
            {mode === "deposit" ? (
              <>
                <p className="dep-pick-label">{t("wallet.depositLane")}</p>
                <div className="dep-lane-pick" role="radiogroup" aria-label={t("wallet.networkGroup")}>
                  {(["USDT_TRC20", "USDT_BEP20"] as const).map((asset) => {
                    const w = wallets.find((x) => x.asset === asset);
                    const on = net === asset;
                    const bep = asset === "USDT_BEP20";
                    return (
                      <button
                        key={asset}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        className={`dep-lane ${bep ? "bep" : "trc"} ${on ? "on" : ""} ${w?.address ? "" : "off"}`}
                        onClick={() => {
                          if (!w?.address) {
                            setErr(bep ? t("wallet.bepReady") : t("wallet.trcReady"));
                            return;
                          }
                          setErr("");
                          setNet(asset);
                        }}
                      >
                        <span className="dep-lane-mark" aria-hidden>
                          {bep ? "BSC" : "TRX"}
                        </span>
                        <span className="dep-lane-body">
                          <span className="dep-lane-title">
                            <b>{bep ? "USDT · BEP20" : "USDT · TRC20"}</b>
                            {on ? <em>{t("wallet.active")}</em> : <em className="idle">{t("wallet.open")}</em>}
                          </span>
                          <span className="dep-lane-chain">
                            {bep ? t("wallet.bepOnly") : t("wallet.trcOnly")}
                          </span>
                          <code className="dep-lane-addr">
                            {w?.address ? shortAddr(w.address) : t("wallet.notSet")}
                          </code>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {showAddress ? (
                  <div className={`dep-stage ${isBep ? "bep" : "trc"}`}>
                    <div className="dep-stage-ribbon">
                      <span className="dep-stage-dot" aria-hidden />
                      <div>
                        <strong>{tf("wallet.depositWindow", { net: netShort })}</strong>
                        <span>{tf("wallet.autoCredit", { detail: netDetail })}</span>
                      </div>
                    </div>
                    {qr ? (
                      <div className="dep-qr-wrap">
                        <div className="crypto-qr" dangerouslySetInnerHTML={{ __html: qr }} />
                      </div>
                    ) : null}
                    <h3>{tf("wallet.sendHere", { net: netShort })}</h3>
                    <div className="dep-addr-row">
                      <code className="dep-addr">{showAddress}</code>
                      <button
                        type="button"
                        className={`dep-copy ${isBep ? "bep" : "trc"}`}
                        onClick={async () => {
                          await navigator.clipboard.writeText(showAddress);
                          setCopied("addr");
                          window.setTimeout(() => setCopied(""), 2000);
                        }}
                      >
                        {copied === "addr" ? "✓" : "⧉"}
                      </button>
                    </div>
                    <span className={`dep-net-badge ${isBep ? "bep" : "trc"}`}>{netLabel}</span>
                  </div>
                ) : null}

                {!openDep ? (
                  <form className="dep-amount-form" onSubmit={startDeposit}>
                    <label>{t("wallet.amountDeposit")}</label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required
                    />
                    <button className="btn buy-go" type="submit" disabled={busy} style={{ marginTop: 12 }}>
                      {busy ? "…" : tf("wallet.watchDeposit", { net: netShort })}
                    </button>
                  </form>
                ) : (
                  <div className={`dep-watch-card ${isBep ? "bep" : "trc"}`}>
                    <p className="sm" style={{ margin: 0 }}>
                      {tf("wallet.watchingNet", { net: netShort })}
                    </p>
                    <div className="dep-exact-row">
                      <p className="dep-exact">{exactAmount(openDep)} USDT</p>
                      <button
                        type="button"
                        className="btn s"
                        onClick={async () => {
                          await navigator.clipboard.writeText(exactAmount(openDep));
                          setCopied("amt");
                          window.setTimeout(() => setCopied(""), 2000);
                        }}
                      >
                        {copied === "amt" ? t("wallet.copied") : t("wallet.copyAmount")}
                      </button>
                    </div>
                    <p className="sm mut">
                      {openDep.note}
                      {openDep.confirmations
                        ? ` · ${openDep.confirmations} ${t("wallet.confirmations")}`
                        : ""}
                    </p>
                  </div>
                )}
              </>
            ) : (
              <form className="dep-amount-form" onSubmit={startWithdraw}>
                <p className="sm mut">{t("wallet.withdrawHint")}</p>
                <label>{t("wallet.network")}</label>
                <div className="pay-choice" style={{ marginTop: 0 }}>
                  <button
                    type="button"
                    className={`pay-choice-card crypto ${!isBep ? "on" : ""}`}
                    onClick={() => setNet("USDT_TRC20")}
                  >
                    <b>TRC20</b>
                    <span>Tron</span>
                  </button>
                  <button
                    type="button"
                    className={`pay-choice-card crypto ${isBep ? "on" : ""}`}
                    onClick={() => setNet("USDT_BEP20")}
                  >
                    <b>BEP20</b>
                    <span>BNB Smart Chain</span>
                  </button>
                </div>
                <label>{t("wallet.amountUsdt")}</label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={wdAmount}
                  onChange={(e) => setWdAmount(e.target.value)}
                  required
                />
                <label>{tf("wallet.yourAddress", { net: netShort })}</label>
                <input
                  value={wdAddress}
                  onChange={(e) => setWdAddress(e.target.value)}
                  placeholder={isBep ? "0x…" : "T…"}
                  required
                />
                <button className="btn buy-go" type="submit" disabled={busy} style={{ marginTop: 12 }}>
                  {busy
                    ? "…"
                    : tf("wallet.requestWithdraw", {
                        amount: money(Number(wdAmount) || 0),
                      })}
                </button>
              </form>
            )}
          </div>
        ) : null}

        {tab === "progress" ? (
          <div className="wal-panel">
            {!inProgress.length ? (
              <p className="sm mut">{t("wallet.progressEmpty")}</p>
            ) : (
              inProgress.map((row) => (
                <div key={row.id} className="wal-row">
                  <div>
                    <b>{row.title}</b>
                    <span className="sm mut">
                      {new Date(row.createdAt).toLocaleString()} · {row.meta}
                    </span>
                  </div>
                  <div className="wal-row-right">
                    <span className={`pill ${statusPill(row.status)}`}>{row.status}</span>
                    <strong className={row.amount < 0 ? "neg" : "pos"}>
                      {row.amount < 0 ? "−" : "+"}
                      {money(Math.abs(row.amount))}
                    </strong>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : null}

        {tab === "deposits" ? (
          <div className="wal-panel">
            {!deposits.length ? (
              <p className="sm mut">{t("wallet.depositsEmpty")}</p>
            ) : (
              deposits.map((d) => (
                <div key={d.id} className="wal-row">
                  <div>
                    <b>
                      Deposit #{d.id}
                      {d.network
                        ? ` · ${d.network === "USDT_BEP20" ? "BEP20" : "TRC20"}`
                        : ""}
                    </b>
                    <span className="sm mut">
                      {new Date(d.createdAt).toLocaleString()} · {d.note}
                    </span>
                  </div>
                  <div className="wal-row-right">
                    <span className={`pill ${statusPill(d.status)}`}>{d.status}</span>
                    <strong className="pos">+{money(d.amount)}</strong>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : null}

        {tab === "withdrawals" ? (
          <div className="wal-panel">
            {!withdrawals.length ? (
              <p className="sm mut">{t("wallet.withdrawalsEmpty")}</p>
            ) : (
              withdrawals.map((w) => (
                <div key={w.id} className="wal-row">
                  <div>
                    <b>
                      Withdrawal #{w.id} · {w.network === "USDT_BEP20" ? "BEP20" : "TRC20"}
                    </b>
                    <span className="sm mut" style={{ wordBreak: "break-all" }}>
                      {new Date(w.createdAt).toLocaleString()} · {shortAddr(w.address)}
                      {w.txHash ? ` · tx ${w.txHash.slice(0, 10)}…` : ""}
                    </span>
                  </div>
                  <div className="wal-row-right">
                    <span className={`pill ${statusPill(w.status)}`}>{w.status}</span>
                    <strong className="neg">−{money(w.amount)}</strong>
                    {w.status === "pending" ? (
                      <button
                        type="button"
                        className="btn s o"
                        disabled={busy}
                        onClick={() => cancelWithdraw(w.id)}
                      >
                        {t("wallet.cancel")}
                      </button>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : null}

        {tab === "refunds" ? (
          <div className="wal-panel">
            {!refunds.length ? (
              <p className="sm mut">{t("wallet.refundsEmpty")}</p>
            ) : (
              refunds.map((r) => (
                <div key={r.id} className="wal-row">
                  <div>
                    <b>{r.note}</b>
                    <span className="sm mut">
                      {new Date(r.createdAt).toLocaleString()}
                      {r.orderId ? ` · deal #${r.orderId}` : ""}
                    </span>
                  </div>
                  <div className="wal-row-right">
                    <span className={`pill ${statusPill(r.status)}`}>{r.status}</span>
                    <strong className={r.amount < 0 ? "neg" : "pos"}>
                      {r.amount < 0 ? "−" : "+"}
                      {money(Math.abs(r.amount))}
                    </strong>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : null}

        {tab === "activity" ? (
          <div className="wal-panel">
            {!ledger.length ? (
              <p className="sm mut">{t("wallet.activityEmpty")}</p>
            ) : (
              ledger.map((e) => (
                <div key={e.id} className="wal-row">
                  <div>
                    <b>
                      {e.kind.replace(/_/g, " ")} · {e.note}
                    </b>
                    <span className="sm mut">
                      {new Date(e.createdAt).toLocaleString()}
                      {e.orderId ? (
                        <>
                          {" · "}
                          <Link href={`/deal/${e.orderId}`}>deal #{e.orderId}</Link>
                        </>
                      ) : null}
                    </span>
                  </div>
                  <div className="wal-row-right">
                    <span className={`pill ${statusPill(e.status)}`}>{e.status}</span>
                    <strong className={e.amount < 0 ? "neg" : "pos"}>
                      {e.amount < 0 ? "−" : "+"}
                      {money(Math.abs(e.amount))}
                    </strong>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : null}

        <p className="dep-support">
          <Link href="/chats?start=escrow">{t("wallet.needHelp")}</Link>
        </p>
      </div>
    </div>
  );
}
