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
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@wso2/oxygen-ui'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import HeaderBreadcrumbs from '../../components/layout/main-layout/HeaderBreadcrumbs'
import { formatIsoDateTime } from '../../utils/dateTime'
import { portalRequest } from '../../utils/portalApiClient'
import { useAuth } from '../../context/AuthContext'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface DPORecord {
  id: string
  name: string
  email: string
  designation: string
  organization: string
}

interface Grievance {
  id: string
  subject: string
  description: string
  submitted: string
  deadline: string
  status: 'Open' | 'In Progress' | 'Resolved'
  notes: string
}

interface SubmittedGrievance {
  reference: string
  deadline: string
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function addDays(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toLocaleDateString(undefined, { dateStyle: 'long' })
}

function getStatusChipColor(status: Grievance['status']): 'warning' | 'info' | 'success' | 'default' {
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

// ---------------------------------------------------------------------------
// Subject options (hardcoded English — no i18n keys needed)
// ---------------------------------------------------------------------------

const SUBJECT_OPTIONS = [
  { value: 'dataBreach', label: 'Data Breach' },
  { value: 'incorrectData', label: 'Incorrect or Inaccurate Data' },
  { value: 'consentNotHonoured', label: 'Consent Not Honoured' },
  { value: 'unlawfulProcessing', label: 'Unlawful or Excessive Processing' },
  { value: 'other', label: 'Other' },
]

// ---------------------------------------------------------------------------
// Tab 0 — My Concerns (list)
// ---------------------------------------------------------------------------

function MyConcernsTab({ onFileConcern }: { onFileConcern: () => void }): React.JSX.Element {
  const { session } = useAuth()
  const queryClient = useQueryClient()
  const [selected, setSelected] = useState<Grievance | null>(null)
  const [resolvedId, setResolvedId] = useState<string | null>(null)

  const query = useQuery<Grievance[]>({
    queryKey: ['my-grievances', session?.username],
    queryFn: () =>
      portalRequest<Grievance[]>(
        `/api/grievances?userId=${encodeURIComponent(session?.username ?? '')}`,
      ),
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

  const handleOpenDialog = (g: Grievance): void => {
    setSelected(g)
    setResolvedId(null)
  }

  return (
    <>
      {query.isLoading ? (
        <Typography color="text.secondary">Loading…</Typography>
      ) : grievances.length === 0 ? (
        <Card sx={{ boxShadow: 1 }}>
          <CardContent>
            <Stack spacing={2} alignItems="center" sx={{ py: 4 }}>
              <Typography color="text.secondary">No concerns filed yet.</Typography>
              <Button variant="contained" onClick={onFileConcern}>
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
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        fontWeight={700}
                        sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}
                      >
                        Ticket
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {g.id}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatIsoDateTime(g.submitted, { dateStyle: 'medium' })}
                      </Typography>
                    </Stack>

                    <Stack spacing={0.5}>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        fontWeight={700}
                        sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}
                      >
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
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => handleOpenDialog(g)}
                      >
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

      {/* Detail dialog */}
      <Dialog open={Boolean(selected)} onClose={() => setSelected(null)} maxWidth="sm" fullWidth>
        {selected ? (
          <>
            <DialogTitle>
              <Stack direction="row" spacing={1} alignItems="center">
                <Typography variant="h6" fontWeight={700}>
                  {selected.id}
                </Typography>
                <Chip
                  label={selected.status}
                  color={getStatusChipColor(selected.status)}
                  size="small"
                  variant="outlined"
                />
              </Stack>
            </DialogTitle>
            <Divider />
            <DialogContent>
              <Stack spacing={3} sx={{ pt: 1 }}>
                {resolvedId ? (
                  <Alert severity="success">Your concern has been marked as resolved.</Alert>
                ) : null}

                <Box>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    fontWeight={700}
                    sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.5 }}
                  >
                    Subject
                  </Typography>
                  <Typography variant="body2">{selected.subject}</Typography>
                </Box>

                <Box>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    fontWeight={700}
                    sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.5 }}
                  >
                    Description
                  </Typography>
                  <Typography variant="body2">{selected.description}</Typography>
                </Box>

                <Box>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    fontWeight={700}
                    sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.5 }}
                  >
                    Deadline
                  </Typography>
                  <Typography variant="body2">
                    {formatIsoDateTime(selected.deadline, { dateStyle: 'long' })}
                    {selected.status !== 'Resolved' && (
                      <Box
                        component="span"
                        sx={{
                          ml: 1,
                          color:
                            getDaysRemaining(selected.deadline) < 14
                              ? 'error.main'
                              : 'text.secondary',
                        }}
                      >
                        ({getDaysRemaining(selected.deadline)} days remaining)
                      </Box>
                    )}
                  </Typography>
                </Box>

                {selected.notes ? (
                  <Box>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      fontWeight={700}
                      sx={{
                        textTransform: 'uppercase',
                        letterSpacing: 0.5,
                        display: 'block',
                        mb: 0.5,
                      }}
                    >
                      Notes from DPO
                    </Typography>
                    <Typography variant="body2">{selected.notes}</Typography>
                  </Box>
                ) : null}
              </Stack>
            </DialogContent>
            <Divider />
            <DialogActions sx={{ p: 2, gap: 1 }}>
              <Button variant="outlined" onClick={() => setSelected(null)}>
                Close
              </Button>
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
    </>
  )
}

// ---------------------------------------------------------------------------
// Tab 1 — File a Concern (form + DPO info)
// ---------------------------------------------------------------------------

