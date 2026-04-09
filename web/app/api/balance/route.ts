import { NextResponse } from "next/server";

const MODEXIA_API_KEY = process.env.MODEXIA_API_KEY ?? "";
const MODEXIA_BASE_URL = process.env.MODEXIA_BASE_URL ?? "https://sandbox.modexia.software";

export async function GET() {
  // Modexia balance
  let modexiaBalance = "0";
  try {
    const res = await fetch(`${MODEXIA_BASE_URL}/v1/balance`, {
      headers: { Authorization: `Bearer ${MODEXIA_API_KEY}` },
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      modexiaBalance = data.balance ?? data.amount ?? "0";
    }
  } catch {}

  return NextResponse.json({
    modexia: modexiaBalance,
    kraken: {}, // populated when Kraken CLI is wired up
  });
}
