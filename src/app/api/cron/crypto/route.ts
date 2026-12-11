import { NextResponse } from "next/server";
import { scanCryptoPayments } from "@/lib/crypto/monitor";
import { estimateStoreBytes, updateStore } from "@/lib/db";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization") || "";
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await scanCryptoPayments({ force: true, lookbackMs: 72 * 60 * 60 * 1000 });

  let storeBytes = -1;
  let heavyInlineCovers = -1;
  try {
    const store = await updateStore(() => undefined, { slimBudget: 8 });
    storeBytes = estimateStoreBytes(store);
    heavyInlineCovers = store.listings.filter(
      (l) =>
        /^data:image\/(?!svg)/i.test((l.img || "").trim()) &&
        (l.img || "").length >= 4000
    ).length;
  } catch {
    /* crypto scan already succeeded; slim is best-effort */
  }

  return NextResponse.json({
    ok: true,
    scannedAt: new Date().toISOString(),
    storeBytes,
    heavyInlineCovers,
  });
}
