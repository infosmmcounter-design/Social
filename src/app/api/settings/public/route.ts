import { NextResponse } from "next/server";
import { readStore } from "@/lib/db";

/** Public marketplace settings used by cards/checkout (no auth). */
export async function GET() {
  const store = await readStore();
  const fee = Number(store.settings?.fee ?? store.fee ?? 5);
  return NextResponse.json(
    {
      fee: Number.isFinite(fee) ? fee : 5,
      escrowHoldDays: Number(store.settings?.escrowHoldDays || 7),
      paymentWindowMins: Number(store.settings?.paymentWindowMins || 60),
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=15, stale-while-revalidate=60",
      },
    }
  );
}
