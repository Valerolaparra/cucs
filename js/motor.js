'use strict';
// =====================================================================
//  CUCS · motor: pantalla a resolución real, controles y utilidades
//  Controles (todos acaban en las mismas "acciones"):
//   Teclado: flechas andar y apuntar · ESPACIO disparar (mantener = más fuerza) · ENTER saltar (dos veces = salto alto)
//            RETROCESO salto alto · TAB armas · + - zoom · W A S D mover la cámara · P pausa · ESC volver
//   Mando (uno que se van pasando): A disparar · B saltar · X armas · Y salto atrás · LB RB zoom
//            stick derecho cámara · START pausa · SELECT volver
//   Móvil: cuatro flechas, botones DISPARA, SALTA, ARMAS, salto atrás, zoom y arrastrar la pantalla para mirar
// =====================================================================

const cv = document.getElementById('juego');
let g = cv.getContext('2d');
let PW = 1280, PH = 720, U = 3;   // tamaño de la pantalla en píxeles y unidad de la interfaz

// El tamaño visible de verdad: en el móvil la barra del navegador y Firefox hacen que innerWidth/innerHeight mientan a veces
function tamanoVisible() {
  const vv = window.visualViewport, de = document.documentElement;
  const W = Math.round(Math.min(vv ? vv.width : Infinity, innerWidth || Infinity, de.clientWidth || Infinity));
  const H = Math.round(Math.min(vv ? vv.height : Infinity, innerHeight || Infinity, de.clientHeight || Infinity));
  return [W > 0 && W < Infinity ? W : 1280, H > 0 && H < Infinity ? H : 720];
}
function ajustaPantalla() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2), [vw, vh] = tamanoVisible();
  let w = Math.round(vw * dpr), h = Math.round(vh * dpr);
  const max = 1920 * 1080;                       // más no hace falta y el móvil lo agradece
  if (w * h > max) { const f = Math.sqrt(max / (w * h)); w = Math.round(w * f); h = Math.round(h * f); }
  cv.width = PW = w; cv.height = PH = h;
  cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
  U = Math.max(1, Math.round(Math.min(PW / 480, PH / 270)));
  const t = document.getElementById('tactil'); if (t) { t.style.width = vw + 'px'; t.style.height = vh + 'px'; }
  scrollTo(0, 0);
}
addEventListener('resize', ajustaPantalla);
addEventListener('orientationchange', () => [100, 400, 1000].forEach(ms => setTimeout(ajustaPantalla, ms)));
if (window.visualViewport) visualViewport.addEventListener('resize', ajustaPantalla);
addEventListener('load', () => [0, 300, 1000].forEach(ms => setTimeout(ajustaPantalla, ms)));
ajustaPantalla();

