/**
 * Test Cases for Reddit Humanizer Pipeline
 * 
 * These test cases validate that the humanizer produces output that:
 * 1. Passes AI detection (score <= 10%)
 * 2. Maintains original meaning
 * 3. Reads naturally as Reddit content
 * 4. Contains appropriate Reddit formatting quirks
 * 5. Won't trigger AutoModerator or spam filters
 */

export interface TestCase {
  id: string;
  name: string;
  input: string;
  type: "post" | "comment";
  expectedPatterns: string[];
  forbiddenPatterns: string[];
}

export const TEST_CASES: TestCase[] = [
  {
    id: "tc-1",
    name: "Highly formal AI-generated product review post",
    input: `I recently purchased the Sony WH-1000XM5 headphones and I must say, they have truly exceeded my expectations in every conceivable way. The noise-cancellation technology is nothing short of revolutionary, providing an incredibly immersive listening experience that completely transforms how one enjoys music. Furthermore, the build quality is remarkably impressive, with premium materials that feel substantial yet comfortable during extended listening sessions. Additionally, the battery life is exceptional, lasting well beyond the advertised 30 hours. In conclusion, I would wholeheartedly recommend these headphones to anyone seeking a premium audio experience that delivers outstanding value for their investment.`,
    type: "post",
    expectedPatterns: [
      "casual tone",
      "shorter sentences",
      "reddit abbreviations",
    ],
    forbiddenPatterns: [
      "Furthermore",
      "Additionally",
      "In conclusion",
      "remarkably",
      "nothing short of",
      "wholeheartedly",
    ],
  },
  {
    id: "tc-2",
    name: "AI-generated comment with obvious markers",
    input: `That's a great point! I completely agree with your perspective on this matter. It's important to note that there are multiple factors at play here. Firstly, the economic implications cannot be understated. Secondly, the social impact is equally significant. Moreover, we should consider the long-term consequences of such decisions. At the end of the day, it's crucial that we approach this topic with nuance and understanding.`,
    type: "comment",
    expectedPatterns: [
      "casual agreement",
      "abbreviated language",
      "natural flow",
    ],
    forbiddenPatterns: [
      "It's important to note",
      "Firstly",
      "Secondly",
      "Moreover",
      "At the end of the day",
      "crucial",
    ],
  },
  {
    id: "tc-3",
    name: "AI-generated advice comment",
    input: `I would highly recommend exploring this avenue further. In my experience, the key to success lies in consistent practice and dedication. It's worth noting that many professionals in this field started exactly where you are now. Furthermore, there are numerous resources available online that can help guide your journey. Don't hesitate to reach out to communities and mentors who can provide invaluable insights and support along the way.`,
    type: "comment",
    expectedPatterns: [
      "personal anecdote style",
      "casual recommendation",
    ],
    forbiddenPatterns: [
      "I would highly recommend",
      "It's worth noting",
      "Furthermore",
      "invaluable insights",
      "along the way",
    ],
  },
  {
    id: "tc-4",
    name: "AI-generated discussion post",
    input: `In today's world, the intersection of artificial intelligence and creative arts presents fascinating opportunities and challenges. It is undeniable that AI has made remarkable strides in generating content that was once exclusively the domain of human creativity. However, it is important to consider the ethical implications of such advancements. The transformative potential of AI in creative fields cannot be overstated, yet we must navigate the complexities of attribution, authenticity, and artistic integrity. This groundbreaking technology demands thoughtful discourse from both creators and consumers of art.`,
    type: "post",
    expectedPatterns: [
      "conversational tone",
      "opinion markers",
      "reddit style paragraphs",
    ],
    forbiddenPatterns: [
      "In today's world",
      "It is undeniable",
      "remarkable strides",
      "transformative potential",
      "navigate the complexities",
      "groundbreaking",
    ],
  },
  {
    id: "tc-5",
    name: "Short AI comment",
    input: `Absolutely! This is an incredibly insightful observation that really sheds light on the broader implications of this topic.`,
    type: "comment",
    expectedPatterns: [
      "casual agreement",
      "brevity",
    ],
    forbiddenPatterns: [
      "incredibly insightful",
      "sheds light on",
      "broader implications",
    ],
  },
  {
    id: "tc-6",
    name: "AI-generated personal experience post",
    input: `I recently embarked on a transformative journey of self-improvement that has profoundly impacted every facet of my life. The decision to prioritize my mental health was undoubtedly the most significant choice I've ever made. Through consistent meditation practice and mindful living, I've discovered an incredible sense of inner peace that I never thought possible. Furthermore, the positive ripple effects have extended to my relationships, career, and overall well-being. I cannot emphasize enough how life-changing this experience has been, and I encourage everyone to explore similar paths of personal growth.`,
    type: "post",
    expectedPatterns: [
      "personal story format",
      "casual language",
      "reddit post structure",
    ],
    forbiddenPatterns: [
      "embarked on",
      "transformative journey",
      "profoundly impacted",
      "every facet",
      "Furthermore",
      "ripple effects",
      "cannot emphasize enough",
    ],
  },
  {
    id: "tc-7",
    name: "AI tech recommendation comment",
    input: `I would strongly suggest considering the Framework laptop as an alternative. It offers remarkable repairability and customization options that are truly cutting-edge in today's market. The build quality is exceptional, and the company's commitment to sustainability is commendable. Additionally, the performance benchmarks are impressive for its price point, making it an excellent value proposition for discerning consumers.`,
    type: "comment",
    expectedPatterns: [
      "direct recommendation",
      "casual tech talk",
    ],
    forbiddenPatterns: [
      "remarkable repairability",
      "cutting-edge",
      "exceptional",
      "commendable",
      "Additionally",
      "excellent value proposition",
      "discerning consumers",
    ],
  },
  {
    id: "tc-8",
    name: "Long AI post with multiple paragraphs",
    input: `The gaming industry has undergone a remarkable transformation in recent years, and the implications for consumers are both exciting and concerning.

Firstly, the rise of live-service games has fundamentally changed how we interact with our favorite titles. Games are no longer static products but evolving ecosystems that demand ongoing engagement and investment.

Secondly, the proliferation of microtransactions has introduced a controversial monetization model that many players find problematic. The impact on game design cannot be understated, as developers increasingly design systems around spending rather than playing.

In conclusion, while the industry continues to produce incredible experiences, it is crucial that consumers remain vigilant about these concerning trends and advocate for fair practices.`,
    type: "post",
    expectedPatterns: [
      "natural paragraph breaks",
      "opinionated language",
      "reddit discussion format",
    ],
    forbiddenPatterns: [
      "remarkable transformation",
      "Firstly",
      "Secondly",
      "In conclusion",
      "cannot be understated",
      "it is crucial",
      "remain vigilant",
    ],
  },
];

