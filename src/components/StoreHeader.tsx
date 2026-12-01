"use client";

import { useAuth } from "./AuthProvider";
import { BrandLogo } from "./BrandLogo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeToggle } from "./ThemeToggle";
import { NotificationBell } from "./NotificationBell";
import { useLang } from "./LanguageProvider";
import { LocaleLink as Link } from "./LocaleLink";

export function StoreHeader() {
  const { user } = useAuth();
  const { t } = useLang();
  const dash = user?.role === "admin" ? "/admin" : "/account";

  return (
    <header className="sf-header">
      <div className="w">
        <nav className="sf-nav">
          <BrandLogo size={38} />
          <span className="sp" />
          <div className="nav-utils" aria-label={t("nav.siteControls")}>
            <LanguageSwitcher compact />
            <ThemeToggle />
            <NotificationBell />
          </div>
          <div className="nav-actions">
            <Link className="nav-chip nav-chip-deal" href="/create-deal">
              {t("nav.createDeal")}
            </Link>
            {user ? (
              <Link className="btn s" href={dash}>
                {user.role === "admin" ? t("nav.admin") : t("nav.account")}
              </Link>
            ) : (
              <>
                <Link className="btn s o" href="/auth/signup">
                  {t("nav.signup")}
                </Link>
                <Link className="btn s nav-login" href="/auth/login">
                  {t("nav.login")}
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
