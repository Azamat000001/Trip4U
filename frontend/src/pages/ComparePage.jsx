import { useEffect, useState } from 'react';
import { getTour } from '../services/tourApi';
import { cityName } from '../i18n/catalog';
import { Link } from 'react-router-dom';
import { useCompare } from '../context/CompareContext';
import { useLanguage } from '../context/LanguageContext';
import { formatDate, formatDuration, formatPrice, parseInterests } from '../utils/format';
import { images } from '../utils/images';
import { loadPrefs } from '../utils/prefs';

function ComparePage() {
  const { lang, t } = useLanguage();
  const compare = useCompare();
  const prefs = loadPrefs();
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all(compare.items.map(({ id }) => getTour(id, lang)))
      .then((rows) => { if (active) setItems(rows); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [compare.items, lang]);

  if (loading) return <div className="page">{t('loading')}</div>;
  if (error) return <div className="page" role="alert">{t('load_error', { error })}</div>;

  if (items.length === 0) {
    return (
      <div className="page">
        <p className="eyebrow">{t('cmp_eyebrow')}</p>
        <h1>{t('cmp_title')}</h1>
        <p className="lead">{t('cmp_empty')}</p>
        <Link className="btn-primary" to="/recommendations">{t('cmp_see_recs')}</Link>
      </div>
    );
  }

  const travelers = prefs.people_count || 1;
  const cols = `200px repeat(${items.length}, 1fr)`;
  const dateText = formatDate(prefs.travel_date, lang) || t('flexible');

  const rows = [
    {
      label: t('cmp_budget'),
      cell: (tour) =>
        prefs.budget_per_person_kgs
          ? `${tour.price_kgs <= prefs.budget_per_person_kgs ? t('cmp_within') : t('cmp_above')} · ${formatPrice(tour.price_kgs, lang, t)} ${t('per_person')}`
          : `${formatPrice(tour.price_kgs, lang, t)} ${t('per_person')}`,
    },
    {
      label: t('cmp_dates'),
      cell: (tour) => `${tour.departure_location || '—'} · ${dateText}`,
    },
    {
      label: t('cmp_duration'),
      cell: (tour) => formatDuration(tour.duration_days, t),
    },
    {
      label: t('cmp_interests'),
      cell: (tour) => parseInterests(tour.interests).join(', ') || '—',
    },
    {
      label: t('cmp_included'),
      cell: (tour) => (tour.description || '').split(',').map((s) => s.trim()).filter(Boolean).join(', ') || t('cmp_confirmed'),
    },
    {
      label: t('cmp_operator'),
      cell: (tour) => tour.company_name || '—',
    },
  ];

  return (
    <div className="page">
      <section className="page-hero">
        <Link className="back-link" to="/recommendations">{t('back_to_recs')}</Link>
        <p className="eyebrow">{t('cmp_eyebrow')}</p>
        <h1>{t('cmp_title')}</h1>
        <p className="lead">{t('cmp_lead')}</p>
        <div className="chips">
          <span className="chip">{t('chip_departure', { city: cityName(prefs.departure_location, lang) })}</span>
          {prefs.travel_date && <span className="chip">{formatDate(prefs.travel_date, lang)}</span>}
          <span className="chip">{t(travelers === 1 ? 'travelers_one' : 'travelers_many', { n: travelers })}</span>
        </div>
      </section>

      <div className="compare-table">
        <div className="compare-row compare-head" style={{ gridTemplateColumns: cols }}>
          <div>
            <h2>{t('cmp_glance')}</h2>
            <p className="form-note">{t('cmp_prices_note')}</p>
          </div>
          {items.map((tour) => (
            <div key={tour.id} className="compare-col">
              <img src={images.lake} alt="" />
              <h3>{tour.title}</h3>
              <p className="meta">{tour.company_name || t('operator_default')}</p>
              <p className="total-price"><strong>{formatPrice(tour.price_kgs * travelers, lang, t)}</strong> <span>{t('total')}</span></p>
            </div>
          ))}
        </div>

        {rows.map((row) => (
          <div key={row.label} className="compare-row" style={{ gridTemplateColumns: cols }}>
            <strong>{row.label}</strong>
            {items.map((tour) => (
              <span key={tour.id}>{row.cell(tour)}</span>
            ))}
          </div>
        ))}

        <div className="compare-row" style={{ gridTemplateColumns: cols }}>
          <strong>{t('cmp_next')}</strong>
          {items.map((tour) => (
            <Link key={tour.id} className="btn-outline" to={`/tours/${tour.id}`}>{t('cmp_view', { title: tour.title })}</Link>
          ))}
        </div>
      </div>

      <p className="form-note">{t('cmp_footnote')}</p>
      <button className="link-button" onClick={compare.clear}>{t('cmp_clear')}</button>
    </div>
  );
}

export default ComparePage;
