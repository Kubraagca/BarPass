import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { ErrorNotice } from '../components/ErrorNotice';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { api } from '../lib/api';
import { getErrorMessage } from '../lib/error';
import { formatUserRole } from '../lib/labels';
import { useAuth } from '../providers/AuthProvider';
import type { LookupCompany } from '../types';

export function AddUserPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const requestedCompanyId = searchParams.get('companyId') ?? '';
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const fallbackCompanyId = isSuperAdmin ? requestedCompanyId : user?.companyId ?? requestedCompanyId;
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    companyId: fallbackCompanyId,
    departmentId: '',
    role: 'EMPLOYEE'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [lookupLoading, setLookupLoading] = useState(true);
  const [companies, setCompanies] = useState<LookupCompany[]>([]);

  const selectedCompany = useMemo(
    () => companies.find((company) => company.id === form.companyId) ?? null,
    [companies, form.companyId]
  );

  useEffect(() => {
    api
      .get<{ companies: LookupCompany[] }>('/auth/registration-options')
      .then((response) => {
        const nextCompanies = response.data.companies;
        setCompanies(nextCompanies);

        const preferredCompany = isSuperAdmin
          ? nextCompanies.find((company) => company.id === requestedCompanyId) ?? nextCompanies[0]
          : nextCompanies.find((company) => company.id === user?.companyId) ??
            nextCompanies.find((company) => company.id === requestedCompanyId) ??
            nextCompanies[0];

        setForm((current) => ({
          ...current,
          companyId: current.companyId || preferredCompany?.id || '',
          departmentId: current.departmentId || preferredCompany?.departments[0]?.id || ''
        }));
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLookupLoading(false));
  }, [isSuperAdmin, requestedCompanyId, user?.companyId]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');

    const effectiveCompanyId = isSuperAdmin ? form.companyId : user?.companyId ?? form.companyId;

    try {
      await api.post('/admin/users', {
        ...form,
        companyId: effectiveCompanyId,
        departmentId: form.departmentId || null
      });
      navigate(effectiveCompanyId ? `/users?companyId=${effectiveCompanyId}` : '/users');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  if (lookupLoading) {
    return <Loading />;
  }

  return (
    <div className="stack">
      <PageHeader
        title="Kullanıcı Ekle"
        description={
          isSuperAdmin
            ? 'Seçili şirkete yeni kullanıcı oluşturun.'
            : `${selectedCompany?.name ?? 'Şirketiniz'} için yeni kullanıcı oluşturun.`
        }
      />
      <form className="card form-grid" onSubmit={handleSubmit}>
        {error ? <ErrorNotice message={error} /> : null}
        <label>
          Ad Soyad
          <input value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} required />
        </label>
        <label>
          E-posta
          <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
        </label>
        <label>
          Geçici Şifre
          <input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
        </label>
        {isSuperAdmin ? (
          <label>
            Şirket
            <select
              value={form.companyId}
              onChange={(event) => {
                const company = companies.find((item) => item.id === event.target.value);
                setForm({
                  ...form,
                  companyId: event.target.value,
                  departmentId: company?.departments[0]?.id || ''
                });
              }}
              required
            >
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
          Departman
          <select value={form.departmentId} onChange={(event) => setForm({ ...form, departmentId: event.target.value })}>
            <option value="">Departman yok</option>
            {(selectedCompany?.departments ?? []).map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Rol
          <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
            <option value="EMPLOYEE">{formatUserRole('EMPLOYEE')}</option>
            <option value="COMPANY_ADMIN">{formatUserRole('COMPANY_ADMIN')}</option>
          </select>
        </label>
        <button className="primary-button" type="submit" disabled={loading}>
          {loading ? 'Kaydediliyor...' : 'Kullanıcı Oluştur'}
        </button>
      </form>
    </div>
  );
}
