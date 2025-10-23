import { InternalAxiosRequestConfig } from 'axios';
import qs from 'qs';

// Function to extract session_token from browser URL
export function extractSessionTokenFromBrowserURL(): string | null {
  if (typeof window !== 'undefined' && window.location && window.location.href) {
    const url = window.location.href;
    const urlParts = url.split('?');
    if (urlParts.length > 1) {
      const queryParams = qs.parse(urlParts[1]);

      // Extract session_token
      if (queryParams.session_token) {
        return queryParams.session_token as string;
      }
    }
  }
  return null;
}

// Function to configure Axios instance with session_token interceptor
export function sessionTokenInterceptor(config: InternalAxiosRequestConfig) {
  const sessionToken = extractSessionTokenFromBrowserURL();
  if (sessionToken) {
    // For methods with data (POST, PUT, PATCH), add session_token to the request body
    if (config.method && ['post', 'put', 'patch'].includes(config.method.toLowerCase())) {
      if (config.data) {
        if (config.data instanceof FormData) {
          config.data.append('session_token', sessionToken);
        } else if (typeof config.data === 'object') {
          config.data = {
            ...config.data,
            session_token: sessionToken,
          };
        }
      } else {
        // Initialize data if it's not set
        config.data = { session_token: sessionToken };
      }
    } else {
      // For GET/DELETE or other methods without a body, add session_token to params
      config.params = {
        ...config.params,
        session_token: sessionToken,
      };
    }
  }
  return config;
}
