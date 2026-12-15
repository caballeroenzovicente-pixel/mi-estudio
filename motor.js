"use strict";
// Motor: análisis, voz, fotos, música y montaje. Todo corre en el teléfono.
const Motor = {};
(() => {
const PPS = 2.6;
// [rótulo, palabras del guion (sin tildes), búsquedas concretas, términos que la foto DEBE tener, ¿combinar con la marca?]
const TEMAS = [
  ["préstamo", /\b(prestamos?|creditos?|hipotecas?|financiacion|prestan?)\b/, ["bank loan application", "loan agreement signing", "mortgage contract", "bank counter customer"], "loan|mortgage|credit|bank|prestamo"],
  ["deuda", /\b(deudas?|debe[ns]?|cuotas?|tarjetas?|morosidad)\b/, ["credit card payment", "unpaid bills debt", "credit cards"], "debt|bill|credit card|invoice"],
  ["interés", /\b(interes|intereses|tasas?)\b/, ["bank interest rates", "calculator financial documents"], "interest|rate|bank|calculator"],
  ["inflación", /\b(inflacion|precios?|encarece\w*|poder adquisitivo|cuesta mas|mas caro\w*)\b/, ["supermarket price tags", "grocery store prices", "supermarket shopping cart", "inflation banknotes"], "price|supermarket|grocery|inflation"],
  ["inversiones", /\b(invertir|invierte\w*|inversion\w*|inversor\w*|acciones|accion|bolsa|bursatil\w*|cotiza\w*|dividendos?|mercados?)\b/, ["stock market chart", "stock exchange traders", "stock ticker board", "investor analyzing charts"], "stock|exchange|trading|trader|market chart|investor|ticker|nasdaq"],
  ["crisis", /\b(crisis|crac\w*|derrumbe|desplom\w+|quiebra\w*|recesion|burbuja)\b/, ["stock market crash", "great depression bank run", "financial crisis protest"], "crash|crisis|depression|bank run|bankrupt|recession"],
  ["vivienda", /\b(casas?|viviendas?|departamentos?|inmueble\w*|inmobiliari\w+|alquiler\w*|propiedad(es)?)\b/, ["house for sale sign", "residential houses", "apartment building", "house keys handover"], "house|home|apartment|residential|real estate|property"],
  ["banco", /\b(bancos?|bancari\w+|cajeros?|transferencias?|transaccion\w*)\b/, ["bank building", "ATM cash machine", "bank branch interior"], "bank|atm|cash machine"],
  ["ahorro", /\b(ahorr\w+|alcancia)\b/, ["piggy bank coins", "saving money jar"], "piggy|saving|coin|jar"],
  ["dinero", /\b(dinero|plata|billetes?|dolar(es)?|pesos?|euros?|millones|millonari\w+|fortuna|riqueza)\b/, ["banknotes cash", "dollar bills", "counting money hands"], "money|banknote|dollar|cash|currency|coin"],
  ["impuestos", /\b(impuestos?|fisco|tributo\w*)\b/, ["tax forms calculator", "tax return document"], "tax"],
  ["salario", /\b(sueldos?|salarios?|empleos?|empleados?|trabaj\w+|desempleo)\b/, ["office workers computers", "employees at work", "job interview"], "worker|employee|office|job|labor", true],
  ["chips", /\b(chips?|procesador\w*|semiconductor\w*|gpu|placas? de video)\b/, ["graphics card", "microchip processor", "semiconductor wafer"], "chip|processor|gpu|graphics|semiconductor|wafer", true],
  ["inteligencia artificial", /\b(inteligencia artificial|ia|robots?|algoritmos?|chatbots?)\b/, ["artificial intelligence computer", "humanoid robot", "neural network server"], "artificial intelligence|robot|neural|machine learning", true],
  ["centros de datos", /\b(servidor\w*|centros? de datos|la nube)\b/, ["data center servers", "server racks"], "server|data cent", true],
  ["videojuegos", /\b(videojuegos?|juegos?|gamers?|consolas?)\b/, ["video game player computer", "gaming computer setup"], "game|gaming|console", true],
  ["fábrica", /\b(fabrica\w*|industria\w*|produccion|produce\w*|manufactur\w+)\b/, ["factory production line", "industrial assembly workers"], "factory|production|assembly|industr|manufactur", true],
  ["empresa", /\b(empresas?|compania\w*|negocios?|corporacion\w*|oficinas?|socios?|fundad\w+|fundo)\b/, ["corporate headquarters building", "business team meeting office"], "office|headquarters|meeting|company|business|corporat", true],
  ["clientes", /\b(clientes?|consumidor\w*|ventas?|vende\w*|compras?|tienda\w*)\b/, ["customers shopping store", "retail store checkout"], "customer|shopping|store|retail|shop", true],
  ["oro", /\boro\b/, ["gold bars bullion", "gold coins"], "gold|bullion"],
  ["petróleo y energía", /\b(petroleo|energia|nafta|gas|electricidad)\b/, ["oil refinery", "oil pump jack", "power plant"], "oil|refinery|energy|power|gas|petrol"],
  ["criptomonedas", /\b(cripto\w*|bitcoin|blockchain)\b/, ["bitcoin coin", "cryptocurrency mining"], "bitcoin|crypto|blockchain"],
  ["gobierno", /\b(gobiernos?|estado|leyes|ley|congreso|presidente|regulacion\w*)\b/, ["government building parliament", "congress chamber"], "government|parliament|congress|capitol|president"],
  ["economía", /\b(economia|economic\w+|pbi)\b/, ["city financial district", "economic chart graph"], "financial district|econom|skyline|chart"],
  ["internet y tecnología", /\b(internet|celular\w*|telefonos?|aplicacion\w*|software|tecnolog\w+|computadora\w*|digital\w*)\b/, ["smartphone in hand", "laptop computer work"], "smartphone|phone|laptop|computer|software|internet", true],
  ["salud", /\b(salud|medic\w+|hospital\w*|enfermedad\w*)\b/, ["hospital doctors", "doctor with patient"], "hospital|doctor|medical|patient|health"],
  ["educación", /\b(escuelas?|estudi\w+|universidad\w*|aprend\w+|educacion)\b/, ["university students classroom", "person studying books"], "student|school|university|classroom|study"],
  ["autos", /\b(autos?|vehiculos?|automovil\w*)\b/, ["car factory assembly", "cars traffic"], "car|vehicle|automobile", true],
  ["comercio mundial", /\b(exporta\w*|importa\w*|comercio|barcos?|aduana\w*)\b/, ["container ship port", "cargo containers"], "container|cargo|ship|port"],
  ["guerra", /\bguerras?\b/, ["war history photograph", "soldiers historical"], "war|soldier|army"],
];
const sin = s => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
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
const terminos = e => sin(e).split(/\s+/).filter(w => w.length > 2 && !["del", "las", "los"].includes(w));
function armar(ent, t, tema) {
  const b = [];
  if (ent) {
    if (t) b.push({ q: `${ent} ${t[2][0]}`, todas: terminos(ent) });
    b.push({ q: ent, todas: terminos(ent) });
  }
  if (t) {
    if (!ent && t[4] && tema) b.push({ q: `${tema} ${t[2][0]}`, todas: terminos(tema) });
    t[2].forEach(q => b.push({ q, alguna: t[3] }));
  }
  return b;
}
// corta cada escena donde cambia el tema, para que la imagen cambie cuando cambia lo que se dice
function segmentar(texto, tema, previo) {
  const ws = palabras(texto), limpias = ws.map(w => sin(w).replace(/[^a-z0-9]/g, "")), linea = limpias.join(" ");
  const posicion = i => linea.slice(0, i).split(" ").length - 1, golpes = [];
  for (const t of TEMAS) for (const m of linea.matchAll(new RegExp(t[1].source, "g"))) golpes.push({ i: posicion(m.index), t });
  for (const ent of new Set(entidades(texto))) {
    const i = limpias.indexOf(sin(ent).split(/\s+/)[0].replace(/[^a-z0-9]/g, ""));
    if (i >= 0) golpes.push({ i, ent });
  }
  golpes.sort((a, b) => a.i - b.i || (a.ent ? -1 : 1));
  const grupos = [];
  for (const g of golpes) {
    const u = grupos.at(-1);
    if (u && g.i - u.ultimo <= 2 && !(u.t && g.t && u.t !== g.t)) { u.t ||= g.t; u.ent ||= g.ent; u.ultimo = g.i; continue; }
    if (u && !g.ent && g.t === u.t) continue;
    grupos.push({ i: g.i, ultimo: g.i, t: g.t, ent: g.ent });
  }
  const res = grupos.map((g, n) => {
    let desde = n ? g.i : 0;
    while (n && desde > grupos[n - 1].ultimo + 1 && g.i - desde < 2 && VACIAS.has(ws[desde - 1].toLowerCase())) desde--;
    return { desde, rotulo: [g.ent, g.t?.[0]].filter(Boolean).join(" · "), busquedas: armar(g.ent, g.t, tema), fotos: [] };
  });
  if (res.length) return res;
  // sin concepto nuevo: se sigue con lo que se venía contando
  if (previo) return [{ desde: 0, rotulo: previo.rotulo, busquedas: previo.busquedas, fotos: [] }];
  if (tema) return [{ desde: 0, rotulo: tema, busquedas: armar(tema), fotos: [] }];
  const clave = (sin(texto).match(/[a-z]{5,}/g) || []).filter(w => !VACIAS.has(w)).sort((a, b) => b.length - a.length)[0] || "documentary";
  return [{ desde: 0, rotulo: clave, busquedas: [{ q: clave, alguna: clave }], fotos: [] }];
}
Motor.analizar = guion => {
  const cuenta = {};
  entidades(guion).forEach(e => cuenta[e] = (cuenta[e] || 0) + 1);
  const temas = Object.keys(cuenta).sort((a, b) => cuenta[b] - cuenta[a]), tema = temas[0] || "";
  let previo = null;
  const escenas = dividir(guion).map(texto => {
    const partes = segmentar(texto, tema, previo); previo = partes.at(-1);
    return { texto, partes };
  });
  return { temas, escenas };
};
// mismo reparto del tiempo para subtítulos e imágenes
const pesos = ws => ws.map(w => w.length + 2 + (/[.,;:?!]$/.test(w) ? 4 : 0));
Motor.fraccion = (texto, palabra) => { const p = pesos(palabras(texto)), suma = a => a.reduce((x, y) => x + y, 0); return suma(p.slice(0, palabra)) / suma(p); };
// deja solo las fotos que muestran lo pedido, las mejores primero
Motor.elegir = (fotos, b) => fotos.map(f => {
  const t = sin(f.texto || "");
  const sirve = b.todas ? b.todas.every(w => t.includes(w)) : new RegExp(`\\b(${b.alguna})`).test(t);
  return { f, puntos: sirve ? 1 + sin(b.q).split(" ").filter(w => t.includes(w)).length : 0 };
}).filter(x => x.puntos).sort((a, b) => b.puntos - a.puntos).map(x => x.f);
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
  ald: ["Ald · hombre, México (~60 MB)", "es_MX/ald/medium/es_MX-ald-medium"],
  dave: ["Dave · hombre, España (~60 MB)", "es_ES/davefx/medium/es_ES-davefx-medium"],
  sharvard: ["Sharvard · hombre, España (~75 MB)", "es_ES/sharvard/medium/es_ES-sharvard-medium", 0],
  daniela: ["Daniela · mujer, Argentina (~110 MB)", "es_AR/daniela/high/es_AR-daniela-high"],
};
// ecualización de narrador: más cuerpo en graves, claridad y volumen parejo
Motor.cadena = (ac, destino) => {
  const filtro = (type, frequency, gain) => { const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = frequency; f.gain.value = gain; return f; };
  const graves = filtro("lowshelf", 180, 4), claridad = filtro("peaking", 3000, 2), comp = ac.createDynamicsCompressor();
  comp.threshold.value = -20; comp.ratio.value = 3;
  graves.connect(claridad).connect(comp).connect(destino);
  return graves;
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
  const v = await cargarVoz(id, aviso), ids = await fonemas(texto.trim(), "es-419"), inf = v.cfg.inference;
  const feeds = {
    input: new ort.Tensor("int64", ids, [1, ids.length]), input_lengths: new ort.Tensor("int64", [ids.length]),
    scales: new ort.Tensor("float32", [inf.noise_scale, inf.length_scale / velocidad, inf.noise_w]),
  };
  if (Object.keys(v.cfg.speaker_id_map || {}).length) feeds.sid = new ort.Tensor("int64", [Motor.VOCES[id][2] || 0]);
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
    .map(x => { const i = x.imageinfo[0], m = i.extmetadata || {}; return { id: "w" + x.pageid, url: i.thumburl, mini: i.thumburl, texto: [x.title, m.ObjectName?.value, limpio(m.ImageDescription?.value), m.Categories?.value].join(" "),
      credito: `${limpio(m.Artist?.value) || "autor desconocido"} (${m.LicenseShortName?.value || "ver licencia"}) · ${i.descriptionurl}` }; });
}
async function openverse(q) {
  const p = new URLSearchParams({ q, page_size: 15, license: "cc0,pdm,by,by-sa", mature: "false" });
  const r = await fetch("https://api.openverse.org/v1/images/?" + p);
  if (!r.ok) return [];
  return (await r.json()).results.filter(x => x.width >= 900 && !MALAS.test(x.title || "")).map(x => (
    { id: "o" + x.id, url: x.url, mini: x.thumbnail, texto: [x.title, ...(x.tags || []).map(t => t.name)].join(" "), credito: `${x.creator || "autor desconocido"} (CC ${x.license}) · ${x.foreign_landing_url}` }));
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
  const ws = palabras(escena.texto), ps = pesos(ws), total = ps.reduce((a, b) => a + b, 0);
  let x = Math.max(0, Math.min(0.999, t / escena.hablado)) * total, k = 0;
  while (k < ws.length - 1 && x >= ps[k]) x -= ps[k++];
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
  const narrador = Motor.cadena(ac, dest);
  const sonar = (buf, cuando, vol, rate = 1, loop = false, salida = dest) => {
    const n = ac.createBufferSource(), gn = ac.createGain(); n.buffer = buf; n.playbackRate.value = rate; n.loop = loop; gn.gain.value = vol;
    n.connect(gn).connect(salida); n.start(cuando); fuentes.push(n);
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
    plan.escenas.forEach((e, i) => { sonar(voces[i], t0 + e.ini, 1, e.tono, false, narrador); if (i) sonar(soplo, t0 + e.ini - 0.12, 0.25); });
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
