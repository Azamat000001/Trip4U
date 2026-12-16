import { Link } from 'react-router-dom';
import { cardImage } from '../utils/images';
import { formatDuration, formatPrice } from '../utils/format';
import { useLanguage } from '../context/LanguageContext';

function RecommendationCard({ tour, label, reasons, travelers, selected, onToggleCompare }) {
  const { lang, t } = useLanguage();
  const total = Number(tour.price_kgs) * travelers;

  return (
    <article className="rec-card">
      <img className="rec-card-img" src={cardImage(tour)} alt="" />

      <div className="rec-card-body">
        <div className="rec-card-top">
          {label && <span className="pill pill-mint">{label}</span>}
          <label className="compare-check">
            <input type="checkbox" checked={selected} onChange={onToggleCompare} />
            {t('compare')}
          </label>
        </div>

        <h3>{tour.title}</h3>
        <p className="meta">
          {tour.company_name || t('operator_default')} · {formatDuration(tour.duration_days, t)} · {t('from_city', { city: tour.departure_location || '—' })}
        </p>

        {reasons.length > 0 && (
          <div className="why-box">
            <p className="why-title">{t('why_matches')}</p>
            <ul>
              {reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="rec-card-footer">
          <p className="price">
            <strong>{formatPrice(total, lang, t)} {t('total')}</strong> <span>{formatPrice(tour.price_kgs, lang, t)} {t('per_person')}</span>
          </p>
          <Link className="btn-outline" to={`/tours/${tour.id}`}>{t('view_tour')}</Link>
        </div>
      </div>
    </article>
  );
}

export default RecommendationCard;
