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
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Stack,
  TextField,
  Typography,
} from '@wso2/oxygen-ui'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import HeaderBreadcrumbs from '../../components/layout/main-layout/HeaderBreadcrumbs'
import { formatIsoDateTime } from '../../utils/dateTime'
import { portalRequest } from '../../utils/portalApiClient'

interface Grievance {
  id: string
  userId?: string
  customer: string
  subject: string
  description: string
  submitted: string
  deadline: string
  status: 'Open' | 'In Progress' | 'Resolved'
  notes: string
}

type GrievanceStatus = 'All' | 'Open' | 'In Progress' | 'Resolved'

function getStatusChipColor(
  status: Grievance['status'],
): 'warning' | 'info' | 'success' | 'default' {
  switch (status) {
    case 'Open':
      return 'warning'
    case 'In Progress':
      return 'info'
    case 'Resolved':
      return 'success'
    default:
      return 'default'
  }
}

function getDaysRemaining(deadline: string): number {
  const diff = new Date(deadline).getTime() - Date.now()
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
}

function GrievancesPage(): React.JSX.Element {
  const { t } = useTranslation('common')
  const queryClient = useQueryClient()
  const [filterStatus, setFilterStatus] = useState<GrievanceStatus>('All')
  const [selectedGrievance, setSelectedGrievance] = useState<Grievance | null>(null)
  const [notes, setNotes] = useState<string>('')
  const [resolvedAlert, setResolvedAlert] = useState<string | null>(null)

  const grievancesQuery = useQuery<Grievance[]>({
    queryKey: ['grievances'],
    queryFn: () => portalRequest<Grievance[]>('/api/grievances'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Grievance> }) =>
      portalRequest<Grievance>(`/api/grievances/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['grievances'] })
    },
  })

  const grievances = grievancesQuery.data ?? []

  const statusOptions: GrievanceStatus[] = ['All', 'Open', 'In Progress', 'Resolved']

  const filtered =
    filterStatus === 'All'
      ? grievances
      : grievances.filter((g) => g.status === filterStatus)

  const handleOpenDetail = (grievance: Grievance): void => {
    setSelectedGrievance(grievance)
    setNotes(grievance.notes)
    setResolvedAlert(null)
  }

  const handleCloseDetail = (): void => {
    setSelectedGrievance(null)
    setNotes('')
  }

  const handleMarkResolved = (): void => {
    if (!selectedGrievance) return
    updateMutation.mutate(
      { id: selectedGrievance.id, data: { status: 'Resolved', notes } },
      {
        onSuccess: () => {
          setSelectedGrievance((prev) => (prev ? { ...prev, status: 'Resolved', notes } : null))
          setResolvedAlert(selectedGrievance.id)
        },
      },
    )
  }

  return (
    <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
      <Stack spacing={3}>
        <Stack spacing={1}>
          <HeaderBreadcrumbs />
          <Typography variant="h4" fontWeight={700}>
            {t('grievances.title')}
          </Typography>
        </Stack>

        <Stack direction="row" spacing={1} flexWrap="wrap">
          {statusOptions.map((status) => (
            <Button
              key={status}
              variant={filterStatus === status ? 'contained' : 'outlined'}
              size="small"
              onClick={() => setFilterStatus(status)}
            >
              {status === 'All' ? t('grievances.filterAll') : status}
            </Button>
          ))}
        </Stack>

        {filtered.length === 0 ? (
          <Typography color="text.secondary">{t('grievances.empty')}</Typography>
        ) : (
          <Stack spacing={2}>
            {filtered.map((grievance) => {
              const daysLeft = getDaysRemaining(grievance.deadline)
              return (
                <Card key={grievance.id} sx={{ boxShadow: 1 }}>
                  <CardContent>
                    <Box
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr auto' },
                        gap: 2,
                        alignItems: 'center',
                      }}
                    >
                      <Stack spacing={0.5}>
                        <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                          {t('grievances.columns.ticketId')}
                        </Typography>
                        <Typography variant="body2" fontWeight={600}>
                          {grievance.id}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {grievance.customer}
                        </Typography>
                      </Stack>

                      <Stack spacing={0.5}>
                        <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                          {t('grievances.columns.subject')}
                        </Typography>
                        <Typography variant="body2">{grievance.subject}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {t('grievances.columns.submitted')}: {formatIsoDateTime(grievance.submitted, { dateStyle: 'medium' })}
                        </Typography>
                      </Stack>

                      <Stack spacing={0.5}>
                        <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                          {t('grievances.columns.deadline')}
                        </Typography>
                        <Typography variant="body2">
                          {formatIsoDateTime(grievance.deadline, { dateStyle: 'medium' })}
                        </Typography>
                        {grievance.status !== 'Resolved' && (
                          <Typography
                            variant="caption"
                            color={daysLeft < 14 ? 'error.main' : 'text.secondary'}
                            fontWeight={daysLeft < 14 ? 700 : 400}
                          >
                            {daysLeft} days remaining
                          </Typography>
                        )}
                      </Stack>

                      <Stack spacing={1} alignItems="flex-end">
                        <Chip
                          label={grievance.status}
                          color={getStatusChipColor(grievance.status)}
                          size="small"
                          variant="outlined"
                        />
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => handleOpenDetail(grievance)}
                        >
                          {t('grievances.viewDetail')}
                        </Button>
                      </Stack>
                    </Box>
                  </CardContent>
                </Card>
              )
            })}
          </Stack>
        )}
      </Stack>

      <Dialog
        open={Boolean(selectedGrievance)}
        onClose={handleCloseDetail}
        maxWidth="sm"
        fullWidth
      >
        {selectedGrievance ? (
          <>
            <DialogTitle>
              <Stack direction="row" spacing={1} alignItems="center">
                <Typography variant="h6" fontWeight={700}>
                  {selectedGrievance.id}
                </Typography>
                <Chip
                  label={selectedGrievance.status}
                  color={getStatusChipColor(selectedGrievance.status)}
                  size="small"
                  variant="outlined"
                />
              </Stack>
            </DialogTitle>
            <Divider />
            <DialogContent>
              <Stack spacing={3} sx={{ pt: 1 }}>
                {resolvedAlert ? (
                  <Alert severity="success">Grievance {resolvedAlert} marked as resolved.</Alert>
                ) : null}

                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.5 }}>
                    {t('grievances.detail.customerRef')}
                  </Typography>
                  <Typography variant="body2">{selectedGrievance.customer}</Typography>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.5 }}>
                    {t('grievances.columns.subject')}
                  </Typography>
                  <Typography variant="body2">{selectedGrievance.subject}</Typography>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.5 }}>
                    {t('grievances.detail.complaint')}
                  </Typography>
                  <Typography variant="body2">{selectedGrievance.description}</Typography>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.5 }}>
                    {t('grievances.detail.deadline')}
                  </Typography>
                  <Typography variant="body2">
                    {formatIsoDateTime(selectedGrievance.deadline, { dateStyle: 'long' })}
                    {selectedGrievance.status !== 'Resolved' && (
                      <Box component="span" sx={{ ml: 1, color: getDaysRemaining(selectedGrievance.deadline) < 14 ? 'error.main' : 'text.secondary' }}>
                        ({getDaysRemaining(selectedGrievance.deadline)} days remaining)
                      </Box>
                    )}
                  </Typography>
                </Box>

                <TextField
                  label={t('grievances.detail.internalNotes')}
                  multiline
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t('grievances.detail.notesPlaceholder')}
                  fullWidth
                  disabled={selectedGrievance.status === 'Resolved'}
                />
              </Stack>
            </DialogContent>
            <Divider />
            <DialogActions sx={{ p: 2, gap: 1 }}>
              <Button variant="outlined" onClick={handleCloseDetail}>
                {t('grievances.detail.back')}
              </Button>
              {selectedGrievance.status !== 'Resolved' && (
                <Button
                  variant="contained"
                  color="success"
                  onClick={handleMarkResolved}
                >
                  {t('grievances.detail.markResolved')}
                </Button>
              )}
            </DialogActions>
          </>
        ) : null}
      </Dialog>
    </Box>
  )
}

export default GrievancesPage
