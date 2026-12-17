import { describe, expect, it } from 'vitest'
import { RequestRecovery, type FailedRequest } from '../src/chef/request-recovery.js'

function request(step = 1, failure = 'TRANSPORT'): FailedRequest {
  return { turn: 1, step, failure: { code: failure, message: 'fixture' }, provider: 'local',
    retryPolicy: { mode: 'normal', maxRetries: 3, initialDelayMs: 1000, maxDelayMs: 60000, retryableCodes: ['TRANSPORT', 'TIMEOUT'] },
    signal: new AbortController().signal }
}

describe('retrying the model request at the DSH tool boundary', () => {
  it('backs off twice on one step, refuses stale steps and stops at four per worker', () => {
    const counter = new RequestRecovery()
    expect(counter.reserve(request())).toMatchObject({ count: 1, delayMs: 1000 })
    expect(counter.reserve(request())).toMatchObject({ count: 2, delayMs: 2000 })
    expect(counter.reserve(request())).toBeUndefined()
    expect(counter.reserve(request(2))).toMatchObject({ count: 1 })
    expect(counter.reserve(request(1))).toBeUndefined()
    expect(counter.reserve(request(3, 'TIMEOUT'))).toMatchObject({ count: 1 })
    expect(counter.reserve(request(4))).toBeUndefined()
  })
  it.each(['QUOTA','AUTH','CANCELLED','UNSUPPORTED_REASONING_EFFORT','RATE_LIMIT','CONFIG','OTHER'])('refuses %s even on an unbounded provider', code => {
    const r = request(1, code)
    r.retryPolicy = { mode: 'always', initialDelayMs: 0, maxDelayMs: 2000 }
    expect(new RequestRecovery().reserve(r)).toBeUndefined()
  })
  it('respects cancellation, remaining time, retry hints, permanent statuses and provider limits', () => {
    const counter = new RequestRecovery()
    const r = request()
    expect(counter.reserve({...r,signal:AbortSignal.abort()})).toBeUndefined()
    expect(counter.reserve(r, Date.now() + 950)).toBeUndefined()
    expect(counter.reserve({...r,failure:{...r.failure,status:401}})).toBeUndefined()
    expect(counter.reserve({...r,failure:{...r.failure,providerRetryAfterMs:61000}})).toBeUndefined()
    expect(counter.reserve({...r,retryPolicy:{...r.retryPolicy!,maxRetries:0}})).toBeUndefined()
    expect(counter.reserve({...r,retryPolicy:{...r.retryPolicy!,retryableCodes:['TIMEOUT']}})).toBeUndefined()
    expect(counter.reserve({...r,failure:{...r.failure,providerRetryAfterMs:11000}})).toMatchObject({count:1,delayMs:11000})
  })
})
