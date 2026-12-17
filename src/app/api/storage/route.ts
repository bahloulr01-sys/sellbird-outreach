import { NextResponse } from "next/server";
import { storageInfo } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(storageInfo());
}
