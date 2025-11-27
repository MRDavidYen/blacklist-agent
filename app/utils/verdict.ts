import type { JudgementType } from "../types/stream";

export const verdictColor = (verdict: JudgementType | undefined) => {
  switch (verdict) {
    case "BLACKLIST":
      return "bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30";
    case "SAFE":
      return "bg-green-500/10 text-green-700 dark:text-green-300 border-green-500/30";
    case "NEUTRAL":
    default:
      return "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30";
  }
};
