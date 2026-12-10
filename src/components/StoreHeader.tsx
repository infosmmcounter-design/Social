"use client";

import { useAuth } from "./AuthProvider";
import { BrandLogo } from "./BrandLogo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { NotificationBell } from "./NotificationBell";
import { ThemeToggle } from "./ThemeToggle";
import { useLang } from "./LanguageProvider";
import { LocaleLink as Link } from "./LocaleLink";

export function StoreHeader() {
  const { user } = useAuth();
  const { t } = useLang();
  const dash = user?.role === "admin" ? "/admin" : "/account";
  const isAdmin = user?.role === "admin";

  return (
    <header className="sf-header">
      <div className="w">
        <nav className="sf-nav">
          <BrandLogo size={38} />
          <div className="nav-box nav-box-lux" aria-label="Primary">
            <Link href="/listings">{t("nav.listings")}</Link>
            <Link href="/?view=sellers">{t("nav.sellers")}</Link>
            <Link href="/blog">{t("nav.blog")}</Link>
            <Link href="/help">{t("nav.help")}</Link>
          </div>
          <span className="sp" />
          <div className="nav-utils" aria-label={t("nav.siteControls")}>
            <NotificationBell />
            <ThemeToggle />
          </div>
          <div className="nav-actions">
            <Link className="nav-chip nav-chip-deal" href="/create-deal">
              {t("nav.createDeal")}
            </Link>
            {isAdmin ? (
              <Link className="btn s" href="/admin">
                {t("nav.admin")}
              </Link>
            ) : null}
            {user ? (
              <Link
                className="btn s o nav-account"
                href={dash === "/admin" ? "/account" : dash}
              >
                {t("nav.account")}
              </Link>
            ) : (
              <>
                <Link className="btn s o nav-signup" href="/auth/signup">
                  {t("nav.signup")}
                </Link>
                <Link className="btn s nav-login" href="/auth/login">
                  {t("nav.login")}
                </Link>
              </>
            )}
            <LanguageSwitcher compact />
          </div>
        </nav>
      </div>
    </header>
  );
}
