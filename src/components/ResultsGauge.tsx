"use client";

import { useEffect, useState } from "react";
import { type Verdict } from "@/lib/types";

interface ResultsGaugeProps {
  score: number;
  verdict: Verdict;
}

export const ResultsGauge = ({ score, verdict }: ResultsGaugeProps) => {
  const [animatedScore, setAnimatedScore] = useState(50);

  useEffect(() => {
    const timeout = setTimeout(() => setAnimatedScore(score), 100);
    return () => clearTimeout(timeout);
  }, [score]);

  // Map score (0-100) to angle (-90 to 90 degrees)
  const needleAngle = (animatedScore / 100) * 180 - 90;

  const verdictColor =
    score <= 30
      ? "text-red-400"
      : score <= 45
        ? "text-orange-400"
        : score <= 55
          ? "text-yellow-400"
          : score <= 70
            ? "text-lime-400"
            : "text-green-400";

  return (
    <div className="flex flex-col items-center gap-4">
      <svg viewBox="0 0 200 120" className="w-full max-w-sm">
        <defs>
          <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="25%" stopColor="#f97316" />
            <stop offset="50%" stopColor="#eab308" />
            <stop offset="75%" stopColor="#84cc16" />
            <stop offset="100%" stopColor="#22c55e" />
          </linearGradient>
        </defs>

        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="url(#gaugeGradient)"
          strokeWidth="12"
          strokeLinecap="round"
        />

        {[0, 25, 50, 75, 100].map((tick) => {
          const angle = (tick / 100) * Math.PI;
          const x1 = 100 - 70 * Math.cos(angle);
          const y1 = 100 - 70 * Math.sin(angle);
          const x2 = 100 - 62 * Math.cos(angle);
          const y2 = 100 - 62 * Math.sin(angle);
          return (
            <line
              key={tick}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#71717a"
              strokeWidth="2"
            />
          );
        })}

        <g
          transform={`rotate(${needleAngle}, 100, 100)`}
          className="transition-transform duration-1000 ease-out"
        >
          <line
            x1="100"
            y1="100"
            x2="100"
            y2="30"
            stroke="#e4e4e7"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="100" cy="100" r="5" fill="#e4e4e7" />
        </g>

        <text x="15" y="115" fill="#ef4444" fontSize="8" fontWeight="600">
          BUY
        </text>
        <text x="165" y="115" fill="#22c55e" fontSize="8" fontWeight="600">
          VIBE
        </text>
      </svg>

      <div className="text-center">
        <p className={`text-2xl font-bold ${verdictColor}`}>{verdict}</p>
        <p className="text-zinc-400 text-sm mt-1">Score: {score}/100</p>
      </div>
    </div>
  );
};
