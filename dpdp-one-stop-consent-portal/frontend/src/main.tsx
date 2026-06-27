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

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { I18nextProvider } from 'react-i18next'
import { BrowserRouter } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { OxygenUIThemeProvider, CssBaseline } from '@wso2/oxygen-ui'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import i18n from './i18n/i18n'
import queryClient from './utils/queryClient'
import ThunderTheme from './theme/thunderTheme'
import './theme/thunder-overrides.css'

// Force light mode — MUI v7 CssVarsProvider reads 'mui-mode' from localStorage
// and uses the theme's colorSchemeSelector to set data-color-scheme on <html>.
// Seeding localStorage prevents dark-mode system preference from overriding.
try {
  localStorage.setItem('mui-mode', 'light')
} catch {
  // ignore in environments where localStorage is unavailable
}
document.documentElement.setAttribute('data-color-scheme', 'light')

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element not found. Check index.html for <div id="root">.')
}

// Keep button colour overrides last in <head> so they beat Emotion's
// lazily-injected !important gradient rule on every page navigation.
// Covers both MUI v5 (MuiButton-containedPrimary) and v7 (MuiButton-colorPrimary).
const THUNDER_BUTTON_CSS = `
  .MuiButton-root.MuiButton-contained:not(:disabled) {
    background: #3688ff !important;
    color: #ffffff !important;
  }
  .MuiButton-root.MuiButton-contained:not(:disabled):hover {
    background: #2d78e0 !important;
  }
  .MuiButton-root.MuiButton-contained.MuiButton-colorSuccess:not(:disabled),
  .MuiButton-root.MuiButton-contained.MuiButton-containedSuccess:not(:disabled) {
    background: #10b981 !important;
  }
  .MuiButton-root.MuiButton-contained.MuiButton-colorError:not(:disabled),
  .MuiButton-root.MuiButton-contained.MuiButton-containedError:not(:disabled) {
    background: #ef4444 !important;
  }
  .MuiButton-root.MuiButton-contained.MuiButton-colorWarning:not(:disabled),
  .MuiButton-root.MuiButton-contained.MuiButton-containedWarning:not(:disabled) {
    background: #f59e0b !important;
  }
`
function ensureButtonOverride(): void {
  let el = document.getElementById('thunder-button-override') as HTMLStyleElement | null
  if (!el) {
    el = document.createElement('style')
    el.id = 'thunder-button-override'
    el.textContent = THUNDER_BUTTON_CSS
  }
  document.head.appendChild(el)
}

ensureButtonOverride()

// Re-inject after each batch of Emotion style insertions (RAF defers until
// after all of Emotion's synchronous insertions finish for the current render).
let rafPending = false
new MutationObserver((mutations) => {
  const hasNewExternal = mutations
    .flatMap((m) => Array.from(m.addedNodes))
    .some((n) => n instanceof HTMLStyleElement && n.id !== 'thunder-button-override')
  if (hasNewExternal && !rafPending) {
    rafPending = true
    requestAnimationFrame(() => {
      rafPending = false
      ensureButtonOverride()
    })
  }
}).observe(document.head, { childList: true })

createRoot(rootElement).render(
  <StrictMode>
    <OxygenUIThemeProvider theme={ThunderTheme}>
      <CssBaseline />
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <AuthProvider>
              <App />
            </AuthProvider>
          </BrowserRouter>
        </QueryClientProvider>
      </I18nextProvider>
    </OxygenUIThemeProvider>
  </StrictMode>,
)
