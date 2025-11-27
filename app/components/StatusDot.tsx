import type { JudgementType } from "../types/stream";

export function StatusDot({ status }: { status?: JudgementType }) {
  const color =
    status === "BLACKLIST"
      ? "bg-red-500"
      : status === "SAFE"
        ? "bg-green-500"
        : "bg-amber-500";
  return <span className={`w-2 h-2 rounded-full ${color}`}></span>;
}
