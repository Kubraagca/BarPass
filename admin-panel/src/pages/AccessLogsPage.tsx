import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { EmptyState } from '../components/EmptyState';
import { ErrorNotice } from '../components/ErrorNotice';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { api } from '../lib/api';
import { getErrorMessage } from '../lib/error';
import { useAuth } from '../providers/AuthProvider';
import type { AccessLog, CompanySummary, Pagination } from '../types';

type LogsResponse = {
  logs: AccessLog[];
  pagination: Pagination;
};

export function AccessLogsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [logs, setLogs] = useState<AccessLog[]>([]);
  const [companies, setCompanies] = useState<CompanySummary[]>([]);
  const [companyId, setCompanyId] = useState(searchParams.get('companyId') ?? '');
  const [action, setAction] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadLogs() {
    if (user?.role === 'SUPER_ADMIN' && !companyId) {
      setLogs([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const response = await api.get<LogsResponse>('/admin/access-logs', {
        params: {
          page: 1,
          limit: 50,
          companyId: companyId || undefined,
          action: action || undefined
        }
      });
      setLogs(response.data.logs);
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
    void loadLogs();
  }, [companyId, user?.role]);

  return (
    <div className="stack">
      <PageHeader title="Erişim Kayıtları" description="Şirket bazlı erişim ve değişiklik loglarını görüntüleyin." />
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
        <select value={action} onChange={(event) => setAction(event.target.value)}>
          <option value="">Tüm işlemler</option>
          <option value="VIEW">VIEW</option>
          <option value="COPY">COPY</option>
          <option value="AUTOFILL">AUTOFILL</option>
          <option value="UPDATE">UPDATE</option>
          <option value="GRANT_PERMISSION">GRANT_PERMISSION</option>
          <option value="REVOKE_PERMISSION">REVOKE_PERMISSION</option>
        </select>
        <button className="primary-button" onClick={() => void loadLogs()}>
          Uygula
        </button>
      </div>
      {error ? <ErrorNotice message={error} /> : null}
      {user?.role === 'SUPER_ADMIN' && !companyId ? <EmptyState message="Logları görmek için önce bir şirket seçin." /> : null}
      {loading ? <Loading /> : null}
      {!loading && logs.length === 0 && !(user?.role === 'SUPER_ADMIN' && !companyId) ? <EmptyState message="Log bulunmuyor." /> : null}
      {logs.length > 0 ? (
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>Zaman</th>
                <th>Kullanıcı</th>
                <th>İşlem</th>
                <th>Platform</th>
                <th>Şifre</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{new Date(log.createdAt).toLocaleString()}</td>
                  <td>{log.user.fullName}</td>
                  <td>{log.action}</td>
                  <td>{log.platform}</td>
                  <td>{log.secret?.title ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
