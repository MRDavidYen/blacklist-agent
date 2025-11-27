import type { AgentState, JudgementType } from "../types/stream";
import { verdictColor } from "../utils/verdict";
import { StatusDot } from "./StatusDot";

type SummaryPanelProps = {
  result: AgentState | null;
  isAnalyzing: boolean;
};

export function SummaryPanel({ result, isAnalyzing }: SummaryPanelProps) {
  const verdict = result?.final_judgement as JudgementType | undefined;

  return (
    <div
      className={`rounded-lg border p-4 ${verdictColor(
        verdict
      )} transition-colors`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <StatusDot status={verdict} />
          <h3 className="font-semibold text-lg">
            最終判決：{" "}
            {verdict || (isAnalyzing ? "進行中" : "待處理")}
          </h3>
        </div>
        <span className="text-sm font-semibold">
          安全分數：{" "}
          {typeof result?.total_score === "number"
            ? result.total_score.toFixed(2)
            : "—"}
        </span>
      </div>
      <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
        {result?.summary ||
          (isAnalyzing
            ? "AI 正在準備最終摘要..."
            : "尚無摘要。")}
      </p>
    </div>
  );
}
