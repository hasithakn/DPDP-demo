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

import { Box, Breadcrumbs, Link, Typography } from '@wso2/oxygen-ui'
import { ChevronRight } from '@wso2/oxygen-ui-icons-react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink, useLocation } from 'react-router-dom'

interface BreadcrumbItem {
  label: string
  path: string
  isCurrent: boolean
}

function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function buildBreadcrumbItems(pathname: string, labels: Record<string, string>): BreadcrumbItem[] {
  const adminHome: BreadcrumbItem = {
    label: labels.home,
    path: '/admin/dashboard',
    isCurrent: false,
  }
  const customerHome: BreadcrumbItem = {
    label: labels.myConsents,
    path: '/customer/consents',
    isCurrent: false,
  }

  if (pathname.startsWith('/admin/')) {
    const rest = pathname.slice('/admin/'.length)

    if (rest === 'dashboard' || rest === '') {
      return [{ ...adminHome, isCurrent: true }]
    }

    if (rest === 'consents') {
      return [adminHome, { label: labels.allConsents, path: '/admin/consents', isCurrent: true }]
    }

    const consentDetailMatch = rest.match(/^consents\/([^/]+)$/)
    if (consentDetailMatch) {
      return [
        adminHome,
        { label: labels.allConsents, path: '/admin/consents', isCurrent: false },
        {
          label: safeDecodeURIComponent(consentDetailMatch[1]),
          path: pathname,
          isCurrent: true,
        },
      ]
    }

    if (rest === 'grievances') {
      return [
        adminHome,
        { label: labels.grievances, path: '/admin/grievances', isCurrent: true },
      ]
    }

    if (rest === 'configuration') {
      return [
        adminHome,
        { label: labels.configuration, path: '/admin/configuration', isCurrent: true },
      ]
    }

    return [{ ...adminHome, isCurrent: true }]
  }

  if (pathname.startsWith('/customer/')) {
    const rest = pathname.slice('/customer/'.length)

    if (rest === 'consents') {
      return [{ ...customerHome, isCurrent: true }]
    }

    const consentDetailMatch = rest.match(/^consents\/([^/]+)$/)
    if (consentDetailMatch) {
      return [
        customerHome,
        {
          label: safeDecodeURIComponent(consentDetailMatch[1]),
          path: pathname,
          isCurrent: true,
        },
      ]
    }

    if (rest === 'my-data') {
      return [customerHome, { label: labels.myData, path: '/customer/my-data', isCurrent: true }]
    }

    if (rest === 'grievance') {
      return [
        customerHome,
        { label: labels.fileAConcern, path: '/customer/grievance', isCurrent: true },
      ]
    }

    if (rest === 'account') {
      return [customerHome, { label: labels.account, path: '/customer/account', isCurrent: true }]
    }

    if (rest === 'account/delete') {
      return [
        customerHome,
        { label: labels.account, path: '/customer/account', isCurrent: false },
        { label: labels.deleteAccount, path: '/customer/account/delete', isCurrent: true },
      ]
    }

    return [{ ...customerHome, isCurrent: true }]
  }

  return [{ ...adminHome, isCurrent: true }]
}

function HeaderBreadcrumbs(): null {
  return null
}

export default HeaderBreadcrumbs
