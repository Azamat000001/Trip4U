import { API_BASE_URL } from '../config';

export class ApiError extends Error {
  constructor(status, data) {
    super(getErrorMessage(data) || `Ошибка сервера (HTTP ${status})`);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

// FastAPI возвращает detail строкой (401, 404, 409) или списком ошибок валидации (422)
function getErrorMessage(data) {
  if (!data || !data.detail) return null;
  if (typeof data.detail === 'string') return data.detail;
  if (Array.isArray(data.detail)) return data.detail.map((item) => item.msg).join('; ');
  return null;
}

export class NetworkError extends Error {
  constructor() {
    super('network');
    this.name = 'NetworkError';
  }
}

async function request(path, options = {}) {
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
    throw new NetworkError();
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(response.status, data);
  }
  return data;
}

export function getTours() {
  return request('/api/tours');
}

export function getTour(id) {
  return request(`/api/tours/${id}`);
}

export function getDestinations() {
  return request('/api/destinations');
}

export function getRecommendations(preferences) {
  return request('/api/trips/recommend', { method: 'POST', body: preferences });
}

export function createApplication(application, token) {
  return request('/api/applications', { method: 'POST', body: application, token });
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
export function chatWithAssistant(message) {
  return request('/api/chat', { method: 'POST', body: { message } });
}

export function getAiStatus() {
  return request('/api/ai/status');
}

// ИИ-разбор свободного текста: возвращает параметры поездки и движок (llm или rules)
export function parseTripText(text, engine = 'auto') {
  return request('/api/ai/plan', { method: 'POST', body: { text, engine } });
}
