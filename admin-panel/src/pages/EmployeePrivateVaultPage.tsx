import { FormEvent, useEffect, useState } from 'react';

import { EmptyState } from '../components/EmptyState';
import { ErrorNotice } from '../components/ErrorNotice';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { decryptPrivateVaultPayload, encryptPrivateVaultPayload, generatePrivateVaultSalt } from '../lib/privateVaultCrypto';
import { api } from '../lib/api';
import { getErrorMessage } from '../lib/error';
import type { PrivateSecretRecord, PrivateVaultMetadata } from '../types';

type DecryptedPrivateSecret = {
  id: string;
  title: string;
  username: string;
  password: string;
  domain: string | null;
  url: string | null;
  notes: string | null;
  useInExtension: boolean;
};

const defaultKdfParams = {
  iterations: 100000,
  bits: 256
};

const emptySecretForm = {
  title: '',
  username: '',
  password: '',
  domain: '',
  url: '',
  notes: '',
  useInExtension: false
};

export function EmployeePrivateVaultPage() {
  const [vaultStatus, setVaultStatus] = useState<PrivateVaultMetadata | null>(null);
  const [privateSecrets, setPrivateSecrets] = useState<PrivateSecretRecord[]>([]);
  const [masterPassword, setMasterPassword] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [newMasterPassword, setNewMasterPassword] = useState('');
  const [currentMasterPassword, setCurrentMasterPassword] = useState('');
  const [secretForm, setSecretForm] = useState(emptySecretForm);
  const [editingSecretId, setEditingSecretId] = useState('');
  const [unlockedSecrets, setUnlockedSecrets] = useState<DecryptedPrivateSecret[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [error, setError] = useState('');
  const [vaultError, setVaultError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  async function loadVaultData() {
    setLoading(true);
    try {
      const [vaultResponse, privateResponse] = await Promise.all([
        api.get<PrivateVaultMetadata>('/me/private-vault/status'),
        api.get<{ secrets: PrivateSecretRecord[] }>('/me/private-secrets')
      ]);
      setVaultStatus(vaultResponse.data);
      setPrivateSecrets(privateResponse.data.secrets);
      setError('');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadVaultData();
  }, []);

  async function unlockVault() {
    if (!masterPassword.trim()) {
      setVaultError('Ana şifre girmeniz gerekiyor.');
      return;
    }

    setUnlocking(true);
    setVaultError('');
    setSuccessMessage('');
    try {
      const decrypted = await Promise.all(
        privateSecrets.map(async (secret) => ({
          id: secret.id,
          title: secret.title,
          username: await decryptPrivateVaultPayload(secret.encryptedUsername, masterPassword),
          password: await decryptPrivateVaultPayload(secret.encryptedPassword, masterPassword),
          notes: secret.encryptedNotes ? await decryptPrivateVaultPayload(secret.encryptedNotes, masterPassword) : null,
          domain: secret.domain,
          url: secret.url,
          useInExtension: secret.useInExtension
        }))
      );
      setUnlockedSecrets(decrypted);
      setVaultError('');
    } catch {
      setUnlockedSecrets([]);
      setVaultError('Ana şifre yanlış veya kayıtlarla eşleşmiyor.');
    } finally {
      setUnlocking(false);
    }
  }

  async function handleInitVault(event: FormEvent) {
    event.preventDefault();
    if (!setupPassword.trim()) {
      setVaultError('Ana şifre girmeniz gerekiyor.');
      return;
    }

    setSaving(true);
    try {
      await api.post('/me/private-vault/init', {
        salt: generatePrivateVaultSalt(),
        kdfAlgorithm: 'PBKDF2',
        kdfParams: defaultKdfParams
      });
      setMasterPassword(setupPassword);
      setSetupPassword('');
      setSuccessMessage('Private vault kuruldu.');
      await loadVaultData();
    } catch (requestError) {
      setVaultError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveSecret(event: FormEvent) {
    event.preventDefault();
    if (!masterPassword.trim()) {
      setVaultError('Önce kasayı açmanız gerekiyor.');
      return;
    }

    setSaving(true);
    try {
      const encryptedUsername = JSON.stringify(await encryptPrivateVaultPayload(secretForm.username, masterPassword));
      const encryptedPassword = JSON.stringify(await encryptPrivateVaultPayload(secretForm.password, masterPassword));
      const encryptedNotes = secretForm.notes
        ? JSON.stringify(await encryptPrivateVaultPayload(secretForm.notes, masterPassword))
        : null;

      const payload = {
        title: secretForm.title,
        domain: secretForm.domain || null,
        url: secretForm.url || null,
        encryptedUsername,
        encryptedPassword,
        encryptedNotes,
        useInExtension: secretForm.useInExtension
      };

      if (editingSecretId) {
        await api.patch(`/me/private-secrets/${editingSecretId}`, payload);
        setSuccessMessage('Private kayıt güncellendi.');
      } else {
        await api.post('/me/private-secrets', payload);
        setSuccessMessage('Private kayıt eklendi.');
      }

      setSecretForm(emptySecretForm);
      setEditingSecretId('');
      await loadVaultData();
      await unlockVault();
    } catch (requestError) {
      setVaultError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteSecret(secretId: string) {
    setSaving(true);
    try {
      await api.delete(`/me/private-secrets/${secretId}`);
      setSuccessMessage('Private kayıt silindi.');
      if (editingSecretId === secretId) {
        setSecretForm(emptySecretForm);
        setEditingSecretId('');
      }
      await loadVaultData();
      if (masterPassword) {
        await unlockVault();
      }
    } catch (requestError) {
      setVaultError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function handleChangeMasterPassword(event: FormEvent) {
    event.preventDefault();
    if (!currentMasterPassword.trim() || !newMasterPassword.trim()) {
      setVaultError('Mevcut ve yeni ana şifre zorunlu.');
      return;
    }

    setSaving(true);
    try {
      const secretUpdates = await Promise.all(
        privateSecrets.map(async (secret) => {
          const username = await decryptPrivateVaultPayload(secret.encryptedUsername, currentMasterPassword);
          const password = await decryptPrivateVaultPayload(secret.encryptedPassword, currentMasterPassword);
          const notes = secret.encryptedNotes ? await decryptPrivateVaultPayload(secret.encryptedNotes, currentMasterPassword) : null;
          return {
            id: secret.id,
            encryptedUsername: JSON.stringify(await encryptPrivateVaultPayload(username, newMasterPassword)),
            encryptedPassword: JSON.stringify(await encryptPrivateVaultPayload(password, newMasterPassword)),
            encryptedNotes: notes ? JSON.stringify(await encryptPrivateVaultPayload(notes, newMasterPassword)) : null
          };
        })
      );

      await api.post('/me/private-vault/change-master-password', {
        salt: generatePrivateVaultSalt(),
        kdfAlgorithm: 'PBKDF2',
        kdfParams: defaultKdfParams,
        secretUpdates
      });

      setMasterPassword(newMasterPassword);
      setCurrentMasterPassword('');
      setNewMasterPassword('');
      setSuccessMessage('Ana şifre güncellendi.');
      await loadVaultData();
      await unlockVault();
    } catch (requestError) {
      setVaultError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function handleResetVault() {
    setSaving(true);
    try {
      await api.post('/me/private-vault/reset');
      setUnlockedSecrets([]);
      setMasterPassword('');
      setCurrentMasterPassword('');
      setNewMasterPassword('');
      setSecretForm(emptySecretForm);
      setEditingSecretId('');
      setSuccessMessage('Private vault sıfırlandı.');
      await loadVaultData();
    } catch (requestError) {
      setVaultError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  function startEdit(secretId: string) {
    const secret = unlockedSecrets.find((item) => item.id === secretId);
    if (!secret) {
      return;
    }

    setEditingSecretId(secretId);
    setSecretForm({
      title: secret.title,
      username: secret.username,
      password: secret.password,
      domain: secret.domain ?? '',
      url: secret.url ?? '',
      notes: secret.notes ?? '',
      useInExtension: secret.useInExtension
    });
  }

  async function copyText(value: string) {
    await navigator.clipboard.writeText(value);
  }

  return (
    <div className="stack">
      <PageHeader title="Private Vault" description="Mobildeki gibi ana şifre ile kasanızı açın ve özel kayıtlarınızı yönetin." />
      {error ? <ErrorNotice message={error} /> : null}
      {loading ? <Loading /> : null}
      {!loading && successMessage ? <div className="card success-box">{successMessage}</div> : null}

      {!loading && !vaultStatus?.hasVault ? (
        <form className="card stack" onSubmit={handleInitVault}>
          <h3>Private Vault Kurulumu</h3>
          <p className="muted">Ana şifre sadece sizin tarafınızda kullanılır. Backend bu şifreyi görmez.</p>
          <input
            type="password"
            placeholder="Ana şifre"
            value={setupPassword}
            onChange={(event) => setSetupPassword(event.target.value)}
          />
          {vaultError ? <div className="error-box">{vaultError}</div> : null}
          <button className="primary-button" type="submit" disabled={saving}>
            {saving ? 'Kuruluyor...' : 'Kasayı Kur'}
          </button>
        </form>
      ) : null}

      {!loading && vaultStatus?.hasVault ? (
        <>
          <div className="card stack">
            <h3>Kasayı Aç</h3>
            <div className="inline-form">
              <input
                type="password"
                placeholder="Ana şifre"
                value={masterPassword}
                onChange={(event) => setMasterPassword(event.target.value)}
              />
              <button className="primary-button" type="button" onClick={() => void unlockVault()} disabled={unlocking}>
                {unlocking ? 'Açılıyor...' : 'Kasayı Aç'}
              </button>
            </div>
            {vaultError ? <div className="error-box">{vaultError}</div> : null}
          </div>

          <div className="employee-page-grid">
            <form className="card stack" onSubmit={handleSaveSecret}>
              <h3>{editingSecretId ? 'Private Kaydı Düzenle' : 'Private Kayıt Ekle'}</h3>
              <div className="form-grid">
                <label>
                  Başlık
                  <input value={secretForm.title} onChange={(event) => setSecretForm({ ...secretForm, title: event.target.value })} required />
                </label>
                <label>
                  Kullanıcı adı
                  <input value={secretForm.username} onChange={(event) => setSecretForm({ ...secretForm, username: event.target.value })} required />
                </label>
                <label>
                  Şifre
                  <input type="text" value={secretForm.password} onChange={(event) => setSecretForm({ ...secretForm, password: event.target.value })} required />
                </label>
                <label>
                  Domain
                  <input value={secretForm.domain} onChange={(event) => setSecretForm({ ...secretForm, domain: event.target.value })} />
                </label>
                <label>
                  URL
                  <input value={secretForm.url} onChange={(event) => setSecretForm({ ...secretForm, url: event.target.value })} />
                </label>
                <label className="full-width">
                  Notlar
                  <textarea rows={4} value={secretForm.notes} onChange={(event) => setSecretForm({ ...secretForm, notes: event.target.value })} />
                </label>
              </div>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={secretForm.useInExtension}
                  onChange={(event) => setSecretForm({ ...secretForm, useInExtension: event.target.checked })}
                />
                Eklentide kullan
              </label>
              <div className="employee-secret-actions">
                <button className="primary-button" type="submit" disabled={saving}>
                  {saving ? 'Kaydediliyor...' : editingSecretId ? 'Güncelle' : 'Kaydı Ekle'}
                </button>
                {editingSecretId ? (
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={() => {
                      setEditingSecretId('');
                      setSecretForm(emptySecretForm);
                    }}
                  >
                    Vazgeç
                  </button>
                ) : null}
              </div>
            </form>

            <div className="card stack">
              <h3>Kayıtlarım</h3>
              {privateSecrets.length === 0 ? <EmptyState message="Private kayıt bulunmuyor." /> : null}
              {unlockedSecrets.length === 0 && privateSecrets.length > 0 ? (
                <p className="muted">Kayıtları görmek için önce kasayı açın.</p>
              ) : null}
              {unlockedSecrets.length > 0 ? (
                <div className="employee-private-grid">
                  {unlockedSecrets.map((secret) => (
                    <div className="card" key={secret.id}>
                      <h3>{secret.title}</h3>
                      <p className="muted">{secret.domain ?? secret.url ?? 'Bağlantı bilgisi yok'}</p>
                      <div className="detail-grid">
                        <div>
                          <strong>Kullanıcı adı</strong>
                          <div className="secret-value">{secret.username}</div>
                        </div>
                        <div>
                          <strong>Şifre</strong>
                          <div className="secret-value">{secret.password}</div>
                        </div>
                      </div>
                      {secret.notes ? <p className="muted">{secret.notes}</p> : null}
                      <div className="employee-secret-actions">
                        <button className="secondary-button" type="button" onClick={() => void copyText(secret.username)}>
                          Kullanıcı adını kopyala
                        </button>
                        <button className="secondary-button" type="button" onClick={() => void copyText(secret.password)}>
                          Şifreyi kopyala
                        </button>
                        <button className="secondary-button" type="button" onClick={() => startEdit(secret.id)}>
                          Düzenle
                        </button>
                        <button className="danger-button" type="button" onClick={() => void handleDeleteSecret(secret.id)} disabled={saving}>
                          Sil
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <div className="employee-page-grid">
            <form className="card stack" onSubmit={handleChangeMasterPassword}>
              <h3>Ana Şifreyi Değiştir</h3>
              <input
                type="password"
                placeholder="Mevcut ana şifre"
                value={currentMasterPassword}
                onChange={(event) => setCurrentMasterPassword(event.target.value)}
              />
              <input
                type="password"
                placeholder="Yeni ana şifre"
                value={newMasterPassword}
                onChange={(event) => setNewMasterPassword(event.target.value)}
              />
              <button className="primary-button" type="submit" disabled={saving}>
                {saving ? 'Güncelleniyor...' : 'Ana şifreyi güncelle'}
              </button>
            </form>

            <div className="card stack">
              <h3>Kasayı Sıfırla</h3>
              <p className="muted">Bu işlem tüm private kayıtları siler ve private vault kurulumunu sıfırlar.</p>
              <button className="danger-button" type="button" onClick={() => void handleResetVault()} disabled={saving}>
                Private vault'u sıfırla
              </button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
