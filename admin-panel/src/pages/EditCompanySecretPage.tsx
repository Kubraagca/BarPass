import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { ErrorNotice } from '../components/ErrorNotice';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { api } from '../lib/api';
import { getErrorMessage } from '../lib/error';
import { useAuth } from '../providers/AuthProvider';
import type { CompanySecret, LookupCompany } from '../types';

export function EditCompanySecretPage({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const requestedCompanyId = searchParams.get('companyId') ?? '';
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const fallbackCompanyId = isSuperAdmin ? requestedCompanyId : user?.companyId ?? requestedCompanyId;
  const [form, setForm] = useState({
    companyId: fallbackCompanyId,
    title: '',
    username: '',
    password: '',
    url: '',
    domain: '',
    notes: '',
    useInExtension: false
  });
  const [loading, setLoading] = useState(mode === 'edit');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [companies, setCompanies] = useState<LookupCompany[]>([]);

  const selectedCompany = useMemo(
    () => companies.find((company) => company.id === form.companyId) ?? null,
    [companies, form.companyId]
  );

  useEffect(() => {
    api
      .get<{ companies: LookupCompany[] }>('/auth/registration-options')
      .then((response) => {
        setCompanies(response.data.companies);

        if (mode !== 'create') {
          return;
        }

        const preferredCompany = isSuperAdmin
          ? response.data.companies.find((company) => company.id === requestedCompanyId) ?? response.data.companies[0]
          : response.data.companies.find((company) => company.id === user?.companyId) ??
            response.data.companies.find((company) => company.id === requestedCompanyId) ??
            response.data.companies[0];

        setForm((current) => ({
          ...current,
          companyId: current.companyId || preferredCompany?.id || ''
        }));
      })
      .catch((requestError) => setError(getErrorMessage(requestError)));
  }, [isSuperAdmin, mode, requestedCompanyId, user?.companyId]);

  useEffect(() => {
    if (mode !== 'edit' || !id) {
      return;
    }

    api
      .get<{ secret: CompanySecret }>(`/admin/company-secrets/${id}`)
      .then((response) => {
        const secret = response.data.secret;
        setForm({
          companyId: secret.companyId,
          title: secret.title,
          username: secret.username,
          password: secret.password,
          url: secret.url ?? '',
          domain: secret.domain ?? '',
          notes: secret.notes ?? '',
          useInExtension: secret.useInExtension
        });
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, [id, mode]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');

    const effectiveCompanyId = isSuperAdmin ? form.companyId : user?.companyId ?? form.companyId;
    const payload = {
      ...(mode === 'create' ? { companyId: effectiveCompanyId } : {}),
      title: form.title,
      username: form.username,
      password: form.password,
      url: form.url || null,
      domain: form.domain || null,
      notes: form.notes || null,
      useInExtension: form.useInExtension
    };

    try {
      if (mode === 'create') {
        await api.post('/admin/company-secrets', payload);
      } else {
        await api.patch(`/admin/company-secrets/${id}`, payload);
      }

      const nextCompanyId = effectiveCompanyId || form.companyId;
      navigate(nextCompanyId ? `/company-secrets?companyId=${nextCompanyId}` : '/company-secrets');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="stack">
      <PageHeader
        title={mode === 'create' ? 'Şirket Şifresi Ekle' : 'Şirket Şifresini Düzenle'}
        description={
          mode === 'create'
            ? isSuperAdmin
              ? 'Yeni şifre kaydını ilgili şirkete ekleyin.'
              : `Yeni şifre kaydı ${selectedCompany?.name ?? 'şirketiniz'} için oluşturulacak.`
            : 'Mevcut şifre kaydını güncelleyin.'
        }
      />
      <form className="card form-grid" onSubmit={handleSubmit}>
        {error ? <ErrorNotice message={error} /> : null}
        {mode === 'create' && isSuperAdmin ? (
          <label>
            Şirket
            <select value={form.companyId} onChange={(event) => setForm({ ...form, companyId: event.target.value })} required>
              <option value="" disabled>
                Şirket seçin
              </option>
              {companies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label>
          Başlık
          <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required />
        </label>
        <label>
          Kullanıcı adı
          <input value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} required />
        </label>
        <label>
          Şifre
          <input type="text" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
        </label>
        <label>
          URL
          <input value={form.url} onChange={(event) => setForm({ ...form, url: event.target.value })} />
        </label>
        <label>
          Domain
          <input value={form.domain} onChange={(event) => setForm({ ...form, domain: event.target.value })} />
        </label>
        <label className="full-width">
          Notlar
          <textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} rows={4} />
        </label>
        <label className="checkbox-row">
          <input type="checkbox" checked={form.useInExtension} onChange={(event) => setForm({ ...form, useInExtension: event.target.checked })} />
          Eklentide kullan
        </label>
        <button className="primary-button" type="submit" disabled={saving}>
          {saving ? 'Kaydediliyor...' : 'Kaydet'}
        </button>
      </form>
    </div>
  );
}
