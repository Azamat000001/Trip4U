import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import AuthModal from '../components/AuthModal';
import AssistantWidget from '../components/AssistantWidget';

const LANG_LABELS = { en: 'EN', ru: 'RU', ky: 'KG' };

// Вход включается, когда бэкенд поддерживает /api/auth/* (VITE_AUTH_ENABLED=true)
const AUTH_ENABLED = import.meta.env.VITE_AUTH_ENABLED === 'true';

function SiteLayout() {
  const { lang, setLang, t } = useLanguage();
  const { user, logout } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);

  return (
    <div className="site">
      <header className="site-header">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round">
              <path d="M3 19 9.5 8.5 13 14l2.5-3.5L21 19z" />
            </svg>
          </span>
          Trip4U
        </Link>

        <nav className="site-nav">
          <NavLink to="/recommendations">{t('nav_explore')}</NavLink>
          <Link to="/#destinations">{t('nav_destinations')}</Link>
          <NavLink to="/planner">{t('nav_planner')}</NavLink>
          <Link to="/#about">{t('nav_about')}</Link>
        </nav>

        <div className="header-actions">
          <div className="lang-switch" role="group" aria-label={{ en: 'Language', ru: 'Язык', ky: 'Тил' }[lang]}>
            {['en', 'ru', 'ky'].map((code) => (
              <button
                key={code}
                type="button"
                className={lang === code ? 'lang-on' : ''}
                onClick={() => setLang(code)}
                aria-pressed={lang === code}
              >
                {LANG_LABELS[code]}
              </button>
            ))}
          </div>

          {user ? (
            <div className="account">
              <span className="account-name" title={user.email}>{user.full_name}</span>
              <button className="btn-outline" onClick={logout}>{t('sign_out')}</button>
            </div>
          ) : AUTH_ENABLED ? (
            <button className="btn-outline" onClick={() => setAuthOpen(true)}>{t('sign_in')}</button>
          ) : null}
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="footer-top">
          <div>
            <p className="footer-brand">Trip4U</p>
            <p className="footer-tagline">{t('footer_tagline')}</p>
          </div>
          <nav className="footer-nav">
            <Link to="/recommendations">{t('nav_explore')}</Link>
            <Link to="/#destinations">{t('nav_destinations')}</Link>
            <Link to="/planner">{t('nav_planner')}</Link>
            <Link to="/#about">{t('nav_about')}</Link>
          </nav>
        </div>
        <div className="footer-bottom">
          <span>{t('footer_copy')}</span>
          <span>KG / RU / EN</span>
        </div>
      </footer>

      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}

      <AssistantWidget />
    </div>
  );
}

export default SiteLayout;
