'use strict';
// =====================================================================
//  ESPECIALES: un arma propia por personaje (una vez por partida) y las
//  que salen en las cajas. También las cajas, el veneno y los estados raros
//  (invisible, bailando, pantallazo azul...).
// =====================================================================

const HAMBURGUESA = 120;   // ancho en el mundo
const FAROLA = 190;        // alto de la farola de Poti
const BALON = 44;          // diámetro del balón de Dani (el dibujo del icono)
const PATRULLA_V = 3;
const CHUT_V = 11, CHUT_TIEMPO = 5 * 60, CHUT_DAÑO = 30, CHUT_OTRA_VEZ = 45;   // el chut: recto y fortísimo como el kame-hame, rebota 5 segundos
const ESPECIALES = [
  { id: 'moto', de: 'garri', nombre: 'MOTO', tipo: 'usa', desc: '5 SEGUNDOS DE MOTO. CHAFA AL QUE PILLA Y SU HUMO SE QUEDA UNOS TURNOS.' },
  { id: 'ronda', de: 'rubi', nombre: 'RONDA LOCA', tipo: 'accion', desc: 'A TODOS LES SALE UN CHUPITO QUE VA CAMBIANDO 5 SEGUNDOS: JAGGER, CAÇALLA, TÓXICO O NADA. EL QUE QUEDA, LE CAE.' },
  { id: 'ascensor', de: 'moya', nombre: 'ASCENSOR AVERIADO', tipo: 'objetivo', desc: 'ELIGE A UNO: BAJA EL ASCENSOR, SE SUBE, SUBE HASTA ARRIBA DEL TODO Y SE CAE CON ÉL DENTRO.' },
  { id: 'chut', de: 'dani', nombre: 'CHUT', tipo: 'apunta', desc: 'UN CHUT FORTÍSIMO: EL BALÓN VA RECTO, REBOTA EN TODO Y DURA 5 SEGUNDOS.' },
  { id: 'grua', de: 'negro', nombre: 'GRÚA', tipo: 'objetivo', desc: 'COGE A UNO Y LO SUELTA DONDE QUIERAS.' },
  { id: 'piara', de: 'cerdo', nombre: 'PIARA', tipo: 'deja', desc: 'TRES CERDOS. DISPARA PARA REVENTARLOS UNO A UNO.' },
  { id: 'pintura', de: 'miquel', nombre: 'MANO DE PINTURA', tipo: 'objetivo', desc: 'PINTA SUELO NUEVO. NO GASTA EL TURNO.' },
  { id: 'masaje', de: 'silver', nombre: 'MASAJE', tipo: 'objetivo', desc: 'CURA 40 A UNO DE TU EQUIPO.' },
  { id: 'alarma', de: 'heman', nombre: 'ALARMA DE INCENDIO', tipo: 'accion', desc: 'TODOS LOS RIVALES SALTAN DEL SUSTO.' },
  { id: 'pantallazo', de: 'jaume', nombre: 'PANTALLAZO AZUL', tipo: 'accion', desc: 'EL SIGUIENTE EQUIPO PIERDE EL TURNO.' },
  { id: 'cerveza', de: 'pirul', nombre: 'SELECCIÓN DE BIRRAS', tipo: 'carga', desc: 'CINCO BIRRAS BIEN AGITADAS: LATAS, BOTELLINES Y UN TERCIO. REVIENTAN UNO TRAS OTRO CUANDO TÚ DIGAS.' },
  { id: 'cubitos', de: 'prosikito', nombre: 'CUBITOS DE HIELO', tipo: 'apunta', desc: 'DIEZ CUBITOS SEGUIDOS. CADA UNO QUITA 7 Y EL QUE RECIBE UNO SE QUEDA CONGELADO SU SIGUIENTE TURNO.' },
  { id: 'desaparece', de: 'salva', nombre: 'DESAPARECE', tipo: 'usa', desc: 'INVISIBLE E INTOCABLE HASTA SU TURNO.' },
  { id: 'perreo', de: 'concu', nombre: 'PERREO', tipo: 'accion', desc: 'LOS DE CERCA BAILAN Y PIERDEN EL TURNO.' },
  { id: 'patrulla', de: 'manza', nombre: 'COCHE PATRULLA', tipo: 'deja', desc: 'CRUZA ATROPELLANDO AL QUE PILLA. SUBE POR LAS PAREDES Y ANDA POR LOS TECHOS.' },
  { id: 'pollo', de: 'edgar', nombre: 'LLUVIA DE ALITAS', tipo: 'objetivo', desc: 'LLUEVEN ALITAS, HAMBURGUESAS, MUSLOS Y PATATAS. CADA UNO EXPLOTA AL CAER.' },
  { id: 'piso', de: 'timpi', nombre: 'SE VENDE PISO', tipo: 'objetivo', desc: 'EL SUELO DE ESA ZONA SE HUNDE.' },
  { id: 'farola', de: 'poti', nombre: 'FAROLA', tipo: 'directo', desc: 'ARRANCA UNA FAROLA Y LA DEJA CAER.' },
];
for (const e of ESPECIALES) { const a = { ...e, especial: true, municion: 0 }; ARMAS.push(a); ARMA[a.id] = a; }
ICONO_DE.cerveza = 'cerveza';

// Munición: la especial propia vale una vez por partida; las de las cajas son del equipo
function quedan(c, id) {
  if (J.modoJuego === MODO_A_HOSTIAS && !habilitadaAHostias(id)) return 0;
  if (armaPermanente(id)) return Infinity;
  if (J.armaUnica) return id === J.armaUnica ? Infinity : ((c.eq.cajas || {})[id] || 0);   // modo una sola arma: esa y las de las cajas
  const a = ARMA[id], m = c.eq.municion[id] || 0;
  return a.especial ? m + (a.de === c.id && !c.especialUsado && J.especialesListos !== false ? 1 : 0) : m;
}
function gasta(c, id) {
  if (armaPermanente(id)) return;
  if (J.armaUnica) { if (id !== J.armaUnica && c.eq.cajas && c.eq.cajas[id] > 0) c.eq.cajas[id]--; return; }
  const a = ARMA[id];
  if (a.especial && a.de === c.id && !c.especialUsado && J.especialesListos !== false) { c.especialUsado = true; return; }
  if (c.eq.municion[id] !== Infinity) c.eq.municion[id] = Math.max(0, (c.eq.municion[id] || 0) - 1);
}
// devuelve lo gastado si al final no se ha podido usar
function devuelve(c, id) {
  if (armaPermanente(id)) return;
  if (J.armaUnica) { if (id !== J.armaUnica) (c.eq.cajas = c.eq.cajas || {})[id] = ((c.eq.cajas || {})[id] || 0) + 1; return; }
  if (ARMA[id].especial) return;
  if (c.eq.municion[id] !== Infinity) c.eq.municion[id] = (c.eq.municion[id] || 0) + 1;
}
// en el modo una sola arma las cajas traen armas que van de flojas a bestias según avanza la partida
function armaCajaUnica() {
  const ronda = Math.floor((J.turnos || 0) / Math.max(1, J.equipos.length)), tope = Math.min(10, 2.5 + ronda * 0.7);
  const vale = a => a.tipo !== 'pronto' && a.id !== J.armaUnica && !armaPermanente(a.id) && (typeof OCULTAS === 'undefined' || !OCULTAS.has(a.id));
  const nivel = a => DESTRUCCION[a.id] ?? 5;
  const L = ARMAS.filter(a => vale(a) && nivel(a) <= tope && nivel(a) >= tope - 3);
  return pick(L.length ? L : ARMAS.filter(vale)).id;
}
function listaArmas(c) { return ARMAS.filter(a => a.tipo !== 'pronto' && quedan(c, a.id) > 0); }   // las que no tienes no salen: así son sorpresa
const vivo = o => o.estado !== 'muerto' && o.estado !== 'ahogado' && o.vida > 0;

// Utilidades de dibujo en el mundo
function enMundo(x, y, f, ang = 0, dir = 1) {
  const [sx, sy] = aPantalla(x, y), z = Z();
  g.save(); g.translate(sx, sy); g.scale(z * dir, z); if (ang) g.rotate(ang); f(); g.restore();
}
const RR = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function elipse(x, y, rx, ry, c, a = 0) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); }
function corazon(x, y, s, c) {
  g.fillStyle = c; g.beginPath(); g.moveTo(x, y + s * 0.9);
  g.bezierCurveTo(x - s * 1.4, y, x - s * 0.9, y - s * 1.1, x, y - s * 0.4);
  g.bezierCurveTo(x + s * 0.9, y - s * 1.1, x + s * 1.4, y, x, y + s * 0.9); g.fill();
}
// Pinta una miniatura de img/armas centrada (o apoyada abajo), con t de lado mayor. Devuelve false si aún no ha cargado.
function pintaImg(id, t, abajo = false, espejo = false) {
  const im = imagenArma(id); if (!im) return false;
  const s = t / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
  g.save(); if (espejo) g.scale(-1, 1); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(im, -w / 2, abajo ? -h : -h / 2, w, h); g.restore();
  return true;
}
// Anda por el suelo como el carro: sube escalones, y si no puede, avisa
function andaObjeto(o, v, subeMax = 10) {
  const nx = o.x + o.dir * v;
  let sube = -1;
  for (let k = 0; k <= subeMax; k++) if (!Terreno.chocaCirculo(nx, o.y - k, o.r)) { sube = k; break; }
  if (sube < 0) return false;
  o.x = nx; o.y -= sube;
  for (let k = 0; k < 10 && !Terreno.chocaCirculo(o.x, o.y + 1, o.r); k++) o.y++;
  if (!Terreno.chocaCirculo(o.x, o.y + 2, o.r)) o.suelo = false;
  return true;
}
function hielo(x, y, n = 8) { for (let i = 0; i < n; i++) particula({ tipo: 'tierra', x, y, vx: rnd(-2.5, 2.5), vy: rnd(-3.5, -0.5), g: G, r: rnd(1, 2), col: pick(['#e8fbff', '#a8e6ff', '#ffffff']), vida: 35 }); }

