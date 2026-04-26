import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Agent } from "@/lib/models";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const { agent_id, image } = await req.json();

    if (!agent_id || !image) {
      return NextResponse.json({ error: "agent_id and image required" }, { status: 400 });
    }

    const agent = await Agent.findByIdAndUpdate(
      agent_id,
      { $set: { image, updated_at: new Date() } },
      { new: true }
    );

    if (!agent) {
      return NextResponse.json({ error: "Agent not found" }, { status: 404 });
    }

    return NextResponse.json({ agent });
  } catch (error: any) {
    console.error("POST /api/agents/image error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
