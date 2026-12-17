import type { LlmFailure } from '@deepseek-ai/dsh-llm'
import { classifyLlmFailure } from '../failures.js'

interface ProviderRetry {
  mode: 'normal' | 'always'
  maxRetries?: number
  retryableCodes?: readonly string[]
  initialDelayMs: number
  maxDelayMs: number
}
export interface FailedRequest {
  turn: number
  step: number
  provider: string
  failure: LlmFailure
  retryPolicy?: ProviderRetry
  signal: AbortSignal
}
interface RetryCount { turn: number; step: number; count: number; total: number }

// The DSH loop settles a failed stream as assistant/attempt BEFORE dispatching
// its tools. Only the loop can repeat that request without repeating tools.
// This counter lives exactly as long as the authenticated child session.
export class RequestRecovery {
  private last?: RetryCount

  reserve(request: FailedRequest, deadline?: number) {
    const { turn, step, failure, retryPolicy: policy, signal } = request
    const typed = classifyLlmFailure(failure, signal.aborted)
    if (!Number.isSafeInteger(turn) || !Number.isSafeInteger(step) || typed.kind !== 'transient' ||
        !['TRANSPORT', 'ECONNRESET', 'TIMEOUT', 'ETIMEDOUT'].includes(typed.code) ||
        (typed.status !== undefined && typed.status >= 400 && typed.status < 500)) return
    const previous = this.last
    const total = previous?.total ?? 0
    const count = previous?.turn === turn && previous.step === step ? previous.count : 0
    if (previous && (turn < previous.turn || (turn === previous.turn && step < previous.step))) return
    if (total >= 4 || count >= 2) return
    if (policy?.mode === 'normal' && (count >= (policy.maxRetries ?? 0) || !policy.retryableCodes?.includes(typed.code))) return
    const base = Math.min(policy?.maxDelayMs ?? 10_000, (policy?.initialDelayMs ?? 1_000) * 2 ** count)
    const delayMs = Math.max(1000 * 2 ** count, base, failure.providerRetryAfterMs ?? 0)
    if (!Number.isFinite(delayMs) || delayMs > 60_000 || (deadline !== undefined && Date.now() + delayMs >= deadline)) return
    this.last = { turn, step, count: count + 1, total: total + 1 }
    return { code: typed.code, delayMs, count: this.last.count }
  }
}
