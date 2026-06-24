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
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Stack,
  Typography,
} from '@wso2/oxygen-ui'
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useLocation } from 'react-router-dom'
import HeaderBreadcrumbs from '../../components/layout/main-layout/HeaderBreadcrumbs'
import ConsentRevocationDialog from '../consent-registry/components/ConsentRevocationDialog'
import ConsentApprovalDialog from '../consent-registry/components/ConsentApprovalDialog'
import {
  useConsentListQuery,
  useRevokeConsentMutation,
  useConsentDetailQuery,
  useApproveConsentMutation,
} from '../consent-registry/hooks/useConsentQueries'
import { getConsentStatusChipColor } from '../consent-registry/utils/statusChip'
import { formatEpochTimestamp } from '../../utils/dateTime'
import type { ConsentRecord } from '../../types/consent'
import { useAuth } from '../../context/AuthContext'

const BASE_FILTERS = { status: 'All' as const, startDate: '', endDate: '', consentType: '' }

function validityProgress(record: ConsentRecord): number {
  if (!record.expirationTime || record.expirationTime === 0) return 100
  const created = new Date(record.updatedAt).getTime()
  const expiry = record.expirationTime * 1000
  const now = Date.now()
  const total = expiry - created
  if (total <= 0) return 0
  const elapsed = now - created
  return Math.max(0, Math.min(100, 100 - (elapsed / total) * 100))
}

function ConsentCard({
  record,
  onRevoke,
  onViewDetails,
}: {
  record: ConsentRecord
  onRevoke: (id: string) => void
  onViewDetails: (id: string) => void
}): React.JSX.Element {
  const { t } = useTranslation('common')
  const progress = validityProgress(record)
  const isActive = record.status === 'ACTIVE'
  const expiryMs = record.expirationTime ? record.expirationTime * 1000 : null

  return (
    <Card sx={{ boxShadow: 1 }}>
      <CardContent>
        <Stack spacing={2}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
            <Stack spacing={0.5} sx={{ flex: 1 }}>
              <Typography variant="subtitle1" fontWeight={700}>
                {record.purposes.join(', ') || record.type}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {record.clientName}
              </Typography>
            </Stack>
            <Chip
              label={t(`consentRegistry.status.${record.status.toLowerCase()}`)}
              color={getConsentStatusChipColor(record.status)}
              size="small"
              variant="outlined"
            />
          </Box>

          {expiryMs ? (
            <Stack spacing={0.5}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="caption" color="text.secondary">
                  {t('customer.consents.validUntil')} {formatEpochTimestamp(expiryMs, { dateStyle: 'medium' })}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {Math.round(progress)}%
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={progress}
                color={isActive ? 'success' : 'inherit'}
                sx={{ height: 4, borderRadius: 2 }}
              />
            </Stack>
          ) : (
            <Typography variant="caption" color="text.secondary">
              {t('customer.consents.noExpiry')}
            </Typography>
          )}

          <Stack direction="row" spacing={1}>
            <Button
              size="small"
              variant="outlined"
              onClick={() => onViewDetails(record.id)}
            >
              {t('customer.consents.viewDetails')}
            </Button>
            {isActive && (
              <Button
                size="small"
                variant="outlined"
                color="error"
                onClick={() => onRevoke(record.id)}
              >
                {t('customer.consents.revoke')}
              </Button>
            )}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  )
}

