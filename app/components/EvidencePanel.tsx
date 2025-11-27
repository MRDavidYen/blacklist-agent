import type {
  RelatedJudgement,
  JudgementType,
  AgentState,
} from "../types/stream";
import { verdictColor } from "../utils/verdict";
import { StatusDot } from "./StatusDot";

type EvidencePanelProps = {
  page?: RelatedJudgement;
  result: AgentState | null;
  isAnalyzing: boolean;
};

export function EvidencePanel({
  page,
  result,
  isAnalyzing,
}: EvidencePanelProps) {
  if (!page && !result) return null;

  const screenshot = page?.judge_page_info?.screenshot_base64;
  const screenshotSrc = screenshot
    ? `data:image/png;base64,${screenshot}`
    : null;
  const verdict =
    page?.judgement ||
    page?.judgement_result ||
    (result?.final_judgement as JudgementType | undefined);
  const score =
    typeof page?.score === "number" ? page.score : result?.total_score;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-900 dark:text-slate-50">
          AI 證據
        </h3>
        {isAnalyzing && (
          <span className="text-xs px-2 py-1 rounded-full bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/30">
            更新中…
          </span>
        )}
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
          <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                截圖
              </span>
              <span className="text-sm text-slate-500 dark:text-slate-400">
                {page?.judge_page_info?.page_title ||
                  page?.url ||
                  "等待擷取"}
              </span>
            </div>
          </div>
          <div className="bg-slate-50 dark:bg-slate-950 aspect-video flex items-center justify-center relative">
            {screenshotSrc ? (
              <img
                src={screenshotSrc}
                alt={
                  page?.judge_page_info?.page_title ||
                  page?.url ||
                  "Captured page"
                }
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-slate-500 dark:text-slate-500">
                <div className="w-12 h-12 rounded-full border-2 border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center">
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 5h2l1-2h12l1 2h2a2 2 0 012 2v11a2 2 0 01-2 2H3a2 2 0 01-2-2V7a2 2 0 012-2z"
                    />
                    <circle cx="12" cy="12" r="3" strokeWidth={2} />
                  </svg>
                </div>
                <p className="text-sm">
                  {isAnalyzing
                    ? "等待截圖中…"
                    : "未收到截圖"}
                </p>
              </div>
            )}
          </div>
        </div>

        <div
          className={`rounded-xl border p-4 h-full flex flex-col gap-3 ${verdictColor(
            verdict
          )}`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <StatusDot status={verdict} />
              <h4 className="font-semibold text-lg">
                {verdict ? `判決：${verdict}` : "等待判決中"}
              </h4>
            </div>
            <span className="text-sm font-semibold">
              分數：{typeof score === "number" ? score.toFixed(2) : "—"}
            </span>
          </div>
          <div className="space-y-2 text-sm text-slate-800 dark:text-slate-200">
            {page?.url && (
              <div className="flex items-center gap-2">
                <span className="text-xs px-2 py-1 rounded-full bg-white/50 dark:bg-slate-950/40 border border-white/30 dark:border-slate-800">
                  URL
                </span>
                <span className="truncate">{page.url}</span>
              </div>
            )}
            {page?.judge_page_info?.content_type && (
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {page.judge_page_info.content_type}
                </span>
                {page.judge_page_info.status_code && (
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    • 狀態 {page.judge_page_info.status_code}
                  </span>
                )}
              </div>
            )}
            {page?.reason && (
              <p className="text-sm leading-relaxed">{page.reason}</p>
            )}
            {page?.illegal_keywords?.length ? (
              <div className="flex flex-wrap gap-2">
                {page.illegal_keywords.map((kw) => (
                  <span
                    key={kw}
                    className="text-xs px-2 py-1 rounded-full bg-white/60 dark:bg-slate-950/40 border border-white/40 dark:border-slate-800"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            ) : null}
            {page?.judge_page_info?.links?.length ? (
              <div className="text-xs text-slate-600 dark:text-slate-400">
                發現 {page.judge_page_info.links.length} 個連結
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
