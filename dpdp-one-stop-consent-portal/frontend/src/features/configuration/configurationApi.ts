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

import { apiRequest } from '../../utils/apiClient'
import { portalRequest } from '../../utils/portalApiClient'

export interface ConsentElement {
  elementId?: string
  name: string
  namespace: string
  type: string
  version: string
  displayName: string
  description?: string
}

export interface ConsentPurpose {
  purposeId?: string
  name: string
  displayName: string
  description?: string
  elements?: ConsentElement[]
}

export interface DPORecord {
  id: string
  name: string
  email: string
  designation: string
  organization: string
}

export interface DataProcessor {
  id: string
  name: string
  type: string
  callbackUrl: string
  callbackSecret: string
  signedPayloads: boolean
  status: string
}

interface PaginatedResponse<T> {
  data: T[]
  metadata: { total: number; offset: number; count: number; limit: number }
}

export interface CreatePurposePayload {
  name: string
  displayName: string
  description: string
  elements: Array<{ name: string; mandatory: boolean }>
}

export async function fetchElements(): Promise<ConsentElement[]> {
  const res = await apiRequest<PaginatedResponse<ConsentElement>>('/consent-elements', {
    method: 'GET',
    query: { details: 'true' },
  })
  return res.data
}

export async function createElementApi(data: {
  name: string
  displayName: string
  description: string
}): Promise<unknown> {
  return apiRequest<unknown>('/consent-elements', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify([{ ...data, namespace: 'default', type: 'basic' }]),
  })
}

export async function fetchPurposes(): Promise<ConsentPurpose[]> {
  const res = await apiRequest<PaginatedResponse<ConsentPurpose>>('/consent-purposes', {
    method: 'GET',
    query: { details: 'true' },
  })
  return res.data
}

export async function createPurposeApi(data: CreatePurposePayload): Promise<ConsentPurpose> {
  return apiRequest<ConsentPurpose>('/consent-purposes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export const EMPTY_DPO_FORM = {
  name: '',
  email: '',
  designation: 'Data Protection Officer',
  organization: '',
}

export function fetchDPO(): Promise<DPORecord[]> {
  return portalRequest<DPORecord[]>('/api/dpo')
}

export function addDPO(data: typeof EMPTY_DPO_FORM): Promise<DPORecord> {
  return portalRequest<DPORecord>('/api/dpo', { method: 'POST', body: JSON.stringify(data) })
}

export function updateDPO(id: string, data: typeof EMPTY_DPO_FORM): Promise<DPORecord> {
  return portalRequest<DPORecord>(`/api/dpo/${id}`, { method: 'PUT', body: JSON.stringify(data) })
}

export function deleteDPO(id: string): Promise<unknown> {
  return portalRequest(`/api/dpo/${id}`, { method: 'DELETE' })
}

export function fetchProcessors(): Promise<DataProcessor[]> {
  return portalRequest<DataProcessor[]>('/api/processors')
}

export interface ProcessorFormData {
  name: string
  callbackUrl: string
  callbackSecret: string
  signedPayloads: boolean
}

export function addProcessor(data: ProcessorFormData): Promise<DataProcessor> {
  return portalRequest<DataProcessor>('/api/processors', { method: 'POST', body: JSON.stringify(data) })
}

export function updateProcessor(id: string, data: ProcessorFormData): Promise<DataProcessor> {
  return portalRequest<DataProcessor>(`/api/processors/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export function deleteProcessor(id: string): Promise<unknown> {
  return portalRequest(`/api/processors/${id}`, { method: 'DELETE' })
}
