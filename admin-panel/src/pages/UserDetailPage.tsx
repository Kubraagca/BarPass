import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import { ErrorNotice } from '../components/ErrorNotice';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { api } from '../lib/api';
import { getErrorMessage } from '../lib/error';
import { formatUserRole, formatUserStatus } from '../lib/labels';
import type { AdminUser } from '../types';

export function UserDetailPage() {
  const { id } = useParams();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;

    api
      .get<{ user: AdminUser }>(`/admin/users/${id}`)
      .then((response) => setUser(response.data.user))
      .catch((requestError) => setError(getErrorMessage(requestError)));
  }, [id]);

  return (
    <div className="stack">
      <PageHeader title="Kullanıcı Detayı" description="Kullanıcı detayını inceleyin." />
      {error ? <ErrorNotice message={error} /> : null}
      {!user && !error ? <Loading /> : null}
      {user ? (
        <div className="card detail-grid">
          <div><strong>Ad Soyad:</strong> {user.fullName}</div>
          <div><strong>E-posta:</strong> {user.email}</div>
          <div><strong>Rol:</strong> {formatUserRole(user.role)}</div>
          <div><strong>Durum:</strong> {formatUserStatus(user.status)}</div>
          <div><strong>Şirket:</strong> {user.companyName ?? '-'}</div>
          <div><strong>Departman:</strong> {user.departmentName ?? '-'}</div>
          <div><strong>Şifre Değiştirmeli:</strong> {user.mustChangePassword ? 'Evet' : 'Hayır'}</div>
          <div><strong>Oluşturulma:</strong> {new Date(user.createdAt).toLocaleString()}</div>
        </div>
      ) : null}
    </div>
  );
}
