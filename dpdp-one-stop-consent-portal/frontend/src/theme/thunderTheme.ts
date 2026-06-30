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

// Use the AcrylicOrangeTheme as-is (spreading a MUI theme object breaks
// prototype methods that components depend on). Colour overrides are applied
// via CSS variables in src/theme/thunder-overrides.css instead.
import { AcrylicOrangeTheme } from '@wso2/oxygen-ui'

// Patch gradient.primary so the theme's own MuiButton styleOverride generates
// blue instead of orange.  Must run before any React render, so the Emotion
// style that is injected uses #3688ff directly.
try {
  const t = AcrylicOrangeTheme as unknown as Record<string, unknown>
  const gradient = t.gradient as Record<string, string> | undefined
  if (gradient) {
    gradient.primary = '#3688ff'
  }
} catch {
  // frozen object — CSS overrides in thunder-overrides.css will handle it
}

export default AcrylicOrangeTheme
