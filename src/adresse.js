/**
 * Öffentliche Adresse der Seite. Cloudflare setzt CF_PAGES_URL auch in Production (auf die Adresse des einzelnen
 * Deployments), darum zählt sie nur in Vorschauen: Sonst zeigt der canonical-Link live auf pages.dev.
 */
export const LIVE_URL = 'https://nemo-adhd-helper.online';

export function siteUrl(env = process.env) {
  const vorschau = env.CF_PAGES === '1' && env.CF_PAGES_BRANCH !== 'main';
  return (vorschau && env.CF_PAGES_URL) || LIVE_URL;
}
