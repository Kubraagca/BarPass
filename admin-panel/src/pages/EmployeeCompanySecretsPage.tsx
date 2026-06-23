import { useEffect, useMemo, useState } from 'react';

import { EmptyState } from '../components/EmptyState';
import { ErrorNotice } from '../components/ErrorNotice';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { api } from '../lib/api';
import { getErrorMessage } from '../lib/error';
import type { CompanySecret } from '../types';

export function EmployeeCompanySecretsPage() {
  const [secrets, setSecrets] = useState<CompanySecret[]>([]);
  const [selectedSecretId, setSelectedSecretId] = useState('');
  const [selectedSecret, setSelectedSecret] = useState<CompanySecret | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState('');

  const filteredSecrets = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return secrets;
    }

    return secrets.filter((secret) =>
      [secret.title, secret.domain ?? '', secret.url ?? '', secret.username].some((value) => value.toLowerCase().includes(query))
    );
  }, [search, secrets]);

  useEffect(() => {
    api
      .get<{ secrets: CompanySecret[] }>('/me/company-secrets')
      .then((response) => {
        setSecrets(response.data.secrets);
        const first = response.data.secrets[0] ?? null;
        setSelectedSecretId(first?.id ?? '');
        setSelectedSecret(first);
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  async function loadSecret(secretId: string) {
    setSelectedSecretId(secretId);
    setDetailLoading(true);
    try {
      const response = await api.get<{ secret: CompanySecret }>(`/me/company-secrets/${secretId}`);
      setSelectedSecret(response.data.secret);
      setError('');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setDetailLoading(false);
    }
  }

  async function copyText(value: string) {
    await navigator.clipboard.writeText(value);
  }

  return (
    <div className="stack">
      <PageHeader title="Şirket Şifrelerim" description="Size tanımlanmış şirket kayıtlarını mobildeki gibi görüntüleyin." />
      {error ? <ErrorNotice message={error} /> : null}
      <div className="card filters">
        <input placeholder="Başlık, domain veya kullanıcı adı ara" value={search} onChange={(event) => setSearch(event.target.value)} />
      </div>
      {loading ? <Loading /> : null}
      {!loading && filteredSecrets.length === 0 ? <EmptyState message="Atanmış şirket şifresi bulunmuyor." /> : null}
      {filteredSecrets.length > 0 ? (
        <div className="employee-page-grid">
          <div className="card">
            <div className="table-meta">Toplam kayıt: {filteredSecrets.length}</div>
            <div className="employee-secret-list employee-secret-list-column">
              {filteredSecrets.map((secret) => (
                <button
                  key={secret.id}
                  className={`employee-secret-item${selectedSecretId === secret.id ? ' active' : ''}`}
                  type="button"
                  onClick={() => void loadSecret(secret.id)}
                >
                  <strong>{secret.title}</strong>
                  <span className="muted">{secret.domain ?? secret.url ?? 'Bağlantı yok'}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            {detailLoading ? <Loading /> : null}
            {!detailLoading && selectedSecret ? (
              <div className="stack">
                <div>
                  <h3>{selectedSecret.title}</h3>
                  <p className="muted">{selectedSecret.domain ?? selectedSecret.url ?? 'Domain bilgisi yok'}</p>
                </div>
                <div className="detail-grid">
                  <div>
                    <strong>Kullanıcı adı</strong>
                    <div className="secret-value">{selectedSecret.username}</div>
                    <button className="secondary-button" type="button" onClick={() => void copyText(selectedSecret.username)}>
                      Kopyala
                    </button>
                  </div>
                  <div>
                    <strong>Şifre</strong>
                    <div className="secret-value">{selectedSecret.password}</div>
                    <button className="secondary-button" type="button" onClick={() => void copyText(selectedSecret.password)}>
                      Kopyala
                    </button>
                  </div>
                  <div>
                    <strong>URL</strong>
                    <div className="secret-value">{selectedSecret.url ?? '-'}</div>
                  </div>
                  <div>
                    <strong>Domain</strong>
                    <div className="secret-value">{selectedSecret.domain ?? '-'}</div>
                  </div>
                </div>
                {selectedSecret.notes ? (
                  <div className="card secret-notes-card">
                    <strong>Notlar</strong>
                    <p>{selectedSecret.notes}</p>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
