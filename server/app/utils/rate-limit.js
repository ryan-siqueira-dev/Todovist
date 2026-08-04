export function createRateLimiter({ limit, windowMs, now = Date.now }) {
  const entries = new Map()

  function consume(key) {
    const currentTime = now()
    const existing = entries.get(key)
    const entry = !existing || existing.resetAt <= currentTime
      ? { count: 0, resetAt: currentTime + windowMs }
      : existing

    entry.count += 1
    entries.set(key, entry)

    if (entries.size > 10_000) {
      for (const [candidate, value] of entries) {
        if (value.resetAt <= currentTime || entries.size > 9_000) entries.delete(candidate)
      }
    }

    return {
      allowed: entry.count <= limit,
      remaining: Math.max(0, limit - entry.count),
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - currentTime) / 1_000)),
    }
  }

  return { consume, clear: () => entries.clear() }
}
