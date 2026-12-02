import { ChatAnthropic } from '@langchain/anthropic';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import type { BaseMessage } from '@langchain/core/messages';
import type { z } from 'zod';

export type LlmRole = 'writer' | 'reviewer' | 'runtime';
export type ProviderName = 'anthropic' | 'google';

export interface StructuredCallResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  inputTokens: number;
  outputTokens: number;
  estCostUsd: number;
  provider: ProviderName;
  model: string;
}

const PRICE_PER_1M_TOKENS: Record<string, { in: number; out: number }> = {
  'claude-opus-4-5': { in: 15, out: 75 },
  'claude-opus-5-5': { in: 15, out: 75 },
  'claude-sonnet-4-5': { in: 3, out: 15 },
  'claude-sonnet-5-5': { in: 3, out: 15 },
  'claude-haiku-4-5': { in: 0.8, out: 4 },
  'claude-haiku-5-5': { in: 0.8, out: 4 },
  'gemini-2.5-pro': { in: 1.25, out: 10 },
  'gemini-2.5-flash': { in: 0.15, out: 0.6 },
  'gemini-3.5-flash-lite': { in: 0.1, out: 0.4 },
  'gemini-3.1-flash-lite': { in: 0.1, out: 0.4 },
  'gemini-flash-lite-latest': { in: 0.1, out: 0.4 },
};

export function estimateCostUsd(
  model: string,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = PRICE_PER_1M_TOKENS[model] ?? { in: 3, out: 15 };
  return (
    (inputTokens / 1_000_000) * pricing.in +
    (outputTokens / 1_000_000) * pricing.out
  );
}

export function resolveModelConfig(role: LlmRole): {
  provider: ProviderName;
  model: string;
} {
  if (role === 'writer') {
    return {
      provider: (process.env.WRITER_PROVIDER as ProviderName) || 'anthropic',
      model: process.env.WRITER_MODEL || 'claude-opus-4-5',
    };
  }
  if (role === 'reviewer') {
    return {
      provider: (process.env.REVIEWER_PROVIDER as ProviderName) || 'google',
      model: process.env.REVIEWER_MODEL || 'gemini-2.5-pro',
    };
  }
  const explicitRuntimeProvider = process.env.RUNTIME_PROVIDER as
    | ProviderName
    | undefined;
  const inferredRuntimeProvider: ProviderName =
    explicitRuntimeProvider ||
    (process.env.GOOGLE_API_KEY?.trim() && !process.env.ANTHROPIC_API_KEY?.trim()
      ? 'google'
      : 'anthropic');

  return {
    provider: inferredRuntimeProvider,
    model:
      process.env.RUNTIME_MODEL ||
      (inferredRuntimeProvider === 'google'
        ? 'gemini-3.5-flash-lite'
        : 'claude-haiku-4-5'),
  };
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /\b(429|500|502|503|504|rate.?limit|overloaded|timeout)\b/i.test(msg);
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateStructured<T>(
  role: LlmRole,
  zodSchema: z.ZodType<T>,
  messages: BaseMessage[]
): Promise<StructuredCallResult<T>> {
  const { provider, model } = resolveModelConfig(role);

  const maxRetries = 4;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      if (provider === 'anthropic') {
        if (!process.env.ANTHROPIC_API_KEY) {
          throw new Error('ANTHROPIC_API_KEY is not configured');
        }

        const isModernOpusOrSonnet = /claude-(opus|sonnet)-(4|5)/i.test(model);
        const client = new ChatAnthropic({
          model,
          maxTokens: role === 'writer' ? 8192 : 4096,
          ...(isModernOpusOrSonnet && role === 'writer'
            ? {
                thinking: { type: 'enabled' as const, budget_tokens: 4096 },
              }
            : {}),
          ...(!isModernOpusOrSonnet ? { temperature: 0.2 } : {}),
        });

        const runnable = client.withStructuredOutput(zodSchema, {
          method: 'jsonSchema',
          includeRaw: true,
        });

        const response = (await runnable.invoke(messages)) as {
          raw: {
            usage_metadata?: { input_tokens?: number; output_tokens?: number };
            response_metadata?: { stop_reason?: string };
          };
          parsed: T;
        };

        const stopReason = response.raw?.response_metadata?.stop_reason;
        if (stopReason === 'max_tokens' || stopReason === 'refusal') {
          return {
            ok: false,
            error: `Model stopped with stop_reason=${stopReason}`,
            inputTokens: response.raw?.usage_metadata?.input_tokens ?? 0,
            outputTokens: response.raw?.usage_metadata?.output_tokens ?? 0,
            estCostUsd: estimateCostUsd(
              model,
              response.raw?.usage_metadata?.input_tokens ?? 0,
              response.raw?.usage_metadata?.output_tokens ?? 0
            ),
            provider,
            model,
          };
        }

        const parsed = zodSchema.parse(response.parsed);
        const inputTokens = response.raw?.usage_metadata?.input_tokens ?? 0;
        const outputTokens = response.raw?.usage_metadata?.output_tokens ?? 0;

        return {
          ok: true,
          data: parsed,
          inputTokens,
          outputTokens,
          estCostUsd: estimateCostUsd(model, inputTokens, outputTokens),
          provider,
          model,
        };
      }

      if (!process.env.GOOGLE_API_KEY) {
        throw new Error('GOOGLE_API_KEY is not configured');
      }

      const client = new ChatGoogleGenerativeAI({
        model,
        apiKey: process.env.GOOGLE_API_KEY,
        temperature: role === 'reviewer' ? 0.1 : 0.2,
      });

      const runnable = client.withStructuredOutput(zodSchema, {
        includeRaw: true,
      });

      const response = (await runnable.invoke(messages)) as {
        raw: {
          usage_metadata?: { input_tokens?: number; output_tokens?: number };
        };
        parsed: T;
      };

      const parsed = zodSchema.parse(response.parsed);
      const inputTokens = response.raw?.usage_metadata?.input_tokens ?? 0;
      const outputTokens = response.raw?.usage_metadata?.output_tokens ?? 0;

      return {
        ok: true,
        data: parsed,
        inputTokens,
        outputTokens,
        estCostUsd: estimateCostUsd(model, inputTokens, outputTokens),
        provider,
        model,
      };
    } catch (err) {
      if (attempt < maxRetries && isTransientError(err)) {
        const delayMs = Math.min(30_000, 1000 * 2 ** attempt);
        await sleep(delayMs);
        continue;
      }
      const message = err instanceof Error ? err.message : String(err);
      return {
        ok: false,
        error: message,
        inputTokens: 0,
        outputTokens: 0,
        estCostUsd: 0,
        provider,
        model,
      };
    }
  }

  return {
    ok: false,
    error: 'Exhausted retries',
    inputTokens: 0,
    outputTokens: 0,
    estCostUsd: 0,
    provider,
    model,
  };
}
