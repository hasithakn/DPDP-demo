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
  IconButton,
  ListingTable,
  Stack,
  TablePagination,
  TextField,
  Tooltip,
  Typography,
} from '@wso2/oxygen-ui'
import { Eye, ShieldX, CircleCheckBig } from '@wso2/oxygen-ui-icons-react'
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
import {
  getConsentStatusChipColor,
  getConsentStatusLabelKey,
} from '../consent-registry/utils/statusChip'
import { formatEpochTimestamp, formatIsoDateTime } from '../../utils/dateTime'
import type { ConsentRecord } from '../../types/consent'
import { useAuth } from '../../context/AuthContext'

const DATE_TIME_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
}

const ROWS_PER_PAGE = 10

function MyConsentsPage(): React.JSX.Element {
  const { t } = useTranslation('common')
  const navigate = useNavigate()
  const location = useLocation()
  const { session } = useAuth()

  const [revokeDialogId, setRevokeDialogId] = useState<string | null>(null)
  const [approvalDialogId, setApprovalDialogId] = useState<string | null>(null)
  const [page, setPage] = useState(0)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [showWelcome, setShowWelcome] = useState(
    (location.state as { registered?: boolean } | null)?.registered === true,
  )

  useEffect(() => {
    if (!showWelcome) return
    const timer = setTimeout(() => setShowWelcome(false), 5000)
    return () => clearTimeout(timer)
  }, [showWelcome])

  const consentListQuery = useConsentListQuery(
    { status: 'All', startDate, endDate, consentType: '', userId: session?.username ?? '' },
    0,
    200,
  )
  const revokeMutation = useRevokeConsentMutation()
  const approveMutation = useApproveConsentMutation()
  const approvalConsentQuery = useConsentDetailQuery(approvalDialogId ?? undefined)

  const rows = consentListQuery.data?.rows ?? []
  const activeAndPast = rows.filter((r) => ['ACTIVE', 'REVOKED', 'EXPIRED'].includes(r.status))
  const delegated = rows.filter((r) => r.status === 'CREATED' && r.canApprove)

  const pagedRows = activeAndPast.slice(page * ROWS_PER_PAGE, (page + 1) * ROWS_PER_PAGE)

  const handleRowClick = (id: string): void => {
    navigate(`/customer/consents/${encodeURIComponent(id)}`)
  }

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
            {t('customer.consents.welcome')}
          </Alert>
        )}

        {/* ── Pending Approval ── */}
        {!consentListQuery.isLoading && delegated.length > 0 && (
          <Box sx={{ border: 2, borderColor: 'warning.main', borderRadius: 2, overflow: 'hidden' }}>
            <Box
              sx={{
                px: 2.5,
                py: 1.5,
                bgcolor: 'warning.main',
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
              }}
            >
              <Typography
                variant="subtitle1"
                fontWeight={800}
                sx={{ color: 'warning.contrastText', flex: 1 }}
              >
                ⏳ {t('customer.consents.pendingApproval')}
              </Typography>
              <Chip
                label={delegated.length}
                size="small"
                sx={{
                  bgcolor: 'warning.contrastText',
                  color: 'warning.main',
                  fontWeight: 800,
                  height: 22,
                  '& .MuiChip-label': { px: 1 },
                }}
              />
            </Box>
            <Box
              sx={{
                px: 2.5,
                py: 1,
                bgcolor: 'warning.50',
                borderBottom: 1,
                borderColor: 'warning.light',
              }}
            >
              <Typography variant="caption" color="text.secondary">
                {t('customer.consents.pendingApprovalInfo')}
              </Typography>
            </Box>
            <Stack spacing={0}>
              {delegated.map((record: ConsentRecord, idx: number) => (
                <Box
                  key={record.id}
                  sx={{
                    px: 2.5,
                    py: 2,
                    borderTop: idx === 0 ? 0 : 1,
                    borderColor: 'divider',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 2,
                    flexWrap: 'wrap',
                    bgcolor: 'background.paper',
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                >
                  <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="subtitle2" fontWeight={700} noWrap>
                      {record.purposes.join(', ') || record.type}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {t('customer.consents.consentIdLabel')}: {record.id}
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
                    <Button
                      size="small"
                      variant="contained"
                      color="success"
                      onClick={() => setApprovalDialogId(record.id)}
                    >
                      {t('customer.consents.approve')}
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      color="error"
                      onClick={() => revokeMutation.mutate(record.id)}
                    >
                      {t('customer.consents.decline')}
                    </Button>
                  </Stack>
                </Box>
              ))}
            </Stack>
          </Box>
        )}

        {/* ── Date filter ── */}
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
          <TextField
            label={t('consentRegistry.filters.startDate')}
            type="date"
            size="small"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value)
              setPage(0)
            }}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ minWidth: 160 }}
          />
          <TextField
            label={t('consentRegistry.filters.endDate')}
            type="date"
            size="small"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value)
              setPage(0)
            }}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ minWidth: 160 }}
          />
          {(startDate || endDate) && (
            <Button
              size="small"
              variant="text"
              onClick={() => {
                setStartDate('')
                setEndDate('')
                setPage(0)
              }}
            >
              {t('consentRegistry.filters.clear')}
            </Button>
          )}
        </Box>

        {/* ── Consents table ── */}
        {consentListQuery.isError ? (
          <Typography color="error.main">{t('customer.consents.error')}</Typography>
        ) : !consentListQuery.isLoading && activeAndPast.length === 0 && delegated.length === 0 ? (
          <Typography color="text.secondary">{t('customer.consents.empty')}</Typography>
        ) : (
          <ListingTable.Provider
            density="standard"
            page={page}
            rowsPerPage={ROWS_PER_PAGE}
            totalCount={activeAndPast.length}
            selected={[]}
            sortField="updatedAt"
            sortDirection="desc"
            isSelected={() => false}
            onBulkDelete={() => {}}
            onClearSelection={() => {}}
            onDensityChange={() => {}}
            onPageChange={setPage}
            onRowsPerPageChange={() => {}}
            onSearchChange={() => {}}
            onSelectAll={() => {}}
            onSelectionChange={() => {}}
            onSortChange={() => {}}
          >
            <ListingTable.Container sx={{ minWidth: 800 }}>
              <ListingTable
                density="standard"
                variant="table"
                aria-label={t('customer.consents.title')}
                sx={{ tableLayout: 'fixed' }}
              >
                <ListingTable.Head>
                  <ListingTable.Row>
                    <ListingTable.Cell sx={{ width: '34%' }}>
                      {t('consentRegistry.table.headers.purposes')}
                    </ListingTable.Cell>
                    <ListingTable.Cell sx={{ width: '11%' }}>
                      {t('consentRegistry.table.headers.type')}
                    </ListingTable.Cell>
                    <ListingTable.Cell sx={{ width: '13%' }}>
                      {t('consentRegistry.table.headers.status')}
                    </ListingTable.Cell>
                    <ListingTable.Cell sx={{ width: '16%' }}>
                      {t('consentRegistry.table.headers.updated')}
                    </ListingTable.Cell>
                    <ListingTable.Cell sx={{ width: '16%' }}>
                      {t('consentRegistry.table.headers.expiration')}
                    </ListingTable.Cell>
                    <ListingTable.Cell align="center" sx={{ width: '10%' }}>
                      {t('consentRegistry.table.headers.actions')}
                    </ListingTable.Cell>
                  </ListingTable.Row>
                </ListingTable.Head>

                <ListingTable.Body>
                  {consentListQuery.isLoading
                    ? Array.from({ length: 5 }, (_, i) => (
                        <ListingTable.Row key={`skeleton-${i}`} variant="table">
                          <ListingTable.Cell>
                            <Box sx={{ height: 24, bgcolor: 'action.hover', borderRadius: 1 }} />
                          </ListingTable.Cell>
                          <ListingTable.Cell>
                            <Box
                              sx={{
                                height: 20,
                                width: '70%',
                                bgcolor: 'action.hover',
                                borderRadius: 1,
                              }}
                            />
                          </ListingTable.Cell>
                          <ListingTable.Cell>
                            <Box
                              sx={{
                                height: 24,
                                width: 72,
                                bgcolor: 'action.hover',
                                borderRadius: 1,
                              }}
                            />
                          </ListingTable.Cell>
                          <ListingTable.Cell>
                            <Box
                              sx={{
                                height: 20,
                                width: '86%',
                                bgcolor: 'action.hover',
                                borderRadius: 1,
                              }}
                            />
                          </ListingTable.Cell>
                          <ListingTable.Cell>
                            <Box
                              sx={{
                                height: 20,
                                width: '86%',
                                bgcolor: 'action.hover',
                                borderRadius: 1,
                              }}
                            />
                          </ListingTable.Cell>
                          <ListingTable.Cell align="center">
                            <Box
                              sx={{
                                height: 24,
                                width: 48,
                                bgcolor: 'action.hover',
                                borderRadius: 1,
                                mx: 'auto',
                              }}
                            />
                          </ListingTable.Cell>
                        </ListingTable.Row>
                      ))
                    : pagedRows.map((row: ConsentRecord) => (
                        <ListingTable.Row
                          key={row.id}
                          hover
                          variant="table"
                          onClick={() => handleRowClick(row.id)}
                          sx={{ cursor: 'pointer' }}
                        >
                          <ListingTable.Cell sx={{ fontWeight: 500 }}>
                            <Box
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 0.75,
                                flexWrap: 'wrap',
                              }}
                            >
                              {row.purposes.slice(0, 2).map((p) => (
                                <Chip key={p} size="small" label={p} variant="outlined" />
                              ))}
                              {row.purposes.length > 2 && (
                                <Chip
                                  size="small"
                                  color="primary"
                                  variant="outlined"
                                  label={`+${row.purposes.length - 2} more`}
                                />
                              )}
                            </Box>
                          </ListingTable.Cell>
                          <ListingTable.Cell>{row.type}</ListingTable.Cell>
                          <ListingTable.Cell>
                            <Chip
                              size="small"
                              color={getConsentStatusChipColor(row.status)}
                              label={t(
                                `consentRegistry.status.${getConsentStatusLabelKey(row.status)}`,
                              )}
                              variant="filled"
                            />
                          </ListingTable.Cell>
                          <ListingTable.Cell>
                            {formatIsoDateTime(row.updatedAt, DATE_TIME_FORMAT_OPTIONS)}
                          </ListingTable.Cell>
                          <ListingTable.Cell
                            sx={row.expirationTime === 0 ? { color: 'text.disabled' } : undefined}
                          >
                            {row.expirationTime === 0
                              ? t('consentRegistry.table.notApplicable')
                              : formatEpochTimestamp(row.expirationTime, DATE_TIME_FORMAT_OPTIONS)}
                          </ListingTable.Cell>
                          <ListingTable.Cell align="center">
                            <ListingTable.RowActions visibility="always">
                              <Tooltip title={t('consentRegistry.actions.view')}>
                                <IconButton
                                  size="small"
                                  aria-label={t('consentRegistry.actions.view')}
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleRowClick(row.id)
                                  }}
                                >
                                  <Eye size={16} />
                                </IconButton>
                              </Tooltip>
                              {row.canApprove ? (
                                <Tooltip title={t('consentRegistry.actions.approve')}>
                                  <span>
                                    <IconButton
                                      size="small"
                                      color="warning"
                                      aria-label={t('consentRegistry.actions.approve')}
                                      disabled={approveMutation.isPending}
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        setApprovalDialogId(row.id)
                                      }}
                                    >
                                      <CircleCheckBig size={16} />
                                    </IconButton>
                                  </span>
                                </Tooltip>
                              ) : (
                                <Tooltip title={t('consentRegistry.actions.revoke')}>
                                  <span>
                                    <IconButton
                                      size="small"
                                      color="error"
                                      aria-label={t('consentRegistry.actions.revoke')}
                                      disabled={!row.canRevoke || revokeMutation.isPending}
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        setRevokeDialogId(row.id)
                                      }}
                                    >
                                      <ShieldX size={16} />
                                    </IconButton>
                                  </span>
                                </Tooltip>
                              )}
                            </ListingTable.RowActions>
                          </ListingTable.Cell>
                        </ListingTable.Row>
                      ))}
                </ListingTable.Body>
              </ListingTable>

              <TablePagination
                component="div"
                count={activeAndPast.length}
                page={page}
                rowsPerPage={ROWS_PER_PAGE}
                rowsPerPageOptions={[ROWS_PER_PAGE]}
                onPageChange={(_, nextPage) => setPage(nextPage)}
                onRowsPerPageChange={() => {}}
              />
            </ListingTable.Container>
          </ListingTable.Provider>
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
          authorizations={approvalConsentQuery.data?.authorizations}
          loading={approveMutation.isPending || approvalConsentQuery.isLoading}
          onClose={() => setApprovalDialogId(null)}
          onConfirm={(selectedOptionalElements) => {
            if (!approvalConsentQuery.data) return
            approveMutation.mutate(
              {
                consentID: approvalDialogId,
                selectedOptionalElements,
                consentDetail: approvalConsentQuery.data,
              },
              { onSuccess: () => setApprovalDialogId(null) },
            )
          }}
        />
      ) : null}
    </Box>
  )
}

export default MyConsentsPage
