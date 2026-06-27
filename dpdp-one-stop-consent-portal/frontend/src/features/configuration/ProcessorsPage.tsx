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
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Stack,
  TextField,
  Typography,
} from '@wso2/oxygen-ui'
import { Pencil, Trash } from '@wso2/oxygen-ui-icons-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import HeaderBreadcrumbs from '../../components/layout/main-layout/HeaderBreadcrumbs'
import { addProcessor, deleteProcessor, fetchProcessors, updateProcessor } from './configurationApi'
import type { DataProcessor } from './configurationApi'

function TableHeader({ headers }: { headers: string[] }): React.JSX.Element {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: '1fr 2fr 100px 100px',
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

function ProcessorsPage(): React.JSX.Element {
  const { t } = useTranslation('common')
  const queryClient = useQueryClient()
  const [addOpen, setAddOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<DataProcessor | null>(null)
  const [addForm, setAddForm] = useState({ name: '', callbackUrl: '' })
  const [editForm, setEditForm] = useState({ name: '', callbackUrl: '' })

  const processorsQuery = useQuery<DataProcessor[]>({
    queryKey: ['processors'],
    queryFn: fetchProcessors,
  })

  const addMutation = useMutation({
    mutationFn: addProcessor,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['processors'] })
      setAddForm({ name: '', callbackUrl: '' })
      setAddOpen(false)
    },
  })

  const editMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { name: string; callbackUrl: string } }) =>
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

        <Alert severity="info" icon={false}>
          {t('configuration.dpo.callbackNote')}
        </Alert>

        <Card sx={{ boxShadow: 1 }}>
          <TableHeader
            headers={[
              t('configuration.dpo.columns.name'),
              t('configuration.dpo.columns.callbackUrl'),
              t('configuration.dpo.columns.status'),
              'Actions',
            ]}
          />
          {processorsQuery.isLoading ? (
            <Box sx={{ p: 2 }}>
              <Typography color="text.secondary" variant="body2">
                Loading…
              </Typography>
            </Box>
          ) : processors.length === 0 ? (
            <Box sx={{ p: 2 }}>
              <Typography color="text.secondary" variant="body2">
                No data processors added yet.
              </Typography>
            </Box>
          ) : (
            processors.map((proc) => (
              <Box
                key={proc.id}
                sx={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 2fr 100px 100px',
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
                <Chip label={proc.status} color="success" size="small" variant="outlined" />
                <Stack direction="row" spacing={0.5}>
                  <IconButton
                    size="small"
                    aria-label="Edit processor"
                    onClick={() => {
                      setEditTarget(proc)
                      setEditForm({ name: proc.name, callbackUrl: proc.callbackUrl })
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
              placeholder="https://example.com/callback"
            />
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
              placeholder="https://example.com/callback"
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
            disabled={!editForm.name.trim() || editMutation.isPending}
            onClick={() => {
              if (editTarget) editMutation.mutate({ id: editTarget.id, data: editForm })
            }}
          >
            {editMutation.isPending ? '…' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default ProcessorsPage
