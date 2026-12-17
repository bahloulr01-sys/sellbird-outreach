import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, createToken } from "@/lib/auth";
import { createAccount, needsSetup, envCredentials } from "@/lib/account";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const { email, password } = await req.json().catch(() => ({}) as never);
  if (typeof email !== "string" || typeof email.includes !== "function" || !email.includes("@") || password?.length < 8) {
    return NextResponse.json(
      { error: "Enter a valid email and a password of at least 8 characters" },
      { status: 400 }
    );
  }
  if (!(await needsSetup())) {
    return NextResponse.json({ error: "An account already exists — log in instead" }, { status: 409 });
  }
  await createAccount(email, password);
  const res = NextResponse.json({ ok: true, email: email.trim().toLowerCase() });
  res.cookies.set({ ...SESSION_COOKIE, value: await createToken() });
  return res;
}

// Informational: env credentials override registration
export async function GET() {
  return NextResponse.json({ setupMode: await needsSetup(), envMode: envCredentials() !== null });
}
