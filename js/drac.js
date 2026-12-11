'use strict';
// =====================================================================
//  2026-12-11:
//   · LES SET BOLES DEL DRAC: caen del cielo en paracaídas como las cajas. El equipo que junta las 7
//     invoca al drac: el cielo se pone negro, sale un dragón gigante y el equipo elige cualquier arma.
//   · TRIANGLE D'ENERGIA MORTAL: manos en triángulo delante de la cara y una onda que empuja a todos los
//     de delante, como el amplificador pero mucho más fuerte.
//   · MOS DEL SOL: manos a la cabeza y la pantalla se queda en blanco. Pasa el turno y durante el turno
//     del siguiente se va despejando poco a poco: tarda 80 segundos en verse normal.
//   · En UNA SOLA ARMA: a los 5 turnos salen el taladro y la perforadora (2 de cada) y a los 10 el extintor (2).
// =====================================================================
const BOLAS_N = 7, BOLA_PROB = 0.3;
const TRIANGLE_R = 700, TRIANGLE_FUERZA = 19, TRIANGLE_ABRE = 0.6;
const SOL_FUNDIDO = 80 * 60;   // fotogramas que tarda en volver a verse bien

{
  const nuevas = [
    { id: 'triangle', nombre: "TRIANGLE D'ENERGIA MORTAL", tipo: 'accion', municion: 1, desc: 'MANOS EN TRIÁNGULO Y UNA ONDA BRUTAL QUE EMPUJA A TODOS LOS QUE TIENES DELANTE. COMO EL AMPLIFICADOR PERO MUCHO MÁS FUERTE.' },
    { id: 'mosdelsol', nombre: 'MOS DEL SOL', tipo: 'accion', municion: 1, desc: 'UN FOGONAZO QUE DEJA LA PANTALLA EN BLANCO. PASA EL TURNO Y EL SIGUIENTE NO VE NADA: TARDA 80 SEGUNDOS EN DESPEJARSE.' },
  ];
  for (const a of nuevas) { ARMAS.push(a); ARMA[a.id] = a; }
  Object.assign(SPEC_IMG, { triangle: { t: 26 }, mosdelsol: { t: 26 } });
}

// ---------------------------------------------------------------------
//  Las dos armas
// ---------------------------------------------------------------------
Object.assign(ESP, {
  triangle(c) {
    c.accion = { pose: 'gana0', t: 70 };
    J.obj.push({ tipo: 'triangle', cuc: c, t: 0, activo: true, pillados: new Set() });
    rotulo("¡TRIANGLE D'ENERGIA MORTAL!", c.x, c.y - ALTO_CUC - 34, { tam: 1.5, grad: DEGRADADO.oro, vida: 80 });
    tono(300, 120, 0.5, 'sawtooth', 0.05);
    return 'retirada';
  },
  mosdelsol(c) {
    c.accion = { pose: 'gana0', t: 50 };
    J.sol = { turno: J.turnos || 0, t0: null };
    rotulo('¡MOS DEL SOL!', c.x, c.y - ALTO_CUC - 34, { tam: 2, col: '#fff6c2', vida: 60 });
    tono(1800, 2400, 0.6, 'sine', 0.08); chasquido(0.3, 0.4, 6000, null, null, 'highpass');
    return 'espera';   // ya no hace nada más este turno
  },
});

