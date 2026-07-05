import { NextResponse } from "next/server";
import { checkCredits } from "@/lib/undetectable-api";

export async function GET() {
  try {
    const credits = await checkCredits();
    return NextResponse.json(credits);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to check credits" },
      { status: 500 }
    );
  }
}
