/**
 * Undetectable AI API Integration
 * 
 * Two main functions:
 * 1. Detect - Check if text is AI-generated (score 1-100, >50 = AI)
 * 2. Humanize - Pass text through Undetectable's humanizer
 * 
 * API flow:
 * - Submit text → get document ID → poll for results
 */

const DETECT_BASE_URL = "https://ai-detect.undetectable.ai";
const HUMANIZE_BASE_URL = "https://humanize.undetectable.ai";

interface DetectResult {
  id: string;
  result: number | null;
  resultDetails: {
    scoreGptZero: number;
    scoreOpenAI: number;
    scoreWriter: number;
    scoreCrossPlag: number;
    scoreCopyLeaks: number;
    scoreSapling: number;
    scoreContentAtScale: number;
    scoreZeroGPT: number;
    human: number;
  } | null;
  status: "pending" | "done" | "failed";
}

interface HumanizeResult {
  id: string;
  output: string | null;
  input: string;
  status: "pending" | "done" | "failed";
  readability: string;
  purpose: string;
}

// Submit text for AI detection
export async function submitForDetection(text: string): Promise<string> {
  const apiKey = process.env.UNDETECTABLE_API_KEY;
  if (!apiKey) throw new Error("UNDETECTABLE_API_KEY not configured");

  const response = await fetch(`${DETECT_BASE_URL}/detect`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      text,
      key: apiKey,
      model: "xlm_ud_detector",
      retry_count: 0,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Detection submission failed: ${response.status} - ${error}`);
  }

  const data = await response.json();
  return data.id;
}

// Query detection result
export async function queryDetectionResult(documentId: string): Promise<DetectResult> {
  const response = await fetch(`${DETECT_BASE_URL}/query`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ id: documentId }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Detection query failed: ${response.status} - ${error}`);
  }

  const data = await response.json();
  return {
    id: data.id,
    result: data.result,
    resultDetails: data.result_details
      ? {
          scoreGptZero: data.result_details.scoreGptZero,
          scoreOpenAI: data.result_details.scoreOpenAI,
          scoreWriter: data.result_details.scoreWriter,
          scoreCrossPlag: data.result_details.scoreCrossPlag,
          scoreCopyLeaks: data.result_details.scoreCopyLeaks,
          scoreSapling: data.result_details.scoreSapling,
          scoreContentAtScale: data.result_details.scoreContentAtScale,
          scoreZeroGPT: data.result_details.scoreZeroGPT,
          human: data.result_details.human,
        }
      : null,
    status: data.status,
  };
}

// Poll detection until complete (with timeout)
export async function detectAI(text: string): Promise<DetectResult> {
  const docId = await submitForDetection(text);

  // Poll for results (max 30 seconds)
  const maxAttempts = 15;
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const result = await queryDetectionResult(docId);
    if (result.status === "done") return result;
    if (result.status === "failed") throw new Error("AI detection failed");
  }

  throw new Error("AI detection timed out");
}

// Submit text for humanization via Undetectable
export async function submitForHumanization(text: string): Promise<string> {
  const apiKey = process.env.UNDETECTABLE_API_KEY;
  if (!apiKey) throw new Error("UNDETECTABLE_API_KEY not configured");

  const response = await fetch(`${HUMANIZE_BASE_URL}/submit`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: apiKey,
    },
    body: JSON.stringify({
      content: text,
      readability: "High School",
      purpose: "General Writing",
      strength: "Balanced",
      model: "v11",
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Humanization submission failed: ${response.status} - ${error}`);
  }

  const data = await response.json();
  return data.id;
}

// Retrieve humanized document
export async function retrieveHumanizedDocument(documentId: string): Promise<HumanizeResult> {
  const apiKey = process.env.UNDETECTABLE_API_KEY;
  if (!apiKey) throw new Error("UNDETECTABLE_API_KEY not configured");

  const response = await fetch(`${HUMANIZE_BASE_URL}/document`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: apiKey,
    },
    body: JSON.stringify({ id: documentId }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Document retrieval failed: ${response.status} - ${error}`);
  }

  const data = await response.json();
  return {
    id: data.id,
    output: data.output || null,
    input: data.input,
    status: data.output ? "done" : "pending",
    readability: data.readability,
    purpose: data.purpose,
  };
}

// Full humanization flow with polling
async function humanizeSingleChunk(text: string): Promise<string> {
  const docId = await submitForHumanization(text);

  // Poll for results (max 60 seconds - humanization takes longer)
  const maxAttempts = 30;
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const result = await retrieveHumanizedDocument(docId);
    if (result.output) return result.output;
  }

  throw new Error("Humanization timed out");
}

// Check if API output preserved the original meaning (word overlap)
function checkMeaningPreserved(original: string, humanized: string): boolean {
  const origWords = new Set(original.toLowerCase().split(/\s+/).filter(w => w.length > 3));
  const humWords = new Set(humanized.toLowerCase().split(/\s+/).filter(w => w.length > 3));
  let overlap = 0;
  for (const w of origWords) {
    if (humWords.has(w)) overlap++;
  }
  // At least 40% of key words should be preserved
  const ratio = origWords.size > 0 ? overlap / origWords.size : 1;
  return ratio >= 0.4;
}

// Structure-preserving humanization: process paragraph by paragraph
// If API changes a paragraph too much, keep the original
export async function humanizeViaAPI(text: string): Promise<string> {
  const paragraphs = text.split(/\n\n/);
  const results: string[] = [];

  for (const paragraph of paragraphs) {
    const trimmed = paragraph.trim();
    // Skip very short paragraphs (they don't need humanization)
    if (trimmed.length < 50) {
      results.push(trimmed);
      continue;
    }

    try {
      const humanized = await humanizeSingleChunk(trimmed);
      // Validate: if API destroyed meaning, keep original
      if (checkMeaningPreserved(trimmed, humanized)) {
        results.push(humanized);
      } else {
        // API changed too much — keep original paragraph
        results.push(trimmed);
      }
    } catch {
      // If humanization fails for this paragraph, keep original
      results.push(trimmed);
    }
  }

  return results.join("\n\n");
}

// Check user credits
export async function checkCredits(): Promise<{ baseCredits: number; boostCredits: number; credits: number }> {
  const apiKey = process.env.UNDETECTABLE_API_KEY;
  if (!apiKey) throw new Error("UNDETECTABLE_API_KEY not configured");

  const response = await fetch(`${DETECT_BASE_URL}/check-user-credits`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: apiKey,
    },
  });

  if (!response.ok) {
    throw new Error(`Credit check failed: ${response.status}`);
  }

  return response.json();
}
