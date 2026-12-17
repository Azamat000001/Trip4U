import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getTours } from '../services/tourApi';
import TourCard from '../components/TourCard';
import TripBuilderCallout from '../components/TripBuilderCallout';
import { useLanguage } from '../context/LanguageContext';
import { images } from '../utils/images';
import riderImg from '../assets/design/dna-banner-rider.jpg';
import { parseInterests } from '../utils/format';
import { DEFAULT_PREFS, savePrefs } from '../utils/prefs';

function HomePage() {
  const { lang, t } = useLanguage();
  const navigate = useNavigate();
  const [tours, setTours] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState({
    departure_location: DEFAULT_PREFS.departure_location,
    travel_date: '',
    people_count: 2,
    budget: '',
  });

  useEffect(() => {
    let active = true;
    setLoadError('');
    setTours([]);
    getTours(lang)
      .then((rows) => { if (active) setTours(rows); })
      .catch((err) => { if (active) setLoadError(err.message); });
    return () => { active = false; };
  }, [lang]);

  function handleSearch(event) {
    event.preventDefault();
    const people = Number(search.people_count) || 1;
    const budget = Number(search.budget);
    savePrefs({
      departure_location: search.departure_location,
      travel_date: search.travel_date,
      people_count: people,
      budget_per_person_kgs: budget > 0 ? Math.round(budget / people) : null,
    });
    navigate('/recommendations');
  }

  const regions = [
    { name: { en: 'Issyk-Kul', ru: 'Иссык-Куль', ky: 'Ысык-Көл' }[lang], sub: t('region_issyk'), img: images.destIssykKul },
    { name: { en: 'Song-Kul', ru: 'Сон-Куль', ky: 'Соң-Көл' }[lang], sub: t('region_song'), img: images.destSongKul },
    { name: lang === 'en' ? 'Karakol' : 'Каракол', sub: t('region_karakol'), img: images.destKarakol },
  ];

  const steps = [
    { no: '01', title: t('step_1_title'), text: t('step_1_text') },
    { no: '02', title: t('step_2_title'), text: t('step_2_text') },
    { no: '03', title: t('step_3_title'), text: t('step_3_text') },
  ];

  return (
    <>
      <section className="hero" id="home">
        <div className="hero-overlay" />
        <div className="hero-content">
          <span className="hero-badge">{t('hero_badge')}</span>
          <h1>
            {t('hero_title')}
            <span>{t('hero_title_accent')}</span>
          </h1>
          <p>{t('hero_text')}</p>

          <form className="search-bar" onSubmit={handleSearch}>
            <label>
              <span>{t('search_departure')}</span>
              <select value={search.departure_location} onChange={(e) => setSearch({ ...search, departure_location: e.target.value })}>
                <option value="Бишкек">{t('departure_bishkek')}</option>
              </select>
            </label>
            <label>
              <span>{t('search_dates')}</span>
              <input type="date" value={search.travel_date} onChange={(e) => setSearch({ ...search, travel_date: e.target.value })} />
            </label>
            <label>
              <span>{t('search_travelers')}</span>
              <input type="number" min="1" value={search.people_count} onChange={(e) => setSearch({ ...search, people_count: e.target.value })} />
            </label>
            <label>
              <span>{t('search_budget')}</span>
              <input type="number" min="0" placeholder={t('search_budget_placeholder')} value={search.budget} onChange={(e) => setSearch({ ...search, budget: e.target.value })} />
            </label>
            <button type="submit" className="btn-primary">{t('search_submit')}</button>
          </form>
        </div>
      </section>

      <div className="benefits">
        <span>✓ {t('benefit_1')}</span>
        <span>{t('benefit_2')}</span>
        <span>{t('benefit_3')}</span>
      </div>

      <section className="section" id="tours">
        <div className="section-head">
          <div>
            <p className="eyebrow">{t('edit_eyebrow')}</p>
            <h2>{t('edit_title')}</h2>
            <p className="lead">{t('edit_lead')}</p>
          </div>
          <Link className="btn-outline" to="/recommendations">{t('explore_all')}</Link>
        </div>

        {loadError && <p className="form-error" role="alert">{t('load_error', { error: loadError })}</p>}

        <div className="grid-3">
          {tours.slice(0, 3).map((tour) => (
            <TourCard key={tour.id} tour={tour} label={parseInterests(tour.interests)[0]} />
          ))}
        </div>
      </section>

      <section className="section section-tight">
        <div className="dna-banner">
          <div className="dna-banner-text">
            <p className="dna-banner-eyebrow">{t('dna_banner_eyebrow')}</p>
            <h2>{t('dna_banner_title')}</h2>
            <p>{t('dna_banner_text')}</p>
            <Link className="dna-banner-button" to="/travel-dna">{t('dna_banner_button')}</Link>
          </div>
          <img src={riderImg} alt="" />
        </div>
      </section>

      <section className="section section-sand" id="destinations">
        <div className="section-head">
          <div>
            <p className="eyebrow">{t('region_eyebrow')}</p>
            <h2>{t('region_title')}</h2>
            <p className="lead">{t('region_lead')}</p>
          </div>
          <Link className="btn-outline" to="/recommendations">{t('browse')}</Link>
        </div>

        <div className="grid-3">
          {regions.map((region) => (
            <Link key={region.name} to="/recommendations" className="region-card">
              <img src={region.img} alt="" />
              <div className="region-card-text">
                <h3>{region.name}</h3>
                <p>{region.sub}</p>
              </div>
              <span className="region-arrow">→</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section" id="about">
        <p className="eyebrow">{t('how_eyebrow')}</p>
        <h2>{t('how_title')}</h2>
        <p className="lead">{t('how_lead')}</p>

        <div className="grid-3">
          {steps.map((step) => (
            <article key={step.no} className="step-card">
              <span className="step-no">{step.no}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="section section-tight">
        <TripBuilderCallout onBuild={() => navigate('/planner')} />
      </div>
    </>
  );
}

export default HomePage;
