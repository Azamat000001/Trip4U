import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { interestIds, interestName } from '../i18n/catalog';
import { getTour } from '../services/tourApi';
import ApplicationForm from '../components/ApplicationForm';
import { useCompare } from '../context/CompareContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { images } from '../utils/images';
import { formatDate, formatDuration, formatPrice, parseInterests } from '../utils/format';
import { loadPrefs } from '../utils/prefs';

// Причины подбора считаем по параметрам поездки
function buildReasons(tour, prefs, t, lang) {
  const reasons = [];
  if (prefs.budget_per_person_kgs) {
    reasons.push(
      tour.price_kgs <= prefs.budget_per_person_kgs
        ? t('reason_budget_ok', { price: formatPrice(tour.price_kgs, lang, t) })
        : t('reason_budget_high'),
    );
  }
  const tags = tour.interest_ids ?? interestIds(parseInterests(tour.interests));
  const wanted = prefs.interests || [];
  if (wanted.length) {
    const matched = wanted.filter((item) => tags.includes(item));
    reasons.push(matched.length ? t('reason_interests', { list: matched.map((id) => interestName(id, lang)).join(', ') }) : t('reason_no_interests'));
  }
  if (prefs.duration_days) {
    reasons.push(
      tour.duration_days === prefs.duration_days
        ? t('reason_duration_ok')
        : t('reason_duration', { days: formatDuration(tour.duration_days, t), chosen: formatDuration(prefs.duration_days, t) }),
    );
  }
  if (prefs.departure_location) {
    reasons.push(t('reason_departure', { city: tour.departure_location || t('not_specified') }));
  }
  return reasons;
}

function TourDetailsPage() {
  const { lang, t } = useLanguage();
  const { id } = useParams();
  const compare = useCompare();
  const { user } = useAuth();
  const prefs = useMemo(() => loadPrefs(), []);

  const [tour, setTour] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    let active = true;
    setError('');
    setLoading(true);
    getTour(id, lang)
      .then((data) => {
        if (active) setTour(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, lang]);

  if (loading && String(tour?.id) !== id) return <div className="page"><p className="status-text">{t('loading')}</p></div>;
  if (error || !tour) {
    return (
      <div className="page">
        <p className="form-error" role="alert">{error || t('tour_not_found')}</p>
        <Link to="/recommendations">{t('back_to_recs')}</Link>
      </div>
    );
  }

  const travelers = prefs.people_count || 1;
  const total = tour.price_kgs * travelers;
  const included = (tour.description || '').split(',').map((item) => item.trim()).filter(Boolean);
  const tags = parseInterests(tour.interests);
  const reasons = buildReasons(tour, prefs, t, lang);
  const dateText = formatDate(prefs.travel_date, lang) || t('dates_flexible');

  return (
    <div className="page">
      <div className="detail-top">
        <Link className="back-link" to="/recommendations">{t('back_to_recs')}</Link>
        <button className="btn-outline" onClick={() => compare.toggle(tour)}>
          {compare.has(tour.id) ? t('remove_compare') : t('add_compare')}
        </button>
      </div>

      <p className="eyebrow">{(tour.destination_name || (lang === 'en' ? 'Kyrgyzstan' : 'Кыргызстан')).toUpperCase()} / {t('detail_eyebrow')}</p>
      <h1 className="detail-title">{tour.title}</h1>
      <p className="meta">
        {tour.company_name || t('operator_default')} · {formatDuration(tour.duration_days, t)} · {prefs.travel_date ? dateText : t('dates_flexible')} · {t('starts_in', { city: tour.departure_location || t('not_specified') })}
      </p>

      <div className="gallery">
        <img className="gallery-main" src={images.lake} alt="" />
        <img src={images.canyon} alt="" />
        <img src={images.felt} alt="" />
      </div>

      <div className="detail-layout">
        <div className="detail-main">
          <section className="why-panel">
            <div className="why-panel-head">
              <h2>{t('why_matches')}</h2>
              {reasons.length > 0 && <span className="pill pill-light">{t('best_match_badge')}</span>}
            </div>
            <ul>
              {reasons.map((reason) => (
                <li key={reason}>✓ {reason}</li>
              ))}
            </ul>
          </section>

          <section className="card">
            <h2>{t('programme')}</h2>
            <p className="lead">{t('programme_text')}</p>
          </section>

          <section className="card">
            <h2>{t('included')}</h2>
            {included.length > 0 ? (
              <ul className="included">
                {included.map((item) => (
                  <li key={item}>✓ {item}</li>
                ))}
              </ul>
            ) : (
              <p className="lead">{t('included_empty')}</p>
            )}
            <p className="form-note">{t('not_included_note')}</p>
          </section>

          {tags.length > 0 && (
            <div className="tags">
              {tags.map((tag) => (
                <span key={tag} className="pill pill-sage">{tag}</span>
              ))}
            </div>
          )}
        </div>

        <aside className="trip-total">
          <p className="eyebrow-small">{t('trip_total')}</p>
          <p className="total-price">
            <strong>{formatPrice(total, lang, t)}</strong> <span>{t('for_travelers', { n: travelers })}</span>
          </p>
          <p className="form-note">{t('per_person_price', { price: formatPrice(tour.price_kgs, lang, t) })}</p>

          <dl>
            <div><dt>{t('dates')}</dt><dd>{dateText}</dd></div>
            <div><dt>{t('departure')}</dt><dd>{tour.departure_location || '—'}</dd></div>
            <div><dt>{t('travelers_label')}</dt><dd>{travelers}</dd></div>
            <div><dt>{t('operated_by')}</dt><dd>{tour.company_name || '—'}</dd></div>
          </dl>

          {!showForm ? (
            <button className="btn-primary btn-block" onClick={() => setShowForm(true)}>{t('check_availability')}</button>
          ) : (
            <ApplicationForm
              tourId={tour.id}
              defaults={{
                full_name: user?.full_name || '',
                people_count: travelers,
                travel_date: prefs.travel_date || '',
              }}
            />
          )}

          <p className="form-note">{t('operator_note')}</p>
        </aside>
      </div>
    </div>
  );
}

export default TourDetailsPage;
