import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { EmptyState } from '../components/EmptyState';
import { ErrorNotice } from '../components/ErrorNotice';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { api } from '../lib/api';
import { getErrorMessage } from '../lib/error';
import { formatUserRole } from '../lib/labels';
import { useAuth } from '../providers/AuthProvider';
import type { AdminUser, CompanySummary } from '../types';

export function PendingUsersPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [companies, setCompanies] = useState<CompanySummary[]>([]);
  const [companyId, setCompanyId] = useState(searchParams.get('companyId') ?? '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadUsers() {
    if (user?.role === 'SUPER_ADMIN' && !companyId) {
      setUsers([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const response = await api.get('/admin/pending-users', {
        params: {
          companyId: companyId || undefined
        }
      });
      setUsers(response.data.users);
      setError('');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user?.role === 'SUPER_ADMIN') {
      api
        .get<{ companies: CompanySummary[] }>('/admin/companies')
        .then((response) => setCompanies(response.data.companies))
        .catch((requestError) => setError(getErrorMessage(requestError)));
    }
  }, [user?.role]);

  useEffect(() => {
    void loadUsers();
  }, [companyId, user?.role]);

  async function handleAction(userId: string, action: 'approve' | 'reject') {
    try {
      await api.post(`/admin/users/${userId}/${action}`);
      await loadUsers();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  return (
    <div className="stack">
      <PageHeader title="Onay Bekleyenler" description="Onay bekleyen kullanıcıları şirket bazlı yönetin." />
      {user?.role === 'SUPER_ADMIN' ? (
        <div className="card filters">
          <select
            value={companyId}
            onChange={(event) => {
              setCompanyId(event.target.value);
              setSearchParams(event.target.value ? { companyId: event.target.value } : {});
            }}
          >
            <option value="">Şirket seçin</option>
            {companies.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      {error ? <ErrorNotice message={error} /> : null}
      {user?.role === 'SUPER_ADMIN' && !companyId ? <EmptyState message="Bekleyen kullanıcıları görmek için önce bir şirket seçin." /> : null}
      {loading ? <Loading /> : null}
      {!loading && users.length === 0 && !(user?.role === 'SUPER_ADMIN' && !companyId) ? <EmptyState message="Onay bekleyen kullanıcı bulunmuyor." /> : null}
      {users.length > 0 ? (
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>Ad Soyad</th>
                <th>E-posta</th>
                <th>Rol</th>
                <th>İşlem</th>
              </tr>
            </thead>
            <tbody>
              {users.map((listedUser) => (
                <tr key={listedUser.id}>
                  <td>{listedUser.fullName}</td>
                  <td>{listedUser.email}</td>
                  <td>{formatUserRole(listedUser.role)}</td>
                  <td className="actions">
                    <button className="primary-button" onClick={() => void handleAction(listedUser.id, 'approve')}>
                      Onayla
                    </button>
                    <button className="danger-button" onClick={() => void handleAction(listedUser.id, 'reject')}>
                      Reddet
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
