"use client";

import { useState } from "react";
import { type EvaluateRequest, type EvaluationResult } from "@/lib/types";
import { SKILL_LEVEL_MAP, URGENCY_MAP } from "@/lib/constants";

interface InputFormProps {
  onResult: (result: EvaluationResult) => void;
  onLoading: (loading: boolean) => void;
  onError: (error: string | null) => void;
}

export const InputForm = ({ onResult, onLoading, onError }: InputFormProps) => {
  const [description, setDescription] = useState("");
  const [skillLevel, setSkillLevel] = useState("intermediate");
  const [urgency, setUrgency] = useState("no-rush");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || isSubmitting) return;

    setIsSubmitting(true);
    onLoading(true);
    onError(null);

    try {
      const payload: EvaluateRequest = {
        description: description.trim(),
        skillLevel: SKILL_LEVEL_MAP[skillLevel],
        urgency: URGENCY_MAP[urgency],
      };

      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Something went wrong");
      }

      const result: EvaluationResult = await res.json();
      onResult(result);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsSubmitting(false);
      onLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-6">
      <div>
        <label htmlFor="description" className="block text-sm font-medium text-zinc-400 mb-2">
          Describe the app you want to build
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="I want to build an app that..."
          rows={4}
          className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-4 py-3 text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
          disabled={isSubmitting}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="skill" className="block text-sm font-medium text-zinc-400 mb-2">
            Your technical skill level
          </label>
          <select
            id="skill"
            value={skillLevel}
            onChange={(e) => setSkillLevel(e.target.value)}
            className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-4 py-3 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            disabled={isSubmitting}
          >
            <option value="non-technical">Non-technical</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>

        <div>
          <label htmlFor="urgency" className="block text-sm font-medium text-zinc-400 mb-2">
            How soon do you need this?
          </label>
          <select
            id="urgency"
            value={urgency}
            onChange={(e) => setUrgency(e.target.value)}
            className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-4 py-3 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            disabled={isSubmitting}
          >
            <option value="no-rush">No rush</option>
            <option value="within-a-month">Within a month</option>
            <option value="this-week">This week</option>
            <option value="yesterday">Yesterday</option>
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={isSubmitting || !description.trim()}
        className="w-full rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-zinc-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {isSubmitting ? "Consulting the vibe oracle..." : "Should I Vibe It?"}
      </button>
    </form>
  );
};
