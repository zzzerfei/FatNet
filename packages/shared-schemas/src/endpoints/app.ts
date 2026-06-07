import { AUTH } from './auth';

export const APP_URLS = {
  webLogin: `http://localhost:5173${AUTH.login}`,
  webHome: 'http://localhost:5173',
} as const;