// ---------------------------------------------------------------------
//  Objetos: el triángulo cargando, y las bolas
// ---------------------------------------------------------------------
const estrellaBola = (x, y, r, col) => {
  g.fillStyle = col; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath(); g.fill();
};
// una bola naranja con n estrellas rojas, centrada en 0,0 y de radio r (unidades del dibujo)
function dibujoBola(n, r) {
  const gr = g.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
  gr.addColorStop(0, '#fff2b0'); gr.addColorStop(0.35, '#ffb330'); gr.addColorStop(1, '#d9620a');
  g.fillStyle = '#5a2000'; g.beginPath(); g.arc(0, 0, r + 1, 0, 7); g.fill();
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  const pos = { 1: [[0, 0]], 2: [[-0.3, 0], [0.3, 0]], 3: [[0, -0.3], [-0.3, 0.22], [0.3, 0.22]], 4: [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]],
    5: [[0, 0], [-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]], 6: [[-0.3, -0.36], [0.3, -0.36], [-0.42, 0], [0.42, 0], [-0.3, 0.36], [0.3, 0.36]],
    7: [[0, 0], [-0.3, -0.38], [0.3, -0.38], [-0.46, 0], [0.46, 0], [-0.3, 0.38], [0.3, 0.38]] }[n] || [[0, 0]];
  for (const [px, py] of pos) estrellaBola(px * r, py * r, r * (n === 1 ? 0.42 : 0.2), '#d61a10');
  g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-r * 0.4, -r * 0.45, r * 0.22, r * 0.12, -0.6, 0, 7); g.fill();
}

Object.assign(OBJETOS, {
  triangle: {
    paso(o) {
      const c = o.cuc; o.t++;
      if (o.t % 3 === 0) particula({ tipo: 'chispa', x: c.x + c.dir * 14 + rnd(-6, 6), y: c.y - ALTO_CUC + 8 + rnd(-6, 6), vx: rnd(-0.6, 0.6), vy: rnd(-0.6, 0.6), r: 1.4, vida: 18, col: pick(['#fff6c2', '#ffe14a']) });
      // tres ondas seguidas, empujando una sola vez a cada uno
      if ([30, 40, 50].includes(o.t)) {
        lanzaOnda(c.x + c.dir * 20, c.y - ALTO_CUC + 14, { ang: c.dir > 0 ? 0 : Math.PI, abre: TRIANGLE_ABRE, rmax: TRIANGLE_R, fuerza: TRIANGLE_FUERZA, salvo: c, pillados: o.pillados, col: pick(['#ffe14a', '#fff6c2', '#ffb330']) });
        tono(70, 40, 0.35, 'square', 0.14); chasquido(0.15, 0.3, 300); J.temblor = Math.max(J.temblor, 8);
      }
      if (o.t > 60) { o.muerto = true; o.activo = false; }
    },
    dibuja(o) {
      const c = o.cuc, k = Math.min(1, o.t / 25), p = 1 + Math.sin(o.t * 0.6) * 0.1;
      enMundo(c.x + c.dir * 16, c.y - ALTO_CUC + 10, () => {
        g.globalAlpha = 0.85 * k;
        elipse(0, 0, 16 * p * k, 16 * p * k, 'rgba(255,225,74,.35)');
        g.strokeStyle = '#fff6c2'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, -9 * k); g.lineTo(8 * k, 6 * k); g.lineTo(-8 * k, 6 * k); g.closePath(); g.stroke();
        g.globalAlpha = 1;
      });
    },
  },
});

// las bolas caen como las cajas: son cajas de clase 'bola' con su número
{
  const caja = OBJETOS.caja, dibuja0 = caja.dibuja, explosion0 = caja.explosion;
  caja.explosion = o => { if (o.clase !== 'bola') explosion0.call(caja, o); };   // a las bolas no les pasa nada
  caja.dibuja = function (o) {
    if (o.clase !== 'bola') return dibuja0.call(this, o);
    enMundo(o.x, o.y + o.r, () => {
      if (o.paracaidas && imagenArma('paracaidas')) { g.save(); g.rotate(Math.sin(o.t / 25) * 0.12); g.translate(0, -20); pintaImg('paracaidas', 62, true); g.restore(); }
      g.save(); g.translate(0, -10); elipse(0, 0, 14, 14, `rgba(255,190,60,${0.18 + 0.1 * Math.sin(o.t / 8)})`); dibujoBola(o.n, 9); g.restore();
    });
  };
}
function bolasLibres() {
  const usadas = new Set();
  for (const e of J.equipos) for (const n of e.bolas || []) usadas.add(n);
  for (const o of J.obj) if (o.tipo === 'caja' && o.clase === 'bola' && !o.muerto) usadas.add(o.n);
  return Array.from({ length: BOLAS_N }, (_, i) => i + 1).filter(n => !usadas.has(n));
}
function soltarBola() {
  const libres = bolasLibres(); if (!libres.length) return false;
  let x = rnd(150, MW - 150);
  for (let k = 0; k < 20; k++) { const y = Terreno.sueloBajo(x, 0); if (y < AGUA_Y) break; x = rnd(150, MW - 150); }
  const suelo = Terreno.sueloBajo(x, 0);
  J.obj.push({ tipo: 'caja', clase: 'bola', n: pick(libres), x, y: Math.max(-60, suelo - 380), vx: 0, vy: 0, r: 9, paracaidas: true, activo: true, camara: true, t: 0 });
  aviso('¡CAE UNA BOLA DEL DRAC!'); tono(900, 1300, 0.2, 'triangle', 0.08);
  return true;
}

