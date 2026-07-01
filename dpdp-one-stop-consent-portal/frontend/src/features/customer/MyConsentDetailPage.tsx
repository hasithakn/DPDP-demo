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
  Card,
  CardContent,
  CardHeader,
  Chip,
  Divider,
  Skeleton,
  Stack,
  Typography,
} from '@wso2/oxygen-ui'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import HeaderBreadcrumbs from '../../components/layout/main-layout/HeaderBreadcrumbs'
import ConsentRevocationDialog from '../consent-registry/components/ConsentRevocationDialog'
import ConsentApprovalDialog from '../consent-registry/components/ConsentApprovalDialog'
import ConsentMetadataCard from '../consent-registry/components/details/ConsentMetadataCard'
import ConsentPurposesSection from '../consent-registry/components/details/ConsentPurposesSection'
import ConsentHistoryModal from '../consent-registry/components/ConsentHistoryModal'
import {
  useConsentDetailQuery,
  useRevokeConsentMutation,
  useApproveConsentMutation,
} from '../consent-registry/hooks/useConsentQueries'
import { getConsentStatusChipColor } from '../consent-registry/utils/statusChip'
import { formatEpochTimestamp } from '../../utils/dateTime'
import type { ConsentAuthorizationResource } from '../../types/consent'

function isDelegationConsent(authorizations: ConsentAuthorizationResource[] | undefined): boolean {
  if (!authorizations?.length) return false
  return authorizations.some((a) => a.type === 'delegate' || a.type === 'delegate_subject')
}

function DelegationCard({
  authorizations,
}: {
  authorizations: ConsentAuthorizationResource[]
}): React.JSX.Element {
  const { t } = useTranslation('common')
  const delegate = authorizations.find((a) => a.type === 'delegate')
  const subject = authorizations.find((a) => a.type === 'delegate_subject')
  const subjectResources = subject?.resources as Record<string, string> | undefined

  return (
    <Card sx={{ boxShadow: 1 }}>
      <CardHeader
        title={
          <Typography variant="subtitle1" fontWeight={700}>
            {t('customer.consentDetail.delegation.title')}
          </Typography>
        }
        sx={{ pb: 0 }}
      />
      <Divider sx={{ mt: 2 }} />
      <CardContent sx={{ pt: 2 }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            gap: 3,
          }}
        >
          {delegate && (
            <Box>
              <Typography
                variant="caption"
                color="text.secondary"
                fontWeight={700}
                sx={{ display: 'block', mb: 0.5, textTransform: 'uppercase', letterSpacing: 0.5 }}
              >
                {t('customer.consentDetail.delegation.guardian')}
              </Typography>
              <Typography variant="body2" fontWeight={500}>
                {delegate.userId}
              </Typography>
              <Chip
                label={delegate.status}
                color={getConsentStatusChipColor(delegate.status)}
                size="small"
                variant="outlined"
                sx={{ mt: 0.5 }}
              />
            </Box>
          )}
          {subject && (
            <Box>
              <Typography
                variant="caption"
                color="text.secondary"
                fontWeight={700}
                sx={{ display: 'block', mb: 0.5, textTransform: 'uppercase', letterSpacing: 0.5 }}
              >
                {t('customer.consentDetail.delegation.subjectChild')}
              </Typography>
              <Typography variant="body2" fontWeight={500}>
                {subject.userId}
              </Typography>
              <Chip
                label={subject.status}
                color={getConsentStatusChipColor(subject.status)}
                size="small"
                variant="outlined"
                sx={{ mt: 0.5 }}
              />
            </Box>
          )}
          {subjectResources?.delegationType && (
            <Box>
              <Typography
                variant="caption"
                color="text.secondary"
                fontWeight={700}
                sx={{ display: 'block', mb: 0.5, textTransform: 'uppercase', letterSpacing: 0.5 }}
              >
                {t('customer.consentDetail.delegation.type')}
              </Typography>
              <Typography variant="body2" fontWeight={500} sx={{ textTransform: 'capitalize' }}>
                {subjectResources.delegationType.replace(/_/g, ' ')}
              </Typography>
            </Box>
          )}
          {subjectResources?.revocationPolicy && (
            <Box>
              <Typography
                variant="caption"
                color="text.secondary"
                fontWeight={700}
                sx={{ display: 'block', mb: 0.5, textTransform: 'uppercase', letterSpacing: 0.5 }}
              >
                {t('customer.consentDetail.delegation.revocationPolicy')}
              </Typography>
              <Typography variant="body2" fontWeight={500}>
                {subjectResources.revocationPolicy}
              </Typography>
            </Box>
          )}
        </Box>
      </CardContent>
    </Card>
  )
}

