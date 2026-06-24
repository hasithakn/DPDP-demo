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

import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Stack,
  Typography,
} from '@wso2/oxygen-ui'
import { useTranslation } from 'react-i18next'
import type { ConsentApprovalSelection, ConsentAuthorizationResource, ConsentPurposeItem } from '../../../types/consent'
import { getPurposeDisplayName, getElementDisplayName } from '../../../utils/purposeDisplayNames'

interface ConsentApprovalDialogProps {
  open: boolean
  consentId: string
  purposes: ConsentPurposeItem[]
  authorizations?: ConsentAuthorizationResource[]
  loading: boolean
  onClose: () => void
  onConfirm: (selectedOptionalElements: ConsentApprovalSelection[]) => void
}

function ConsentApprovalDialog({
  open,
  consentId,
  purposes,
  authorizations,
  loading,
  onClose,
  onConfirm,
}: ConsentApprovalDialogProps): React.JSX.Element {
  const { t } = useTranslation('common')

  const delegateSubject = authorizations?.find((a) => a.type === 'delegate_subject')
  const childEmail = delegateSubject?.userId

  const handleConfirm = (): void => {
    // Approve all elements — no per-element selection
    const selections: ConsentApprovalSelection[] = []
    purposes.forEach((purpose) => {
      purpose.elements.forEach((el) => {
        selections.push({ purposeName: purpose.name, elementName: el.name })
      })
    })
    onConfirm(selections)
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: (theme) => ({
          borderRadius: 1,
          ...theme.applyStyles('light', { bgcolor: theme.palette.grey[50] }),
          ...theme.applyStyles('dark', { bgcolor: 'rgba(255, 255, 255, 0.06)' }),
        }),
      }}
    >
      <DialogTitle sx={{ p: 3, borderBottom: 1, borderColor: 'divider', bgcolor: 'background.default' }}>
        <Stack spacing={1}>
          <Typography variant="h4" fontWeight={700}>
            {t('consentRegistry.modals.approval.title', 'Review & Approve Consent')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Approving this consent means you agree to share all listed data elements for the stated purposes.
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 300 }}>
            {t('consentRegistry.modals.consentId', 'Consent ID')}: {consentId}
          </Typography>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ px: 3, py: 3 }}>
        {/* Guardian approval banner */}
        {childEmail && (
          <Alert severity="info" sx={{ mb: 3 }}>
            <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5 }}>
              You are approving as a guardian for: <strong>{childEmail}</strong>
            </Typography>
            <Typography variant="caption" color="text.secondary">
              This consent was submitted by <strong>{childEmail}</strong> who has designated you as their
              parent/guardian. Approving will activate this consent on their behalf.
            </Typography>
          </Alert>
        )}

        {loading ? (
          <Typography variant="body2" color="text.secondary">
            {t('consentRegistry.modals.approval.loading', 'Loading consent details...')}
          </Typography>
        ) : purposes.length === 0 ? (
          <Typography variant="body2" color="text.secondary">No purposes defined for this consent.</Typography>
        ) : (
          <Stack spacing={3}>
            {purposes.map((purpose, pidx) => (
              <Box key={purpose.name}>
                <Typography
                  variant="caption"
                  sx={{
                    display: 'block',
                    mb: 1,
                    fontWeight: 700,
                    color: 'primary.main',
                    letterSpacing: 0.6,
                    textTransform: 'uppercase',
                  }}
                >
                  {getPurposeDisplayName(purpose.name)}
                </Typography>

                <Stack spacing={1}>
                  {purpose.elements.map((el) => (
                    <Stack
                      key={el.name}
                      direction="row"
                      alignItems="center"
                      justifyContent="space-between"
                      sx={{
                        p: 1.5,
                        borderRadius: 1,
                        border: 1,
                        borderColor: 'primary.main',
                        bgcolor: 'background.paper',
                        gap: 1.5,
                      }}
                    >
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="body2" fontWeight={600}>
                          {getElementDisplayName(el.name)}
                        </Typography>
                        {el.description && (
                          <Typography variant="caption" color="text.secondary">
                            {el.description}
                          </Typography>
                        )}
                      </Box>
                      <Chip size="small" color="success" variant="outlined" label="Will be approved" />
                    </Stack>
                  ))}
                </Stack>

                {pidx < purposes.length - 1 && <Divider sx={{ mt: 2 }} />}
              </Box>
            ))}
          </Stack>
        )}
      </DialogContent>

      <DialogActions
        sx={{
          px: 3,
          py: 2.5,
          borderTop: 1,
          borderColor: 'divider',
          bgcolor: 'background.default',
          flexDirection: { xs: 'column-reverse', sm: 'row' },
          gap: 1.25,
        }}
      >
        <Button fullWidth variant="outlined" onClick={onClose} disabled={loading}>
          {t('consentRegistry.modals.actions.cancel', 'Cancel')}
        </Button>
        <Button
          autoFocus
          fullWidth
          variant="contained"
          disabled={loading}
          onClick={handleConfirm}
        >
          {loading
            ? t('consentRegistry.modals.actions.processing', 'Processing...')
            : t('consentRegistry.modals.approval.confirm', 'Approve & Continue')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ConsentApprovalDialog
