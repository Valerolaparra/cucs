'use strict';
// =====================================================================
//  ARMAS NUEVAS (2026-12-08): amplificador y murciélago de ultrasonidos (ondas que empujan),
//  la bandera del ¡Amunt! (sustituye al ratpenat), la pistola de portales (para teletransportarse uno
//  mismo; la alcantarilla ahora es para mandar a otro) y la cordà (10 borrachos a la vez).
// =====================================================================

const ONDAS = [
  { id: 'amplificador', nombre: 'AMPLIFICADOR', tipo: 'objetivo', municion: 1, desc: 'PONLO EN EL SUELO: MIRA HACIA EL LADO CONTRARIO AL TUYO. CADA TURNO SUELTA ONDAS DE SONIDO QUE EMPUJAN. DURA 5 TURNOS.' },
  { id: 'ultrasonido', nombre: 'MURCIÉLAGO ULTRASÓNICO', tipo: 'usa', municion: 1, desc: 'UN MURCIÉLAGO CRUZA VOLANDO Y VA SOLTANDO ULTRASONIDOS QUE EMPUJAN A QUIEN PILLAN.' },
  { id: 'portales', nombre: 'PISTOLA DE PORTALES', tipo: 'objetivo', municion: 2, desc: 'ABRE UN PORTAL DEBAJO DE TI Y OTRO DONDE ELIJAS, Y SALES POR ÉL.' },
  { id: 'corda', nombre: 'CORDÀ', tipo: 'carga', municion: 1, desc: 'LANZA 10 BORRACHOS A LA VEZ. CON MECHA, Y CADA UNO EXPLOTA MÁS FUERTE QUE UN BORRACHO NORMAL.' },
];
for (const a of ONDAS) { ARMAS.push(a); ARMA[a.id] = a; SPEC_IMG[a.id] = { t: 26 }; }
LANZADOS.add('corda');
// el ¡Amunt! ahora es la bandera
Object.assign(ARMA.amunt, { tipo: 'usa', desc: 'PONTE AL LADO DE ALGUIEN Y TÁPALE CON LA BANDERA DEL VALENCIA. EN SU SIGUIENTE TURNO SOLO VERÁ EL ESCUDO Y OIRÁ EL HIMNO.' });
ICONO_DE.amunt = 'bandera'; SPEC_IMG.bandera = { t: 28 };
ARMA.alcantarilla.desc = 'ELIGE A UN RIVAL Y LUEGO DÓNDE QUIERES QUE SALGA: SE LO TRAGA UNA ALCANTARILLA Y SALE POR OTRA.';

const ANG_AMPLI = [0, -45, -90, -135, 180];   // hacia dónde puede mirar el amplificador (grados; negativo es hacia arriba)
const AMPLI_TURNOS = 5, AMPLI_R = 460, AMPLI_FUERZA = 11, AMPLI_ABRE = 0.55;   // turnos que dura, hasta dónde llegan las ondas, empuje a bocajarro, medio ángulo del cono
const ULTRA_R = 150, ULTRA_FUERZA = 8, ULTRA_CADA = 34;
const CORDA_N = 10, CORDA_DAÑO = 60;   // un borracho normal explota con 40: la cordà un 50% más
const BANDERA_ALCANCE = 42;
var pantallaBandera = null;

// Himno: el primer minuto del himno del Valencia en 8 bits (musica/himno_8bit.mp3); si no carga, una marcha con el sintetizador
const Himno = { audio: null };
{ const carga = () => { if (Himno.audio !== null) return; const a = new Audio('musica/himno_8bit.mp3'); a.preload = 'auto'; a.volume = 0.8; a.addEventListener('error', () => { Himno.audio = false; }); a.addEventListener('ended', () => Himno.acaba()); Himno.audio = a; };
  for (const ev of ['keydown', 'pointerdown', 'touchstart']) addEventListener(ev, carga, { once: true }); setTimeout(carga, 5000); }
