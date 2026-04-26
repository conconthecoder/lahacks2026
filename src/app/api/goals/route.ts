import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Session } from "@/lib/models";
import { splitGoalIntoTasks } from "@/lib/ai";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const { goal_text, total_minutes = 90, user_id = "demo", agent_id } = await req.json();

    const goals = await splitGoalIntoTasks(goal_text, total_minutes);

    // Flatten goals into sub_tasks for DB storage
    const totalNonBreak = goals.filter((g) => !g.tasks.every((t) => t.is_break)).reduce((s, g) => s + g.tasks.reduce((ss, t) => ss + t.est_min, 0), 0);
    const sub_tasks = goals.flatMap((g) => {
      const gMin = g.tasks.reduce((s, t) => s + t.est_min, 0);
      const pct = totalNonBreak > 0 ? Math.round((gMin / totalNonBreak) * 100) : 0;
      return g.tasks.map((t) => ({
        text: t.text,
        est_min: t.est_min,
        weight_pct: pct,
        is_break: t.is_break || false,
        status: "pending" as const,
      }));
    });

    const session = await Session.create({
      user_id,
      agent_id,
      goal_text,
      goal_category: "general",
      sub_tasks,
      started_at: new Date(),
    });

    // Return both the goal plan and the session
    return NextResponse.json({ session, goals });
  } catch (error: any) {
    console.error("POST /api/goals error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