// ---------------------------------------------------------------------
//  Lo que hace cada especial. Devuelven cómo sigue el turno:
//  'retirada' (5 s para huir), 'espera' (se acaba ya), 'sigue' (no gasta el turno)
//  Las de tipo objetivo devuelven null si el sitio no vale.
// ---------------------------------------------------------------------
// La bola de la Força sale pequeña y llega gorda
const FORCA_R = [12, 52];   // el doble de gorda (11-12-2026)
const HUMO_TURNOS = 3;   // turnos que se queda el humo de la moto
// La grúa solo suelta donde debajo hay suelo antes de llegar al agua (mirando el ancho del cuc)
function sueltaSegura(x, y) {
  if (x < 10 || x > MW - 10) return false;
  return [-8, 0, 8].every(d => { for (let yy = Math.max(0, Math.round(y)); yy < AGUA_Y; yy += 2) if (Terreno.solido(x + d, yy)) return true; return false; });
}
// Selección de birras de Pirul
const BIRRAS = [
  { id: 'lata', grito: '¡GLUP!' },
  { id: 'botellin', grito: '¡CHIN CHIN!', vidrio: '#6b3a12', brillo: '#a8682c', etiqueta: '#e8c040', alto: 15 },
  { id: 'tercio', grito: '¡SALUT!', vidrio: '#1f6a2a', brillo: '#4fa25a', etiqueta: '#e84a3a', alto: 19 },
];
function dibujoBotella(b) {
  const h = b.alto, w = 6, cu = h * 0.32;
  RR(-w / 2 - 1, -h / 2 - 1, w + 2, h - cu + 2, '#1a0f1f'); RR(-1.8 - 1, -h / 2 - cu - 1, 3.6 + 2, cu + 2, '#1a0f1f');
  RR(-w / 2, -h / 2, w, h - cu, b.vidrio); RR(-1.8, -h / 2 - cu, 3.6, cu, b.vidrio);
  RR(-w / 2 + 1, -h / 2 + 1, 1.2, h - cu - 2, b.brillo);
  RR(-w / 2, -h / 2 + (h - cu) * 0.3, w, (h - cu) * 0.38, b.etiqueta);
  RR(-2.2, -h / 2 - cu - 1.5, 4.4, 1.8, '#d8d8e0');
}
const ESP = {
  moto(c) {
    c.enMoto = true;
    J.obj.push({ tipo: 'moto', cuc: c, t: 0 });
    rotulo('¡BRRRUM!', c.x, c.y - ALTO_CUC - 24, { tam: 2, grad: DEGRADADO.fuego, vida: 50 });
    SONIDO.especial();
    return 'sigue';
  },
  forca(c, f, hx, hy, dx, dy) {
    // 1 se elige el sitio con el cursor (J.diana) · 2 se apunta y se carga como el coet · 3 sale y luego va teledirigida
    const d = J.diana || { x: c.x + c.dir * 300, y: c.y - 40 }, v = 3 + f * 12;
    J.obj.push({ tipo: 'forca', cuc: c, t: 0, r: FORCA_R[0], x: hx, y: hy, vx: dx * v, vy: dy * v, tx: d.x, ty: d.y, activo: true, camara: true });
    J.diana = null; J.aviso = null;
    titulo('¡FORÇA UNIVERSAL!!!', DEGRADADO.hielo);
    tono(600, 150, 0.6, 'sawtooth', 0.1);
    return 'retirada';
  },
  ascensor(c, k) {
    // se elige a quién: el más cercano al cursor
    const p = J.cucs.filter(o => vivo(o) && !o.invisible).sort((a, b) => Math.hypot(a.x - k.x, a.y - 30 - k.y) - Math.hypot(b.x - k.x, b.y - 30 - k.y))[0];
    if (!p || Math.hypot(p.x - k.x, p.y - 30 - k.y) > 60) { aviso('APUNTA A ALGUIEN'); return null; }
    J.obj.push({ tipo: 'ascensor', fase: 'baja', presa: p, x: p.x, y: p.y - 700, vy: 0, t: 0, activo: true, camara: true });
    chasquido(0.3, 0.3, 3000, null, null, 'highpass'); tono(900, 200, 0.4, 'sawtooth', 0.05);
    return 'retirada';
  },
  chut(c, f, hx, hy, dx, dy) {
    c.accion = { pose: 'patada2', t: 16 };
    const r = BALON / 2 - 2;
    J.obj.push({ tipo: 'balon', x: c.x + c.dir * 28, y: c.y - 26, dx, dy, r, t: 0, activo: true, camara: true, dueño: c, golpes: new Map(), rot: 0, estela: [] });
    { const b = J.obj[J.obj.length - 1]; for (let k = 0; k < 30 && chocaBalon(b.x, b.y, b.r); k++) b.y -= 2; }
    rotulo('¡CHUT!', c.x, c.y - ALTO_CUC - 30, { tam: 2, grad: DEGRADADO.oro, vida: 50 });
    SONIDO.golpe(); chasquido(0.3, 0.25, 1500);
    return 'retirada';
  },
  grua(c, k) {
    if (!k.presa) {
      const o = J.cucs.filter(o => vivo(o) && !o.invisible).sort((a, b) => Math.hypot(a.x - k.x, a.y - 30 - k.y) - Math.hypot(b.x - k.x, b.y - 30 - k.y))[0];
      if (!o || Math.hypot(o.x - k.x, o.y - 30 - k.y) > 60) { aviso('APUNTA A ALGUIEN'); return null; }
      k.presa = o; k.y = Math.min(k.y, o.y - 160); aviso('AHORA ELIGE DÓNDE SOLTARLO'); return null;
    }
    if (!sueltaSegura(k.x, k.y)) { aviso('AHÍ NO, QUE SE AHOGA'); return null; }
    J.obj.push({ tipo: 'grua', presa: k.presa, dx: k.x, dy: k.y, hx: k.presa.x, hy: J.cam.y - 600, fase: 'baja', t: 0, activo: true, camara: true });
    tono(120, 120, 0.3, 'sawtooth', 0.05);
    return 'retirada';
  },
  piara(c) {
    for (let k = 0; k < 3; k++) J.obj.push({ tipo: 'cerdo', x: c.x + c.dir * 16, y: c.y - 10, vx: 0, vy: 0, r: 10, fisica: true, dir: c.dir, t: -k * 22, activo: true, camara: k === 0, dueño: c, salta: 0 });
    c.accion = { pose: 'punyo0', t: 14 };
    tono(500, 300, 0.2, 'sawtooth', 0.06);
    return 'retirada';
  },
  pintura(c, k) {
    // se puede poner en cualquier sitio, también sobre suelo, pared o personajes
    const col = pick(['#ff5a8a', '#4da6ff', '#ffd23f', '#5ad65a', '#b07aff', '#ff8a3a']);
    Terreno.pega(imagenPintura(col), k.x, k.y, 0);
    // si ha pillado a alguien dentro, sale por arriba (y si no puede, se le hace hueco)
    for (const o of J.cucs) {
      if (!vivo(o) || !chocaCuerpo(o.x, o.y)) continue;
      let sube = 0; while (sube < 90 && chocaCuerpo(o.x, o.y - sube)) sube += 2;
      if (sube < 90) { o.y -= sube; asienta(o); }
      else Terreno.agujero(o.x, o.y - ALTO_CUC / 2, ALTO_CUC / 2 + 6, false);
    }
    for (let i = 0; i < 24; i++) particula({ tipo: 'gota', x: k.x + rnd(-70, 70), y: k.y, vx: rnd(-1, 1), vy: rnd(-3, 0), g: G, r: rnd(1.5, 3), vida: 45, col });
    chasquido(0.25, 0.25, 1500); tono(400, 600, 0.15, 'triangle', 0.08);
    return 'sigue';
  },
  masaje(c, k) {
    const o = c.eq.cucs.filter(vivo).sort((a, b) => Math.hypot(a.x - k.x, a.y - 30 - k.y) - Math.hypot(b.x - k.x, b.y - 30 - k.y))[0];
    if (!o || Math.hypot(o.x - k.x, o.y - 30 - k.y) > 70) { aviso('ELIGE A UNO DE TU EQUIPO'); return null; }
    // Silver desaparece, aparece al lado del compañero, le da el masaje y vuelve a donde estaba
    c.masajeando = true;
    J.obj.push({ tipo: 'masajista', cuc: c, a: o, ox: c.x, oy: c.y, odir: c.dir, t: 0, activo: true, camara: true, hx: o.x, hy: o.y });
    return 'sigue';
  },
  alarma(c) {
    for (const o of J.cucs) if (vivo(o) && !aliados(o.eq, c.eq) && !o.invisible) {
      daña(o, 5); empuja(o, rnd(-3, 3), rnd(-8, -6));
      rotulo(pick(['¡FUEGO!', '¡SOCORRO!', '¡AAAH!']), o.x, o.y - ALTO_CUC - 30, { tam: 1.5, col: '#ff7050', vida: 60 });
    }
    J.alarma = 100;
    return 'espera';
  },
  pantallazo(c) {
    let n = J.turnoEq;
    do { n = (n + 1) % J.equipos.length; } while (!vivosDe(J.equipos[n]).length && n !== J.turnoEq);
    if (n === J.turnoEq) return 'espera';
    J.equipos[n].pantallazo = true;
    J.azul = { t: 110, texto: `LOS ${J.equipos[n].nombre} SE HAN COLGADO` };
    tono(200, 200, 0.6, 'square', 0.08);
    return 'espera';
  },
  cerveza(c, f, hx, hy, dx, dy) {
    const v = 3 + f * 14;
    // la selección: cinco birras (lata, botellín, tercio, botellín y lata), en abanico y reventando una detrás de otra
    const m = Math.round(mechaDe(c.eq, 'cerveza') * 60 * LENTO), a = Math.atan2(dy, dx);
    ['lata', 'botellin', 'tercio', 'botellin', 'lata'].forEach((id, k) => {
      const ak = a + (k - 2) * 0.11, vk = v * (1 - 0.05 * Math.abs(k - 2));
      J.obj.push({ tipo: 'cerveza', birra: id, x: hx, y: hy, vx: Math.cos(ak) * vk, vy: Math.sin(ak) * vk, r: 4, fisica: true, t: 0, activo: true, camara: k === 2, rot: 0, dueño: c, mecha: m + k * 14 });
    });
    SONIDO.aire(); chasquido(0.2, 0.15, 3000, null, null, 'highpass');
    return 'retirada';
  },
  cubitos(c) {
    c.rafaga = true; c.accion = null;
    J.obj.push({ tipo: 'rafaga', cuc: c, n: 10, t: 0, activo: true });
    return 'espera';
  },
  desaparece(c) {
    c.invisible = true;
    for (let i = 0; i < 20; i++) particula({ tipo: 'humo', x: c.x + rnd(-14, 14), y: c.y - rnd(0, ALTO_CUC), vx: rnd(-0.8, 0.8), vy: rnd(-1, 0), r: rnd(4, 8), vida: 50, col: '#e0e0f0' });
    rotulo('¡PUF!', c.x, c.y - ALTO_CUC - 20, { tam: 2, col: '#ffffff', vida: 50 });
    tono(800, 200, 0.3, 'sine', 0.1);
    return 'retirada';
  },
  perreo(c) {
    let n = 0;
    for (const o of J.cucs) if (o !== c && vivo(o) && !o.invisible && Math.hypot(o.x - c.x, o.y - c.y) < 190) { o.baila = true; n++; }
    rotulo(n ? '¡A PERREAR!' : 'NADIE CERCA...', c.x, c.y - ALTO_CUC - 30, { tam: 2, grad: DEGRADADO.rosa, vida: 70 });
    J.perreo = 150;
    return 'retirada';
  },
  patrulla(c) {   // PATRULLA_V: píxeles por fotograma pegado al terreno
    // sale junto al personaje (antes salía detrás y a veces dentro de la tierra)
    const o = { tipo: 'patrulla', x: c.x, y: c.y - 12, vx: 0, vy: 0, r: 10, fisica: true, dir: c.dir, t: 0, activo: true, camara: true, dueño: c, golpeados: [], quieto: 0, salta: 0 };
    for (let k = 0; k < 60 && Terreno.chocaCirculo(o.x, o.y, o.r); k++) o.y -= 2;
    J.obj.push(o);
    return 'retirada';
  },
  pollo(c, k) {
    J.obj.push({ tipo: 'pollo', x: k.x, y: Math.min(k.y, J.cam.y) - 700, vy: 1, bote: 0, t: 0, rot: 0, activo: true, camara: true });
    rotulo('¡QUE APROVECHE!', c.x, c.y - 90, { tam: 1.5, col: '#ffe070', vida: 70 });
    return 'retirada';
  },
  piso(c, k) {
    const y = Terreno.sueloBajo(k.x, k.y);
    if (y >= AGUA_Y) { aviso('AHÍ NO HAY SUELO'); return null; }
    J.obj.push({ tipo: 'hundimiento', x: k.x, y, t: 0, activo: true, camara: true });
    return 'retirada';
  },
  farola(c) {
    c.accion = { pose: 'punyo1', t: 20 };
    J.obj.push({ tipo: 'farola', x: c.x + c.dir * 16, y: c.y, dir: c.dir, ang: 0, va: 0, t: 0, activo: true, camara: true, dueño: c, golpeados: [], fase: 'cae' });
    chasquido(0.3, 0.3, 600);
    return 'retirada';
  },
};