// ---------------------------------------------------------------------
//  Lo que se engancha al juego (juego.js se carga después de este archivo)
// ---------------------------------------------------------------------
window.addEventListener('DOMContentLoaded', () => {
  // coger una bola
  const recoge0 = recogeCaja;
  recogeCaja = function (c, o) {
    if (o.clase !== 'bola') return recoge0(c, o);
    o.muerto = true;
    const eq = c.eq; eq.bolas = eq.bolas || [];
    if (!eq.bolas.includes(o.n)) eq.bolas.push(o.n);
    rotulo(`BOLA DE ${o.n} ${o.n === 1 ? 'ESTRELLA' : 'ESTRELLAS'}`, c.x, c.y - ALTO_CUC - 24, { col: '#ffb330', tam: 1.5, vida: 90 });
    aviso(`LOS ${eq.nombre} TIENEN ${eq.bolas.length} DE 7 BOLAS DEL DRAC`);
    SONIDO.ok(); for (let i = 0; i < 16; i++) particula({ tipo: 'chispa', x: o.x, y: o.y - 10, vx: rnd(-2, 2), vy: rnd(-3, -0.5), r: 1.6, vida: 34, col: pick(['#ffb330', '#fff2b0', '#d61a10']) });
    if (eq.bolas.length >= BOLAS_N && !J.deseo) { J.deseo = { eq, t: 0, sel: 0, elegido: null, fin: 0 }; J.aviso = null; J.rotulos = []; titulo && titulo('¡LAS 7 BOLAS DEL DRAC!', DEGRADADO.oro, 2.5, 120); }
  };

  // cada turno nuevo: a veces cae una bola, y lo de UNA SOLA ARMA
  const turno0 = empiezaTurno;
  empiezaTurno = function () {
    turno0();
    if (J.pantalla !== 'partida' || J.deseo) return;
    if (J.armaUnica) {
      const extra = (n, ids, texto) => {
        if ((J.turnos || 0) < n || (J.equipos.extras || []).includes(n)) return;
        (J.equipos.extras = J.equipos.extras || []).push(n);
        for (const e of J.equipos) for (const id of ids) if (id !== J.armaUnica) (e.cajas = e.cajas || {})[id] = (e.cajas[id] || 0) + 2;
        aviso(texto);
      };
      extra(5, ['taladro', 'perforadora'], 'TODOS TIENEN 2 TALADROS Y 2 PERFORADORAS');
      extra(10, ['extintor'], 'TODOS TIENEN 2 EXTINTORES');
    }
    if ((J.turnos || 0) >= 2 && (Math.random() < BOLA_PROB || PARAMS.has('bolas'))) soltarBola();
  };

  // la invocación del drac: el juego se para hasta que el equipo elige su arma
  const paso0 = pasoPartida;
  pasoPartida = function () {
    const d = J.deseo;
    if (!d) { if (J.sol) pasoSol(); return paso0(); }
    d.t++;
    if (d.t === 1) { Musica.para && Musica.para(); tono(60, 40, 2.5, 'sawtooth', 0.12); J.temblor = 20; }
    if (d.t === 100) { tono(90, 140, 1.2, 'square', 0.1); }
    if (d.fin) { if (++d.fin > 120) { J.deseo = null; Musica.toca && Musica.toca(pick(PELEAS)); } return; }
    if (d.t < 140) return;
    if (d.t === 140) J.titulo = null;   // que no tape el menú
    const lista = armasDeseo(), cols = 8;
    if (Entrada.pulsa('der')) d.sel = Math.min(lista.length - 1, d.sel + 1);
    if (Entrada.pulsa('izq')) d.sel = Math.max(0, d.sel - 1);
    if (Entrada.pulsa('aba')) d.sel = Math.min(lista.length - 1, d.sel + cols);
    if (Entrada.pulsa('arr')) d.sel = Math.max(0, d.sel - cols);
    if (Entrada.pulsa('izq') || Entrada.pulsa('der') || Entrada.pulsa('arr') || Entrada.pulsa('aba')) SONIDO.menu();
    if (Entrada.pulsa('fuego') || Entrada.pulsa('aceptar')) {
      const a = lista[d.sel]; d.elegido = a; d.fin = 1;
      if (J.armaUnica) (d.eq.cajas = d.eq.cajas || {})[a.id] = (d.eq.cajas[a.id] || 0) + 1;
      else d.eq.municion[a.id] = (d.eq.municion[a.id] || 0) + 1;
      d.eq.bolas = [];   // las bolas se esparcen otra vez por el mundo
      aviso(`LOS ${d.eq.nombre} TIENEN ${a.nombre}`); SONIDO.ok(); Entrada.limpia();
    }
  };

  // el cielo negro y el dragón, detrás del terreno
  const fondo0 = dibujaFondo;
  dibujaFondo = function (esc) {
    fondo0(esc);
    const d = J.deseo; if (!d) return;
    const k = d.fin ? Math.max(0, 1 - d.fin / 120) : Math.min(1, d.t / 60);
    g.fillStyle = `rgba(4,4,10,${0.94 * k})`; g.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 60; i++) { const y = ((i * 71.3) % 100) / 100 * PH * 0.7; g.fillStyle = `rgba(255,255,255,${0.6 * k * (0.5 + 0.5 * Math.sin(J.t / 20 + i))})`; g.fillRect((i * 997) % PW, y, 2, 2); }   // estrellas
  };

  // el menú del deseo, encima de todo; y el fogonazo del sol, por encima del mundo pero debajo del marcador
  const dibuja0 = dibujaPartida;
  dibujaPartida = function () {
    dibuja0();
    const d = J.deseo; if (!d) return;
    dibujaDrac(d.fin ? 1 - d.fin / 120 : Math.min(1, d.t / 130), d.t);   // el dragón, delante de todo
    dibujaDeseo(d);
  };
  const marcador0 = dibujaMarcador;
  dibujaMarcador = function () {
    if (J.sol) { const a = alfaSol(); if (a > 0) { g.fillStyle = `rgba(255,255,250,${a})`; g.fillRect(0, 0, PW, PH); } }
    marcador0();
    bolasEnMarcador();
  };
});

