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

import type {
  ConsentApprovalSelection,
  ConsentDetailAPI,
  ConsentListQueryParams,
  ConsentSearchResponse,
} from '../../../types/consent'
import { apiRequest } from '../../../utils/apiClient'

export async function fetchMyConsents(
  params: ConsentListQueryParams,
): Promise<ConsentSearchResponse> {
  return apiRequest<ConsentSearchResponse>('/consents', {
    method: 'GET',
    query: {
      userIds: params.userIds,
      consentStatuses: params.consentStatuses,
      consentTypes: params.consentTypes,
      fromTime: params.fromTime,
      toTime: params.toTime,
      limit: params.limit,
      offset: params.offset,
    },
  })
}

export async function fetchMyConsentByID(consentID: string): Promise<ConsentDetailAPI> {
  return apiRequest<ConsentDetailAPI>(`/consents/${encodeURIComponent(consentID)}`, {
    method: 'GET',
    query: { includeStatusHistory: 'true' },
  })
}

export async function approveMyConsent(
  consentID: string,
  detail: ConsentDetailAPI,
  selectedOptionalElements: ConsentApprovalSelection[],
): Promise<unknown> {
  const selectedSet = new Set(
    selectedOptionalElements.map((s) => `${s.purposeName}::${s.elementName}`),
  )

  const body = {
    type: detail.type,
    expirationTime: detail.expirationTime ?? detail.validityTime ?? 0,
    recurringIndicator: detail.recurringIndicator ?? false,
    frequency: detail.frequency ?? 0,
    purposes: detail.purposes.map((purpose) => ({
      name: purpose.name,
      elements: purpose.elements
        .filter(
          (el) =>
            el.isMandatory || selectedSet.has(`${purpose.name}::${el.name}`),
        )
        .map((el) => ({ name: el.name, isUserApproved: true, value: {} })),
    })),
    authorizations: detail.authorizations?.map((auth) => ({
      userId: auth.userId,
      type: auth.type,
      status: 'APPROVED',
      resources: auth.resources ?? {},
    })),
  }

  return apiRequest<unknown>(`/consents/${encodeURIComponent(consentID)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export async function revokeMyConsent(consentID: string, actionBy: string): Promise<unknown> {
  return apiRequest<unknown>(`/consents/${encodeURIComponent(consentID)}/revoke`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ actionBy }),
  })
}
