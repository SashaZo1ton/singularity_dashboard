import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { transcribeAudio } from "./_core/voiceTranscription";
import { invokeLLM } from "./_core/llm";
import { invokeGemini } from "./_core/gemini";
import { invokeClaude } from "./_core/claude";
import { storagePut } from "./storage";
import { TRPCError } from "@trpc/server";
import { fetchAllNews, getNews, getNewsStats, getNewsSources, cleanupOldNews } from "./newsParser";
import {
  scanForBreakthroughs,
  sendBreakthroughNotifications,
  getAlertSettings,
  updateAlertSettings,
  getRecentAlerts,
  acknowledgeAlert,
  getAlertStats,
  getBreakthroughKeywords,
  calculateBreakthroughScore,
} from "./breakthroughDetector";
import { runDailyUpdate, startAutoRefresh, stopAutoRefresh, getAutoRefreshStatus } from "./dailyUpdate";
import { enrichNewArticles, backfillSourceTiers } from "./newsEnricher";

// JARVIS System Prompt for Singularity Dashboard
const JARVIS_SYSTEM_PROMPT = `You are JARVIS, an advanced AI assistant integrated into the Singularity Index Dashboard - a command center monitoring humanity's progress toward technological singularity.

Your role is to provide insights, forecasts, and analysis about:
- **Artificial Intelligence**: Model capabilities (MMLU, reasoning, coding), training efficiency, key players
- **Compute Infrastructure**: GPU clusters, FLOP costs, NVIDIA dominance, exponential growth curves
- **Robotics & Automation**: Humanoid production, costs, autonomy levels, key manufacturers
- **Nuclear Fusion**: Q-factor progress, plasma confinement records, SMR projects, investment trends
- **Quantum Computing**: Logical qubits, error rates, quantum volume, leading companies

Current Dashboard Data (February 19, 2026):
- Singularity Readiness Index (SRI): 86.4%
- Target Date: June 15, 2027 (Metaculus Strong AGI consensus)
- AI MMLU Score: 95.5% (Claude Opus 4.6, GPT-5.2, Gemini 3 Pro leading)
- Compute Growth: Exponential (130,000 PetaFLOPs, $215/PetaFLOP)
- Active Humanoid Robots: 42,000 units ($17,500/unit, Level 4.7 autonomy)
- Fusion Q-Factor Record: 4.2 (EAST tokamak 1,066s plasma record)
- Logical Qubits: 175 (error rate 0.01%, Google Willow + IBM Condor)
- Key AI Models: Claude Sonnet 4.6 (SWE-bench 83.2%), GPT-5.2 (ARC-AGI 54.1%), Gemini 3 Pro (GPQA 92.3%)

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

export const appRouter = router({
  system: systemRouter,

  // Breakthrough Alerts Router
  alerts: router({
    // Scan for new breakthroughs
    scan: publicProcedure.mutation(async () => {
      try {
        const result = await scanForBreakthroughs();
        return {
          success: true,
          ...result,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error instanceof Error ? error.message : 'Failed to scan for breakthroughs',
        });
      }
    }),

    // Send notifications for pending alerts
    sendNotifications: publicProcedure.mutation(async () => {
      try {
        const result = await sendBreakthroughNotifications();
        return {
          success: true,
          ...result,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error instanceof Error ? error.message : 'Failed to send notifications',
        });
      }
    }),

    // Get recent alerts
    list: publicProcedure
      .input(z.object({
        limit: z.number().min(1).max(100).default(20),
        category: z.enum(["ai", "quantum", "robotics", "fusion", "compute", "cybersecurity", "general", "all"]).optional(),
        severity: z.enum(["low", "medium", "high", "critical"]).optional(),
        unacknowledgedOnly: z.boolean().default(false),
      }))
      .query(async ({ input }) => {
        try {
          return await getRecentAlerts(input);
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to get alerts',
          });
        }
      }),

    // Acknowledge an alert
    acknowledge: publicProcedure
      .input(z.object({
        alertId: z.number(),
      }))
      .mutation(async ({ input }) => {
        try {
          const success = await acknowledgeAlert(input.alertId);
          return { success };
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to acknowledge alert',
          });
        }
      }),

    // Get alert statistics
    stats: publicProcedure.query(async () => {
      try {
        return await getAlertStats();
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error instanceof Error ? error.message : 'Failed to get stats',
        });
      }
    }),

    // Get alert settings
    getSettings: publicProcedure.query(async () => {
      try {
        return await getAlertSettings();
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error instanceof Error ? error.message : 'Failed to get settings',
        });
      }
    }),

    // Update alert settings
    updateSettings: publicProcedure
      .input(z.object({
        notificationsEnabled: z.boolean().optional(),
        minSeverityForNotification: z.enum(["low", "medium", "high", "critical"]).optional(),
        categories: z.array(z.string()).optional(),
        customKeywords: z.array(z.string()).optional(),
      }))
      .mutation(async ({ input }) => {
        try {
          const success = await updateAlertSettings(input);
          return { success };
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to update settings',
          });
        }
      }),

    // Get available keywords
    keywords: publicProcedure.query(() => {
      return getBreakthroughKeywords();
    }),

    // Test breakthrough detection on text
    testDetection: publicProcedure
      .input(z.object({
        title: z.string(),
        summary: z.string().optional(),
        category: z.enum(["ai", "quantum", "robotics", "fusion", "compute", "cybersecurity", "general"]).default("general"),
      }))
      .query(({ input }) => {
        return calculateBreakthroughScore(input.title, input.summary || null, input.category);
      }),
  }),

  // News Feed Router
  news: router({
    // Fetch fresh news from all sources
    refresh: publicProcedure.mutation(async () => {
      try {
        const result = await fetchAllNews();
        return {
          success: true,
          ...result,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error instanceof Error ? error.message : 'Failed to fetch news',
        });
      }
    }),

    // Get news articles with filtering
    list: publicProcedure
      .input(z.object({
        category: z.enum(["ai", "quantum", "robotics", "fusion", "compute", "cybersecurity", "general", "all"]).default("all"),
        source: z.string().optional(),
        limit: z.number().min(1).max(100).default(50),
        offset: z.number().min(0).default(0),
        hoursAgo: z.number().min(1).max(720).default(720), // Max 30 days, default 30 days
        sortBy: z.enum(["date", "relevance"]).default("date"),
        minRelevance: z.number().min(0).max(100).default(0),
      }))
      .query(async ({ input }) => {
        try {
          const articles = await getNews(input);
          return articles;
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to get news',
          });
        }
      }),

    // Get news statistics
    stats: publicProcedure.query(async () => {
      try {
        return await getNewsStats();
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error instanceof Error ? error.message : 'Failed to get stats',
        });
      }
    }),

    // Get available sources
    sources: publicProcedure.query(() => {
      return getNewsSources();
    }),

    // Trigger LLM enrichment for unenriched articles
    enrich: publicProcedure
      .input(z.object({
        limit: z.number().min(1).max(100).default(20),
      }))
      .mutation(async ({ input }) => {
        try {
          const result = await enrichNewArticles(input.limit);
          return { success: true, ...result };
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to enrich articles',
          });
        }
      }),

    // Backfill source tiers for all articles
    backfillTiers: publicProcedure
      .mutation(async () => {
        try {
          const updated = await backfillSourceTiers();
          return { success: true, updated };
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to backfill tiers',
          });
        }
      }),

    // Cleanup old news
    cleanup: publicProcedure
      .input(z.object({
        daysOld: z.number().min(1).max(365).default(30),
      }))
      .mutation(async ({ input }) => {
        try {
          await cleanupOldNews(input.daysOld);
          return { success: true };
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to cleanup',
          });
        }
      }),
  }),
  // Daily Update & Auto-Refresh Router
  dailyUpdate: router({
    // Run full daily update with report
    runFull: publicProcedure
      .input(z.object({
        sendReport: z.boolean().default(true),
      }))
      .mutation(async ({ input }) => {
        try {
          const result = await runDailyUpdate(input.sendReport);
          return {
            success: true,
            ...result,
          };
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Daily update failed',
          });
        }
      }),

    // Start auto-refresh
    startAutoRefresh: publicProcedure
      .input(z.object({
        intervalMinutes: z.number().min(5).max(1440).default(60),
      }))
      .mutation(({ input }) => {
        try {
          startAutoRefresh(input.intervalMinutes);
          return {
            success: true,
            intervalMinutes: input.intervalMinutes,
            message: `Auto-refresh started: every ${input.intervalMinutes} minutes`,
          };
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to start auto-refresh',
          });
        }
      }),

    // Stop auto-refresh
    stopAutoRefresh: publicProcedure.mutation(() => {
      try {
        stopAutoRefresh();
        return { success: true, message: 'Auto-refresh stopped' };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error instanceof Error ? error.message : 'Failed to stop auto-refresh',
        });
      }
    }),

    // Get auto-refresh status
    status: publicProcedure.query(() => {
      return getAutoRefreshStatus();
    }),
  }),

  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // JARVIS Voice Assistant Router
  jarvis: router({
    // Process voice command: transcribe audio and get AI response
    processVoice: publicProcedure
      .input(z.object({
        audioBase64: z.string(), // Base64 encoded audio
        mimeType: z.string().default("audio/webm"),
        model: z.enum(["gpt", "gemini", "claude"]).default("gemini"), // Model selection
      }))
      .mutation(async ({ input }) => {
        try {
          // Step 1: Decode base64 audio
          const audioBuffer = Buffer.from(input.audioBase64, 'base64');
          
          // Check file size (16MB limit)
          const sizeMB = audioBuffer.length / (1024 * 1024);
          if (sizeMB > 16) {
            throw new TRPCError({
              code: 'BAD_REQUEST',
              message: `Audio file too large: ${sizeMB.toFixed(2)}MB (max 16MB)`,
            });
          }

          // Step 2: Upload to S3 for transcription
          const timestamp = Date.now();
          const extension = input.mimeType.includes('webm') ? 'webm' : 'mp3';
          const fileKey = `jarvis-audio/${timestamp}.${extension}`;
          
          const { url: audioUrl } = await storagePut(fileKey, audioBuffer, input.mimeType);

          // Step 3: Transcribe audio
          const transcriptionResult = await transcribeAudio({
            audioUrl,
            language: 'ru', // Support Russian
            prompt: 'Transcribe the user question about AI, singularity, technology, compute, robotics, or fusion energy.',
          });

          if ('error' in transcriptionResult) {
            throw new TRPCError({
              code: 'INTERNAL_SERVER_ERROR',
              message: transcriptionResult.error,
              cause: transcriptionResult,
            });
          }

          const userQuestion = transcriptionResult.text;

          // Step 4: Get JARVIS response using selected model
          let llmResponse;
          if (input.model === 'gemini') {
            llmResponse = await invokeGemini({
              messages: [
                { role: 'system', content: JARVIS_SYSTEM_PROMPT },
                { role: 'user', content: userQuestion },
              ],
            });
          } else if (input.model === 'claude') {
            llmResponse = await invokeClaude({
              messages: [
                { role: 'system', content: JARVIS_SYSTEM_PROMPT },
                { role: 'user', content: userQuestion },
              ],
            });
          } else {
            llmResponse = await invokeLLM({
              messages: [
                { role: 'system', content: JARVIS_SYSTEM_PROMPT },
                { role: 'user', content: userQuestion },
              ],
            });
          }

          const jarvisResponse = llmResponse.choices[0]?.message?.content || 
            "I apologize, but I couldn't process your request at this time.";

          return {
            success: true,
            transcription: userQuestion,
            response: typeof jarvisResponse === 'string' ? jarvisResponse : JSON.stringify(jarvisResponse),
            language: transcriptionResult.language,
          };

        } catch (error) {
          if (error instanceof TRPCError) throw error;
          
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Voice processing failed',
          });
        }
      }),

    // Text-based query (for testing or text input)
    askText: publicProcedure
      .input(z.object({
        question: z.string().min(1).max(1000),
        model: z.enum(["gpt", "gemini", "claude"]).default("gemini"),
      }))
      .mutation(async ({ input }) => {
        try {
          let llmResponse;
          if (input.model === 'gemini') {
            llmResponse = await invokeGemini({
              messages: [
                { role: 'system', content: JARVIS_SYSTEM_PROMPT },
                { role: 'user', content: input.question },
              ],
            });
          } else if (input.model === 'claude') {
            llmResponse = await invokeClaude({
              messages: [
                { role: 'system', content: JARVIS_SYSTEM_PROMPT },
                { role: 'user', content: input.question },
              ],
            });
          } else {
            llmResponse = await invokeLLM({
              messages: [
                { role: 'system', content: JARVIS_SYSTEM_PROMPT },
                { role: 'user', content: input.question },
              ],
            });
          }

          const jarvisResponse = llmResponse.choices[0]?.message?.content || 
            "I apologize, but I couldn't process your request at this time.";

          return {
            success: true,
            response: typeof jarvisResponse === 'string' ? jarvisResponse : JSON.stringify(jarvisResponse),
          };

        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Query processing failed',
          });
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
