import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getMe, login as apiLogin, logout as apiLogout, register as apiRegister } from '../services/tourApi';

const TOKEN_KEY = 'trip4u-token';
const AuthContext = createContext(null);

function loadToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function saveToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Без хранилища вход действует только до перезагрузки страницы.
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(loadToken);
  const [user, setUser] = useState(null);

  // При загрузке проверяем, что сохранённая сессия ещё жива
  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    getMe(token)
      .then((data) => {
        if (active) setUser(data);
      })
      .catch(() => {
        if (active) {
          saveToken(null);
          setToken(null);
          setUser(null);
        }
      });
    return () => {
      active = false;
    };
  }, [token]);

  const applySession = useCallback((data) => {
    saveToken(data.token);
    setToken(data.token);
    setUser(data.user);
  }, []);

  const login = useCallback(async (email, password) => {
    applySession(await apiLogin({ email, password }));
  }, [applySession]);

  const register = useCallback(async (fullName, email, password) => {
    applySession(await apiRegister({ full_name: fullName, email, password }));
  }, [applySession]);

  const logout = useCallback(async () => {
    const current = token;
    saveToken(null);
    setToken(null);
    setUser(null);
    if (current) {
      try {
        await apiLogout(current);
      } catch {
        // Сессия на сервере истечёт сама, локально мы уже вышли.
      }
    }
  }, [token]);

  const value = useMemo(
    () => ({ user, token, login, register, logout }),
    [user, token, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
