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
  FormControlLabel,
  IconButton,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@wso2/oxygen-ui'
import { Pencil, Trash } from '@wso2/oxygen-ui-icons-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiRequest } from '../../utils/apiClient'
import { portalRequest } from '../../utils/portalApiClient'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ConsentElement {
  elementId?: string
  name: string
  namespace: string
  type: string
  version: string
  displayName: string
  description?: string
}

interface ConsentPurpose {
  purposeId?: string
  name: string
  displayName: string
  description?: string
  elements?: ConsentElement[]
}

interface PaginatedResponse<T> {
  data: T[]
  metadata: { total: number; offset: number; count: number; limit: number }
}

interface DPORecord {
  id: string
  name: string
  email: string
  designation: string
  organization: string
}

interface DataProcessor {
  id: string
  name: string
  type: string
  callbackUrl: string
  callbackSecret: string
  signedPayloads: boolean
  status: string
}

interface ProcessorFormData {
  name: string
  callbackUrl: string
  callbackSecret: string
  signedPayloads: boolean
}

const EMPTY_PROC_FORM: ProcessorFormData = {
  name: '',
  callbackUrl: '',
  callbackSecret: '',
  signedPayloads: false,
}

// ---------------------------------------------------------------------------
// API helpers
// ---------------------------------------------------------------------------

async function fetchElements(): Promise<ConsentElement[]> {
  const res = await apiRequest<PaginatedResponse<ConsentElement>>('/consent-elements', {
    method: 'GET',
    query: { details: 'true' },
  })
  return res.data
}

async function createElementApi(data: { name: string; displayName: string; description: string }): Promise<unknown> {
  return apiRequest<unknown>('/consent-elements', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify([{ ...data, namespace: 'default', type: 'basic' }]),
  })
}

async function fetchPurposes(): Promise<ConsentPurpose[]> {
  const res = await apiRequest<PaginatedResponse<ConsentPurpose>>('/consent-purposes', {
    method: 'GET',
    query: { details: 'true' },
  })
  return res.data
}

interface CreatePurposePayload {
  name: string
  displayName: string
  description: string
  elements: Array<{ name: string; mandatory: boolean }>
}

async function createPurposeApi(data: CreatePurposePayload): Promise<ConsentPurpose> {
  return apiRequest<ConsentPurpose>('/consent-purposes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

// ---------------------------------------------------------------------------
// Shared layout helpers
// ---------------------------------------------------------------------------

function SectionHeader({ title, action }: { title: string; action?: React.ReactNode }): React.JSX.Element {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
      <Typography variant="subtitle1" fontWeight={700}>
        {title}
      </Typography>
      {action}
    </Box>
  )
}

function DataRow({ cells }: { cells: string[] }): React.JSX.Element {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: `repeat(${String(cells.length)}, 1fr)`,
        gap: 2,
        py: 1.5,
        px: 2,
        borderBottom: '1px solid',
        borderColor: 'divider',
        '&:last-child': { borderBottom: 'none' },
        '&:hover': { bgcolor: 'action.hover' },
      }}
    >
      {cells.map((cell, idx) => (
        <Typography key={`${cell}-${String(idx)}`} variant="body2">
          {cell}
        </Typography>
      ))}
    </Box>
  )
}

function TableHeader({ headers }: { headers: string[] }): React.JSX.Element {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: `repeat(${String(headers.length)}, 1fr)`,
        gap: 2,
        py: 1,
        px: 2,
        bgcolor: 'action.selected',
        borderRadius: 1,
        mb: 0.5,
      }}
    >
      {headers.map((h) => (
        <Typography key={h} variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
          {h}
        </Typography>
      ))}
    </Box>
  )
}

// ---------------------------------------------------------------------------
// Elements tab
// ---------------------------------------------------------------------------

