import { NextRequest, NextResponse } from "next/server";
import { loadDB, saveDB } from "@/lib/store";
import { runStep, addChat } from "@/lib/agent";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const db = await loadDB();
  const mission = db.missions.find((m) => m.id === id);
  if (!mission) return NextResponse.json({ error: "Mission not found" }, { status: 404 });
  return NextResponse.json({
    mission,
    chat: db.chat.filter((c) => c.missionId === id || c.missionId === null),
  });
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const db = await loadDB();
  const mission = db.missions.find((m) => m.id === id);
  if (!mission) return NextResponse.json({ error: "Mission not found" }, { status: 404 });
  const body = await req.json().catch(() => ({}));

  if (body.action === "message") {
    const text = (body.text ?? "").trim();
    if (!text) return NextResponse.json({ error: "Empty message" }, { status: 400 });
    addChat(db, id, "user", text);
    if (/retry|continue|go|resume|send/i.test(text)) {
      if (mission.status === "blocked" || mission.status === "failed" || mission.status === "planning") {
        mission.status = "running";
        for (const s of mission.steps) if (s.status === "failed") s.status = "pending";
        addChat(db, id, "assistant", "Resuming the mission — picking up where I left off.");
      }
    } else {
      addChat(db, id, "assistant",
        "Noted — saved on this mission. Commands I understand here: **retry** (resume after an error or after connecting a mailbox), **status** (progress), or start a new mission with a fresh instruction.");
    }
    await saveDB(db);
    return NextResponse.json({ mission, chat: db.chat.filter((c) => c.missionId === id || c.missionId === null) });
  }

  if (body.action === "step") {
    if (mission.status === "done" || mission.status === "failed") {
      return NextResponse.json({ mission, finished: true, chat: db.chat.filter((c) => c.missionId === id || c.missionId === null) });
    }
    const finished = await runStep(db, id);
    await saveDB(db);
    return NextResponse.json({
      mission,
      finished,
      chat: db.chat.filter((c) => c.missionId === id || c.missionId === null),
    });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const db = await loadDB();
  db.missions = db.missions.filter((m) => m.id !== id);
  db.chat = db.chat.filter((c) => c.missionId !== id);
  await saveDB(db);
  return NextResponse.json({ ok: true });
}
