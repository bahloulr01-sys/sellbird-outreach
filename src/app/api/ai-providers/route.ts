import { NextRequest, NextResponse } from "next/server";
import { readDB, writeDB } from "@/lib/store";

export async function GET() {
  const db = readDB();
  return NextResponse.json({ providers: db.aiProviders, style: db.style });
}

export async function POST(req: NextRequest) {
  const db = readDB();
  const body = await req.json();

  if (body.style) {
    db.style = { ...db.style, ...body.style };
    writeDB(db);
    return NextResponse.json({ style: db.style });
  }

  if (body.provider) {
    const { key, apiKey, model, name } = body.provider;
    const idx = db.aiProviders.findIndex((a) => a.key === key);
    if (idx !== -1) {
      db.aiProviders[idx] = {
        ...db.aiProviders[idx],
        apiKey: apiKey ?? db.aiProviders[idx].apiKey,
        model: model ?? db.aiProviders[idx].model,
        status: apiKey ? "connected" : "not_configured",
      };
    } else {
      db.aiProviders.push({
        id: `ai-${Date.now()}`,
        key,
        name: name || key,
        apiKey: apiKey || "",
        model: model || "",
        status: apiKey ? "connected" : "not_configured",
      });
    }
    writeDB(db);
    return NextResponse.json({ provider: db.aiProviders[idx >= 0 ? idx : db.aiProviders.length - 1] });
  }

  return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
}
