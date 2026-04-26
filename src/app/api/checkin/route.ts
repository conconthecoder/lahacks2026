import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Agent, VoiceProfile } from "@/lib/models";
import { generateCheckin } from "@/lib/ai";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const { current_task, time_left, agent_id, user_id = "demo", room_members } = await req.json();

    let personality = undefined;
    let voiceProfile = null;
    let agentMemory = undefined;

    // Load agent if provided
    if (agent_id) {
      const agent = await Agent.findById(agent_id);
      if (agent) {
        personality = agent.personality;
        const hasLingo = agent.lingo?.tone_summary || agent.lingo?.positive_phrases?.length || agent.lingo?.sample_texts?.length;
        if (hasLingo) {
          voiceProfile = {
            tone_summary: agent.lingo.tone_summary || "",
            slang_dictionary: Object.fromEntries(agent.lingo.slang_dictionary || new Map()),
            sentence_starters: agent.lingo.sentence_starters || [],
            emoji_set: agent.lingo.emoji_set || [],
            positive_phrases: agent.lingo.positive_phrases || [],
            negative_phrases: agent.lingo.negative_phrases || [],
          };
        }
        if (agent.memory?.user_patterns?.length || agent.memory?.relationship_notes?.length) {
          agentMemory = {
            user_patterns: agent.memory.user_patterns,
            relationship_notes: agent.memory.relationship_notes,
          };
        }
      }
    }

    // Fallback to voice profile if no agent lingo
    if (!voiceProfile) {
      const vp = await VoiceProfile.findOne({ user_id });
      if (vp) {
        voiceProfile = {
          tone_summary: vp.tone_summary,
          slang_dictionary: Object.fromEntries(vp.slang_dictionary || new Map()),
          sentence_starters: vp.sentence_starters,
          emoji_set: vp.emoji_set,
        };
      }
    }

    const message = await generateCheckin(current_task, time_left, voiceProfile, room_members, personality, agentMemory);
    return NextResponse.json({ message });
  } catch (error: any) {
    console.error("POST /api/checkin error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
