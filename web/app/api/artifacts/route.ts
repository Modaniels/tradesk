import { NextResponse } from "next/server";
import fs from "fs";

const ARTIFACTS_PATH = "/tmp/tradesk_artifacts.json";

export async function GET() {
  try {
    if (!fs.existsSync(ARTIFACTS_PATH)) {
      return NextResponse.json([]);
    }
    const raw = fs.readFileSync(ARTIFACTS_PATH, "utf-8");
    const artifacts = JSON.parse(raw);
    return NextResponse.json(artifacts);
  } catch {
    return NextResponse.json([]);
  }
}
