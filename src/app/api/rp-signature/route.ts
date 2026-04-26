import { NextRequest, NextResponse } from "next/server";
import { signRequest } from "@worldcoin/idkit-core/signing";

export async function POST(req: NextRequest) {
  try {
    const { action } = await req.json();
    const signingKey = process.env.WLD_RP_SIGNING_KEY;

    if (!signingKey) {
      return NextResponse.json({ error: "RP signing key not configured" }, { status: 500 });
    }

    const rpSignature = signRequest({
      signingKeyHex: signingKey,
      action,
    });

    return NextResponse.json(rpSignature);
  } catch (e: any) {
    console.error("RP signature error:", e);
    return NextResponse.json({ error: e.message || "Failed to sign" }, { status: 500 });
  }
}
