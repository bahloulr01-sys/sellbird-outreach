import { NextRequest, NextResponse } from "next/server";
import { loadDB, saveDB } from "@/lib/store";
import { testProvider } from "@/lib/ai";

export async function GET() {
  const db = await loadDB();
  return NextResponse.json({ providers: db.aiProviders, style: db.style });
}

export async function POST(req: NextRequest) {
  const db = await loadDB();
  const body = await req.json();

  if (body.style) {
    db.style = { ...db.style, ...body.style };
    await saveDB(db);
    return NextResponse.json({ style: db.style });
  }

  if (body.action === "test" && body.provider) {
    const { key, apiKey, model, baseUrl } = body.provider;
    const existing = db.aiProviders.find((a) => a.key === key);
    const temp: typeof existing = {
      id: "test",
      key,
      name: key,
      apiKey: apiKey || existing?.apiKey || "",
      model: model || existing?.model || "",
      baseUrl: baseUrl || existing?.baseUrl,
      status: "connected",
    };
    const r = await testProvider(temp);
    return NextResponse.json({ ok: r.ok, reply: r.text, error: r.error ?? null });
  }

  if (body.provider) {
    const { key, apiKey, model, baseUrl } = body.provider;
    const idx = db.aiProviders.findIndex((a) => a.key === key);
    if (idx !== -1) {
      db.aiProviders[idx] = {
        ...db.aiProviders[idx],
        apiKey: apiKey ?? db.aiProviders[idx].apiKey,
        model: model ?? db.aiProviders[idx].model,
        ...(key === "custom" && baseUrl !== undefined ? { baseUrl } : {}),
        status: apiKey ? "connected" : "not_configured",
      };
    } else {
      db.aiProviders.push({
        id: `ai-${Date.now()}`,
        key,
        name: key.charAt(0).toUpperCase() + key.slice(1),
        apiKey: apiKey || "",
        model: model || "",
        ...(key === "custom" && baseUrl ? { baseUrl } : {}),
        status: apiKey ? "connected" : "not_configured",
      });
    }
    await saveDB(db);
    return NextResponse.json({ provider: db.aiProviders[idx >= 0 ? idx : db.aiProviders.length - 1] });
  }

  return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
}
