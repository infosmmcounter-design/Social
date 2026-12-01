"use client";

import { LegalDoc } from "@/components/LegalDoc";
import { LocaleLink as Link } from "@/components/LocaleLink";
import { useLang } from "@/components/LanguageProvider";
import type { MsgKey } from "@/lib/i18n/messages";

const FAQ_KEYS: [MsgKey, MsgKey][] = [
  ["faq.q1", "faq.a1"],
  ["faq.q2", "faq.a2"],
  ["faq.q3", "faq.a3"],
  ["faq.q4", "faq.a4"],
  ["faq.q5", "faq.a5"],
];

export default function FaqPage() {
  const { t } = useLang();
  return (
    <LegalDoc title={t("faq.title")}>
      {FAQ_KEYS.map(([q, a]) => (
        <div key={q} style={{ marginBottom: 16 }}>
          <h2 style={{ fontSize: "1.05rem", marginBottom: 6 }}>{t(q)}</h2>
          <p style={{ marginTop: 0 }}>{t(a)}</p>
        </div>
      ))}
      <p>
        {t("help.title")}: <Link href="/help">{t("nav.help")}</Link> ·{" "}
        <Link href="/scam-alerts">{t("nav.scamAlerts")}</Link>
      </p>
    </LegalDoc>
  );
}