TEMAS.himno = {
  bpm: 112,
  lead: 'G4 - C5 - C5 D5 E5 -  E5 - D5 C5 D5 - G4 -  G4 - D5 - D5 E5 F5 -  F5 - E5 D5 E5 - - -  ' +
        'G5 - E5 - C5 - E5 -  F5 - D5 - B4 - G4 -  C5 D5 E5 F5 G5 - E5 -  D5 - B4 - C5 - - -',
  bajo: 'C3 . G2 . C3 . G2 .  C3 . G2 . G2 . G2 .  G2 . D3 . G2 . D3 .  C3 . G2 . C3 . . .  ' +
        'C3 . G2 . C3 . G2 .  D3 . G2 . G2 . G2 .  C3 . F2 . C3 . E2 .  G2 . G2 . C3 . . .',
  bateria: 'k . s . k k s .',
};
{ const t = TEMAS.himno; t.leadN = trocea(t.lead); t.bajoN = trocea(t.bajo); t.batN = trocea(t.bateria); t.largo = t.leadN.length; }
// el himno suena entero (65 s) aunque se acabe el turno de la bandera; la música de la partida vuelve cuando termina
Himno.toca = function (despues) { this.despues = despues; if (this.audio && this.audio.readyState >= 2 && Musica.activa) { Musica.para(); this.audio.currentTime = 0; this.audio.play().catch(() => Musica.toca('himno')); } else Musica.toca('himno'); };
Himno.suena = function () { return !!(this.audio && !this.audio.paused && !this.audio.ended); };
Himno.para = function () { if (this.audio) this.audio.pause(); };
setInterval(() => { if (!Musica.activa && Himno.suena()) Himno.para(); }, 250);   // la tecla M también lo calla
Himno.acaba = function () { const d = this.despues; this.despues = null; Musica.actual = null; Musica.toca(d && d !== 'himno' ? d : pick(PELEAS)); };

// Con un altavoz puesto suena Extremoduro: el reproductor oficial de YouTube, a la vista (200x200, arriba a la derecha,
// como piden sus normas), con canciones al azar de esta lista (un Mix de YouTube). Al quitarse el altavoz vuelve la música
// del juego. Sin internet no sale nada y el juego sigue igual. En las pruebas automáticas no se carga.
const ALTAVOZ_LISTA = 'RDiqt-nuwTTkE', ALTAVOZ_PRIMERA = 'iqt-nuwTTkE', ALTAVOZ_LADO = 200;
const Altavoz = { activo: false, despues: null, player: null, listo: false, cargando: false, caja: null };
{
  const A = Altavoz;
  const caja = () => {
    if (A.caja) return A.caja;
    const d = document.createElement('div');
    d.style.cssText = `position:fixed;right:10px;top:10px;width:${ALTAVOZ_LADO}px;height:${ALTAVOZ_LADO}px;z-index:50;display:none;border:3px solid #14101a;border-radius:6px;overflow:hidden;background:#000;box-shadow:0 2px 10px rgba(0,0,0,.6)`;
    const p = document.createElement('div'); p.id = 'altavoz-yt'; d.appendChild(p); document.body.appendChild(d);
    return A.caja = d;
  };
  const otra = () => { A.fallos = 0; try { A.player.loadPlaylist({ list: ALTAVOZ_LISTA, listType: 'playlist', index: Math.floor(Math.random() * 20) }); A.player.setShuffle(true); } catch (e) {} };
  const crea = () => {
    if (A.player || !window.YT || !YT.Player) return;
    A.player = new YT.Player('altavoz-yt', { width: ALTAVOZ_LADO, height: ALTAVOZ_LADO, playerVars: { playsinline: 1, rel: 0, autoplay: 1, origin: location.origin, widget_referrer: location.href }, host: 'https://www.youtube-nocookie.com',   // Safari, con su protección contra rastreo, se lleva mejor con este
      events: { onReady: () => { A.listo = true; if (A.activo) otra(); }, onError: e => {   // si la lista falla, prueba con la canción de la que sale el Mix; si también falla, a la siguiente
        A.fallos = (A.fallos || 0) + 1;
        try { if (A.fallos === 1) A.player.loadVideoById(ALTAVOZ_PRIMERA); else if (A.fallos < 6) A.player.nextVideo(); } catch (er) {}
        console.warn('YouTube', e && e.data); } } });
  };
  const carga = () => {
    if (A.cargando) return; A.cargando = true;
    const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { if (prev) prev(); crea(); };
    const sc = document.createElement('script'); sc.src = 'https://www.youtube.com/iframe_api'; sc.async = true; document.head.appendChild(sc);
  };
  A.empieza = function () {
    this.activo = true; this.despues = Musica.actual; Musica.para(); const k = caja();
    // en el móvil, por debajo de la fila de botones de arriba (pausa, zoom...) y a la izquierda de DISPARA y ARMAS
    if (Entrada.control === 'tactil') { k.style.top = 'calc(1.5vh + 52px)'; k.style.right = 'calc(3vw + min(40vh, 220px) + 12px)'; } else { k.style.top = '10px'; k.style.right = '10px'; }
    k.style.display = 'block';
    if (this.listo) otra(); else if (window.YT && YT.Player) crea(); else carga();
  };
  A.acaba = function () {
    this.activo = false; if (this.caja) this.caja.style.display = 'none';
    try { if (this.player && this.listo) this.player.stopVideo(); } catch (e) {}
    const d = this.despues; this.despues = null; Musica.toca(d || pick(PELEAS));
  };
  // abierto como archivo (file://) YouTube no deja reproducir (error 153): ahí el altavoz no pone nada
  if (location.protocol !== 'file:' && ((!PARAMS.has('prueba') && !PARAMS.has('demo')) || PARAMS.has('altavoz'))) setInterval(() => {
    const hay = J.pantalla === 'partida' && Array.isArray(J.obj) && J.obj.some(o => o.tipo === 'amplificador' && !o.muerto);
    if (hay && !A.activo) A.empieza(); else if (!hay && A.activo) A.acaba();
    if (A.activo && A.listo) try { const st = A.player.getPlayerState(); if (!Musica.activa && st === 1) A.player.pauseVideo(); else if (Musica.activa && st === 2) A.player.playVideo(); } catch (e) {}   // la tecla M también lo calla
  }, 400);
}

