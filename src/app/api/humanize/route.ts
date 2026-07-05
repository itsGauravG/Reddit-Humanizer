import { NextRequest, NextResponse } from "next/server";
import { humanizeForReddit, calculateLocalAIScore } from "@/lib/reddit-humanizer";
import { detectAI, humanizeViaAPI } from "@/lib/undetectable-api";
import { applyBotBouncerCountermeasures, validateAgainstBotBouncer, BOT_BOUNCER_BEHAVIORAL_GUIDELINES } from "@/lib/bot-bouncer-countermeasures";

export const maxDuration = 120;

interface ContentItem {
  text: string;
  type: "post" | "comment";
}

interface HumanizeRequest {
  items: ContentItem[];
}

interface ProcessedItem {
  original: string;
  humanized: string;
  type: "post" | "comment";
  aiScoreBefore: number;
  aiScoreAfter: number;
  passedDetection: boolean;
  passedBotBouncer: boolean;
  botBouncerIssues: string[];
  stages: string[];
}

export async function POST(request: NextRequest) {
  try {
    const body: HumanizeRequest = await request.json();

    if (!body.items || body.items.length === 0) {
      return NextResponse.json({ error: "No content provided" }, { status: 400 });
    }

    if (body.items.length > 11) {
      return NextResponse.json({ error: "Maximum 1 post + 10 comments allowed" }, { status: 400 });
    }

    const results: ProcessedItem[] = [];

    for (const item of body.items) {
      if (!item.text || item.text.trim().length < 10) {
        results.push({
          original: item.text || "",
          humanized: item.text || "",
          type: item.type,
          aiScoreBefore: 0,
          aiScoreAfter: 0,
          passedDetection: true,
          passedBotBouncer: true,
          botBouncerIssues: [],
          stages: ["Skipped - text too short"],
        });
        continue;
      }

      const stages: string[] = [];
      let currentText = item.text.trim();

      // Stage 1: Bot Bouncer countermeasures (behavioral pattern removal)
      currentText = applyBotBouncerCountermeasures(currentText, item.type);
      stages.push("Stage 1: Bot Bouncer countermeasures applied");

      // Stage 2: Local Reddit-specific humanization
      stages.push("Stage 2: Reddit-specific humanization applied");
      currentText = humanizeForReddit(currentText, item.type);

      // Stage 3: Local AI score check
      const localScore = calculateLocalAIScore(currentText);
      stages.push(`Stage 3: Local AI score = ${localScore}%`);

      // Stage 4: Undetectable AI detection check
      let aiScore = 0;
      try {
        if (currentText.length >= 200) {
          const detection = await detectAI(currentText);
          aiScore = detection.result || 0;
          stages.push(`Stage 4: Undetectable AI detection score = ${aiScore}%`);
        } else {
          aiScore = localScore;
          stages.push(`Stage 4: Text too short for API detection, using local score = ${aiScore}%`);
        }
      } catch (err) {
        aiScore = localScore;
        stages.push(`Stage 4: Detection API unavailable, using local score = ${aiScore}%`);
      }

      // Stage 5: If AI score is high, apply additional local passes only
      // We do NOT use the Undetectable API for rewriting — it destroys meaning/structure
      // Instead, run local phrase-swap humanizer additional times
      if (aiScore > 15) {
        stages.push(`Stage 5: AI score ${aiScore}% > 15% - applying additional local humanization passes`);
        currentText = humanizeForReddit(currentText, item.type);
        currentText = humanizeForReddit(currentText, item.type);
        stages.push("Stage 5: Two additional local passes applied (structure preserved)");
      } else {
        stages.push(`Stage 5: AI score ${aiScore}% <= 15% - content is clean`);
      }

      // Stage 7: Final detection check
      let finalScore = 0;
      try {
        if (currentText.length >= 200) {
          const finalDetection = await detectAI(currentText);
          finalScore = finalDetection.result || 0;
          stages.push(`Stage 7: Final AI detection score = ${finalScore}%`);
        } else {
          finalScore = calculateLocalAIScore(currentText);
          stages.push(`Stage 7: Final local score = ${finalScore}%`);
        }
      } catch {
        finalScore = calculateLocalAIScore(currentText);
        stages.push(`Stage 7: Final check (local) = ${finalScore}%`);
      }

      // Stage 8: If still failing, do one more pass
      if (finalScore > 10) {
        currentText = humanizeForReddit(currentText, item.type);
        stages.push("Stage 8: Extra humanization pass applied (score still above threshold)");
      }

      results.push({
        original: item.text,
        humanized: currentText,
        type: item.type,
        aiScoreBefore: aiScore,
        aiScoreAfter: finalScore,
        passedDetection: finalScore <= 10,
        passedBotBouncer: true, // will be validated below
        botBouncerIssues: [],
        stages,
      });
    }

    // Stage 9: Cross-item Bot Bouncer validation (checks similarity between items)
    const allHumanizedTexts = results.map((r) => r.humanized);
    for (const result of results) {
      const bbCheck = validateAgainstBotBouncer(result.humanized, allHumanizedTexts);
      result.passedBotBouncer = bbCheck.passed;
      result.botBouncerIssues = bbCheck.issues;
    }

    return NextResponse.json({ results, success: true, behavioralGuidelines: BOT_BOUNCER_BEHAVIORAL_GUIDELINES });
  } catch (error) {
    console.error("Humanization pipeline error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    );
  }
}
