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

import { Box, Card, CardContent, Chip, Stack, Typography } from '@wso2/oxygen-ui'
import HeaderBreadcrumbs from '../../components/layout/main-layout/HeaderBreadcrumbs'
import { useAuth } from '../../context/AuthContext'

function AdminAccountPage(): React.JSX.Element {
  const { session } = useAuth()

  return (
    <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
      <Stack spacing={3}>
        <Stack spacing={1}>
          <HeaderBreadcrumbs />
          <Typography variant="h4" fontWeight={700}>
            Admin Profile
          </Typography>
        </Stack>

        <Card sx={{ boxShadow: 1, maxWidth: 480 }}>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="subtitle2" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Signed in as
              </Typography>
              <Typography variant="h5" fontWeight={700}>
                {session?.username}
              </Typography>
              <Chip label="Administrator" color="primary" size="small" sx={{ width: 'fit-content' }} />
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </Box>
  )
}

export default AdminAccountPage
