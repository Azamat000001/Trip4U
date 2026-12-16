import { useLanguage } from '../context/LanguageContext';

// CTA-баннер перед футером (Figma: node 2:9)
function TripBuilderCallout({ onBuild }) {
  const { t } = useLanguage();
  return (
    <section className="trip-callout" aria-labelledby="trip-callout-title">
      <div className="trip-callout-text">
        <p className="trip-callout-eyebrow">{t('callout_eyebrow')}</p>
        <h2 id="trip-callout-title">{t('callout_title')}</h2>
        <p className="trip-callout-subtitle">{t('callout_text')}</p>
      </div>

      <button className="trip-callout-button" onClick={onBuild}>
        {t('callout_button')}
      </button>
    </section>
  );
}

export default TripBuilderCallout;
