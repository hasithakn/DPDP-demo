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

export const PURPOSE_DISPLAY_NAMES: Record<string, string> = {
  create_custom_insurance_policy: 'Generate Insurance Quotation',
  marketing_via_email: 'Marketing via Email',
}

export const ELEMENT_DISPLAY_NAMES: Record<string, string> = {
  name: 'Full Name',
  email: 'Email Address',
  age: 'Age',
}

export function getPurposeDisplayName(name: string): string {
  return PURPOSE_DISPLAY_NAMES[name] ?? name
}

export function getElementDisplayName(name: string): string {
  return ELEMENT_DISPLAY_NAMES[name] ?? name
}
