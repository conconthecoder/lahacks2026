import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Agent, Session } from "@/lib/models";
import { reflectOnSession } from "@/lib/ai";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const { agent_id, session_id } = await req.json();

    const [agent, session] = await Promise.all([
      Agent.findById(agent_id),
      Session.findById(session_id),
    ]);

    if (!agent || !session) {
      return NextResponse.json({ error: "Agent or session not found" }, { status: 404 });
    }

    const reflection = await reflectOnSession(agent, session);

    // Update agent memory
    agent.memory.user_patterns = [
      ...agent.memory.user_patterns.slice(-9),
      ...reflection.user_patterns,
    ];
    agent.memory.relationship_notes = [
      ...agent.memory.relationship_notes.slice(-9),
      ...reflection.relationship_notes,
    ];
    agent.memory.session_history.push({
      session_id: session._id.toString(),
      summary: reflection.session_summary,
      date: new Date(),
    });
    // Keep last 20 session summaries
    if (agent.memory.session_history.length > 20) {
      agent.memory.session_history = agent.memory.session_history.slice(-20);
    }
    agent.updated_at = new Date();
    await agent.save();

    return NextResponse.json({ agent, reflection });
  } catch (error: any) {
    console.error("POST /api/agents/reflect error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
