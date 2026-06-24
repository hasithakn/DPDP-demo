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

const PORTAL_BASE_URL = import.meta.env.VITE_PORTAL_API_BASE_URL ?? 'http://localhost:3001'

export interface PortalRequestOptions extends RequestInit {
  query?: Record<string, string | undefined>
}

export async function portalRequest<T>(
  path: string,
  options: PortalRequestOptions = {},
): Promise<T> {
  const { query, headers, ...init } = options
  const url = new URL(`${PORTAL_BASE_URL}${path}`)

  if (query) {
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined) url.searchParams.set(k, v)
    })
  }

  const merged = new Headers(headers)
  if (!merged.has('Content-Type') && init.body) {
    merged.set('Content-Type', 'application/json')
  }

  const res = await fetch(url.toString(), { ...init, headers: merged })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Portal API error ${String(res.status)}: ${text}`)
  }

  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}
