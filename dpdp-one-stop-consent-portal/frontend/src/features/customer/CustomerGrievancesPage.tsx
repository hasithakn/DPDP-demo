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
  Typography,
} from '@wso2/oxygen-ui'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import HeaderBreadcrumbs from '../../components/layout/main-layout/HeaderBreadcrumbs'
import { formatIsoDateTime } from '../../utils/dateTime'
import { portalRequest } from '../../utils/portalApiClient'
import { useAuth } from '../../context/AuthContext'

interface Grievance {
  id: string
  subject: string
  description: string
  submitted: string
  deadline: string
  status: 'Open' | 'In Progress' | 'Resolved'
  notes: string
}

function getStatusChipColor(status: Grievance['status']): 'warning' | 'info' | 'success' | 'default' {
  switch (status) {
    case 'Open': return 'warning'
    case 'In Progress': return 'info'
    case 'Resolved': return 'success'
    default: return 'default'
  }
}

function getDaysRemaining(deadline: string): number {
  const diff = new Date(deadline).getTime() - Date.now()
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
}

function CustomerGrievancesPage(): React.JSX.Element {
  const { t } = useTranslation('common')
  const { session } = useAuth()
  const queryClient = useQueryClient()
  const [selected, setSelected] = useState<Grievance | null>(null)
  const [resolvedId, setResolvedId] = useState<string | null>(null)

  const query = useQuery<Grievance[]>({
    queryKey: ['my-grievances', session?.username],
    queryFn: () =>
      portalRequest<Grievance[]>(`/api/grievances?userId=${encodeURIComponent(session?.username ?? '')}`),
    enabled: Boolean(session?.username),
  })

  const resolveMutation = useMutation({
    mutationFn: (id: string) =>
      portalRequest<Grievance>(`/api/grievances/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'Resolved' }),
      }),
    onSuccess: async (_, id) => {
      await queryClient.invalidateQueries({ queryKey: ['my-grievances', session?.username] })
      setResolvedId(id)
      setSelected((prev) => (prev ? { ...prev, status: 'Resolved' } : null))
    },
  })

  const grievances = query.data ?? []

  return (
    <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
      <Stack spacing={3}>
        <Stack spacing={1}>
          <HeaderBreadcrumbs />
          <Typography variant="h4" fontWeight={700}>
            {t('sidebar.myGrievances')}
          </Typography>
        </Stack>

        {query.isLoading ? (
          <Typography color="text.secondary">Loading…</Typography>
        ) : grievances.length === 0 ? (
          <Card sx={{ boxShadow: 1 }}>
            <CardContent>
              <Stack spacing={2} alignItems="center" sx={{ py: 4 }}>
                <Typography color="text.secondary">You have not submitted any concerns yet.</Typography>
                <Button variant="contained" component={Link} to="/customer/grievance">
                  File a Concern
                </Button>
              </Stack>
            </CardContent>
          </Card>
        ) : (
          <Stack spacing={2}>
            {grievances.map((g) => {
              const daysLeft = getDaysRemaining(g.deadline)
              return (
                <Card key={g.id} sx={{ boxShadow: 1 }}>
                  <CardContent>
                    <Box
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr auto' },
                        gap: 2,
                        alignItems: 'center',
                      }}
                    >
                      <Stack spacing={0.5}>
                        <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                          Ticket
                        </Typography>
                        <Typography variant="body2" fontWeight={600}>{g.id}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {formatIsoDateTime(g.submitted, { dateStyle: 'medium' })}
                        </Typography>
                      </Stack>

                      <Stack spacing={0.5}>
                        <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                          Subject
                        </Typography>
                        <Typography variant="body2">{g.subject}</Typography>
                        {g.status !== 'Resolved' && (
                          <Typography
                            variant="caption"
                            color={daysLeft < 14 ? 'error.main' : 'text.secondary'}
                            fontWeight={daysLeft < 14 ? 700 : 400}
                          >
                            {daysLeft} days remaining
                          </Typography>
                        )}
                      </Stack>

                      <Stack spacing={1} alignItems={{ xs: 'flex-start', sm: 'flex-end' }}>
                        <Chip
                          label={g.status}
                          color={getStatusChipColor(g.status)}
                          size="small"
                          variant="outlined"
                        />
                        <Button size="small" variant="outlined" onClick={() => { setSelected(g); setResolvedId(null) }}>
                          View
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

      <Dialog open={Boolean(selected)} onClose={() => setSelected(null)} maxWidth="sm" fullWidth>
        {selected ? (
          <>
            <DialogTitle>
              <Stack direction="row" spacing={1} alignItems="center">
                <Typography variant="h6" fontWeight={700}>{selected.id}</Typography>
                <Chip label={selected.status} color={getStatusChipColor(selected.status)} size="small" variant="outlined" />
              </Stack>
            </DialogTitle>
            <Divider />
            <DialogContent>
              <Stack spacing={3} sx={{ pt: 1 }}>
                {resolvedId ? (
                  <Alert severity="success">Your concern has been marked as resolved.</Alert>
                ) : null}

                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.5 }}>
                    Subject
                  </Typography>
                  <Typography variant="body2">{selected.subject}</Typography>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.5 }}>
                    Description
                  </Typography>
                  <Typography variant="body2">{selected.description}</Typography>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.5 }}>
                    Deadline
                  </Typography>
                  <Typography variant="body2">
                    {formatIsoDateTime(selected.deadline, { dateStyle: 'long' })}
                    {selected.status !== 'Resolved' && (
                      <Box component="span" sx={{ ml: 1, color: getDaysRemaining(selected.deadline) < 14 ? 'error.main' : 'text.secondary' }}>
                        ({getDaysRemaining(selected.deadline)} days remaining)
                      </Box>
                    )}
                  </Typography>
                </Box>

                {selected.notes ? (
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.5 }}>
                      Notes from DPO
                    </Typography>
                    <Typography variant="body2">{selected.notes}</Typography>
                  </Box>
                ) : null}
              </Stack>
            </DialogContent>
            <Divider />
            <DialogActions sx={{ p: 2, gap: 1 }}>
              <Button variant="outlined" onClick={() => setSelected(null)}>Close</Button>
              {selected.status !== 'Resolved' && (
                <Button
                  variant="contained"
                  color="success"
                  disabled={resolveMutation.isPending}
                  onClick={() => resolveMutation.mutate(selected.id)}
                >
                  Mark as Resolved
                </Button>
              )}
            </DialogActions>
          </>
        ) : null}
      </Dialog>
    </Box>
  )
}

export default CustomerGrievancesPage
