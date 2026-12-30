import { FormEvent, useEffect, useMemo, useState } from 'react';
import en from '../locales/en/feedback.json';
import es from '../locales/es/feedback.json';
import tr from '../locales/tr/feedback.json';
import ptBr from '../locales/pt-br/feedback.json';
import fr from '../locales/fr/feedback.json';
import nl from '../locales/nl/feedback.json';
import de from '../locales/de/feedback.json';
import it from '../locales/it/feedback.json';
import ar from '../locales/ar/feedback.json';
import ru from '../locales/ru/feedback.json';

type Field = {
  id: string;
  type: string;
  label: string;
  required?: boolean;
  options?: string[];
};

type PublicForm = {
  name: string;
  thankYou: string;
  googleReviewUrl?: string | null;
  askTable?: boolean;
  fields: Field[];
};

const COPY: Record<string, Record<string, string>> = {
  en, es, tr, 'pt-BR': ptBr, 'pt-br': ptBr, fr, nl, de, it, ar, ru,
};

function localeCopy() {
  const lang = navigator.language || 'en';
  return COPY[lang] || COPY[lang.slice(0, 2)] || COPY.en;
}

export function FeedbackApp({ token }: { token: string }) {
  const t = useMemo(() => localeCopy(), []);
  const [form, setForm] = useState<PublicForm | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [tableNumber, setTableNumber] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ thankYou: string; googleReviewUrl?: string | null } | null>(null);

  useEffect(() => {
    if (!token) {
      setError(t.missing);
      return;
    }
    fetch(`/feedback/public/${encodeURIComponent(token)}`)
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.ok) throw new Error(json.error || t.missing);
        setForm(json);
      })
      .catch((err) => setError(err.message || t.missing));
  }, [token, t.missing]);

  const setAnswer = (id: string, value: unknown) => setAnswers((prev) => ({ ...prev, [id]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/feedback/public/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers, tableNumber }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) throw new Error(json.error || 'Unable to send');
      setDone({ thankYou: json.thankYou, googleReviewUrl: json.googleReviewUrl });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fb-page">
      <div className="fb-card">
        {!form && !error && <p className="fb-muted">{t.loading}</p>}
        {error && !done && <p className="fb-error">{error}</p>}
        {done && (
          <>
            <h1>{t.thanks}</h1>
            <p>{done.thankYou}</p>
            {done.googleReviewUrl && (
              <a className="fb-review" href={done.googleReviewUrl} target="_blank" rel="noreferrer">{t.review}</a>
            )}
          </>
        )}
        {form && !done && (
          <form onSubmit={(event) => void submit(event)}>
            <h1>{form.name}</h1>
            {form.askTable && (
              <div className="fb-field">
                <label htmlFor="table">{t.table}</label>
                <input id="table" value={tableNumber} onChange={(e) => setTableNumber(e.target.value)} />
              </div>
            )}
            {form.fields.map((field) => (
              <div className="fb-field" key={field.id}>
                <label>{field.label}{field.required ? ' *' : ''}</label>
                {field.type === 'stars' && (
                  <div className="fb-stars">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button type="button" key={value} className={answers[field.id] === value ? 'active' : ''} onClick={() => setAnswer(field.id, value)}>{value}</button>
                    ))}
                  </div>
                )}
                {field.type === 'nps' && (
                  <div className="fb-nps">
                    {Array.from({ length: 11 }, (_, value) => (
                      <button type="button" key={value} className={answers[field.id] === value ? 'active' : ''} onClick={() => setAnswer(field.id, value)}>{value}</button>
                    ))}
                  </div>
                )}
                {(field.type === 'single' || field.type === 'yesno') && (
                  <div className="fb-choices">
                    {(field.type === 'yesno' ? [t.yes, t.no] : field.options || []).map((option) => (
                      <button type="button" key={option} className={`fb-chip ${answers[field.id] === option ? 'active' : ''}`} onClick={() => setAnswer(field.id, option)}>{option}</button>
                    ))}
                  </div>
                )}
                {field.type === 'multi' && (
                  <div className="fb-choices">
                    {(field.options || []).map((option) => {
                      const current = Array.isArray(answers[field.id]) ? answers[field.id] as string[] : [];
                      const active = current.includes(option);
                      return (
                        <button
                          type="button"
                          key={option}
                          className={`fb-chip ${active ? 'active' : ''}`}
                          onClick={() => setAnswer(field.id, active ? current.filter((item) => item !== option) : [...current, option])}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                )}
                {field.type === 'text' && (
                  <input value={String(answers[field.id] ?? '')} onChange={(e) => setAnswer(field.id, e.target.value)} />
                )}
                {field.type === 'textarea' && (
                  <textarea rows={4} value={String(answers[field.id] ?? '')} onChange={(e) => setAnswer(field.id, e.target.value)} />
                )}
              </div>
            ))}
            <button className="fb-submit" type="submit" disabled={sending}>{sending ? t.sending : t.submit}</button>
          </form>
        )}
      </div>
    </div>
  );
}
