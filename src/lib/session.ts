import { cookies } from 'next/headers';

const SESSION_COOKIE = 'rh_session';
const SESSION_VALUE = 'authenticated';

export function getSession(): boolean {
  const cookieStore = cookies();
  return cookieStore.get(SESSION_COOKIE)?.value === SESSION_VALUE;
}

export function setSessionCookie(response: Response): Response {
  response.headers.set(
    'Set-Cookie',
    `${SESSION_COOKIE}=${SESSION_VALUE}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`
  );
  return response;
}

export function clearSessionCookie(response: Response): Response {
  response.headers.set(
    'Set-Cookie',
    `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
  );
  return response;
}
