import { NextRequest, NextResponse } from "next/server";
import { clarifyGoal } from "@/lib/ai";

export async function POST(req: NextRequest) {
  try {
    const { goal_text, total_minutes = 90 } = await req.json();
    const result = await clarifyGoal(goal_text, total_minutes);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("POST /api/goals/clarify error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
