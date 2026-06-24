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

import { Alert, Box, Button, Card, CardContent, Divider, Stack, TextField, Typography } from '@wso2/oxygen-ui'
import { useState } from 'react'
import { Navigate, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

function LoginPage(): React.JSX.Element {
  const { session, login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState<string>('')
  const [password, setPassword] = useState<string>('')
  const [error, setError] = useState<string>('')

  if (session) {
    return <Navigate to={session.role === 'admin' ? '/admin/dashboard' : '/customer/consents'} replace />
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault()
    if (!username.trim()) {
      setError('Please enter your username.')
      return
    }
    const newSession = login(username)
    navigate(newSession.role === 'admin' ? '/admin/dashboard' : '/customer/consents', {
      replace: true,
    })
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        p: 2,
      }}
    >
      <Card sx={{ width: '100%', maxWidth: 420, boxShadow: 3 }}>
        <CardContent sx={{ p: 4 }}>
          <Stack spacing={3} alignItems="center">
            <Box
              component="img"
              src="/wso2-logo.png"
              alt="WSO2"
              aria-hidden="true"
              sx={{ width: 48, height: 48, objectFit: 'contain' }}
            />
            <Stack spacing={0.5} alignItems="center">
              <Typography variant="h5" fontWeight={700} textAlign="center">
                One-Stop Consent Portal
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Sign in to manage consent
              </Typography>
            </Stack>

            {error ? (
              <Alert severity="error" sx={{ width: '100%' }}>
                {error}
              </Alert>
            ) : null}

            <Box component="form" onSubmit={handleSubmit} sx={{ width: '100%' }}>
              <Stack spacing={2}>
                <TextField
                  label="Username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value)
                    setError('')
                  }}
                  fullWidth
                  autoFocus
                  autoComplete="username"
                />
                <TextField
                  label="Password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  fullWidth
                  autoComplete="current-password"
                />
                <Button type="submit" variant="contained" fullWidth size="large">
                  Sign In
                </Button>
              </Stack>
            </Box>

            <Typography variant="caption" color="text.secondary" textAlign="center">
              Enter <strong>admin</strong> for the Admin / DPO view,
              <br />
              or any other username for the Customer view.
            </Typography>

            <Divider sx={{ width: '100%' }} />

            <Typography variant="body2" color="text.secondary">
              New user?{' '}
              <Link to="/register" style={{ color: 'inherit', fontWeight: 600 }}>
                Create an account
              </Link>
            </Typography>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  )
}

export default LoginPage
