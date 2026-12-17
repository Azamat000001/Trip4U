import { useState } from 'react';
import { createApplication } from '../services/tourApi';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

function ApplicationForm({ tourId, defaults }) {
  const { lang, t } = useLanguage();
  const { token } = useAuth();
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    people_count: 1,
    travel_date: '',
    message: '',
    ...defaults,
  });
  const [status, setStatus] = useState('idle'); // idle | sending | success | error
  const [result, setResult] = useState(null);
  const [errorText, setErrorText] = useState('');

  function updateField(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus('sending');
    setErrorText('');
    try {
      const application = await createApplication(
        {
          tour_id: tourId,
          full_name: form.full_name,
          phone: form.phone,
          people_count: Number(form.people_count),
          travel_date: form.travel_date,
          message: form.message || null,
        },
        token,
        lang,
      );
      setResult(application);
      setStatus('success');
    } catch (error) {
      setErrorText(error.message);
      setStatus('error');
    }
  }

  if (status === 'success' && result) {
    return (
      <div className="application-success" role="status">
        <h3>{t('form_sent', { id: result.id })}</h3>
        <p>{t('form_contact', { phone: result.phone })}</p>
      </div>
    );
  }

  return (
    <form className="application-form" onSubmit={handleSubmit}>
      <label>
        {t('form_name')}
        <input name="full_name" value={form.full_name} onChange={updateField} required maxLength={150} />
      </label>
      <label>
        {t('form_phone')}
        <input name="phone" type="tel" value={form.phone} onChange={updateField} required maxLength={30} placeholder="+996700123456" />
      </label>
      <div className="form-row">
        <label>
          {t('form_travelers')}
          <input name="people_count" type="number" min="1" value={form.people_count} onChange={updateField} required />
        </label>
        <label>
          {t('form_date')}
          <input name="travel_date" type="date" value={form.travel_date} onChange={updateField} required />
        </label>
      </div>
      <label>
        {t('form_comment')}
        <textarea name="message" value={form.message} onChange={updateField} maxLength={2000} rows={3} />
      </label>

      {status === 'error' && <p className="form-error" role="alert">{errorText}</p>}

      <button type="submit" className="btn-primary" disabled={status === 'sending'}>
        {status === 'sending' ? t('form_sending') : t('form_send')}
      </button>
    </form>
  );
}

export default ApplicationForm;
