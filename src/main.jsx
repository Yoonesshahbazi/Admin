import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { initSentry } from './utils/sentry';

/** Old Admin builds sent `Authorization: Token` (empty). Production API then 401s login. */
const nativeFetch = window.fetch.bind(window);
window.fetch = (input, init = {}) => {
  const headers = new Headers(init.headers || {});
  if (input instanceof Request) {
    input.headers.forEach((value, key) => {
      if (!headers.has(key)) headers.set(key, value);
    });
  }
  headers.delete('Authorization');
  return nativeFetch(input, { ...init, headers, credentials: init.credentials || 'include' });
};

initSentry('coremega-admin');

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
