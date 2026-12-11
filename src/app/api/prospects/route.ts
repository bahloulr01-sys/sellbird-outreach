import { NextRequest, NextResponse } from "next/server";
import { readDB, writeDB } from "@/lib/store";
import { advanceProspect, generateProspects } from "@/lib/generator";

export async function GET() {
  const db = readDB();
  return NextResponse.json({ prospects: db.prospects });
}

export async function POST(req: NextRequest) {
  const db = readDB();
  const body = await req.json().catch(() => ({}));
  const count = body?.count;
  const fresh = generateProspects(count);

  // Simulate pipeline progress: ~half of new prospects advance a stage or two.
  const progressed = fresh.map((p) =>
    Math.random() > 0.5 ? advanceProspect(advanceProspect(p)) : advanceProspect(p)
  );
  db.prospects = [...progressed, ...db.prospects];
  db.activity.unshift({
    id: `a-${Date.now()}`,
    text: `${progressed.length} new prospects discovered (${progressed.map((p) => p.company).slice(0, 2).join(", ")}${progressed.length > 2 ? "…" : ""})`,
    at: new Date().toISOString(),
    kind: "found",
  });
  writeDB(db);
  return NextResponse.json({ prospects: progressed, all: db.prospects });
}
