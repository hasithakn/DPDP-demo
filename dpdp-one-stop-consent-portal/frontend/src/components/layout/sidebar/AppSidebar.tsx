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

import { Sidebar } from '@wso2/oxygen-ui'
import {
  House,
  MessageCircle,
  ShieldCheck,
  Inbox,
  Tag,
  Target,
  UserCheck,
  Server,
} from '@wso2/oxygen-ui-icons-react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'

interface AppSidebarProps {
  collapsed: boolean
}

interface SidebarItem {
  id: string
  labelKey: string
  path: string
  icon: React.JSX.Element
}

const ADMIN_DASHBOARD_ITEMS: SidebarItem[] = [
  {
    id: 'admin-dashboard',
    labelKey: 'sidebar.dashboard',
    path: '/admin/dashboard',
    icon: <House size={18} />,
  },
]

const ADMIN_CONSENT_ITEMS: SidebarItem[] = [
  {
    id: 'admin-all-consents',
    labelKey: 'sidebar.allConsents',
    path: '/admin/consents',
    icon: <ShieldCheck size={18} />,
  },
]

const ADMIN_COMPLIANCE_ITEMS: SidebarItem[] = [
  {
    id: 'admin-grievances',
    labelKey: 'sidebar.grievances',
    path: '/admin/grievances',
    icon: <MessageCircle size={18} />,
  },
]

const ADMIN_ADMIN_ITEMS: SidebarItem[] = [
  {
    id: 'admin-elements',
    labelKey: 'sidebar.consentElements',
    path: '/admin/elements',
    icon: <Tag size={18} />,
  },
  {
    id: 'admin-purposes',
    labelKey: 'sidebar.consentPurposes',
    path: '/admin/purposes',
    icon: <Target size={18} />,
  },
  {
    id: 'admin-dpo',
    labelKey: 'sidebar.dataProtectionOfficers',
    path: '/admin/dpo',
    icon: <UserCheck size={18} />,
  },
  {
    id: 'admin-processors',
    labelKey: 'sidebar.dataProcessors',
    path: '/admin/processors',
    icon: <Server size={18} />,
  },
]

const CUSTOMER_ITEMS: SidebarItem[] = [
  {
    id: 'customer-consents',
    labelKey: 'sidebar.myConsents',
    path: '/customer/consents',
    icon: <ShieldCheck size={18} />,
  },
  {
    id: 'customer-grievances',
    labelKey: 'sidebar.myGrievances',
    path: '/customer/grievances',
    icon: <Inbox size={18} />,
  },
]

function mapAdminPathToMenuId(pathname: string): string {
  if (pathname.startsWith('/admin/consents')) return 'admin-all-consents'
  if (pathname.startsWith('/admin/grievances')) return 'admin-grievances'
  if (pathname.startsWith('/admin/elements')) return 'admin-elements'
  if (pathname.startsWith('/admin/purposes')) return 'admin-purposes'
  if (pathname.startsWith('/admin/dpo')) return 'admin-dpo'
  if (pathname.startsWith('/admin/processors')) return 'admin-processors'
  return 'admin-dashboard'
}

function mapCustomerPathToMenuId(pathname: string): string {
  if (pathname.startsWith('/customer/consents')) return 'customer-consents'
  if (pathname.startsWith('/customer/grievances')) return 'customer-grievances'
  return 'customer-consents'
}

