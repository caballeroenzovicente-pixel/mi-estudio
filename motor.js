"use strict";
// Motor: análisis, voz, fotos, música y montaje. Todo corre en el teléfono.
const Motor = {};
(() => {
const PPS = 2.6;
const CONCEPTOS = [
  [/banc|cajero|transacci/i, "bank ATM"], [/bolsa|accion|burs[aá]til|mercado|cotiza/i, "stock exchange trading"],
  [/inflaci|precio|supermercado/i, "supermarket prices"], [/dinero|plata|billete|d[oó]lar|peso/i, "banknotes money"],
  [/inver/i, "stock market investor"], [/f[aá]brica|industria|producci/i, "factory production line"],
  [/chip|procesador|semiconductor|gpu/i, "microchip processor"], [/inteligencia artificial|\bIA\b|robot/i, "artificial intelligence computer"],
  [/servidor|datos|nube/i, "data center servers"], [/videojuego|juego/i, "video game computer"],
  [/empresa|compa[ñn][ií]a|negocio|corporaci/i, "corporate headquarters"], [/econom/i, "city financial district"],
  [/deuda|pr[eé]stamo|cr[eé]dito/i, "credit card"], [/ahorr/i, "piggy bank coins"], [/oro\b/i, "gold bars"],
  [/petr[oó]leo|energ[ií]a/i, "oil refinery"], [/casa|vivienda|inmobiliari/i, "houses real estate"],
  [/trabaj|empleo|sueldo/i, "office workers"], [/gobierno|estado|ley/i, "government building"],
  [/salud|m[eé]dic|hospital/i, "hospital doctors"], [/escuela|estudi|universidad|aprend/i, "university students"],
  [/tecnolog|software|digital/i, "technology"], [/cripto|bitcoin/i, "bitcoin"], [/guerra/i, "war history photograph"],
];
const VACIAS = new Set(("el la los las un una unos unas y o pero porque que de del en a al con sin por para como cuando donde si no sí es son fue era " +
  "su sus tu tus mi se lo le les me te nos más muy ya hoy este esta estos estas ese esa eso esto hay ser estar tiene además entonces así cada todo " +
  "toda todos cómo qué cuál quién cuánto nunca siempre también mientras aunque sobre entre hasta desde imaginá mirá sabías seguime después antes").split(" "));
const palabras = t => t.match(/\S+/g) || [];

function dividir(guion) {
  const res = [];
  for (const oracion of guion.trim().split(/(?<=[.!?…])\s+|\n+/)) {
    if (!oracion.trim()) continue;
    const partes = palabras(oracion).length > 18 ? oracion.trim().split(/(?<=[,;:])\s+/) : [oracion.trim()];
    let actual = "";
    for (const p of partes) {
      if (actual && palabras(actual + " " + p).length > 16) { res.push(actual); actual = p; }
      else actual = (actual + " " + p).trim();
    }
    res.push(actual);
  }
  return res;
}
function entidades(texto) {
  const M = "\\p{Lu}[\\p{L}\\d&.'-]*[\\p{L}\\d]", res = [];
  for (const m of texto.matchAll(new RegExp(`${M}(?:[ \\t]+(?:de[ \\t]+|del[ \\t]+)?${M})*`, "gu"))) {
    let partes = m[0].replace(/[.'-]+$/, "").split(/\s+/);
    const antes = texto.slice(0, m.index).trim(), inicio = !antes || /[.!?¿¡…]$/.test(antes) || /\n\s*$/.test(texto.slice(0, m.index));
    if (VACIAS.has(partes[0].toLowerCase())) partes = partes.slice(1);
    else if (inicio && partes.length === 1 && texto.split(partes[0]).length < 3) continue;
    const n = partes.join(" ");
    if (n && !VACIAS.has(n.toLowerCase())) res.push(n);
  }
  return res;
}
Motor.analizar = guion => {
  const todas = entidades(guion), cuenta = {};
  todas.forEach(e => cuenta[e] = (cuenta[e] || 0) + 1);
  const temas = Object.keys(cuenta).sort((a, b) => cuenta[b] - cuenta[a]), tema = temas[0] || "";
  const escenas = dividir(guion).map(texto => {
    const ent = entidades(texto)[0] || "";
    const concepto = CONCEPTOS.find(([r]) => r.test(texto))?.[1] || "";
    const claves = (texto.toLowerCase().match(/\p{L}{5,}/gu) || []).filter(w => !VACIAS.has(w)).sort((a, b) => b.length - a.length)[0] || "";
    // primero lo nombrado; si la escena no nombra a nadie, se mantiene el tema principal
    const busquedas = [ent, ent && concepto && `${ent} ${concepto}`, !ent && tema && concepto && `${tema} ${concepto}`, tema, concepto, claves];
    return { texto, busquedas: [...new Set(busquedas.filter(Boolean))], fotos: [] };
  });
  return { temas, escenas };
};
Motor.estimar = guion => palabras(guion).length / PPS;
Motor.sugerencias = (guion, dur) => {
  const a = [], e = dividir(guion), est = Motor.estimar(guion);
  if (!e.length) return a;
  if (est > dur * 1.15) a.push(`Tu guion dura unos ${Math.round(est)} s y elegiste ${dur} s. No se recorta: el video saldrá más largo.`);
  if (est < dur * 0.85) a.push(`Tu guion dura unos ${Math.round(est)} s y elegiste ${dur} s. El video saldrá más corto.`);
  if (palabras(e[0]).length > 8) a.push("Gancho: probá que la primera frase tenga menos de 8 palabras.");
  if (!/[¿?\d]/.test(e[0])) a.push("Gancho: una pregunta o una cifra al inicio suele retener más.");
  if (!/\?|coment|segu[ií]|compart|guard/i.test(e.at(-1))) a.push("Cierre: una pregunta final ayuda a generar comentarios.");
  return a;
};

// ---------- Voz: Piper (código abierto) en el navegador ----------
const HF = "https://huggingface.co/rhasspy/piper-voices/resolve/main/es/";
Motor.VOCES = {
  daniela: ["Daniela · argentina, femenina (~110 MB)", "es_AR/daniela/high/es_AR-daniela-high"],
  ald: ["Ald · mexicana, masculina (~60 MB)", "es_MX/ald/medium/es_MX-ald-medium"],
  claude: ["Claude · mexicana, femenina (~60 MB)", "es_MX/claude/high/es_MX-claude-high"],
};
const ORT = "https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/";
const PIPER = "https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize";
const script = src => new Promise((ok, mal) => {
  if (document.querySelector(`script[src="${src}"]`)) return ok();
  const s = Object.assign(document.createElement("script"), { src, onload: ok, onerror: () => { s.remove(); mal(new Error("No pude descargar el motor de voz. Revisá internet.")); } });
  document.head.append(s);
});
async function bajar(url, aviso) {
  let cache; try { cache = await caches.open("voces"); const h = await cache.match(url); if (h) return await h.arrayBuffer(); } catch {}
  const r = await fetch(url);
  if (!r.ok) throw new Error("No pude descargar la voz (" + r.status + ").");
  const total = +r.headers.get("content-length") || 0, lector = r.body.getReader(), partes = [];
  let n = 0;
  for (;;) { const { done, value } = await lector.read(); if (done) break; partes.push(value); n += value.length; aviso?.(`Descargando voz (solo la primera vez): ${total ? Math.round(n / total * 100) + "%" : Math.round(n / 1e6) + " MB"}`); }
  const blob = new Blob(partes);
  try { await cache.put(url, new Response(blob)); } catch {}
  return blob.arrayBuffer();
}
let cargada = {};
async function cargarVoz(id, aviso) {
  if (cargada.id === id) return cargada;
  await script(ORT + "ort.min.js"); await script(PIPER + ".js");
  const url = HF + Motor.VOCES[id][1] + ".onnx";
  const cfg = JSON.parse(new TextDecoder().decode(await bajar(url + ".json")));
  const modelo = await bajar(url, aviso);
  ort.env.wasm.wasmPaths = ORT; ort.env.wasm.numThreads = 1;
  await cargada.sesion?.release?.();
  cargada = { id, cfg, sesion: await ort.InferenceSession.create(modelo) };
  return cargada;
}
async function fonemas(texto, idioma) {
  let ok, mal; const salida = new Promise((a, b) => { ok = a; mal = b; });
  const m = await createPiperPhonemize({
    print: d => ok(JSON.parse(d).phoneme_ids), printErr: d => mal(new Error(d)),
    locateFile: u => u.endsWith(".wasm") ? PIPER + ".wasm" : u.endsWith(".data") ? PIPER + ".data" : u,
  });
  m.callMain(["-l", idioma, "--input", JSON.stringify([{ text: texto }]), "--espeak_data", "/espeak-ng-data"]);
  return salida;
}
// devuelve {datos: Float32Array, hz}
Motor.voz = async (texto, id, velocidad, aviso) => {
  const v = await cargarVoz(id, aviso), ids = await fonemas(texto.trim(), v.cfg.espeak.voice), inf = v.cfg.inference;
  const feeds = {
    input: new ort.Tensor("int64", ids, [1, ids.length]), input_lengths: new ort.Tensor("int64", [ids.length]),
    scales: new ort.Tensor("float32", [inf.noise_scale, inf.length_scale / velocidad, inf.noise_w]),
  };
  if (Object.keys(v.cfg.speaker_id_map || {}).length) feeds.sid = new ort.Tensor("int64", [0]);
  const { output } = await v.sesion.run(feeds);
  return { datos: Float32Array.from(output.data), hz: v.cfg.audio.sample_rate };
};

// ---------- Fotos: Wikimedia Commons y Openverse (sin clave) ----------
const MALAS = /logo|signature|firma|flag|bandera|\bmap\b|mapa|diagram|icon|coat of arms|\.svg|\.gif|\.tiff?|\.pdf/i;
const limpio = h => (h || "").replace(/<[^>]+>/g, "").trim();
async function commons(q) {
  const p = new URLSearchParams({ action: "query", format: "json", origin: "*", generator: "search", gsrnamespace: 6, gsrlimit: 20,
    gsrsearch: q + " filetype:bitmap", prop: "imageinfo", iiprop: "url|size|extmetadata", iiurlwidth: 1920 });
  const d = await (await fetch("https://commons.wikimedia.org/w/api.php?" + p)).json();
  return Object.values(d.query?.pages || {}).sort((a, b) => a.index - b.index)
    .filter(x => !MALAS.test(x.title) && x.imageinfo[0].width >= 900 && x.imageinfo[0].height >= 600)
    .map(x => { const i = x.imageinfo[0], m = i.extmetadata || {}; return { id: "w" + x.pageid, url: i.thumburl, mini: i.thumburl,
      credito: `${limpio(m.Artist?.value) || "autor desconocido"} (${m.LicenseShortName?.value || "ver licencia"}) · ${i.descriptionurl}` }; });
}
async function openverse(q) {
  const p = new URLSearchParams({ q, page_size: 15, license: "cc0,pdm,by,by-sa", mature: "false" });
  const r = await fetch("https://api.openverse.org/v1/images/?" + p);
  if (!r.ok) return [];
  return (await r.json()).results.filter(x => x.width >= 900 && !MALAS.test(x.title || "")).map(x => (
    { id: "o" + x.id, url: x.url, mini: x.thumbnail, credito: `${x.creator || "autor desconocido"} (CC ${x.license}) · ${x.foreign_landing_url}` }));
}
Motor.buscar = async q => {
  const r = await Promise.allSettled([commons(q), openverse(q)]);
  if (r.every(x => x.status === "rejected")) throw new Error("No pude buscar fotos. Revisá internet.");
  return r.flatMap(x => x.value || []);
};
Motor.imagen = url => new Promise((ok, mal) => {
  const i = new Image(); i.crossOrigin = "anonymous";
  const t = setTimeout(() => mal(new Error("lenta")), 20000);
  i.onload = () => { clearTimeout(t); ok(i); }; i.onerror = () => { clearTimeout(t); mal(new Error("no carga")); }; i.src = url;
});

// ---------- Música original generada en el momento (sin derechos de terceros) ----------
Motor.MUSICAS = { auto: "Automática según estilo", cine: "Cinematográfica", empresa: "Corporativa", ritmo: "Dinámica", no: "Sin música" };
Motor.musica = async (tipo, seg) => {
  const hz = 22050, c = new OfflineAudioContext(1, Math.ceil(seg * hz), hz);
  const nota = (f, t, d, vol, forma) => {
    const o = c.createOscillator(), g = c.createGain(); o.type = forma; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.3, d / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + d);
  };
  const acordes = tipo === "empresa" ? [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]] : [[220, 262, 330], [175, 220, 262], [131, 165, 196], [196, 247, 294]];
  const comp = { cine: 4, empresa: 2.4, ritmo: 2 }[tipo];
  for (let t = 0, i = 0; t < seg; t += comp, i++) {
    const a = acordes[i % 4];
    a.forEach(f => nota(f, t, comp, 0.12, "triangle")); nota(a[0] / 2, t, comp, 0.2, "sine");
    if (tipo !== "cine") for (let k = 0; k < 8; k++) nota(a[k % 3] * 2, t + k * comp / 8, comp / 9, 0.07, "sine");
    if (tipo === "ritmo") for (let k = 0; k < 4; k++) nota(60, t + k * comp / 4, 0.18, 0.5, "sine");
  }
  return c.startRendering();
};

// ---------- Montaje ----------
const W = 1080, H = 1920;
Motor.ESTILOS = {
  documental: ["Documental", "#f5c83c", "rgba(60,35,0,.14)", "cine"], financiero: ["Económico y financiero", "#4ae07f", "rgba(0,30,20,.16)", "empresa"],
  empresarial: ["Empresarial", "#4ab5f5", "rgba(0,20,50,.14)", "empresa"], noticias: ["Noticias", "#ff4d4d", "rgba(0,0,30,.10)", "ritmo"],
  educativo: ["Educativo", "#ffd530", "rgba(255,255,255,.04)", "empresa"], viral: ["Dinámico y viral", "#fff000", "rgba(40,0,40,.08)", "ritmo"],
  minimalista: ["Minimalista", "#ffffff", "rgba(0,0,0,.18)", "cine"],
};
function foto(g, img, p, n, alfa, dx) {
  g.save(); g.globalAlpha = alfa; g.translate(dx, 0);
  const z = n % 2 ? 1.16 - 0.14 * p : 1.02 + 0.14 * p;
  const k = Math.max(W / img.width, H / img.height) * z, w = img.width * k, h = img.height * k;
  const paneo = [0.5, 0.3 + 0.4 * p, 0.7 - 0.4 * p][n % 3];
  g.drawImage(img, (W - w) * paneo, (H - h) / 2, w, h); g.restore();
}
function subtitulo(g, escena, t, color) {
  const ws = palabras(escena.texto), pesos = ws.map(w => w.length + 2 + (/[.,;:?!]$/.test(w) ? 4 : 0)), total = pesos.reduce((a, b) => a + b, 0);
  let x = Math.max(0, Math.min(0.999, t / escena.hablado)) * total, k = 0;
  while (k < ws.length - 1 && x >= pesos[k]) x -= pesos[k++];
  const ini = k - k % 3, grupo = ws.slice(ini, ini + 3);
  g.font = "800 84px -apple-system, system-ui, sans-serif"; g.lineJoin = "round"; g.lineWidth = 14; g.strokeStyle = "#0b0b0b"; g.textBaseline = "alphabetic"; g.textAlign = "left";
  const lineas = [[]]; let ancho = 0;
  grupo.forEach((w, j) => {
    const a = g.measureText(w + " ").width;
    if (ancho && ancho + a > W - 260) { lineas.push([]); ancho = 0; }
    lineas.at(-1).push([w, ini + j, a]); ancho += a;
  });
  let y = 1380 - (lineas.length - 1) * 52; // zona libre de los botones de TikTok y Reels
  for (const l of lineas) {
    let px = (W - l.reduce((s, p) => s + p[2], 0)) / 2;
    for (const [w, i, a] of l) {
      g.fillStyle = i === k || /\d/.test(w) ? color : "#fff";
      g.strokeText(w, px, y, W - 160); g.fillText(w, px, y, W - 160); px += a;
    }
    y += 104;
  }
}
Motor.dibujar = (g, plan, t, estilo) => {
  const [, color, tinte] = Motor.ESTILOS[estilo];
  let n = plan.tomas.findIndex(s => t < s.fin); if (n < 0) n = plan.tomas.length - 1;
  const s = plan.tomas[n], p = Math.max(0, Math.min(1, (t - s.ini) / (s.fin - s.ini)));
  g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H);
  const mezcla = n ? Math.min(1, (t - s.ini) / 0.35) : 1;
  if (mezcla < 1) foto(g, plan.tomas[n - 1].img, 1, n - 1, 1, 0);
  foto(g, s.img, p, n, mezcla, ["viral", "noticias"].includes(estilo) ? (1 - mezcla) * 180 : 0);
  g.fillStyle = tinte; g.fillRect(0, 0, W, H);
  const sombra = g.createLinearGradient(0, 900, 0, H); sombra.addColorStop(0, "rgba(0,0,0,0)"); sombra.addColorStop(1, "rgba(0,0,0,.65)");
  g.fillStyle = sombra; g.fillRect(0, 900, W, 1020);
  const e = plan.escenas.findLast(e => e.ini <= t) || plan.escenas[0];
  subtitulo(g, e, t - e.ini, color);
};
Motor.grabar = async ({ canvas, ac, plan, voces, musica, estilo, avance }) => {
  if (!window.MediaRecorder || !canvas.captureStream) throw new Error("Este navegador no puede grabar video. Actualizá iOS y usá Safari.");
  const g = canvas.getContext("2d"), dest = ac.createMediaStreamDestination(), fuentes = [];
  const sonar = (buf, cuando, vol, rate = 1, loop = false) => {
    const n = ac.createBufferSource(), gn = ac.createGain(); n.buffer = buf; n.playbackRate.value = rate; n.loop = loop; gn.gain.value = vol;
    n.connect(gn).connect(dest); n.start(cuando); fuentes.push(n);
  };
  const soplo = ac.createBuffer(1, Math.round(ac.sampleRate * 0.25), ac.sampleRate), d = soplo.getChannelData(0);
  let suave = 0; for (let i = 0; i < d.length; i++) { suave += 0.12 * (Math.random() * 2 - 1 - suave); d[i] = suave * Math.sin(Math.PI * i / d.length); }
  Motor.dibujar(g, plan, 0, estilo);
  await ac.resume();
  if (ac.state !== "running") throw new Error("iOS pausó el audio. Tocá Generar otra vez.");
  const stream = canvas.captureStream(30); stream.addTrack(dest.stream.getAudioTracks()[0]);
  const tipo = ["video/mp4;codecs=avc1.640028,mp4a.40.2", "video/mp4", "video/webm"].find(t => MediaRecorder.isTypeSupported(t));
  const rec = new MediaRecorder(stream, { mimeType: tipo, videoBitsPerSecond: 8e6, audioBitsPerSecond: 160000 }), partes = [];
  rec.ondataavailable = e => e.data.size && partes.push(e.data);
  const fin = new Promise((ok, mal) => { rec.onstop = ok; rec.onerror = () => mal(new Error("Falló la grabación.")); });
  let oculto = false; const ocultar = () => oculto ||= document.hidden;
  document.addEventListener("visibilitychange", ocultar);
  try {
    rec.start(1000);
    const t0 = ac.currentTime + 0.05;
    plan.escenas.forEach((e, i) => { sonar(voces[i], t0 + e.ini, 1, e.tono); if (i) sonar(soplo, t0 + e.ini - 0.12, 0.25); });
    if (musica) sonar(musica, t0, 0.22, 1, true);
    await new Promise(ok => (function paso() {
      const t = ac.currentTime - t0;
      if (t >= plan.total || oculto) return ok();
      Motor.dibujar(g, plan, Math.max(0, t), estilo); avance(Math.max(0, t) / plan.total); requestAnimationFrame(paso);
    })());
    rec.stop(); await fin;
  } finally {
    fuentes.forEach(f => f.stop()); stream.getTracks().forEach(t => t.stop()); document.removeEventListener("visibilitychange", ocultar);
  }
  if (oculto) throw new Error("La grabación se cortó porque saliste de la app. Tocá Generar otra vez.");
  return new Blob(partes, { type: rec.mimeType || tipo });
};
})();
