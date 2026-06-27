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
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import HeaderBreadcrumbs from '../../components/layout/main-layout/HeaderBreadcrumbs'
import { createElementApi, fetchElements } from './configurationApi'
import type { ConsentElement } from './configurationApi'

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

function ElementsPage(): React.JSX.Element {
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
    <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
      <Stack spacing={3}>
        <Stack spacing={1}>
          <HeaderBreadcrumbs />
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h4" fontWeight={700}>
              {t('configuration.tabs.elements')}
            </Typography>
            <Button variant="contained" size="small" onClick={() => setAddOpen(true)}>
              {t('configuration.elements.addButton')}
            </Button>
          </Box>
          <Typography variant="body2" color="text.secondary">
            Define the individual data attributes that can be included in consent purposes.
          </Typography>
        </Stack>

        {successMsg ? (
          <Alert severity="success" onClose={() => setSuccessMsg(null)}>
            {successMsg}
          </Alert>
        ) : null}

        <Card sx={{ boxShadow: 1 }}>
          <TableHeader
            headers={[
              t('configuration.elements.columns.name'),
              t('configuration.elements.columns.displayName'),
              'Description',
            ]}
          />
          {elementsQuery.isLoading ? (
            <Box sx={{ p: 2 }}>
              <Typography color="text.secondary">{t('configuration.elements.loading')}</Typography>
            </Box>
          ) : elements.length === 0 ? (
            <Box sx={{ p: 2 }}>
              <Typography color="text.secondary">{t('configuration.elements.empty')}</Typography>
            </Box>
          ) : (
            elements.map((el) => (
              <DataRow
                key={el.elementId ?? el.name}
                cells={[el.name, el.displayName, el.description ?? '-']}
              />
            ))
          )}
        </Card>
      </Stack>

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
    </Box>
  )
}

export default ElementsPage
