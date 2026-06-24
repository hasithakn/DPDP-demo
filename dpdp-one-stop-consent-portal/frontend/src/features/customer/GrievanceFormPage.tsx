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
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@wso2/oxygen-ui'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import HeaderBreadcrumbs from '../../components/layout/main-layout/HeaderBreadcrumbs'
import { portalRequest } from '../../utils/portalApiClient'
import { useAuth } from '../../context/AuthContext'

interface DPODetails {
  email: string
  name?: string
  phone?: string
}

interface SubmittedGrievance {
  reference: string
  deadline: string
}

function addDays(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toLocaleDateString(undefined, { dateStyle: 'long' })
}

function GrievanceFormPage(): React.JSX.Element {
  const { t } = useTranslation('common')
  const { session } = useAuth()
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [errors, setErrors] = useState<{ subject?: string; description?: string }>({})
  const [submitted, setSubmitted] = useState<SubmittedGrievance | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const dpoQuery = useQuery<DPODetails>({
    queryKey: ['dpo'],
    queryFn: () => portalRequest<DPODetails>('/api/dpo'),
  })

  const dpoDetails = dpoQuery.data ?? { email: '' }

  const subjects = [
    { value: 'dataBreach', label: t('customer.grievance.subjects.dataBreach') },
    { value: 'incorrectData', label: t('customer.grievance.subjects.incorrectData') },
    { value: 'consentNotHonoured', label: t('customer.grievance.subjects.consentNotHonoured') },
    { value: 'unlawfulProcessing', label: t('customer.grievance.subjects.unlawfulProcessing') },
    { value: 'other', label: t('customer.grievance.subjects.other') },
  ]

  const validate = (): boolean => {
    const newErrors: typeof errors = {}
    if (!subject) newErrors.subject = t('customer.grievance.validation.selectSubject')
    if (!description.trim()) newErrors.description = t('customer.grievance.validation.enterDescription')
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
          customer: session?.username ? `${session.username}@example.com` : '',
          subject,
          description,
        }),
      })
      setSubmitted({ reference: result.id, deadline: addDays(90) })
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

  if (submitted) {
    return (
      <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
        <Stack spacing={3}>
          <Stack spacing={1}>
            <HeaderBreadcrumbs />
            <Typography variant="h4" fontWeight={700}>
              {t('customer.grievance.title')}
            </Typography>
          </Stack>

          <Alert severity="success">
            <Typography fontWeight={700} gutterBottom>
              {t('customer.grievance.successTitle')} — {submitted.reference}
            </Typography>
            <Typography variant="body2">
              {t('customer.grievance.successDeadline')}: {submitted.deadline}
            </Typography>
            <Typography variant="body2">{t('customer.grievance.emailNote')}</Typography>
          </Alert>

          <Box>
            <Button variant="outlined" onClick={handleReset}>
              {t('customer.grievance.submitAnother')}
            </Button>
          </Box>
        </Stack>
      </Box>
    )
  }

  return (
    <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
      <Stack spacing={3}>
        <Stack spacing={1}>
          <HeaderBreadcrumbs />
          <Typography variant="h4" fontWeight={700}>
            {t('customer.grievance.title')}
          </Typography>
        </Stack>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '2fr 1fr' },
            gap: 3,
            alignItems: 'flex-start',
          }}
        >
          <Card sx={{ boxShadow: 1 }}>
            <CardContent>
              <Box component="form" onSubmit={handleSubmit}>
                <Stack spacing={3}>
                  <TextField
                    select
                    label={t('customer.grievance.subjectLabel')}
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
                    {subjects.map((opt) => (
                      <MenuItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </MenuItem>
                    ))}
                  </TextField>

                  <TextField
                    label={t('customer.grievance.descriptionLabel')}
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value)
                      setErrors((prev) => ({ ...prev, description: undefined }))
                    }}
                    multiline
                    rows={5}
                    fullWidth
                    placeholder={t('customer.grievance.descriptionPlaceholder')}
                    error={Boolean(errors.description)}
                    helperText={errors.description}
                    required
                  />

                  <Button type="submit" variant="contained" size="large" disabled={submitting}>
                    {submitting ? 'Submitting...' : t('customer.grievance.submit')}
                  </Button>
                </Stack>
              </Box>
            </CardContent>
          </Card>

          <Card sx={{ boxShadow: 1 }}>
            <CardContent>
              <Stack spacing={2}>
                <Typography variant="subtitle1" fontWeight={700}>
                  {t('customer.grievance.dpoTitle')}
                </Typography>
                <Divider />
                <Stack spacing={0.5}>
                  {dpoDetails.email ? (
                    <Typography variant="body2" color="text.secondary">
                      {dpoDetails.email}
                    </Typography>
                  ) : (
                    <Typography variant="body2" color="text.disabled">
                      Not configured
                    </Typography>
                  )}
                </Stack>
                <Divider />
                <Alert severity="info" icon={false}>
                  <Typography variant="body2">{t('customer.grievance.dpdpNote')}</Typography>
                </Alert>
              </Stack>
            </CardContent>
          </Card>
        </Box>
      </Stack>
    </Box>
  )
}

export default GrievanceFormPage
