"use client";

import { useState, useRef } from "react";
import { type EvaluationResult } from "@/lib/types";
import { HeroSection } from "@/components/HeroSection";
import { InputForm } from "@/components/InputForm";
import { ResultsGauge } from "@/components/ResultsGauge";
import { CriteriaBreakdown } from "@/components/CriteriaBreakdown";
import { Explanation } from "@/components/Explanation";

export default function Home() {
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const resultsRef = useRef<HTMLDivElement>(null);

  const handleResult = (newResult: EvaluationResult) => {
    setResult(newResult);
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const handleReset = () => {
    setResult(null);
    setError(null);
    setResetKey((k) => k + 1);
  };

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="max-w-2xl mx-auto px-4 py-16 space-y-12">
        <HeroSection />
        <InputForm
          key={resetKey}
          onResult={handleResult}
          onLoading={setLoading}
          onError={setError}
        />

        {error && (
          <div className="rounded-lg bg-red-950/50 border border-red-800 px-4 py-3 text-red-300 text-sm">
            {error}
          </div>
        )}

        {loading && (
          <div className="text-center py-12">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-zinc-600 border-t-indigo-500" />
            <p className="text-zinc-400 mt-4">Consulting the vibe oracle...</p>
          </div>
        )}

        {result && !loading && (
          <div ref={resultsRef} className="space-y-10 pt-4">
            <ResultsGauge score={result.score} verdict={result.verdict} />
            <CriteriaBreakdown criteria={result.criteria} />
            <Explanation text={result.explanation} />

            {result.alternatives.length > 0 && (
              <div className="text-sm text-zinc-500">
                <span className="font-medium text-zinc-400">
                  Alternatives found:{" "}
                </span>
                {result.alternatives.join(", ")}
              </div>
            )}

            <div className="text-center pt-4">
              <button
                onClick={handleReset}
                className="text-indigo-400 hover:text-indigo-300 font-medium transition-colors"
              >
                Try another idea
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
