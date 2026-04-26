import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { VoiceProfile } from "@/lib/models";
import { analyzeVoiceProfile } from "@/lib/ai";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const { user_id = "demo", utterances } = await req.json();

    const analysis = await analyzeVoiceProfile(utterances);

    const profile = await VoiceProfile.findOneAndUpdate(
      { user_id },
      {
        $set: {
          ...analysis,
          updated_at: new Date(),
        },
        $push: {
          raw_utterances: {
            $each: utterances.map((text: string) => ({
              text,
              timestamp: new Date(),
              context: "goal",
            })),
            $slice: -50,
          },
        },
      },
      { upsert: true, new: true }
    );

    return NextResponse.json({ profile });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  await connectDB();
  const userId = req.nextUrl.searchParams.get("user_id") || "demo";
  const profile = await VoiceProfile.findOne({ user_id: userId });
  return NextResponse.json({ profile });
}
