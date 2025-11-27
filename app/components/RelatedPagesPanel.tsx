import Image from "next/image";
import { StatusDot } from "./StatusDot";
import { verdictColor } from "../utils/verdict";
import type { RelatedJudgement } from "../types/stream";

interface RelatedPagesPanelProps {
  pages: RelatedJudgement[];
}

export function RelatedPagesPanel({ pages }: RelatedPagesPanelProps) {
  if (pages.length === 0) return null;

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-slate-900 dark:text-slate-50">
          相關頁面
        </h3>
        <span className="text-sm text-slate-600 dark:text-slate-400">
          已分析 {pages.length} 個
        </span>
      </div>
      <div className="space-y-3">
        {pages.map((page) => {
          const screenshot = page.judge_page_info?.screenshot_base64;
          const screenshotSrc = screenshot
            ? `data:image/png;base64,${screenshot}`
            : null;

          return (
            <div
              key={page.url}
              className={`border rounded-lg overflow-hidden ${verdictColor(
                page.judgement
              )}`}
            >
              {screenshotSrc && (
                <div className="bg-slate-50 dark:bg-slate-950 aspect-video relative">
                  <Image
                    src={screenshotSrc}
                    alt={page.judge_page_info?.page_title || page.url}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
              )}
              <div className="p-3 flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <StatusDot status={page.judgement} />
                    <span className="font-medium">{page.url}</span>
                  </div>
                  <span className="text-sm font-semibold">
                    分數：{page.score?.toFixed(2) ?? "無"}
                  </span>
                </div>
                {page.judge_page_info?.page_title && (
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {page.judge_page_info.page_title}
                  </p>
                )}
                {page.reason && (
                  <p className="text-sm text-slate-700 dark:text-slate-200">
                    {page.reason}
                  </p>
                )}
                {page.keywords?.length ? (
                  <div className="flex flex-wrap gap-2">
                    {page.keywords.map((kw) => (
                      <span
                        key={kw}
                        className="text-xs px-2 py-1 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
