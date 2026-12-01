"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { CryptoAsset, CryptoPayStatus } from "@/lib/types";
import { useLang } from "@/components/LanguageProvider";
import type { MsgKey } from "@/lib/i18n/messages";

type Pay = {
  orderId: number;
  orderStatus: string;
  status: CryptoPayStatus;
  network: CryptoAsset;
  networkLabel: string;
  address: string;
  expected: string;
  received: string | null;
  txHash: string | null;
  confirmations: number;
  requiredConfirmations: number;
  expiresAt: string | null;
  serverNow: string;
  explorer: string | null;
  qrSvg: string;
  reason: string | null;
  lateNote: string;
};

const STATUS_KEY: Record<CryptoPayStatus, MsgKey> = {
  waiting: "crypto.waiting",
  detected: "crypto.detected",
  confirming: "crypto.confirming",
  paid: "crypto.paid",
  expired: "crypto.expired",
  underpaid: "crypto.underpaid",
  overpaid: "crypto.overpaid",
  late: "crypto.late",
  needs_review: "crypto.needsReview",
  cancelled: "crypto.cancelled",
};

function fill(template: string, vars: Record<string, string | number>) {
  return Object.entries(vars).reduce(
    (s, [k, v]) => s.replaceAll(`{${k}}`, String(v)),
    template
  );
}

export function CryptoCheckout({
  orderId,
  email,
  isBuyer,
  total,
}: {
  orderId: number;
  email: string;
  isBuyer: boolean;
  total?: number;
}) {
  const { t } = useLang();
  const [pay, setPay] = useState<Pay | null>(null);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState("");

  const load = useCallback(async () => {
    const q = email ? `?email=${encodeURIComponent(email)}` : "";
    const d = await api<Pay>(`/api/orders/${orderId}/payment${q}`);
    setPay(d);
  }, [orderId, email, total]);

  useEffect(() => {
    load().catch((e) => setErr(e instanceof Error ? e.message : t("crypto.failed")));
  }, [load, t]);

  useEffect(() => {
    const timer = setInterval(() => {
      load().catch(() => undefined);
    }, 8000);
    return () => clearInterval(timer);
  }, [load]);

  async function copy(value: string, which: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(which);
    } catch {
      setCopied("");
    }
  }

  async function switchNet(network: CryptoAsset) {
    setErr("");
    try {
      await api(`/api/orders/${orderId}/payment`, {
        method: "POST",
        json: { network, email },
      });
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : t("crypto.failed"));
    }
  }

  if (!pay) return <p className="sm mut">{err || t("crypto.loading")}</p>;

  const open = pay.status === "waiting" || pay.status === "detected" || pay.status === "confirming";
  const done = pay.status === "paid" || pay.orderStatus === "funds_held";

  return (
    <div className="crypto-pay">
      <div className="crypto-pay-head">
        <div>
          <p className="crypto-kicker">
            {fill(t("crypto.order"), { id: pay.orderId })}
          </p>
          <h3>{t("crypto.payWith")}</h3>
        </div>
        <span className={`pay-pill ${pay.status}`}>{t(STATUS_KEY[pay.status])}</span>
      </div>

      <p className="crypto-amount">
        {pay.expected} <small>USDT</small>
      </p>
      <p className="sm">{t("crypto.exactHint")}</p>

      {isBuyer && open && !pay.txHash ? (
        <div className="crypto-nets">
          <button
            type="button"
            className={pay.network === "USDT_TRC20" ? "on" : ""}
            onClick={() => switchNet("USDT_TRC20")}
          >
            USDT TRC20
            <small>TRON</small>
          </button>
          <button
            type="button"
            className={pay.network === "USDT_BEP20" ? "on" : ""}
            onClick={() => switchNet("USDT_BEP20")}
          >
            USDT BEP20
            <small>BNB Smart Chain</small>
          </button>
        </div>
      ) : null}

      <div
        className={`crypto-net crypto-net-warn ${pay.network === "USDT_BEP20" ? "bep" : "trc"}`}
        role="alert"
      >
        <strong>{fill(t("crypto.networkCheck"), { net: pay.networkLabel })}</strong>
        <span>
          {pay.network === "USDT_BEP20" ? t("crypto.warnBep") : t("crypto.warnTrc")}
        </span>
      </div>

      {pay.address ? (
        <div className="crypto-grid">
          <div className="crypto-qr" dangerouslySetInnerHTML={{ __html: pay.qrSvg }} />
          <div>
            <label>{t("crypto.receivingAddress")}</label>
            <code>{pay.address}</code>
            <div className="row" style={{ marginTop: 8 }}>
              <button className="btn s" type="button" onClick={() => copy(pay.address, "address")}>
                {copied === "address" ? t("crypto.copied") : t("crypto.copyAddress")}
              </button>
              <button className="btn s o" type="button" onClick={() => copy(pay.expected, "amount")}>
                {copied === "amount" ? t("crypto.copied") : t("crypto.copyAmount")}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <p className="err">{t("crypto.notConfigured")}</p>
      )}

      {pay.txHash ? (
        <p className="sm">
          {t("crypto.transaction")}{" "}
          {pay.explorer ? (
            <a href={pay.explorer} target="_blank" rel="noreferrer">
              {pay.txHash.slice(0, 10)}…{pay.txHash.slice(-8)}
            </a>
          ) : (
            pay.txHash
          )}
          <br />
          {fill(t("crypto.confirmationsOf"), {
            n: pay.confirmations,
            req: pay.requiredConfirmations,
          })}
          {pay.received
            ? ` · ${fill(t("crypto.receivedAmt"), { amt: pay.received })}`
            : ""}
        </p>
      ) : (
        <p className="sm mut">
          {t("crypto.statusAuto")}
          {pay.network === "USDT_TRC20" ? ` ${t("crypto.tronFast")}` : ` ${t("crypto.bnbFast")}`}
        </p>
      )}

      {done ? <p className="okmsg">{t("crypto.confirmedHeld")}</p> : null}
      {pay.reason ? <p className="sm">{pay.reason}</p> : null}
      <p className="sm mut">{pay.lateNote}</p>
      {err ? <p className="err">{err}</p> : null}
    </div>
  );
}
