import { useEffect, useState } from 'react';

import { EmptyState } from '../components/EmptyState';
import { ErrorNotice } from '../components/ErrorNotice';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { api } from '../lib/api';
import { getErrorMessage } from '../lib/error';
import { formatCompanyApplicationStatus } from '../lib/labels';
import type { CompanyApplication, Pagination } from '../types';

type ResponseShape = {
  applications: CompanyApplication[];
  pagination: Pagination;
};

export function CompanyApplicationsPage() {
  const [applications, setApplications] = useState<CompanyApplication[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  async function loadApplications() {
    setLoading(true);
    try {
      const response = await api.get<ResponseShape>('/admin/company-applications', {
        params: {
          page: 1,
          limit: 20,
          status: status || undefined
        }
      });
      setApplications(response.data.applications);
      setPagination(response.data.pagination);
      setError('');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadApplications();
  }, [status]);

  async function handleApprove(id: string) {
    setReviewingId(id);
    try {
      await api.post(`/admin/company-applications/${id}/approve`);
      await loadApplications();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setReviewingId(null);
    }
  }

  async function handleReject(id: string) {
    const reason = window.prompt('Reddetme sebebini yazın:');
    if (!reason) return;

    setReviewingId(id);
    try {
      await api.post(`/admin/company-applications/${id}/reject`, { reason });
      await loadApplications();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setReviewingId(null);
    }
  }

  return (
    <div className="stack">
      <PageHeader title="Şirket Başvuruları" description="Yeni şirket sahibi başvurularını inceleyin." />
      <div className="card filters">
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">Tüm durumlar</option>
          <option value="PENDING">Bekliyor</option>
          <option value="APPROVED">Onaylandı</option>
          <option value="REJECTED">Reddedildi</option>
        </select>
      </div>
      {error ? <ErrorNotice message={error} /> : null}
      {loading ? <Loading /> : null}
      {!loading && applications.length === 0 ? <EmptyState message="Şirket başvurusu bulunmuyor." /> : null}
      {applications.length > 0 ? (
        <div className="card">
          <div className="table-meta">Toplam: {pagination?.total ?? 0}</div>
          <table className="table">
            <thead>
              <tr>
                <th>Şirket</th>
                <th>Başvuran</th>
                <th>E-posta</th>
                <th>Durum</th>
                <th>Tarih</th>
                <th>İşlem</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((application) => (
                <tr key={application.id}>
                  <td>
                    <div>{application.companyName}</div>
                    <div className="muted">{application.companyDomain ?? '-'}</div>
                  </td>
                  <td>
                    <div>{application.applicantFullName}</div>
                    <div className="muted">{application.applicantPhone ?? '-'}</div>
                  </td>
                  <td>{application.applicantEmail}</td>
                  <td>{formatCompanyApplicationStatus(application.status)}</td>
                  <td>{new Date(application.createdAt).toLocaleString()}</td>
                  <td className="actions">
                    {application.status === 'PENDING' ? (
                      <>
                        <button className="primary-button" disabled={reviewingId === application.id} onClick={() => void handleApprove(application.id)}>
                          Onayla
                        </button>
                        <button className="danger-button" disabled={reviewingId === application.id} onClick={() => void handleReject(application.id)}>
                          Reddet
                        </button>
                      </>
                    ) : (
                      <span className="muted">{application.rejectionReason ?? '-'}</span>
                    )}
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
