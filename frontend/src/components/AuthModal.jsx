import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { ApiError, NetworkError, API_BASE_URL } from '../services/tourApi';

function AuthModal({ onClose }) {
  const { t } = useLanguage();
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login'); // login | register
  const [form, setForm] = useState({ full_name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    function onKey(event) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  function update(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'register') {
        await register(form.full_name, form.email, form.password);
      } else {
        await login(form.email, form.password);
      }
      onClose();
    } catch (err) {
      if (err instanceof NetworkError) setError(t('network_error', { url: API_BASE_URL }));
      else if (err instanceof ApiError) setError(err.message);
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const isRegister = mode === 'register';

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-small" role="dialog" aria-modal="true" aria-labelledby="auth-title" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label={t('auth_close')}>×</button>

        <h2 id="auth-title">{isRegister ? t('auth_register_title') : t('auth_sign_in_title')}</h2>

        <form className="application-form" onSubmit={handleSubmit}>
          {isRegister && (
            <label>
              {t('auth_name')}
              <input name="full_name" value={form.full_name} onChange={update} required maxLength={150} autoComplete="name" />
            </label>
          )}
          <label>
            {t('auth_email')}
            <input name="email" type="email" value={form.email} onChange={update} required autoComplete="email" />
          </label>
          <label>
            {t('auth_password')}
            <input name="password" type="password" value={form.password} onChange={update} required minLength={isRegister ? 8 : 1} autoComplete={isRegister ? 'new-password' : 'current-password'} />
            {isRegister && <span className="form-note">{t('auth_password_hint')}</span>}
          </label>

          {error && <p className="form-error" role="alert">{error}</p>}

          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? t('auth_working') : isRegister ? t('auth_submit_up') : t('auth_submit_in')}
          </button>
        </form>

        <p className="form-note switch-mode">
          {isRegister ? t('auth_have_account') : t('auth_no_account')}{' '}
          <button type="button" className="link-button" onClick={() => { setMode(isRegister ? 'login' : 'register'); setError(''); }}>
            {isRegister ? t('auth_to_sign_in') : t('auth_to_register')}
          </button>
        </p>
      </div>
    </div>
  );
}

export default AuthModal;
