import { API_BASE_URL } from '../config';

export class ApiError extends Error {
  constructor(status, data, lang = 'ru') {
    const invalid = { ru: 'Проверьте введённые данные.', en: 'Check the information you entered.', ky: 'Киргизилген маалыматты текшериңиз.' };
    const server = { ru: 'Ошибка сервера', en: 'Server error', ky: 'Сервер катасы' };
    super(Array.isArray(data?.detail) ? invalid[lang] : getErrorMessage(data) || `${server[lang]} (HTTP ${status})`);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

// FastAPI возвращает detail строкой (401, 404, 409) или списком ошибок валидации (422)
function getErrorMessage(data) {
  if (!data || !data.detail) return null;
  if (typeof data.detail === 'string') return data.detail;
  return null;
}

export class NetworkError extends Error {
  constructor(lang = 'ru') {
    super({ ru: 'Нет связи с сервером.', en: 'Cannot reach the server.', ky: 'Серверге туташуу мүмкүн болгон жок.' }[lang]);
    this.name = 'NetworkError';
  }
}

async function request(path, options = {}) {
  const lang = new URLSearchParams(path.split('?')[1]).get('lang') || options.body?.lang || 'ru';
  const hasBody = options.body !== undefined;
  const headers = {
    Accept: 'application/json',
    ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
    ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
  };

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method || 'GET',
      headers,
      body: hasBody ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    // Браузер не получил ответ: сервер выключен, адрес неверный или CORS блокирует запрос
    throw new NetworkError(lang);
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(response.status, data, lang);
  }
  return data;
}

export function getTours(lang = 'ru') {
  return request(`/api/tours?lang=${lang}`);
}

export function getTour(id, lang = 'ru') {
  return request(`/api/tours/${id}?lang=${lang}`);
}

export function getDestinations(lang = 'ru') {
  return request(`/api/destinations?lang=${lang}`);
}

export function getRecommendations(preferences, lang = 'ru') {
  return request(`/api/trips/recommend?lang=${lang}`, { method: 'POST', body: preferences });
}

export function createApplication(application, token, lang = 'ru') {
  return request(`/api/applications?lang=${lang}`, { method: 'POST', body: application, token });
}

export function register(data) {
  return request('/api/auth/register', { method: 'POST', body: data });
}

export function login(data) {
  return request('/api/auth/login', { method: 'POST', body: data });
}

export function getMe(token) {
  return request('/api/auth/me', { token });
}

export function logout(token) {
  return request('/api/auth/logout', { method: 'POST', token });
}

export { API_BASE_URL };

// Бэкенд отвечает на каждое сообщение отдельно (без истории), поэтому отправляем только текст.
// Ответ: { reply, recommended_tours: [...], source: "gemini" | "fallback" }.
export function chatWithAssistant(message, lang = 'ru') {
  return request('/api/chat', { method: 'POST', body: { message, lang } });
}

export function getAiStatus() {
  return request('/api/ai/status');
}

// ИИ-разбор свободного текста: возвращает параметры поездки и движок (llm или rules)
export function parseTripText(text, engine = 'auto') {
  return request('/api/ai/plan', { method: 'POST', body: { text, engine } });
}
