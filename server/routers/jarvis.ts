import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  meteredTextProcedure,
  meteredVoiceProcedure,
  router,
  speechProcedure,
} from "../procedures";
import { transcribeAudio } from "../_core/voiceTranscription";
import { invokeLLM } from "../_core/llm";
import { invokeGemini } from "../_core/gemini";
import { invokeClaude } from "../_core/claude";
import { synthesizeSpeech } from "../_core/textToSpeech";
import {
  extractSources,
  loadAssistantNews,
  type AssistantStory,
} from "../assistantNews";
import { buildLiveJarvisSystemPrompt } from "../jarvisPrompt";
import {
  DEFAULT_LIVE_VOICE,
  LIVE_VOICE_IDS,
  MAX_SPEECH_CHARS,
} from "@shared/voices";

/**
 * Upload ceiling for a voice question. A spoken question is seconds long; at
 * Opus bitrates 4 MB is minutes of audio, so this is generous while keeping a
 * single anonymous request from allocating a large buffer.
 */
const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
/** Base64 inflates by 4/3, plus padding. Checked before we decode. */
const MAX_AUDIO_BASE64_CHARS = Math.ceil((MAX_AUDIO_BYTES * 4) / 3) + 4;

const modelChoice = z.enum(["gpt", "gemini", "claude"]);
type ModelChoice = z.infer<typeof modelChoice>;

/** Route the question to the selected provider. */
async function invokeModel(
  model: ModelChoice,
  question: string,
  stories: AssistantStory[]
) {
  const messages = [
    {
      role: "system" as const,
      content: await buildLiveJarvisSystemPrompt(stories),
    },
    { role: "user" as const, content: question },
  ];

  if (model === "gemini") return invokeGemini({ messages });
  if (model === "claude") return invokeClaude({ messages });
  return invokeLLM({ messages });
}

function readReply(response: {
  choices?: { message?: { content?: unknown } }[];
}): string {
  const content = response.choices?.[0]?.message?.content;
  if (typeof content === "string" && content.trim()) return content;
  if (content != null && typeof content !== "string")
    return JSON.stringify(content);
  return "I apologize, but I couldn't process your request at this time.";
}

export const jarvisRouter = router({
  askText: meteredTextProcedure
    .input(
      z.object({
        question: z.string().trim().min(1).max(1000),
        model: modelChoice.default("gemini"),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const stories = await loadAssistantNews();
        const llmResponse = await invokeModel(
          input.model,
          input.question,
          stories
        );
        const { text, sources } = extractSources(
          readReply(llmResponse),
          stories
        );
        return { success: true, response: text, sources };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error ? error.message : "Query processing failed",
          cause: error,
        });
      }
    }),

  /**
   * Turns a spoken question into text. The page then sends the text to
   * `askText`, so the visitor sees what was heard while the answer is written.
   */
  transcribeVoice: meteredVoiceProcedure
    .input(
      z.object({
        // Bound the string before decoding so an oversized payload is rejected
        // without ever materialising as a Buffer.
        audioBase64: z.string().min(1).max(MAX_AUDIO_BASE64_CHARS),
        mimeType: z
          .enum(["audio/webm", "audio/mp4", "audio/mpeg", "audio/ogg"])
          .default("audio/webm"),
      })
    )
    .mutation(async ({ input }) => {
      const audio = Buffer.from(input.audioBase64, "base64");

      if (audio.length === 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Audio payload is empty or not valid base64.",
        });
      }

      if (audio.length > MAX_AUDIO_BYTES) {
        throw new TRPCError({
          code: "PAYLOAD_TOO_LARGE",
          message: `Audio too large: ${(audio.length / 1024 / 1024).toFixed(1)}MB (max ${MAX_AUDIO_BYTES / 1024 / 1024}MB)`,
        });
      }

      const transcription = await transcribeAudio({
        audio,
        mimeType: input.mimeType,
        prompt:
          "Transcribe the user question about AI, singularity, technology, compute, robotics, or fusion energy.",
      });

      if ("error" in transcription) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: transcription.error,
          cause: transcription,
        });
      }

      // Empty when nobody spoke; the page asks the visitor to try again.
      return {
        text: transcription.text.trim(),
        language: transcription.language,
      };
    }),

  /** Reads part of an answer aloud. The page falls back to the browser. */
  speak: speechProcedure
    .input(
      z.object({
        text: z.string().trim().min(1).max(MAX_SPEECH_CHARS),
        language: z.string().regex(/^[a-z]{2}-[A-Z]{2}$/),
        voice: z.enum(LIVE_VOICE_IDS).default(DEFAULT_LIVE_VOICE),
      })
    )
    .mutation(async ({ input }) => {
      try {
        return { mp3Base64: await synthesizeSpeech(input) };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "The answer could not be read aloud.",
          cause: error,
        });
      }
    }),
});
