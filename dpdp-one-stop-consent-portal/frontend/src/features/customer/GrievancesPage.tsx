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
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@wso2/oxygen-ui'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import HeaderBreadcrumbs from '../../components/layout/main-layout/HeaderBreadcrumbs'
import { formatIsoDateTime } from '../../utils/dateTime'
import { portalRequest } from '../../utils/portalApiClient'
import { useAuth } from '../../context/AuthContext'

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

type FilterStatus = 'All' | 'Open' | 'In Progress' | 'Resolved'

const FILTER_OPTIONS: FilterStatus[] = ['All', 'Open', 'In Progress', 'Resolved']

const SUBJECT_OPTIONS = [
  { value: 'dataBreach', label: 'Data Breach' },
  { value: 'incorrectData', label: 'Incorrect or Inaccurate Data' },
  { value: 'consentNotHonoured', label: 'Consent Not Honoured' },
  { value: 'unlawfulProcessing', label: 'Unlawful or Excessive Processing' },
  { value: 'other', label: 'Other' },
]

function getStatusChipColor(status: Grievance['status']): 'default' | 'info' | 'success' {
  switch (status) {
    case 'Open': return 'default'
    case 'In Progress': return 'info'
    case 'Resolved': return 'success'
  }
}

function getDaysRemaining(deadline: string): number {
  return Math.max(0, Math.ceil((new Date(deadline).getTime() - Date.now()) / 86400000))
}

function addDays(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toLocaleDateString(undefined, { dateStyle: 'long' })
}

// ---------------------------------------------------------------------------
// Complaint card (same layout as admin grievances card)
// ---------------------------------------------------------------------------

function ComplaintCard({
  grievance,
  onView,
}: {
  grievance: Grievance
  onView: (g: Grievance) => void
}): React.JSX.Element {
  const daysLeft = getDaysRemaining(grievance.deadline)

  return (
    <Card sx={{ boxShadow: 1 }}>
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
              Ticket
            </Typography>
            <Typography variant="body2" fontWeight={600}>{grievance.id}</Typography>
            <Typography variant="caption" color="text.secondary">
              {formatIsoDateTime(grievance.submitted, { dateStyle: 'medium' })}
            </Typography>
          </Stack>

          <Stack spacing={0.5}>
            <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Subject
            </Typography>
            <Typography variant="body2">{grievance.subject}</Typography>
          </Stack>

          <Stack spacing={0.5}>
            <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Deadline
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
            <Chip label={grievance.status} color={getStatusChipColor(grievance.status)} size="small" variant="filled" />
            <Button size="small" variant="outlined" onClick={() => onView(grievance)}>
              View
            </Button>
          </Stack>
        </Box>
      </CardContent>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Complaint detail dialog
// ---------------------------------------------------------------------------

function ComplaintDetailDialog({
  grievance,
  onClose,
  onResolve,
  resolving,
}: {
  grievance: Grievance | null
  onClose: () => void
  onResolve: (id: string) => void
  resolving: boolean
}): React.JSX.Element {
  if (!grievance) return <></>
  const daysLeft = getDaysRemaining(grievance.deadline)

  return (
    <Dialog open={Boolean(grievance)} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Stack direction="row" spacing={1} alignItems="center">
          <Typography variant="h6" fontWeight={700}>{grievance.id}</Typography>
          <Chip label={grievance.status} color={getStatusChipColor(grievance.status)} size="small" variant="filled" />
        </Stack>
      </DialogTitle>
      <Divider />
      <DialogContent>
        <Stack spacing={3} sx={{ pt: 1 }}>
          <Box>
            <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.5 }}>
              Subject
            </Typography>
            <Typography variant="body2">{grievance.subject}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.5 }}>
              Description
            </Typography>
            <Typography variant="body2">{grievance.description}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.5 }}>
              Deadline
            </Typography>
            <Typography variant="body2">
              {formatIsoDateTime(grievance.deadline, { dateStyle: 'long' })}
              {grievance.status !== 'Resolved' && (
                <Box component="span" sx={{ ml: 1, color: daysLeft < 14 ? 'error.main' : 'text.secondary' }}>
                  ({daysLeft} days remaining)
                </Box>
              )}
            </Typography>
          </Box>
          {grievance.notes ? (
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.5 }}>
                Notes from DPO
              </Typography>
              <Typography variant="body2">{grievance.notes}</Typography>
            </Box>
          ) : null}
        </Stack>
      </DialogContent>
      <Divider />
      <DialogActions sx={{ p: 2, gap: 1 }}>
        <Button variant="outlined" onClick={onClose}>Close</Button>
        {grievance.status !== 'Resolved' && (
          <Button variant="contained" color="success" disabled={resolving} onClick={() => onResolve(grievance.id)}>
            Mark as Resolved
          </Button>
        )}
      </DialogActions>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// File a complaint dialog — closes immediately on success; parent shows toast
