/*
 * Copyright (c) 2026, WSO2 LLC. (https://www.wso2.com).
 *
 * WSO2 LLC. licenses this file to you under the Apache License,
 * Version 2.0 (the "License"); you may not use this file except
 * in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */

import { afterEach, describe, expect, it, vi } from 'vitest'
import { approveMyConsent } from '../features/consent-registry/api/consentsApi'
import { apiRequest } from '../utils/apiClient'
import type { ConsentDetailAPI } from '../types/consent'

const fetchMock = vi.fn()

afterEach(() => {
  fetchMock.mockReset()
  vi.unstubAllGlobals()
})

const MOCK_DETAIL: ConsentDetailAPI = {
  id: 'consent/123?draft',
  type: 'test_consent',
  status: 'CREATED',
  createdTime: 0,
  updatedTime: 0,
  validityTime: 0,
  recurringIndicator: false,
  frequency: 0,
  purposes: [
    {
      name: 'profile_access',
      elements: [
        { name: 'last_name', isUserApproved: true, isMandatory: false },
      ],
    },
  ],
  authorizations: [
    { id: 'auth-1', userId: 'user-1', type: 'delegate', status: 'CREATED', updatedTime: 0 },
  ],
}

describe('approveMyConsent', () => {
  it('sends a PUT to /consents/:id with authorizations set to APPROVED', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({}),
    })

    const selectedOptionalElements = [{ purposeName: 'profile_access', elementName: 'last_name' }]

    await approveMyConsent('consent/123?draft', MOCK_DETAIL, selectedOptionalElements)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [requestUrl, requestInit] = fetchMock.mock.calls[0] ?? []
    const requestHeaders = new Headers((requestInit?.headers as HeadersInit | undefined) ?? {})

    expect(String(requestUrl)).toContain('/consents/consent%2F123%3Fdraft')
    expect(String(requestUrl)).not.toContain('/authorizations')
    expect(requestInit?.method).toBe('PUT')
    expect(requestHeaders.get('Content-Type')).toBe('application/json')

    const body = JSON.parse(requestInit?.body as string) as Record<string, unknown>
    expect(body.type).toBe('test_consent')
    const auths = body.authorizations as Array<{ status: string }>
    expect(auths[0].status).toBe('APPROVED')
  })
})

describe('apiRequest', () => {
  it('rejects successful responses without a JSON body', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockResolvedValue({
      ok: true,
      status: 204,
    })

    await expect(apiRequest<unknown>('/empty')).rejects.toThrow('Use apiRequestNoContent instead')
  })

  it('rejects absolute paths before sending a request', async () => {
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiRequest<unknown>('https://example.com/consents')).rejects.toThrow(
      'apiClient path must be relative',
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
