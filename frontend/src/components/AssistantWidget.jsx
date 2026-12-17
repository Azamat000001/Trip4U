import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { chatWithAssistant } from '../services/tourApi';
import { useLanguage } from '../context/LanguageContext';

function AssistantWidget() {
  const { lang, t } = useLanguage();
  const [open, setOpen] = useState(false);
  // Чат доступен всегда: без ключа Gemini бэкенд отвечает по правилам и каталогу
  const enabled = true;
  const [history, setHistory] = useState({});
  const messages = history[lang] || [];
  const setMessages = (rows) => setHistory((prev) => ({ ...prev, [lang]: rows }));
  const [input, setInput] = useState('');
  const [pending, setPending] = useState({});
  const busy = pending[lang];
  const setBusy = (value) => setPending((prev) => ({ ...prev, [lang]: value }));
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, busy]);

  async function send(event) {
    event.preventDefault();
    const text = input.trim();
    if (!text || busy) return;

    const next = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setInput('');
    setBusy(true);
    try {
      const data = await chatWithAssistant(text, lang);
      setMessages([...next, { role: 'assistant', content: data.reply, tours: data.recommended_tours }]);
    } catch (err) {
      setMessages([...next, { role: 'assistant', content: err.message, error: true }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="assistant">
      {open && (
        <div className="assistant-panel" role="dialog" aria-label={t('assistant_title')}>
          <div className="assistant-head">
            <strong>{t('assistant_title')}</strong>
            <button type="button" onClick={() => setOpen(false)} aria-label={t('assistant_close')}>×</button>
          </div>

          <div className="assistant-list" ref={listRef}>
            {enabled === false ? (
              <p className="assistant-msg assistant-msg-bot">{t('assistant_off')}</p>
            ) : (
              <p className="assistant-msg assistant-msg-bot">{t('assistant_hello')}</p>
            )}
            {messages.map((message, index) => (
              <p
                key={index}
                className={`assistant-msg ${message.role === 'user' ? 'assistant-msg-user' : 'assistant-msg-bot'} ${message.error ? 'assistant-msg-error' : ''}`}
              >
                {message.content}
              </p>
            ))}
            {messages.map((message, index) => (
              message.tours && message.tours.length > 0 && (
                <ul key={`tours-${index}`} className="assistant-tours">
                  {message.tours.map((tour) => (
                    <li key={tour.id}>
                      <Link to={`/tours/${tour.id}`}>{tour.title}</Link>
                      <span> · {tour.price_kgs} {t('currency')}</span>
                    </li>
                  ))}
                </ul>
              )
            ))}
            {busy && <p className="assistant-msg assistant-msg-bot">{t('assistant_thinking')}</p>}
          </div>

          {enabled !== false && (
            <form className="assistant-form" onSubmit={send}>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t('assistant_placeholder')}
                maxLength={2000}
                disabled={busy}
              />
              <button type="submit" className="btn-primary" disabled={busy || !input.trim()}>
                {t('assistant_send')}
              </button>
            </form>
          )}
        </div>
      )}

      <button type="button" className="assistant-fab" onClick={() => setOpen((value) => !value)}>
        {t('assistant_open')}
      </button>
    </div>
  );
}

export default AssistantWidget;
