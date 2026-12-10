import { HomeClient } from "./HomeClient";
import { getTrustStats } from "@/lib/home-data";

/**
 * Always render fresh. Do not ISR-cache a seed/offline marketplace snapshot —
 * Featured Listings paint only after the client API returns real rows.
 */
export const dynamic = "force-dynamic";

export default async function HomePage() {
  // Trust strip can SSR; listings/sellers stay empty until client fetch so a
  // slow Neon connect never flashes createSeed / dummy cards.
  let trust = {
    completedDeals: 0,
    protectedUsdt: 0,
    feePercent: 5,
    disputeDays: 7,
    verifiedSellers: 0,
    liveListings: 0,
  };
  try {
    trust = await getTrustStats();
  } catch {
    /* BrandLoader on the client covers marketplace; trust defaults are fine. */
  }

  return (
    <HomeClient initialListings={[]} initialSellers={[]} trust={trust} />
  );
}