// ---------------------------------------------------------------------
//  Mos del sol: blanco hasta que acaba el turno de quien lo usa, y luego se despeja en 80 segundos
// ---------------------------------------------------------------------
function pasoSol() {
  const s = J.sol;
  if (s.t0 === null && (J.turnos || 0) > s.turno) s.t0 = J.t;
  if (s.t0 !== null && J.t - s.t0 > SOL_FUNDIDO) J.sol = null;
}
function alfaSol() {
  const s = J.sol; if (!s) return 0;
  if (s.t0 === null) return 1;
  const f = (J.t - s.t0) / SOL_FUNDIDO;
  return Math.max(0, 1 - f) ** 0.6;   // al principio se despeja muy poco a poco
}

// ---------------------------------------------------------------------
//  Las bolas de cada equipo, al lado de su barra de vida
// ---------------------------------------------------------------------
function bolasEnMarcador() {
  if (!J.equipos) return;
  const bw = 60 * U, bh = 7 * U, total = J.equipos.length * (bh + 3 * U);
  let y = PH - total - 4 * U;
  for (const e of J.equipos) {
    const bolas = (e.bolas || []).slice().sort((a, b) => a - b);
    bolas.forEach((n, i) => { g.save(); g.translate(PW / 2 + bw / 2 + (6 + i * 8) * U, y + bh / 2); g.scale(U * 0.36, U * 0.36); dibujoBola(n, 9); g.restore(); });
    y += bh + 3 * U;
  }
}