let _pinturas = {};
function imagenPintura(col) {
  if (_pinturas[col]) return _pinturas[col];
  const c = document.createElement('canvas'); c.width = 150; c.height = 26;
  const x = c.getContext('2d');
  const im = imagenArma('brochazo');
  if (im) {
    // el brochazo azul de la miniatura, girando el tono para cada color
    const giro = { '#ff5a8a': 140, '#4da6ff': 0, '#ffd23f': 210, '#5ad65a': 280, '#b07aff': 70, '#ff8a3a': 185 }[col] || 0;
    c.height = Math.round(150 * im.naturalHeight / im.naturalWidth);
    x.filter = `hue-rotate(${giro}deg)`; x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, c.width, c.height);
    return (_pinturas[col] = c);
  }
  x.fillStyle = col;
  x.beginPath(); x.moveTo(4, 4);
  for (let i = 0; i <= 10; i++) x.lineTo(4 + i * 14.2, 3 + Math.sin(i * 1.7) * 1.5);
  for (let i = 10; i >= 0; i--) x.lineTo(4 + i * 14.2, 15 + Math.sin(i * 2.3) * 1.5);
  x.closePath(); x.fill();
  // goterones
  for (const [px, l] of [[18, 7], [47, 10], [80, 5], [111, 9], [134, 6]]) { x.fillRect(px, 14, 4, l); x.beginPath(); x.arc(px + 2, 14 + l, 2.6, 0, 7); x.fill(); }
  x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(8, 5, 134, 2);
  x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(8, 13, 134, 2);
  return (_pinturas[col] = c);
}

