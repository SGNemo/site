/**
 * Angaben für Impressum und Datenschutz. Sie stehen nicht im Repo, der Build liest sie aus Umgebungsvariablen
 * (Cloudflare, Worker „site“, Build variables). Fehlt dort eine, bricht der Build von `main` ab, damit die Seite nie
 * mit leerem Impressum live geht. Lokal, in der CI und in Vorschauen steht stattdessen ein Hinweis.
 */
const PFLICHT = ['IMPRESSUM_NAME', 'IMPRESSUM_STREET', 'IMPRESSUM_POSTCODE_CITY'];

export function provider(env = process.env) {
  const fehlt = PFLICHT.filter((k) => !env[k]?.trim());
  if (fehlt.length && env.WORKERS_CI === '1' && env.WORKERS_CI_BRANCH === 'main')
    throw new Error(`Impressum unvollständig: ${fehlt.join(', ')} in Cloudflare unter Settings > Build > Build variables setzen (siehe README.md).`);
  const wert = (k) => env[k]?.trim() || '(nicht gesetzt)';
  return { name: wert('IMPRESSUM_NAME'), street: wert('IMPRESSUM_STREET'), postcodeCity: wert('IMPRESSUM_POSTCODE_CITY') };
}