// ---------------------------------------------------------------------
//  El drac: un dragón serpiente gigante dibujado a mano (en pantalla, detrás del terreno)
// ---------------------------------------------------------------------
function dibujaDrac(a, t) {
  if (a <= 0) return;
  const baja = (1 - a) * PH * 1.1;
  const punto = s => [PW * (-0.08 + 0.72 * s) + Math.sin(s * 8.5 + t * 0.02) * PW * 0.09,
    PH * (1.15 - 0.92 * s) + Math.cos(s * 6.3 + t * 0.017) * PH * 0.13 + baja];
  const radio = s => PH * (0.018 + 0.038 * Math.sin(Math.min(1, s * 1.25) * Math.PI / 2));
  const N = 90;
  // el cuerpo, de la cola a la cabeza
  for (let i = 0; i <= N; i++) {
    const s = i / N, [x, y] = punto(s), r = radio(s);
    g.fillStyle = '#0d2a10'; g.beginPath(); g.arc(x, y, r + 3, 0, 7); g.fill();
  }
  for (let i = 0; i <= N; i++) {
    const s = i / N, [x, y] = punto(s), r = radio(s);
    g.fillStyle = i % 4 < 2 ? '#2f8f3a' : '#3aa444'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = 'rgba(240,220,120,.85)'; g.beginPath(); g.arc(x + r * 0.25, y + r * 0.35, r * 0.5, 0, 7); g.fill();   // la tripa
    if (i % 6 === 0 && i < N - 4) {   // las crestas del lomo
      const [x2, y2] = punto(Math.min(1, s + 0.01)), ang = Math.atan2(y2 - y, x2 - x) - Math.PI / 2;
      g.fillStyle = '#b8402a'; g.beginPath(); g.moveTo(x + Math.cos(ang) * r * 0.6, y + Math.sin(ang) * r * 0.6);
      g.lineTo(x + Math.cos(ang - 0.25) * r * 1.9, y + Math.sin(ang - 0.25) * r * 1.9); g.lineTo(x + Math.cos(ang + 0.5) * r * 0.9, y + Math.sin(ang + 0.5) * r * 0.9); g.fill();
    }
  }
  // la cabeza
  const [hx, hy] = punto(1), [px, py] = punto(0.97), ang = Math.atan2(hy - py, hx - px), R = radio(1) * 1.7;
  g.save(); g.translate(hx, hy); g.rotate(ang * 0.35);
  // cuernos
  g.strokeStyle = '#e8d8a0'; g.lineWidth = R * 0.18; g.lineCap = 'round';
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-R * 0.3, -R * 0.5); g.quadraticCurveTo(-R * 1.1, -R * (1.2 + 0.2 * s), -R * 1.6, -R * (0.7 + 0.5 * s)); g.stroke(); }
  // melena
  for (let i = 0; i < 7; i++) { const aa = Math.PI * (0.55 + i * 0.13); elipse(Math.cos(aa) * R * 0.9 - R * 0.3, Math.sin(aa) * R * 0.7, R * 0.4, R * 0.18, '#b8402a', aa); }
  // cráneo y morro
  elipse(0, 0, R * 1.05, R * 0.8, '#0d2a10'); elipse(0, 0, R, R * 0.75, '#3aa444');
  elipse(R * 0.95, R * 0.12, R * 0.75, R * 0.42, '#0d2a10'); elipse(R * 0.95, R * 0.1, R * 0.7, R * 0.38, '#3aa444');
  elipse(R * 0.9, R * 0.42, R * 0.6, R * 0.16, '#24702e');   // la mandíbula
  for (let i = 0; i < 4; i++) { g.fillStyle = '#fffbe8'; g.beginPath(); const tx = R * (0.5 + i * 0.25); g.moveTo(tx, R * 0.3); g.lineTo(tx + R * 0.06, R * 0.45); g.lineTo(tx + R * 0.12, R * 0.3); g.fill(); }
  elipse(R * 1.55, R * 0.02, R * 0.08, R * 0.06, '#0d2a10');   // la nariz
  // ojos rojos que brillan
  const brillo = 0.6 + 0.4 * Math.sin(t / 7);
  elipse(R * 0.35, -R * 0.28, R * 0.32, R * 0.2, `rgba(255,40,20,${0.35 * brillo})`);
  elipse(R * 0.35, -R * 0.28, R * 0.2, R * 0.11, '#ff2a14'); elipse(R * 0.4, -R * 0.3, R * 0.07, R * 0.07, '#ffffff');
  // bigotes largos que se mueven
  g.strokeStyle = '#e8d8a0'; g.lineWidth = R * 0.07;
  for (const s of [0, 1]) { g.beginPath(); g.moveTo(R * 1.4, R * 0.15); g.bezierCurveTo(R * 2.2, R * (0.4 + s * 0.4) + Math.sin(t / 15 + s) * R * 0.3, R * 2.6, -R * (0.2 - s * 0.9), R * 3.2, R * (0.3 + s * 0.6) + Math.sin(t / 11 + s) * R * 0.4); g.stroke(); }
  g.restore();
}

