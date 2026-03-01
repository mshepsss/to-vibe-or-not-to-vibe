"use client";

import { useEffect, useState } from "react";

interface ExplanationProps {
  text: string;
}

export const Explanation = ({ text }: ExplanationProps) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setVisible(true), 1200);
    return () => clearTimeout(timeout);
  }, []);

  const paragraphs = text.split("\n\n").filter(Boolean);

  return (
    <div
      className="transition-all duration-700 ease-out"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(10px)",
      }}
    >
      <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-3">
        The Verdict
      </h3>
      <div className="space-y-4 text-zinc-300 leading-relaxed">
        {paragraphs.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>
    </div>
  );
};
