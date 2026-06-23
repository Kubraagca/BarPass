import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { EmptyState } from '../components/EmptyState';
import { ErrorNotice } from '../components/ErrorNotice';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { api } from '../lib/api';
import { getErrorMessage } from '../lib/error';
import { formatUserRole, formatUserStatus } from '../lib/labels';
import { useAuth } from '../providers/AuthProvider';
import type { AdminUser, CompanySummary, Pagination } from '../types';

type UserListResponse = {
  users: AdminUser[];
  pagination: Pagination;
};

export function UsersPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [companies, setCompanies] = useState<CompanySummary[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [companyId, setCompanyId] = useState(searchParams.get('companyId') ?? '');
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadUsers() {
    if (user?.role === 'SUPER_ADMIN' && !companyId) {
      setUsers([]);
      setPagination(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const response = await api.get<UserListResponse>('/admin/users', {
        params: {
          page: 1,
          limit: 20,
          companyId: companyId || undefined,
          search: search || undefined,
          status: status || undefined
        }
      });
      setUsers(response.data.users);
      setPagination(response.data.pagination);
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

  return (
    <div className="stack">
      <PageHeader
        title="Kullanıcılar"
        description="Kullanıcıları şirket bazlı görüntüleyin ve filtreleyin."
        actionLabel="Kullanıcı Ekle"
        actionTo={companyId ? `/users/new?companyId=${companyId}` : '/users/new'}
      />
      <div className="card filters">
        {user?.role === 'SUPER_ADMIN' ? (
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
        ) : null}
        <input placeholder="Ad veya e-postaya göre ara" value={search} onChange={(event) => setSearch(event.target.value)} />
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">Tüm durumlar</option>
          <option value="ACTIVE">Aktif</option>
          <option value="PENDING">Onay Bekliyor</option>
          <option value="REJECTED">Reddedildi</option>
          <option value="DISABLED">Devre Dışı</option>
        </select>
        <button className="primary-button" onClick={() => void loadUsers()}>
          Uygula
        </button>
      </div>

      {error ? <ErrorNotice message={error} /> : null}
      {user?.role === 'SUPER_ADMIN' && !companyId ? <EmptyState message="Kullanıcıları görmek için önce bir şirket seçin." /> : null}
      {loading ? <Loading /> : null}
      {!loading && users.length === 0 && !(user?.role === 'SUPER_ADMIN' && !companyId) ? <EmptyState message="Kullanıcı bulunamadı." /> : null}
      {users.length > 0 ? (
        <div className="card">
          <div className="table-meta">Toplam: {pagination?.total ?? 0}</div>
          <table className="table">
            <thead>
              <tr>
                <th>Ad Soyad</th>
                <th>E-posta</th>
                <th>Rol</th>
                <th>Durum</th>
                <th>Detay</th>
              </tr>
            </thead>
            <tbody>
              {users.map((listedUser) => (
                <tr key={listedUser.id}>
                  <td>{listedUser.fullName}</td>
                  <td>{listedUser.email}</td>
                  <td>{formatUserRole(listedUser.role)}</td>
                  <td>{formatUserStatus(listedUser.status)}</td>
                  <td>
                    <Link to={`/users/${listedUser.id}`}>Görüntüle</Link>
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