// la lista para elegir: todas las armas que existen (menos pasar, rendirse y las prohibidas en la familiar)
function armasDeseo() {
  return ARMAS.filter(a => a.id !== 'pasar' && a.id !== 'toalla' && !(typeof OCULTAS !== 'undefined' && OCULTAS.has(a.id)));
}
function dibujaDeseo(d) {
  if (d.t < 140 || d.fin > 60) return;
  g.fillStyle = 'rgba(4,4,10,.55)'; g.fillRect(0, 0, PW, PH);
  const lista = armasDeseo(), cols = 8, cs = Math.min(44 * U, PW * 0.8 / cols), filas = Math.ceil(lista.length / cols);
  const visibles = Math.max(2, Math.floor((PH * 0.5) / cs)), filaSel = Math.floor(d.sel / cols), f0 = clamp(filaSel - Math.floor(visibles / 2), 0, Math.max(0, filas - visibles));
  const w = cols * cs, x0 = PW / 2 - w / 2, y0 = PH * 0.3;
  txt('¡EL DRAC OS CONCEDE UN DESEO!', PW / 2, PH * 0.08, { tam: 2.5, col: DEGRADADO.oro, alinea: 'centro', sombra: true });
  txt(`LOS ${d.eq.nombre}: ELEGID EL ARMA QUE QUERÁIS`, PW / 2, PH * 0.08 + 32 * U, { tam: 1.5, col: d.eq.col, alinea: 'centro', sombra: true });
  g.fillStyle = 'rgba(8,6,14,.82)'; g.fillRect(x0 - 6 * U, y0 - 6 * U, w + 12 * U, visibles * cs + 40 * U);
  for (let i = f0 * cols; i < Math.min(lista.length, (f0 + visibles) * cols); i++) {
    const a = lista[i], x = x0 + (i % cols) * cs, y = y0 + (Math.floor(i / cols) - f0) * cs;
    if (i === d.sel) { g.fillStyle = 'rgba(255,210,63,.35)'; g.fillRect(x, y, cs, cs); g.strokeStyle = '#ffd23f'; g.lineWidth = 2 * U; g.strokeRect(x, y, cs, cs); }
    g.save(); g.translate(x + cs / 2, y + cs / 2); g.scale(cs / 34, cs / 34); dibujoArma(a.id, 0, 'icono'); g.restore();
  }
  const a = lista[d.sel];
  if (a) txt(a.nombre, PW / 2, y0 + visibles * cs + 10 * U, { tam: 1.5, col: '#ffffff', alinea: 'centro' });
  txt({ teclado: 'FLECHAS ELEGIR · ESPACIO PEDIR EL DESEO', mando: 'CRUCETA ELEGIR · A PEDIR EL DESEO' }[Entrada.control] || 'FLECHAS ELEGIR · DISPARA PEDIR EL DESEO', PW / 2, PH - 16 * U, { col: '#ffe066', alinea: 'centro', sombra: true });
}

