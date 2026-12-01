"use client";

import { useLang } from "@/components/LanguageProvider";
import { LocaleLink as Link } from "@/components/LocaleLink";
import { StartEscrowChat } from "@/components/StartEscrowChat";

const FAQ_KEYS = [
  ["help.faq1q", "help.faq1a"],
  ["help.faq2q", "help.faq2a"],
  ["help.faq3q", "help.faq3a"],
  ["help.faq4q", "help.faq4a"],
  ["help.faq5q", "help.faq5a"],
  ["help.faq6q", "help.faq6a"],
] as const;

export default function HelpPage() {
  const { t } = useLang();

  return (
    <section className="sec" style={{ maxWidth: 720 }}>
      <h1 style={{ fontSize: "2rem" }}>{t("help.title")}</h1>
      <p className="mut">{t("help.sub")}</p>
      <p className="sm" style={{ marginTop: 8 }}>
        {t("footer.supportPromise")}
      </p>

      <div className="card f escrow-support-hero" style={{ marginTop: 16 }}>
        <p className="pill g" style={{ marginBottom: 10 }}>
          {t("help.escrowBadge")}
        </p>
        <h2 style={{ marginTop: 0 }}>{t("help.chatEscrow")}</h2>
        <p className="sm" style={{ marginBottom: 12 }}>
          {t("help.chatEscrowSub")}
        </p>
        <StartEscrowChat />
        <p className="sm mut" style={{ marginTop: 14 }}>
          {t("help.orEmail")}:{" "}
          <a href="mailto:support@socialsflip.com">support@socialsflip.com</a>
        </p>
      </div>

      <div className="card hl-card" style={{ marginTop: 16 }}>
        <h2 style={{ marginTop: 0 }}>{t("help.quickLinks")}</h2>
        <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
          <Link className="btn s o" href="/orders">
            {t("orders.track")}
          </Link>
          <Link className="btn s o" href="/chats">
            {t("nav.chats")}
          </Link>
          <Link className="btn s o" href="/create-deal">
            {t("nav.createDeal")}
          </Link>
          <Link className="btn s o" href="/listings?cat=freelance">
            {t("nav.services")}
          </Link>
        </div>
      </div>

      <h2 style={{ marginTop: 28 }}>{t("help.faq")}</h2>
      {FAQ_KEYS.map(([q, a]) => (
        <div className="card hl-card" key={q} style={{ marginBottom: 10 }}>
          <strong>{t(q)}</strong>
          <p className="sm" style={{ margin: "8px 0 0" }}>
            {t(a)}
          </p>
        </div>
      ))}

      <p className="sm mut" style={{ marginTop: 20 }}>
        <Link href="/privacy">{t("nav.privacy")}</Link>
      </p>
    </section>
  );
}
