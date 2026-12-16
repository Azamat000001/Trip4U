// Адрес backend-сервера. Задаётся в файле .env: VITE_API_URL=https://...
const raw = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

export const API_BASE_URL = raw.replace(/\/+$/, '');
