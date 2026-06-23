import { FormEvent, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import { EmptyState } from '../components/EmptyState';
import { ErrorNotice } from '../components/ErrorNotice';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { api } from '../lib/api';
import { getErrorMessage } from '../lib/error';
import type { AdminUser, CompanySecret, LookupDepartment, LookupCompany, SecretDepartmentPermission, SecretUserPermission } from '../types';

type PermissionResponse = {
  userPermissions: SecretUserPermission[];
  departmentPermissions: SecretDepartmentPermission[];
};

export function SecretPermissionsPage() {
  const { id } = useParams();
  const [userPermissions, setUserPermissions] = useState<SecretUserPermission[]>([]);
  const [departmentPermissions, setDepartmentPermissions] = useState<SecretDepartmentPermission[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [departments, setDepartments] = useState<LookupDepartment[]>([]);
  const [userId, setUserId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadAssignableData(secretCompanyId: string) {
    const [usersResponse, optionsResponse] = await Promise.all([
      api.get<{ users: AdminUser[] }>('/admin/users', {
        params: {
          page: 1,
          limit: 100,
          companyId: secretCompanyId,
          status: 'ACTIVE'
        }
      }),
      api.get<{ companies: LookupCompany[] }>('/auth/registration-options')
    ]);

    setUsers(usersResponse.data.users);
    setUserId((current) => current || usersResponse.data.users[0]?.id || '');

    const company = optionsResponse.data.companies.find((item) => item.id === secretCompanyId);
    setDepartments(company?.departments ?? []);
    setDepartmentId((current) => current || company?.departments[0]?.id || '');
  }

  async function loadPermissions() {
    setLoading(true);
    try {
      const [permissionsResponse, secretResponse] = await Promise.all([
        api.get<PermissionResponse>(`/admin/company-secrets/${id}/permissions`),
        api.get<{ secret: CompanySecret }>(`/admin/company-secrets/${id}`)
      ]);
      setUserPermissions(permissionsResponse.data.userPermissions);
      setDepartmentPermissions(permissionsResponse.data.departmentPermissions);
      await loadAssignableData(secretResponse.data.secret.companyId);
      setError('');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPermissions();
  }, [id]);

  async function handleGrantUser(event: FormEvent) {
    event.preventDefault();
    try {
      await api.post(`/admin/company-secrets/${id}/permissions`, { userId, canView: true });
      await loadPermissions();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function handleGrantDepartment(event: FormEvent) {
    event.preventDefault();
    try {
      await api.post(`/admin/company-secrets/${id}/permissions`, { departmentId, canView: true });
      await loadPermissions();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function handleRevokeUser(targetUserId: string) {
    try {
      await api.post(`/admin/company-secrets/${id}/permissions`, { userId: targetUserId, canView: false });
      await loadPermissions();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function handleRevokeDepartment(targetDepartmentId: string) {
    try {
      await api.post(`/admin/company-secrets/${id}/permissions`, { departmentId: targetDepartmentId, canView: false });
      await loadPermissions();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  return (
    <div className="stack">
      <PageHeader title="Şifre Yetkileri" description="Bu şifreyi kullanıcıya veya departmana tanımlayın." />

      <form className="card inline-form" onSubmit={handleGrantUser}>
        <select value={userId} onChange={(event) => setUserId(event.target.value)} required>
          <option value="" disabled>
            Kullanıcı seçin
          </option>
          {users.map((listedUser) => (
            <option key={listedUser.id} value={listedUser.id}>
              {listedUser.fullName} - {listedUser.email}
            </option>
          ))}
        </select>
        <button className="primary-button" type="submit">
          Kullanıcıya Yetki Ver
        </button>
      </form>

      <form className="card inline-form" onSubmit={handleGrantDepartment}>
        <select value={departmentId} onChange={(event) => setDepartmentId(event.target.value)} required>
          <option value="" disabled>
            Departman seçin
          </option>
          {departments.map((department) => (
            <option key={department.id} value={department.id}>
              {department.name}
            </option>
          ))}
        </select>
        <button className="primary-button" type="submit">
          Departmana Yetki Ver
        </button>
      </form>

      {error ? <ErrorNotice message={error} /> : null}
      {loading ? <Loading /> : null}

      {!loading && userPermissions.length === 0 && departmentPermissions.length === 0 ? (
        <EmptyState message="Yetki kaydı bulunmuyor." />
      ) : null}

      {userPermissions.length > 0 ? (
        <div className="card">
          <h3>Kullanıcı Yetkileri</h3>
          <table className="table">
            <thead>
              <tr>
                <th>Kullanıcı</th>
                <th>E-posta</th>
                <th>Görüntüleyebilir</th>
                <th>İşlem</th>
              </tr>
            </thead>
            <tbody>
              {userPermissions.map((permission) => (
                <tr key={permission.userId}>
                  <td>{permission.user.fullName}</td>
                  <td>{permission.user.email}</td>
                  <td>{permission.canView ? 'Evet' : 'Hayır'}</td>
                  <td>
                    <button className="danger-button" onClick={() => void handleRevokeUser(permission.userId)}>
                      Yetkiyi Kaldır
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {departmentPermissions.length > 0 ? (
        <div className="card">
          <h3>Departman Yetkileri</h3>
          <table className="table">
            <thead>
              <tr>
                <th>Departman</th>
                <th>Görüntüleyebilir</th>
                <th>İşlem</th>
              </tr>
            </thead>
            <tbody>
              {departmentPermissions.map((permission) => (
                <tr key={permission.departmentId}>
                  <td>{permission.department.name}</td>
                  <td>{permission.canView ? 'Evet' : 'Hayır'}</td>
                  <td>
                    <button className="danger-button" onClick={() => void handleRevokeDepartment(permission.departmentId)}>
                      Yetkiyi Kaldır
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
