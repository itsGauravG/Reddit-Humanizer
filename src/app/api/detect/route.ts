import { NextRequest, NextResponse } from "next/server";
import { calculateLocalAIScore } from "@/lib/reddit-humanizer";
import { detectAI } from "@/lib/undetectable-api";

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json();

    if (!text || text.trim().length < 10) {
      return NextResponse.json({ error: "Text must be at least 10 characters" }, { status: 400 });
    }

    const localScore = calculateLocalAIScore(text);

    let apiResult = null;
    if (text.trim().length >= 200) {
      try {
        apiResult = await detectAI(text);
      } catch (err) {
        // API detection failed, use local only
      }
    }

    return NextResponse.json({
      localScore,
      apiScore: apiResult?.result || null,
      apiDetails: apiResult?.resultDetails || null,
      overallScore: apiResult?.result ?? localScore,
      isAI: (apiResult?.result ?? localScore) > 10,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Detection failed" },
      { status: 500 }
    );
  }
}
