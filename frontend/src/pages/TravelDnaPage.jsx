import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { savePrefs, loadPrefs } from '../utils/prefs';
import { useLanguage } from '../context/LanguageContext';
import { dnaContent } from '../i18n/content';
import { dnaPhotos } from '../utils/dnaPhotos';

const interestsByInspiration = {
  Mountains: ['Горы', 'Походы'],
  'Lakes & Nature': ['Озёра', 'Каньоны'],
  Culture: [],
  Adventure: ['Походы', 'Каньоны'],
};

function TravelDnaPage() {
  const { lang, t } = useLanguage();
  const content = dnaContent[lang];
  const questions = content.questions;
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [indices, setAnswers] = useState([]);
  const answers = indices.map((i, step) => questions[step].options[i]);
  const [finished, setFinished] = useState(false);

  const current = questions[step];
  const selected = answers[step];

  function choose(index) {
    setAnswers((prev) => {
      const next = [...prev];
      next[step] = index;
      return next;
    });
  }

  function next() {
    if (step < questions.length - 1) {
      setStep(step + 1);
    } else {
      setFinished(true);
    }
  }

  function restart() {
    setStep(0);
    setAnswers([]);
    setFinished(false);
  }

  function findTours() {
    const [inspire, pace, who, budget, duration] = answers;
    savePrefs({
      ...loadPrefs(),
      interests: interestsByInspiration[inspire.value] || [],
      pace: pace.value,
      people_count: who.value,
      budget_per_person_kgs: budget.value,
      duration_days: duration.value,
    });
    navigate('/recommendations');
  }

  if (finished) {
    const personality = content.personalities[answers[0].value];
    const tags = [answers[0].label, answers[1].label, answers[2].label];

    return (
      <div className="page dna-page">
        <div className="dna-result">
          <p className="dna-eyebrow">{t('dna_result_label')}</p>
          <h1 className="dna-result-title">{t('dna_result_title')}</h1>

          <div className="dna-result-card">
            <div className="dna-result-text">
              <p className="dna-eyebrow dna-eyebrow-light">{t('dna_personality')}</p>
              <h2>{personality.name}</h2>
              <p>{personality.text}</p>
            </div>
            <img
              className="dna-result-img"
              src={dnaPhotos[0][questions[0].options.findIndex((o) => o.value === answers[0].value)]}
              alt=""
            />
          </div>

          <h2 className="dna-awaits">{t('dna_awaits')}</h2>
          <p className="dna-tags">{tags.join(' • ')} •</p>

          <button className="btn-primary btn-large" onClick={findTours}>{t('dna_explore')}</button>
          <button className="link-button" onClick={restart}>{t('dna_retake')}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="page dna-page">
      <div className="dna-quiz">
        <p className="dna-eyebrow">{t('dna_label')}</p>

        <div className="progress">
          {questions.map((_, index) => (
            <span key={index} className={index <= step ? 'progress-on' : ''} />
          ))}
        </div>

        <h1 className="dna-question">{current.title}</h1>
        <p className="dna-subtitle">{current.subtitle}</p>

        <div className="dna-options">
          {current.options.map((option, index) => {
            const isSelected = selected === option || (selected && selected.label === option.label && selected.text === option.text);
            return (
              <button
                key={`${option.label}-${index}`}
                className={`dna-option ${isSelected ? 'dna-option-selected' : ''}`}
                onClick={() => choose(index)}
              >
                <img className="dna-option-img" src={dnaPhotos[step][index]} alt="" />
                <span className="dna-option-title">{option.label}</span>
                <span className="dna-option-text">{option.text}</span>
              </button>
            );
          })}
        </div>

        <div className="dna-actions">
          <button className="btn-primary" disabled={!selected} onClick={next}>
            {step === questions.length - 1 ? t('dna_reveal') : t('dna_continue')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default TravelDnaPage;
