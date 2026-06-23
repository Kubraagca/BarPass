import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { EmptyState } from '../components/EmptyState';
import { ErrorNotice } from '../components/ErrorNotice';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { api } from '../lib/api';
import { getErrorMessage } from '../lib/error';
import { useAuth } from '../providers/AuthProvider';
import type { CompanySecret, CompanySummary, Pagination } from '../types';

type ResponseShape = {
  secrets: CompanySecret[];
  pagination: Pagination;
};

export function CompanySecretsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [secrets, setSecrets] = useState<CompanySecret[]>([]);
  const [companies, setCompanies] = useState<CompanySummary[]>([]);
  const [companyId, setCompanyId] = useState(searchParams.get('companyId') ?? '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadSecrets() {
    if (user?.role === 'SUPER_ADMIN' && !companyId) {
      setSecrets([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const response = await api.get<ResponseShape>('/admin/company-secrets', {
        params: { page: 1, limit: 50, companyId: companyId || undefined }
      });
      setSecrets(response.data.secrets);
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
    void loadSecrets();
  }, [companyId, user?.role]);

  async function handleDelete(secretId: string) {
    try {
      await api.delete(`/admin/company-secrets/${secretId}`);
      await loadSecrets();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  return (
    <div className="stack">
      <PageHeader
        title="Şirket Şifreleri"
        description="Şirket şifrelerini şirket bazlı yönetin."
        actionLabel="Şifre Ekle"
        actionTo={companyId ? `/company-secrets/new?companyId=${companyId}` : '/company-secrets/new'}
      />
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
      {user?.role === 'SUPER_ADMIN' && !companyId ? <EmptyState message="Şifreleri görmek için önce bir şirket seçin." /> : null}
      {loading ? <Loading /> : null}
      {!loading && secrets.length === 0 && !(user?.role === 'SUPER_ADMIN' && !companyId) ? <EmptyState message="Şirket şifresi bulunmuyor." /> : null}
      {secrets.length > 0 ? (
        <div className="card">
          <div className="table-meta">Toplam kayıt: {secrets.length}</div>
          <table className="table">
            <thead>
              <tr>
                <th>Başlık</th>
                <th>Kullanıcı adı</th>
                <th>Domain</th>
                <th>Eklenti</th>
                <th>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {secrets.map((secret) => (
                <tr key={secret.id}>
                  <td>{secret.title}</td>
                  <td>{secret.username}</td>
                  <td>{secret.domain ?? '-'}</td>
                  <td>{secret.useInExtension ? 'Evet' : 'Hayır'}</td>
                  <td className="actions">
                    <Link to={`/company-secrets/${secret.id}/edit`}>Düzenle</Link>
                    <Link to={`/company-secrets/${secret.id}/permissions`}>Yetkiler</Link>
                    <button className="danger-button" onClick={() => void handleDelete(secret.id)}>
                      Sil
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
