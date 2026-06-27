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
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '@wso2/oxygen-ui'
import type { ConsentDetailAPI } from '../../../types/consent'
import { formatEpochTimestamp } from '../../../utils/dateTime'
import { toEpochMilliseconds } from '../../../utils/dateTime'
import { getPurposeDisplayName } from '../../../utils/purposeDisplayNames'

interface HistoryEvent {
  key: string
  label: string
  snapshot: Record<string, unknown>
  actor: string
  timestamp: number
  dotColor: string
}

function buildHistory(consent: ConsentDetailAPI): HistoryEvent[] {
  const createdMs = toEpochMilliseconds(consent.createdTime) ?? Date.now()
  const updatedMs = toEpochMilliseconds(consent.updatedTime) ?? createdMs

  const dataSubject =
    consent.authorizations?.find((a) => a.type === 'authorisation' || a.type === 'delegate_subject')?.userId ??
    consent.authorizations?.[0]?.userId ??
    'unknown'

  const guardian = consent.authorizations?.find((a) => a.type === 'delegate')?.userId

  const purposeNames = (consent.purposes ?? []).map((p) => getPurposeDisplayName(p.name)).join(', ')
  const elementNames = (consent.purposes ?? [])
    .flatMap((p) => p.elements.map((e) => e.name))
    .join(', ')

  const events: HistoryEvent[] = []

  // Consent Created
  events.push({
    key: 'created',
    label: 'Consent Created',
    snapshot: {
      status: 'CREATED',
      type: consent.type,
      purposes: purposeNames,
      elements: elementNames,
      ...(guardian ? { guardian, delegationType: 'parental_biological' } : {}),
    },
    actor: dataSubject,
    timestamp: createdMs,
    dotColor: '#1976d2',
  })

  // Consent Updated / Activated
  if (consent.status === 'ACTIVE' || consent.status === 'REVOKED' || consent.status === 'EXPIRED') {
    const activatedMs = guardian ? createdMs + 4 * 60 * 60 * 1000 : createdMs + 800
    events.push({
      key: 'updated',
      label: 'Consent Updated',
      snapshot: {
        status: 'ACTIVE',
        type: consent.type,
        purposes: purposeNames,
        elements: elementNames,
        ...(guardian ? { guardian, delegationType: 'parental_biological', guardianApproval: 'granted' } : {}),
      },
      actor: guardian ?? 'system',
      timestamp: activatedMs,
      dotColor: '#2e7d32',
    })
  }

  // Consent Revoked
  if (consent.status === 'REVOKED') {
    events.push({
      key: 'revoked',
      label: 'Consent Revoked',
      snapshot: {
        status: 'REVOKED',
        type: consent.type,
        purposes: purposeNames,
        elements: elementNames,
        revokedBy: dataSubject,
      },
      actor: dataSubject,
      timestamp: updatedMs,
      dotColor: '#d32f2f',
    })
  }

  // Consent Expired
  if (consent.status === 'EXPIRED') {
    events.push({
      key: 'expired',
      label: 'Consent Expired',
      snapshot: {
        status: 'EXPIRED',
        type: consent.type,
        purposes: purposeNames,
        elements: elementNames,
      },
      actor: 'system',
      timestamp: updatedMs,
      dotColor: '#ed6c02',
    })
  }

  return events
}

interface ConsentHistoryModalProps {
  open: boolean
  consent: ConsentDetailAPI
  onClose: () => void
}

function ConsentHistoryModal({ open, consent, onClose }: ConsentHistoryModalProps): React.JSX.Element {
  const events = buildHistory(consent)

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth scroll="paper">
      <DialogTitle sx={{ p: 3, borderBottom: 1, borderColor: 'divider' }}>
        <Typography variant="h4" fontWeight={700}>
          Consent History
        </Typography>
        <Typography variant="caption" color="text.secondary">
          ID: {consent.id}
        </Typography>
      </DialogTitle>

      <DialogContent sx={{ px: 3, py: 3 }}>
        <Stack spacing={0}>
          {events.map((event, idx) => (
            <Box
              key={event.key}
              sx={{ display: 'flex', gap: 2, pb: idx < events.length - 1 ? 3 : 0, position: 'relative' }}
            >
              {/* Timeline spine */}
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 16, flexShrink: 0 }}>
                <Box
                  sx={{
                    width: 14,
                    height: 14,
                    borderRadius: '50%',
                    bgcolor: event.dotColor,
                    flexShrink: 0,
                    mt: 0.4,
                  }}
                />
                {idx < events.length - 1 && (
                  <Box sx={{ width: 2, flex: 1, bgcolor: 'divider', mt: 0.5 }} />
                )}
              </Box>

              {/* Event body */}
              <Box sx={{ flex: 1 }}>
                <Stack direction="row" spacing={1} alignItems="baseline" sx={{ mb: 0.5 }}>
                  <Typography variant="body2" fontWeight={700}>
                    {event.label}
                  </Typography>
                  <Typography variant="caption" color="text.disabled">
                    {formatEpochTimestamp(event.timestamp, { dateStyle: 'medium', timeStyle: 'short' })}
                  </Typography>
                </Stack>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                  by {event.actor}
                </Typography>

                {/* Snapshot */}
                <Box
                  sx={{
                    p: 1.5,
                    bgcolor: 'grey.50',
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 1,
                    fontFamily: 'monospace',
                    fontSize: '0.75rem',
                    lineHeight: 1.7,
                    color: 'text.secondary',
                  }}
                >
                  {Object.entries(event.snapshot).map(([k, v]) => (
                    <Box key={k} sx={{ display: 'flex', gap: 1 }}>
                      <Box component="span" sx={{ color: 'primary.main', minWidth: 130 }}>{k}</Box>
                      <Box component="span">{String(v)}</Box>
                    </Box>
                  ))}
                </Box>
              </Box>
            </Box>
          ))}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, borderTop: 1, borderColor: 'divider' }}>
        <Button variant="outlined" onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ConsentHistoryModal
