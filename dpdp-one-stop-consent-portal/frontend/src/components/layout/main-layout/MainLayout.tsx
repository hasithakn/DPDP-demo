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
  AppShell,
  Box,
  Button,
  ColorSchemeToggle,
  Divider,
  Header,
  ListItemIcon,
  Menu,
  MenuItem,
  Typography,
} from '@wso2/oxygen-ui'
import { ChevronDown, Database, LogOut, Settings, User } from '@wso2/oxygen-ui-icons-react'
import { useState } from 'react'
import type { MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
import AppSidebar from '../sidebar/AppSidebar'
import LanguageSwitcher from './LanguageSwitcher'

function MainLayout(): React.JSX.Element {
  const { t } = useTranslation('common')
  const { session, logout } = useAuth()
  const navigate = useNavigate()
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false)
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)

  const handleMenuOpen = (event: MouseEvent<HTMLElement>): void => {
    setMenuAnchor(event.currentTarget)
  }

  const handleMenuClose = (): void => {
    setMenuAnchor(null)
  }

  const handleLogout = (): void => {
    handleMenuClose()
    logout()
    navigate('/login', { replace: true })
  }

  const handleNavigate = (path: string): void => {
    handleMenuClose()
    navigate(path)
  }

  return (
    <AppShell collapseOnSelectOnMobile sidebarWidth={299}>
      <AppShell.Navbar>
        <Header>
          <Header.Toggle
            collapsed={isSidebarCollapsed}
            onToggle={() => {
              setIsSidebarCollapsed((previous) => !previous)
            }}
          />
          <Header.Brand>
            <Header.BrandLogo>
              <Box
                component="img"
                src="/wso2-logo.png"
                alt=""
                aria-hidden="true"
                sx={{
                  width: 28,
                  height: 28,
                  objectFit: 'contain',
                }}
              />
            </Header.BrandLogo>
            <Header.BrandTitle>{t('app.title')}</Header.BrandTitle>
          </Header.Brand>
          <Header.Spacer />
          <Header.Actions>
            <LanguageSwitcher />
            <ColorSchemeToggle />
            {session ? (
              <>
                <Button
                  variant="text"
                  size="small"
                  onClick={handleMenuOpen}
                  endIcon={<ChevronDown size={14} />}
                  sx={{ textTransform: 'none' }}
                >
                  {session.username}
                </Button>

                <Menu
                  anchorEl={menuAnchor}
                  open={Boolean(menuAnchor)}
                  onClose={handleMenuClose}
                  transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                  anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                  PaperProps={{ sx: { minWidth: 220, mt: 0.5 } }}
                >
                  {/* User info header */}
                  <Box sx={{ px: 2, py: 1.5 }}>
                    <Typography variant="subtitle2" fontWeight={600}>
                      {session.username}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {session.role === 'admin'
                        ? t('layout.roleAdmin')
                        : t('layout.roleDataPrincipal')}
                    </Typography>
                  </Box>

                  <Divider />

                  {session.role === 'customer' && (
                    <>
                      <MenuItem onClick={() => handleNavigate('/customer/my-data')}>
                        <ListItemIcon>
                          <Database size={16} />
                        </ListItemIcon>
                        {t('layout.myPersonalData')}
                      </MenuItem>
                      <MenuItem onClick={() => handleNavigate('/customer/account')}>
                        <ListItemIcon>
                          <Settings size={16} />
                        </ListItemIcon>
                        {t('layout.account')}
                      </MenuItem>
                      <Divider />
                    </>
                  )}

                  {session.role === 'admin' && (
                    <>
                      <MenuItem onClick={() => handleNavigate('/admin/account')}>
                        <ListItemIcon>
                          <User size={16} />
                        </ListItemIcon>
                        {t('layout.adminProfile')}
                      </MenuItem>
                      <Divider />
                    </>
                  )}

                  <MenuItem onClick={handleLogout}>
                    <ListItemIcon>
                      <LogOut size={16} />
                    </ListItemIcon>
                    {t('layout.logout')}
                  </MenuItem>
                </Menu>
              </>
            ) : null}
          </Header.Actions>
        </Header>
      </AppShell.Navbar>

      <AppShell.Sidebar>
        <AppSidebar collapsed={isSidebarCollapsed} />
      </AppShell.Sidebar>

      <AppShell.Main>
        <Box
          sx={{
            width: '100%',
            maxWidth: 'none',
            flex: 1,
          }}
        >
          <Outlet />
        </Box>
      </AppShell.Main>
    </AppShell>
  )
}

export default MainLayout
