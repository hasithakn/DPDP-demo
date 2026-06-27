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

import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import MainLayout from './components/layout/main-layout/MainLayout'
import { useAuth } from './context/AuthContext'
import type { UserRole } from './context/AuthContext'
import LoginPage from './features/auth/LoginPage'
import RegisterPage from './features/auth/RegisterPage'
import AdminAccountPage from './features/admin/AdminAccountPage'
import ConsentDetailsPage from './features/consent-registry/ConsentDetailsPage'
import ConsentRegistryPage from './features/consent-registry/ConsentRegistryPage'
import ElementsPage from './features/configuration/ElementsPage'
import PurposesPage from './features/configuration/PurposesPage'
import DPOPage from './features/configuration/DPOPage'
import ProcessorsPage from './features/configuration/ProcessorsPage'
import AccountPage from './features/customer/AccountPage'
import DeleteAccountPage from './features/customer/DeleteAccountPage'
import CustomerGrievancesPage from './features/customer/GrievancesPage'
import MyConsentDetailPage from './features/customer/MyConsentDetailPage'
import MyConsentsPage from './features/customer/MyConsentsPage'
import MyDataPage from './features/customer/MyDataPage'
import DashboardPage from './features/dashboard/DashboardPage'
import GrievancesPage from './features/grievances/GrievancesPage'

function ProtectedRoute({ requiredRole }: { requiredRole?: UserRole }): React.JSX.Element {
  const { session } = useAuth()

  if (!session) {
    return <Navigate to="/login" replace />
  }

  if (requiredRole && session.role !== requiredRole) {
    return (
      <Navigate
        to={session.role === 'admin' ? '/admin/dashboard' : '/customer/consents'}
        replace
      />
    )
  }

  return <Outlet />
}

function App(): React.JSX.Element {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route element={<ProtectedRoute requiredRole="admin" />}>
            <Route path="/admin/dashboard" element={<DashboardPage />} />
            <Route path="/admin/consents" element={<ConsentRegistryPage />} />
            <Route path="/admin/consents/:id" element={<ConsentDetailsPage />} />
            <Route path="/admin/grievances" element={<GrievancesPage />} />
            <Route path="/admin/account" element={<AdminAccountPage />} />
            <Route path="/admin/elements" element={<ElementsPage />} />
            <Route path="/admin/purposes" element={<PurposesPage />} />
            <Route path="/admin/dpo" element={<DPOPage />} />
            <Route path="/admin/processors" element={<ProcessorsPage />} />
          </Route>
          <Route element={<ProtectedRoute requiredRole="customer" />}>
            <Route path="/customer/consents" element={<MyConsentsPage />} />
            <Route path="/customer/consents/:id" element={<MyConsentDetailPage />} />
            <Route path="/customer/my-data" element={<MyDataPage />} />
            <Route path="/customer/grievances" element={<CustomerGrievancesPage />} />
            <Route path="/customer/account" element={<AccountPage />} />
            <Route path="/customer/account/delete" element={<DeleteAccountPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default App
