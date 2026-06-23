import { FormEvent, useState } from 'react';
import { Navigate } from 'react-router-dom';

import { ErrorNotice } from '../components/ErrorNotice';
import { getErrorMessage } from '../lib/error';
import {
  clearStoredLastPassword,
  getStoredLastEmail,
  getStoredLastPassword,
  getStoredRememberPassword,
  setStoredLastPassword,
  setStoredRememberPassword
} from '../lib/storage';
import { useAuth } from '../providers/AuthProvider';

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const remembered = getStoredRememberPassword();
  const [email, setEmail] = useState(getStoredLastEmail() ?? '');
  const [password, setPassword] = useState(remembered ? getStoredLastPassword() : '');
  const [rememberPassword, setRememberPassword] = useState(remembered);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login({ email, password });
      setStoredRememberPassword(rememberPassword);
      if (rememberPassword) {
        setStoredLastPassword(password);
      } else {
        clearStoredLastPassword();
      }
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-screen">
      <div className="login-shell login-shell-simple">
        <section className="login-intro login-intro-simple">
          <span className="eyebrow">BarPass</span>
          <h1>Yönetim Paneli</h1>
        </section>

        <form className="card login-card" onSubmit={handleSubmit}>
          <div className="login-card-header">
            <span className="eyebrow">Yönetici Girişi</span>
            <h2>BarPass Admin</h2>
            <p className="muted">Yönetici hesabınızla giriş yapın.</p>
          </div>
          {error ? <ErrorNotice message={error} /> : null}
          <label>
            E-posta
            <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required />
          </label>
          <label>
            Şifre
            <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required />
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={rememberPassword}
              onChange={(event) => setRememberPassword(event.target.checked)}
            />
            Şifreyi bu cihazda hatırla
          </label>
          <button className="primary-button" type="submit" disabled={loading}>
            {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
          </button>
        </form>
      </div>
    </div>
  );
}