// ---------------------------------------------------------------------
//  Utilidades
// ---------------------------------------------------------------------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = l => l[Math.floor(Math.random() * l.length)];
const baraja = l => { const r = [...l]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
function semillaAzar(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const PARAMS = new URLSearchParams(location.search);
if (PARAMS.has('semilla')) { const r = semillaAzar(+PARAMS.get('semilla') + 1); Math.random = r; }   // pruebas repetibles

// Texto pixelado de la interfaz: tam = tamaño en "píxeles de letra" (1 = pequeño)
function txt(str, x, y, op = {}) {
  const esc = Math.max(1, Math.round((op.tam || 1) * U));
  return escribe(g, str, x, y, { ...op, esc });
}
const anchoTxt = (str, tam = 1) => anchoTexto(str, Math.max(1, Math.round(tam * U)));

// ---------------------------------------------------------------------
//  Entrada: acciones
// ---------------------------------------------------------------------
const TECLAS_ACCION = {
  ArrowLeft: ['izq'], ArrowRight: ['der'], ArrowUp: ['arr'], ArrowDown: ['aba'],
  Space: ['fuego', 'aceptar'], Enter: ['salto', 'aceptar'], NumpadEnter: ['salto', 'aceptar'], Backspace: ['atras'],
  Tab: ['armas'], KeyQ: ['armas'], KeyE: ['armas'], Equal: ['zoomMas'], NumpadAdd: ['zoomMas'], BracketRight: ['zoomMas'],
  Minus: ['zoomMenos'], NumpadSubtract: ['zoomMenos'], Slash: ['zoomMenos'], KeyW: ['camArr'], KeyA: ['camIzq'], KeyS: ['camAba'], KeyD: ['camDer'],
  KeyX: ['salir'], KeyP: ['pausa'], Escape: ['volver', 'pausa'], KeyM: ['musica'],
  // mecha de la traca: números en el teclado, y retroceder y avanzar en el mando de la tele
  Digit1: ['mecha1'], Digit2: ['mecha2'], Digit3: ['mecha3'], Digit4: ['mecha4'], Digit5: ['mecha5'],
  Numpad1: ['mecha1'], Numpad2: ['mecha2'], Numpad3: ['mecha3'], Numpad4: ['mecha4'], Numpad5: ['mecha5'],
  MediaRewind: ['mechaMenos'], MediaFastForward: ['mechaMas'], MediaTrackPrevious: ['mechaMenos'], MediaTrackNext: ['mechaMas'],
};
// el mando a distancia de la tele manda algunas teclas con nombres propios
const TECLA_TELE = { MediaPlayPause: 'KeyP', MediaPlay: 'KeyP', MediaPause: 'KeyP', GoBack: 'Escape', BrowserBack: 'Escape', Select: 'Enter', Accept: 'Enter' };
const TECLA_KEY = { ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight', Enter: 'Enter', ' ': 'Space', Escape: 'Escape', Backspace: 'Backspace', '+': 'Equal', '-': 'Minus' };
const codigoTecla = e => TECLA_TELE[e.key] || ({ '+': 'Equal', '-': 'Minus' })[e.key] || e.code || TECLA_KEY[e.key] || ({ 13: 'Enter', 23: 'Enter', 4: 'Escape', 179: 'KeyP', 227: 'MediaRewind', 228: 'MediaFastForward', 89: 'MediaRewind', 90: 'MediaFastForward' })[e.keyCode] || e.key;

const teclasAbajo = new Set(), teclasToque = new Set();
addEventListener('keydown', e => {
  const c = codigoTecla(e);
  if (TECLAS_ACCION[c] || TECLA_TELE[e.key]) e.preventDefault();
  if (e.repeat && c === "KeyX") return;
  teclasAbajo.add(c); teclasToque.add(c);
  iniciaAudio();
  Entrada.usaTeclado();
});
addEventListener('keyup', e => teclasAbajo.delete(codigoTecla(e)));
addEventListener('blur', () => teclasAbajo.clear());

const Entrada = (() => {
  const BOTONES = { 0: ['fuego', 'aceptar'], 1: ['salto', 'volver'], 2: ['armas'], 3: ['atras'], 4: ['zoomMenos'], 5: ['zoomMas'], 6: ['zoomMenos'], 7: ['zoomMas'],
    8: ['volver'], 9: ['pausa', 'aceptar'], 12: ['arr'], 13: ['aba'], 14: ['izq'], 15: ['der'] };
  let antes = new Set();
  const ahora = new Set(), nuevas = new Set();
  const tactil = new Set(), toques = new Set();
  let hayMando = false, ultimo = 'teclado';
  const pan = { x: 0, y: 0 };   // stick derecho

  function mandos(v) {
    const pads = window.__androidPads || (navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected) : []);
    hayMando = hayMando || pads.length > 0;
    pan.x = pan.y = 0;
    for (const p of pads) {
      let algo = false;
      p.buttons.forEach((b, i) => { if ((b.pressed || b.value > 0.5) && BOTONES[i]) { BOTONES[i].forEach(a => v.add(a)); algo = true; } });
      const [x = 0, y = 0, x2 = 0, y2 = 0] = p.axes;
      if (x < -0.5) v.add('izq'); if (x > 0.5) v.add('der');
      if (y < -0.5) v.add('arr'); if (y > 0.5) v.add('aba');
      if (Math.abs(x2) > 0.25) pan.x += x2; if (Math.abs(y2) > 0.25) pan.y += y2;
      if (algo || Math.abs(x) > 0.5 || Math.abs(y) > 0.5) { usa('mando'); iniciaAudio(); }
    }
  }
  function usa(que) {
    ultimo = que;
    if (que !== 'tactil' && Tactil.visible && !PARAMS.has('tactil')) Tactil.muestra(false);
  }
  function actualiza() {
    const v = new Set(tactil);
    for (const a of toques) v.add(a);   // un toque muy corto (pulsa y suelta entre dos fotogramas) cuenta como pulsado un fotograma
    for (const c of [...teclasAbajo, ...teclasToque]) (TECLAS_ACCION[c] || []).forEach(a => v.add(a));
    const pulsadasToque = new Set();
    for (const c of teclasToque) (TECLAS_ACCION[c] || []).forEach(a => pulsadasToque.add(a));
    teclasToque.clear();
    mandos(v);
    nuevas.clear();
    for (const a of toques) nuevas.add(a);
    for (const a of pulsadasToque) nuevas.add(a);
    for (const a of v) if (!antes.has(a)) nuevas.add(a);
    toques.clear();
    ahora.clear(); for (const a of v) ahora.add(a);
    for (const a of toques) ahora.add(a);
    antes = v;
  }
  return {
    actualiza, usa,
    usaTeclado() { usa('teclado'); },
    tiene: a => ahora.has(a), pulsa: a => nuevas.has(a),
    limpia() { nuevas.clear(); },
    tactil, toques, pan,
    get control() { return ultimo === 'tactil' || (Tactil.visible && ultimo !== 'mando') ? 'tactil' : (ultimo === 'mando' || hayMando) ? 'mando' : 'teclado'; },
  };
})();

// ---------------------------------------------------------------------
//  Controles táctiles (solo en pantallas táctiles de verdad: en la tele no)
// ---------------------------------------------------------------------
const Tactil = (() => {
  const esTele = /\bAFT|Fire ?TV|Android ?TV|GoogleTV|SMART-?TV|SmartTV|Tizen|Web0S|webOS|BRAVIA|CrKey|AppleTV|HbbTV|NetCast|Viera|Roku/i.test(navigator.userAgent);
  const pareceMovil = matchMedia('(pointer: coarse)').matches && (navigator.maxTouchPoints || 0) > 0;
  let visible = false, montado = false;

  function monta() {
    const css = document.createElement('style');
    css.textContent = `
      #tactil { position: fixed; inset: 0; pointer-events: none; z-index: 5; font-family: monospace; user-select: none; -webkit-user-select: none; }
      #juego.portada-cucs ~ #tactil :is(#cruceta, #botones) { display: none; }
      #tactil * { touch-action: none; -webkit-tap-highlight-color: transparent; }
      #cruceta { position: absolute; left: 3vw; bottom: 5vh; width: 36vh; height: 36vh; max-width: 200px; max-height: 200px; }
      #tactil #cruceta button { width: 34%; height: 34%; border-radius: 22%; background: rgba(255,255,255,.2); font: bold 26px sans-serif; }
      #botones { position: absolute; right: 3vw; bottom: 5vh; width: 40vh; height: 40vh; max-width: 220px; max-height: 220px; }
      #tactil button { position: absolute; border-radius: 50%; border: 2px solid rgba(255,255,255,.55); color: #fff; font: bold 11px monospace;
        pointer-events: auto; padding: 0; text-shadow: 0 1px 2px #000; }
      #botones button { width: 40%; height: 40%; }
      #tactil button.on { filter: brightness(1.8); transform: scale(.92); }
      #arriba button { top: 1.5vh; width: 40px; height: 40px; background: rgba(0,0,0,.35); font-size: 14px; }
      #girar { position: fixed; inset: 0; display: none; align-items: center; justify-content: center; text-align: center; background: #0c0a14; color: #ffd23f;
        font: bold 22px monospace; z-index: 6; padding: 20px; box-sizing: border-box; line-height: 1.6; }
      @media (orientation: portrait) { #girar.activo { display: flex; } }
    `;
    document.head.appendChild(css);
    const capa = document.createElement('div'); capa.id = 'tactil';
    capa.innerHTML = `
      <div id="cruceta">
        <button data-a="arr" style="left:33%;top:0">▲</button>
        <button data-a="izq" style="left:0;top:33%">◀</button>
        <button data-a="der" style="right:0;top:33%">▶</button>
        <button data-a="aba" style="left:33%;bottom:0">▼</button>
      </div>
      <div id="botones">
        <button data-a="fuego,aceptar" style="right:0;top:30%;width:46%;height:46%;background:rgba(247,37,133,.5)">DISPARA</button>
        <button data-a="salto,volver" style="left:6%;bottom:2%;width:44%;height:44%;background:rgba(76,201,240,.45)">SALTA</button>
        <button data-a="armas" style="left:22%;top:-14%;background:rgba(255,159,28,.5)">ARMAS</button>
        <button id="bMecha" data-a="atras" style="left:62%;top:-14%;background:rgba(255,80,80,.5);display:none">MECHA</button>
      </div>
      <div id="arriba">
        <button data-a="volver" style="right:calc(2vw + 200px)">✕</button>
        <button data-a="pausa" style="right:calc(2vw + 150px)">II</button>
        <button data-a="zoomMenos" style="right:calc(2vw + 100px)">−</button>
        <button data-a="zoomMas" style="right:calc(2vw + 50px)">+</button>
        <button data-a="pantalla" style="right:2vw">⛶</button>
      </div>`;
    document.body.appendChild(capa);
    const girar = document.createElement('div'); girar.id = 'girar'; girar.innerHTML = 'GIRA EL MÓVIL<br>PARA JUGAR<br>↻';
    document.body.appendChild(girar);
    // cada botón responde a pointer events y, por si algún navegador del móvil no los manda bien, también a touch events
    capa.querySelectorAll('button').forEach(b => {
      const acc = b.dataset.a.split(',');
      let dentro = 0;
      const pulsa = e => {
        e.preventDefault(); e.stopPropagation(); iniciaAudio(); Entrada.usa('tactil');
        if (acc[0] === 'pantalla') return;   // la pantalla completa va al soltar (Chrome solo la deja ahí)
        // pointerdown y touchstart llegan los dos para el mismo dedo: el segundo no es otra pulsación
        if (dentro++ > 0) return;
        b.classList.add('on'); acc.forEach(a => { Entrada.tactil.add(a); Entrada.toques.add(a); });
      };
      const suelta = e => { if (e && e.cancelable) e.preventDefault(); dentro = 0; b.classList.remove('on'); acc.forEach(a => Entrada.tactil.delete(a)); };
      b.addEventListener('pointerdown', pulsa);
      b.addEventListener('touchstart', pulsa, { passive: false });
      b.addEventListener('pointerup', suelta); b.addEventListener('pointercancel', suelta);
      b.addEventListener('touchend', suelta, { passive: false }); b.addEventListener('touchcancel', suelta);
      b.addEventListener('contextmenu', e => e.preventDefault());
      if (acc[0] === 'pantalla') b.addEventListener('pointerup', () => pantallaCompleta());
    });
    if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) capa.querySelector('[data-a=pantalla]').style.display = 'none';
  }
  function muestra(si) {
    visible = si;
    if (si && !montado) { montado = true; monta(); }
    const capa = document.getElementById('tactil'), girar = document.getElementById('girar');
    if (capa) capa.style.display = si ? '' : 'none';
    if (girar) girar.classList.toggle('activo', si);
    if (!si) Entrada.tactil.clear();
  }
  function pantallaCompleta() {
    const el = document.documentElement, pide = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!document.fullscreenElement && pide) Promise.resolve(pide.call(el)).then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
    else if (document.exitFullscreen) document.exitFullscreen();
  }
  const quiere = !PARAMS.has('mando') && (PARAMS.has('tactil') || (pareceMovil && !esTele));
  if (quiere) addEventListener('DOMContentLoaded', () => { muestra(true); Entrada.usa('tactil'); });
  addEventListener('pointerdown', e => { iniciaAudio(); if (e.pointerType === 'touch' && !visible && !esTele && !PARAMS.has('mando')) { muestra(true); Entrada.usa('tactil'); } }, true);
  addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  return { muestra, get visible() { return visible; }, esTele };
})();

// Arrastrar con el dedo o el ratón sobre la pantalla mueve la cámara; pellizcar hace zoom
const Arrastre = (() => {
  const dedos = new Map();
  let dx = 0, dy = 0, zoom = 1, distAntes = 0;
  cv.addEventListener('pointerdown', e => { dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
  cv.addEventListener('pointermove', e => {
    const d = dedos.get(e.pointerId); if (!d) return;
    if (dedos.size === 1) { dx += e.clientX - d.x; dy += e.clientY - d.y; }
    d.x = e.clientX; d.y = e.clientY;
    if (dedos.size === 2) {
      const [a, b] = [...dedos.values()], dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (distAntes) zoom *= dist / distAntes;
      distAntes = dist;
    }
  });
  const fin = e => { dedos.delete(e.pointerId); distAntes = 0; };
  cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom *= e.deltaY < 0 ? 1.1 : 1 / 1.1; }, { passive: false });
  return { toma() { const r = { dx, dy, zoom }; dx = dy = 0; zoom = 1; return r; } };
})();
