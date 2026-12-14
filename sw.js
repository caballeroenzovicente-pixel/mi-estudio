// App: primero la red, con copia sin conexión. Motor de voz (versiones fijas): primero la copia.
const APP = ["./", "index.html", "app.js", "motor.js", "manifest.json", "icono-180.png"];
self.addEventListener("install", e => e.waitUntil(caches.open("app").then(c => c.addAll(APP)).then(() => self.skipWaiting())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url), fijo = u.host === "cdnjs.cloudflare.com" || u.host === "cdn.jsdelivr.net";
  if (e.request.method !== "GET" || (!fijo && u.origin !== location.origin)) return;
  e.respondWith((async () => {
    const c = await caches.open("app");
    if (fijo) { const h = await c.match(e.request); if (h) return h; }
    try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }
    catch (x) { const h = await c.match(e.request); if (h) return h; throw x; }
  })());
});
