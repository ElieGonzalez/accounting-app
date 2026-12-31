import { NextResponse } from "next/server";
import { getBcvRate } from "@/lib/services/bcv";

export async function GET() {
  const data = await getBcvRate();
  return NextResponse.json(data);
}

