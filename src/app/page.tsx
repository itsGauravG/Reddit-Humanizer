"use client";

import { useState, useCallback } from "react";
import {
  Shield,
  Send,
  Plus,
  X,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Copy,
  RotateCcw,
  Zap,
  Eye,
  FileText,
  MessageSquare,
} from "lucide-react";

interface CommentItem {
  id: string;
  text: string;
}

interface ProcessedResult {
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

export default function Home() {
  const [postTitle, setPostTitle] = useState("");
  const [postBody, setPostBody] = useState("");
  const [comments, setComments] = useState<CommentItem[]>([
    { id: crypto.randomUUID(), text: "" },
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<ProcessedResult[] | null>(null);
  const [behavioralGuidelines, setBehavioralGuidelines] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"input" | "output">("input");
  const [processingStage, setProcessingStage] = useState("");

  const addComment = useCallback(() => {
    if (comments.length >= 10) return;
    setComments((prev) => [...prev, { id: crypto.randomUUID(), text: "" }]);
  }, [comments.length]);

  const removeComment = useCallback((id: string) => {
    setComments((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const updateComment = useCallback((id: string, text: string) => {
    setComments((prev) => prev.map((c) => (c.id === id ? { ...c, text } : c)));
  }, []);

  const runHumanize = async (items: { text: string; type: "post" | "comment" }[]) => {
    setError(null);
    setIsProcessing(true);
    setProcessingStage("Running humanization pipeline...");

    try {
      const response = await fetch("/api/humanize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Humanization failed");
      }

      const data = await response.json();
      setResults((prev) => {
        // Merge new results with existing ones (replace by type match)
        if (!prev) return data.results;
        const newTypes = data.results.map((r: ProcessedResult) => r.type);
        const kept = prev.filter((r) => !newTypes.includes(r.type) || (r.type === "comment" && !newTypes.includes("comment")));
        return [...kept, ...data.results];
      });
      setBehavioralGuidelines(data.behavioralGuidelines || []);
      setActiveTab("output");
      setProcessingStage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleHumanizePost = async () => {
    const postContent = postTitle ? `${postTitle}\n\n${postBody}` : postBody;
    if (!postContent.trim()) {
      setError("Please enter post content to humanize.");
      return;
    }
    setResults(null);
    await runHumanize([{ text: postContent.trim(), type: "post" }]);
  };

  const handleHumanizeComments = async () => {
    const items: { text: string; type: "post" | "comment" }[] = [];
    for (const comment of comments) {
      if (comment.text.trim()) {
        items.push({ text: comment.text.trim(), type: "comment" });
      }
    }
    if (items.length === 0) {
      setError("Please enter at least one comment to humanize.");
      return;
    }
    setResults(null);
    await runHumanize(items);
  };

  const handleHumanizeAll = async () => {
    const items: { text: string; type: "post" | "comment" }[] = [];

    const postContent = postTitle ? `${postTitle}\n\n${postBody}` : postBody;
    if (postContent.trim()) {
      items.push({ text: postContent.trim(), type: "post" });
    }

    for (const comment of comments) {
      if (comment.text.trim()) {
        items.push({ text: comment.text.trim(), type: "comment" });
      }
    }

    if (items.length === 0) {
      setError("Please enter at least a post or one comment to humanize.");
      return;
    }
    setResults(null);
    await runHumanize(items);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const resetAll = () => {
    setPostTitle("");
    setPostBody("");
    setComments([{ id: crypto.randomUUID(), text: "" }]);
    setResults(null);
    setError(null);
    setActiveTab("input");
  };

  return (
    <div className="min-h-screen bg-brand-dark">
      {/* Header */}
      <header className="border-b border-brand-border bg-brand-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-brand-primary/20 flex items-center justify-center">
              <Shield className="w-6 h-6 text-brand-primary" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight">
                Reddit Humanizer
              </h1>
              <p className="text-xs text-brand-muted">Internal Tool v1.0</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-primary/10 border border-brand-primary/20">
              <div className="w-2 h-2 rounded-full bg-brand-primary animate-pulse" />
              <span className="text-xs text-brand-primary font-medium">
                Pipeline Active
              </span>
            </div>
            <button
              onClick={resetAll}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-brand-card border border-brand-border hover:border-brand-muted transition-colors text-sm text-brand-muted hover:text-white"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Pipeline Info Bar */}
        <div className="mb-8 p-4 rounded-xl bg-brand-card border border-brand-border">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-brand-primary/20 flex items-center justify-center">
                <span className="text-brand-primary font-bold text-[10px]">1</span>
              </div>
              <span className="text-brand-muted">Bot Bouncer Shield</span>
            </div>
            <div className="text-brand-border">→</div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-brand-primary/20 flex items-center justify-center">
                <span className="text-brand-primary font-bold text-[10px]">2</span>
              </div>
              <span className="text-brand-muted">Reddit Humanizer</span>
            </div>
            <div className="text-brand-border">→</div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-brand-primary/20 flex items-center justify-center">
                <span className="text-brand-primary font-bold text-[10px]">3</span>
              </div>
              <span className="text-brand-muted">AI Detection</span>
            </div>
            <div className="text-brand-border">→</div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-brand-primary/20 flex items-center justify-center">
                <span className="text-brand-primary font-bold text-[10px]">4</span>
              </div>
              <span className="text-brand-muted">Undetectable (if &gt;10%)</span>
            </div>
            <div className="text-brand-border">→</div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-brand-primary/20 flex items-center justify-center">
                <span className="text-brand-primary font-bold text-[10px]">5</span>
              </div>
              <span className="text-brand-muted">Cross-Item Validation</span>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-1 mb-6 p-1 bg-brand-card rounded-lg border border-brand-border w-fit">
          <button
            onClick={() => setActiveTab("input")}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
              activeTab === "input"
                ? "bg-brand-primary text-white shadow-lg shadow-brand-primary/20"
                : "text-brand-muted hover:text-white"
            }`}
          >
            <span className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Input
            </span>
          </button>
          <button
            onClick={() => setActiveTab("output")}
            disabled={!results}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
              activeTab === "output"
                ? "bg-brand-primary text-white shadow-lg shadow-brand-primary/20"
                : "text-brand-muted hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
            }`}
          >
            <span className="flex items-center gap-2">
              <Eye className="w-4 h-4" />
              Output
              {results && (
                <span className="px-1.5 py-0.5 text-[10px] bg-brand-primary/20 text-brand-primary rounded">
                  {results.length}
                </span>
              )}
            </span>
          </button>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
            <p className="text-sm text-red-300">{error}</p>
            <button
              onClick={() => setError(null)}
              className="ml-auto text-red-400 hover:text-red-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Input Tab */}
        {activeTab === "input" && (
          <div className="space-y-6">
            {/* Post Section */}
            <div className="rounded-xl bg-brand-card border border-brand-border overflow-hidden">
              <div className="px-6 py-4 border-b border-brand-border flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-orange-500/20 flex items-center justify-center">
                  <FileText className="w-4 h-4 text-orange-400" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-white">Post</h2>
                  <p className="text-xs text-brand-muted">
                    Enter your Reddit post title and body
                  </p>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-brand-muted mb-2">
                    Post Title
                  </label>
                  <input
                    type="text"
                    value={postTitle}
                    onChange={(e) => setPostTitle(e.target.value)}
                    placeholder="Enter your post title..."
                    className="w-full px-4 py-3 rounded-lg bg-brand-dark border border-brand-border text-white placeholder-brand-muted/50 focus:outline-none focus:border-brand-primary/50 focus:ring-1 focus:ring-brand-primary/20 transition-all text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-brand-muted mb-2">
                    Post Body
                  </label>
                  <textarea
                    value={postBody}
                    onChange={(e) => setPostBody(e.target.value)}
                    placeholder="Enter your post content here..."
                    rows={8}
                    className="w-full px-4 py-3 rounded-lg bg-brand-dark border border-brand-border text-white placeholder-brand-muted/50 focus:outline-none focus:border-brand-primary/50 focus:ring-1 focus:ring-brand-primary/20 transition-all text-sm leading-relaxed"
                  />
                  <div className="flex justify-end mt-1">
                    <span className="text-[10px] text-brand-muted">
                      {postBody.split(/\s+/).filter(Boolean).length} words
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Comments Section */}
            <div className="rounded-xl bg-brand-card border border-brand-border overflow-hidden">
              <div className="px-6 py-4 border-b border-brand-border flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                    <MessageSquare className="w-4 h-4 text-blue-400" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      Comments
                    </h2>
                    <p className="text-xs text-brand-muted">
                      Add up to 10 comments ({comments.length}/10)
                    </p>
                  </div>
                </div>
                <button
                  onClick={addComment}
                  disabled={comments.length >= 10}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-primary/10 border border-brand-primary/30 text-brand-primary hover:bg-brand-primary/20 transition-colors text-xs font-medium disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Comment
                </button>
              </div>

              <div className="p-6 space-y-4">
                {comments.map((comment, index) => (
                  <div key={comment.id} className="relative group">
                    <div className="flex items-start gap-3">
                      <span className="mt-3 text-[10px] font-mono text-brand-muted w-5 text-right shrink-0">
                        {index + 1}
                      </span>
                      <textarea
                        value={comment.text}
                        onChange={(e) =>
                          updateComment(comment.id, e.target.value)
                        }
                        placeholder={`Comment ${index + 1}...`}
                        rows={3}
                        className="flex-1 px-4 py-3 rounded-lg bg-brand-dark border border-brand-border text-white placeholder-brand-muted/50 focus:outline-none focus:border-brand-primary/50 focus:ring-1 focus:ring-brand-primary/20 transition-all text-sm leading-relaxed"
                      />
                      {comments.length > 1 && (
                        <button
                          onClick={() => removeComment(comment.id)}
                          className="mt-3 p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-red-500/20 text-brand-muted hover:text-red-400 transition-all"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <div className="flex justify-end mt-1 pr-8">
                      <span className="text-[10px] text-brand-muted">
                        {comment.text.split(/\s+/).filter(Boolean).length} words
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Humanize Buttons */}
            <div className="flex flex-wrap justify-center gap-3 pt-4">
              <button
                onClick={handleHumanizePost}
                disabled={isProcessing}
                className="group flex items-center gap-2 px-5 py-3 rounded-xl bg-orange-500/20 border border-orange-500/40 hover:bg-orange-500/30 text-orange-300 font-medium text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileText className="w-4 h-4" />
                )}
                <span>Humanize Post</span>
              </button>
              <button
                onClick={handleHumanizeComments}
                disabled={isProcessing}
                className="group flex items-center gap-2 px-5 py-3 rounded-xl bg-blue-500/20 border border-blue-500/40 hover:bg-blue-500/30 text-blue-300 font-medium text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <MessageSquare className="w-4 h-4" />
                )}
                <span>Humanize Comments</span>
              </button>
              <button
                onClick={handleHumanizeAll}
                disabled={isProcessing}
                className="group flex items-center gap-3 px-6 py-3 rounded-xl bg-brand-primary hover:bg-brand-primary/90 text-white font-semibold text-sm transition-all shadow-lg shadow-brand-primary/25 hover:shadow-brand-primary/40 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{processingStage || "Processing..."}</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>Humanize All</span>
                    <Send className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Output Tab */}
        {activeTab === "output" && results && (
          <div className="space-y-6">
            {/* Summary Bar */}
            <div className="p-4 rounded-xl bg-brand-card border border-brand-border">
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-brand-primary" />
                  <span className="text-sm text-white font-medium">
                    {results.filter((r) => r.passedDetection).length}/
                    {results.length} passed
                  </span>
                </div>
                <div className="h-4 w-px bg-brand-border" />
                <span className="text-xs text-brand-muted">
                  Items scoring &le;10% AI are safe for Reddit
                </span>
              </div>
            </div>

            {results.map((result, index) => (
              <div
                key={index}
                className="rounded-xl bg-brand-card border border-brand-border overflow-hidden"
              >
                {/* Result Header */}
                <div className="px-6 py-4 border-b border-brand-border flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        result.type === "post"
                          ? "bg-orange-500/20"
                          : "bg-blue-500/20"
                      }`}
                    >
                      {result.type === "post" ? (
                        <FileText className="w-4 h-4 text-orange-400" />
                      ) : (
                        <MessageSquare className="w-4 h-4 text-blue-400" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-white capitalize">
                        {result.type}{" "}
                        {result.type === "comment" ? `#${index}` : ""}
                      </h3>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-[10px] text-brand-muted">
                          Before: {result.aiScoreBefore}% AI
                        </span>
                        <span className="text-[10px] text-brand-muted">→</span>
                        <span
                          className={`text-[10px] font-medium ${
                            result.passedDetection
                              ? "text-brand-primary"
                              : "text-red-400"
                          }`}
                        >
                          After: {result.aiScoreAfter}% AI
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {result.passedDetection ? (
                      <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-brand-primary/10 border border-brand-primary/30 text-[10px] text-brand-primary font-medium">
                        <CheckCircle className="w-3 h-3" />
                        AI SAFE
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-[10px] text-red-400 font-medium">
                        <AlertTriangle className="w-3 h-3" />
                        AI REVIEW
                      </span>
                    )}
                    {result.passedBotBouncer ? (
                      <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-[10px] text-purple-400 font-medium">
                        <Shield className="w-3 h-3" />
                        BB SAFE
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/30 text-[10px] text-yellow-400 font-medium" title={result.botBouncerIssues.join(', ')}>
                        <AlertTriangle className="w-3 h-3" />
                        BB WARN
                      </span>
                    )}
                    <button
                      onClick={() => copyToClipboard(result.humanized)}
                      className="p-2 rounded-lg hover:bg-brand-dark text-brand-muted hover:text-white transition-colors"
                      title="Copy humanized text"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Result Body */}
                <div className="p-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Original */}
                    <div>
                      <span className="text-[10px] font-medium text-brand-muted uppercase tracking-wider mb-2 block">
                        Original
                      </span>
                      <div className="p-4 rounded-lg bg-brand-dark border border-brand-border text-sm text-brand-muted leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
                        {result.original}
                      </div>
                    </div>
                    {/* Humanized */}
                    <div>
                      <span className="text-[10px] font-medium text-brand-primary uppercase tracking-wider mb-2 block">
                        Humanized
                      </span>
                      <div className="p-4 rounded-lg bg-brand-dark border border-brand-primary/30 text-sm text-white leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
                        {result.humanized}
                      </div>
                    </div>
                  </div>

                  {/* Bot Bouncer Issues */}
                  {result.botBouncerIssues.length > 0 && (
                    <div className="mt-3 p-3 rounded-lg bg-yellow-500/5 border border-yellow-500/20">
                      <p className="text-[10px] font-medium text-yellow-400 mb-1">Bot Bouncer Warnings:</p>
                      {result.botBouncerIssues.map((issue, i) => (
                        <p key={i} className="text-[11px] text-yellow-300/70">• {issue}</p>
                      ))}
                    </div>
                  )}

                  {/* Processing Stages */}
                  <details className="mt-4">
                    <summary className="text-[10px] text-brand-muted cursor-pointer hover:text-white transition-colors">
                      View processing stages ({result.stages.length})
                    </summary>
                    <div className="mt-2 p-3 rounded-lg bg-brand-dark border border-brand-border space-y-1">
                      {result.stages.map((stage, i) => (
                        <p
                          key={i}
                          className="text-[11px] text-brand-muted font-mono"
                        >
                          {stage}
                        </p>
                      ))}
                    </div>
                  </details>
                </div>
              </div>
            ))}

            {/* Copy All Button */}
            <div className="flex justify-center pt-4">
              <button
                onClick={() => {
                  const allText = results
                    .map(
                      (r, i) =>
                        `--- ${r.type.toUpperCase()} ${r.type === "comment" ? i : ""} ---\n${r.humanized}`
                    )
                    .join("\n\n");
                  copyToClipboard(allText);
                }}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-card border border-brand-border hover:border-brand-primary/50 text-white text-sm font-medium transition-colors"
              >
                <Copy className="w-4 h-4" />
                Copy All Humanized Content
              </button>
            </div>

            {/* Bot Bouncer Behavioral Guidelines */}
            {behavioralGuidelines.length > 0 && (
              <div className="mt-8 rounded-xl bg-brand-card border border-purple-500/20 overflow-hidden">
                <div className="px-6 py-4 border-b border-brand-border flex items-center gap-3">
                  <Shield className="w-5 h-5 text-purple-400" />
                  <h3 className="text-sm font-semibold text-white">Bot Bouncer - Behavioral Guidelines</h3>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-400">IMPORTANT</span>
                </div>
                <div className="p-6">
                  <p className="text-xs text-brand-muted mb-3">Follow these rules when posting to avoid Bot Bouncer detection (content humanization alone is NOT enough):</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {behavioralGuidelines.map((guideline, i) => (
                      <div key={i} className="flex items-start gap-2 text-[11px] text-brand-muted">
                        <span className="text-purple-400 mt-px">•</span>
                        <span>{guideline}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-brand-border mt-12 py-6">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between text-xs text-brand-muted">
          <span>Reddit Humanizer - Internal Use Only</span>
          <span>Powered by Undetectable AI + Custom Reddit Engine</span>
        </div>
      </footer>
    </div>
  );
}
