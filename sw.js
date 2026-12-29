/*
 * Service worker : permet de jouer sans réseau.
 * Le réseau passe toujours en premier, pour avoir la dernière version ; la copie gardée sur le téléphone
 * ne sert que s'il ne répond pas. Rien à modifier ici quand on ajoute un fichier à l'appli.
 */
const CACHE = '10000';
const PAGE = './';
const PATIENCE = 3000; // ms : au-delà, un réseau trop lent est remplacé par la copie

/* Fichiers de l'appli cités dans index.html (les adresses complètes, comme celles des polices, sont ignorées). */
function listFiles(html) {
  return Array.from(html.matchAll(/(?:src|href)="([^":#]+)"/g), ([, path]) => path);
}

/* À la première visite, copie toute l'appli. */
async function saveApp() {
  const cache = await caches.open(CACHE);
  const page = await fetch(PAGE, { cache: 'no-cache' });
  if (!page.ok) throw new Error(`Page indisponible (${page.status})`);
  const files = listFiles(await page.clone().text());
  await cache.addAll(files.map((path) => new Request(path, { cache: 'no-cache' })));
  await cache.put(PAGE, page);
}

/* L'appli n'a qu'une page : « / », « /index.html » et « /?dev=1 » partagent la même copie. */
function isAppPage(request) {
  const { pathname } = new URL(request.url);
  const root = new URL(PAGE, self.location).pathname;
  return request.mode === 'navigate' && [root, `${root}index.html`].includes(pathname);
}

async function fetchAndSave(request, key, cache) {
  const isOurs = new URL(request.url).origin === self.location.origin;
  // no-cache : demande au serveur si le fichier a changé, au lieu de se fier au cache du navigateur
  const response = await fetch(request, isOurs ? { cache: 'no-cache' } : {});
  const isUsable = response.ok || response.type === 'opaque'; // opaque : feuille de style des polices Google
  if (isUsable) await cache.put(key, response.clone());
  return { response, isUsable };
}

function giveUpAfter(delay) {
  return new Promise((_, reject) => { setTimeout(() => reject(new Error('Réseau trop lent')), delay); });
}

async function answer(event) {
  const { request } = event;
  const key = isAppPage(request) ? PAGE : request;
  const cache = await caches.open(CACHE);
  const network = fetchAndSave(request, key, cache);
  event.waitUntil(network.catch(() => {})); // même trop lente, la réponse mettra la copie à jour

  const copy = await cache.match(key);
  if (!copy) return (await network).response;
  try {
    const { response, isUsable } = await Promise.race([network, giveUpAfter(PATIENCE)]);
    return isUsable ? response : copy;
  } catch {
    return copy;
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(saveApp());
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  if (event.request.method === 'GET' && event.request.url.startsWith('http')) event.respondWith(answer(event));
});