// ---------------------------------------------------------------------
//  BASTÓ MÀGIC: un palo que crece debajo del personaje y lo sube; luego se inclina hacia un lado
//  y va cayendo despacio, para llevarlo lejos. Arriba y abajo: más largo o más corto. Izquierda y
//  derecha: inclinarlo. Disparar o saltar: bajarse.
// ---------------------------------------------------------------------
const BASTO_MAX = 760, BASTO_VEL = 4, BASTO_TIEMPO = 15 * 60;
{
  const a = { id: 'basto', nombre: 'BASTÓ MÀGIC', tipo: 'usa', municion: 2, desc: 'UN PALO MARRÓN QUE CRECE CONTIGO ENCIMA. ARRIBA Y ABAJO LO ALARGAN O ACORTAN, IZQUIERDA Y DERECHA LO INCLINAN Y TE VAS DE LADO. DISPARA O SALTA PARA BAJARTE.' };
  ARMAS.push(a); ARMA[a.id] = a; SPEC_IMG.basto = { t: 30 };
}
ESP.basto = function (c) {
  c.basto = true; c.vx = c.vy = 0; c.cuerda = null; c.golpe = null; c.accion = null;
  J.obj.push({ tipo: 'basto', control: true, cuc: c, x: c.x, y: c.y, bx: c.x, by: c.y, largo: 4, ang: 0, va: 0, t: 0, activo: true, camara: true });
  rotulo('¡CREIX, BASTÓ!', c.x, c.y - ALTO_CUC - 30, { tam: 1.5, col: '#ffd23f', vida: 60 });
  tono(300, 600, 0.3, 'triangle', 0.06);
  return 'carro';
};
OBJETOS.basto = {
  paso(o) {
    const c = o.cuc; o.t++;
    if (o.suelta) { if (++o.suelta > 30) o.muerto = true; return; }
    if (!vivo(c)) { this.baja(o); return; }
    o.x = c.x; o.y = c.y;   // para la cámara
    // más largo o más corto
    const antes = o.largo;
    if (Entrada.tiene('arr')) o.largo = Math.min(BASTO_MAX, o.largo + BASTO_VEL);
    if (Entrada.tiene('aba')) o.largo = Math.max(4, o.largo - BASTO_VEL);
    // inclinarlo: empujas tú y, cuanto más inclinado, más tira el peso (pero sin caer de golpe)
    const empuje = (Entrada.tiene('der') ? 1 : 0) - (Entrada.tiene('izq') ? 1 : 0);
    o.va += empuje * 0.0006 + Math.sin(o.ang) * 0.00045 * Math.min(1, o.largo / 200);
    o.va *= 0.96; o.va = clamp(o.va, -0.012, 0.012);
    const angAntes = o.ang; o.ang += o.va;
    const x = o.bx + Math.sin(o.ang) * o.largo, y = o.by - Math.cos(o.ang) * o.largo;
    // si choca con algo (techo, pared) o se sale, no pasa de ahí
    if (chocaCuerpo(x, y) || x < 10 || x > MW - 10 || y < ALTO_CUC + 10) { o.largo = antes; o.va = 0; o.ang = angAntes; }
    else { c.x = x; c.y = y; }
    c.estado = 'aire'; c.vx = c.vy = 0; c.cima = c.y;
    if (Math.abs(o.va) > 0.001) c.dir = o.va > 0 ? 1 : -1;
    // bajarse, se cae del todo, o se acaba el tiempo
    if ((o.t > 15 && (Entrada.pulsa('fuego') || Entrada.pulsa('salto'))) || Math.abs(o.ang) > 1.35 || o.t > BASTO_TIEMPO) { this.baja(o); return; }
    if (o.t % 6 === 0 && o.largo !== antes) tono(400 + o.largo * 0.6, 420 + o.largo * 0.6, 0.04, 'triangle', 0.02);
  },
  baja(o) {
    const c = o.cuc;
    c.basto = false; c.estado = 'aire'; c.vx = Math.sin(o.ang) * 1.2; c.vy = 0; c.cima = c.y;
    c.sinCaida = true;   // es para desplazarse: bajarse del palo no hace daño
    o.suelta = 1; o.control = false; o.camara = false; o.activo = false;
    tono(500, 250, 0.2, 'triangle', 0.05);
  },
  dibuja(o) {
    const c = o.cuc, alfa = o.suelta ? 1 - o.suelta / 30 : 1;
    const [x0, y0] = aPantalla(o.bx, o.by), [x1, y1] = aPantalla(o.bx + Math.sin(o.ang) * o.largo, o.by - Math.cos(o.ang) * o.largo), z = Z();
    // un palo marrón cilíndrico: contorno, el marrón y un brillo a un lado para que parezca redondo
    const nx = Math.cos(o.ang) * z, ny = Math.sin(o.ang) * z;   // hacia un lado del palo
    const raya = (w, col, d = 0) => { g.strokeStyle = col; g.lineWidth = w * z; g.beginPath(); g.moveTo(x0 + nx * d, y0 + ny * d); g.lineTo(x1 + nx * d, y1 + ny * d); g.stroke(); };
    g.save(); g.globalAlpha = alfa; g.lineCap = 'butt';
    raya(7, '#2e1a0c'); raya(5.4, '#7a4a24'); raya(2, '#5a3418', 1.6); raya(1.4, '#a8703c', -1.3);
    g.restore();
    if (!o.suelta) { const [cx, cy] = aPantalla(c.x, c.y - ALTO_CUC - 26); txt(String(Math.ceil((BASTO_TIEMPO - o.t) / 60)), cx, cy, { col: '#ffffff', alinea: 'centro' }); }
  },
};
// mientras está en el palo, el personaje no tiene física propia
window.addEventListener('DOMContentLoaded', () => {
  const fisica0 = fisicaCuc;
  fisicaCuc = function (c) {
    if (!c.basto) return fisica0(c);
    c.t++; if (c.accion && c.accion.t > 0) c.accion.t--;
    c.vidaVista += (c.vida - c.vidaVista) * 0.08;
  };
});

// ---------------------------------------------------------------------
//  La sección BOLA DE DRAC en el menú de armas
// ---------------------------------------------------------------------
{
  const DRAC = ['kinton', 'basto', 'kaito', 'kamehame', 'triangle', 'mosdelsol'].filter(id => ARMA[id]);
  for (const gr of GRUPOS) gr.ids = gr.ids.filter(id => !DRAC.includes(id));
  GRUPOS.splice(GRUPOS.findIndex(gr => gr.nombre === 'SUPERDESTRUCTIVAS'), 0, { nombre: 'BOLA DE DRAC', ids: DRAC });
  Object.assign(DESTRUCCION, { triangle: 5, mosdelsol: 4, basto: 3.5 });
  const orden = a => { const gi = GRUPOS.findIndex(gr => gr.nombre === grupoDe(a)), ii = GRUPOS[gi].ids.indexOf(a.id); return gi * 1000 + (ii < 0 ? 500 + ARMAS.indexOf(a) : (DESTRUCCION[a.id] ?? 5) * 20 + ii); };
  const ord = [...ARMAS].sort((a, b) => orden(a) - orden(b));
  ARMAS.length = 0; ARMAS.push(...ord);
}