function MyConsentsPage(): React.JSX.Element {
  const { t } = useTranslation('common')
  const navigate = useNavigate()
  const location = useLocation()
  const { session } = useAuth()
  const [revokeDialogId, setRevokeDialogId] = useState<string | null>(null)
  const [approvalDialogId, setApprovalDialogId] = useState<string | null>(null)
  const [showWelcome, setShowWelcome] = useState(
    (location.state as { registered?: boolean } | null)?.registered === true,
  )

  useEffect(() => {
    if (!showWelcome) return
    const timer = setTimeout(() => setShowWelcome(false), 5000)
    return () => clearTimeout(timer)
  }, [showWelcome])

  const consentListQuery = useConsentListQuery(
    { ...BASE_FILTERS, userId: session?.username ?? '' },
    0,
    50,
  )
  const revokeMutation = useRevokeConsentMutation()
  const approveMutation = useApproveConsentMutation()
  const approvalConsentQuery = useConsentDetailQuery(approvalDialogId ?? undefined)

  const rows = consentListQuery.data?.rows ?? []
  const activeAndPast = rows.filter((r) => ['ACTIVE', 'REVOKED', 'EXPIRED'].includes(r.status))
  const delegated = rows.filter(
    (r) => r.status === 'CREATED' && r.canApprove,
  )

  return (
    <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
      <Stack spacing={4}>
        <Stack spacing={1}>
          <HeaderBreadcrumbs />
          <Typography variant="h4" fontWeight={700}>
            {t('customer.consents.title')}
          </Typography>
        </Stack>

        {showWelcome && (
          <Alert severity="success" onClose={() => setShowWelcome(false)}>
            Account created successfully! Welcome to the DPDP One-Stop Portal.
          </Alert>
        )}

        {consentListQuery.isLoading ? (
          <Typography color="text.secondary">{t('customer.consents.loading')}</Typography>
        ) : consentListQuery.isError ? (
          <Typography color="error.main">{t('customer.consents.error')}</Typography>
        ) : activeAndPast.length === 0 ? (
          <Typography color="text.secondary">{t('customer.consents.empty')}</Typography>
        ) : (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 2,
            }}
          >
            {activeAndPast.map((record) => (
              <ConsentCard
                key={record.id}
                record={record}
                onRevoke={(id) => setRevokeDialogId(id)}
                onViewDetails={(id) => navigate(`/customer/consents/${encodeURIComponent(id)}`)}
              />
            ))}
          </Box>
        )}

        {delegated.length > 0 && (
          <Stack spacing={2}>
            <Typography variant="h6" fontWeight={700}>
              {t('customer.consents.delegated.title')}
            </Typography>
            <Stack spacing={2}>
              {delegated.map((record) => (
                <Card key={record.id} sx={{ boxShadow: 1, borderLeft: 3, borderColor: 'warning.main' }}>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
                      <Stack spacing={0.5}>
                        <Typography variant="subtitle2" fontWeight={600}>
                          {record.purposes.join(', ') || record.type}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {t('customer.consents.delegated.pendingApproval')}
                        </Typography>
                      </Stack>
                      <Stack direction="row" spacing={1}>
                        <Button
                          size="small"
                          variant="contained"
                          color="success"
                          onClick={() => setApprovalDialogId(record.id)}
                        >
                          {t('customer.consents.delegated.approve')}
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          onClick={() => revokeMutation.mutate(record.id)}
                        >
                          {t('customer.consents.delegated.decline')}
                        </Button>
                      </Stack>
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          </Stack>
        )}
      </Stack>

      {revokeDialogId ? (
        <ConsentRevocationDialog
          key={`revoke-${revokeDialogId}`}
          open={Boolean(revokeDialogId)}
          consentId={revokeDialogId}
          loading={revokeMutation.isPending}
          onClose={() => setRevokeDialogId(null)}
          onConfirm={() => {
            revokeMutation.mutate(revokeDialogId, {
              onSuccess: () => setRevokeDialogId(null),
            })
          }}
        />
      ) : null}

      {approvalDialogId ? (
        <ConsentApprovalDialog
          key={`approve-${approvalDialogId}`}
          open={Boolean(approvalDialogId)}
          consentId={approvalDialogId}
          purposes={approvalConsentQuery.data?.purposes ?? []}
          loading={approveMutation.isPending || approvalConsentQuery.isLoading}
          onClose={() => setApprovalDialogId(null)}
          onConfirm={(selectedOptionalElements) => {
            if (!approvalConsentQuery.data) return
            approveMutation.mutate(
              { consentID: approvalDialogId, selectedOptionalElements, consentDetail: approvalConsentQuery.data },
              { onSuccess: () => setApprovalDialogId(null) },
            )
          }}
        />
      ) : null}
    </Box>
  )
}

export default MyConsentsPage
