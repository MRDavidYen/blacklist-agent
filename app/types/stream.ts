export type JudgementType = "BLACKLIST" | "NEUTRAL" | "SAFE";
export type StageId = "init_crawl" | "deep_crawl" | "judge" | "summary";

export type MessageContentPart = string | { text?: string; value?: string };
export type MessageContent = MessageContentPart | MessageContentPart[];

export type LangGraphInfo = {
  langgraph_step?: number;
  langgraph_node?: string;
  langgraph_triggers?: string[];
  langgraph_path?: string[];
  langgraph_checkpoint_ns?: string;
  checkpoint_ns?: string;
  ls_provider?: string;
  ls_model_name?: string;
  ls_model_type?: string;
  ls_temperature?: number | null;
};

export type AIMessageChunk = {
  type?: string;
  id?: string;
  content?: MessageContent;
  response_metadata?: { model_provider?: string };
  role?: string;
  name?: string;
};

export type JudgePageInfo = {
  status_code?: number;
  content_type?: string;
  page_title?: string;
  body_html_markdown?: string;
  screenshot_base64?: string;
  links?: string[];
};

export type RelatedJudgement = {
  url: string;
  judgement: JudgementType;
  score: number;
  reason?: string;
  keywords?: string[];
  is_judged?: boolean;
  judgement_result?: JudgementType;
  judge_page_info?: JudgePageInfo;
  illegal_keywords?: string[];
};

export type AgentState = {
  url?: string;
  target_url?: string;
  related_urls?: string[];
  related_judgement?: Record<string, RelatedJudgement>;
  total_score?: number;
  is_finish?: boolean;
  depth?: number;
  final_judgement?: JudgementType | null;
  summary?: string | null;
  [key: string]: unknown;
};

export type StreamMessage = {
  stream_mode: "custom" | "messages" | "updates" | "error" | "end";
  message:
    | {
        chunk?: AIMessageChunk;
        info?: LangGraphInfo;
        message?: string | AIMessageChunk | Record<string, unknown>;
        content?: MessageContent;
        error?: string;
        related_judgement?: Record<string, unknown>;
        depth?: number;
        current_stage?: StageId;
        current_node?: StageId;
        last_node?: StageId;
        stage?: StageId;
        [key: string]: unknown;
      }
    | Record<StageId, AgentState>
    | null;
};
