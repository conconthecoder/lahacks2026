import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/lib/models";
import { analyzeVoiceProfile } from "@/lib/ai";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const { user_id = "demo", display_name, personality, lingo_texts, work_style } = body;

    // Analyze lingo from sample texts
    let lingoAnalysis = {};
    if (lingo_texts?.length) {
      lingoAnalysis = await analyzeVoiceProfile(lingo_texts);
    }

    const user = await User.findOneAndUpdate(
      { display_name: display_name || user_id },
      {
        $set: {
          display_name: display_name || user_id,
          personality: personality || {},
          lingo: {
            sample_texts: lingo_texts || [],
            ...lingoAnalysis,
          },
          work_style: work_style || {},
          onboarded: true,
        },
      },
      { upsert: true, new: true, returnDocument: "after" }
    );

    return NextResponse.json({ user });
  } catch (error: any) {
    console.error("POST /api/profile error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  await connectDB();
  const userId = req.nextUrl.searchParams.get("user_id") || "demo";
  const user = await User.findOne({ display_name: userId });
  return NextResponse.json({ user });
}
