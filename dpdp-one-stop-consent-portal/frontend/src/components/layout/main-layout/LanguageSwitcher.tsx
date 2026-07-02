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

import { Box, Button, Menu, MenuItem, Typography } from '@wso2/oxygen-ui'
import { ChevronDown } from '@wso2/oxygen-ui-icons-react'
import { useState } from 'react'
import type { MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  applyLanguageSideEffects,
  DEFAULT_LANGUAGE,
  getLanguageMeta,
  LANGUAGES,
  storeLanguage,
} from '../../../i18n/languages'

/**
 * Language selector for the portal header.
 *
 * Lets a Data Principal switch the interface between English and the 22
 * Eighth Schedule languages, satisfying the Section 5(3) requirement to offer
 * the notice — and the rights-exercise flows it points to — in the user's
 * chosen language. The choice is persisted to localStorage.
 */
function LanguageSwitcher(): React.JSX.Element {
  const { i18n, t } = useTranslation('common')
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)

  const currentCode = i18n.resolvedLanguage ?? i18n.language ?? DEFAULT_LANGUAGE
  const currentMeta = getLanguageMeta(currentCode) ?? getLanguageMeta(DEFAULT_LANGUAGE)

  const handleOpen = (event: MouseEvent<HTMLElement>): void => {
    setAnchor(event.currentTarget)
  }

  const handleClose = (): void => {
    setAnchor(null)
  }

  const handleSelect = (code: string): void => {
    i18n.changeLanguage(code).catch(() => undefined)
    storeLanguage(code)
    applyLanguageSideEffects(code)
    handleClose()
  }

  return (
    <>
      <Button
        variant="text"
        size="small"
        onClick={handleOpen}
        endIcon={<ChevronDown size={14} />}
        sx={{ textTransform: 'none' }}
        aria-label={t('language.selectAria')}
        title={t('language.label')}
      >
        {currentMeta?.endonym ?? currentCode}
      </Button>

      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={handleClose}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        PaperProps={{ sx: { minWidth: 220, maxHeight: 360, mt: 0.5 } }}
      >
        {LANGUAGES.map((lang) => (
          <MenuItem
            key={lang.code}
            selected={lang.code === currentCode}
            onClick={() => handleSelect(lang.code)}
            sx={{ gap: 1.5 }}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" fontWeight={lang.code === currentCode ? 700 : 500}>
                {lang.endonym}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {lang.english}
              </Typography>
            </Box>
            {lang.code === currentCode && (
              <Typography component="span" color="primary.main" fontWeight={700}>
                ✓
              </Typography>
            )}
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}

export default LanguageSwitcher
