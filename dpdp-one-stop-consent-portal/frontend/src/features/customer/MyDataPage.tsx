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
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@wso2/oxygen-ui'
import { Pencil, Trash } from '@wso2/oxygen-ui-icons-react'
import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import HeaderBreadcrumbs from '../../components/layout/main-layout/HeaderBreadcrumbs'
import { portalRequest } from '../../utils/portalApiClient'
import { useAuth } from '../../context/AuthContext'

interface PiiField {
  key: string
  label: string
  value: string
}

const PREDEFINED_FIELDS = [
  { key: 'fullName', label: 'Full Name' },
  { key: 'dateOfBirth', label: 'Date of Birth' },
  { key: 'gender', label: 'Gender' },
  { key: 'email', label: 'Email Address' },
  { key: 'phone', label: 'Phone Number' },
  { key: 'address', label: 'Home Address' },
  { key: 'nationality', label: 'Nationality' },
  { key: 'aadhaar', label: 'Aadhaar Number' },
  { key: 'pan', label: 'PAN Number' },
  { key: 'other', label: 'Other' },
]

function FieldRow({
  field,
  onSave,
  onDelete,
}: {
  field: PiiField
  onSave: (key: string, value: string) => void
  onDelete: (key: string) => void
}): React.JSX.Element {
  const { t } = useTranslation('common')
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(field.value)

  const handleSave = (): void => {
    onSave(field.key, draft)
    setEditing(false)
  }

  const handleCancel = (): void => {
    setDraft(field.value)
    setEditing(false)
  }

  return (
    <Box
      sx={{
        py: 2,
        display: 'flex',
        alignItems: editing ? 'flex-start' : 'center',
        gap: 2,
        borderBottom: '1px solid',
        borderColor: 'divider',
        '&:last-child': { borderBottom: 'none' },
      }}
    >
      <Box sx={{ flex: 1 }}>
        <Typography
          variant="caption"
          color="text.secondary"
          fontWeight={700}
          sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.5 }}
        >
          {field.label}
        </Typography>
        {editing ? (
          <Stack spacing={1}>
            <TextField
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              size="small"
              fullWidth
              autoFocus
            />
            <Stack direction="row" spacing={1}>
              <Button size="small" variant="contained" onClick={handleSave}>
                {t('customer.myData.save')}
              </Button>
              <Button size="small" variant="outlined" onClick={handleCancel}>
                {t('customer.myData.cancel')}
              </Button>
            </Stack>
          </Stack>
        ) : (
          <Typography variant="body2" fontWeight={500}>
            {field.value}
          </Typography>
        )}
      </Box>
      {!editing && (
        <Stack direction="row" spacing={0.5}>
          <IconButton
            size="small"
            aria-label={t('customer.myData.editAria')}
            onClick={() => setEditing(true)}
          >
            <Pencil size={16} />
          </IconButton>
          <IconButton
            size="small"
            aria-label={t('customer.myData.deleteAria')}
            color="error"
            onClick={() => onDelete(field.key)}
          >
            <Trash size={16} />
          </IconButton>
        </Stack>
      )}
    </Box>
  )
}

