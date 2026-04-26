import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Agent } from "@/lib/models";
import { generateStim } from "@/lib/ai";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const { agent_id } = await req.json();

    let personality = undefined;
    let voiceProfile = null;

    if (agent_id) {
      const agent = await Agent.findById(agent_id);
      if (agent) {
        personality = agent.personality;
        if (agent.lingo?.positive_phrases?.length || agent.lingo?.negative_phrases?.length) {
          voiceProfile = {
            tone_summary: agent.lingo.tone_summary || "",
            positive_phrases: agent.lingo.positive_phrases || [],
            negative_phrases: agent.lingo.negative_phrases || [],
          };
        }
      }
    }

    const message = await generateStim(personality, voiceProfile);
    return NextResponse.json({ message });
  } catch (error: any) {
    console.error("POST /api/stim error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
