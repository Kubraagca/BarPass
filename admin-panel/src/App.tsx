import { Navigate, Route, Routes } from 'react-router-dom';

import { AppLayout } from './components/AppLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RoleGuard } from './components/RoleGuard';
import { LoginPage } from './pages/LoginPage';
import { AddUserPage } from './pages/AddUserPage';
import { DashboardPage } from './pages/DashboardPage';
import { CompanySecretsPage } from './pages/CompanySecretsPage';
import { EditCompanySecretPage } from './pages/EditCompanySecretPage';
import { AccessLogsPage } from './pages/AccessLogsPage';
import { PendingUsersPage } from './pages/PendingUsersPage';
import { SecretPermissionsPage } from './pages/SecretPermissionsPage';
import { UsersPage } from './pages/UsersPage';
import { UserDetailPage } from './pages/UserDetailPage';
import { CompanyApplicationsPage } from './pages/CompanyApplicationsPage';
import { CompaniesPage } from './pages/CompaniesPage';
import { EmployeeCompanySecretsPage } from './pages/EmployeeCompanySecretsPage';
import { EmployeePrivateVaultPage } from './pages/EmployeePrivateVaultPage';

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route
          path="my-company-secrets"
          element={
            <RoleGuard allowedRoles={['EMPLOYEE']}>
              <EmployeeCompanySecretsPage />
            </RoleGuard>
          }
        />
        <Route
          path="private-vault"
          element={
            <RoleGuard allowedRoles={['EMPLOYEE']}>
              <EmployeePrivateVaultPage />
            </RoleGuard>
          }
        />
        <Route
          path="companies"
          element={
            <RoleGuard allowedRoles={['SUPER_ADMIN']}>
              <CompaniesPage />
            </RoleGuard>
          }
        />
        <Route
          path="company-applications"
          element={
            <RoleGuard allowedRoles={['SUPER_ADMIN']}>
              <CompanyApplicationsPage />
            </RoleGuard>
          }
        />
        <Route
          path="pending-users"
          element={
            <RoleGuard allowedRoles={['COMPANY_ADMIN']}>
              <PendingUsersPage />
            </RoleGuard>
          }
        />
        <Route
          path="users"
          element={
            <RoleGuard allowedRoles={['SUPER_ADMIN', 'COMPANY_ADMIN']}>
              <UsersPage />
            </RoleGuard>
          }
        />
        <Route
          path="users/new"
          element={
            <RoleGuard allowedRoles={['SUPER_ADMIN', 'COMPANY_ADMIN']}>
              <AddUserPage />
            </RoleGuard>
          }
        />
        <Route
          path="users/:id"
          element={
            <RoleGuard allowedRoles={['SUPER_ADMIN', 'COMPANY_ADMIN']}>
              <UserDetailPage />
            </RoleGuard>
          }
        />
        <Route
          path="company-secrets"
          element={
            <RoleGuard allowedRoles={['SUPER_ADMIN', 'COMPANY_ADMIN']}>
              <CompanySecretsPage />
            </RoleGuard>
          }
        />
        <Route
          path="company-secrets/new"
          element={
            <RoleGuard allowedRoles={['SUPER_ADMIN', 'COMPANY_ADMIN']}>
              <EditCompanySecretPage mode="create" />
            </RoleGuard>
          }
        />
        <Route
          path="company-secrets/:id/edit"
          element={
            <RoleGuard allowedRoles={['SUPER_ADMIN', 'COMPANY_ADMIN']}>
              <EditCompanySecretPage mode="edit" />
            </RoleGuard>
          }
        />
        <Route
          path="company-secrets/:id/permissions"
          element={
            <RoleGuard allowedRoles={['SUPER_ADMIN', 'COMPANY_ADMIN']}>
              <SecretPermissionsPage />
            </RoleGuard>
          }
        />
        <Route
          path="access-logs"
          element={
            <RoleGuard allowedRoles={['SUPER_ADMIN', 'COMPANY_ADMIN']}>
              <AccessLogsPage />
            </RoleGuard>
          }
        />
      </Route>
    </Routes>
  );
}
