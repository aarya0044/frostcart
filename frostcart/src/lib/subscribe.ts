// Footer sign-up: sends the email to a Google Apps Script web app that appends it to a Google Sheet
// (see docs/email-sheet-setup.md). The Sheet can be opened or downloaded as Excel.
// If VITE_SUBSCRIBE_URL is not set (local dev), emails are kept in localStorage so the flow still works.

const URL = import.meta.env.VITE_SUBSCRIBE_URL as string | undefined;
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

export async function subscribe(email: string): Promise<boolean> {
  const e = email.trim().toLowerCase();
  if (!isEmail(e)) return false;
  if (!URL) {
    try {
      const k = 'frostcart:subscribers'; const list: string[] = JSON.parse(localStorage.getItem(k) ?? '[]');
      if (!list.includes(e)) localStorage.setItem(k, JSON.stringify([...list, e]));
    } catch { /* ignore */ }
    return true;
  }
  try {
    // text/plain + no-cors avoids a CORS preflight; Apps Script still receives the body.
    await fetch(URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ email: e, source: 'landing-footer' }) });
    return true;
  } catch { return false; }
}