// una onda: arco (o círculo entero si abre es null) que se agranda y empuja una vez a cada uno que pilla
function lanzaOnda(x, y, { ang = 0, abre = null, rmax, fuerza, salvo = null, col = '#9ad8ff', pillados = new Set() }) {   // pillados compartido: varias ondas seguidas empujan una sola vez
  J.obj.push({ tipo: 'onda', x, y, r: 6, rmax, ang, abre, fuerza, salvo, col, pillados, activo: true });
}

Object.assign(ESP, {
  amplificador(c, k) {
    const ys = Terreno.sueloBajo(k.x, k.y - 20);
    if (ys >= AGUA_Y - 6 || ys - k.y > 160) { aviso('TIENE QUE SER ENCIMA DEL SUELO'); return null; }
    if (J.cucs.some(o => vivo(o) && Math.abs(o.x - k.x) < 18 && Math.abs(o.y - ys) < 30)) { aviso('HAY ALGUIEN EN MEDIO'); return null; }
    const ang = ANG_AMPLI[k.angI ?? (k.x >= c.x ? 0 : ANG_AMPLI.length - 1)] * Math.PI / 180, dir = Math.cos(ang) < -0.01 ? -1 : 1;   // la dirección se elige con saltar
    J.obj.push({ tipo: 'amplificador', x: k.x, y: ys - 14, vx: 0, vy: 0, r: 12, ang, dir, restan: AMPLI_TURNOS, turno: J.turnos, t: 0, emite: 0, dueño: c });
    tono(110, 220, 0.25, 'square', 0.06); chasquido(0.1, 0.2, 800);
    rotulo('¡A TODO VOLUMEN!', k.x, ys - 60, { tam: 1.5, col: '#ff9f1c', vida: 60 });
    return 'retirada';
  },
  ultrasonido(c) {
    J.obj.push({ tipo: 'murcielago', x: c.x + c.dir * 20, y: c.y - ALTO_CUC - 40, y0: c.y - ALTO_CUC - 40, dir: c.dir, t: 0, dueño: c, activo: true, camara: true });
    rotulo('¡IIIIIIIII!', c.x, c.y - ALTO_CUC - 30, { tam: 1.5, col: '#c8a0ff', vida: 50 });
    return 'retirada';
  },
  portales(c, k) {
    if (chocaCuerpo(k.x, k.y + ALTO_CUC / 2) || k.y > AGUA_Y - 30) { aviso('AHÍ NO CABES'); return null; }
    J.obj.push({ tipo: 'portal', cuc: c, x: c.x, y: c.y - ALTO_CUC / 2, ox: c.x, oy: c.y - ALTO_CUC / 2, dx: k.x, dy: k.y, t: 0, activo: true, camara: true });
    tono(300, 900, 0.35, 'sine', 0.08);
    return 'espera';
  },
  corda(c, f, hx, hy, dx, dy) {
    const a0 = Math.atan2(dy, dx), mecha = Math.round(mechaDe(c.eq, 'corda') * 60 * LENTO);
    for (let i = 0; i < CORDA_N; i++) {
      const a = a0 + (i / (CORDA_N - 1) - 0.5) * 0.1, v = (3 + f * 13) * rnd(0.96, 1.04);   // salen todos juntos; se separan al acabarse la mecha
      J.obj.push({ tipo: 'borracho', x: hx, y: hy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 4, t: 0, rot: 0, giro: c.dir * rnd(0.2, 0.4), dueño: c, activo: true, camara: i === 0, quemados: new Map(),
        mecha, dano: CORDA_DAÑO, radio: 34 });
    }
    titulo('¡CORDÀ!', '#ff8a1c', 4, 80); SONIDO.aire();
    return 'proyectil';
  },
  amunt(c) {
    // a quien tenga pegado (primero el que tiene delante)
    const cerca = J.cucs.filter(v => v !== c && vivo(v) && !v.invisible && !v.bandera && Math.abs(v.x - c.x) < BANDERA_ALCANCE && Math.abs(v.y - c.y) < 30)
      .sort((a, b) => (Math.sign(a.x - c.x) === c.dir ? 0 : 1) - (Math.sign(b.x - c.x) === c.dir ? 0 : 1) || Math.abs(a.x - c.x) - Math.abs(b.x - c.x));
    const v = cerca[0];
    if (!v) { c.eq.municion.amunt++; aviso('PONTE AL LADO DE ALGUIEN'); return 'sigue'; }
    v.bandera = true;
    J.obj.push({ tipo: 'bandera', c: v, t: 0, puesta: J.turnos });
    titulo('¡AMUNT VALÈNCIA!', '#ff8a1c', 4, 100);
    rotulo('¡TAPADO!', v.x, v.y - ALTO_CUC - 30, { tam: 1.5, col: '#ff8a1c', vida: 60 });
    habla(v, pick(['¡NO VEO NADA!', '¿QUIÉN HA APAGADO LA LUZ?', '¡QUITADME ESTO!']), true);
    for (let i = 0; i < 6; i++) tono(392 + (i % 2) * 131, 392 + (i % 2) * 131, 0.12, 'square', 0.05, AC ? AC.currentTime + i * 0.16 : null);
    return 'retirada';
  },
});

