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
  Skeleton,
  Stack,
  Typography,
} from '@wso2/oxygen-ui'
import { MessageCircle, Settings, ShieldCheck } from '@wso2/oxygen-ui-icons-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import HeaderBreadcrumbs from '../../components/layout/main-layout/HeaderBreadcrumbs'
import {
  useConsentListQuery,
} from '../consent-registry/hooks/useConsentQueries'
import { useQuery } from '@tanstack/react-query'
import { portalRequest } from '../../utils/portalApiClient'

function StatCard({
  label,
  value,
  color,
  loading,
}: {
  label: string
  value: number | string
  color?: string
  loading?: boolean
}): React.JSX.Element {
  return (
    <Card sx={{ boxShadow: 1, flex: 1 }}>
      <CardContent>
        <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 1 }}>
          {label}
        </Typography>
        {loading ? (
          <Skeleton variant="text" width={60} height={40} />
        ) : (
          <Typography variant="h3" fontWeight={700} color={color ?? 'text.primary'}>
            {value}
          </Typography>
        )}
      </CardContent>
    </Card>
  )
}

function DashboardPage(): React.JSX.Element {
  const { t } = useTranslation('common')
  const navigate = useNavigate()

  const allQuery = useConsentListQuery({ status: 'All', startDate: '', endDate: '', consentType: '', userId: '' }, 0, 1)
  const activeQuery = useConsentListQuery({ status: 'Active', startDate: '', endDate: '', consentType: '', userId: '' }, 0, 1)
  const revokedQuery = useConsentListQuery({ status: 'Revoked', startDate: '', endDate: '', consentType: '', userId: '' }, 0, 1)

  const grievancesQuery = useQuery<{ status: string }[]>({
    queryKey: ['grievances'],
    queryFn: () => portalRequest<{ status: string }[]>('/api/grievances'),
  })
  const pendingGrievances = (grievancesQuery.data ?? []).filter((g) => g.status !== 'Resolved').length

  const isLoading = allQuery.isLoading || activeQuery.isLoading || revokedQuery.isLoading

  return (
    <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
      <Stack spacing={4}>
        <Stack spacing={1}>
          <HeaderBreadcrumbs />
          <Typography variant="h4" fontWeight={700}>
            {t('dashboard.title')}
          </Typography>
        </Stack>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' },
            gap: 2,
          }}
        >
          <StatCard
            label={t('dashboard.totalConsents')}
            value={allQuery.data?.total ?? 0}
            loading={isLoading}
          />
          <StatCard
            label={t('dashboard.activeConsents')}
            value={activeQuery.data?.total ?? 0}
            color="success.main"
            loading={isLoading}
          />
          <StatCard
            label={t('dashboard.revokedConsents')}
            value={revokedQuery.data?.total ?? 0}
            color="error.main"
            loading={isLoading}
          />
          <StatCard
            label={t('dashboard.pendingGrievances')}
            value={pendingGrievances}
            color="warning.main"
            loading={grievancesQuery.isLoading}
          />
        </Box>

        <Stack spacing={2}>
          <Typography variant="h6" fontWeight={700}>
            {t('dashboard.quickActions')}
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Button
              variant="outlined"
              startIcon={<Settings size={18} />}
              onClick={() => navigate('/admin/configuration')}
              sx={{ justifyContent: 'flex-start', px: 3, py: 1.5 }}
            >
              {t('dashboard.configureSystem')}
            </Button>
            <Button
              variant="outlined"
              startIcon={<ShieldCheck size={18} />}
              onClick={() => navigate('/admin/consents')}
              sx={{ justifyContent: 'flex-start', px: 3, py: 1.5 }}
            >
              {t('dashboard.viewAllConsents')}
            </Button>
            <Button
              variant="outlined"
              startIcon={<MessageCircle size={18} />}
              onClick={() => navigate('/admin/grievances')}
              sx={{ justifyContent: 'flex-start', px: 3, py: 1.5 }}
            >
              {t('dashboard.viewGrievances')}
            </Button>
          </Stack>
        </Stack>
      </Stack>
    </Box>
  )
}

export default DashboardPage
