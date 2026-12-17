import { NextRequest, NextResponse } from "next/server";
import { loadDB } from "@/lib/store";

export async function GET() {
  const db = await loadDB();
  return NextResponse.json({ prospects: db.prospects });
}

// Real-data rule: prospects are discovered by the mission agent (real AI
// research + DNS checks in Mission Chat), never generated client-side.
export async function POST(_req: NextRequest) {
  return NextResponse.json(
    {
      error:
        "Prospects are discovered by the mission agent. Open Mission Chat and give it a mission, e.g. 'find 10 restaurants in Paris that need a better website'.",
      prospects: [],
    },
    { status: 405 }
  );
}