// ---------------------------------------------------------------------
//  Objetos de las especiales
// ---------------------------------------------------------------------
Object.assign(OBJETOS, {
  moto: {
    paso(o) {
      const c = o.cuc; o.t++;
      c.motoT = 300 - o.t;
      if (!vivo(c) || o.t >= 300 || J.fase !== 'turno') {
        c.enMoto = false; o.muerto = true;
        if (J.fase === 'turno' && vivo(c)) tras(c, 'retirada');
        return;
      }
      if (c.estado === 'suelo') {
        const dir = Entrada.tiene('izq') ? -1 : Entrada.tiene('der') ? 1 : 0;
        if (dir) { c.dir = dir; c.giroT = 0; for (let k = 0; k < 3 && c.estado === 'suelo'; k++) anda(c, dir); c.andando = false; }
        if (Entrada.pulsa('salto') || Entrada.pulsa('fuego')) { c.vx = c.dir * 3.4; c.vy = -5.2; c.estado = 'aire'; c.y -= 1; tono(200, 500, 0.15, 'sawtooth', 0.06); }
      }
      // tubo de escape: deja nubes que envenenan
      if (o.t % 6 === 0) J.obj.push({ tipo: 'nube', x: c.x - c.dir * 22, y: c.y - 10, t: 0, hasta: (J.turnos || 0) + HUMO_TURNOS, r: rnd(13, 19), dueño: c, moto: true });
      if (o.t % 2 === 0) particula({ tipo: 'humo', x: c.x - c.dir * 22, y: c.y - 8, vx: -c.dir * rnd(0.5, 1.2), vy: rnd(-0.6, -0.1), r: rnd(3, 5), vida: 50, col: pick(['#7a8a5a', '#8a9a6a', '#5a6a4a']) });
      if (o.t % 5 === 0) tono(70 + (Entrada.tiene('izq') || Entrada.tiene('der') ? 40 : 0), 60, 0.1, 'sawtooth', 0.04);
      // chafa al que pilla: le quita 10 y se queda en el sitio, aplastado (una vez por cada pasada)
      for (const v of J.cucs) if (v !== c && vivo(v) && !v.invisible && Math.abs(v.x - c.x) < 22 && Math.abs(v.y - c.y) < 30 && (v.atropello || 0) < J.t) {
        v.atropello = J.t + 70; v.chafado = J.t + 70; daña(v, 10); v.vx = 0;
        rotulo('¡CHAF!', v.x, v.y - 80, { tam: 1.5, col: '#ffe070', vida: 40 }); SONIDO.golpe();
      }
    },
    dibuja(o) { const c = o.cuc; if (c.enMoto) enMundo(c.x, c.y, () => dibujoMoto(J.t), 0, c.dir); },
  },
  nube: {
    paso(o) {
      // se queda unos turnos casi quieta y va quitando vida al que esté dentro
      o.t++; o.x += J.viento * 0.03; o.y -= o.t < 200 ? 0.03 : 0;
      if (o.hasta !== undefined ? (J.turnos || 0) >= o.hasta && J.fase === 'turno' : o.t >= o.vida) { o.desvanece = (o.desvanece || 0) + 1; if (o.desvanece > 60) o.muerto = true; return; }
      if (o.t % 3) return;
      for (const c of J.cucs) if (c !== o.dueño && vivo(c) && !c.invisible && Math.hypot(c.x - o.x, c.y - 30 - o.y) < o.r + 14) {
        if (!o.moto && (c.humoT || 0) < J.t) { c.humoT = J.t + 40; daña(c, 1); }   // el humo de la moto no: ese solo envenena (5 por turno)
        if (c.veneno) continue;
        c.veneno = { autor: J.actual, d: 5, n: Infinity };
        rotulo('¡QUÉ PESTE!', c.x, c.y - ALTO_CUC - 30, { tam: 1.5, col: '#a8e06a', vida: 60 });
        tono(300, 150, 0.3, 'sawtooth', 0.05);
      }
    },
    dibuja(o) {
      const [x, y] = aPantalla(o.x, o.y), z = Z(), a = Math.min(1, o.t / 10, o.hasta !== undefined ? 1 - (o.desvanece || 0) / 60 : (o.vida - o.t) / 60);
      if (imagenArma('nube')) { g.globalAlpha = 0.5 * a; enMundo(o.x, o.y, () => pintaImg('nube', o.r * 2.6, false, o.r % 2 > 1), Math.sin(o.t / 50) * 0.2); g.globalAlpha = 1; return; }
      g.globalAlpha = 0.32 * a; g.fillStyle = '#7f9a4a';
      for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + Math.cos(i * 2.1 + o.t / 40) * o.r * 0.4 * z, y + Math.sin(i * 2.1 + o.t / 40) * o.r * 0.25 * z, o.r * z * (0.7 + i * 0.12), 0, 7); g.fill(); }
      g.globalAlpha = 1;
    },
  },
  forca: {
    paso(o) {
      o.t++;
      const c = o.cuc;
      if (o.t < 40) {
        // primero vuela como lo has lanzado (con gravedad y viento)
        o.vy += G * 0.6;
      } else {
        // luego se enciende y va a por la diana: gira poco a poco y acelera
        if (o.t === 40) { o.d0 = Math.max(60, Math.hypot(o.tx - o.x, o.ty - o.y)); tono(300, 1200, 0.4, 'sawtooth', 0.08); for (let k = 0; k < 16; k++) { const a = rnd(0, 6.28); particula({ tipo: 'chispa', x: o.x, y: o.y, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, r: 1.5, vida: 20, col: '#bfefff' }); } }
        const vel = Math.min(7, Math.hypot(o.vx, o.vy) + 0.08);
        const quiere = Math.atan2(o.ty - o.y, o.tx - o.x), va = Math.atan2(o.vy, o.vx);
        let d = quiere - va; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        const na = va + clamp(d, -0.075, 0.075);
        o.vx = Math.cos(na) * vel; o.vy = Math.sin(na) * vel;
        const falta = Math.hypot(o.tx - o.x, o.ty - o.y);
        // la bola va creciendo poco a poco según se acerca a la diana
        if (!o.rMax) o.rMax = FORCA_R[1] * (1 + 4 * clamp((o.d0 - 250) / 900, 0, 1));   // lanzada lejos acaba 5 veces más gorda
        o.r = Math.max(o.r, FORCA_R[0] + (o.rMax - FORCA_R[0]) * clamp(2 * (1 - falta / o.d0), 0, 1));   // crece rápido: a mitad de camino ya está gorda
        if (falta < 8) { this.revienta(o); return; }
        if (o.t > 600) o.ty = AGUA_Y + 50;   // si da vueltas sin llegar, que caiga
      }
      const pasos = Math.ceil(Math.hypot(o.vx, o.vy) / 2);
      for (let i = 0; i < pasos; i++) {
        o.x += o.vx / pasos; o.y += o.vy / pasos;
        if (o.y > AGUA_Y) { chapuzon(o.x, 40); o.muerto = true; return; }
        if (Terreno.chocaCirculo(o.x, o.y, o.r * 0.4) || cucEn(o.x, o.y, o.r * 0.4, o.t < 20 ? c : null)) { this.revienta(o); return; }
      }
      if (o.x < -600 || o.x > MW + 600 || o.y < -1200) o.muerto = true;
      particula({ tipo: 'chispa', x: o.x + rnd(-o.r, o.r) * 0.6, y: o.y + rnd(-o.r, o.r) * 0.6, vx: -o.vx * 0.3, vy: -o.vy * 0.3, r: rnd(1, 2.5), vida: 20, col: pick(['#ffffff', '#bfefff', '#6fcfff']) });
    },
    revienta(o) {
      explota(o.x, o.y, Math.max(90, o.r * 2), 70, { texto: '¡FORÇA!' });   // cuanto más gorda, más agujero
      for (let k = 0; k < 40; k++) { const a = rnd(0, 6.28), v = rnd(3, 9); particula({ tipo: 'chispa', x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(1.5, 3), vida: rnd(20, 40), col: pick(['#ffffff', '#bfefff', '#6fcfff']) }); }
      o.muerto = true;
    },
    dibuja(o) {
      // la diana donde va a caer
      { const [tx, ty] = aPantalla(o.tx, o.ty), z = Z(), q = 10 * z * (1 + 0.15 * Math.sin(J.t / 5));
        g.strokeStyle = 'rgba(120,210,255,.9)'; g.lineWidth = 2; g.beginPath(); g.arc(tx, ty, q, 0, 7); g.moveTo(tx - q * 1.6, ty); g.lineTo(tx + q * 1.6, ty); g.moveTo(tx, ty - q * 1.6); g.lineTo(tx, ty + q * 1.6); g.stroke(); }
      const [x, y] = aPantalla(o.x, o.y), r = o.r * Z();
      const gr = g.createRadialGradient(x, y, 0, x, y, r * 1.8);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(190,240,255,.95)'); gr.addColorStop(0.6, 'rgba(90,180,255,.6)'); gr.addColorStop(1, 'rgba(60,120,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 1.8, 0, 7); g.fill();
      if (imagenArma('forca')) { enMundo(o.x, o.y, () => pintaImg('forca', o.r * 2.4), J.t / 20); return; }
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = Math.max(1, r * 0.06);
      for (let i = 0; i < 6; i++) { const a = J.t / 15 + i; g.beginPath(); g.arc(x, y, r * (0.7 + 0.1 * Math.sin(J.t / 5 + i)), a, a + 0.9); g.stroke(); }
    },
  },
  ascensor: {
    paso(o) {
      o.t++;
      const p = o.presa;
      // 1 baja hasta sus pies · 2 se abre, se sube y se cierra · 3 sube hasta arriba del todo · 4 se cae con él dentro
      if (o.fase === 'baja') {
        o.y = Math.min(p.y, o.y + 6);
        if (o.t % 10 === 0) chasquido(0.05, 0.08, 4000, null, null, 'highpass');
        if (o.y >= p.y) { o.fase = 'entra'; o.t = 0; tono(1320, 1320, 0.12, 'sine', 0.08); rotulo('¡DING!', o.x, o.y - 70, { tam: 1.5, col: '#ffe070', vida: 40 }); }
        return;
      }
      if (o.fase === 'entra') {
        if (o.t === 20) { p.congelado = true; p.vx = p.vy = 0; p.estado = 'suelo'; habla(p, pick(['¿A QUÉ PLANTA?', '¡QUE ME HE EQUIVOCADO DE ASCENSOR!', 'HUELE RARO AQUÍ DENTRO...']), true); }
        if (o.t >= 20) { p.x += (o.x - p.x) * 0.2; p.oculto = Math.min(1, (o.t - 20) / 15); }
        if (o.t > 60) { o.fase = 'sube'; o.t = 0; o.vy = 0; tono(200, 600, 1, 'sawtooth', 0.04); }
        return;
      }
      if (o.fase === 'sube') {
        o.vy = Math.max(o.vy - 0.12, -9); o.y += o.vy; p.x = o.x; p.y = o.y;
        if (o.t % 8 === 0) chasquido(0.04, 0.06, 3000, null, null, 'highpass');
        if (o.y < -260) { o.fase = 'cae'; o.vy = 0; o.t = 0; rotulo('¡CRAC!', o.x, -200, { tam: 2, col: '#ff6040', vida: 60 }); chasquido(0.3, 0.4, 1500); habla(p, '¡AAAAAAAAH!', true, -140); }
        return;
      }
      o.vy = Math.min(o.vy + 0.25, 14);
      const pasos = Math.ceil(o.vy / 2);
      for (let i = 0; i < pasos; i++) {
        o.y += o.vy / pasos;
        p.x = o.x; p.y = o.y;
        if (o.y > AGUA_Y + 20) { chapuzon(o.x, 40); this.suelta(o); o.muerto = true; return; }
        if (o.y > 0 && (Terreno.solido(o.x - 14, o.y) || Terreno.solido(o.x, o.y) || Terreno.solido(o.x + 14, o.y) || cucEn(o.x, o.y, 14, p))) {
          o.y -= 4; this.suelta(o);
          explota(o.x, o.y - 14, 56, 60, { texto: '¡CLONC!' });
          for (let k = 0; k < 16; k++) particula({ tipo: 'tierra', x: o.x + rnd(-16, 16), y: o.y - rnd(0, 40), vx: rnd(-4, 4), vy: rnd(-6, -1), g: G, r: rnd(1.5, 3), col: pick(['#9a9aa8', '#6a6a74', '#c8c8d0']), vida: 70 });
          o.muerto = true; return;
        }
      }
      if (o.t % 10 === 0) chasquido(0.05, 0.08, 4000, null, null, 'highpass');
    },
    suelta(o) { const p = o.presa; p.congelado = false; p.oculto = 0; p.estado = 'aire'; p.vx = p.vy = 0; p.cima = p.y; p.sinCaida = true; },
    dibuja(o) {
      // con la puerta abierta mientras se sube; luego cerrado
      const abierta = o.fase === 'entra' && o.t < 50;
      if (abierta) { const [x, y] = aPantalla(o.x, o.y), z = Z(); g.fillStyle = 'rgba(255,240,180,.25)'; g.fillRect(x - 22 * z, y - 70 * z, 44 * z, 70 * z); }
      enMundo(o.x, o.y, () => dibujoAscensor(o.fase !== 'baja' && o.fase !== 'entra'));
    },
  },
  balon: {   // el chut: va recto y muy rápido, sin caer, rebota en todo y a los 5 segundos se pincha
    paso(o) {
      if (o.fin) { if (++o.fin > 30) o.muerto = true; o.estela.forEach(p => p.t++); return; }
      o.t++; o.rot += 0.5;
      const pasos = 4;
      for (let i = 0; i < pasos; i++) {
        const nx = o.x + o.dx * CHUT_V / pasos, ny = o.y + o.dy * CHUT_V / pasos;
        let rebota = false;
        // los bordes del mapa, el cielo y el agua también lo devuelven
        if (nx - o.r < 0 || nx + o.r > MW) { o.dx = -o.dx; rebota = true; }
        else if (ny - o.r < -150 || ny + o.r > AGUA_Y) { o.dy = -o.dy; rebota = true; }
        else if (chocaBalon(nx, ny, o.r)) {
          const [ax, ay] = normalBalon(nx, ny, o.r), vn = o.dx * ax + o.dy * ay;
          if (vn < 0) { o.dx -= 2 * vn * ax; o.dy -= 2 * vn * ay; const l = Math.hypot(o.dx, o.dy) || 1; o.dx /= l; o.dy /= l; }
          for (let k = 0; k < 20 && chocaBalon(o.x, o.y, o.r); k++) { o.x += ax; o.y += ay; }
          rebota = true;
        }
        if (rebota) { tono(260, 180, 0.06, 'square', 0.06); J.temblor = Math.max(J.temblor, 3); particula({ tipo: 'chispa', x: o.x, y: o.y, vx: rnd(-2, 2), vy: rnd(-2, 2), r: 1.5, vida: 14, col: '#ffffff' }); break; }
        o.x = nx; o.y = ny;
        for (const c of J.cucs) {
          if ((c === o.dueño && o.t < 15) || !vivo(c) || c.invisible) continue;
          if ((o.golpes.get(c) ?? -999) > o.t - CHUT_OTRA_VEZ) continue;   // al mismo le puede volver a dar, pero no seguido
          if (Math.abs(c.x - o.x) < o.r + 10 && o.y + o.r > c.y - ALTO_CUC && o.y - o.r < c.y) {
            o.golpes.set(c, o.t); daña(c, CHUT_DAÑO); empuja(c, o.dx * 6, o.dy * 6 - 3);
            rotulo(pick(['¡GOLAZO!', '¡QUÉ CHUT!', '¡AL LARGUERO!', '¡EN TODA LA CARA!']), c.x, c.y - 80, { tam: 2, grad: DEGRADADO.oro, vida: 50 });
            J.destellos.push({ x: o.x, y: o.y, r: 30, t: 0 }); SONIDO.fuerte(); J.temblor = Math.max(J.temblor, 8);
          }
        }
      }
      o.estela.push({ x: o.x, y: o.y, t: 0 }); o.estela.forEach(p => p.t++);
      if (o.estela.length > 60) o.estela.shift();
      J.reloj = Math.max(0, CHUT_TIEMPO - o.t);
      if (o.t >= CHUT_TIEMPO) { rotulo('¡PSSS!', o.x, o.y - o.r - 10, { tam: 1.5, col: '#ffffff', vida: 40 }); o.fin = 1; o.activo = false; o.camara = false; J.foco = { x: o.x, y: o.y, t: J.t }; }
    },
    dibuja(o) {
      for (const p of o.estela) {
        const vida = Math.max(0, 1 - p.t / 30); if (!vida) continue;
        enMundo(p.x, p.y, () => { elipse(0, 0, 10 * vida + 2, 10 * vida + 2, `rgba(255,255,255,${0.3 * vida})`); elipse(0, 0, 4 * vida + 1, 4 * vida + 1, `rgba(190,230,255,${0.5 * vida})`); });
      }
      if (o.fin) return;
      enMundo(o.x, o.y, () => { g.scale(BALON / 13, BALON / 13); dibujoBalon(); }, o.rot);
    },
  },
  grua: {
    paso(o) {
      o.t++;
      const p = o.presa, cuelga = () => { p.x = o.hx; p.y = o.hy + ALTO_CUC + 8; };
      if (o.fase === 'baja') {
        const ty = p.y - ALTO_CUC - 8; o.hx = lerp(o.hx, p.x, 0.3); o.hy = Math.min(ty, o.hy + 9);
        if (o.hy >= ty) { o.fase = 'sube'; p.congelado = true; p.vx = p.vy = 0; p.estado = 'suelo'; p.accion = { pose: 'cuelga0', t: 9999 }; tono(300, 600, 0.2, 'square', 0.06); rotulo('¡EH! ¡BÁJAME!', p.x, p.y - 90, { tam: 1.5, col: '#ffffff', vida: 60 }); }
      } else if (o.fase === 'sube') {
        o.hy -= 4; cuelga();
        if (o.hy + ALTO_CUC + 8 < Math.min(o.dy, p.y) - 60 || o.hy < 60) o.fase = 'mueve';
      } else if (o.fase === 'mueve') {
        const d = o.dx - o.hx; o.hx += Math.sign(d) * Math.min(Math.abs(d), 6); cuelga();
        if (Math.abs(d) < 1) o.fase = 'baja2';
      } else if (o.fase === 'baja2') {
        const ty = o.dy - ALTO_CUC - 8; o.hy += Math.sign(ty - o.hy) * Math.min(Math.abs(ty - o.hy), 4); cuelga();
        if (Math.abs(ty - o.hy) < 1 || chocaCuerpo(p.x, p.y + 3)) {
          o.fase = 'suelta'; p.congelado = false; p.accion = null; p.estado = 'aire'; p.vy = 0; p.vx = 0;
          chasquido(0.1, 0.2, 2000); rotulo('¡SUELTA!', p.x, p.y - 90, { tam: 1.5, col: '#ffe070', vida: 50 });
        }
      } else {
        o.hy -= 8; if ((o.hy < J.cam.y - 900 && p.estado === 'suelo') || o.t > 900 || !vivo(p)) o.muerto = true;
      }
      if (o.t % 12 === 0 && o.fase !== 'suelta') tono(90, 90, 0.08, 'sawtooth', 0.03);
    },
    dibuja(o) {
      const [x, y] = aPantalla(o.hx, o.hy), z = Z();
      if (o.fase !== 'baja' && o.fase !== 'suelta') {   // marca dónde va a caer
        const [mx, my] = aPantalla(o.dx, Terreno.sueloBajo(o.dx, o.dy));
        g.globalAlpha = 0.75 + 0.25 * Math.sin(o.t / 5); g.strokeStyle = '#ffd23f'; g.lineWidth = 3 * z;
        g.beginPath(); g.ellipse(mx, my, 18 * z, 5 * z, 0, 0, 7); g.stroke();
        g.beginPath(); g.moveTo(mx - 8 * z, my - 14 * z); g.lineTo(mx, my - 4 * z); g.lineTo(mx + 8 * z, my - 14 * z); g.stroke(); g.globalAlpha = 1;
      }
      g.strokeStyle = '#2a2a30'; g.lineWidth = Math.max(1.5, 2 * z); g.beginPath(); g.moveTo(x, -10); g.lineTo(x, y); g.stroke();
      enMundo(o.hx, o.hy, () => {
        if (pintaImg('gancho', 30)) return;
        RR(-6, -6, 12, 7, '#1a0f1f'); RR(-5, -5, 10, 5, '#ffd23f');
        g.strokeStyle = '#1a0f1f'; g.lineWidth = 3.2; g.beginPath(); g.arc(0, 6, 5, -Math.PI / 2, Math.PI * 0.9); g.stroke();
        g.strokeStyle = '#c8ccd8'; g.lineWidth = 1.8; g.stroke();
      });
    },
  },
  cerdo: {
    paso(o) {
      if (o.t < 0) { o.t++; if (o.t === 0) { o.x = o.dueño.x + o.dir * 16; o.y = o.dueño.y - 10; tono(600, 350, 0.15, 'sawtooth', 0.05); } return; }
      o.t++;
      if (o.y > AGUA_Y) { chapuzon(o.x, 12); o.muerto = true; return; }
      const choca = J.cucs.find(c => c !== o.dueño && vivo(c) && !c.invisible && Math.abs(c.x - o.x) < 16 && c.y - ALTO_CUC < o.y && c.y + 6 > o.y);
      // cada vez que se pulsa disparar, explota el siguiente cerdo en el orden en que salieron
      const mando = o.t > 15 && J.cerdoT !== J.t && Entrada.pulsa('fuego') && J.obj.find(p => p.tipo === 'cerdo' && !p.muerto && p.t > 15) === o;
      if (mando) J.cerdoT = J.t;
      if (choca || mando || o.t > 330) { explota(o.x, o.y - 4, 36, 27, { texto: pick(['¡OINK!', '¡OINK OINK!', '¡GRUÑÑ!']) }); for (let i = 0; i < 10; i++) particula({ tipo: 'tierra', x: o.x, y: o.y, vx: rnd(-4, 4), vy: rnd(-6, -2), g: G, r: rnd(1.5, 2.5), col: pick(['#ffb0c0', '#ff8aa8']), vida: 60 }); o.muerto = true; return; }
      if (o.suelo) {
        if (andaObjeto(o, 1.7)) o.salta = 0;
        else if (o.salta < 2) { o.vy = -4.8; o.vx = o.dir * 1.8; o.suelo = false; o.salta++; o.y -= 2; }
        else { o.dir *= -1; o.salta = 0; }
      } else fisicaObjeto(o, 0.2, 0.8);
      if (o.t % 40 === 0) tono(rnd(500, 700), 300, 0.12, 'sawtooth', 0.04);
      if (o.t % 3 === 0) particula({ tipo: 'chispa', x: o.x - o.dir * 3, y: o.y - 19, vx: rnd(-0.5, 0.5), vy: rnd(-1, -0.2), r: 1, vida: 12, g: 0.05 });
    },
    dibuja(o) { if (o.t >= 0) enMundo(o.x, o.y + o.r, () => { if (!imagenArma('cerdo')) g.scale(1.35, 1.35); dibujoCerdo(o.t); }, 0, o.dir); },
  },
  cerveza: {
    paso(o) {
      o.t++; o.rot += o.vx * 0.1;
      fisicaObjeto(o, 0.45, 0.8);
      if (o.y > AGUA_Y) { chapuzon(o.x, 10); o.muerto = true; return; }
      if (o.t % 3 === 0) particula({ tipo: 'gota', x: o.x, y: o.y - 3, vx: rnd(-0.6, 0.6), vy: rnd(-1.5, -0.4), g: 0.05, r: rnd(1, 2), vida: 25, col: pick(['#fffbe8', '#ffe9a0']) });
      if (o.t % 30 === 0) chasquido(0.05, 0.08, 4000, null, null, 'highpass');
      if (o.t >= (o.mecha || 150)) {
        const b = BIRRAS.find(b => b.id === o.birra) || BIRRAS[0];
        explota(o.x, o.y - 3, 72, 60, { texto: b.grito });   // el doble que al principio (36 y 30)
        for (let k = 0; k < 2; k++) J.obj.push({ tipo: 'botecito', x: o.x, y: o.y - 6, vx: rnd(-3.6, 3.6), vy: rnd(-7.5, -4), t: 0, rot: 0, activo: true });
        for (let i = 0; i < 20; i++) particula({ tipo: 'gota', x: o.x, y: o.y, vx: rnd(-3, 3), vy: rnd(-5, -1), g: G, r: rnd(1.5, 3), vida: 50, col: pick(['#fffbe8', '#ffd84a', '#ffe9a0']) });
        o.muerto = true;
      }
    },
    dibuja(o) {
      if (!o.birra || o.birra === 'lata') dibujaArma('cerveza', o.x, o.y, o.rot);
      else enMundo(o.x, o.y, () => dibujoBotella(BIRRAS.find(b => b.id === o.birra)), o.rot);
      if (o.birra && !o.camara) return;   // la cuenta atrás solo en la del medio
      const s = Math.ceil(((o.mecha || 150) - o.t) / (60 * LENTO)), [x, y] = aPantalla(o.x, o.y - 24);
      txt(String(s), x, y - 4 * U, { tam: 1.2, col: s <= 1 ? '#ff5050' : '#ffffff', alinea: 'centro' });
    },
  },
  botecito: {
    paso(o) {
      o.t++; o.vy += G; o.rot += 0.3; o.x += o.vx; o.y += o.vy;
      if (o.y > AGUA_Y) { chapuzon(o.x, 6); o.muerto = true; return; }
      if ((o.t > 8 && (Terreno.solido(o.x, o.y) || cucEn(o.x, o.y))) || o.t > 120) { explota(o.x, o.y, 28, 26, { texto: pick(['¡PSST!', '¡CHAS!', '¡GLUP!']) }); o.muerto = true; }
    },
    dibuja(o) { const im = imagenArma('lata'); if (!im) return; enMundo(o.x, o.y, () => { const h = 10, w = h * im.naturalWidth / im.naturalHeight; g.imageSmoothingEnabled = true; g.drawImage(im, -w / 2, -h / 2, w, h); }, o.rot); },
  },
  rafaga: {
    paso(o) {
      const c = o.cuc; o.t++;
      // se puede seguir apuntando mientras dispara
      if (Entrada.tiene('arr')) c.angulo = Math.max(-88, c.angulo - 1.2);
      if (Entrada.tiene('aba')) c.angulo = Math.min(88, c.angulo + 1.2);
      if (o.t % 20 === 1 && o.n > 0 && vivo(c)) {   // uno cada 20 fotogramas
        o.n--;
        const [hx, hy] = manoDe(c), a = c.angulo * Math.PI / 180, dx = c.dir * Math.cos(a), dy = Math.sin(a);
        J.obj.push({ tipo: 'cubito', x: hx, y: hy, vx: dx * 7 + rnd(-0.3, 0.3), vy: dy * 7 + rnd(-0.3, 0.3), t: 0, rot: rnd(0, 6), activo: true, dueño: c });
        tono(1400, 900, 0.05, 'square', 0.05);
      }
      if (o.n <= 0 || !vivo(c)) { c.rafaga = false; o.muerto = true; }
    },
    dibuja() {},
  },
  bloquehielo: {   // el congelado por un cubito: metido en hielo hasta que pasa su turno perdido
    paso(o) { o.t++; if (!o.cuc.helado || !vivo(o.cuc)) o.muerto = true; },
    dibuja(o) {
      const c = o.cuc, h = ALTO_CUC + 8, w = 34;
      enMundo(c.x, c.y + 2, () => {
        g.globalAlpha = 0.45; RR(-w / 2, -h, w, h, '#a8e6ff'); g.globalAlpha = 0.8;
        g.strokeStyle = '#e8fbff'; g.lineWidth = 1.5; g.strokeRect(-w / 2, -h, w, h);
        g.beginPath(); g.moveTo(-w / 2 + 4, -h + 6); g.lineTo(-w / 2 + 10, -h + 20); g.moveTo(w / 2 - 6, -h + 14); g.lineTo(w / 2 - 10, -h + 30); g.stroke();
        g.globalAlpha = 1;
      });
    },
  },
  cubito: {
    paso(o) {
      o.t++; o.vy += G * 0.5; o.rot += 0.25;
      const pasos = Math.ceil(Math.hypot(o.vx, o.vy) / 2);
      for (let i = 0; i < pasos; i++) {
        o.x += o.vx / pasos; o.y += o.vy / pasos;
        if (o.y > AGUA_Y) { chapuzon(o.x, 4); o.muerto = true; return; }
        const c = cucEn(o.x, o.y, 2, o.dueño);
        if (c) { daña(c, 7); if (vivo(c) && !c.helado) { c.helado = 1; J.obj.push({ tipo: 'bloquehielo', cuc: c, t: 0 }); rotulo('¡CONGELADO!', c.x, c.y - ALTO_CUC - 30, { tam: 1.5, col: '#a8e6ff', vida: 60 }); } c.vx += o.vx * 0.12; c.vy -= 0.8; if (c.estado === 'suelo') { c.estado = 'aire'; c.y -= 1; } hielo(o.x, o.y); chasquido(0.06, 0.2, 5000, null, null, 'highpass'); o.muerto = true; return; }
        if (Terreno.solido(o.x, o.y)) { Terreno.agujero(o.x, o.y, 5, false); hielo(o.x, o.y, 5); tono(2000, 1500, 0.04, 'square', 0.03); o.muerto = true; return; }
      }
      if (o.x < -300 || o.x > MW + 300) o.muerto = true;
    },
    dibuja(o) { enMundo(o.x, o.y, () => dibujoCubito(), o.rot); },
  },
  patrulla: {   // va pegado al terreno: sube por las paredes, anda por los techos y atropella al que pilla
    paso(o) {
      o.t++;
      if (o.y > AGUA_Y) { chapuzon(o.x, 20); o.muerto = true; return; }
      if (o.t > 540 || o.x < -150 || o.x > MW + 150) { o.muerto = true; return; }
      if (o.pegado) {
        for (let k = 0; k < PATRULLA_V; k++) {
          // hacia delante siguiendo la superficie (la tangente según hacia dónde mira)
          let [nx, ny] = o.n;
          const tx = -ny * o.dir, ty = nx * o.dir, x0 = o.x, y0 = o.y;
          o.x += tx; o.y += ty;
          // si se mete en la tierra (una pared delante) sale hacia fuera; si se separa (una esquina) se vuelve a pegar
          for (let i = 0; i < 8 && Terreno.chocaCirculo(o.x, o.y, o.r); i++) { o.x += nx; o.y += ny; }
          [nx, ny] = normalBalon(o.x, o.y, o.r + 3);
          let toca = Terreno.chocaCirculo(o.x - nx * 3, o.y - ny * 3, o.r);
          for (let i = 0; i < 10 && !toca; i++) { o.x -= nx; o.y -= ny; toca = Terreno.chocaCirculo(o.x - nx * 2, o.y - ny * 2, o.r); }
          if (!toca) { [nx, ny] = normalBalon(o.x, o.y, o.r + 8); for (let i = 0; i < 8 && !toca; i++) { o.x -= nx; o.y -= ny; toca = Terreno.chocaCirculo(o.x - nx * 2, o.y - ny * 2, o.r); } }
          if (!toca) { o.pegado = false; o.suelo = false; o.vx = tx * 2; o.vy = ty * 2; break; }   // se ha quedado en el aire: cae
          o.n = normalBalon(o.x, o.y, o.r + 3);
          o.mueve = Math.hypot(o.x - x0, o.y - y0) > 0.3 ? 0 : (o.mueve || 0) + 1;
          if (o.mueve > 40) { o.dir *= -1; o.mueve = 0; }   // atascado del todo: da la vuelta
        }
      } else if (fisicaObjeto(o, 0.2, 0.9) === null && Math.abs(o.vx) < 0.1 && Math.abs(o.vy) < 0.1) { o.pegado = true; o.n = normalBalon(o.x, o.y, o.r + 3); }
      else if (o.t > 5 && Terreno.chocaCirculo(o.x, o.y, o.r + 3)) { o.pegado = true; o.n = normalBalon(o.x, o.y, o.r + 3); }   // ha tocado tierra (suelo, pared o techo)
      if (!o.pegado && Math.abs(o.vx) < 2) o.vx = o.dir * 2;   // en el aire sigue hacia delante
      // a quién atropella: el que esté cerca del coche, venga de donde venga
      for (const c of J.cucs) if (c !== o.dueño && vivo(c) && !c.invisible && !o.golpeados.includes(c) && Math.abs(c.x - o.x) < 26 && o.y > c.y - ALTO_CUC - 12 && o.y < c.y + 14) {
        o.golpeados.push(c); daña(c, 30); const [nx, ny] = o.n || [0, -1]; empuja(c, -ny * o.dir * 6.5 + nx * 3, nx * o.dir * 6.5 + ny * 3 - 3); J.foco = { c, t: J.t };
        rotulo(pick(['¡ALTO, POLICÍA!', '¡MULTA!', '¡ATROPELLO!']), c.x, c.y - 80, { tam: 1.5, col: '#4da6ff', vida: 50 });
        SONIDO.fuerte(); J.temblor = 5;
      }
      if (o.t % 30 === 0) tono(o.t % 60 ? 700 : 950, o.t % 60 ? 700 : 950, 0.25, 'square', 0.05);
    },
    dibuja(o) {
      // de pie sobre la superficie que pisa: las ruedas hacia la tierra (en el techo va boca abajo)
      const [nx, ny] = o.pegado && o.n ? o.n : [0, -1], ang = Math.atan2(o.dir * nx, -ny);
      enMundo(o.x - nx * o.r, o.y - ny * o.r, () => { if (!imagenArma('patrulla')) g.scale(1.45, 1.45); dibujoPatrulla(o.t); }, ang, o.dir);
    },
  },
  pollo: {   // la hamburguesa gigante de Edgar: unas 4 veces lo que era el pollo
    paso(o) {
      o.t++; o.vy = Math.min(o.vy + 0.22, 13); o.rot += 0.02;
      const A = HAMBURGUESA / 2 * 0.85;
      const pasos = Math.ceil(Math.abs(o.vy) / 2);
      for (let i = 0; i < pasos; i++) {
        o.y += o.vy / pasos;
        if (o.y > AGUA_Y + 10) { chapuzon(o.x, 120); o.muerto = true; return; }
        let toca = false;
        for (let dx = -A; dx <= A; dx += A / 4) if (Terreno.solido(o.x + dx, o.y)) toca = true;
        if (o.vy > 0 && (toca || cucEn(o.x, o.y, A))) {
          if (o.bote === 0) { o.bote = 1; o.vy = -5; explota(o.x, o.y - 10, 48, 26, { texto: '¡CHOF!' }); return; }
          explota(o.x, o.y - 30, 150, 75, { texto: '¡A COMER!' });
          for (let k = 0; k < 40; k++) particula({ tipo: 'tierra', x: o.x + rnd(-A, A), y: o.y - rnd(10, 80), vx: rnd(-6, 6), vy: rnd(-9, -2), g: G, r: rnd(2.5, 5),
            col: pick(['#e28e34', '#ffc468', '#6e3a20', '#78c83c', '#dc3228', '#fac428', '#fff6d6']), vida: 90 });
          J.temblor = Math.max(J.temblor, 14);
          o.muerto = true; return;
        }
      }
    },
    dibuja(o) {
      if (imagenArma('hamburguesa')) { enMundo(o.x, o.y, () => pintaImg('hamburguesa', HAMBURGUESA, true), Math.sin(o.rot) * 0.15); return; }
      enMundo(o.x, o.y, () => dibujoPollo(7.6), Math.sin(o.rot) * 0.3);
    },
  },
  hundimiento: {
    paso(o) {
      o.t++;
      if (o.t === 1) {
        for (const c of J.cucs) if (vivo(c) && !c.invisible && Math.abs(c.x - o.x) < 90 && Math.abs(c.y - o.y) < 60) daña(c, 15);
        tono(80, 40, 1.2, 'sawtooth', 0.1); chasquido(1.2, 0.4, 500);
      }
      if (o.t <= 60 && o.t % 4 === 0) {
        const p = o.t / 60;
        for (let i = -3; i <= 3; i++) Terreno.agujero(o.x + i * 24, o.y - 10 + p * 110, 30 - Math.abs(i) * 2, false);
        J.temblor = Math.max(J.temblor, 4);
        for (let i = 0; i < 6; i++) particula({ tipo: 'tierra', x: o.x + rnd(-80, 80), y: o.y + p * 100, vx: rnd(-1, 1), vy: rnd(-3, -0.5), g: G, r: rnd(1.5, 2.8), col: pick(Terreno.esc.capas.tierra), vida: 50 });
        for (const c of J.cucs) if (c.estado === 'suelo' && !pisa(c.x, c.y)) c.estado = 'aire';
      }
      if (o.t >= 150) o.muerto = true;
      o.activo = o.t < 70;
    },
    dibuja(o) {
      // el cartel, clavado y cayendo con el suelo
      const y = o.y - 10 + Math.min(1, o.t / 60) * 100, a = Math.min(1, (150 - o.t) / 20);
      g.globalAlpha = a;
      enMundo(o.x + 40, y, () => dibujoCartel(), Math.min(0.5, o.t / 120));
      g.globalAlpha = 1;
    },
  },
  farola: {
    paso(o) {
      o.t++;
      const L = FAROLA;
      if (o.fase === 'cae') {
        if (o.t < 18) o.ang = Math.sin(o.t * 0.9) * 0.04;
        else { o.va += 0.0055; o.ang += o.va; }
        // golpea a los que pilla por debajo
        for (let s = 24; s <= L; s += 8) {
          const px = o.x + o.dir * Math.sin(o.ang) * s, py = o.y - Math.cos(o.ang) * s;
          const c = cucEn(px, py, 4, o.dueño);
          if (c && !c.invisible && !o.golpeados.includes(c) && o.t > 18) {
            o.golpeados.push(c); daña(c, 40); empuja(c, o.dir * 5, -5);
            rotulo('¡CATACROC!', c.x, c.y - 80, { tam: 2, grad: DEGRADADO.oro, vida: 50 }); SONIDO.fuerte();
          }
        }
        const tx = o.x + o.dir * Math.sin(o.ang) * L, ty = o.y - Math.cos(o.ang) * L;
        if (o.ang >= Math.PI / 2 || (o.ang > 0.3 && Terreno.solido(tx, ty))) {
          o.fase = 'tirada'; o.t = 0; J.temblor = 9;
          explota(tx, ty, 24, 18, { texto: '¡CRASH!' });
          for (let i = 0; i < 14; i++) particula({ tipo: 'chispa', x: tx, y: ty, vx: rnd(-3, 3), vy: rnd(-4, 0), g: G, r: rnd(1, 2), vida: 40, col: pick(['#e8fbff', '#ffe070', '#ffffff']) });
        }
      } else if (o.t > 70) o.muerto = true;
    },
    dibuja(o) {
      g.globalAlpha = o.fase === 'tirada' ? Math.max(0, 1 - (o.t - 40) / 30) : 1;
      enMundo(o.x, o.y, () => dibujoFarola(o.fase === 'cae'), o.ang * o.dir);
      g.globalAlpha = 1;
    },
  },
  masajista: {
    paso(o) {
      const c = o.cuc, a = o.a; o.t++;
      o.hx = a.x; o.hy = a.y;
      const puf = () => { for (let i = 0; i < 16; i++) particula({ tipo: 'humo', x: c.x + rnd(-12, 12), y: c.y - rnd(0, ALTO_CUC), vx: rnd(-0.8, 0.8), vy: rnd(-1, 0), r: rnd(4, 7), vida: 40, col: '#ffd8ec' }); tono(900, 300, 0.15, 'sine', 0.06); };
      if (o.t === 1) {
        puf();
        if (a !== c) {
          // se pone al lado donde quepa, mirando al compañero
          let lado = a.x > c.x ? -1 : 1;
          if (chocaCuerpo(a.x + lado * 18, a.y - 2)) lado = -lado;
          c.x = a.x + lado * 18; c.y = a.y - 2; asienta(c); c.dir = -lado;
        }
        c.congelado = true; c.estado = 'suelo'; c.vx = c.vy = 0;
        puf();
      }
      if (o.t > 1 && o.t < 100) {
        if (o.t % 12 === 1) { c.accion = { pose: (o.t / 12 | 0) % 2 ? 'punyo0' : 'apunta0', t: 12 }; tono(500 + (o.t % 24) * 10, 400, 0.06, 'triangle', 0.04); }
        if (o.t % 6 === 0) particula({ tipo: 'corazon', x: a.x + rnd(-12, 12), y: a.y - rnd(25, 50), vx: rnd(-0.4, 0.4), vy: rnd(-1.2, -0.4), r: rnd(2.5, 4), vida: rnd(40, 70), col: pick(['#ff6fb5', '#ff3a7a', '#ffb0d8']) });
      }
      if (o.t === 70) {
        a.vida = Math.min(150, a.vida + 40); a.veneno = null;
        if (a !== c && a.eq === c.eq) muestraCita(['persona', 'dispensi'], 2);
        rotulo('+40', a.x, a.y - ALTO_CUC - 14, { col: '#7aff8a', tam: 2, vida: 80 });
        rotulo('¡QUÉ GUSTITO!', a.x, a.y - ALTO_CUC - 40, { col: '#ffb0d8', tam: 1.5, vida: 70 });
        SONIDO.campana();
      }
      if (o.t === 110) {
        puf();
        c.x = o.ox; c.y = o.oy; c.dir = o.odir; c.accion = null; c.congelado = false; c.estado = 'suelo';
        puf();
        c.masajeando = false; o.muerto = true;
        if (J.fase === 'turno') tras(c, 'retirada');
      }
    },
    dibuja() {},
  },
  // ---- cajas que caen en paracaídas ----
  caja: {
    paso(o) {
      o.t++;
      if (o.revienta) {
        if (o.clase === 'armas' && J.modoJuego !== MODO_A_HOSTIAS) explota(o.x, o.y, 34, 28, { texto: '¡BUM!' });
        else { rotulo('¡NOOO!', o.x, o.y - 30, { col: '#ff7a7a', vida: 40 }); for (let i = 0; i < 12; i++) particula({ tipo: 'tierra', x: o.x, y: o.y, vx: rnd(-3, 3), vy: rnd(-4, -1), g: G, r: 2, col: pick(['#a0602a', '#c8803a']), vida: 50 }); }
        o.muerto = true; return;
      }
      if (o.y > AGUA_Y) { chapuzon(o.x, 14); o.muerto = true; return; }
      if (o.paracaidas) {
        o.y += 1.8; o.x += Math.sin(o.t / 25) * 0.4 + J.viento * 0.3;
        if (Terreno.chocaCirculo(o.x, o.y, o.r) || cucEn(o.x, o.y + o.r, 0)) { o.paracaidas = false; o.fisica = true; o.vy = 0; o.vx = 0; chasquido(0.15, 0.3, 700); }
      } else { fisicaObjeto(o, 0.1); o.activo = !o.suelo; o.camara = o.activo; }
      // ¿la coge alguien?
      for (const c of J.cucs) if (vivo(c) && !c.congelado && Math.abs(c.x - o.x) < 20 && o.y > c.y - ALTO_CUC - 6 && o.y < c.y + 10) { recogeCaja(c, o); return; }
    },
    explosion(o) { o.revienta = true; },
    dibuja(o) {
      enMundo(o.x, o.y + o.r, () => {
        if (o.paracaidas && imagenArma('paracaidas')) { g.save(); g.rotate(Math.sin(o.t / 25) * 0.12); g.translate(0, -20); pintaImg('paracaidas', 62, true); g.restore(); }
        else if (o.paracaidas) {
          const s = Math.sin(o.t / 25) * 0.15;
          g.save(); g.rotate(s);
          g.strokeStyle = '#ffffff'; g.lineWidth = 0.8; g.beginPath();
          for (const px of [-11, -4, 4, 11]) { g.moveTo(px * 0.9, -22); g.lineTo(px * 2.4, -58); }
          g.stroke();
          g.fillStyle = '#1a0f1f'; g.beginPath(); g.ellipse(0, -58, 31, 17, 0, Math.PI, 0); g.fill();
          for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#e83a3a'; g.beginPath(); g.moveTo(0, -58); g.ellipse(0, -58, 30, 16, 0, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6); g.closePath(); g.fill(); }
          g.restore();
        }
        const im = imagenArma(o.clase === 'vida' ? 'caja_vida' : 'caja_armas');
        if (im) { const t = 24, s = t / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; g.imageSmoothingEnabled = true; g.drawImage(im, -w / 2, -h, w, h); }
        else { RR(-11, -22, 22, 22, '#1a0f1f'); RR(-10, -21, 20, 20, '#a0602a'); if (o.clase === 'vida') { RR(-2, -17, 4, 12, '#e83a3a'); RR(-6, -13, 12, 4, '#e83a3a'); } }
      });
    },
  },
});

