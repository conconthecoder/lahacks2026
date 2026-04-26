import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "No ElevenLabs API key" }, { status: 503 });
    }

    const formData = await req.formData();
    const name = formData.get("name") as string;
    const audioFile = formData.get("audio") as File;

    if (!audioFile) {
      return NextResponse.json({ error: "No audio file provided" }, { status: 400 });
    }

    // Create form data for ElevenLabs
    const elForm = new FormData();
    elForm.append("name", name || "cloned-voice");
    elForm.append("files", audioFile);

    const res = await fetch("https://api.elevenlabs.io/v1/voices/add", {
      method: "POST",
      headers: { "xi-api-key": apiKey },
      body: elForm,
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error("ElevenLabs clone error:", res.status, errText);
      return NextResponse.json({ error: `Clone failed: ${errText}` }, { status: 500 });
    }

    const data = await res.json();
    return NextResponse.json({ voice_id: data.voice_id });
  } catch (e: any) {
    console.error("Voice clone error:", e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
