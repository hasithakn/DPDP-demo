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
  Stack,
  TextField,
  Typography,
} from '@wso2/oxygen-ui'
import { Pencil, Trash } from '@wso2/oxygen-ui-icons-react'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import HeaderBreadcrumbs from '../../components/layout/main-layout/HeaderBreadcrumbs'
import { addDPO, deleteDPO, EMPTY_DPO_FORM, fetchDPO, updateDPO } from './configurationApi'
import type { DPORecord } from './configurationApi'

function DPOPage(): React.JSX.Element {
  const queryClient = useQueryClient()
  const [addOpen, setAddOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<DPORecord | null>(null)
  const [form, setForm] = useState({ ...EMPTY_DPO_FORM })
  const [editForm, setEditForm] = useState({ ...EMPTY_DPO_FORM })

  const dpoQuery = useQuery<DPORecord[]>({
    queryKey: ['dpo'],
    queryFn: fetchDPO,
  })

  const addMutation = useMutation({
    mutationFn: addDPO,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['dpo'] })
      setAddOpen(false)
      setForm({ ...EMPTY_DPO_FORM })
    },
  })

  const editMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: typeof EMPTY_DPO_FORM }) =>
      updateDPO(id, data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['dpo'] })
      setEditTarget(null)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteDPO,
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
    <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
      <Stack spacing={3}>
        <Stack spacing={1}>
          <HeaderBreadcrumbs />
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h4" fontWeight={700}>
              Data Protection Officers
            </Typography>
            <Button variant="contained" size="small" onClick={() => setAddOpen(true)}>
              Add Officer
            </Button>
          </Box>
          <Typography variant="body2" color="text.secondary">
            Manage the designated Data Protection Officers responsible for DPDP compliance.
          </Typography>
        </Stack>

        {dpoQuery.isLoading ? (
          <Typography color="text.secondary">Loading…</Typography>
        ) : officers.length === 0 ? (
          <Card sx={{ boxShadow: 1 }}>
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Typography color="text.secondary" variant="body2">
                No Data Protection Officers configured yet.
              </Typography>
            </Box>
          </Card>
        ) : (
          <Stack spacing={1.5}>
            {officers.map((officer) => (
              <Card key={officer.id} sx={{ boxShadow: 1 }}>
                <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 2,
                    }}
                  >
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
      </Stack>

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
    </Box>
  )
}

export default DPOPage
