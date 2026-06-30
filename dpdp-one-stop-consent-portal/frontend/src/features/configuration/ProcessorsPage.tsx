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
 * KIND, either express or implied. See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */

import {
  Alert,
  Box,
  Button,
  Card,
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
  TextField,
  Tooltip,
  Typography,
} from '@wso2/oxygen-ui'
import { Pencil, Trash } from '@wso2/oxygen-ui-icons-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import HeaderBreadcrumbs from '../../components/layout/main-layout/HeaderBreadcrumbs'
import {
  addProcessor,
  deleteProcessor,
  fetchProcessors,
  updateProcessor,
} from './configurationApi'
import type { DataProcessor, ProcessorFormData } from './configurationApi'

const EMPTY_FORM: ProcessorFormData = {
  name: '',
  callbackUrl: '',
  callbackSecret: '',
  signedPayloads: false,
}

function TableHeader({ headers }: { headers: string[] }): React.JSX.Element {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: '1fr 2fr auto 90px 80px',
        gap: 2,
        py: 1,
        px: 2,
        bgcolor: 'action.selected',
        borderRadius: 1,
        mb: 0.5,
      }}
    >
      {headers.map((h) => (
        <Typography
          key={h}
          variant="caption"
          color="text.secondary"
          fontWeight={700}
          sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}
        >
          {h}
        </Typography>
      ))}
    </Box>
  )
}

function ProcessorDialog({
  open,
  title,
  form,
  isPending,
  onClose,
  onChange,
  onSubmit,
}: {
  open: boolean
  title: string
  form: ProcessorFormData
  isPending: boolean
  onClose: () => void
  onChange: (patch: Partial<ProcessorFormData>) => void
  onSubmit: () => void
}): React.JSX.Element {
  const { t } = useTranslation('common')

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <Divider />
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField
            label={t('configuration.dpo.dialog.name')}
            value={form.name}
            onChange={(e) => onChange({ name: e.target.value })}
            fullWidth
            required
          />
          <TextField
            label={t('configuration.dpo.dialog.callbackUrl')}
            value={form.callbackUrl}
            onChange={(e) => onChange({ callbackUrl: e.target.value })}
            fullWidth
            placeholder="https://example.com/webhook"
          />

          <Box
            sx={{
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 1.5,
              p: 2,
              bgcolor: 'action.hover',
            }}
          >
            <Stack spacing={2}>
              <Stack spacing={0.5}>
                <Typography variant="subtitle2" fontWeight={700}>
                  Payload Security
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Configure how webhook payloads are secured before delivery.
                </Typography>
              </Stack>

              <TextField
                label={t('configuration.dpo.dialog.callbackSecret')}
                value={form.callbackSecret}
                onChange={(e) => onChange({ callbackSecret: e.target.value })}
                fullWidth
                type="password"
                size="small"
                helperText={t('configuration.dpo.dialog.callbackSecretHelp')}
              />

              <Box
                sx={{
                  border: '1px solid',
                  borderColor: form.signedPayloads ? 'primary.main' : 'divider',
                  borderRadius: 1,
                  p: 1.5,
                  bgcolor: 'background.paper',
                  transition: 'border-color 0.2s',
                }}
              >
                <FormControlLabel
                  control={
                    <Switch
                      checked={form.signedPayloads}
                      onChange={(e) => onChange({ signedPayloads: e.target.checked })}
                      size="small"
                    />
                  }
                  label={
                    <Stack spacing={0.25}>
                      <Typography variant="body2" fontWeight={600}>
                        {t('configuration.dpo.dialog.signedPayloads')}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {t('configuration.dpo.dialog.signedPayloadsHelp')}
                      </Typography>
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
        <Button variant="outlined" onClick={onClose}>
          {t('configuration.dpo.dialog.cancel')}
        </Button>
        <Button
          variant="contained"
          disabled={!form.name.trim() || isPending}
          onClick={onSubmit}
        >
          {isPending ? '…' : t('configuration.dpo.dialog.submit')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

function ProcessorsPage(): React.JSX.Element {
  const { t } = useTranslation('common')
  const queryClient = useQueryClient()
  const [addOpen, setAddOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<DataProcessor | null>(null)
  const [addForm, setAddForm] = useState<ProcessorFormData>(EMPTY_FORM)
  const [editForm, setEditForm] = useState<ProcessorFormData>(EMPTY_FORM)

  const processorsQuery = useQuery<DataProcessor[]>({
    queryKey: ['processors'],
    queryFn: fetchProcessors,
  })

  const addMutation = useMutation({
    mutationFn: addProcessor,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['processors'] })
      setAddForm(EMPTY_FORM)
      setAddOpen(false)
    },
  })

  const editMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ProcessorFormData }) =>
      updateProcessor(id, data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['processors'] })
      setEditTarget(null)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteProcessor,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['processors'] })
    },
  })

  const processors = processorsQuery.data ?? []

  return (
    <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
      <Stack spacing={3}>
        <Stack spacing={1}>
          <HeaderBreadcrumbs />
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h4" fontWeight={700}>
              {t('configuration.dpo.processorsTitle')}
            </Typography>
            <Button variant="contained" size="small" onClick={() => setAddOpen(true)}>
              {t('configuration.dpo.addProcessor')}
            </Button>
          </Box>
          <Typography variant="body2" color="text.secondary">
            Register third-party data processors that are notified via callback when consent changes.
          </Typography>
        </Stack>

        <Alert severity="info">
          <Typography variant="body2" fontWeight={600} gutterBottom>
            How it works
          </Typography>
          <Typography variant="body2">
            {t('configuration.dpo.callbackNote')}
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.5 }}>
            Each request can include a shared secret for authenticity verification, and optionally a digital signature using the server&apos;s private key.
          </Typography>
        </Alert>

        <Card sx={{ boxShadow: 1 }}>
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
            <Box sx={{ p: 2 }}>
              <Typography color="text.secondary" variant="body2">Loading…</Typography>
            </Box>
          ) : processors.length === 0 ? (
            <Box sx={{ p: 2 }}>
              <Typography color="text.secondary" variant="body2">No data processors added yet.</Typography>
            </Box>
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
      </Stack>

      <ProcessorDialog
        open={addOpen}
        title={t('configuration.dpo.dialog.title')}
        form={addForm}
        isPending={addMutation.isPending}
        onClose={() => setAddOpen(false)}
        onChange={(patch) => setAddForm((f) => ({ ...f, ...patch }))}
        onSubmit={() => addMutation.mutate(addForm)}
      />

      <ProcessorDialog
        open={Boolean(editTarget)}
        title="Edit Data Processor"
        form={editForm}
        isPending={editMutation.isPending}
        onClose={() => setEditTarget(null)}
        onChange={(patch) => setEditForm((f) => ({ ...f, ...patch }))}
        onSubmit={() => {
          if (editTarget) editMutation.mutate({ id: editTarget.id, data: editForm })
        }}
      />
    </Box>
  )
}

export default ProcessorsPage