function recogeCaja(c, o) {
  o.muerto = true;
  if (o.clase === 'vida') {
    muestraCita(['a-lo-mejor-es-por-la-fotosintesis', 'surrealismo'], 3);
    c.vida = Math.min(150, c.vida + 30); c.veneno = null;
    rotulo('+30', c.x, c.y - ALTO_CUC - 14, { col: '#7aff8a', tam: 2, vida: 80 });
    aviso(`${c.p.nombre} SE CURA`);
  } else {
    const basicas = ['traca', 'masclet', 'avioneta', 'mierda', 'carro', 'alcantarilla', 'extintor', 'pale', 'martillo',
      'mascleta', 'castillo', 'crema', 'apisonadora', 'bombona', 'taladro', 'escalera', 'paraguas', 'patinete', 'wallapop', 'ladrillos', 'dron', 'muelle',
      'cuquis', 'ratolines', 'splinter', 'borracho', 'mosquitos', 'avispero', 'planta', 'trampa', 'kinton', 'perforadora', 'amunt'];
    const r = Math.random();
    const id = J.modoJuego === MODO_A_HOSTIAS
      ? pick(ARMAS.filter(a => habilitadaAHostias(a.id) && !armaPermanente(a.id) && a.municion !== Infinity)).id
      : J.armaUnica ? armaCajaUnica() : r < 0.1 ? pick(['caloret', 'dana', 'ximobayo', 'nitdelfoc', 'petardobomba', 'ovni', 'forca', 'dragon', 'corda', 'cupido']) : r < 0.5 ? pick(ESPECIALES).id : pick(basicas);
    if (J.armaUnica) (c.eq.cajas = c.eq.cajas || {})[id] = (c.eq.cajas[id] || 0) + 1;
    else c.eq.municion[id] = (c.eq.municion[id] || 0) + 1;
    rotulo(ARMA[id].nombre, c.x, c.y - ALTO_CUC - 24, { col: ARMA[id].especial ? '#ffd23f' : '#ffffff', tam: 1.5, vida: 90 });
    aviso(`LOS ${c.eq.nombre} TIENEN ${ARMA[id].nombre}`);
  }
  SONIDO.ok(); for (let i = 0; i < 12; i++) particula({ tipo: 'chispa', x: o.x, y: o.y - 10, vx: rnd(-2, 2), vy: rnd(-3, -0.5), r: 1.5, vida: 30, col: pick(['#ffffff', '#ffe070']) });
}
function soltarCaja() {
  if (!J.primeraCaja) {
    J.primeraCaja = true;
    if (['islas', 'islasConPuentes', 'archipielago', 'dosislas'].includes(Terreno.plantilla)) muestraCita('marsupielago', 3, 1);
  }
  let x = rnd(150, MW - 150);
  for (let k = 0; k < 20; k++) { const y = Terreno.sueloCielo(x); if (y < AGUA_Y && Terreno.bajoTecho(x)) break; x = rnd(150, MW - 150); }
  const suelo = Terreno.sueloCielo(x), techo = Terreno.cielo(x);
  J.obj.push({ tipo: 'caja', clase: Math.random() < 0.35 ? 'vida' : 'armas', x, y: Math.max(techo ? techo + 14 : -60, suelo - 380), vx: 0, vy: 0, r: 11, paracaidas: true, activo: true, camara: true, t: 0 });
  tono(700, 900, 0.15, 'triangle', 0.08);
}

