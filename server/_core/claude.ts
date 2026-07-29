import { ENV } from "./env";
import type {
  InvokeParams,
  InvokeResult,
  Message,
  MessageContent,
  TextContent,
  ImageContent,
  FileContent,
} from "./llm";

const ensureArray = (
  value: MessageContent | MessageContent[]
): MessageContent[] => (Array.isArray(value) ? value : [value]);

const normalizeContentPart = (
  part: MessageContent
): TextContent | ImageContent | FileContent => {
  if (typeof part === "string") {
    return { type: "text", text: part };
  }

  if (part.type === "text") {
    return part;
  }

  if (part.type === "image_url") {
    return part;
  }

  if (part.type === "file_url") {
    return part;
  }

  throw new Error("Unsupported message content part");
};

const normalizeMessage = (message: Message) => {
  const { role, name, tool_call_id } = message;

  if (role === "tool" || role === "function") {
    const content = ensureArray(message.content)
      .map(part => (typeof part === "string" ? part : JSON.stringify(part)))
      .join("\n");

    return {
      role,
      name,
      tool_call_id,
      content,
    };
  }

  const contentParts = ensureArray(message.content).map(normalizeContentPart);

  // If there's only text content, collapse to a single string for compatibility
  if (contentParts.length === 1 && contentParts[0].type === "text") {
    return {
      role,
      name,
      content: contentParts[0].text,
    };
  }

  return {
    role,
    name,
    content: contentParts,
  };
};

const resolveClaudeApiUrl = () =>
  ENV.forgeApiUrl && ENV.forgeApiUrl.trim().length > 0
    ? `${ENV.forgeApiUrl.replace(/\/$/, "")}/v1/chat/completions`
    : "https://forge.manus.im/v1/chat/completions";

const assertApiKey = () => {
  if (!ENV.forgeApiKey) {
    throw new Error("FORGE_API_KEY is not configured");
  }
};

/**
 * Invoke Claude 3.5 Sonnet model via Manus Forge API
 * Uses claude-3-5-sonnet-20241022 for optimal performance
 */
export async function invokeClaude(
  params: InvokeParams
): Promise<InvokeResult> {
  assertApiKey();

  const { messages } = params;

  const payload: Record<string, unknown> = {
    model: "claude-3-5-sonnet-20241022", // Claude 3.5 Sonnet (latest)
    messages: messages.map(normalizeMessage),
    max_tokens: 8192, // Claude 3.5 Sonnet supports up to 8K output
    temperature: 0.7,
  };

  const response = await fetch(resolveClaudeApiUrl(), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${ENV.forgeApiKey}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Claude invoke failed: ${response.status} ${response.statusText} – ${errorText}`
    );
  }

  return (await response.json()) as InvokeResult;
}