function MyDataPage(): React.JSX.Element {
  const { t } = useTranslation('common')
  const { session } = useAuth()
  const username = session?.username ?? ''
  const queryClient = useQueryClient()
  const [addOpen, setAddOpen] = useState(false)
  const [addKey, setAddKey] = useState('fullName')
  const [addCustomLabel, setAddCustomLabel] = useState('')
  const [addValue, setAddValue] = useState('')

  const piiQuery = useQuery<PiiField[]>({
    queryKey: ['user-pii', username],
    queryFn: () => portalRequest<PiiField[]>(`/api/users/${username}/pii`),
    enabled: Boolean(username),
  })

  const upsertMutation = useMutation({
    mutationFn: (items: PiiField[]) =>
      portalRequest<PiiField[]>(`/api/users/${username}/pii`, {
        method: 'PUT',
        body: JSON.stringify(items),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['user-pii', username] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (key: string) =>
      portalRequest(`/api/users/${username}/pii/${key}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['user-pii', username] })
    },
  })

  const fields = piiQuery.data ?? []

  const handleSave = useCallback(
    (key: string, value: string): void => {
      const existing = fields.find((f) => f.key === key)
      if (!existing) return
      upsertMutation.mutate([{ key, label: existing.label, value }])
    },
    [fields, upsertMutation],
  )

  const handleDelete = useCallback(
    (key: string): void => {
      deleteMutation.mutate(key)
    },
    [deleteMutation],
  )

  const handleAdd = (): void => {
    const preset = PREDEFINED_FIELDS.find((f) => f.key === addKey)
    const label = addKey === 'other' ? addCustomLabel.trim() : (preset?.label ?? addKey)
    const key =
      addKey === 'other' ? addCustomLabel.trim().toLowerCase().replace(/\s+/g, '_') : addKey
    if (!key || !addValue.trim()) return
    upsertMutation.mutate([{ key, label, value: addValue.trim() }])
    setAddOpen(false)
    setAddKey('fullName')
    setAddCustomLabel('')
    setAddValue('')
  }

  const existingKeys = new Set(fields.map((f) => f.key))
  const availablePresets = PREDEFINED_FIELDS.filter((p) => !existingKeys.has(p.key))

  return (
    <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
      <Stack spacing={3}>
        <Stack spacing={1}>
          <HeaderBreadcrumbs />
          <Typography variant="h4" fontWeight={700}>
            {t('customer.myData.title')}
          </Typography>
        </Stack>

        <Card sx={{ boxShadow: 1 }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              px: 3,
              pt: 2.5,
              pb: 0,
            }}
          >
            <Typography variant="subtitle1" fontWeight={700}>
              {t('customer.myData.sectionTitle')}
            </Typography>
            <Button variant="outlined" size="small" onClick={() => setAddOpen(true)}>
              {t('customer.myData.addField')}
            </Button>
          </Box>
          <Divider sx={{ mt: 2 }} />
          <CardContent sx={{ pt: 0, px: 3 }}>
            {piiQuery.isLoading ? (
              <Typography color="text.secondary" sx={{ py: 2 }}>
                {t('customer.myData.loading')}
              </Typography>
            ) : fields.length === 0 ? (
              <Box sx={{ py: 4, textAlign: 'center' }}>
                <Typography color="text.secondary" gutterBottom>
                  {t('customer.myData.emptyTitle')}
                </Typography>
                <Button variant="contained" size="small" onClick={() => setAddOpen(true)}>
                  {t('customer.myData.addFirst')}
                </Button>
              </Box>
            ) : (
              fields.map((field) => (
                <FieldRow
                  key={field.key}
                  field={field}
                  onSave={handleSave}
                  onDelete={handleDelete}
                />
              ))
            )}
          </CardContent>
        </Card>
      </Stack>

      <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{t('customer.myData.addDialogTitle')}</DialogTitle>
        <Divider />
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              select
              label={t('customer.myData.fieldType')}
              value={addKey}
              onChange={(e) => setAddKey(e.target.value)}
              fullWidth
              size="small"
            >
              {availablePresets.map((p) => (
                <MenuItem key={p.key} value={p.key}>
                  {t(`customer.myData.presets.${p.key}`, { defaultValue: p.label })}
                </MenuItem>
              ))}
            </TextField>
            {addKey === 'other' && (
              <TextField
                label={t('customer.myData.customLabel')}
                value={addCustomLabel}
                onChange={(e) => setAddCustomLabel(e.target.value)}
                fullWidth
                size="small"
                placeholder={t('customer.myData.customLabelPlaceholder')}
              />
            )}
            <TextField
              label={t('customer.myData.value')}
              value={addValue}
              onChange={(e) => setAddValue(e.target.value)}
              fullWidth
              size="small"
              autoFocus={addKey !== 'other'}
            />
          </Stack>
        </DialogContent>
        <Divider />
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button variant="outlined" onClick={() => setAddOpen(false)}>
            {t('customer.myData.cancel')}
          </Button>
          <Button
            variant="contained"
            disabled={
              !addValue.trim() ||
              (addKey === 'other' && !addCustomLabel.trim()) ||
              upsertMutation.isPending
            }
            onClick={handleAdd}
          >
            {upsertMutation.isPending ? t('customer.myData.adding') : t('customer.myData.add')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default MyDataPage
