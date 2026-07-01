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

/**
 * Languages offered by the Data Principal portal.
 *
 * Section 5(3) of the Digital Personal Data Protection Act, 2023 requires that
 * the Data Principal be given the option to access the notice — and, by
 * extension, the rights-exercise flows it points to — in English or any of the
 * 22 languages listed in the Eighth Schedule to the Constitution of India.
 * The list below is English + those 22 scheduled languages.
 */

export interface LanguageMeta {
  /** BCP-47 / ISO code used as the i18next language key and resource folder name. */
  code: string
  /** Native-script name shown in the switcher. */
  endonym: string
  /** English name (for tooltips / accessibility). */
  english: string
  /** Text direction. Perso-Arabic scripts render right-to-left. */
  dir: 'ltr' | 'rtl'
}

export const LANGUAGES: LanguageMeta[] = [
  { code: 'en', endonym: 'English', english: 'English', dir: 'ltr' },
  { code: 'hi', endonym: 'हिन्दी', english: 'Hindi', dir: 'ltr' },
  { code: 'as', endonym: 'অসমীয়া', english: 'Assamese', dir: 'ltr' },
  { code: 'bn', endonym: 'বাংলা', english: 'Bengali', dir: 'ltr' },
  { code: 'brx', endonym: 'बड़ो', english: 'Bodo', dir: 'ltr' },
  { code: 'doi', endonym: 'डोगरी', english: 'Dogri', dir: 'ltr' },
  { code: 'gu', endonym: 'ગુજરાતી', english: 'Gujarati', dir: 'ltr' },
  { code: 'kn', endonym: 'ಕನ್ನಡ', english: 'Kannada', dir: 'ltr' },
  { code: 'ks', endonym: 'کٲشُر', english: 'Kashmiri', dir: 'rtl' },
  { code: 'kok', endonym: 'कोंकणी', english: 'Konkani', dir: 'ltr' },
  { code: 'mai', endonym: 'मैथिली', english: 'Maithili', dir: 'ltr' },
  { code: 'ml', endonym: 'മലയാളം', english: 'Malayalam', dir: 'ltr' },
  { code: 'mni', endonym: 'মৈতৈলোন্', english: 'Manipuri (Meitei)', dir: 'ltr' },
  { code: 'mr', endonym: 'मराठी', english: 'Marathi', dir: 'ltr' },
  { code: 'ne', endonym: 'नेपाली', english: 'Nepali', dir: 'ltr' },
  { code: 'or', endonym: 'ଓଡ଼ିଆ', english: 'Odia', dir: 'ltr' },
  { code: 'pa', endonym: 'ਪੰਜਾਬੀ', english: 'Punjabi', dir: 'ltr' },
  { code: 'sa', endonym: 'संस्कृतम्', english: 'Sanskrit', dir: 'ltr' },
  { code: 'sat', endonym: 'ᱥᱟᱱᱛᱟᱲᱤ', english: 'Santali', dir: 'ltr' },
  { code: 'sd', endonym: 'سنڌي', english: 'Sindhi', dir: 'rtl' },
  { code: 'ta', endonym: 'தமிழ்', english: 'Tamil', dir: 'ltr' },
  { code: 'te', endonym: 'తెలుగు', english: 'Telugu', dir: 'ltr' },
  { code: 'ur', endonym: 'اردو', english: 'Urdu', dir: 'rtl' },
]

export const DEFAULT_LANGUAGE = 'en'

/** localStorage key used to remember the Data Principal's language choice. */
export const LANGUAGE_STORAGE_KEY = 'dpdp.lang'

const LANGUAGE_BY_CODE = new Map(LANGUAGES.map((lang) => [lang.code, lang]))

export function getLanguageMeta(code: string): LanguageMeta | undefined {
  return LANGUAGE_BY_CODE.get(code)
}

/**
 * Apply document-level side effects for a language: set the lang attribute and
 * flip text direction for right-to-left scripts. Safe to call in any
 * environment (guards against a missing document, e.g. during SSR/tests).
 */
export function applyLanguageSideEffects(code: string): void {
  if (typeof document === 'undefined') return
  const meta = getLanguageMeta(code)
  document.documentElement.setAttribute('lang', code)
  document.documentElement.setAttribute('dir', meta?.dir ?? 'ltr')
}

/** Read the persisted language, falling back to the default. */
export function readStoredLanguage(): string {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY)
    if (stored && LANGUAGE_BY_CODE.has(stored)) return stored
  } catch {
    // localStorage unavailable — fall through to default
  }
  return DEFAULT_LANGUAGE
}

/** Persist the language choice; ignored where localStorage is unavailable. */
export function storeLanguage(code: string): void {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, code)
  } catch {
    // ignore
  }
}
