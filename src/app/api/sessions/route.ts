import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Session } from "@/lib/models";

export async function GET(req: NextRequest) {
  await connectDB();
  const userId = req.nextUrl.searchParams.get("user_id") || "demo";
  const sessions = await Session.find({ user_id: userId }).sort({ started_at: -1 }).limit(10);
  return NextResponse.json({ sessions });
}

export async function PATCH(req: NextRequest) {
  await connectDB();
  const { session_id, sub_task_index, status } = await req.json();

  const session = await Session.findById(session_id);
  if (!session) return NextResponse.json({ error: "Not found" }, { status: 404 });

  session.sub_tasks[sub_task_index].status = status;
  if (status === "done") {
    session.sub_tasks[sub_task_index].completed_at = new Date();
  }
  if (status === "active") {
    session.sub_tasks[sub_task_index].started_at = new Date();
  }

  const done = session.sub_tasks.filter((t: any) => t.status === "done").length;
  session.completion_rate = done / session.sub_tasks.length;
  session.total_min = Math.round((Date.now() - session.started_at.getTime()) / 60000);

  await session.save();
  return NextResponse.json({ session });
}