function ElementsTab(): React.JSX.Element {
  const { t } = useTranslation('common')
  const queryClient = useQueryClient()
  const [addOpen, setAddOpen] = useState(false)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', displayName: '', description: '' })

  const elementsQuery = useQuery<ConsentElement[]>({
    queryKey: ['consent-elements'],
    queryFn: fetchElements,
    retry: false,
  })

  const createMutation = useMutation({
    mutationFn: createElementApi,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['consent-elements'] })
      setAddOpen(false)
      setForm({ name: '', displayName: '', description: '' })
      setSuccessMsg(t('configuration.elements.successToast'))
    },
  })

  const elements = elementsQuery.data ?? []

  return (
    <Stack spacing={2}>
      {successMsg ? (
        <Alert severity="success" onClose={() => setSuccessMsg(null)}>
          {successMsg}
        </Alert>
      ) : null}

      <SectionHeader
        title={t('configuration.tabs.elements')}
        action={
          <Button variant="contained" size="small" onClick={() => setAddOpen(true)}>
            {t('configuration.elements.addButton')}
          </Button>
        }
      />

      <Card variant="outlined">
        <TableHeader
          headers={[
            t('configuration.elements.columns.name'),
            t('configuration.elements.columns.displayName'),
            'Description',
          ]}
        />
        {elementsQuery.isLoading ? (
          <Box sx={{ p: 2 }}><Typography color="text.secondary">{t('configuration.elements.loading')}</Typography></Box>
        ) : elements.length === 0 ? (
          <Box sx={{ p: 2 }}><Typography color="text.secondary">{t('configuration.elements.empty')}</Typography></Box>
        ) : (
          elements.map((el) => (
            <DataRow
              key={el.elementId ?? el.name}
              cells={[el.name, el.displayName, el.description ?? '-']}
            />
          ))
        )}
      </Card>

      <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{t('configuration.elements.dialog.title')}</DialogTitle>
        <Divider />
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label={t('configuration.elements.dialog.name')}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              fullWidth
              required
            />
            <TextField
              label={t('configuration.elements.dialog.displayName')}
              value={form.displayName}
              onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
              fullWidth
            />
            <TextField
              label={t('configuration.elements.dialog.description')}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              multiline
              rows={2}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <Divider />
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button variant="outlined" onClick={() => setAddOpen(false)}>
            {t('configuration.elements.dialog.cancel')}
          </Button>
          <Button
            variant="contained"
            disabled={!form.name.trim() || createMutation.isPending}
            onClick={() => createMutation.mutate(form)}
          >
            {createMutation.isPending ? '...' : t('configuration.elements.dialog.submit')}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}

// ---------------------------------------------------------------------------
// Purposes tab
// ---------------------------------------------------------------------------

