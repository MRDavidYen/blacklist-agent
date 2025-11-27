import type {
  MessageContent,
  AIMessageChunk,
  StreamMessage,
  AgentState,
  StageId,
} from "../types/stream";

export const extractContentText = (
  content: MessageContent | AIMessageChunk | unknown
): string => {
  if (content === null || content === undefined) return "";
  if (typeof content === "string") return content;

  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (typeof part?.text === "string") return part.text;
        if (typeof part?.value === "string") return part.value;
        return "";
      })
      .filter(Boolean)
      .join("");
  }

  if (typeof content === "object") {
    if ("text" in content && typeof content.text === "string") return content.text;
    if ("value" in content && typeof content.value === "string") return content.value;
  }

  try {
    return JSON.stringify(content);
  } catch {
    return String(content);
  }
};

const isAgentStateUpdate = (
  payload: StreamMessage["message"]
): payload is Record<StageId, AgentState> => {
  if (!payload || typeof payload !== "object") return false;
  // Check if it's a stage-keyed object (updates mode)
  const keys = Object.keys(payload);
  return keys.some((key) =>
    ["init_crawl", "deep_crawl", "judge", "summary"].includes(key)
  );
};

export const formatStreamLogMessage = (
  payload: StreamMessage["message"]
): string => {
  if (!payload) return "";
  if (typeof payload === "string") return payload;

  // Handle updates mode (Record<StageId, AgentState>)
  if (isAgentStateUpdate(payload)) {
    const entries = Object.entries(payload);
    return entries
      .map(([stage, state]) => {
        const parts = [
          `Stage: ${stage}`,
          state.url && `URL: ${state.url}`,
          state.depth !== undefined && `Depth: ${state.depth}`,
          state.total_score !== undefined && `Score: ${state.total_score}`,
          state.is_finish && "✓ Finished",
        ].filter(Boolean);
        return parts.join(" | ");
      })
      .join("\n");
  }

  if ("chunk" in payload && payload.chunk) {
    const chunk = payload.chunk;
    const senderRaw = chunk?.role || chunk?.name || chunk?.type || "Message";
    const sender =
      typeof senderRaw === "string"
        ? senderRaw.replace("MessageChunk", "")
        : "Message";
    const contentText = extractContentText(chunk?.content ?? chunk);
    const node =
      "info" in payload && payload.info?.langgraph_node ||
      "info" in payload && payload.info?.langgraph_path?.slice?.(-1)?.[0];
    const provider =
      chunk?.response_metadata?.model_provider ||
      ("info" in payload && payload.info?.ls_model_name);
    const meta = [node, provider].filter(Boolean).join(" • ");
    const prefix = meta ? `${sender} (${meta})` : sender;
    return `${prefix}: ${contentText || "(no content)"}`;
  }

  if ("content" in payload && payload.content) {
    const contentText = extractContentText(payload.content);
    const sender = "type" in payload && payload.type || "Message";
    return `${sender}: ${contentText}`;
  }

  if ("message" in payload && payload.message) {
    if (typeof payload.message === "string") {
      return payload.message;
    }
    // For nested message objects, try to extract content
    if (typeof payload.message === "object") {
      return formatStreamLogMessage(payload.message as StreamMessage["message"]);
    }
  }

  try {
    return JSON.stringify(payload);
  } catch {
    return String(payload);
  }
};