// ---------------------------------------------------------------------------

function FileComplaintDialog({
  open,
  onClose,
}: {
  open: boolean
  onClose: (submittedRef?: string) => void
}): React.JSX.Element {
  const { session } = useAuth()
  const queryClient = useQueryClient()
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [errors, setErrors] = useState<{ subject?: string; description?: string }>({})
  const [submitting, setSubmitting] = useState(false)

  const dpoQuery = useQuery<DPORecord[]>({
    queryKey: ['dpo'],
    queryFn: () => portalRequest<DPORecord[]>('/api/dpo'),
  })
  const dpoList = dpoQuery.data ?? []

  const validate = (): boolean => {
    const e: typeof errors = {}
    if (!subject) e.subject = 'Please select a subject.'
    if (!description.trim()) e.description = 'Please enter a description.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleClose = (): void => {
    setSubject('')
    setDescription('')
    setErrors({})
    onClose()
  }

  const handleSubmit = async (ev: React.FormEvent<HTMLFormElement>): Promise<void> => {
    ev.preventDefault()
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
      await queryClient.invalidateQueries({ queryKey: ['my-grievances', session?.username] })
      setSubject('')
      setDescription('')
      setErrors({})
      onClose(result.id)
    } catch {
      setErrors((p) => ({ ...p, description: 'Submission failed. Please try again.' }))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>File a Complaint</DialogTitle>
      <Divider />
      <DialogContent sx={{ pt: 3 }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '3fr 2fr' },
            gap: 3,
            alignItems: 'flex-start',
          }}
        >
          <Box component="form" id="file-complaint-form" onSubmit={handleSubmit}>
            <Stack spacing={3}>
              <TextField
                select
                label="Subject"
                value={subject}
                onChange={(e) => { setSubject(e.target.value); setErrors((p) => ({ ...p, subject: undefined })) }}
                fullWidth
                error={Boolean(errors.subject)}
                helperText={errors.subject}
                required
              >
                {SUBJECT_OPTIONS.map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                ))}
              </TextField>
              <TextField
                label="Description"
                value={description}
                onChange={(e) => { setDescription(e.target.value); setErrors((p) => ({ ...p, description: undefined })) }}
                multiline
                rows={5}
                fullWidth
                placeholder="Describe your concern in detail…"
                error={Boolean(errors.description)}
                helperText={errors.description}
                required
              />
            </Stack>
          </Box>

          <Stack spacing={2}>
            <Box>
              <Typography variant="subtitle2" fontWeight={700} gutterBottom>Data Protection Officer</Typography>
              <Divider sx={{ mb: 1.5 }} />
              {dpoList.length === 0 ? (
                <Typography variant="body2" color="text.disabled">No officers configured</Typography>
              ) : (
                <Stack spacing={1.5}>
                  {dpoList.map((officer) => (
                    <Box key={officer.id}>
                      {officer.name && <Typography variant="body2" fontWeight={600}>{officer.name}</Typography>}
                      <Typography variant="body2" color="text.secondary">{officer.email}</Typography>
                      {officer.designation && (
                        <Typography variant="caption" color="text.secondary">
                          {officer.designation}{officer.organization ? ` · ${officer.organization}` : ''}
                        </Typography>
                      )}
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>
            <Box sx={{ borderRadius: 1, border: '1px solid', borderColor: 'info.light', bgcolor: 'info.50', p: 2 }}>
              <Stack spacing={1}>
                <Typography variant="subtitle2" fontWeight={700} color="info.dark">Your Right to Redressal</Typography>
                <Typography variant="body2" color="text.secondary">
                  Under <strong>Section 13 of the DPDP Rules</strong>, complaints must be resolved within <strong>90 days</strong>. Unresolved matters can be escalated to the <strong>Data Protection Board of India</strong>.
                </Typography>
              </Stack>
            </Box>
          </Stack>
        </Box>
      </DialogContent>
      <Divider />
      <DialogActions sx={{ p: 2, gap: 1 }}>
        <Button variant="outlined" onClick={handleClose}>Cancel</Button>
        <Button type="submit" form="file-complaint-form" variant="contained" disabled={submitting}>
          {submitting ? 'Submitting…' : 'Submit Complaint'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

function GrievancesPage(): React.JSX.Element {
  const { session } = useAuth()
  const queryClient = useQueryClient()
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('All')
  const [fileDialogOpen, setFileDialogOpen] = useState(false)
  const [selectedGrievance, setSelectedGrievance] = useState<Grievance | null>(null)
  const [successRef, setSuccessRef] = useState<string | null>(null)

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
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['my-grievances', session?.username] })
      setSelectedGrievance((prev) => (prev ? { ...prev, status: 'Resolved' } : null))
    },
  })

  const grievances = query.data ?? []
  const filtered = filterStatus === 'All' ? grievances : grievances.filter((g) => g.status === filterStatus)

  return (
    <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
      <Stack spacing={3}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
          <Stack spacing={1}>
            <HeaderBreadcrumbs />
            <Typography variant="h4" fontWeight={700}>My Complaints</Typography>
          </Stack>
          <Button variant="contained" onClick={() => setFileDialogOpen(true)}>
            File a Complaint
          </Button>
        </Box>

        {/* Filter buttons — same pattern as admin grievances page */}
        <Stack direction="row" spacing={1} flexWrap="wrap">
          {FILTER_OPTIONS.map((status) => (
            <Button
              key={status}
              variant={filterStatus === status ? 'contained' : 'outlined'}
              size="small"
              onClick={() => setFilterStatus(status)}
            >
              {status}
            </Button>
          ))}
        </Stack>

        {/* List */}
        {query.isLoading ? (
          <Typography color="text.secondary">Loading…</Typography>
        ) : filtered.length === 0 ? (
          <Typography color="text.secondary">
            {grievances.length === 0 ? 'No complaints filed yet.' : 'No complaints match this filter.'}
          </Typography>
        ) : (
          <Stack spacing={2}>
            {filtered.map((g) => (
              <ComplaintCard key={g.id} grievance={g} onView={setSelectedGrievance} />
            ))}
          </Stack>
        )}
      </Stack>

      <ComplaintDetailDialog
        grievance={selectedGrievance}
        onClose={() => setSelectedGrievance(null)}
        onResolve={(id) => resolveMutation.mutate(id)}
        resolving={resolveMutation.isPending}
      />

      <FileComplaintDialog
        open={fileDialogOpen}
        onClose={(ref) => {
          setFileDialogOpen(false)
          if (ref) setSuccessRef(ref)
        }}
      />

      {/* Success dialog — shown after complaint is submitted */}
      <Dialog open={Boolean(successRef)} onClose={() => setSuccessRef(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ pb: 1 }}>
          <Typography variant="h6" fontWeight={700} color="success.main">
            Complaint Submitted
          </Typography>
        </DialogTitle>
        <Divider />
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="body2">
              Your complaint has been submitted and will be reviewed within <strong>90 days</strong> as required by the DPDP Rules.
            </Typography>
            <Box sx={{ bgcolor: 'grey.50', borderRadius: 1, px: 2, py: 1.5 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Reference Number
              </Typography>
              <Typography variant="body1" fontWeight={700}>{successRef}</Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">
              Save this reference number for future follow-up.
            </Typography>
          </Stack>
        </DialogContent>
        <Divider />
        <DialogActions sx={{ p: 2 }}>
          <Button variant="contained" onClick={() => setSuccessRef(null)} fullWidth size="large">
            Done
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default GrievancesPage