function MyConsentDetailPage(): React.JSX.Element {
  const { t } = useTranslation('common')
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const consentDetailQuery = useConsentDetailQuery(id)
  const revokeMutation = useRevokeConsentMutation()
  const approveMutation = useApproveConsentMutation()
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false)
  const [approveDialogOpen, setApproveDialogOpen] = useState(false)
  const [historyModalOpen, setHistoryModalOpen] = useState(false)

  if (!id) {
    return (
      <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
        <Typography color="text.secondary">{t('customer.consentDetail.notFound')}</Typography>
      </Box>
    )
  }

  if (consentDetailQuery.isLoading) {
    return (
      <Box
        component="main"
        sx={{ p: { xs: 2, md: 4 }, display: 'flex', flexDirection: 'column', gap: 3 }}
      >
        <Stack spacing={1}>
          <HeaderBreadcrumbs />
          <Skeleton variant="text" width={260} height={48} />
        </Stack>
        <Skeleton variant="rounded" height={120} />
        <Skeleton variant="rounded" height={200} />
      </Box>
    )
  }

  const detail = consentDetailQuery.data

  if (consentDetailQuery.isError || !detail) {
    return (
      <Box
        component="main"
        sx={{ p: { xs: 2, md: 4 }, display: 'flex', flexDirection: 'column', gap: 2 }}
      >
        <Typography color="error.main">{t('consentRegistry.messages.loadFailed')}</Typography>
        <Button variant="outlined" onClick={() => navigate('/customer/consents')}>
          {t('customer.consentDetail.back')}
        </Button>
      </Box>
    )
  }

  const isActive = detail.status === 'ACTIVE'
  const isPending = detail.status === 'CREATED'
  const isDelegation = isDelegationConsent(detail.authorizations)
  const actor = detail.authorizations?.[0]?.userId ?? 'you'

  const auditEvents = (() => {
    if (detail.statusHistory && detail.statusHistory.length > 0) {
      const sorted = [...detail.statusHistory]
        .sort((a, b) => a.actionTime - b.actionTime)
        .map((entry) => ({
          status: entry.currentStatus.toUpperCase(),
          timestamp: entry.actionTime,
          actor: entry.actionBy ?? actor,
        }))
      // CONSENT_STATUS_AUDIT records transitions only — prepend CREATED if absent
      if (sorted[0].status !== 'CREATED') {
        sorted.unshift({ status: 'CREATED', timestamp: detail.createdTime, actor })
      }
      return sorted
    }
    return [
      { status: 'CREATED', timestamp: detail.createdTime, actor },
      ...(detail.status === 'REVOKED' || detail.status === 'EXPIRED'
        ? [{ status: 'ACTIVE', timestamp: detail.createdTime, actor }]
        : []),
      ...(detail.status !== 'CREATED'
        ? [{ status: detail.status.toUpperCase(), timestamp: detail.updatedTime, actor }]
        : []),
    ]
  })()

  return (
    <Box
      component="main"
      sx={{ p: { xs: 2, md: 4 }, display: 'flex', flexDirection: 'column', gap: 3 }}
    >
      <Box sx={{ position: 'relative' }}>
        <Stack spacing={1}>
          <HeaderBreadcrumbs />
          <Typography variant="h4" fontWeight={700}>
            {t('customer.consentDetail.title')}
          </Typography>
        </Stack>
        <Box
          sx={{
            mt: { xs: 2, md: 0 },
            position: { xs: 'static', md: 'absolute' },
            right: { md: 0 },
            bottom: { md: 0 },
            display: 'flex',
            gap: 1,
          }}
        >
          <Button variant="outlined" size="small" onClick={() => navigate(-1)}>
            {t('customer.consentDetail.back')}
          </Button>
          {isPending && (
            <Button
              variant="contained"
              color="success"
              size="small"
              disabled={approveMutation.isPending}
              onClick={() => setApproveDialogOpen(true)}
            >
              {t('customer.consentDetail.approveConsent')}
            </Button>
          )}
          {isActive && (
            <Button
              variant="contained"
              color="error"
              size="small"
              disabled={revokeMutation.isPending}
              onClick={() => setRevokeDialogOpen(true)}
            >
              {t('customer.consentDetail.revoke')}
            </Button>
          )}
        </Box>
      </Box>

      <ConsentMetadataCard consentId={id} detail={detail} />
      <ConsentPurposesSection purposes={detail.purposes} consentStatus={detail.status} />

      {isDelegation && detail.authorizations && (
        <DelegationCard authorizations={detail.authorizations} />
      )}

      <Card sx={{ boxShadow: 1 }}>
        <CardHeader
          title={
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="subtitle1" fontWeight={700}>
                {t('auditHistory.title')}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                — {t('auditHistory.immutabilityNote')}
              </Typography>
            </Stack>
          }
          action={
            <Button size="small" variant="outlined" onClick={() => setHistoryModalOpen(true)}>
              🔒 {t('customer.consentDetail.viewFullHistory')}
            </Button>
          }
          sx={{ pb: 0 }}
        />
        <Divider sx={{ mt: 2 }} />
        <CardContent sx={{ pt: 2 }}>
          <Stack spacing={0}>
            {auditEvents.map((event, idx) => (
              <Box
                key={`audit-${event.status}-${String(idx)}`}
                sx={{
                  display: 'flex',
                  gap: 2,
                  position: 'relative',
                  pb: idx < auditEvents.length - 1 ? 3 : 0,
                }}
              >
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <Box
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      bgcolor: 'primary.main',
                      mt: 0.5,
                      flexShrink: 0,
                    }}
                  />
                  {idx < auditEvents.length - 1 && (
                    <Box sx={{ width: 1, flex: 1, bgcolor: 'divider', mt: 0.5 }} />
                  )}
                </Box>
                <Stack spacing={0.25} sx={{ flex: 1 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="body2" fontWeight={600}>
                      {t(`auditHistory.events.${event.status}`, { defaultValue: event.status })}
                    </Typography>
                    <Chip
                      label={event.status}
                      color={getConsentStatusChipColor(event.status)}
                      size="small"
                      variant="outlined"
                    />
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {formatEpochTimestamp(event.timestamp)} · {t('auditHistory.by')} {event.actor}
                  </Typography>
                </Stack>
              </Box>
            ))}
          </Stack>
        </CardContent>
      </Card>

      <ConsentRevocationDialog
        key={`revoke-${id}-${String(revokeDialogOpen)}`}
        open={revokeDialogOpen}
        consentId={id}
        loading={revokeMutation.isPending}
        onClose={() => setRevokeDialogOpen(false)}
        onConfirm={() => {
          revokeMutation.mutate(id, {
            onSuccess: () => setRevokeDialogOpen(false),
          })
        }}
      />

      <ConsentApprovalDialog
        key={`approve-${id}-${String(approveDialogOpen)}`}
        open={approveDialogOpen}
        consentId={id}
        purposes={detail.purposes}
        authorizations={detail.authorizations}
        loading={approveMutation.isPending}
        onClose={() => setApproveDialogOpen(false)}
        onConfirm={(selectedOptionalElements) => {
          approveMutation.mutate(
            { consentID: id, selectedOptionalElements, consentDetail: detail },
            { onSuccess: () => setApproveDialogOpen(false) },
          )
        }}
      />

      {historyModalOpen && (
        <ConsentHistoryModal
          open={historyModalOpen}
          consent={detail}
          onClose={() => setHistoryModalOpen(false)}
        />
      )}
    </Box>
  )
}

export default MyConsentDetailPage