Object.assign(OBJETOS, {
  onda: {
    paso(o) {
      o.r += 5.5;
      for (const v of J.cucs) {
        if (!vivo(v) || v.invisible || v === o.salvo || o.pillados.has(v)) continue;
        const dx = v.x - o.x, dy = v.y - ALTO_CUC / 2 - o.y, d = Math.hypot(dx, dy);
        if (Math.abs(d - o.r) > 14) continue;
        if (o.abre !== null) { const a = Math.atan2(Math.sin(Math.atan2(dy, dx) - o.ang), Math.cos(Math.atan2(dy, dx) - o.ang)); if (Math.abs(a) > o.abre) continue; }
        o.pillados.add(v);
        const f = o.fuerza * Math.max(0.15, 1 - d / o.rmax), ux = dx / (d || 1), uy = dy / (d || 1);
        empuja(v, ux * f, Math.min(uy * f, 0) - f * 0.35);
        if (Math.random() < 0.4) habla(v, pick(['¡QUÉ VOLUMEN!', '¡MIS OREJAS!', '¡BAJA ESO!']));
      }
      if (o.r >= o.rmax) o.muerto = true;
    },
    dibuja(o) {
      const [sx, sy] = aPantalla(o.x, o.y), z = Z(), a = 1 - o.r / o.rmax;
      g.save(); g.strokeStyle = o.col; g.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        const r = (o.r - k * 9) * z; if (r <= 0) continue;
        g.globalAlpha = a * (1 - k * 0.3); g.lineWidth = (3.5 - k) * z;
        g.beginPath();
        if (o.abre === null) g.arc(sx, sy, r, 0, 7);
        else g.arc(sx, sy, r, o.ang - o.abre, o.ang + o.abre);
        g.stroke();
      }
      g.restore();
    },
  },
  amplificador: {   // en el suelo; al empezar cada turno suelta 4 ondas hacia su lado
    paso(o) {
      o.t++;
      if (o.y > AGUA_Y) { chapuzon(o.x, 15); o.muerto = true; return; }
      fisicaObjeto(o, 0.1, 0.5);
      if (J.turnos !== o.turno && J.fase === 'turno') { o.turno = J.turnos; o.emite = 1; o.activo = true; o.pillados = new Set(); }
      if (o.emite) {
        o.emite++;
        if (o.emite % 16 === 2) {
          lanzaOnda(o.x + Math.cos(o.ang) * 16, o.y - 10 + Math.sin(o.ang) * 16, { ang: o.ang, abre: AMPLI_ABRE, rmax: AMPLI_R, fuerza: AMPLI_FUERZA, pillados: o.pillados, col: pick(['#ffe066', '#ff9f1c', '#9ad8ff']) });
          tono(80, 60, 0.25, 'square', 0.12); chasquido(0.06, 0.2, 300);
          J.temblor = Math.max(J.temblor, 2);
        }
        if (o.emite > 66) {
          o.emite = 0; o.activo = false;
          if (--o.restan <= 0) { this.rompe(o, 'SE HA FUNDIDO'); return; }
          rotulo(`QUEDAN ${o.restan}`, o.x, o.y - 36, { col: '#ffe066', vida: 50 });
        }
      }
    },
    diana(o, x, y, m) { return Math.hypot(o.x - x, o.y - y) < m + 16; },
    golpe(o) { this.rompe(o); },
    explosion(o) { this.rompe(o); },
    rompe(o, texto = '¡AMPLI ROTO!') {
      o.muerto = true; o.activo = false; rotulo(texto, o.x, o.y - 30, { tam: 1.5, col: '#e0e0e8', vida: 50 }); chasquido(0.2, 0.3, 600);
      for (let i = 0; i < 14; i++) particula({ tipo: 'tierra', x: o.x, y: o.y, vx: rnd(-3, 3), vy: rnd(-4, -1), g: G, r: rnd(1, 2.5), col: pick(['#1a1a20', '#3a3a44', '#ff9f1c']), vida: 50 });
    },
    dibuja(o) {
      const vibra = o.emite ? Math.sin(o.emite * 1.7) * 1.2 : 0;
      enMundo(o.x, o.y + 2, () => { g.scale(1 + vibra * 0.02, 1 - vibra * 0.02); if (!pintaFiera('amplificador', 46, true)) { RR(-14, -28, 28, 28, '#14101a'); elipse(0, -14, 9, 9, '#3a3a44'); } }, 0, o.dir);
    },
  },
  murcielago: {   // cruza volando ondulando y suelta ultrasonidos en círculo
    paso(o) {
      o.t++;
      o.x += o.dir * 2.6; o.y = o.y0 + Math.sin(o.t / 22) * 40;
      if (o.t % ULTRA_CADA === 10) {
        lanzaOnda(o.x, o.y, { rmax: ULTRA_R, fuerza: ULTRA_FUERZA, salvo: o.t < 90 ? o.dueño : null, col: '#c8a0ff' });
        tono(3200, 4200, 0.08, 'sine', 0.03);
      }
      if (o.x < -200 || o.x > MW + 200 || o.t > 720) o.muerto = true;
    },
    dibuja(o) {
      const aleteo = Math.sin(o.t * 0.5);
      enMundo(o.x, o.y, () => { g.scale(1, 0.85 + aleteo * 0.15); if (!pintaFiera('ultrasonido', 72)) { elipse(0, 0, 8, 6, '#3a1a4a'); elipse(-12, -2, 10, 3, '#5a2a6a'); elipse(12, -2, 10, 3, '#5a2a6a'); } }, 0, o.dir);
    },
  },
  portal: {   // se encoge en un portal verde y sale por el otro
    paso(o) {
      o.t++;
      const c = o.cuc, t = o.t;
      if (t === 1) { c.congelado = true; c.vx = c.vy = 0; }
      if (t > 20 && t <= 45) c.oculto = (t - 20) / 25;
      if (t === 46) { c.x = o.dx; c.y = o.dy + ALTO_CUC / 2; c.dir = o.dx >= o.ox ? 1 : -1; tono(900, 300, 0.3, 'sine', 0.08); }
      if (t > 50 && t <= 75) c.oculto = 1 - (t - 50) / 25;
      if (t === 76) { c.oculto = 0; c.congelado = false; c.estado = 'aire'; c.vx = c.dir * 1.5; c.vy = -1; c.cima = c.y; rotulo('¡FIUUU!', o.dx, o.dy - 40, { tam: 1.5, col: '#7aff6a', vida: 50 }); }
      if (t > 20 && t < 80 && t % 3 === 0) for (const [x, y] of [[o.ox, o.oy], [o.dx, o.dy]]) particula({ tipo: 'chispa', x: x + rnd(-16, 16), y: y + rnd(-24, 24), vx: rnd(-1, 1), vy: rnd(-1, 1), r: rnd(1, 2), vida: 20, g: 0, col: pick(['#7aff6a', '#c8ff9a', '#2ad04a']) });
      if (t >= 100) o.muerto = true;
      [o.x, o.y] = t < 46 ? [o.ox, o.oy] : [o.dx, o.dy];   // la cámara mira primero un portal y luego el otro
    },
    dibuja(o) {
      const t = o.t, ab = k => clamp(k, 0, 1);
      const verPortal = (x, y, s) => {
        if (s <= 0) return;
        enMundo(x, y, () => {
          g.scale(s * (1 + Math.sin(t / 4) * 0.04), s);
          if (!pintaFiera('portal', 64)) { elipse(0, 0, 18, 26, '#2ad04a'); elipse(0, 0, 12, 20, '#c8ff9a'); }
        });
      };
      verPortal(o.ox, o.oy, ab(t / 15) * ab((95 - t) / 15) * (t < 60 ? 1 : ab((70 - t) / 10)));
      verPortal(o.dx, o.dy, t < 30 ? 0 : ab((t - 30) / 15) * ab((100 - t) / 15));
    },
  },
  bandera: {   // tapa al personaje; en su siguiente turno solo se ve el escudo y suena el himno; luego se quita
    paso(o) {
      o.t++;
      const v = o.c;
      if (!vivo(v)) { this.quita(o); return; }
      if (J.actual === v && J.turnos !== o.puesta && ['inicio', 'turno', 'control'].includes(J.fase)) {
        if (!o.ciego) { o.ciego = true; Himno.toca(Musica.actual); }
      } else if (o.ciego) this.quita(o);
    },
    quita(o) {
      o.muerto = true; o.c.bandera = false;
      if (o.ciego) { if (!Himno.suena()) Musica.toca(Himno.despues && Himno.despues !== 'himno' ? Himno.despues : pick(PELEAS)); rotulo('¡FUERA BANDERA!', o.c.x, o.c.y - ALTO_CUC - 30, { tam: 1.5, col: '#ff8a1c', vida: 60 }); }
    },
    dibuja(o) {
      const v = o.c; if (!vivo(v)) return;
      enMundo(v.x, v.y + 2, () => {
        g.rotate(Math.sin(o.t / 15) * 0.03);
        if (!pintaFiera('bandera', ALTO_CUC * 1.15, true)) { RR(-14, -ALTO_CUC - 4, 28, ALTO_CUC + 4, '#ff8a1c'); RR(-14, -ALTO_CUC / 2, 28, 8, '#14101a'); }
      });
    },
  },
});
ROMPIBLES.push('amplificador');

