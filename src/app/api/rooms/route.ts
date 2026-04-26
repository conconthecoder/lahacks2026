import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Room } from "@/lib/models";

function generateRoomCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export async function POST(req: NextRequest) {
  await connectDB();
  const { host_id = "demo", display_name = "Host" } = await req.json();

  const room = await Room.create({
    code: generateRoomCode(),
    host_id,
    members: [{ user_id: host_id, display_name, verified: false }],
    active: true,
  });

  return NextResponse.json({ room });
}

export async function GET(req: NextRequest) {
  await connectDB();
  const code = req.nextUrl.searchParams.get("code");
  if (!code) return NextResponse.json({ error: "Code required" }, { status: 400 });

  const room = await Room.findOne({ code, active: true });
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });

  return NextResponse.json({ room });
}

export async function PATCH(req: NextRequest) {
  await connectDB();
  const { code, user_id, display_name, verified = false, action } = await req.json();

  const room = await Room.findOne({ code, active: true });
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });

  if (action === "join") {
    const alreadyIn = room.members.some((m: any) => m.user_id === user_id);
    if (!alreadyIn) {
      room.members.push({ user_id, display_name, verified });
    }
  } else if (action === "leave") {
    room.members = room.members.filter((m: any) => m.user_id !== user_id);
  } else if (action === "close") {
    room.active = false;
  }

  await room.save();
  return NextResponse.json({ room });
}
