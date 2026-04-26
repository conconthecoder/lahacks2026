import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Agent } from "@/lib/models";

export async function GET(req: NextRequest) {
  await connectDB();
  const userId = req.nextUrl.searchParams.get("user_id") || "demo";
  const agents = await Agent.find({ user_id: userId }).sort({ is_default: -1, created_at: -1 });
  return NextResponse.json({ agents });
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const { user_id = "demo", name, image, personality, lingo, work_style, is_default } = body;

    // If this is marked as default, unset other defaults
    if (is_default) {
      await Agent.updateMany({ user_id }, { $set: { is_default: false } });
    }

    const agent = await Agent.create({
      user_id,
      name,
      image: image || undefined,
      personality: personality || {},
      lingo: lingo || {},
      work_style: work_style || {},
      memory: { user_patterns: [], session_history: [], relationship_notes: [] },
      is_default: is_default ?? true,
    });

    return NextResponse.json({ agent });
  } catch (error: any) {
    console.error("POST /api/agents error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await connectDB();
    const { agent_id, name, image, voice_id, is_default, user_id } = await req.json();
    if (!agent_id) return NextResponse.json({ error: "agent_id required" }, { status: 400 });

    const update: Record<string, any> = { updated_at: new Date() };
    if (name !== undefined) update.name = name;
    if (image !== undefined) update.image = image;
    if (voice_id !== undefined) update.voice_id = voice_id;

    if (is_default && user_id) {
      await Agent.updateMany({ user_id }, { $set: { is_default: false } });
      update.is_default = true;
    }

    const agent = await Agent.findByIdAndUpdate(agent_id, { $set: update }, { new: true });
    return NextResponse.json({ agent });
  } catch (error: any) {
    console.error("PATCH /api/agents error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await connectDB();
    const agentId = req.nextUrl.searchParams.get("agent_id");
    if (!agentId) return NextResponse.json({ error: "agent_id required" }, { status: 400 });
    await Agent.findByIdAndDelete(agentId);
    return NextResponse.json({ deleted: true });
  } catch (error: any) {
    console.error("DELETE /api/agents error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
