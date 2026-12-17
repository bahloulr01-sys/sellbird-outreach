import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, verifyToken } from "@/lib/auth";
import { accountEmail, needsSetup } from "@/lib/account";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const authed = await verifyToken(req.cookies.get(COOKIE_NAME)?.value);
  return NextResponse.json({
    authed,
    email: authed ? await accountEmail() : null,
    setupMode: await needsSetup(),
  });
}
