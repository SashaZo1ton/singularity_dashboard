import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  meteredTextProcedure,
  meteredVoiceProcedure,
  router,
} from "../procedures";
import { transcribeAudio } from "../_core/voiceTranscription";
import { invokeLLM } from "../_core/llm";
import { invokeGemini } from "../_core/gemini";
import { invokeClaude } from "../_core/claude";
import { storagePut } from "../storage";
import { buildLiveJarvisSystemPrompt } from "../jarvisPrompt";

/**
 * Upload ceiling for a voice question. A spoken question is seconds long; at
 * Opus bitrates 4 MB is minutes of audio, so this is generous while keeping a
 * single anonymous request from allocating a large buffer or filling storage.
 */
const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
/** Base64 inflates by 4/3, plus padding. Checked before we decode. */
const MAX_AUDIO_BASE64_CHARS = Math.ceil((MAX_AUDIO_BYTES * 4) / 3) + 4;

const modelChoice = z.enum(["gpt", "gemini", "claude"]);
type ModelChoice = z.infer<typeof modelChoice>;

/** Route the question to the selected provider. */
async function invokeModel(model: ModelChoice, question: string) {
  const messages = [
    { role: "system" as const, content: await buildLiveJarvisSystemPrompt() },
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
        const llmResponse = await invokeModel(input.model, input.question);
        return { success: true, response: readReply(llmResponse) };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error ? error.message : "Query processing failed",
          cause: error,
        });
      }
    }),

  processVoice: meteredVoiceProcedure
    .input(
      z.object({
        // Bound the string before decoding so an oversized payload is rejected
        // without ever materialising as a Buffer.
        audioBase64: z.string().min(1).max(MAX_AUDIO_BASE64_CHARS),
        mimeType: z
          .enum(["audio/webm", "audio/mp4", "audio/mpeg", "audio/ogg"])
          .default("audio/webm"),
        model: modelChoice.default("gemini"),
      })
    )
    .mutation(async ({ input }) => {
      const audioBuffer = Buffer.from(input.audioBase64, "base64");

      if (audioBuffer.length === 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Audio payload is empty or not valid base64.",
        });
      }

      if (audioBuffer.length > MAX_AUDIO_BYTES) {
        throw new TRPCError({
          code: "PAYLOAD_TOO_LARGE",
          message: `Audio too large: ${(audioBuffer.length / 1024 / 1024).toFixed(1)}MB (max ${MAX_AUDIO_BYTES / 1024 / 1024}MB)`,
        });
      }

      try {
        const extension = input.mimeType.includes("webm") ? "webm" : "mp3";
        const fileKey = `jarvis-audio/${Date.now()}.${extension}`;
        const { url: audioUrl } = await storagePut(
          fileKey,
          audioBuffer,
          input.mimeType
        );

        const transcription = await transcribeAudio({
          audioUrl,
          language: "ru",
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

        const llmResponse = await invokeModel(input.model, transcription.text);

        return {
          success: true,
          transcription: transcription.text,
          response: readReply(llmResponse),
          language: transcription.language,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error ? error.message : "Voice processing failed",
          cause: error,
        });
      }
    }),
});
