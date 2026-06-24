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
  CircularProgress,
  Divider,
  Stack,
  Typography,
} from '@wso2/oxygen-ui'
import { CheckCircle, CircleX } from '@wso2/oxygen-ui-icons-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import HeaderBreadcrumbs from '../../components/layout/main-layout/HeaderBreadcrumbs'
import { portalRequest } from '../../utils/portalApiClient'
import { useAuth } from '../../context/AuthContext'

type PageStep = 'impact' | 'progress' | 'done' | 'error'

const IMPACT_ITEMS = [
  'All personal information (PII) stored in this portal will be permanently deleted.',
  'Your consent records will be anonymised — your identity replaced with a random ID.',
  'Grievance records will be de-linked from your account.',
  'Your login access will be immediately revoked.',
]

const PROGRESS_LABELS = [
  'Deleting personal information…',
  'Anonymising grievance records…',
  'Anonymising consent authorizations…',
  'Removing account…',
]

function ImpactItem({ text }: { text: string }): React.JSX.Element {
  return (
    <Stack direction="row" spacing={1.5} alignItems="flex-start">
      <Box sx={{ color: 'error.main', mt: 0.25, flexShrink: 0 }}>
        <CircleX size={18} />
      </Box>
      <Typography variant="body2">{text}</Typography>
    </Stack>
  )
}

function ProgressStep({
  label,
  done,
  active,
}: {
  label: string
  done: boolean
  active: boolean
}): React.JSX.Element {
  return (
    <Stack direction="row" spacing={2} alignItems="center">
      <Box sx={{ width: 28, display: 'flex', justifyContent: 'center' }}>
        {done ? (
          <CheckCircle size={20} color="var(--oxygen-palette-success-main, #2e7d32)" />
        ) : active ? (
          <CircularProgress size={20} />
        ) : (
          <Box
            sx={{
              width: 20,
              height: 20,
              borderRadius: '50%',
              border: '2px solid',
              borderColor: 'divider',
            }}
          />
        )}
      </Box>
      <Typography
        variant="body2"
        fontWeight={active || done ? 600 : 400}
        color={done ? 'success.main' : active ? 'text.primary' : 'text.secondary'}
      >
        {label}
      </Typography>
    </Stack>
  )
}

function DeleteAccountPage(): React.JSX.Element {
  const navigate = useNavigate()
  const { session, logout } = useAuth()
  const [step, setStep] = useState<PageStep>('impact')
  const [activeIdx, setActiveIdx] = useState<number>(-1)
  const [doneIdxs, setDoneIdxs] = useState<number[]>([])
  const [errorMsg, setErrorMsg] = useState<string>('')

  const handleConfirmDelete = async (): Promise<void> => {
    setStep('progress')
    setActiveIdx(0)
    setDoneIdxs([])

    // Cosmetic progress: tick through labels while the single API call runs.
    // The API does all the real work; we just animate labels to reflect intent.
    const tickInterval = 900 // ms per label
    const totalLabels = PROGRESS_LABELS.length
    let ticked = 0

    const ticker = setInterval(() => {
      ticked += 1
      setActiveIdx(ticked)
      setDoneIdxs((prev) => [...prev, ticked - 1])
      if (ticked >= totalLabels) clearInterval(ticker)
    }, tickInterval)

    try {
      await portalRequest<{ anonymousId: string }>(
        `/api/users/${encodeURIComponent(session?.username ?? '')}`,
        { method: 'DELETE' },
      )
      // Wait for all labels to finish ticking, then show done screen
      const remaining = (totalLabels - ticked) * tickInterval + 400
      setTimeout(() => {
        clearInterval(ticker)
        setDoneIdxs([0, 1, 2, 3])
        setStep('done')
      }, remaining)
    } catch (e) {
      clearInterval(ticker)
      setErrorMsg(e instanceof Error ? e.message : 'Deletion failed. Please try again.')
      setStep('error')
    }
  }

  const handleDone = (): void => {
    logout()
    navigate('/login', { replace: true })
  }

  if (step === 'done') {
    return (
      <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
        <Stack spacing={3} alignItems="center" sx={{ textAlign: 'center', maxWidth: 480, mx: 'auto' }}>
          <Box sx={{ color: 'success.main' }}>
            <CheckCircle size={64} />
          </Box>
          <Typography variant="h4" fontWeight={700}>
            Account deleted
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Your personal data has been removed and your consent records have been anonymised in
            accordance with the Digital Personal Data Protection Act, 2023.
          </Typography>
          <Button variant="contained" onClick={handleDone} size="large">
            Close
          </Button>
        </Stack>
      </Box>
    )
  }

  if (step === 'error') {
    return (
      <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
        <Stack spacing={3} sx={{ maxWidth: 480 }}>
          <Alert severity="error">{errorMsg}</Alert>
          <Button variant="outlined" onClick={() => setStep('impact')}>
            Go back
          </Button>
        </Stack>
      </Box>
    )
  }

  if (step === 'progress') {
    return (
      <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
        <Stack spacing={3} sx={{ maxWidth: 480 }}>
          <Typography variant="h5" fontWeight={700}>
            Deleting your account…
          </Typography>
          <Card sx={{ boxShadow: 1 }}>
            <CardContent>
              <Stack spacing={2}>
                {PROGRESS_LABELS.map((label, idx) => (
                  <ProgressStep
                    key={label}
                    label={label}
                    done={doneIdxs.includes(idx)}
                    active={activeIdx === idx && !doneIdxs.includes(idx)}
                  />
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Box>
    )
  }

  return (
    <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
      <Stack spacing={3} sx={{ maxWidth: 600 }}>
        <Stack spacing={1}>
          <HeaderBreadcrumbs />
          <Typography variant="h4" fontWeight={700}>
            Delete Account
          </Typography>
        </Stack>

        <Alert severity="warning">
          <Typography fontWeight={700}>
            This action is irreversible. Please read carefully before proceeding.
          </Typography>
        </Alert>

        <Card sx={{ boxShadow: 1 }}>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="subtitle1" fontWeight={700}>
                What happens when you delete your account
              </Typography>
              <Divider />
              <Stack spacing={1.5}>
                {IMPACT_ITEMS.map((text) => (
                  <ImpactItem key={text} text={text} />
                ))}
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        <Card sx={{ boxShadow: 1, borderLeft: 3, borderColor: 'info.main' }}>
          <CardContent>
            <Typography variant="body2" color="text.secondary">
              Anonymisation is performed in accordance with{' '}
              <strong>Section 12 of the Digital Personal Data Protection Act, 2023</strong>. Your
              data will no longer be traceable back to you while audit trails remain intact.
            </Typography>
          </CardContent>
        </Card>

        <Stack direction="row" spacing={2}>
          <Button variant="outlined" onClick={() => navigate(-1)}>
            Cancel
          </Button>
          <Button variant="contained" color="error" onClick={() => { void handleConfirmDelete() }}>
            Delete My Account
          </Button>
        </Stack>
      </Stack>
    </Box>
  )
}

export default DeleteAccountPage
