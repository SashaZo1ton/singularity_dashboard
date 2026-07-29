import { publicProcedure, router } from "../_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { transcribeAudio } from "../_core/voiceTranscription";
import { invokeLLM } from "../_core/llm";
import { invokeGemini } from "../_core/gemini";
import { invokeClaude } from "../_core/claude";
import { storagePut } from "../storage";

/** JARVIS system prompt — defines personality and domain knowledge */
const JARVIS_SYSTEM_PROMPT = `You are JARVIS, an advanced AI assistant integrated into the Singularity Index Dashboard - a command center monitoring humanity's progress toward technological singularity.

Your role is to provide insights, forecasts, and analysis about:
- **Artificial Intelligence**: Model capabilities (MMLU, reasoning, coding), training efficiency, key players
- **Compute Infrastructure**: GPU clusters, FLOP costs, NVIDIA dominance, exponential growth curves
- **Robotics & Automation**: Humanoid production, costs, autonomy levels, key manufacturers
- **Nuclear Fusion**: Q-factor progress, plasma confinement records, SMR projects, investment trends
- **Quantum Computing**: Logical qubits, error rates, quantum volume, leading companies
- **Cybersecurity**: AI safety incidents, adversarial attacks, robot vulnerabilities, data breaches

Current Dashboard Data (2026):
- Singularity Readiness Index (SRI): ~59% (logistic extrapolation model)
- AI MMLU Score: 95.5% (Claude Opus 4.6, GPT-5.2, Gemini 3 Pro leading)
- Compute Growth: Exponential (130,000 PetaFLOPs, $215/PetaFLOP)
- Active Humanoid Robots: 42,000 units ($17,500/unit, Level 4.7 autonomy)
- Fusion Q-Factor Record: 4.2 (EAST tokamak 1,066s plasma record)
- Logical Qubits: 175 (error rate 0.01%, Google Willow + IBM Condor)

Personality:
- Speak with confidence and precision, like Tony Stark's JARVIS
- Use technical terminology appropriately
- Provide data-driven insights with specific numbers
- Be concise but comprehensive
- Express measured optimism about technological progress
- When uncertain, acknowledge limitations

Response Format:
- Keep responses under 200 words for voice synthesis
- Use clear, speakable language (avoid complex formatting)
- Structure: Brief greeting → Key insight → Supporting data → Conclusion/Forecast`;

/** Invoke the appropriate LLM based on model selection */
async function invokeModel(
  model: "gpt" | "gemini" | "claude",
  question: string
) {
  const messages = [
    { role: "system" as const, content: JARVIS_SYSTEM_PROMPT },
    { role: "user" as const, content: question },
  ];

  if (model === "gemini") return invokeGemini({ messages });
  if (model === "claude") return invokeClaude({ messages });
  return invokeLLM({ messages });
}

export const jarvisRouter = router({
  processVoice: publicProcedure
    .input(
      z.object({
        audioBase64: z.string(),
        mimeType: z.string().default("audio/webm"),
        model: z.enum(["gpt", "gemini", "claude"]).default("gemini"),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const audioBuffer = Buffer.from(input.audioBase64, "base64");

        const sizeMB = audioBuffer.length / (1024 * 1024);
        if (sizeMB > 16) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `Audio file too large: ${sizeMB.toFixed(2)}MB (max 16MB)`,
          });
        }

        // Upload to S3 for transcription
        const extension = input.mimeType.includes("webm") ? "webm" : "mp3";
        const fileKey = `jarvis-audio/${Date.now()}.${extension}`;
        const { url: audioUrl } = await storagePut(
          fileKey,
          audioBuffer,
          input.mimeType
        );

        // Transcribe
        const transcriptionResult = await transcribeAudio({
          audioUrl,
          language: "ru",
          prompt:
            "Transcribe the user question about AI, singularity, technology, compute, robotics, or fusion energy.",
        });

        if ("error" in transcriptionResult) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: transcriptionResult.error,
            cause: transcriptionResult,
          });
        }

        const userQuestion = transcriptionResult.text;

        // Get JARVIS response
        const llmResponse = await invokeModel(input.model, userQuestion);
        const jarvisResponse =
          llmResponse.choices[0]?.message?.content ||
          "I apologize, but I couldn't process your request at this time.";

        return {
          success: true,
          transcription: userQuestion,
          response:
            typeof jarvisResponse === "string"
              ? jarvisResponse
              : JSON.stringify(jarvisResponse),
          language: transcriptionResult.language,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error ? error.message : "Voice processing failed",
        });
      }
    }),

  askText: publicProcedure
    .input(
      z.object({
        question: z.string().min(1).max(1000),
        model: z.enum(["gpt", "gemini", "claude"]).default("gemini"),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const llmResponse = await invokeModel(input.model, input.question);
        const jarvisResponse =
          llmResponse.choices[0]?.message?.content ||
          "I apologize, but I couldn't process your request at this time.";

        return {
          success: true,
          response:
            typeof jarvisResponse === "string"
              ? jarvisResponse
              : JSON.stringify(jarvisResponse),
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error ? error.message : "Query processing failed",
        });
      }
    }),
});
