"use client";

import { LegalDoc } from "@/components/LegalDoc";
import { LocaleLink as Link } from "@/components/LocaleLink";
import { useLang } from "@/components/LanguageProvider";

export default function ContactPage() {
  const { t } = useLang();
  return (
    <LegalDoc title={t("contact.title")}>
      <p>{t("contact.intro")}</p>
      <h2>{t("contact.support")}</h2>
      <p>
        Email:{" "}
        <a href="mailto:support@socialsflip.com">support@socialsflip.com</a>
        <br />
        Abuse:{" "}
        <a href="mailto:abuse@socialsflip.com">abuse@socialsflip.com</a>
        <br />
        Privacy:{" "}
        <a href="mailto:privacy@socialsflip.com">privacy@socialsflip.com</a>
      </p>
      <h2>{t("contact.faster")}</h2>
      <p>
        <Link className="btn s" href="/help">
          {t("contact.openHelp")}
        </Link>
      </p>
    </LegalDoc>
  );
}
