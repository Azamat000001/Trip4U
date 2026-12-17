import { useMemo, useState } from 'react';
import { planTrip } from '../services/tourApi';
import { formatDuration, formatPrice, parseInterests, tourFromPlanOption } from '../utils/format';

function PlanTripForm({ tours, onOpenTour }) {
  const allInterests = useMemo(() => {
    const set = new Set();
    tours.forEach((tour) => parseInterests(tour.interests).forEach((item) => set.add(item)));
    return [...set].sort();
  }, [tours]);

  const [form, setForm] = useState({
    budget_kgs: '',
    duration_days: '',
    people_count: 1,
    departure_location: 'Бишкек',
    travel_date: '',
  });
  const [selectedInterests, setSelectedInterests] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | loading | done | error
  const [plan, setPlan] = useState(null);
  const [errorText, setErrorText] = useState('');

  function updateField(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function toggleInterest(interest) {
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((item) => item !== interest) : [...prev, interest],
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus('loading');
    setErrorText('');

    try {
      const result = await planTrip({
        budget_kgs: Number(form.budget_kgs),
        duration_days: Number(form.duration_days),
        people_count: Number(form.people_count),
        departure_location: form.departure_location,
        interests: selectedInterests,
        travel_date: form.travel_date,
      });
      setPlan(result);
      setStatus('done');
    } catch (error) {
      setErrorText(error.message);
      setStatus('error');
    }
  }

  return (
    <div className="plan-trip">
      <form className="plan-form" onSubmit={handleSubmit}>
        <div className="form-row">
          <label>
            Бюджет, сом
            <input name="budget_kgs" type="number" min="1" value={form.budget_kgs} onChange={updateField} required />
          </label>
          <label>
            Дней
            <input name="duration_days" type="number" min="1" value={form.duration_days} onChange={updateField} required />
          </label>
          <label>
            Человек
            <input name="people_count" type="number" min="1" value={form.people_count} onChange={updateField} required />
          </label>
        </div>

        <div className="form-row">
          <label>
            Отправление из
            <input name="departure_location" value={form.departure_location} onChange={updateField} required />
          </label>
          <label>
            Дата поездки
            <input name="travel_date" type="date" value={form.travel_date} onChange={updateField} required />
          </label>
        </div>

        <fieldset className="interests">
          <legend>Интересы</legend>
          {allInterests.map((interest) => (
            <label key={interest} className="interest-chip">
              <input
                type="checkbox"
                checked={selectedInterests.includes(interest)}
                onChange={() => toggleInterest(interest)}
              />
              {interest}
            </label>
          ))}
        </fieldset>

        <button type="submit" disabled={status === 'loading'}>
          {status === 'loading' ? 'Подбираем...' : 'Подобрать тур'}
        </button>
      </form>

      {status === 'error' && <p className="form-error" role="alert">{errorText}</p>}

      {status === 'done' && plan && (
        <div className="plan-result">
          <p>{plan.message}</p>
          <p className="form-note">{plan.availability_note}</p>

          {plan.options.length > 0 && (
            <div className="tour-list">
              {plan.options.map((option) => (
                <article key={option.tour_id} className="tour-card">
                  <div className="tour-card-content">
                    <h3>{option.title}</h3>
                    <p className="tour-card-location">{option.destination_name}</p>
                    <div className="tour-card-info">
                      <p>{formatDuration(option.duration_days)}</p>
                      <p>{formatPrice(option.price_kgs)}</p>
                    </div>
                    <p className="form-note">{option.price_note}</p>
                    <button className="tour-card-button" onClick={() => onOpenTour(tourFromPlanOption(option))}>
                      Подробнее
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default PlanTripForm;
