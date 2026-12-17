import { NextRequest, NextResponse } from "next/server";
import { loadDB, saveDB } from "@/lib/store";
import { createMission, addChat } from "@/lib/agent";

export async function GET() {
  const db = await loadDB();
  return NextResponse.json({ missions: db.missions, chat: db.chat });
}

export async function POST(req: NextRequest) {
  const db = await loadDB();
  const body = await req.json();
  const instruction = (body.instruction ?? "").trim();
  if (!instruction) return NextResponse.json({ error: "Empty instruction" }, { status: 400 });

  addChat(db, null, "user", instruction);
  const mission = await createMission(db, instruction);
  await saveDB(db);
  return NextResponse.json({ mission, chat: db.chat });
}
