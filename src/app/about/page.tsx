"use client";

import { LegalDoc } from "@/components/LegalDoc";
import { LocaleLink as Link } from "@/components/LocaleLink";
import { useLang } from "@/components/LanguageProvider";

export default function AboutPage() {
  const { t } = useLang();
  return (
    <LegalDoc title={t("about.title")}>
      <p>{t("about.intro")}</p>
      <h2>{t("about.whyTitle")}</h2>
      <p>{t("about.whyBody")}</p>
      <h2>{t("about.whatTitle")}</h2>
      <p>
        {t("about.whatBody")}{" "}
        <Link href="/terms">{t("nav.terms")}</Link> ·{" "}
        <Link href="/scam-alerts">{t("nav.scamAlerts")}</Link>.
      </p>
      <h2>{t("about.contact")}</h2>
      <p>
        <Link href="/contact">{t("nav.contact")}</Link> ·{" "}
        <a href="mailto:hello@socialsflip.com">hello@socialsflip.com</a>
      </p>
    </LegalDoc>
  );
}
