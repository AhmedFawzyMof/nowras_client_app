import { beforeEach, describe, expect, it, vi } from 'vitest'

interface TokenPairLike {
  accessToken: string
  refreshToken: string
}

interface MockHttpResponse {
  status: number
  headers: Record<string, string>
  url: string
  data: unknown
}

const hoisted = vi.hoisted(() => ({
  pair: null as { accessToken: string; refreshToken: string } | null,
  request: vi.fn<
    (opts: {
      url: string
      method?: string
      headers: Record<string, string>
    }) => Promise<MockHttpResponse>
  >(),
}))

vi.mock('@capacitor/core', () => ({
  CapacitorHttp: { request: hoisted.request },
}))

vi.mock('./storage/secure', () => ({
  loadTokens: vi.fn<() => Promise<TokenPairLike | null>>(async () => hoisted.pair),
  saveTokens: vi.fn<(pair: TokenPairLike) => Promise<void>>(async (pair) => {
    hoisted.pair = pair
  }),
  clearTokens: vi.fn<() => Promise<void>>(async () => {
    hoisted.pair = null
  }),
}))

type ApiModule = typeof import('./api')
let api: ApiModule

const ok = (data: unknown) => ({
  status: 200,
  headers: {},
  url: '',
  data: { success: true, data },
})

const fail = (status: number, message: string) => ({
  status,
  headers: {},
  url: '',
  data: { success: false, message },
})

beforeEach(async () => {
  vi.resetModules()
  hoisted.request.mockReset()
  hoisted.pair = { accessToken: 'A1', refreshToken: 'R1' }
  api = await import('./api')
  await api.initTokensFromSecure()
})

describe('api client (CapacitorHttp transport)', () => {
  it('unwraps success envelope and sends the Bearer token', async () => {
    hoisted.request.mockResolvedValue(ok([{ id: 1, name: 'رمسيس' }]))

    const stations = await api.fetchStations()

    expect(stations).toEqual([{ id: 1, name: 'رمسيس' }])
    const opts = hoisted.request.mock.calls[0]?.[0] as {
      headers: Record<string, string>
      method?: string
    }
    expect(opts.headers.Authorization).toBe('Bearer A1')
    expect(opts.method).toBe('GET')
  })

  it('throws ApiError with the backend message on resolved HTTP errors', async () => {
    hoisted.request.mockResolvedValue(fail(500, 'boom'))

    await expect(api.fetchStations()).rejects.toMatchObject({ status: 500, message: 'boom' })
  })

  it('maps transport rejections to ApiError status 0 (offline)', async () => {
    hoisted.request.mockRejectedValue(new Error('network down'))

    await expect(api.fetchStations()).rejects.toMatchObject({ status: 0 })
  })

  it('refreshes on 401, persists rotated tokens, and retries once', async () => {
    const calls: string[] = []
    hoisted.request.mockImplementation(async (opts: { url: string }) => {
      calls.push(opts.url)
      if (opts.url.includes('/auth/refresh')) {
        return ok({ accessToken: 'A2', refreshToken: 'R2' })
      }
      if (calls.filter((u) => u.includes('/stations')).length === 1) {
        return fail(401, 'Access token expired')
      }
      return ok([])
    })

    const result = await api.fetchStations()

    expect(result).toEqual([])
    expect(hoisted.pair).toEqual({ accessToken: 'A2', refreshToken: 'R2' })
    expect(calls.filter((u) => u.includes('/stations'))).toHaveLength(2)
    expect(calls.filter((u) => u.includes('/auth/refresh'))).toHaveLength(1)
  })

  it('single-flights concurrent refreshes', async () => {
    let refreshCalls = 0
    hoisted.request.mockImplementation(async (opts: { url: string; headers: Record<string, string> }) => {
      if (opts.url.includes('/auth/refresh')) {
        refreshCalls += 1
        await new Promise((r) => setTimeout(r, 30))
        return ok({ accessToken: 'A2', refreshToken: 'R2' })
      }
      return opts.headers.Authorization === 'Bearer A2' ? ok([]) : fail(401, 'expired')
    })

    await Promise.all([api.fetchStations(), api.fetchWallet(), api.fetchOffers()])

    expect(refreshCalls).toBe(1)
  })

  it('clears the session and notifies when refresh fails', async () => {
    const onExpired = vi.fn<() => void>()
    api.setSessionExpiredHandler(onExpired)
    hoisted.request.mockImplementation(async (opts: { url: string }) =>
      opts.url.includes('/auth/refresh') ? fail(401, 'Invalid refresh token') : fail(401, 'expired'),
    )

    await expect(api.fetchStations()).rejects.toMatchObject({ status: 401 })
    expect(hoisted.pair).toBeNull()
    expect(onExpired).toHaveBeenCalledTimes(1)
  })

  it('login persists the token pair to secure storage', async () => {
    hoisted.request.mockResolvedValue(
      ok({ user: { id: 7 }, accessToken: 'AT', refreshToken: 'RT' }),
    )

    const res = await api.login('a@b.com', 'secret123')

    expect(res.accessToken).toBe('AT')
    expect(hoisted.pair).toEqual({ accessToken: 'AT', refreshToken: 'RT' })
    expect(api.getAccessToken()).toBe('AT')
  })
})
