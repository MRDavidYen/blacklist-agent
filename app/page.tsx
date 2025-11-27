"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ThemeToggle } from "./components/ThemeToggle";
import { EvidencePanel } from "./components/EvidencePanel";
import { StageProgress } from "./components/StageProgress";
import { SummaryPanel } from "./components/SummaryPanel";
import { RelatedPagesPanel } from "./components/RelatedPagesPanel";
import type {
  StageId,
  StreamMessage,
  RelatedJudgement,
  JudgePageInfo,
  AgentState,
} from "./types/stream";
import { formatStreamLogMessage } from "./utils/messageHandlers";

export default function Home() {
  const [url, setUrl] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [currentStage, setCurrentStage] = useState<StageId | null>(null);
  const [depth, setDepth] = useState<number>(0);
  const [pages, setPages] = useState<RelatedJudgement[]>([]);
  const [agentState, setAgentState] = useState<AgentState | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  const spotlightPage = useMemo(
    () => pages.find((p) => p.judge_page_info?.screenshot_base64) || pages[0],
    [pages]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    try {
      const parsed = url.includes("://") ? url : `https://${url}`;
      new URL(parsed);
    } catch {
      setError("請輸入有效的網址（例如：https://example.com）");
      return;
    }

    resetState();
    setIsAnalyzing(true);
    setError(null);

    const targetUrl = encodeURIComponent(url.trim());
    const es = new EventSource(
      `http://localhost:8000/stream-blacklist?url=${targetUrl}`
    );
    eventSourceRef.current = es;

    es.onmessage = (event: MessageEvent) => {
      try {
        const data: StreamMessage = JSON.parse(event.data);
        handleStreamMessage(data);
      } catch (err) {
        console.error("Failed to parse SSE message", err);
      }
    };

    es.onerror = () => {
      setError("串流連線中斷，請重試。");
      setIsAnalyzing(false);
      es.close();
      eventSourceRef.current = null;
    };
  };

  const handleReset = () => {
    resetState();
    setUrl("");
  };

  const resetState = () => {
    setIsAnalyzing(false);
    setError(null);
    setLogs([]);
    setCurrentStage(null);
    setAgentState(null);
    setDepth(0);
    setPages([]);

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  };

  const handleStreamMessage = (data: StreamMessage) => {
    const { stream_mode, message } = data;

    switch (stream_mode) {
      case "updates": {
        const message = data.message as Record<StageId, AgentState>;

        setCurrentStage(Object.keys(message)[0] as StageId);

        const stateObj = message[Object.keys(message)[0] as StageId];

        setDepth(stateObj.depth || 0);
        setAgentState(stateObj);

        if (stateObj.related_judgement) {
          const mapped: RelatedJudgement[] = Object.values(
            stateObj.related_judgement
          ).map((page) => ({
            url: page.url,
            judgement: page.judgement,
            score: page.score,
            reason: page.reason,
            keywords: page.keywords,
            judge_page_info: page.judge_page_info as JudgePageInfo,
          }));

          setPages(mapped);
        }
        break;
      }
      case "messages": {
        const formatted = formatStreamLogMessage(message);
        if (formatted) {
          setLogs((prev) => [...prev, formatted]);
        }
        break;
      }
      case "end": {
        setIsAnalyzing(false);

        if (eventSourceRef.current) {
          eventSourceRef.current.close();
          eventSourceRef.current = null;
        }
        break;
      }
      default:
        break;
    }
  };

  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <ThemeToggle />
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <header className="text-center mb-12 pt-8">
          <div className="inline-flex items-center justify-center w-16 h-16 mb-4 rounded-full bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 animate-gradient">
            <svg
              className="w-8 h-8 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-slate-50 mb-3">
            黑名單代理
          </h1>
          <p className="text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
            由 AI 驅動的安全分析，從黑名單代理 SSE 端點即時串流狀態更新。
          </p>
        </header>

        <div className="gradient-border rounded-2xl shadow-xl overflow-hidden">
          <div className="p-8 border-b border-slate-200 dark:border-slate-700">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="url-input"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2"
                >
                  輸入要分析的網址
                </label>
                <div className="flex flex-col gap-3 md:flex-row">
                  <input
                    id="url-input"
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://example.com"
                    disabled={isAnalyzing}
                    className="flex-1 px-4 py-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  />
                  <div className="flex gap-3">
                    <button
                      type="submit"
                      disabled={!url.trim() || isAnalyzing}
                      className="px-6 py-3 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 text-white font-medium rounded-lg hover:shadow-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg animate-gradient w-full md:w-auto"
                    >
                      {isAnalyzing ? (
                        <span className="flex items-center gap-2 justify-center">
                          <svg
                            className="animate-spin h-5 w-5"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="4"
                            ></circle>
                            <path
                              className="opacity-75"
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                            ></path>
                          </svg>
                          分析中
                        </span>
                      ) : (
                        "分析"
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="px-4 py-3 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors w-full md:w-auto"
                    >
                      重設
                    </button>
                  </div>
                </div>
              </div>
            </form>
            {error && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-2">
                {error}
              </p>
            )}
          </div>

          {(isAnalyzing || agentState || logs.length > 0) && (
            <div className="p-8 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
                  分析結果
                </h2>
                {!isAnalyzing && (
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    分析完成
                  </span>
                )}
              </div>

              <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-6 border border-slate-200 dark:border-slate-700 space-y-6">
                <StageProgress currentStage={currentStage} depth={depth} />

                {isAnalyzing && (
                  <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
                      <span
                        className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"
                        style={{ animationDelay: "0.2s" }}
                      ></span>
                      <span
                        className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"
                        style={{ animationDelay: "0.4s" }}
                      ></span>
                    </div>
                    <span>正在監聽 SSE 串流...</span>
                  </div>
                )}

                {(spotlightPage || agentState) && (
                  <EvidencePanel
                    page={spotlightPage}
                    result={agentState}
                    isAnalyzing={isAnalyzing}
                  />
                )}

                <RelatedPagesPanel pages={pages} />

                <SummaryPanel result={agentState} isAnalyzing={isAnalyzing} />
              </div>
            </div>
          )}
        </div>

        <div className="grid md:grid-cols-3 gap-6 mt-8">
          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center mb-4">
              <svg
                className="w-6 h-6 text-blue-600 dark:text-blue-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-50 mb-2">
              即時分析
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              由串流黑名單代理驅動的即時威脅偵測。
            </p>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
            <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center mb-4">
              <svg
                className="w-6 h-6 text-purple-600 dark:text-purple-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-50 mb-2">
              全面檢查
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              針對每個網址進行多階段爬取、AI 判斷與摘要。
            </p>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
            <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center mb-4">
              <svg
                className="w-6 h-6 text-green-600 dark:text-green-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-50 mb-2">
              隱私優先
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              您的查詢會經過安全處理且不會被儲存
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
