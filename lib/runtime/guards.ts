const ipHits = new Map<string, number[]>();
let dailySpend = {
  date: new Date().toISOString().slice(0, 10),
  usd: 0,
};

export function isFeatureAskEnabled(): boolean {
  return process.env.FEATURE_ASK !== 'false';
}

export function isFeatureMockEnabled(): boolean {
  return process.env.FEATURE_MOCK !== 'false';
}

export function hasRuntimeLlmKey(): boolean {
  const provider = process.env.RUNTIME_PROVIDER;
  if (provider === 'google') {
    return Boolean(process.env.GOOGLE_API_KEY?.trim());
  }
  if (provider === 'anthropic') {
    return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
  }
  return Boolean(
    process.env.GOOGLE_API_KEY?.trim() || process.env.ANTHROPIC_API_KEY?.trim()
  );
}

export async function checkRateLimit(ip: string, maxPerMinute = 12): Promise<boolean> {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    try {
      const key = `javelin:rl:${ip}`;
      const res = await fetch(`${process.env.UPSTASH_REDIS_REST_URL}/incr/${encodeURIComponent(key)}`, {
        headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { result: number };
        if (data.result === 1) {
          await fetch(`${process.env.UPSTASH_REDIS_REST_URL}/expire/${encodeURIComponent(key)}/60`, {
            headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}` },
          });
        }
        return data.result <= maxPerMinute;
      }
    } catch {
      // fall back to in-memory window
    }
  }

  const now = Date.now();
  const windowStart = now - 60_000;
  const recent = (ipHits.get(ip) ?? []).filter((t) => t > windowStart);
  if (recent.length >= maxPerMinute) {
    ipHits.set(ip, recent);
    return false;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return true;
}

export function canSpendRuntimeUsd(): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (dailySpend.date !== today) {
    dailySpend = { date: today, usd: 0 };
  }
  const cap = Number(process.env.RUNTIME_MAX_USD_PER_DAY ?? '2');
  return dailySpend.usd < cap;
}

export function recordRuntimeSpend(usd: number) {
  const today = new Date().toISOString().slice(0, 10);
  if (dailySpend.date !== today) {
    dailySpend = { date: today, usd: 0 };
  }
  dailySpend.usd += usd;
}
