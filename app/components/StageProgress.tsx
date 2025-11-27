import type { StageId } from "../types/stream";

export const STAGES: { id: StageId; label: string; icon: string }[] = [
  { id: "init_crawl", label: "初始掃描", icon: "🔍" },
  { id: "deep_crawl", label: "深度分析", icon: "🕵️" },
  { id: "judge", label: "AI 評估", icon: "⚖️" },
  { id: "summary", label: "最終報告", icon: "📊" },
];

export function StageProgress({
  currentStage,
  depth,
}: {
  currentStage: StageId | null;
  depth: number;
}) {
  const currentIndex = currentStage
    ? STAGES.findIndex((s) => s.id === currentStage)
    : -1;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-900 dark:text-slate-50">
          處理流程
        </h3>
        <span className="text-sm text-slate-600 dark:text-slate-400">
          深度：{depth}/10
        </span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {STAGES.map((stage, idx) => {
          const status =
            currentIndex === idx
              ? "active"
              : currentIndex > idx
                ? "done"
                : "pending";
          return (
            <div
              key={stage.id}
              className={`rounded-lg border p-3 flex items-center gap-2 ${
                status === "done"
                  ? "border-green-500/40 bg-green-500/10 text-green-700 dark:text-green-300"
                  : status === "active"
                    ? "border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-300"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
              }`}
            >
              <span className="text-lg">{stage.icon}</span>
              <span className="font-medium">{stage.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
