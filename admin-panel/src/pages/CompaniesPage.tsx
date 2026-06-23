import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';

import { EmptyState } from '../components/EmptyState';
import { ErrorNotice } from '../components/ErrorNotice';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { api } from '../lib/api';
import { getErrorMessage } from '../lib/error';
import type { CompanySummary } from '../types';

type ResponseShape = {
  companies: CompanySummary[];
};

export function CompaniesPage() {
  const [companies, setCompanies] = useState<CompanySummary[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<ResponseShape>('/admin/companies')
      .then((response) => {
        setCompanies(response.data.companies);
        setError('');
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="stack">
      <PageHeader title="Şirketler" description="Sistemdeki şirketleri hiyerarşik olarak yönetin." />
      {error ? <ErrorNotice message={error} /> : null}
      {loading ? <Loading /> : null}
      {!loading && companies.length === 0 ? <EmptyState message="Şirket bulunmuyor." /> : null}
      {companies.length > 0 ? (
        <div className="card">
          <div className="table-meta">Toplam şirket: {companies.length}</div>
          <table className="table">
            <thead>
              <tr>
                <th>Şirket</th>
                <th>Kullanıcı</th>
                <th>Bekleyen</th>
                <th>Şifre</th>
                <th>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((company) => (
                <tr key={company.id}>
                  <td>
                    <div>{company.name}</div>
                    <div className="muted">{company.slug}</div>
                  </td>
                  <td>{company._count.users}</td>
                  <td>{company.pendingUsers ?? 0}</td>
                  <td>{company._count.secrets}</td>
                  <td className="actions">
                    <Link to={`/users?companyId=${company.id}`}>Kullanıcılar</Link>
                    <Link to={`/company-secrets?companyId=${company.id}`}>Şifreler</Link>
                    <Link to={`/access-logs?companyId=${company.id}`}>Loglar</Link>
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
