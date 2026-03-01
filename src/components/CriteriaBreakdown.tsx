"use client";

import { useEffect, useState } from "react";
import { type CriteriaScores } from "@/lib/types";
import { CRITERIA_LABELS } from "@/lib/constants";

interface CriteriaBreakdownProps {
  criteria: CriteriaScores;
}

export const CriteriaBreakdown = ({ criteria }: CriteriaBreakdownProps) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setVisible(true), 500);
    return () => clearTimeout(timeout);
  }, []);

  const entries = Object.entries(criteria) as [keyof CriteriaScores, number][];

  return (
    <div className="w-full space-y-3">
      <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">
        Criteria Breakdown
      </h3>
      {entries.map(([key, value], index) => (
        <div
          key={key}
          className="transition-all duration-500 ease-out"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? "translateX(0)" : "translateX(-20px)",
            transitionDelay: `${index * 100}ms`,
          }}
        >
          <div className="flex justify-between text-sm mb-1">
            <span className="text-zinc-300">{CRITERIA_LABELS[key]}</span>
            <span className="text-zinc-500">{value}/10</span>
          </div>
          <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700 ease-out"
              style={{
                width: visible ? `${(value / 10) * 100}%` : "0%",
                transitionDelay: `${index * 100 + 200}ms`,
                backgroundColor:
                  value <= 3
                    ? "#22c55e"
                    : value <= 5
                      ? "#eab308"
                      : value <= 7
                        ? "#f97316"
                        : "#ef4444",
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};