// borrachos: los de la cordà explotan más fuerte (dano/radio) y todos hacen el doble que antes (40)
// (la explosión está en bichos.js y lee o.dano y o.radio)

// la pantalla del que lleva la bandera: solo el escudo (juego.js la llama después del marcador)
{
  // difuminado barato y que va en todos los navegadores: se encoge la pantalla y se vuelve a estirar suavizando
  const borrosos = [document.createElement('canvas'), document.createElement('canvas')];
  const difumina = () => {
    const cv = g.canvas, W = cv.width, H = cv.height, [a, b] = borrosos;
    a.width = Math.max(1, Math.round(W / 2.5)); a.height = Math.max(1, Math.round(H / 2.5));
    b.width = Math.max(1, Math.round(W / 5)); b.height = Math.max(1, Math.round(H / 5));
    const ga = a.getContext('2d'), gb = b.getContext('2d');
    ga.imageSmoothingEnabled = gb.imageSmoothingEnabled = true;
    ga.drawImage(cv, 0, 0, a.width, a.height); gb.drawImage(a, 0, 0, b.width, b.height);
    ga.clearRect(0, 0, a.width, a.height); ga.drawImage(b, 0, 0, a.width, a.height);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(a, 0, 0, W, H);
    g.fillStyle = 'rgba(20,16,26,.2)'; g.fillRect(0, 0, W, H); g.restore();
  };
  pantallaBandera = function () {
    const b = J.obj.find(o => o.tipo === 'bandera' && o.ciego && !o.muerto);
    if (!b) return;
    difumina();   // el escenario se ve, pero muy borroso: se puede jugar, aunque cuesta saber dónde está cada uno
    // el escudo va siempre encima del que lleva la bandera, aunque la cámara mire a otro sitio, y lo tapa entero
    const v = b.c, [ex, ey] = aPantalla(v.x, v.y - ALTO_CUC / 2);
    const lado = Math.max(Math.min(PW, PH) * 0.45, ALTO_CUC * Z() * 2.6) * (1 + Math.sin(J.t / 12) * 0.02), im = imagenArma('escudo');
    g.save(); g.translate(ex, ey);
    if (im) { const s = lado / Math.max(im.naturalWidth, im.naturalHeight); g.imageSmoothingEnabled = true; g.drawImage(im, -im.naturalWidth * s / 2, -im.naturalHeight * s / 2, im.naturalWidth * s, im.naturalHeight * s); }
    else { g.fillStyle = '#ff8a1c'; g.beginPath(); g.arc(0, 0, lado / 2, 0, 7); g.fill(); }
    g.restore();
    txt('¡AMUNT VALÈNCIA!', PW / 2, PH * 0.88, { tam: 2.5, col: '#ff8a1c', alinea: 'centro', sombra: true });
    if (J.actual) txt(`TURNO DE ${J.actual.p.nombre}`, PW / 2, PH * 0.06, { tam: 2.5, col: J.actual.eq.col, alinea: 'centro', sombra: true });
  };
}

// la alcantarilla ahora traga a un rival y lo saca donde digas
{
  const grupo = n => GRUPOS.find(gr => gr.nombre === n);
  grupo('MOVERSE').ids.push('portales');
  grupo('LANZAR').ids.push('ultrasonido');
  grupo('SUPERDESTRUCTIVAS').ids.push('corda'); ARMA.corda.super = true;   // la cordà es superdestructiva: sale en las cajas o al final
  grupo('TRAMPAS').ids.push('amplificador');
  Object.assign(DESTRUCCION, { amplificador: 4.5, ultrasonido: 4, portales: 3.5, corda: 6, amunt: 4 });
  const orden = a => { const gi = GRUPOS.findIndex(gr => gr.nombre === grupoDe(a)), ii = GRUPOS[gi].ids.indexOf(a.id); return gi * 1000 + (ii < 0 ? 500 + ARMAS.indexOf(a) : (DESTRUCCION[a.id] ?? 5) * 20 + ii); };
  const ord = [...ARMAS].sort((a, b) => orden(a) - orden(b));
  ARMAS.length = 0; ARMAS.push(...ord);
}