// ---------------------------------------------------------------------
//  Dibujos (unidades del mundo, mirando a la derecha, el suelo en y = 0)
// ---------------------------------------------------------------------
const B = '#1a0f1f';
function dibujoMoto(t) {
  if (pintaImg('moto', 52, true)) return;
  const rueda = x => { elipse(x, -7, 7.5, 7.5, B); elipse(x, -7, 5.5, 5.5, '#3a3a40'); elipse(x, -7, 2, 2, '#c8ccd8'); g.strokeStyle = '#8a8a94'; g.lineWidth = 0.7; g.beginPath(); for (let i = 0; i < 3; i++) { const a = t / 3 + i * 2.1; g.moveTo(x, -7); g.lineTo(x + Math.cos(a) * 5, -7 + Math.sin(a) * 5); } g.stroke(); };
  rueda(-15); rueda(16);
  g.fillStyle = B; g.beginPath(); g.moveTo(-18, -14); g.lineTo(10, -16); g.lineTo(17, -9); g.lineTo(-4, -6); g.closePath(); g.fill();
  g.fillStyle = '#e83a3a'; g.beginPath(); g.moveTo(-16, -14); g.lineTo(9, -15); g.lineTo(14, -10); g.lineTo(-4, -8); g.closePath(); g.fill();
  RR(-6, -21, 16, 6, B); RR(-5, -20, 14, 4, '#c0302a'); RR(-5, -20, 14, 1.4, '#ff8a7a');
  RR(-22, -17, 10, 4, B); RR(-21, -16, 8, 2, '#2a2a30');
  g.strokeStyle = B; g.lineWidth = 2.4; g.beginPath(); g.moveTo(16, -7); g.lineTo(11, -26); g.lineTo(6, -27); g.stroke();
  g.strokeStyle = '#c8ccd8'; g.lineWidth = 1.2; g.stroke();
  RR(-24, -11, 9, 3, '#8a8a94');
  elipse(14, -24, 2.4, 2.4, '#fff6c2');
}
function dibujoCerdo(t) {
  if (pintaImg(Math.floor(t / 7) % 2 ? 'cerdo2' : 'cerdo', 28, true, true)) return;
  const p = Math.floor(t / 5) % 2;
  RR(-8, -6, 3, 6 - p * 2, '#e0708a'); RR(4, -6, 3, 4 + p * 2, '#e0708a'); RR(-4, -6, 3, 4 + p * 2, '#d06078'); RR(7, -6, 3, 6 - p * 2, '#d06078');
  elipse(0, -11, 13, 8.5, B); elipse(0, -11, 12, 7.5, '#ffa6bc'); elipse(-2, -14, 8, 3, '#ffc6d4');
  elipse(11, -14, 6.5, 6.5, B); elipse(11, -14, 5.6, 5.6, '#ffa6bc');
  elipse(16, -13, 3, 2.6, B); elipse(16, -13, 2.3, 2, '#ff7a9a'); RR(15, -14, 0.8, 1.6, B); RR(16.6, -14, 0.8, 1.6, B);
  g.fillStyle = '#ff8aa8'; g.beginPath(); g.moveTo(8, -19); g.lineTo(10, -24); g.lineTo(12.5, -19.5); g.fill();
  RR(12, -16.5, 1.6, 1.6, B);
  g.strokeStyle = '#e0708a'; g.lineWidth = 1.4; g.beginPath(); g.arc(-14, -13, 2.2, 0, 5); g.stroke();
  // el petardo a la espalda
  RR(-4, -23, 4, 7, B); RR(-3.4, -22.4, 2.8, 5.8, '#e83a3a'); g.strokeStyle = '#3a2a1a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-2, -23); g.lineTo(-3, -26); g.stroke();
}
function dibujoPatrulla(t) {
  if (pintaImg('patrulla', 50, true, true)) { const on = Math.floor(t / 6) % 2; g.fillStyle = on ? 'rgba(255,60,60,.35)' : 'rgba(60,140,255,.35)'; g.beginPath(); g.arc(on ? 4 : -2, -26, 12, 0, 7); g.fill(); return; }
  const rueda = x => { elipse(x, -5, 5, 5, B); elipse(x, -5, 2.4, 2.4, '#9a9aa8'); };
  RR(-24, -17, 48, 13, B); RR(-23, -16, 46, 11, '#f4f4f8'); RR(-23, -11, 46, 3, '#2a5ac8');
  RR(-12, -26, 26, 10, B); RR(-11, -25, 24, 9, '#f4f4f8'); RR(-9, -24, 9, 7, '#8fd8f0'); RR(2, -24, 9, 7, '#8fd8f0');
  const on = Math.floor(t / 6) % 2;
  RR(-6, -30, 6, 4, on ? '#ff3030' : '#802020'); RR(0, -30, 6, 4, on ? '#203080' : '#40a0ff');
  if (on) { g.fillStyle = 'rgba(255,60,60,.25)'; g.beginPath(); g.arc(-3, -28, 12, 0, 7); g.fill(); } else { g.fillStyle = 'rgba(60,140,255,.25)'; g.beginPath(); g.arc(3, -28, 12, 0, 7); g.fill(); }
  RR(21, -15, 3, 4, '#fff6c2'); RR(-24, -15, 2, 4, '#ff3030');
  rueda(-14); rueda(14);
}
function dibujoPollo(s = 1) {
  if (pintaImg('pollo', 31 * s)) return;
  g.save(); g.scale(s, s);
  // muslos
  for (const d of [-1, 1]) {
    g.save(); g.translate(d * 9, -2); g.rotate(d * 0.6);
    elipse(0, 0, 5, 7, B); elipse(0, 0, 4.2, 6.2, '#b0601e'); RR(-1, 5, 2, 6, B); RR(-0.6, 5, 1.2, 6, '#f4f0e0'); elipse(-1, 11, 1.6, 1.6, '#f4f0e0'); elipse(1, 11, 1.6, 1.6, '#f4f0e0');
    g.restore();
  }
  elipse(0, -8, 15, 10.5, B); elipse(0, -8, 14, 9.5, '#c87a2a'); elipse(-2, -11, 10, 5.5, '#e0a04a'); elipse(-5, -13, 4, 2, '#f8d890');
  RR(-8, -9, 2, 2, '#8a4a1a'); RR(4, -6, 2, 2, '#8a4a1a'); RR(0, -13, 2, 1.5, '#8a4a1a');
  g.restore();
}
function dibujoAscensor(cable) {
  if (pintaImg('ascensor', 52, true)) return;
  if (cable) { g.strokeStyle = '#3a3a40'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -50); g.lineTo(2, -64); g.lineTo(-1, -70); g.stroke(); }
  RR(-18, -50, 36, 50, B); RR(-17, -49, 34, 48, '#9a9aa8'); RR(-17, -49, 34, 3, '#c8c8d0');
  RR(-14, -42, 13, 40, '#7a7a84'); RR(1, -42, 13, 40, '#7a7a84'); RR(-1, -42, 2, 40, B);
  RR(-6, -48, 12, 5, B); RR(-5, -47, 10, 3, '#ff5030'); RR(-1, -47, 2, 3, '#ffe070');
}
// el balón gigante necesita mirar muchos puntos del borde: con 8 se colaba por los salientes
function chocaBalon(x, y, r) {
  for (let a = 0; a < 24; a++) if (Terreno.solido(x + Math.cos(a * Math.PI / 12) * r, y + Math.sin(a * Math.PI / 12) * r)) return true;
  return Terreno.solido(x, y) || Terreno.solido(x, y + r * 0.6) || Terreno.solido(x, y - r * 0.6);
}
// hacia fuera de la tierra que toca el balón: la media de los puntos del borde que están dentro, al revés
function normalBalon(x, y, r) {
  let nx = 0, ny = 0;
  for (let a = 0; a < 24; a++) { const cx = Math.cos(a * Math.PI / 12), cy = Math.sin(a * Math.PI / 12); if (Terreno.solido(x + cx * (r + 2), y + cy * (r + 2))) { nx -= cx; ny -= cy; } }
  const l = Math.hypot(nx, ny);
  return l ? [nx / l, ny / l] : [0, -1];
}
function dibujoBalon() {
  if (pintaImg('balon', 13)) return;
  elipse(0, 0, 6.5, 6.5, B); elipse(0, 0, 5.6, 5.6, '#ffffff');
  g.fillStyle = B; g.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; g.lineTo(Math.cos(a) * 2.2, Math.sin(a) * 2.2); } g.fill();
  for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57 + 0.63; elipse(Math.cos(a) * 4.6, Math.sin(a) * 4.6, 1.3, 1.3, '#3a3a40'); }
}
function dibujoCubito() {
  if (pintaImg('cubito', 8)) return;
  g.globalAlpha *= 0.92;
  RR(-3.6, -3.6, 7.2, 7.2, '#3f8ac8'); RR(-3, -3, 6, 6, '#a8e6ff'); RR(-3, -3, 6, 1.5, '#ffffff'); RR(-3, -3, 1.5, 6, '#e8fbff');
  g.globalAlpha /= 0.92;
}
function dibujoFarola(luz) {
  if (pintaImg('farola', FAROLA + 10, true)) { if (luz) { g.fillStyle = 'rgba(255,240,160,.25)'; g.beginPath(); g.arc(0, -(FAROLA + 10) * 0.885, 26, 0, 7); g.fill(); } return; }
  g.save(); g.scale(FAROLA / 150, FAROLA / 150);
  RR(-4, -6, 8, 6, B); RR(-3, -5, 6, 5, '#3a4a46');
  RR(-2, -150, 4, 146, B); RR(-1.2, -150, 2.4, 146, '#4a5a56'); RR(-1.2, -150, 0.8, 146, '#6a7a76');
  RR(-2, -150, 18, 3, B); RR(10, -152, 12, 8, B); RR(11, -151, 10, 4, '#3a4a46'); RR(12, -147, 8, 3, luz ? '#fff6c2' : '#a0a080');
  if (luz) { g.fillStyle = 'rgba(255,240,160,.25)'; g.beginPath(); g.arc(16, -144, 14, 0, 7); g.fill(); }
  g.restore();
}
function dibujoCartel() {
  const im = imagenArma('cartel');
  if (im) { const h = 46, w = h * im.naturalWidth / im.naturalHeight; pintaImg('cartel', 46, true); txtMundo('SE VENDE', -w / 2 + w * 0.57, -h + h * 0.36, 0.5); return; }
  RR(-1.5, -40, 3, 40, B); RR(-1, -40, 2, 40, '#8a5a30');
  RR(-20, -44, 40, 20, B); RR(-19, -43, 38, 18, '#fff6e0'); RR(-19, -43, 38, 4, '#e83a3a');
  txtMundo('SE VENDE', 0, -37.5, 0.7);
}
// Texto con la fuente del juego dentro de un dibujo del mundo
function txtMundo(t, x, y, k = 1) {
  g.save(); g.translate(x, y); g.scale(k, k);
  escribe(g, t, 0, 0, { esc: 1, col: '#1a0f1f', alinea: 'centro' }); g.restore();
}

