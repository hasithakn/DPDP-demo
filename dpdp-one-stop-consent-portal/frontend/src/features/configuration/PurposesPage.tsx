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
import {
  createPurposeApi,
  fetchElements,
  fetchPurposes,
} from './configurationApi'
import type { ConsentElement, ConsentPurpose } from './configurationApi'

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

function PurposesPage(): React.JSX.Element {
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
    <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
      <Stack spacing={3}>
        <Stack spacing={1}>
          <HeaderBreadcrumbs />
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h4" fontWeight={700}>
              {t('configuration.tabs.purposes')}
            </Typography>
            <Button variant="contained" size="small" onClick={() => setAddOpen(true)}>
              {t('configuration.purposes.addButton')}
            </Button>
          </Box>
          <Typography variant="body2" color="text.secondary">
            Group consent elements into named purposes that data principals consent to.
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
              t('configuration.purposes.columns.name'),
              t('configuration.purposes.columns.displayName'),
              t('configuration.purposes.columns.description'),
              t('configuration.purposes.columns.elements'),
            ]}
          />
          {purposesQuery.isLoading ? (
            <Box sx={{ p: 2 }}>
              <Typography color="text.secondary">{t('configuration.purposes.loading')}</Typography>
            </Box>
          ) : purposes.length === 0 ? (
            <Box sx={{ p: 2 }}>
              <Typography color="text.secondary">{t('configuration.purposes.empty')}</Typography>
            </Box>
          ) : (
            purposes.map((p) => (
              <DataRow
                key={p.purposeId ?? p.name}
                cells={[p.name, p.displayName, p.description ?? '-', String(p.elements?.length ?? 0)]}
              />
            ))
          )}
        </Card>
      </Stack>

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
              <Typography
                variant="caption"
                color="text.secondary"
                fontWeight={700}
                sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 1 }}
              >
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
                          <Box
                            component="span"
                            sx={{ color: 'primary.contrastText', fontSize: 12, fontWeight: 700, lineHeight: 1 }}
                          >
                            ✓
                          </Box>
                        )}
                      </Box>
                      <Box>
                        <Typography variant="body2" fontWeight={500}>
                          {el.displayName || el.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {el.name}
                        </Typography>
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
    </Box>
  )
}

export default PurposesPage
