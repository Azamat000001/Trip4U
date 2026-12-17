import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getRecommendations } from '../services/tourApi';
import RecommendationCard from '../components/RecommendationCard';
import { useCompare } from '../context/CompareContext';
import { interestIds, interestName, cityName } from '../i18n/catalog';
import { useLanguage } from '../context/LanguageContext';
import { loadPrefs } from '../utils/prefs';
import { formatDate, formatNumber, matchLabel, parseInterests } from '../utils/format';

function RecommendationsPage() {
  const { lang, t } = useLanguage();
  const prefs = useMemo(() => loadPrefs(), []);
  const compare = useCompare();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [durationFilter, setDurationFilter] = useState('any');
  const [interestFilter, setInterestFilter] = useState([]);
  const [agencyFilter, setAgencyFilter] = useState([]);
  const [sort, setSort] = useState('best');

  useEffect(() => {
    let active = true;
    setItems([]);
    setLoading(true);
    setError('');
    getRecommendations({
      budget_kgs: prefs.budget_per_person_kgs || null,
      duration_days: prefs.duration_days || null,
      departure_location: prefs.departure_location,
      interests: prefs.interests || [],
    }, lang)
      .then((data) => { if (active) setItems(data); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [prefs, lang]);

  const allInterests = useMemo(() => {
    const set = new Set();
    items.forEach((tour) => (tour.interest_ids ?? interestIds(parseInterests(tour.interests))).forEach((item) => set.add(item)));
    return [...set].sort();
  }, [items]);

  const allAgencies = useMemo(
    () => [...new Set(items.map((tour) => tour.company_name).filter(Boolean))].sort(),
    [items],
  );

  const visible = useMemo(() => {
    let list = items.filter((tour) => {
      if (durationFilter === '1' && tour.duration_days !== 1) return false;
      if (durationFilter === '2-3' && (tour.duration_days < 2 || tour.duration_days > 3)) return false;
      if (durationFilter === '4+' && tour.duration_days < 4) return false;
      if (interestFilter.length) {
        const tags = tour.interest_ids ?? interestIds(parseInterests(tour.interests));
        if (!interestFilter.some((item) => tags.includes(item))) return false;
      }
      if (agencyFilter.length && !agencyFilter.includes(tour.company_name)) return false;
      return true;
    });
    if (sort === 'price') {
      list = [...list].sort((a, b) => a.price_kgs - b.price_kgs);
    }
    return list;
  }, [items, durationFilter, interestFilter, agencyFilter, sort]);

  function toggle(list, setList, value) {
    setList(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  function clearAll() {
    setDurationFilter('any');
    setInterestFilter([]);
    setAgencyFilter([]);
  }

  const travelers = prefs.people_count || 1;
  const paceLabel = t(`pace_${(prefs.pace || 'Balanced').toLowerCase()}`);
  const count = compare.items.length;

  return (
    <div className="page">
      <section className="page-hero">
        <nav className="breadcrumbs">{t('rec_breadcrumb')}</nav>
        <p className="eyebrow">{t('rec_eyebrow')}</p>
        <h1>{t('rec_title')}</h1>
        <p className="lead">{t('rec_lead')}</p>

        <div className="chips">
          <span className="chip">{t('chip_departure', { city: cityName(prefs.departure_location, lang) })}</span>
          {prefs.travel_date && <span className="chip">{formatDate(prefs.travel_date, lang)}</span>}
          <span className="chip">{t(travelers === 1 ? 'travelers_one' : 'travelers_many', { n: travelers })}</span>
          {prefs.budget_per_person_kgs && <span className="chip">{t('chip_budget', { n: formatNumber(prefs.budget_per_person_kgs, lang) })}</span>}
          {prefs.interests?.length > 0 && <span className="chip">{prefs.interests.map((id) => interestName(id, lang)).join(', ')}</span>}
          <span className="chip">{t('chip_pace', { pace: paceLabel })}</span>
          <Link className="chip chip-dark" to="/planner">{t('edit_trip')}</Link>
        </div>
      </section>

      <div className="rec-layout">
        <aside className="filters">
          <div className="filters-head">
            <h2>{t('filters')}</h2>
            <button className="link-button" onClick={clearAll}>{t('clear_all')}</button>
          </div>

          <fieldset>
            <legend>{t('trip_duration')}</legend>
            {[
              ['any', t('any_duration')],
              ['1', t('days_one')],
              ['2-3', t('days_2_3')],
              ['4+', t('days_4_plus')],
            ].map(([value, label]) => (
              <label key={value} className="check">
                <input type="radio" name="duration" checked={durationFilter === value} onChange={() => setDurationFilter(value)} />
                {label}
              </label>
            ))}
          </fieldset>

          <fieldset>
            <legend>{t('interest_priorities')}</legend>
            {allInterests.map((interest) => (
              <label key={interest} className="check">
                <input type="checkbox" checked={interestFilter.includes(interest)} onChange={() => toggle(interestFilter, setInterestFilter, interest)} />
                {interestName(interest, lang)}
              </label>
            ))}
          </fieldset>

          <fieldset>
            <legend>{t('agencies')}</legend>
            {allAgencies.map((agency) => (
              <label key={agency} className="check">
                <input type="checkbox" checked={agencyFilter.includes(agency)} onChange={() => toggle(agencyFilter, setAgencyFilter, agency)} />
                {agency}
              </label>
            ))}
          </fieldset>

          <div className="note-box">
            <p className="note-title">{t('strong_match_title')}</p>
            <p>{t('strong_match_text')}</p>
          </div>
        </aside>

        <section className="rec-main">
          <div className="rec-head">
            <h2>{loading ? t('rec_loading') : t(visible.length === 1 ? 'rec_count_one' : 'rec_count_many', { n: visible.length })}</h2>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label={t('sort_best')}>
              <option value="best">{t('sort_best')}</option>
              <option value="price">{t('sort_price')}</option>
            </select>
          </div>

          {error && <p className="form-error" role="alert">{t('load_error', { error })}</p>}

          {!loading && !error && visible.length === 0 && <p>{t('no_matches')}</p>}

          {visible.map((tour, index) => (
            <RecommendationCard
              key={tour.id}
              tour={tour}
              label={matchLabel(tour.match_score ?? 0, index, t)}
              reasons={tour.reasons || []}
              travelers={travelers}
              selected={compare.has(tour.id)}
              onToggleCompare={() => compare.toggle(tour)}
            />
          ))}

          {count > 0 && (
            <div className="compare-bar">
              <span>{t(count === 1 ? 'selected_one' : 'selected_many', { n: count })}</span>
              <Link
                className={`btn-primary ${count < 2 ? 'is-disabled' : ''}`}
                to={count < 2 ? '#' : '/compare'}
                onClick={(e) => count < 2 && e.preventDefault()}
              >
                {t('compare_tours')}
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default RecommendationsPage;
