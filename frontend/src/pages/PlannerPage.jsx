import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTours } from '../services/tourApi';
import { parseRequest } from '../utils/aiParser';
import { interestIds, interestName, cityName, cityId } from '../i18n/catalog';
import { useLanguage } from '../context/LanguageContext';
import { images } from '../utils/images';
import { formatDate, formatDuration, formatNumber, parseInterests } from '../utils/format';
import { loadPrefs, savePrefs } from '../utils/prefs';

const paces = ['Relaxed', 'Balanced', 'Active'];

function PlannerPage() {
  const { lang, t } = useLanguage();
  const navigate = useNavigate();
  const saved = useMemo(() => loadPrefs(), []);
  const [tours, setTours] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [aiText, setAiText] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [aiError, setAiError] = useState('');
  const [form, setForm] = useState({
    duration_days: saved.duration_days || '',
    departure_location: saved.departure_location,
    travel_date: saved.travel_date || '',
    people_count: saved.people_count || 2,
    budget: saved.budget_per_person_kgs ? saved.budget_per_person_kgs * (saved.people_count || 2) : '',
    interests: saved.interests || [],
    pace: saved.pace || 'Balanced',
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

  // Если туры не загрузились, показываем типовые интересы, чтобы блок не был пустым
  const allInterests = useMemo(() => {
    const set = new Set();
    tours.forEach((tour) => (tour.interest_ids ?? interestIds(parseInterests(tour.interests))).forEach((item) => set.add(item)));
    if (set.size === 0) return ['mountains', 'lakes', 'hiking', 'canyons', 'panoramas'];
    return [...set].sort();
  }, [tours]);

  const departures = useMemo(() => {
    const set = new Set([form.departure_location]);
    tours.forEach((tour) => tour.departure_location && set.add(cityId(tour.departure_location)));
    return [...set];
  }, [tours, form.departure_location]);

  async function runAi() {
    setAiBusy(true);
    setAiError('');
    try {
      // Разбор идёт в браузере (utils/aiParser.js), сервер не нужен
      const result = { ...parseRequest(aiText.trim()), engine: 'rules' };
      setAiResult(result);
      setForm((prev) => {
        const people = result.people_count || prev.people_count;
        return {
          ...prev,
          departure_location: result.departure_location || prev.departure_location,
          people_count: people,
          budget: result.budget_per_person_kgs ? String(Math.round(result.budget_per_person_kgs * people)) : prev.budget,
          duration_days: result.duration_days || prev.duration_days,
          interests: result.interests.length ? interestIds(result.interests) : prev.interests,
          pace: result.pace || prev.pace,
        };
      });
    } catch (err) {
      setAiError(t('ai_error'));
      setAiResult(null);
      console.warn('AI planner error:', err);
    } finally {
      setAiBusy(false);
    }
  }

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function toggleInterest(interest) {
    setForm((prev) => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter((item) => item !== interest)
        : [...prev.interests, interest],
    }));
  }

  function submit(event) {
    event.preventDefault();
    const people = Math.max(1, Number(form.people_count) || 1);
    const budget = Number(form.budget);
    savePrefs({
      ...saved,
      departure_location: form.departure_location,
      travel_date: form.travel_date,
      people_count: people,
      budget_per_person_kgs: budget > 0 ? Math.round(budget / people) : null,
      duration_days: Number(form.duration_days) || null,
      interests: form.interests,
      pace: form.pace,
    });
    navigate('/recommendations');
  }

  const people = Math.max(1, Number(form.people_count) || 1);
  const paceLabel = (pace) => t(`pace_${pace.toLowerCase()}`);

  return (
    <div className="page">
      <section className="page-hero">
        <nav className="breadcrumbs">{t('pl_breadcrumb')}</nav>
        <p className="eyebrow">{t('pl_eyebrow')}</p>
        <h1>{t('pl_title')}</h1>
        <p className="lead">{t('pl_lead')}</p>
      </section>

      <form className="planner-layout" onSubmit={submit}>
        <div className="planner-form">
          <section className="card ai-card">
            <p className="eyebrow">{t('ai_eyebrow')}</p>
            <h2>{t('ai_title')}</h2>
            <p className="lead-small">{t('ai_lead')}</p>
            <textarea
              className="ai-input"
              rows={3}
              maxLength={1000}
              value={aiText}
              placeholder={t('ai_placeholder')}
              onChange={(e) => setAiText(e.target.value)}
            />
            <div className="ai-actions">
              <button
                type="button"
                className="btn-outline"
                disabled={aiBusy || aiText.trim().length < 3}
                onClick={runAi}
              >
                {aiBusy ? t('ai_busy') : t('ai_button')}
              </button>
              {aiResult && (
                <span className="ai-engine">
                  {aiResult.engine === 'llm' ? t('ai_engine_llm') : t('ai_engine_rules')}
                </span>
              )}
            </div>
            {aiError && <p className="form-error">{aiError}</p>}
            {aiResult && (
              <div className="ai-result">
                {aiResult.found_fields.length === 0 ? (
                  <p>{t('ai_found_none')}</p>
                ) : (
                  <p>
                    <strong>{t('ai_summary')}:</strong>{' '}
                    {[
                      aiResult.budget_per_person_kgs && `${formatNumber(aiResult.budget_per_person_kgs, lang)} ${t('currency')} ${t('per_person')}`,
                      aiResult.duration_days && formatDuration(aiResult.duration_days, t),
                      aiResult.people_count && `${aiResult.people_count} ${t('pl_travelers')}`,
                      cityName(aiResult.departure_location, lang),
                      aiResult.interests.length > 0 && aiResult.interests.map((id) => interestName(id, lang)).join(', '),
                    ].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
            )}
            <label className="ai-days">
              {t('ai_days_label')}
              <input
                type="number"
                min="1"
                max="30"
                value={form.duration_days}
                onChange={(e) => update('duration_days', e.target.value)}
              />
            </label>
          </section>

          <section className="card">
            <p className="eyebrow">{t('pl_basics_eyebrow')}</p>
            <h2>{t('pl_basics_title')}</h2>
            <div className="form-row">
              <label>
                {t('pl_departure_city')}
                <select value={form.departure_location} onChange={(e) => update('departure_location', e.target.value)}>
                  {departures.map((city) => (
                    <option key={city} value={city}>{city === 'Бишкек' ? t('departure_bishkek') : cityName(city, lang)}</option>
                  ))}
                </select>
              </label>
              <label>
                {t('pl_travel_dates')}
                <input type="date" value={form.travel_date} onChange={(e) => update('travel_date', e.target.value)} />
              </label>
            </div>
            <div className="form-row">
              <label>
                {t('pl_travelers')}
                <input type="number" min="1" value={form.people_count} onChange={(e) => update('people_count', e.target.value)} />
              </label>
              <label>
                {t('pl_budget_group')}
                <input type="number" min="0" placeholder={t('search_budget_placeholder')} value={form.budget} onChange={(e) => update('budget', e.target.value)} />
              </label>
            </div>
            <p className="form-note">{t('pl_budget_note')}</p>
          </section>

          <section className="card">
            <p className="eyebrow">{t('pl_style_eyebrow')}</p>
            <h2>{t('pl_style_title')}</h2>
            <p className="lead">{t('pl_style_lead')}</p>
            {loadError && <p className="form-error" role="alert">{t('load_error', { error: loadError })}</p>}
            <div className="chips">
              {allInterests.map((interest) => {
                const on = form.interests.includes(interest);
                return (
                  <button type="button" key={interest} className={`chip ${on ? 'chip-on' : ''}`} onClick={() => toggleInterest(interest)}>
                    {on ? '✓ ' : ''}{interestName(interest, lang)}
                  </button>
                );
              })}
            </div>

            <div className="pace-row">
              <div>
                <strong>{t('pl_pace_title')}</strong>
                <p className="form-note">{t('pl_pace_sub')}</p>
              </div>
              <div className="chips">
                {paces.map((pace) => (
                  <button type="button" key={pace} className={`chip ${form.pace === pace ? 'chip-on' : ''}`} onClick={() => update('pace', pace)}>
                    {form.pace === pace ? '✓ ' : ''}{paceLabel(pace)}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <div className="planner-submit">
            <p className="form-note">{t('pl_change_note')}</p>
            <button className="btn-primary" type="submit">{t('pl_submit')}</button>
          </div>
        </div>

        <aside className="planner-side">
          <img className="planner-img" src={images.horses} alt="" />
          <div className="card">
            <p className="eyebrow">{t('pl_snapshot_eyebrow')}</p>
            <h2>{t('pl_snapshot_title')}</h2>
            <dl>
              <div><dt>{t('pl_leaving')}</dt><dd>{cityName(form.departure_location, lang)}</dd></div>
              <div><dt>{t('dates')}</dt><dd>{formatDate(form.travel_date, lang) || t('flexible')}</dd></div>
              <div><dt>{t('pl_group')}</dt><dd>{t(people === 1 ? 'pl_traveler_one' : 'pl_traveler_many', { n: people })}</dd></div>
              <div><dt>{t('pl_budget')}</dt><dd>{form.budget ? `${formatNumber(form.budget, lang)} ${t('currency')}` : t('pl_not_set')}</dd></div>
              <div><dt>{t('pl_interests')}</dt><dd>{form.interests.map((id) => interestName(id, lang)).join(', ') || t('pl_any')}</dd></div>
              <div><dt>{t('pl_pace')}</dt><dd>{paceLabel(form.pace)}</dd></div>
            </dl>
          </div>
          <div className="note-box note-orange">
            <p className="note-title">{t('pl_rank_title')}</p>
            <p>{t('pl_rank_text')}</p>
          </div>
        </aside>
      </form>
    </div>
  );
}

export default PlannerPage;
