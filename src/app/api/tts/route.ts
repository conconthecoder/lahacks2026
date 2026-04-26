import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { text, voice_id } = await req.json();
    const apiKey = process.env.ELEVENLABS_API_KEY;
    const voiceId = voice_id || process.env.ELEVENLABS_VOICE_ID || "21m00Tcm4TlvDq8ikWAM";

    console.log("TTS request:", { text: text?.slice(0, 50), voice_id: voiceId, hasKey: !!apiKey });

    if (!apiKey) {
      return NextResponse.json({ error: "No ElevenLabs API key" }, { status: 503 });
    }

    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_turbo_v2_5",
        voice_settings: {
          stability: 0.7,
          similarity_boost: 0.85,
          style: 0.3,
          use_speaker_boost: true,
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("ElevenLabs TTS error:", response.status, errText);
      return NextResponse.json({ error: `TTS failed: ${errText}` }, { status: 500 });
    }

    const audioBuffer = await response.arrayBuffer();
    return new NextResponse(audioBuffer, {
      headers: { "Content-Type": "audio/mpeg" },
    });
  } catch (e: any) {
    console.error("TTS route crash:", e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