function AdminSidebar({
  collapsed,
  activeItem,
  onSelect,
}: {
  collapsed: boolean
  activeItem: string
  onSelect: (id: string) => void
}): React.JSX.Element {
  const { t } = useTranslation('common')

  return (
    <Sidebar
      collapsed={collapsed}
      activeItem={activeItem}
      onSelect={onSelect}
      aria-label={t('sidebar.ariaLabel')}
    >
      <Sidebar.Nav>
        <Sidebar.Category>
          {ADMIN_DASHBOARD_ITEMS.map((item) => (
            <Sidebar.Item key={item.id} id={item.id}>
              <Sidebar.ItemIcon>{item.icon}</Sidebar.ItemIcon>
              <Sidebar.ItemLabel>{t(item.labelKey)}</Sidebar.ItemLabel>
            </Sidebar.Item>
          ))}
        </Sidebar.Category>

        <Sidebar.Category>
          <Sidebar.CategoryLabel>{t('sidebar.consentManagement')}</Sidebar.CategoryLabel>
          {ADMIN_CONSENT_ITEMS.map((item) => (
            <Sidebar.Item key={item.id} id={item.id}>
              <Sidebar.ItemIcon>{item.icon}</Sidebar.ItemIcon>
              <Sidebar.ItemLabel>{t(item.labelKey)}</Sidebar.ItemLabel>
            </Sidebar.Item>
          ))}
        </Sidebar.Category>

        <Sidebar.Category>
          <Sidebar.CategoryLabel>{t('sidebar.compliance')}</Sidebar.CategoryLabel>
          {ADMIN_COMPLIANCE_ITEMS.map((item) => (
            <Sidebar.Item key={item.id} id={item.id}>
              <Sidebar.ItemIcon>{item.icon}</Sidebar.ItemIcon>
              <Sidebar.ItemLabel>{t(item.labelKey)}</Sidebar.ItemLabel>
            </Sidebar.Item>
          ))}
        </Sidebar.Category>

        <Sidebar.Category>
          <Sidebar.CategoryLabel>{t('sidebar.administration')}</Sidebar.CategoryLabel>
          {ADMIN_ADMIN_ITEMS.map((item) => (
            <Sidebar.Item key={item.id} id={item.id}>
              <Sidebar.ItemIcon>{item.icon}</Sidebar.ItemIcon>
              <Sidebar.ItemLabel>{t(item.labelKey)}</Sidebar.ItemLabel>
            </Sidebar.Item>
          ))}
        </Sidebar.Category>
      </Sidebar.Nav>
    </Sidebar>
  )
}

function CustomerSidebar({
  collapsed,
  activeItem,
  onSelect,
}: {
  collapsed: boolean
  activeItem: string
  onSelect: (id: string) => void
}): React.JSX.Element {
  const { t } = useTranslation('common')

  return (
    <Sidebar
      collapsed={collapsed}
      activeItem={activeItem}
      onSelect={onSelect}
      aria-label={t('sidebar.ariaLabel')}
    >
      <Sidebar.Nav>
        <Sidebar.Category>
          {CUSTOMER_ITEMS.map((item) => (
            <Sidebar.Item key={item.id} id={item.id}>
              <Sidebar.ItemIcon>{item.icon}</Sidebar.ItemIcon>
              <Sidebar.ItemLabel>{t(item.labelKey)}</Sidebar.ItemLabel>
            </Sidebar.Item>
          ))}
        </Sidebar.Category>
      </Sidebar.Nav>
    </Sidebar>
  )
}

function AppSidebar({ collapsed }: AppSidebarProps): React.JSX.Element {
  const { session } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const allItems = [
    ...ADMIN_DASHBOARD_ITEMS,
    ...ADMIN_CONSENT_ITEMS,
    ...ADMIN_COMPLIANCE_ITEMS,
    ...ADMIN_ADMIN_ITEMS,
    ...CUSTOMER_ITEMS,
  ]

  const activeItem =
    session?.role === 'admin'
      ? mapAdminPathToMenuId(location.pathname)
      : mapCustomerPathToMenuId(location.pathname)

  const handleSelect = (id: string): void => {
    const selectedItem = allItems.find((item) => item.id === id)
    if (selectedItem) {
      navigate(selectedItem.path)
    }
  }

  if (session?.role === 'customer') {
    return (
      <CustomerSidebar collapsed={collapsed} activeItem={activeItem} onSelect={handleSelect} />
    )
  }

  return <AdminSidebar collapsed={collapsed} activeItem={activeItem} onSelect={handleSelect} />
}

export default AppSidebar
