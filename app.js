"use strict";
const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...h) => { const e = Object.assign(document.createElement(tag), props); e.append(...h); return e; };
const DURACIONES = [30, 45, 60, 75, 90];
let P = null, ocupado = false, urlVideo = "";

// proyectos en el propio iPhone (IndexedDB)
const base = new Promise((ok, mal) => { const r = indexedDB.open("estudio", 1); r.onupgradeneeded = () => r.result.createObjectStore("p", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
const tx = async (modo, f) => { const db = await base; return new Promise((ok, mal) => { const t = db.transaction("p", modo), r = f(t.objectStore("p")); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => mal(t.error); }); };
const guardar = () => tx("readwrite", s => s.put(P)).catch(() => msg("No pude guardar el proyecto: poco espacio en el iPhone."));

const msg = t => { $("#msg").textContent = t || ""; $("#msg").hidden = !t; };
function ver(id) {
  document.querySelectorAll("section").forEach(s => s.hidden = s.id !== id); msg("");
  $("#volver").hidden = id === "inicio" || id === "progreso"; $("#config").hidden = id === "progreso"; scrollTo(0, 0);
}
async function inicio() {
  ver("inicio");
  const todos = (await tx("readonly", s => s.getAll())).sort((a, b) => b.creado - a.creado);
  for (const [id, lista, vacio] of [["#terminados", todos.filter(p => p.video), "Todavía no hay videos terminados."], ["#borradores", todos.filter(p => !p.video), "No hay proyectos en proceso."]]) {
    const c = $(id); c.textContent = "";
    if (!lista.length) c.append(el("p", { className: "suave", textContent: vacio }));
    for (const p of lista) c.append(el("div", { className: "item" },
      el("button", { className: "abrir", textContent: p.titulo, onclick: () => { P = p; p.video ? resultado() : paso2(); } }),
      el("button", { textContent: "Borrar", onclick: async ev => { if (ev.target.textContent === "Borrar") return void (ev.target.textContent = "¿Seguro?"); await tx("readwrite", s => s.delete(p.id)); inicio(); } })));
  }
}
function chips(caja, opciones, valor, alElegir) {
  caja.textContent = "";
  for (const [k, t] of opciones) caja.append(el("button", { textContent: t, className: String(k) === String(valor) ? "chip on" : "chip",
    onclick: () => { alElegir(k); chips(caja, opciones, k, alElegir); } }));
}
function nuevo() {
  P = { id: Date.now().toString(36), creado: Date.now(), titulo: "Sin título", guion: "", dur: 60, voz: "sharvard", estilo: "documental", musica: "auto", ritmo: 1, tono: 1, expr: 1, escenas: [] };
  paso1();
}
function paso1() {
  ver("p1");
  chips($("#duraciones"), DURACIONES.map(d => [d, d + " s"]), P.dur, d => { P.dur = d; $("#otra").value = d; });
  $("#otra").value = P.dur;
}
function avisar() {
  P.guion = $("#guion").value;
  const a = $("#avisos"); a.textContent = "";
  if (P.guion.trim()) a.append(el("p", { textContent: `${P.guion.trim().split(/\s+/).length} palabras · unos ${Math.round(Motor.estimar(P.guion))} s` }),
    ...Motor.sugerencias(P.guion, P.dur).map(t => el("p", { className: "aviso", textContent: t })));
}
function paso2() { ver("p2"); $("#guion").value = P.guion; avisar(); }
function paso3() {
  ver("p3");
  if (!Motor.VOCES[P.voz]) P.voz = "sharvard";
  chips($("#voces"), Object.entries(Motor.VOCES).map(([k, v]) => [k, v[0]]), P.voz, v => P.voz = v);
  chips($("#estilos"), Object.entries(Motor.ESTILOS).map(([k, v]) => [k, v[0]]), P.estilo, v => P.estilo = v);
  chips($("#musicas"), Object.entries(Motor.MUSICAS), P.musica, v => P.musica = v);
  chips($("#ritmos"), [[0.9, "Calmo"], [1, "Normal"], [1.12, "Rápido"]], P.ritmo, v => P.ritmo = +v);
  chips($("#tonos"), [[0.89, "Muy grave"], [0.94, "Grave"], [1, "Normal"], [1.06, "Agudo"]], P.tono, v => P.tono = +v);
  chips($("#expresiones"), [[0, "Original"], [0.6, "Sutil"], [1, "Natural"], [1.5, "Marcada"]], P.expr ?? 1, v => P.expr = +v);
  const raros = Motor.dudosos(P.guion);
  $("#aviso3").textContent = [...Motor.sugerencias(P.guion, P.dur).filter(t => t.startsWith("Tu guion")),
    raros.length ? `Si estos nombres suenan raro, corregí cómo se dicen en Ajustes: ${raros.join(", ")}.` : ""].filter(Boolean).join(" ");
}
function actualizarEscenas() {
  const firma = "v2|" + P.guion.trim();
  if (P.firma === firma && P.escenas.length) return;
  const viejas = new Map(P.escenas.map(e => [e.texto, e]));
  const texto = P.guion.trim(), a = Motor.analizar(texto);
  P.escenas = a.escenas.map(e => { const v = viejas.get(e.texto); return v?.partes ? v : { ...e, audio: v?.audio }; }); P.temas = a.temas; P.firma = firma;
  P.titulo = texto.split(/\s+/).slice(0, 7).join(" ");
}
const progreso = (pct, texto) => { $("#barra").value = pct; $("#estado").textContent = texto; };

// junta fotos que muestren lo que se dice en ese tramo, sin repetir
async function fotos(parte, cuantas, usadas, cache) {
  if (parte.fija) return;
  for (const b of parte.busquedas) {
    if (parte.fotos.length >= cuantas) break;
    if (!cache.has(b.q)) cache.set(b.q, await Motor.buscar(b.q));
    for (const f of Motor.elegir(cache.get(b.q), b)) {
      if (parte.fotos.length >= cuantas) break;
      if (usadas.has(f.id)) continue;
      usadas.add(f.id);
      try { await Motor.imagen(f.url); parte.fotos.push(f); } catch {}
    }
  }
}
async function generar() {
  if (ocupado) return;
  if (!P.guion.trim()) return paso2();
  ocupado = true;
  const AC = window.AudioContext || window.webkitAudioContext, ac = new AC(); ac.resume(); // iOS: debe nacer del toque
  const vivo = ac.createOscillator(), mudo = ac.createGain(); mudo.gain.value = 0; vivo.connect(mudo).connect(ac.destination); vivo.start();
  let despierto; navigator.wakeLock?.request("screen").then(w => despierto = w, () => {});
  try {
    actualizarEscenas(); ver("progreso"); await guardar();
    const voces = [], escenas = []; let ini = 0;
    // ajuste leve del ritmo para acercarse a la duración elegida
    const velocidad = (P.vel || 1) * P.ritmo * Math.max(0.92, Math.min(1.1, Motor.estimar(P.guion) / P.dur));
    const plan = Motor.narracion(P.escenas, P.expr ?? 1), pausas = 1 / (P.vel || 1);
    for (const [i, e] of P.escenas.entries()) {
      progreso(5 + 45 * i / P.escenas.length, `Creando voz ${i + 1} de ${P.escenas.length}`);
      const clave = JSON.stringify([plan[i], P.voz, +velocidad.toFixed(3), P.tono, pausas, Motor.pron()]);
      if (e.audio?.clave !== clave) {  // solo se vuelve a narrar lo que cambió
        e.audio = { clave, ...await Motor.narrar(plan[i], P.voz, velocidad, P.tono, pausas, t => progreso($("#barra").value, t)) };
      }
      const buf = ac.createBuffer(1, e.audio.datos.length, e.audio.hz); buf.getChannelData(0).set(e.audio.datos); voces.push(buf);
      const marcas = e.audio.marcas, hablado = marcas.at(-1).fin, dur = buf.duration;
      escenas.push({ texto: e.texto, ini, dur, hablado, marcas, tono: 1 }); ini += dur;
    }
    const usadas = new Set(P.escenas.flatMap(e => e.partes.flatMap(p => p.fotos.map(f => f.id)))), cache = new Map(), tomas = [], sinFoto = [];
    for (const [i, e] of P.escenas.entries()) {
      progreso(50 + 30 * i / P.escenas.length, `Buscando fotos ${i + 1} de ${P.escenas.length}`);
      const s = escenas[i];
      const inicios = e.partes.map(p => s.ini + Motor.instante(s, p.desde));
      for (const [j, p] of e.partes.entries()) {
        const ini = j ? inicios[j] : s.ini, fin = inicios[j + 1] ?? s.ini + s.dur, cuantas = Math.max(1, Math.ceil((fin - ini) / 3.8));
        await fotos(p, cuantas, usadas, cache);
        const imgs = (await Promise.allSettled(p.fotos.slice(0, cuantas).map(f => Motor.imagen(f.url)))).flatMap(r => r.value ? [r.value] : []);
        if (!imgs.length) {
          sinFoto.push(p.rotulo);
          if (tomas.length) tomas.at(-1).fin = fin; // se mantiene la anterior antes que mostrar algo ajeno
          continue;
        }
        const n = Math.min(cuantas, Math.max(imgs.length, 2)), desde = tomas.length ? ini : 0;
        for (let k = 0; k < n; k++) tomas.push({ img: imgs[k % imgs.length], rotulo: p.rotulo, ini: desde + k * (fin - desde) / n, fin: desde + (k + 1) * (fin - desde) / n });
      }
    }
    if (!tomas.length) throw new Error("No encontré fotos para este guion. Revisá internet o nombrá el tema con claridad.");
    P.sinFoto = [...new Set(sinFoto)];
    await guardar();
    progreso(80, "Preparando música");
    const tipo = P.musica === "auto" ? Motor.ESTILOS[P.estilo][3] : P.musica;
    const musica = tipo === "no" ? null : await Motor.musica(tipo, Math.min(ini, 16));
    const video = await Motor.grabar({ canvas: $("#lienzo"), ac, plan: { escenas, tomas, total: ini }, voces, musica, estilo: P.estilo,
      avance: x => progreso(80 + 20 * x, `Grabando el video: ${Math.round(x * 100)}%. No salgas de la app.`) });
    P.video = video; P.segundos = Math.round(ini);
    await guardar(); resultado();
  } catch (e) {
    paso3(); msg(e.message || "No se pudo generar el video. Probá con otra voz o cerrá otras apps.");
  } finally { despierto?.release(); vivo.stop(); ac.close(); ocupado = false; }
}
const archivo = () => new File([P.video], P.video.type.includes("mp4") ? "video.mp4" : "video.webm", { type: P.video.type.split(";")[0] });
function resultado() {
  ver("fin");
  URL.revokeObjectURL(urlVideo); urlVideo = URL.createObjectURL(P.video);
  $("#video").src = urlVideo; $("#bajar").href = urlVideo; $("#bajar").download = archivo().name;
  $("#compartir").hidden = !navigator.canShare?.({ files: [archivo()] });
  $("#info").textContent = `${P.segundos} s · 1080 × 1920`;
  $("#creditos").textContent = [...new Set(P.escenas.flatMap(e => (e.partes || [e]).flatMap(p => (p.fotos || []).map(f => f.credito))))].join("\n");
  msg(P.sinFoto?.length ? `No encontré foto exacta para: ${P.sinFoto.join(", ")}. Quedó la anterior; podés cambiarla abajo.` : "");
  velocidad(P.vel || 1);
  const c = $("#escenas"); c.textContent = "";
  if (P.escenas.some(e => !e.partes)) c.append(el("p", { className: "suave", textContent: "Video de la versión anterior: tocá «Volver a generar» para sincronizar las imágenes." }));
  P.escenas.forEach((e, i) => {
    const caja = el("details", {}, el("summary", { textContent: `${i + 1}. ${e.texto}` }));
    (e.partes || []).forEach(p => {
      const cand = el("div", { className: "cand" }), q = el("input", { placeholder: "Buscar otra cosa (opcional)" });
      caja.append(el("p", { textContent: `Tema: ${p.rotulo}` }),
        el("div", { className: "cand" }, ...p.fotos.map(f => el("img", { src: f.mini, alt: "", loading: "lazy" }))), q,
        el("button", { textContent: "Cambiar esta imagen", onclick: async () => {
          cand.textContent = "Buscando…";
          try {
            const b = p.busquedas[0], res = await Motor.buscar(q.value || b.q), buenas = q.value ? res : Motor.elegir(res, b);
            cand.textContent = buenas.length ? "Tocá la que quieras usar:" : "Sin resultados. Probá otra búsqueda.";
            for (const f of buenas.slice(0, 12)) cand.append(el("button", { onclick: async () => { p.fotos = [f]; p.fija = true; await guardar(); msg("Imagen cambiada. Tocá «Volver a generar»."); } }, el("img", { src: f.mini, alt: f.credito })));
          } catch (x) { cand.textContent = x.message; }
        } }), cand);
    });
    c.append(caja);
  });
}
// ---------- 3. velocidad del video terminado ----------
let elegida = 1;
function velocidad(v) {
  elegida = v;
  const video = $("#video"), rate = v / (P.vel || 1); // relativa al archivo actual
  video.preservesPitch = video.webkitPreservesPitch = true;
  video.defaultPlaybackRate = video.playbackRate = rate;
  chips($("#velocidades"), [0.75, 1, 1.2, 1.5, 1.75, 2].map(x => [x, "x" + String(x).replace(".", ",")]), v, x => velocidad(+x));
  $("#exportarvel").hidden = v === (P.vel || 1);
  $("#exportarvel").textContent = `Crear archivo a x${String(v).replace(".", ",")}`;
  $("#velactual").textContent = `El archivo para descargar está en x${String(P.vel || 1).replace(".", ",")}.`;
}
async function ajustes() {
  ver("ajustes");
  const u = await navigator.storage?.estimate?.();
  $("#espacio").textContent = u ? `Espacio usado: ${Math.round(u.usage / 1e6)} MB` : "";
}
window.addEventListener("DOMContentLoaded", () => {
  $("#crear").onclick = nuevo; $("#volver").onclick = () => ocupado || inicio(); $("#config").onclick = ajustes;
  $("#otra").onchange = e => { P.dur = Math.max(30, Math.min(90, +e.target.value || 60)); paso1(); };
  $("#a2").onclick = paso2; $("#a3").onclick = () => { if (P.guion.trim().split(/\s+/).length < 3) return msg("Pegá un guion primero."); paso3(); };
  $("#guion").oninput = avisar;
  $("#pegar").onclick = async () => { try { $("#guion").value = await navigator.clipboard.readText(); avisar(); } catch { msg("Mantené apretado el cuadro y tocá Pegar."); } };
  $("#generar").onclick = generar; $("#exportarvel").onclick = () => { P.vel = elegida; generar(); };
  $("#video").onloadedmetadata = () => velocidad(elegida); $("#regenerar").onclick = generar; $("#cambiar").onclick = paso3; $("#editar").onclick = paso2;
  $("#compartir").onclick = () => navigator.share({ files: [archivo()] }).catch(e => e.name !== "AbortError" && msg("Usá «Descargar MP4»."));
  $("#probar").onclick = async () => {
    const ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    try {
      const muestra = "¿Sabías que Nvidia vale más de 3 billones de dólares? Hace diez años, nadie lo imaginaba. Y hoy mueve la inteligencia artificial.";
      const v = await Motor.narrar(Motor.narracion([{ texto: muestra }], P.expr ?? 1)[0], P.voz, P.ritmo, P.tono, 1, msg);
      const b = ac.createBuffer(1, v.datos.length, v.hz); b.getChannelData(0).set(v.datos);
      const n = ac.createBufferSource(); n.buffer = b; n.connect(Motor.cadena(ac, ac.destination)); n.start(); msg("");
    } catch (e) { msg("La voz falló: " + e.message); }
  };
  const guardar2 = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  try { $("#pron").value = localStorage.getItem("pron") || ""; $("#moneda").value = localStorage.getItem("moneda") || "pesos"; } catch {}
  $("#pron").onchange = e => guardar2("pron", e.target.value); $("#moneda").onchange = e => guardar2("moneda", e.target.value);
  $("#borrarvoces").onclick = async () => { await caches.delete("voces"); ajustes(); msg("Voces borradas."); };
  navigator.serviceWorker?.register("sw.js").catch(() => {});
  navigator.storage?.persist?.();
  $("#instalar").hidden = !!navigator.standalone;
  inicio().catch(() => msg("Safari no deja guardar datos. Salí de navegación privada."));
});
