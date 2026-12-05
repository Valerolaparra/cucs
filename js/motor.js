'use strict';
// =====================================================================
//  CUCS · motor: pantalla a resolución real, controles y utilidades
//  Controles (todos acaban en las mismas "acciones"):
//   Teclado: flechas andar y apuntar · ESPACIO disparar (mantener = más fuerza) · ENTER saltar (dos veces = salto alto)
//            RETROCESO salto alto · TAB armas · + - zoom · W A S D mover la cámara · P pausa · ESC volver
//   Mando (uno que se van pasando): A disparar · B saltar · X armas · Y salto atrás · LB RB zoom
//            stick derecho cámara · START pausa · SELECT volver
//   Móvil: cruceta, botones DISPARA, SALTA, ARMAS, salto atrás, zoom y arrastrar la pantalla para mirar
// =====================================================================

const cv = document.getElementById('juego');
const g = cv.getContext('2d');
let PW = 1280, PH = 720, U = 3;   // tamaño de la pantalla en píxeles y unidad de la interfaz

function ajustaPantalla() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
  const max = 1920 * 1080;                       // más no hace falta y el móvil lo agradece
  if (w * h > max) { const f = Math.sqrt(max / (w * h)); w = Math.round(w * f); h = Math.round(h * f); }
  cv.width = PW = w; cv.height = PH = h;
  cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
  U = Math.max(1, Math.round(Math.min(PW / 480, PH / 270)));
}
addEventListener('resize', ajustaPantalla);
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
  KeyP: ['pausa'], Escape: ['volver', 'pausa'], KeyM: ['musica'],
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
      if (algo || Math.abs(x) > 0.5 || Math.abs(y) > 0.5) usa('mando');
    }
  }
  function usa(que) {
    ultimo = que;
    if (que !== 'tactil' && Tactil.visible && !PARAMS.has('tactil')) Tactil.muestra(false);
  }
  function actualiza() {
    const v = new Set(tactil);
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
      #tactil * { touch-action: none; -webkit-tap-highlight-color: transparent; }
      #cruceta { position: absolute; left: 3vw; bottom: 5vh; width: 34vh; height: 34vh; max-width: 190px; max-height: 190px; border-radius: 50%;
        background: rgba(255,255,255,.08); border: 2px solid rgba(255,255,255,.25); pointer-events: auto; }
      #cruceta .bola { position: absolute; left: 50%; top: 50%; width: 40%; height: 40%; margin: -20% 0 0 -20%; border-radius: 50%;
        background: rgba(255,255,255,.28); border: 2px solid rgba(255,255,255,.5); }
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
      <div id="cruceta"><div class="bola"></div></div>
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
    capa.querySelectorAll('button').forEach(b => {
      const acc = b.dataset.a.split(',');
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation(); iniciaAudio(); Entrada.usa('tactil');
        if (acc[0] === 'pantalla') { pantallaCompleta(); return; }
        try { b.setPointerCapture(e.pointerId); } catch (_) {}
        b.classList.add('on'); acc.forEach(a => { Entrada.tactil.add(a); Entrada.toques.add(a); });
      });
      const suelta = () => { b.classList.remove('on'); acc.forEach(a => Entrada.tactil.delete(a)); };
      b.addEventListener('pointerup', suelta); b.addEventListener('pointercancel', suelta); b.addEventListener('lostpointercapture', suelta);
    });
    const cr = document.getElementById('cruceta'), bola = cr.querySelector('.bola');
    let dedo = null;
    const DIRS = ['izq', 'der', 'arr', 'aba'];
    const mueve = e => {
      const r = cr.getBoundingClientRect(), R = r.width / 2;
      let dx = (e.clientX - r.left - R) / R, dy = (e.clientY - r.top - R) / R;
      const d = Math.hypot(dx, dy); if (d > 1) { dx /= d; dy /= d; }
      bola.style.transform = `translate(${dx * R * 0.55}px, ${dy * R * 0.55}px)`;
      DIRS.forEach(k => Entrada.tactil.delete(k));
      if (d > 0.3) {
        const a = Math.atan2(dy, dx) * 180 / Math.PI;
        if (a > -67.5 && a < 67.5) Entrada.tactil.add('der');
        if (a > 112.5 || a < -112.5) Entrada.tactil.add('izq');
        if (a > 22.5 && a < 157.5) Entrada.tactil.add('aba');
        if (a < -22.5 && a > -157.5) Entrada.tactil.add('arr');
        DIRS.forEach(k => { if (Entrada.tactil.has(k)) Entrada.toques.add(k); });
      }
    };
    cr.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); iniciaAudio(); Entrada.usa('tactil'); dedo = e.pointerId; try { cr.setPointerCapture(dedo); } catch (_) {} mueve(e); });
    cr.addEventListener('pointermove', e => { if (e.pointerId === dedo) mueve(e); });
    const fin = e => { if (e.pointerId !== dedo) return; dedo = null; bola.style.transform = ''; DIRS.forEach(k => Entrada.tactil.delete(k)); };
    cr.addEventListener('pointerup', fin); cr.addEventListener('pointercancel', fin); cr.addEventListener('lostpointercapture', fin);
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
