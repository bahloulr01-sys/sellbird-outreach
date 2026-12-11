import { NextRequest, NextResponse } from "next/server";
import { readDB, writeDB } from "@/lib/store";
import { createMission, addChat } from "@/lib/agent";

export async function GET() {
  const db = readDB();
  return NextResponse.json({ missions: db.missions, chat: db.chat });
}

export async function POST(req: NextRequest) {
  const db = readDB();
  const body = await req.json();
  const instruction = (body.instruction ?? "").trim();
  if (!instruction) return NextResponse.json({ error: "Empty instruction" }, { status: 400 });

  addChat(db, null, "user", instruction);
  const mission = await createMission(db, instruction);
  writeDB(db);
  return NextResponse.json({ mission, chat: db.chat });
}
