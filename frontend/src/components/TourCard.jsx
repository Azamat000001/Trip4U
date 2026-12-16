import { Link } from 'react-router-dom';
import { cardImage } from '../utils/images';
import { formatDuration, formatPrice, parseInterests } from '../utils/format';
import { useLanguage } from '../context/LanguageContext';

function TourCard({ tour, label }) {
  const { lang, t } = useLanguage();
  const tags = parseInterests(tour.interests).slice(0, 2);

  return (
    <article className="tour-card">
      <div className="tour-card-media">
        <img src={cardImage(tour)} alt="" />
        {label && <span className="pill pill-light">{label}</span>}
      </div>

      <div className="tour-card-body">
        <p className="eyebrow-small">{tour.company_name || t('operator_default')}</p>
        <h3>{tour.title}</h3>

        <div className="tags">
          <span className="pill pill-sage">{formatDuration(tour.duration_days, t)}</span>
          {tags.map((tag) => (
            <span key={tag} className="pill pill-sage">{tag}</span>
          ))}
        </div>

        <div className="tour-card-footer">
          <p className="price">
            <strong>{formatPrice(tour.price_kgs, lang, t)}</strong> <span>{t('per_person')}</span>
          </p>
          <Link className="btn-outline" to={`/tours/${tour.id}`}>{t('view_tour')}</Link>
        </div>
      </div>
    </article>
  );
}

export default TourCard;