function PurposesTab(): React.JSX.Element {
  const { t } = useTranslation('common')
  const queryClient = useQueryClient()
  const [addOpen, setAddOpen] = useState(false)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', displayName: '', description: '' })
  const [selectedElements, setSelectedElements] = useState<string[]>([])

  const elementsQuery = useQuery<ConsentElement[]>({
    queryKey: ['consent-elements'],
    queryFn: fetchElements,
    retry: false,
  })

  const purposesQuery = useQuery<ConsentPurpose[]>({
    queryKey: ['consent-purposes'],
    queryFn: fetchPurposes,
    retry: false,
  })

  const createMutation = useMutation({
    mutationFn: createPurposeApi,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['consent-purposes'] })
      setAddOpen(false)
      setForm({ name: '', displayName: '', description: '' })
      setSelectedElements([])
      setSuccessMsg(t('configuration.purposes.successToast'))
    },
  })

  const purposes = purposesQuery.data ?? []
  const availableElements = elementsQuery.data ?? []

  const toggleElement = (name: string): void => {
    setSelectedElements((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name],
    )
  }

  return (
    <Stack spacing={2}>
      {successMsg ? (
        <Alert severity="success" onClose={() => setSuccessMsg(null)}>
          {successMsg}
        </Alert>
      ) : null}

      <SectionHeader
        title={t('configuration.tabs.purposes')}
        action={
          <Button variant="contained" size="small" onClick={() => setAddOpen(true)}>
            {t('configuration.purposes.addButton')}
          </Button>
        }
      />

      <Card variant="outlined">
        <TableHeader
          headers={[
            t('configuration.purposes.columns.name'),
            t('configuration.purposes.columns.displayName'),
            t('configuration.purposes.columns.description'),
            t('configuration.purposes.columns.elements'),
          ]}
        />
        {purposesQuery.isLoading ? (
          <Box sx={{ p: 2 }}><Typography color="text.secondary">{t('configuration.purposes.loading')}</Typography></Box>
        ) : purposes.length === 0 ? (
          <Box sx={{ p: 2 }}><Typography color="text.secondary">{t('configuration.purposes.empty')}</Typography></Box>
        ) : (
          purposes.map((p) => (
            <DataRow
              key={p.purposeId ?? p.name}
              cells={[p.name, p.displayName, p.description ?? '-', String(p.elements?.length ?? 0)]}
            />
          ))
        )}
      </Card>

      <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{t('configuration.purposes.dialog.title')}</DialogTitle>
        <Divider />
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label={t('configuration.purposes.dialog.name')}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              fullWidth
              required
            />
            <TextField
              label={t('configuration.purposes.dialog.displayName')}
              value={form.displayName}
              onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
              fullWidth
            />
            <TextField
              label={t('configuration.purposes.dialog.description')}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              multiline
              rows={2}
              fullWidth
            />
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 1 }}>
                {t('configuration.purposes.dialog.selectElements')}
              </Typography>
              {availableElements.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  {t('configuration.purposes.dialog.noElements')}
                </Typography>
              ) : (
                <Stack spacing={0.5}>
                  {availableElements.map((el) => (
                    <Box
                      key={el.elementId ?? el.name}
                      onClick={() => toggleElement(el.name)}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.5,
                        p: 1,
                        borderRadius: 1,
                        cursor: 'pointer',
                        bgcolor: selectedElements.includes(el.name) ? 'action.selected' : 'transparent',
                        '&:hover': { bgcolor: 'action.hover' },
                      }}
                    >
                      <Box
                        sx={{
                          width: 18,
                          height: 18,
                          borderRadius: '3px',
                          border: '2px solid',
                          borderColor: selectedElements.includes(el.name) ? 'primary.main' : 'divider',
                          bgcolor: selectedElements.includes(el.name) ? 'primary.main' : 'transparent',
                          flexShrink: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {selectedElements.includes(el.name) && (
                          <Box component="span" sx={{ color: 'primary.contrastText', fontSize: 12, fontWeight: 700, lineHeight: 1 }}>✓</Box>
                        )}
                      </Box>
                      <Box>
                        <Typography variant="body2" fontWeight={500}>{el.displayName || el.name}</Typography>
                        <Typography variant="caption" color="text.secondary">{el.name}</Typography>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>
          </Stack>
        </DialogContent>
        <Divider />
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button variant="outlined" onClick={() => setAddOpen(false)}>
            {t('configuration.purposes.dialog.cancel')}
          </Button>
          <Button
            variant="contained"
            disabled={!form.name.trim() || createMutation.isPending}
            onClick={() =>
              createMutation.mutate({
                ...form,
                elements: selectedElements.map((name) => ({ name, mandatory: true })),
              })
            }
          >
            {createMutation.isPending ? '...' : t('configuration.purposes.dialog.submit')}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}

// ---------------------------------------------------------------------------
// Data Protection Officers tab
// ---------------------------------------------------------------------------

const EMPTY_DPO_FORM = { name: '', email: '', designation: 'Data Protection Officer', organization: '' }

function DPOTab(): React.JSX.Element {
  const queryClient = useQueryClient()
  const [addOpen, setAddOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<DPORecord | null>(null)
  const [form, setForm] = useState({ ...EMPTY_DPO_FORM })
  const [editForm, setEditForm] = useState({ ...EMPTY_DPO_FORM })

  const dpoQuery = useQuery<DPORecord[]>({
    queryKey: ['dpo'],
    queryFn: () => portalRequest<DPORecord[]>('/api/dpo'),
  })

  const addMutation = useMutation({
    mutationFn: (data: typeof EMPTY_DPO_FORM) =>
      portalRequest<DPORecord>('/api/dpo', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['dpo'] })
      setAddOpen(false)
      setForm({ ...EMPTY_DPO_FORM })
    },
  })

  const editMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: typeof EMPTY_DPO_FORM }) =>
      portalRequest<DPORecord>(`/api/dpo/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['dpo'] })
      setEditTarget(null)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => portalRequest(`/api/dpo/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['dpo'] })
    },
  })

  const officers = dpoQuery.data ?? []

  const openEdit = (officer: DPORecord): void => {
    setEditTarget(officer)
    setEditForm({
      name: officer.name,
      email: officer.email,
      designation: officer.designation,
      organization: officer.organization,
    })
  }

  return (
    <Stack spacing={2}>
      <SectionHeader
        title="Data Protection Officers"
        action={
          <Button variant="contained" size="small" onClick={() => setAddOpen(true)}>
            Add Officer
          </Button>
        }
      />

      {dpoQuery.isLoading ? (
        <Typography color="text.secondary">Loading…</Typography>
      ) : officers.length === 0 ? (
        <Card variant="outlined">
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <Typography color="text.secondary" variant="body2">
              No Data Protection Officers configured yet.
            </Typography>
          </Box>
        </Card>
      ) : (
        <Stack spacing={1.5}>
          {officers.map((officer) => (
            <Card key={officer.id} variant="outlined">
              <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
                  <Stack spacing={0.5}>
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
                  </Stack>
                  <Stack direction="row" spacing={0.5} flexShrink={0}>
                    <IconButton size="small" aria-label="Edit officer" onClick={() => openEdit(officer)}>
                      <Pencil size={16} />
                    </IconButton>
                    <IconButton
                      size="small"
                      aria-label="Remove officer"
                      color="error"
                      disabled={deleteMutation.isPending}
                      onClick={() => deleteMutation.mutate(officer.id)}
                    >
                      <Trash size={16} />
                    </IconButton>
                  </Stack>
                </Box>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}

      {/* Add dialog */}
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add Data Protection Officer</DialogTitle>
        <Divider />
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label="Full Name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              fullWidth
            />
            <TextField
              label="Email Address"
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              fullWidth
              required
              helperText="Required — this is the public contact address"
            />
          </Stack>
        </DialogContent>
        <Divider />
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button variant="outlined" onClick={() => setAddOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={!form.email.trim() || addMutation.isPending}
            onClick={() => addMutation.mutate(form)}
          >
            {addMutation.isPending ? '…' : 'Add Officer'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={Boolean(editTarget)} onClose={() => setEditTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Data Protection Officer</DialogTitle>
        <Divider />
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label="Full Name"
              value={editForm.name}
              onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
              fullWidth
            />
            <TextField
              label="Email Address"
              type="email"
              value={editForm.email}
              onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
              fullWidth
              required
            />
          </Stack>
        </DialogContent>
        <Divider />
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button variant="outlined" onClick={() => setEditTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={!editForm.email.trim() || editMutation.isPending}
            onClick={() => {
              if (editTarget) editMutation.mutate({ id: editTarget.id, data: editForm })
            }}
          >
            {editMutation.isPending ? '…' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}

// ---------------------------------------------------------------------------
// Data Processors tab
// ---------------------------------------------------------------------------

function ProcessorsTab(): React.JSX.Element {
  const { t } = useTranslation('common')
  const queryClient = useQueryClient()
  const [addOpen, setAddOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<DataProcessor | null>(null)
  const [addForm, setAddForm] = useState<ProcessorFormData>(EMPTY_PROC_FORM)
  const [editForm, setEditForm] = useState<ProcessorFormData>(EMPTY_PROC_FORM)
  const processorsQuery = useQuery<DataProcessor[]>({
    queryKey: ['processors'],
    queryFn: () => portalRequest<DataProcessor[]>('/api/processors'),
  })

  const addMutation = useMutation({
    mutationFn: (data: ProcessorFormData) =>
      portalRequest<DataProcessor>('/api/processors', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['processors'] })
      setAddForm(EMPTY_PROC_FORM)
      setAddOpen(false)
    },
  })

  const editMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ProcessorFormData }) =>
      portalRequest<DataProcessor>(`/api/processors/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['processors'] })
      setEditTarget(null)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => portalRequest(`/api/processors/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['processors'] })
    },
  })

  const processors = processorsQuery.data ?? []

  return (
    <Stack spacing={2}>
      <SectionHeader
        title={t('configuration.dpo.processorsTitle')}
        action={
          <Button variant="contained" size="small" onClick={() => setAddOpen(true)}>
            {t('configuration.dpo.addProcessor')}
          </Button>
        }
      />

      <Alert severity="info">
        <Typography variant="body2" fontWeight={600} gutterBottom>How it works</Typography>
        <Typography variant="body2">{t('configuration.dpo.callbackNote')}</Typography>
        <Typography variant="body2" sx={{ mt: 0.5 }}>
          Each request can include a shared secret for authenticity verification, and optionally a digital signature using the server&apos;s private key.
        </Typography>
      </Alert>

      <Card variant="outlined">
        <TableHeader
          headers={[
            t('configuration.dpo.columns.name'),
            t('configuration.dpo.columns.callbackUrl'),
            t('configuration.dpo.columns.security'),
            t('configuration.dpo.columns.status'),
            'Actions',
          ]}
        />
        {processorsQuery.isLoading ? (
          <Box sx={{ p: 2 }}><Typography color="text.secondary" variant="body2">Loading…</Typography></Box>
        ) : processors.length === 0 ? (
          <Box sx={{ p: 2 }}><Typography color="text.secondary" variant="body2">No data processors added yet.</Typography></Box>
        ) : (
          processors.map((proc) => (
            <Box
              key={proc.id}
              sx={{
                display: 'grid',
                gridTemplateColumns: '1fr 2fr auto 90px 80px',
                gap: 2,
                py: 1.5,
                px: 2,
                borderBottom: '1px solid',
                borderColor: 'divider',
                '&:last-child': { borderBottom: 'none' },
                alignItems: 'center',
              }}
            >
              <Typography variant="body2">{proc.name}</Typography>
              <Typography variant="body2" sx={{ wordBreak: 'break-all', fontSize: '0.75rem' }}>
                {proc.callbackUrl || '—'}
              </Typography>
              <Box>
                {proc.signedPayloads ? (
                  <Tooltip title="Signed payloads enabled (server private key)">
                    <Chip label="Signed" color="success" size="small" variant="outlined" />
                  </Tooltip>
                ) : (
                  <Typography variant="caption" color="text.disabled">—</Typography>
                )}
              </Box>
              <Chip label={proc.status} color="success" size="small" variant="outlined" />
              <Stack direction="row" spacing={0.5}>
                <IconButton
                  size="small"
                  aria-label="Edit processor"
                  onClick={() => {
                    setEditTarget(proc)
                    setEditForm({
                      name: proc.name,
                      callbackUrl: proc.callbackUrl,
                      callbackSecret: proc.callbackSecret,
                      signedPayloads: proc.signedPayloads,
                    })
                  }}
                >
                  <Pencil size={16} />
                </IconButton>
                <IconButton
                  size="small"
                  aria-label="Remove processor"
                  color="error"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate(proc.id)}
                >
                  <Trash size={16} />
                </IconButton>
              </Stack>
            </Box>
          ))
        )}
      </Card>

      {/* Add dialog */}
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{t('configuration.dpo.dialog.title')}</DialogTitle>
        <Divider />
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label={t('configuration.dpo.dialog.name')}
              value={addForm.name}
              onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))}
              fullWidth
              required
            />
            <TextField
              label={t('configuration.dpo.dialog.callbackUrl')}
              value={addForm.callbackUrl}
              onChange={(e) => setAddForm((f) => ({ ...f, callbackUrl: e.target.value }))}
              fullWidth
              placeholder="https://example.com/webhook"
            />
            <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5, p: 2, bgcolor: 'action.hover' }}>
              <Stack spacing={2}>
                <Stack spacing={0.5}>
                  <Typography variant="subtitle2" fontWeight={700}>Payload Security</Typography>
                  <Typography variant="caption" color="text.secondary">Configure how webhook payloads are secured before delivery.</Typography>
                </Stack>
                <TextField
                  label={t('configuration.dpo.dialog.callbackSecret')}
                  value={addForm.callbackSecret}
                  onChange={(e) => setAddForm((f) => ({ ...f, callbackSecret: e.target.value }))}
                  fullWidth
                  type="password"
                  size="small"
                  helperText={t('configuration.dpo.dialog.callbackSecretHelp')}
                />
                <Box sx={{ border: '1px solid', borderColor: addForm.signedPayloads ? 'primary.main' : 'divider', borderRadius: 1, p: 1.5, bgcolor: 'background.paper', transition: 'border-color 0.2s' }}>
                  <FormControlLabel
                    control={<Switch checked={addForm.signedPayloads} onChange={(e) => setAddForm((f) => ({ ...f, signedPayloads: e.target.checked }))} size="small" />}
                    label={
                      <Stack spacing={0.25}>
                        <Typography variant="body2" fontWeight={600}>{t('configuration.dpo.dialog.signedPayloads')}</Typography>
                        <Typography variant="caption" color="text.secondary">{t('configuration.dpo.dialog.signedPayloadsHelp')}</Typography>
                      </Stack>
                    }
                    sx={{ alignItems: 'flex-start', m: 0 }}
                  />
                </Box>
              </Stack>
            </Box>
          </Stack>
        </DialogContent>
        <Divider />
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button variant="outlined" onClick={() => setAddOpen(false)}>
            {t('configuration.dpo.dialog.cancel')}
          </Button>
          <Button
            variant="contained"
            disabled={!addForm.name.trim() || addMutation.isPending}
            onClick={() => addMutation.mutate(addForm)}
          >
            {addMutation.isPending ? '…' : t('configuration.dpo.dialog.submit')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={Boolean(editTarget)} onClose={() => setEditTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Data Processor</DialogTitle>
        <Divider />
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label="Name"
              value={editForm.name}
              onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
              fullWidth
              required
            />
            <TextField
              label="Callback URL"
              value={editForm.callbackUrl}
              onChange={(e) => setEditForm((f) => ({ ...f, callbackUrl: e.target.value }))}
              fullWidth
              placeholder="https://example.com/webhook"
            />
            <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5, p: 2, bgcolor: 'action.hover' }}>
              <Stack spacing={2}>
                <Stack spacing={0.5}>
                  <Typography variant="subtitle2" fontWeight={700}>Payload Security</Typography>
                  <Typography variant="caption" color="text.secondary">Configure how webhook payloads are secured before delivery.</Typography>
                </Stack>
                <TextField
                  label={t('configuration.dpo.dialog.callbackSecret')}
                  value={editForm.callbackSecret}
                  onChange={(e) => setEditForm((f) => ({ ...f, callbackSecret: e.target.value }))}
                  fullWidth
                  type="password"
                  size="small"
                  helperText={t('configuration.dpo.dialog.callbackSecretHelp')}
                />
                <Box sx={{ border: '1px solid', borderColor: editForm.signedPayloads ? 'primary.main' : 'divider', borderRadius: 1, p: 1.5, bgcolor: 'background.paper', transition: 'border-color 0.2s' }}>
                  <FormControlLabel
                    control={<Switch checked={editForm.signedPayloads} onChange={(e) => setEditForm((f) => ({ ...f, signedPayloads: e.target.checked }))} size="small" />}
                    label={
                      <Stack spacing={0.25}>
                        <Typography variant="body2" fontWeight={600}>{t('configuration.dpo.dialog.signedPayloads')}</Typography>
                        <Typography variant="caption" color="text.secondary">{t('configuration.dpo.dialog.signedPayloadsHelp')}</Typography>
                      </Stack>
                    }
                    sx={{ alignItems: 'flex-start', m: 0 }}
                  />
                </Box>
              </Stack>
            </Box>
          </Stack>
        </DialogContent>
        <Divider />
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button variant="outlined" onClick={() => setEditTarget(null)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!editForm.name.trim() || editMutation.isPending}
            onClick={() => {
              if (editTarget) editMutation.mutate({ id: editTarget.id, data: editForm })
            }}
          >
            {editMutation.isPending ? '…' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

function ConfigurationPage(): React.JSX.Element {
  const { t } = useTranslation('common')
  const [activeTab, setActiveTab] = useState<number>(0)

  return (
    <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
      <Stack spacing={3}>
        <Typography variant="h4" fontWeight={700}>
          {t('configuration.title')}
        </Typography>

        <Card sx={{ boxShadow: 1 }}>
          <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tabs
              value={activeTab}
              onChange={(_, v) => setActiveTab(v as number)}
              aria-label="configuration tabs"
            >
              <Tab label={t('configuration.tabs.elements')} />
              <Tab label={t('configuration.tabs.purposes')} />
              <Tab label="Data Protection Officers" />
              <Tab label="Data Processors" />
            </Tabs>
          </Box>
          <CardContent sx={{ pt: 3 }}>
            {activeTab === 0 && <ElementsTab />}
            {activeTab === 1 && <PurposesTab />}
            {activeTab === 2 && <DPOTab />}
            {activeTab === 3 && <ProcessorsTab />}
          </CardContent>
        </Card>
      </Stack>
    </Box>
  )
}

export default ConfigurationPage
