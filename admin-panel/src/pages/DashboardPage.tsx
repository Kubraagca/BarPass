import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { ErrorNotice } from '../components/ErrorNotice';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { StatCard } from '../components/StatCard';
import { api } from '../lib/api';
import { getErrorMessage } from '../lib/error';
import { useAuth } from '../providers/AuthProvider';
import type { AccessLog, CompanySummary, CompanySecret, PrivateSecretRecord, PrivateVaultMetadata } from '../types';

type DashboardStats = {
  totalUsers: number;
  pendingUsers: number;
  totalCompanySecrets: number;
  recentLogs: AccessLog[];
};

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardStats | null>(null);
  const [companies, setCompanies] = useState<CompanySummary[]>([]);
  const [employeeStats, setEmployeeStats] = useState<{
    companySecrets: number;
    privateSecrets: number;
    hasVault: boolean;
  } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.role === 'SUPER_ADMIN') {
      api
        .get<{ companies: CompanySummary[] }>('/admin/companies')
        .then((response) => setCompanies(response.data.companies))
        .catch((requestError) => setError(getErrorMessage(requestError)));
      return;
    }

    if (user?.role === 'COMPANY_ADMIN') {
      api
        .get('/admin/dashboard/stats')
        .then((response) => setData(response.data))
        .catch((requestError) => setError(getErrorMessage(requestError)));
      return;
    }

    Promise.all([
      api.get<{ secrets: CompanySecret[] }>('/me/company-secrets'),
      api.get<PrivateVaultMetadata>('/me/private-vault/status'),
      api.get<{ secrets: PrivateSecretRecord[] }>('/me/private-secrets')
    ])
      .then(([companyResponse, vaultResponse, privateResponse]) => {
        setEmployeeStats({
          companySecrets: companyResponse.data.secrets.length,
          privateSecrets: privateResponse.data.secrets.length,
          hasVault: vaultResponse.data.hasVault
        });
      })
      .catch((requestError) => setError(getErrorMessage(requestError)));
  }, [user?.role]);

  return (
    <div className="stack">
      <PageHeader title="Panel" description="Sistem özetini buradan takip edin." />
      {error ? <ErrorNotice message={error} /> : null}
      {!data && companies.length === 0 && !employeeStats && !error ? <Loading /> : null}

      {user?.role === 'SUPER_ADMIN' && companies.length > 0 ? (
        <div className="card">
          <h3>Şirket Özeti</h3>
          <table className="table">
            <thead>
              <tr>
                <th>Şirket</th>
                <th>Kullanıcı</th>
                <th>Bekleyen</th>
                <th>Şifre</th>
                <th>Git</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((company) => (
                <tr key={company.id}>
                  <td>{company.name}</td>
                  <td>{company._count.users}</td>
                  <td>{company.pendingUsers ?? 0}</td>
                  <td>{company._count.secrets}</td>
                  <td>
                    <Link to={`/company-secrets?companyId=${company.id}`}>Şirketi Aç</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {user?.role === 'COMPANY_ADMIN' && data ? (
        <>
          <div className="stats-grid">
            <StatCard title="Toplam Kullanıcı" value={data.totalUsers} />
            <StatCard title="Onay Bekleyen Kullanıcı" value={data.pendingUsers} />
            <StatCard title="Toplam Şirket Şifresi" value={data.totalCompanySecrets} />
          </div>

          <div className="card">
            <h3>Son Kayıtlar</h3>
            <table className="table">
              <thead>
                <tr>
                  <th>Zaman</th>
                  <th>Kullanıcı</th>
                  <th>İşlem</th>
                  <th>Şifre</th>
                </tr>
              </thead>
              <tbody>
                {data.recentLogs.map((log) => (
                  <tr key={log.id}>
                    <td>{new Date(log.createdAt).toLocaleString()}</td>
                    <td>{log.user.fullName}</td>
                    <td>{log.action}</td>
                    <td>{log.secret?.title ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {user?.role === 'EMPLOYEE' && employeeStats ? (
        <>
          <div className="stats-grid">
            <StatCard title="Atanan Şirket Şifresi" value={employeeStats.companySecrets} />
            <StatCard title="Private Kayıt" value={employeeStats.privateSecrets} />
            <StatCard title="Private Vault" value={employeeStats.hasVault ? 1 : 0} />
          </div>

          <div className="employee-home-grid">
            <div className="card">
              <h3>Şirket Şifrelerim</h3>
              <p className="muted">Size atanmış şirket şifrelerini görüntüleyin, detay açın ve kopyalayın.</p>
              <Link className="primary-button" to="/my-company-secrets">
                Şirket şifrelerine git
              </Link>
            </div>
            <div className="card">
              <h3>Private Vault</h3>
              <p className="muted">Ana şifre ile kasanızı açın, özel kayıt ekleyin ve mevcut kayıtları yönetin.</p>
              <Link className="primary-button" to="/private-vault">
                Private vault'a git
              </Link>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
