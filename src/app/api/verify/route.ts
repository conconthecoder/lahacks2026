import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Agent } from "@/lib/models";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { proof, agent_id } = body;
    console.log("Verify request:", JSON.stringify({ agent_id, proof_keys: Object.keys(proof || {}) }));
    const rpId = process.env.NEXT_PUBLIC_WLD_RP_ID;

    if (!rpId) {
      return NextResponse.json({ error: "RP ID not configured" }, { status: 500 });
    }

    // Verify proof with World's API
    const verifyRes = await fetch(
      `https://developer.world.org/api/v4/verify/${rpId}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(proof),
      }
    );

    const responseText = await verifyRes.text();
    console.log("World verify response:", verifyRes.status, responseText);

    if (!verifyRes.ok) {
      return NextResponse.json(
        { verified: false, error: `World API: ${responseText}` },
        { status: 400 }
      );
    }

    const result = JSON.parse(responseText);
    const nullifierHash = result.nullifier_hash || proof.nullifier_hash;

    await connectDB();

    // Mark agent as verified
    await Agent.findByIdAndUpdate(agent_id, {
      nullifier_hash: nullifierHash,
      verified: true,
    });

    return NextResponse.json({ verified: true });
  } catch (e: any) {
    console.error("Verify error:", e);
    return NextResponse.json({ error: e.message || "Verification error" }, { status: 500 });
  }
}

// Check verification status for an agent
export async function GET(req: NextRequest) {
  const agentId = req.nextUrl.searchParams.get("agent_id");
  if (!agentId) {
    return NextResponse.json({ verified: false });
  }

  await connectDB();
  const agent = await Agent.findById(agentId);
  return NextResponse.json({ verified: !!agent?.verified });
}