// Iconos de las especiales (para el menú y la mano), centrados en 0,0, unos 22 de lado
const ICONO_ESP = { moto: 'moto', forca: 'forca', ronda: 'ronda', ascensor: 'ascensor', chut: 'balon', grua: 'gancho', piara: 'cerdo', pintura: 'rodillo', masaje: 'aceite',
  alarma: 'alarma', pantallazo: 'monitor', cubitos: 'cubito', desaparece: 'puf', perreo: 'radio', patrulla: 'patrulla', pollo: 'alita', piso: 'cartel', farola: 'farola' };
function dibujoEspecial(id) {
  if (ICONO_ESP[id] && pintaImg(ICONO_ESP[id], 22, false, id === 'piara' || id === 'patrulla')) return;
  switch (id) {
    case 'moto': g.save(); g.scale(0.62, 0.62); g.translate(0, 12); dibujoMoto(0); g.restore(); break;
    case 'forca': {
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, 11);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.4, '#bfefff'); gr.addColorStop(0.75, 'rgba(90,180,255,.8)'); gr.addColorStop(1, 'rgba(60,120,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); break;
    }
    case 'ascensor': g.save(); g.scale(0.42, 0.42); g.translate(0, 25); dibujoAscensor(false); g.restore(); break;
    case 'chut': g.save(); g.scale(1.5, 1.5); dibujoBalon(); g.restore(); break;
    case 'grua':
      RR(-1, -11, 2, 10, B); RR(-5, -3, 10, 5, B); RR(-4, -2, 8, 3, '#ffd23f');
      g.strokeStyle = B; g.lineWidth = 3; g.beginPath(); g.arc(0, 6, 4, -Math.PI / 2, Math.PI * 0.9); g.stroke(); g.strokeStyle = '#c8ccd8'; g.lineWidth = 1.6; g.stroke(); break;
    case 'piara': g.save(); g.scale(0.8, 0.8); g.translate(-2, 12); dibujoCerdo(0); g.restore(); break;
    case 'pintura':
      RR(-10, -9, 18, 8, B); RR(-9, -8, 16, 6, '#ff5a8a'); RR(-9, -8, 16, 2, '#ffa6c2');
      RR(7, -6, 3, 2, B); RR(9, -6, 2, 8, B); RR(-1, 2, 12, 2, B); RR(-1, 2, 2, 9, B); RR(-0.4, 3, 0.8, 7, '#8a5a30'); break;
    case 'masaje': corazon(-3, -1, 6, '#ff3a7a'); corazon(6, -6, 3.6, '#ff8ab8'); break;
    case 'alarma':
      elipse(0, 0, 9, 9, B); elipse(0, 0, 8, 8, '#e83a3a'); elipse(-2, -2, 3, 3, '#ff8a7a'); elipse(0, 0, 2.5, 2.5, '#ffe070');
      g.strokeStyle = '#ffe070'; g.lineWidth = 1.4; for (const d of [-1, 1]) { g.beginPath(); g.arc(0, 0, 11, d > 0 ? -0.6 : Math.PI - 0.6, d > 0 ? 0.6 : Math.PI + 0.6); g.stroke(); } break;
    case 'pantallazo':
      RR(-11, -9, 22, 15, B); RR(-10, -8, 20, 13, '#1f5fd6'); RR(-2, 6, 4, 3, B); RR(-6, 9, 12, 2, B);
      RR(-6, -5, 2, 2, '#ffffff'); RR(-6, -1, 2, 2, '#ffffff'); g.strokeStyle = '#ffffff'; g.lineWidth = 1.4; g.beginPath(); g.arc(4, -1.5, 3.5, Math.PI * 0.6, Math.PI * 1.4); g.stroke(); break;
    case 'cubitos': for (const [x, y] of [[-5, 3], [5, 3], [0, -5]]) { g.save(); g.translate(x, y); g.rotate(x * 0.05); g.scale(1.3, 1.3); dibujoCubito(); g.restore(); } break;
    case 'desaparece':
      g.globalAlpha *= 0.55; elipse(0, -4, 6, 6, '#e0e0f0'); g.fillStyle = '#e0e0f0'; g.beginPath(); g.moveTo(-6, -4); g.lineTo(-7, 10); g.lineTo(-3, 7); g.lineTo(0, 10); g.lineTo(3, 7); g.lineTo(7, 10); g.lineTo(6, -4); g.fill(); g.globalAlpha /= 0.55;
      RR(-3, -6, 2, 2, B); RR(1, -6, 2, 2, B); break;
    case 'perreo':
      for (const [x, y, c] of [[-5, 2, '#ff6fb5'], [5, -3, '#ffd23f']]) { elipse(x, y + 4, 3, 2.4, c, -0.4); RR(x + 2, y - 8, 1.4, 12, c); RR(x + 2, y - 8, 5, 2, c); } break;
    case 'patrulla': g.save(); g.scale(0.45, 0.45); g.translate(0, 14); dibujoPatrulla(0); g.restore(); break;
    case 'pollo': if (pintaImg('hamburguesa', 24)) break; g.save(); g.translate(0, 4); dibujoPollo(0.75); g.restore(); break;
    case 'piso': g.save(); g.scale(0.5, 0.5); g.translate(0, 34); dibujoCartel(); g.restore(); break;
    case 'farola': g.save(); g.scale(0.15, 0.15); g.translate(-8, 75); dibujoFarola(true); g.restore(); break;
    default: dibujoComun(id);
  }
}
