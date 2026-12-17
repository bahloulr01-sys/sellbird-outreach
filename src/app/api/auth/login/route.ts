import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, createToken } from "@/lib/auth";
import { verifyCredentials, needsSetup } from "@/lib/account";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const { email, password } = await req.json().catch(() => ({}) as never);
  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
  }
  if (await needsSetup()) {
    return NextResponse.json({ error: "No account exists yet — create one first" }, { status: 409 });
  }
  const account = await verifyCredentials(email, password);
  if (!account) {
    return NextResponse.json({ error: "Wrong email or password" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true, email: account });
  res.cookies.set({ ...SESSION_COOKIE, value: await createToken() });
  return res;
}
