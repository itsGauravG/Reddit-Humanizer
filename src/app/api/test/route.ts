import { NextResponse } from "next/server";
import { humanizeForReddit, calculateLocalAIScore } from "@/lib/reddit-humanizer";
import { TEST_CASES, validateTestCase } from "@/lib/test-cases";

export async function GET() {
  const results = TEST_CASES.map((testCase) => {
    const humanized = humanizeForReddit(testCase.input, testCase.type);
    const aiScore = calculateLocalAIScore(humanized);
    const validation = validateTestCase(testCase, humanized);

    return {
      id: testCase.id,
      name: testCase.name,
      type: testCase.type,
      inputPreview: testCase.input.slice(0, 100) + "...",
      humanizedPreview: humanized.slice(0, 100) + "...",
      aiScore,
      passed: validation.passed && aiScore <= 15,
      issues: validation.issues,
      scorePassed: aiScore <= 15,
    };
  });

  const passRate = results.filter((r) => r.passed).length / results.length;

  return NextResponse.json({
    totalTests: results.length,
    passed: results.filter((r) => r.passed).length,
    failed: results.filter((r) => !r.passed).length,
    passRate: `${(passRate * 100).toFixed(1)}%`,
    results,
  });
}