function FileConcernTab(): React.JSX.Element {
  const { session } = useAuth()
  const queryClient = useQueryClient()
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [errors, setErrors] = useState<{ subject?: string; description?: string }>({})
  const [submitted, setSubmitted] = useState<SubmittedGrievance | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const dpoQuery = useQuery<DPORecord[]>({
    queryKey: ['dpo'],
    queryFn: () => portalRequest<DPORecord[]>('/api/dpo'),
  })

  const dpoList = dpoQuery.data ?? []

  const validate = (): boolean => {
    const newErrors: typeof errors = {}
    if (!subject) newErrors.subject = 'Please select a subject.'
    if (!description.trim()) newErrors.description = 'Please enter a description.'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    try {
      const result = await portalRequest<{ id: string }>('/api/grievances', {
        method: 'POST',
        body: JSON.stringify({
          userId: session?.username ?? '',
          customer: session?.username ?? '',
          subject,
          description,
        }),
      })
      setSubmitted({ reference: result.id, deadline: addDays(90) })
      await queryClient.invalidateQueries({ queryKey: ['my-grievances', session?.username] })
    } catch {
      setErrors((prev) => ({ ...prev, description: 'Submission failed. Please try again.' }))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = (): void => {
    setSubject('')
    setDescription('')
    setErrors({})
    setSubmitted(null)
  }

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '2fr 1fr' },
        gap: 3,
        alignItems: 'flex-start',
      }}
    >
      {/* LEFT: Form card */}
      <Card sx={{ boxShadow: 1 }}>
        <CardContent>
          {submitted ? (
            <Stack spacing={3}>
              <Alert severity="success">
                <Typography fontWeight={700} gutterBottom>
                  Concern submitted — {submitted.reference}
                </Typography>
                <Typography variant="body2">
                  Expected resolution by: {submitted.deadline}
                </Typography>
                <Typography variant="body2">
                  You will be notified once the DPO reviews your concern.
                </Typography>
              </Alert>
              <Box>
                <Button variant="outlined" onClick={handleReset}>
                  File Another
                </Button>
              </Box>
            </Stack>
          ) : (
            <Box component="form" onSubmit={handleSubmit}>
              <Stack spacing={3}>
                <TextField
                  select
                  label="Subject"
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value)
                    setErrors((prev) => ({ ...prev, subject: undefined }))
                  }}
                  fullWidth
                  error={Boolean(errors.subject)}
                  helperText={errors.subject}
                  required
                >
                  {SUBJECT_OPTIONS.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </MenuItem>
                  ))}
                </TextField>

                <TextField
                  label="Description"
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value)
                    setErrors((prev) => ({ ...prev, description: undefined }))
                  }}
                  multiline
                  rows={5}
                  fullWidth
                  placeholder="Describe your concern in detail…"
                  error={Boolean(errors.description)}
                  helperText={errors.description}
                  required
                />

                <Button type="submit" variant="contained" size="large" disabled={submitting}>
                  {submitting ? 'Submitting…' : 'Submit Concern'}
                </Button>
              </Stack>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* RIGHT: DPO Contact + DPDP info card */}
      <Card sx={{ boxShadow: 1 }}>
        <CardContent>
          <Stack spacing={2}>
            <Typography variant="subtitle1" fontWeight={700}>
              Data Protection Officer
            </Typography>
            <Divider />

            {/* DPO contacts */}
            {dpoList.length === 0 ? (
              <Typography variant="body2" color="text.disabled">
                No officers configured
              </Typography>
            ) : (
              <Stack spacing={1.5}>
                {dpoList.map((officer) => (
                  <Box key={officer.id}>
                    {officer.name && (
                      <Typography variant="body2" fontWeight={600}>
                        {officer.name}
                      </Typography>
                    )}
                    <Typography variant="body2" color="text.secondary">
                      {officer.email}
                    </Typography>
                    {officer.designation && (
                      <Typography variant="caption" color="text.secondary">
                        {officer.designation}
                        {officer.organization ? ` · ${officer.organization}` : ''}
                      </Typography>
                    )}
                  </Box>
                ))}
              </Stack>
            )}

            <Divider />

            {/* DPDP note section */}
            <Box
              sx={{
                borderRadius: 1,
                border: '1px solid',
                borderColor: 'info.light',
                backgroundColor: 'info.50',
                p: 2,
              }}
            >
              <Stack spacing={1}>
                <Typography variant="subtitle2" fontWeight={700} color="info.dark">
                  Your Right to Grievance Redressal
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Under <strong>Section 13 of the DPDP Rules</strong>, the DPO is your point
                  of contact for data breaches, consent issues, unlawful processing, access or
                  correction requests, and data deletion.
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Concerns must be resolved within <strong>90 days</strong>. Unresolved matters can
                  be escalated to the <strong>Data Protection Board of India</strong>.
                </Typography>
              </Stack>
            </Box>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  )
}

// ---------------------------------------------------------------------------
// Main page — tabs
// ---------------------------------------------------------------------------

function GrievancesPage(): React.JSX.Element {
  const [tab, setTab] = useState<number>(0)

  return (
    <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
      <Stack spacing={3}>
        <Stack spacing={1}>
          <HeaderBreadcrumbs />
          <Typography variant="h4" fontWeight={700}>
            My Grievances
          </Typography>
        </Stack>

        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs
            value={tab}
            onChange={(_, v) => setTab(v as number)}
            aria-label="grievances tabs"
          >
            <Tab label="My Concerns" />
            <Tab label="File a Concern" />
          </Tabs>
        </Box>

        {tab === 0 && <MyConcernsTab onFileConcern={() => setTab(1)} />}
        {tab === 1 && <FileConcernTab />}
      </Stack>
    </Box>
  )
}

export default GrievancesPage