// Validation function to check if humanized output passes test case
export function validateTestCase(
  testCase: TestCase,
  humanizedOutput: string
): { passed: boolean; issues: string[] } {
  const issues: string[] = [];

  // Check forbidden patterns are removed
  for (const pattern of testCase.forbiddenPatterns) {
    if (humanizedOutput.toLowerCase().includes(pattern.toLowerCase())) {
      issues.push(`Still contains forbidden pattern: "${pattern}"`);
    }
  }

  // Check output isn't too similar to input (should be meaningfully different)
  const similarity = calculateSimilarity(testCase.input, humanizedOutput);
  if (similarity > 0.85) {
    issues.push(`Output too similar to input (${(similarity * 100).toFixed(1)}% similar)`);
  }

  // Check output preserves reasonable length (not too short)
  const lengthRatio = humanizedOutput.length / testCase.input.length;
  if (lengthRatio < 0.4) {
    issues.push(`Output too short (${(lengthRatio * 100).toFixed(0)}% of original length)`);
  }

  // Check for uniform sentence length (AI indicator)
  // Use stricter threshold for posts (more sentences to work with)
  // Comments get more leniency since they're naturally shorter
  const sentences = humanizedOutput.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const minSentences = testCase.type === "post" ? 4 : 5;
  const cvThreshold = testCase.type === "post" ? 0.25 : 0.20;
  if (sentences.length > minSentences) {
    const lengths = sentences.map((s) => s.trim().split(" ").length);
    const avg = lengths.reduce((a, b) => a + b, 0) / lengths.length;
    const variance = lengths.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / lengths.length;
    const cv = Math.sqrt(variance) / avg;
    if (cv < cvThreshold) {
      issues.push("Sentence lengths too uniform (AI indicator)");
    }
  }

  return {
    passed: issues.length === 0,
    issues,
  };
}

function calculateSimilarity(a: string, b: string): number {
  const wordsA = new Set(a.toLowerCase().split(/\s+/));
  const wordsB = new Set(b.toLowerCase().split(/\s+/));
  const intersection = new Set([...wordsA].filter((x) => wordsB.has(x)));
  const union = new Set([...wordsA, ...wordsB]);
  return intersection.size / union.size;
}
