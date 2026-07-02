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

import { Box, Button, Card, CardContent, Divider, Stack, Typography } from '@wso2/oxygen-ui'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import HeaderBreadcrumbs from '../../components/layout/main-layout/HeaderBreadcrumbs'
import { useAuth } from '../../context/AuthContext'

function AccountPage(): React.JSX.Element {
  const { t } = useTranslation('common')
  const navigate = useNavigate()
  const { session } = useAuth()

  return (
    <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
      <Stack spacing={3}>
        <Stack spacing={1}>
          <HeaderBreadcrumbs />
          <Typography variant="h4" fontWeight={700}>
            {t('customer.account.title')}
          </Typography>
        </Stack>

        <Card sx={{ boxShadow: 1 }}>
          <CardContent>
            <Stack spacing={1}>
              <Typography
                variant="subtitle2"
                color="text.secondary"
                sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}
              >
                {t('customer.account.signedInAs')}
              </Typography>
              <Typography variant="h6" fontWeight={600}>
                {session?.username}
              </Typography>
            </Stack>
          </CardContent>
        </Card>

        <Card sx={{ boxShadow: 1, borderLeft: 3, borderColor: 'error.main' }}>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="subtitle1" fontWeight={700} color="error.main">
                {t('customer.account.deleteTitle')}
              </Typography>
              <Divider />
              <Typography variant="body2" color="text.secondary">
                {t('customer.account.deleteDescription')}
              </Typography>
              <Box>
                <Button
                  variant="outlined"
                  color="error"
                  onClick={() => navigate('/customer/account/delete')}
                >
                  {t('customer.account.deleteButton')}
                </Button>
              </Box>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </Box>
  )
}

export default AccountPage
