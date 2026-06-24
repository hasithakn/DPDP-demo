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
import { Link, useNavigate } from 'react-router-dom'
import { portalRequest } from '../../utils/portalApiClient'
import { useAuth } from '../../context/AuthContext'

interface RegisterForm {
  email: string
  name: string
  password: string
}

function RegisterPage(): React.JSX.Element {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState<RegisterForm>({ email: '', name: '', password: '' })
  const [error, setError] = useState<string>('')
  const [loading, setLoading] = useState(false)

  const handleChange = (field: keyof RegisterForm) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
    setError('')
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault()
    if (!form.email.trim()) {
      setError('Email is required.')
      return
    }
    setLoading(true)
    try {
      await portalRequest('/api/users', {
        method: 'POST',
        body: JSON.stringify({ username: form.email.trim(), name: form.name, password: form.password }),
      })
      login(form.email.trim())
      navigate('/customer/consents', { replace: true, state: { registered: true } })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed'
      setError(msg.includes('409') ? 'This email is already registered. Try signing in.' : msg)
    } finally {
      setLoading(false)
    }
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
      <Card sx={{ width: '100%', maxWidth: 460, boxShadow: 3 }}>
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
                Create Account
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Register as a new customer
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
                  label="Email Address"
                  type="email"
                  value={form.email}
                  onChange={handleChange('email')}
                  fullWidth
                  required
                  autoFocus
                  autoComplete="email"
                  helperText="This will be your username"
                />
                <TextField
                  label="Full Name"
                  value={form.name}
                  onChange={handleChange('name')}
                  fullWidth
                  autoComplete="name"
                />
                <TextField
                  label="Password"
                  type="password"
                  value={form.password}
                  onChange={handleChange('password')}
                  fullWidth
                  autoComplete="new-password"
                />
                <Button type="submit" variant="contained" fullWidth size="large" disabled={loading}>
                  {loading ? 'Creating account...' : 'Create Account'}
                </Button>
              </Stack>
            </Box>

            <Divider sx={{ width: '100%' }} />

            <Typography variant="body2" color="text.secondary">
              Already have an account?{' '}
              <Link to="/login" style={{ color: 'inherit', fontWeight: 600 }}>
                Sign in
              </Link>
            </Typography>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  )
}

export default RegisterPage
