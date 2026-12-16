'use strict';
const WALLAPOP_TURNOS = 2;   // turnos (de cualquier equipo) que tarda en llegar el envío de Wallapop
// =====================================================================
//  ARMAS Y HERRAMIENTAS NUEVAS (ronda de diciembre)
//  Destructivas: mascletà, nit del foc, castillo de fuegos, cremà, apisonadora,
//  bombona de butano y petardo bomba.
//  Herramientas: taladro, escalera, paraguas, patinete, Wallapop, ladrillos, dron y muelle.
//  Al final, los grupos del menú de armas.
// =====================================================================

const NUEVAS = [
  { id: 'mascleta', nombre: 'MASCLETÀ', tipo: 'deja', municion: 1, desc: 'UNA RISTRA EN EL SUELO. CADA VEZ MÁS FUERTE Y TERREMOTO FINAL.' },
  { id: 'nitdelfoc', nombre: 'NIT DEL FOC', tipo: 'objetivo', municion: 1, desc: '30 COHETES, CARCASAS GORDAS Y TRACA FINAL. MEDIA PANTALLA ARRASADA.' },
  { id: 'castillo', nombre: 'CASTILLO DE FUEGOS', tipo: 'deja', municion: 1, desc: 'LO PONES A TUS PIES Y CORRE. TIRA PALMERAS DE FUEGO ALREDEDOR.' },
  { id: 'crema', nombre: 'CREMÀ', tipo: 'deja', municion: 1, desc: 'UNA FALLA GRANDE QUE ARDE: QUEMA MUCHO SUELO ALREDEDOR Y EMPUJA A TODOS.' },
  { id: 'apisonadora', nombre: 'APISONADORA', tipo: 'deja', municion: 1, desc: 'AVANZA ALLANANDO TODO LO QUE PISA. Y A QUIEN PILLE.' },
  { id: 'bombona', nombre: 'BOMBONA DE BUTANO', tipo: 'deja', municion: 1, desc: 'SE QUEDA AHÍ. AL PRIMER GOLPE, EXPLOTA MUCHÍSIMO.' },
  { id: 'petardobomba', nombre: 'MASCLET DE 20 PAVOS', tipo: 'deja', municion: 1, desc: 'UN SUPER MASCLET ROJO. TARDA 5 SEGUNDOS Y SE LLEVA MEDIO MAPA.' },
  { id: 'taladro', nombre: 'TALADRO', tipo: 'apunta', municion: 2, desc: 'CAVA UN TÚNEL HACIA DONDE APUNTAS.' },
  { id: 'escalera', nombre: 'ESCALERA', tipo: 'usa', municion: 2, desc: 'PONE UNOS ESCALONES DELANTE. NO GASTA EL TURNO.' },
  { id: 'paraguas', nombre: 'PARAGUAS', tipo: 'usa', municion: 2, desc: 'CAES FLOTANDO Y NO TE HACES DAÑO. TAMBIÉN EN EL AIRE.' },
  { id: 'patinete', nombre: 'PATINETE', tipo: 'usa', municion: 1, desc: '5 SEGUNDOS CORRIENDO MUY RÁPIDO Y ATROPELLANDO. LUEGO SE ACABA EL TURNO.' },
  { id: 'wallapop', nombre: 'ENVÍO WALLAPOP', tipo: 'objetivo', municion: 1, desc: 'TE ENVÍAS DONDE QUIERAS. LLEGAS 2 TURNOS DESPUÉS Y MIENTRAS TE QUEDAS EN LA CAJA (SI LA REVIENTAN, SALES).' },
  { id: 'ladrillos', nombre: 'LADRILLOS', tipo: 'objetivo', municion: 3, desc: 'LEVANTA UNA PARED DE LADRILLO. NO GASTA EL TURNO.' },
  { id: 'dron', nombre: 'DRON', tipo: 'usa', municion: 1, desc: 'LO LLEVAS CON LAS FLECHAS. DISPARA PARA SOLTAR LA BOMBA.' },
  { id: 'muelle', nombre: 'MUELLE', tipo: 'usa', municion: 2, desc: 'TE LANZA MUY ALTO. CAES SIN HACERTE DAÑO.' },
];
NUEVAS.push(
  { id: 'caloret', nombre: 'EL CALORET', tipo: 'objetivo', municion: 0, super: true, desc: 'RITA BORRACHA ANDA POR AHÍ ESTAMPANDO DE 20 A 30 TROS DE BAC.' },
  { id: 'dana', nombre: 'LA DANA', tipo: 'accion', municion: 0, super: true, desc: 'UN TSUNAMI CRUZA EL MAPA Y EL AGUA SUBE PARA SIEMPRE.' },
);
for (const a of NUEVAS) { ARMAS.push(a); ARMA[a.id] = a; SPEC_IMG[a.id] = { t: 26 }; }
ICONO_DE.caloret = 'rita';
SPEC_IMG.rita = { t: 26 };
SPEC_IMG.taladro = { t: 30 };
SPEC_IMG.petardobomba = { t: 78, rot: -0.71 };   // un masclet rojo y más gordo
LANZADOS.add('forca'); LANZADOS.add('carcasa'); LANZADOS.add('bombita');

// el primer punto de suelo cerca de (x, y): sube si está dentro de la tierra y baja si está en el aire
function sueloCerca(x, y, arriba = 60, abajo = 160) {
  let yy = Math.round(y);
  for (let k = 0; k < arriba && Terreno.solido(x, yy); k++) yy--;
  if (Terreno.solido(x, yy)) return null;
  for (let k = 0; k < abajo; k++, yy++) if (Terreno.solido(x, yy + 1)) return yy;
  return null;
}
// La bombona revienta con cualquier golpe: puñetazos, patadas, corchos, caídas y explosiones
function golpeaObjetos(x, y, m) {
  for (const o of J.obj) if (o.tipo === 'bombona' && !o.prendida && Math.hypot(o.x - x, o.y - 6 - y) < m) { OBJETOS.bombona.explosion(o); return true; }
  return false;
}
const FUEGOS = ['#ff4040', '#ffd23f', '#4cc9f0', '#9be564', '#ff6fb5', '#ffffff', '#c77dff'];
function estallido(x, y, n, col) {
  for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(1.5, 5); particula({ tipo: 'chispa', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0.05, r: rnd(1.2, 2.4), vida: rnd(30, 55), col: col || pick(FUEGOS) }); }
  J.destellos.push({ x, y, r: 26, t: 0 });
  chasquido(0.25, 0.25, 1500); tono(rnd(120, 200), 60, 0.3, 'sine', 0.12);
}

Object.assign(ESP, {
  // ---- superdestructivas
  caloret(c, k) {
    const dir = c.dir, n = 20 + Math.floor(Math.random() * 11);
    // cae del cielo donde has elegido y se pone a andar por el escenario
    J.obj.push({ tipo: 'rita', dir, x: k.x, y: Math.min(k.y, J.cam.y) - 300, vy: 0, ang: 0, n, tirados: 0, t: 0, lanza: 0, activo: true, camara: true });
    rotulo('¡QUÉ CALORET!', c.x, c.y - ALTO_CUC - 30, { tam: 2, grad: DEGRADADO.fuego, vida: 90 });
    tono(110, 70, 1, 'sawtooth', 0.08);
    return 'retirada';
  },
  dana(c) {
    const d = c.dir;
    J.obj.push({ tipo: 'dana', d, x: d > 0 ? -250 : MW + 250, y: AGUA_Y - 200, t: 0, base: AGUA_Y, fondo: true, activo: true, camara: true });
    rotulo('¡QUE VIENE LA DANA!', c.x, c.y - ALTO_CUC - 30, { tam: 2, col: '#8fd8f0', vida: 90 });
    tono(60, 40, 2, 'sawtooth', 0.12);
    return 'retirada';
  },
  // ---- destructivas
  mascleta(c) {
    const pts = []; let x = c.x + c.dir * 22, y = c.y;
    for (let k = 0; k < 12; k++) { const yy = sueloCerca(x, y, 30, 60); if (yy === null) break; pts.push([x, yy]); y = yy; x += c.dir * 17; }
    if (!pts.length) pts.push([c.x + c.dir * 16, c.y]);
    J.obj.push({ tipo: 'mascleta', pts, x: pts[0][0], y: pts[0][1], t: 0, mecha: 200, k: 0, activo: true, camara: true });
    c.accion = { pose: 'punyo0', t: 14 }; tono(200, 120, 0.1, 'square', 0.05);
    return 'retirada';
  },
  nitdelfoc(c, k) {
    J.obj.push({ tipo: 'nit', cx: k.x, cy: Math.min(k.y, Terreno.sueloBajo(k.x, 0)) , x: k.x, y: k.y, t: 0, salidos: 0, activo: true, camara: true });
    rotulo('¡NIT DEL FOC!', c.x, c.y - ALTO_CUC - 30, { tam: 2, grad: DEGRADADO.fuego, vida: 80 });
    SONIDO.especial();
    return 'retirada';
  },
  castillo(c) {   // se deja a los pies, como el masclet, y espera un poco antes de empezar
    const x = c.x + c.dir * 16, ys = sueloCerca(x, c.y - 4, 40, 200) ?? c.y;
    J.obj.push({ tipo: 'castillo', x, y: ys, t: -90, activo: true, camara: true, tiros: 0 });
    c.accion = { pose: 'punyo0', t: 14 }; tono(300, 200, 0.12, 'square', 0.08);
    return 'retirada';
  },
  crema(c) {
    J.obj.push({ tipo: 'falla', x: c.x + c.dir * 34, y: c.y - 20, vx: c.dir * 0.4, vy: -1, r: 16, fisica: true, t: 0, mecha: 240, activo: true, camara: true });
    c.accion = { pose: 'punyo0', t: 14 };
    rotulo('¡QUE ARDA!', c.x, c.y - ALTO_CUC - 24, { tam: 1.5, grad: DEGRADADO.fuego, vida: 60 });
    return 'retirada';
  },
  apisonadora(c) {
    J.obj.push({ tipo: 'apisonadora', x: c.x + c.dir * 40, y: c.y, vy: 0, dir: c.dir, t: 0, activo: true, camara: true, tocados: [] });
    tono(80, 70, 0.4, 'sawtooth', 0.08);
    return 'retirada';
  },
  bombona(c) {
    J.obj.push({ tipo: 'bombona', x: c.x + c.dir * 18, y: c.y - 12, vx: c.dir * 0.5, vy: -1.2, r: 8, fisica: true, t: 0, activo: true });
    c.accion = { pose: 'punyo0', t: 14 }; tono(160, 120, 0.12, 'square', 0.06);
    rotulo('CUIDADÍN...', c.x, c.y - ALTO_CUC - 24, { col: '#ffb000', vida: 60 });
    return 'retirada';
  },
  petardobomba(c) {
    J.obj.push({ tipo: 'petardobomba', x: c.x + c.dir * 24, y: c.y - 12, vx: c.dir * 0.5, vy: -1.4, r: 11, fisica: true, t: 0, mecha: 300, activo: true, camara: true });
    c.accion = { pose: 'punyo0', t: 14 }; tono(200, 120, 0.1, 'square', 0.05);
    return 'retirada';
  },
  // ---- herramientas
  taladro(c, f, hx, hy, dx, dy) {
    c.accion = null; c.estado = 'cava'; c.cavaT = 160; c.cavaDir = [dx, dy]; c.cavaDesde = J.t; c.cavaVacio = 0;
    muestraCita('pala', 2);
    if (dx) c.dir = Math.sign(dx);
    return 'sigue';
  },
  escalera(c) {
    // tablones en escalón hacia delante: se suben andando
    const x0 = c.x + c.dir * 18;
    let puestos = 0;
    // cada peldaño es macizo hasta el suelo: sin huecos por los que colarse
    for (let k = 0; k < 10; k++) {
      const x = x0 + c.dir * (k * 16 + 8), arriba = c.y - (k + 1) * 12 - 1, h = (k + 1) * 12 + 8;
      if (x < 10 || x > MW - 10 || arriba < 20) break;
      Terreno.pega(imagenPeldano(h), x, arriba + h / 2, 0); puestos++;
    }
    tono(300, 200, 0.12, 'square', 0.08); chasquido(0.1, 0.3, 900);
    rotulo('¡ESCALERA!', c.x, c.y - ALTO_CUC - 20, { col: '#e0b07a', vida: 50 });
    return 'sigue';
  },
  paraguas(c) {
    c.paraguas = true; SONIDO.salto();
    rotulo('¡FLOP!', c.x, c.y - ALTO_CUC - 30, { col: '#ffffff', vida: 40 });
    return 'sigue';
  },
  patinete(c) {
    c.enMoto = true; c.patinete = true;
    J.obj.push({ tipo: 'patinete', cuc: c, t: 0 });
    rotulo('¡NYEEEE!', c.x, c.y - ALTO_CUC - 24, { tam: 1.5, col: '#4cc9f0', vida: 50 });
    return 'sigue';
  },
  wallapop(c, k) {   // ver WALLAPOP_TURNOS
    if (chocaCuerpo(k.x, k.y) || Terreno.solido(k.x, k.y - 4)) { aviso('AHÍ NO CABE'); return null; }
    c.enviado = { x: k.x, y: k.y, llega: (J.turnos || 0) + WALLAPOP_TURNOS }; c.congelado = true; c.invisible = true; c.estado = 'suelo'; c.vx = c.vy = 0;
    J.obj.push({ tipo: 'paquete', cuc: c, x: c.x, y: c.y, t: 0 });   // se queda metido en la caja hasta que llegue
    J.obj.push({ tipo: 'envio', cuc: c, x: k.x, y: k.y, t: 0 });
    rotulo('¡ENVIADO!', c.x, c.y - ALTO_CUC - 20, { tam: 1.5, col: '#13c1ac', vida: 70 });
    tono(500, 800, 0.12, 'square', 0.06);
    return 'espera';
  },
  ladrillos(c, k) {
    if (J.cucs.some(o => vivo(o) && Math.abs(o.x - k.x) < 22 && o.y > k.y - 40 && o.y - ALTO_CUC < k.y + 40)) { aviso('HAY ALGUIEN EN MEDIO'); return null; }
    Terreno.pega(imagenLadrillos(), k.x, k.y, 0);
    tono(220, 160, 0.1, 'square', 0.08); chasquido(0.12, 0.3, 700);
    J.cursor = null;
    return 'sigue';
  },
  dron(c) {
    J.obj.push({ tipo: 'dron', cuc: c, x: c.x, y: c.y - 70, vx: 0, vy: 0, t: 0, activo: true, camara: true });
    tono(600, 620, 0.3, 'sawtooth', 0.03);
    return 'carro';
  },
  muelle(c) {
    c.vx = c.dir * 1.6; c.vy = -10.5; c.estado = 'aire'; c.y -= 2; c.sinCaida = true;
    c.saltoT = J.t; c.dobleHecho = true; c.cima = c.y;
    J.obj.push({ tipo: 'resto', img: 'muelle', x: c.x, y: c.y - 4, t: 0, vida: 60, tam: 18 });
    tono(200, 900, 0.25, 'square', 0.07); rotulo('¡BOING!', c.x, c.y - ALTO_CUC - 10, { tam: 2, col: '#ffe070', vida: 50 });
    return 'sigue';
  },
});

let _tablon = null, _ladrillos = null;
function imagenTablon() {
  if (_tablon) return _tablon;
  const c = document.createElement('canvas'); c.width = 18; c.height = 6; const x = c.getContext('2d');
  x.fillStyle = '#1a0f1f'; x.fillRect(0, 0, 18, 6); x.fillStyle = '#c8965a'; x.fillRect(1, 1, 16, 4); x.fillStyle = '#e0b07a'; x.fillRect(1, 1, 16, 1);
  x.fillStyle = '#8a5a30'; x.fillRect(3, 3, 1, 1); x.fillRect(14, 3, 1, 1);
  return (_tablon = c);
}
const _peldanos = {};
function imagenPeldano(h) {   // tablón arriba y caja de madera debajo hasta el suelo
  if (_peldanos[h]) return _peldanos[h];
  const c = document.createElement('canvas'); c.width = 18; c.height = h; const x = c.getContext('2d');
  x.fillStyle = '#1a0f1f'; x.fillRect(0, 0, 18, h);
  x.fillStyle = '#8a5a30'; x.fillRect(1, 5, 16, h - 6);
  x.fillStyle = '#6e4424'; for (let y = 11; y < h - 1; y += 6) x.fillRect(1, y, 16, 1);
  x.fillStyle = '#c8965a'; x.fillRect(1, 1, 16, 4); x.fillStyle = '#e0b07a'; x.fillRect(1, 1, 16, 1);
  return (_peldanos[h] = c);
}
function imagenLadrillos() {
  if (_ladrillos) return _ladrillos;
  const W = 22, H = 76, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = '#4a2a20'; x.fillRect(0, 0, W, H);
  for (let f = 0; f * 6 < H; f++) for (let k = -1; k < 3; k++) {
    const bx = k * 11 + (f % 2 ? 5 : 0) + 1, by = f * 6 + 1;
    x.fillStyle = pick(['#b8482e', '#a83e28', '#c45636']); x.fillRect(Math.max(1, bx), by, Math.min(W - 1, bx + 9) - Math.max(1, bx), 4);
    x.fillStyle = 'rgba(255,200,170,.35)'; x.fillRect(Math.max(1, bx), by, Math.min(W - 1, bx + 9) - Math.max(1, bx), 1);
  }
  return (_ladrillos = c);
}

// ---------------------------------------------------------------------
//  Objetos
// ---------------------------------------------------------------------
Object.assign(OBJETOS, {
  mascleta: {
    paso(o) {
      o.t++;
      if (o.t < o.mecha) {
        const [x, y] = o.pts[0];
        if (o.t % 2 === 0) particula({ tipo: 'chispa', x: x - (o.pts.length > 1 ? Math.sign(o.pts[1][0] - x) : 1) * 8, y: y - 4, vx: rnd(-0.8, 0.8), vy: rnd(-1.5, -0.3), r: 1.1, vida: rnd(8, 14), g: 0.05 });
        if (o.t % 30 === 0) chasquido(0.08, 0.06, 5000, null, null, 'highpass');
        return;
      }
      // cada vez más fuerte, y al final el terremoto
      const t = o.t - o.mecha;
      if (o.k < o.pts.length && t % 8 === 0) {
        const [x, y] = o.pts[o.k], f = o.k / Math.max(1, o.pts.length - 1);
        explota(x, y - 3, 14 + f * 14, 6 + Math.round(f * 10), { texto: pick(['¡PA!', '¡PAM!', '¡PUM!', '¡PATAPAM!']), empuje: 0.6 });
        o.k++; o.x = x; o.y = y;
      } else if (o.k >= o.pts.length && t % 8 === 0) {
        const [x, y] = o.pts[o.pts.length - 1];
        explota(x, y - 6, 72, 55, { texto: '¡TERRATRÈMOL!' });
        J.temblor = Math.max(J.temblor, 26);
        o.muerto = true;
      }
    },
    dibuja(o) {
      const p = o.pts.slice(o.k);
      if (!p.length) return;
      g.strokeStyle = '#3a2a1a'; g.lineWidth = Math.max(1, 1.2 * Z()); g.beginPath();
      p.forEach(([x, y], i) => { const [sx, sy] = aPantalla(x, y - 9); i ? g.lineTo(sx, sy) : g.moveTo(sx, sy); }); g.stroke();
      for (const [x, y] of p) enMundo(x, y - 8, () => { RR(-1.6, 0, 3.2, 7, '#1a0f1f'); RR(-1, 0.6, 2, 5.8, '#e83a3a'); RR(-1, 0.6, 2, 1.4, '#ffd23f'); });
      if (o.t < o.mecha) { const s = Math.ceil((o.mecha - o.t) / 60), [x, y] = aPantalla(o.pts[0][0], o.pts[0][1] - 30); txt(String(s), x, y, { tam: 1.5, col: s <= 1 ? '#ff5050' : '#ffffff', alinea: 'centro' }); }
    },
  },
  nit: {   // 30 cohetes por toda la zona, cada uno suelta carcasas; algunos son carcasas gordas, y al final la traca de truenos
    paso(o) {
      o.t++;
      if (o.salidos < 30 && o.t % 6 === 1) {
        const gorda = o.salidos % 5 === 4, x = o.cx + rnd(-480, 480), by = Math.max(50, o.cy - rnd(280, 440));
        J.obj.push({ tipo: 'cohetefoc', x, y: Math.min(AGUA_Y, by + 560), by, t: 0, col: pick(FUEGOS), gorda, activo: true });
        o.salidos++; tono(rnd(250, 400), 1000, 0.3, 'sawtooth', 0.035);
      }
      o.x = o.cx; o.y = o.cy - 200;
      J.foco = { x: o.x, y: o.y, t: J.t };
      // la traca final: truenos seguidos en el suelo de la zona
      const fin = 30 * 6 + 120;
      if (o.t > fin && o.t <= fin + 60 && o.t % 6 === 0) {
        const x = o.cx + rnd(-400, 400), y = Terreno.sueloBajo(x, 0);
        if (y < AGUA_Y) explota(x, y, 30, 18, { texto: pick(['¡PUM!', '¡BUM!', '¡TRO!']), empuje: 0.7 });
        J.temblor = Math.max(J.temblor, 12);
      }
      if (o.t > fin + 70) o.muerto = true;
    },
    dibuja(o) { if (o.t % 40 < 3 && o.salidos < 30) { g.fillStyle = 'rgba(255,240,220,.08)'; g.fillRect(0, 0, PW, PH); } },
  },
  cohetefoc: {
    paso(o) {
      o.t++; o.y -= 8; o.x += J.viento * 0.4;
      particula({ tipo: 'chispa', x: o.x, y: o.y + 4, vx: rnd(-0.4, 0.4), vy: rnd(0.5, 1.5), r: 1.2, vida: 14, col: '#ffd23f' });
      if (o.y <= o.by) {
        estallido(o.x, o.y, o.gorda ? 90 : 50, o.gorda ? null : o.col);
        J.temblor = Math.max(J.temblor, o.gorda ? 10 : 4);
        if (o.gorda) J.obj.push({ tipo: 'carcasa', x: o.x, y: o.y, vx: rnd(-0.5, 0.5), vy: 0, t: 0, col: '#ffffff', gorda: true, activo: true, r: 5 });
        else for (let k = 0; k < 6; k++) J.obj.push({ tipo: 'carcasa', x: o.x, y: o.y, vx: rnd(-2.8, 2.8), vy: rnd(-2.5, 0.5), t: 0, col: o.col, activo: true, r: 3 });
        o.muerto = true;
      }
    },
    dibuja(o) { enMundo(o.x, o.y, () => { const k = o.gorda ? 1.6 : 1; RR(-1.5 * k, -6 * k, 3 * k, 9 * k, '#1a0f1f'); RR(-1 * k, -5.5 * k, 2 * k, 8 * k, o.col); RR(-0.5, 3 * k, 1, 6 * k, '#c8a060'); }); },
  },
  carcasa: {   // brasa que cae y explota al tocar algo
    paso(o) {
      o.t++; o.vy += G * 0.7; o.vx *= 0.995;
      const pasos = Math.ceil(Math.hypot(o.vx, o.vy) / 2);
      for (let i = 0; i < pasos; i++) {
        o.x += o.vx / pasos; o.y += o.vy / pasos;
        if (o.y > AGUA_Y) { chapuzon(o.x, 4); o.muerto = true; return; }
        if (Terreno.solido(o.x, o.y) || cucEn(o.x, o.y, 2)) {
          if (o.gorda) explota(o.x, o.y, 58, 42, { texto: '¡CARCASA!' });
          else explota(o.x, o.y, 21, 13, { texto: pick(['¡PAF!', '¡CRAC!', false]), empuje: 0.6 });
          o.muerto = true; return;
        }
      }
      if (o.x < -200 || o.x > MW + 200) o.muerto = true;
      if (o.t % 2 === 0) particula({ tipo: 'chispa', x: o.x, y: o.y, vx: rnd(-0.3, 0.3), vy: rnd(-0.3, 0.3), r: 1, vida: 16, col: o.col });
    },
    dibuja(o) { const [x, y] = aPantalla(o.x, o.y); g.fillStyle = o.col; g.beginPath(); g.arc(x, y, (o.gorda ? 6 : 2.6) * Z(), 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 1.2 * Z(), 0, 7); g.fill(); },
  },
  castillo: {   // tira palmeras hacia arriba y le caen alrededor; al final, la traca final
    paso(o) {
      o.t++;
      if (o.t > 20 && o.tiros < 8 && o.t % 22 === 0) {
        J.obj.push({ tipo: 'palmera', x: o.x + rnd(-4, 4), y: o.y - 20, vx: rnd(-0.5, 0.5), vy: -7.5, t: 0, col: pick(FUEGOS), activo: true });
        o.tiros++; tono(250, 1000, 0.25, 'sawtooth', 0.05); chasquido(0.1, 0.2, 2000);
      }
      if (o.t >= 0 && o.t % 3 === 0) particula({ tipo: 'chispa', x: o.x + rnd(-8, 8), y: o.y - 22, vx: rnd(-1, 1), vy: rnd(-3, -1), g: 0.08, r: 1.2, vida: 20, col: pick(FUEGOS) });
      if (o.t > 20 + 8 * 22 + 70) { explota(o.x, o.y - 10, 44, 32, { texto: '¡TRACA FINAL!' }); o.muerto = true; }
    },
    dibuja(o) { if (!enMundoImg('castillo', o.x, o.y - 14, 30)) enMundo(o.x, o.y, () => { RR(-12, -22, 24, 22, '#1a0f1f'); RR(-11, -21, 22, 20, '#c0302a'); });
      if (o.t < 0) { const [x, y] = aPantalla(o.x, o.y - 40); txt(String(Math.ceil(-o.t / 60)), x, y, { tam: 1.5, col: '#ffffff', alinea: 'centro' }); }
    },
  },
  palmera: {
    paso(o) {
      o.t++; o.vy += 0.1; o.x += o.vx; o.y += o.vy;
      particula({ tipo: 'chispa', x: o.x, y: o.y + 3, vx: rnd(-0.3, 0.3), vy: rnd(0.5, 1.2), r: 1.1, vida: 12, col: '#ffd23f' });
      if (o.vy > -1.5) {
        estallido(o.x, o.y, 30, o.col);
        for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.45; J.obj.push({ tipo: 'carcasa', x: o.x, y: o.y, vx: Math.cos(a) * 1.8, vy: Math.sin(a) * 1.2, t: 0, col: o.col, activo: true, r: 3 }); }
        o.muerto = true;
      }
    },
    dibuja(o) { enMundo(o.x, o.y, () => { RR(-1.5, -5, 3, 8, '#1a0f1f'); RR(-1, -4.5, 2, 7, o.col); }); },
  },
  falla: {
    paso(o) {
      o.t++;
      if (o.y > AGUA_Y) { chapuzon(o.x, 14); o.muerto = true; return; }
      if (o.t < o.mecha) { fisicaObjeto(o, 0.2); if (o.t % 40 === 0) chasquido(0.05, 0.05, 4000, null, null, 'highpass'); return; }
      const t = o.t - o.mecha, p = Math.min(1, t / 120);
      if (t === 0) { rotulo('¡CREMÀ!', o.x, o.y - 70, { tam: 2.5, grad: DEGRADADO.fuego, vida: 80 }); tono(120, 60, 1.2, 'sawtooth', 0.08); }
      for (let i = 0; i < 5; i++) particula({ tipo: 'fuego', x: o.x + rnd(-30, 30), y: o.y - rnd(0, 95) * (1 - p * 0.6), vx: rnd(-0.6, 0.6), vy: rnd(-2.6, -0.8), r: rnd(6, 12), vida: rnd(22, 36) });
      // el fuego se extiende por el suelo a los lados
      if (t % 3 === 0) { const d = rnd(-1, 1) * (40 + p * 130); particula({ tipo: 'fuego', x: o.x + d, y: o.y + 4, vx: rnd(-0.3, 0.3), vy: rnd(-1.6, -0.5), r: rnd(4, 8), vida: rnd(16, 26) }); }
      if (t % 3 === 0) particula({ tipo: 'humo', x: o.x + rnd(-20, 20), y: o.y - 95, vx: rnd(-0.5, 0.5), vy: rnd(-1.4, -0.6), r: rnd(5, 9), vida: 90, viento: true, col: '#3a3438' });
      if (t % 4 === 0) { const a = rnd(Math.PI, 2 * Math.PI), d = rnd(20, 60 + p * 120); Terreno.agujero(o.x + Math.cos(a) * d, o.y + 10 + Math.sin(a) * d * 0.4 + rnd(0, 30), rnd(10, 18)); }
      if (t % 10 === 0) chasquido(0.12, 0.12, 900);
      if (t % 20 === 0) for (const c of J.cucs) if (vivo(c) && !c.invisible && Math.hypot(c.x - o.x, (c.y - 20 - o.y) * 1.5) < 90 + p * 100) { daña(c, 4); c.vx += Math.sign(c.x - o.x) * 0.8; rotulo('¡QUEMA!', c.x, c.y - ALTO_CUC - 24, { col: '#ffb000', vida: 30 }); }
      if (t >= 150) { explota(o.x, o.y - 30, 105, 40, { empuje: 2, texto: '¡FUEGO!' }); o.muerto = true; }
    },
    dibuja(o) {
      const t = o.t - o.mecha, p = t < 0 ? 0 : Math.min(1, t / 150);
      g.globalAlpha = 1 - p * 0.8;
      if (!enMundoImg('crema', o.x, o.y - 73 + o.r, 150)) enMundo(o.x, o.y + o.r, () => { RR(-18, -84, 36, 84, '#f0d0a0'); RR(-14, -106, 28, 24, '#eeb088'); });
      g.globalAlpha = 1;
      if (t < 0) { const s = Math.ceil(-t / 60), [x, y] = aPantalla(o.x, o.y - 158); txt(String(s), x, y, { tam: 1.5, col: s <= 1 ? '#ff5050' : '#ffffff', alinea: 'centro' }); }
    },
  },
  apisonadora: {
    paso(o) {
      o.t++;
      if (o.y > AGUA_Y) { chapuzon(o.x, 30); o.muerto = true; return; }
      if (o.t > 420 || o.x < 20 || o.x > MW - 20) { for (let i = 0; i < 12; i++) particula({ tipo: 'humo', x: o.x + rnd(-20, 20), y: o.y - rnd(0, 40), vx: rnd(-1, 1), vy: rnd(-1.5, -0.3), r: rnd(4, 8), vida: 60 }); rotulo('¡FIN DE OBRA!', o.x, o.y - 70, { col: '#ffd23f', vida: 60 }); o.muerto = true; return; }
      const apoyada = [-20, 0, 20].some(d => Terreno.solido(o.x + d, o.y + 1));
      if (!apoyada) { o.vy = Math.min(o.vy + G, 8); o.y += o.vy; return; }
      if (o.vy > 4) { J.temblor = Math.max(J.temblor, 6); chasquido(0.15, 0.3, 300); }
      o.vy = 0;
      o.x += o.dir * 1.3;
      // allana: se lleva todo lo que haya por encima del suelo que pisa
      Terreno.quitaRect(o.x - 30, o.y - 86, 60, 85);
      if (o.t % 3 === 0) particula({ tipo: 'tierra', x: o.x + o.dir * 30, y: o.y - rnd(4, 40), vx: o.dir * rnd(0.5, 2), vy: rnd(-2, 0), g: G, r: rnd(1.2, 2.2), vida: 40, col: Terreno.esc.capas.tierra[0] });
      if (o.t % 10 === 0) tono(70, 60, 0.12, 'sawtooth', 0.05);
      if (o.t % 4 === 0) particula({ tipo: 'humo', x: o.x - o.dir * 20, y: o.y - 60, vx: -o.dir * 0.4, vy: -0.8, r: 3, vida: 40, col: '#4a4a4a' });
      for (const c of J.cucs) if (vivo(c) && !c.invisible && !o.tocados.includes(c) && Math.abs(c.x - o.x) < 34 && c.y > o.y - 90 && c.y < o.y + 10) {
        o.tocados.push(c); daña(c, 35); empuja(c, o.dir * 5, -6);
        rotulo('¡APLASTADO!', c.x, c.y - ALTO_CUC - 20, { tam: 1.5, col: '#ffd23f', vida: 60 }); J.temblor = Math.max(J.temblor, 5); SONIDO.fuerte();
      }
      for (const b of J.obj) if (b.tipo === 'bombona' && Math.abs(b.x - o.x) < 34 && Math.abs(b.y - o.y) < 40) OBJETOS.bombona.explosion(b);
    },
    dibuja(o) {
      if (imagenArma('apisonadora')) { enMundo(o.x, o.y, () => pintaImg('apisonadora', 92, true), 0, -o.dir); return; }
      enMundo(o.x, o.y, () => { RR(-30, -50, 60, 34, '#ffd23f'); elipse(18, -14, 14, 14, '#555'); elipse(-18, -12, 12, 12, '#333'); }, 0, o.dir);
    },
  },
  bombona: {
    paso(o) {
      o.t++;
      if (o.prendida) { if (--o.cuenta <= 0) this.revienta(o); return; }
      if (o.y > AGUA_Y) { chapuzon(o.x, 10); o.muerto = true; return; }
      const ch = fisicaObjeto(o, 0.25, 0.7);
      if (ch && ch.choque > 5.5 && o.t > 20) { this.explosion(o); return; }   // si cae de muy alto, revienta
      o.activo = !o.suelo;
    },
    explosion(o) { if (o.prendida) return; o.prendida = true; o.cuenta = 8; o.activo = true; rotulo('¡FSSSS!', o.x, o.y - 30, { col: '#ffb000', vida: 30 }); },
    revienta(o) {
      o.muerto = true;
      explota(o.x, o.y - 6, 150, 100, { texto: '¡BUTANOOOO!', empuje: 1.4 });
      J.temblor = Math.max(J.temblor, 34); J.parada = 6;
      for (let i = 0; i < 60; i++) { const a = rnd(0, 6.28), v = rnd(2, 8); particula({ tipo: 'fuego', x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, r: rnd(8, 16), vida: rnd(25, 45) }); }
    },
    dibuja(o) {
      const vib = o.prendida ? rnd(-1, 1) : 0;
      if (!enMundoImg('bombona', o.x + vib, o.y - 8 + o.r, 26)) enMundo(o.x, o.y + o.r, () => { RR(-7, -20, 14, 20, '#1a0f1f'); RR(-6, -19, 12, 18, '#f07a1a'); });
    },
  },
  petardobomba: {
    paso(o) {
      // después de explotar se queda un rato (invisible) para que la cámara vea el destrozo
      if (o.boom) { if (++o.boom > 80) o.muerto = true; J.foco = { x: o.x, y: o.y, t: J.t }; return; }
      o.t++; fisicaObjeto(o, 0.25);
      if (o.y > AGUA_Y) { chapuzon(o.x, 14); o.muerto = true; return; }
      if (o.t % 2 === 0) particula({ tipo: 'chispa', x: o.x - 38, y: o.y + o.r - 10, vx: rnd(-0.8, 0.8), vy: rnd(-1.5, -0.3), r: 1.4, vida: rnd(8, 16), g: 0.05 });
      if (o.t % (o.mecha - o.t < 120 ? 10 : 30) === 0) chasquido(0.08, 0.08, 5000, null, null, 'highpass');
      if (o.t >= o.mecha) { explota(o.x, o.y - 6, 210, 100, { texto: '¡20 PAVOS!' }); J.temblor = Math.max(J.temblor, 40); o.boom = 1; }
    },
    dibuja(o) {
      if (o.boom) return;
      dibujaArma('petardobomba', o.x, o.y + o.r - 6, 0, 1);
      const s = Math.ceil((o.mecha - o.t) / 60), [x, y] = aPantalla(o.x, o.y - 60);
      txt(String(s), x, y, { tam: 1.5, col: s <= 3 ? '#ff5050' : '#ffffff', alinea: 'centro' });
    },
  },
  patinete: {
    paso(o) {
      const c = o.cuc; o.t++;
      c.motoT = 300 - o.t;
      if (!vivo(c) || o.t >= 300 || J.fase !== 'turno') { c.enMoto = false; c.patinete = false; o.muerto = true; if (J.fase === 'turno' && vivo(c)) tras(c, 'espera'); return; }   // al bajarse se acaba el turno
      if (c.estado === 'suelo') {
        const dir = Entrada.tiene('izq') ? -1 : Entrada.tiene('der') ? 1 : 0;
        if (dir) { c.dir = dir; c.giroT = 0; for (let k = 0; k < 3 && c.estado === 'suelo'; k++) anda(c, dir); c.andando = false; if (o.t % 6 === 0) tono(900, 950, 0.04, 'triangle', 0.02); }
        if (Entrada.pulsa('salto') || Entrada.pulsa('fuego')) { c.vx = c.dir * 3; c.vy = -4.8; c.estado = 'aire'; c.y -= 1; SONIDO.salto(); }
      }
      for (const v of J.cucs) if (v !== c && vivo(v) && !v.invisible && Math.abs(v.x - c.x) < 20 && Math.abs(v.y - c.y) < 30 && (v.atropello || 0) < J.t) {
        v.atropello = J.t + 40; daña(v, 6); empuja(v, c.dir * 3, -3.5);
        rotulo('¡QUITA!', v.x, v.y - 80, { tam: 1.5, col: '#4cc9f0', vida: 40 });
      }
    },
    dibuja(o) { const c = o.cuc; if (c.patinete) enMundo(c.x, c.y + 2, () => { if (!pintaImg('patinete', 34, true)) { RR(-14, -3, 28, 3, '#333'); } }, 0, c.dir); },
  },
  paquete: {   // la caja con el que se ha enviado dentro, en el sitio de donde sale, hasta que lo entregan
    paso(o) { o.t++; if (!o.cuc.enviado) o.muerto = true; },
    // una explosión cerca revienta la caja: el de dentro (que ya se ha llevado el daño) sale volando y el envío se pierde
    explosion(o) {
      const c = o.cuc; if (!c.enviado) return;
      o.muerto = true; c.enviado = null; c.congelado = false; c.invisible = false; c.estado = 'aire'; c.vx = rnd(-1.5, 1.5); c.vy = -4; c.cima = c.y;
      rotulo('¡CAJA ROTA!', c.x, c.y - ALTO_CUC - 20, { tam: 1.5, col: '#13c1ac', vida: 70 });
      const e = J.explosion; if (e) {   // el daño que le habría hecho estando fuera, y un empujón
        const cx = c.x, cy = c.y - ALTO_CUC / 2, d = Math.hypot(cx - e.x, cy - e.y), f = caidaOnda(d, ALCANCE_ONDA * (e.r + ALTO_CUC * 0.5));
        daña(c, Math.max(8, Math.round(e.dano * f)));
        const nx = (cx - e.x) / (d || 1), ny = (cy - e.y) / (d || 1), fz = e.empuje * empujeOnda(e.r) * Math.max(f, 0.3);
        empuja(c, nx * fz, ny * fz - 3.2 * Math.max(f, 0.3));
      }
      for (let i = 0; i < 16; i++) particula({ tipo: 'tierra', x: o.x + rnd(-14, 14), y: o.y - rnd(4, 40), vx: rnd(-3, 3), vy: rnd(-4, -1), g: G, r: rnd(1.5, 3), vida: 50, col: pick(['#c8955a', '#a8743a', '#13c1ac']) });
    },
    dibuja(o) {
      if (!o.cuc.enviado) return;   // ya entregado (la caja se quita en su siguiente paso)
      const c = o.cuc, quedan = Math.max(1, c.enviado.llega - (J.turnos || 0)), bote = o.t % 140 < 12 ? Math.sin(o.t % 140 / 12 * Math.PI) * 3 : 0;
      if (!enMundoImg('wallapop', o.x, o.y - 24 - bote, 54, o.t % 140 < 12 ? Math.sin(o.t / 2) * 0.08 : 0)) enMundo(o.x, o.y - bote, () => { RR(-18, -36, 36, 36, '#1a0f1f'); RR(-17, -35, 34, 34, '#13c1ac'); });
      const [x, y] = aPantalla(o.x, o.y - 62), z = Z();
      txt(c.p.nombre, x, y - 10 * z, { col: c.eq.col, alinea: 'centro' });
      txt(quedan === 1 ? 'SALE EN 1 TURNO' : `SALE EN ${quedan} TURNOS`, x, y, { col: '#13c1ac', alinea: 'centro' });
    },
  },
  envio: {   // el sitio donde llegará el paquete
    paso(o) { o.t++; if (!o.cuc.enviado) o.muerto = true; },
    dibuja(o) {
      const [x, y] = aPantalla(o.x, o.y - 14), z = Z();
      g.globalAlpha = 0.5 + 0.3 * Math.sin(J.t / 8);
      if (!enMundoImg('wallapop', o.x, o.y - 14, 28)) { g.strokeStyle = '#13c1ac'; g.strokeRect(x - 12 * z, y - 12 * z, 24 * z, 24 * z); }
      g.globalAlpha = 1;
      txt('EN REPARTO', x, y - 26 * z, { col: '#13c1ac', alinea: 'centro' });
    },
  },
  dron: {
    paso(o) {
      o.t++;
      if (!o.vuelve) {
        const a = 0.22;
        if (Entrada.tiene('izq')) o.vx -= a; if (Entrada.tiene('der')) o.vx += a;
        if (Entrada.tiene('arr') || Entrada.tiene('salto')) o.vy -= a; if (Entrada.tiene('aba')) o.vy += a;
        o.vx = clamp(o.vx * 0.96 + J.viento * 0.01, -3.2, 3.2); o.vy = clamp(o.vy * 0.96, -3.2, 3.2);
        if (Entrada.pulsa('fuego') && o.t > 10) {
          J.obj.push({ tipo: 'bombita', x: o.x, y: o.y + 10, vx: o.vx * 0.6, vy: Math.max(0, o.vy), t: 0, activo: true, camara: true, r: 3 });
          o.vuelve = true; o.camara = false; tono(500, 200, 0.2, 'square', 0.05);
        }
        if (o.t > 480) { o.vuelve = true; o.camara = false; }
      } else { o.vy -= 0.08; o.vx *= 0.98; }
      const nx = o.x + o.vx, ny = o.y + o.vy;
      if (!o.vuelve && !o.citaAgua && o.vy > 0 && ny > AGUA_Y - 60) {
        o.citaAgua = true; muestraCita(['houston', 'tragame'], 2);
      }
      if (!o.vuelve && (Terreno.chocaCirculo(nx, ny, 10) || ny > AGUA_Y - 10)) { o.vx *= -0.4; o.vy *= -0.4; }
      else { o.x = nx; o.y = ny; }
      o.x = clamp(o.x, 10, MW - 10);
      if (o.t % 4 === 0) tono(560 + Math.hypot(o.vx, o.vy) * 40, 580, 0.05, 'sawtooth', 0.015);
      if (o.vuelve && o.y < (J.cam.y - 700)) o.muerto = true;
      if (o.vuelve) o.activo = o.y > J.cam.y - 700;
    },
    dibuja(o) {
      if (!enMundoImg('dron', o.x, o.y, 36, o.vx * 0.06)) enMundo(o.x, o.y, () => { RR(-14, -2, 28, 4, '#333'); RR(-4, -4, 8, 8, '#e83a3a'); }, o.vx * 0.06);
      // las hélices girando
      const [x, y] = aPantalla(o.x, o.y), z = Z(), w = 7 * z * Math.abs(Math.sin(J.t * 0.9));
      g.fillStyle = 'rgba(220,220,230,.8)'; for (const d of [-13, 13]) g.fillRect(x + d * z - w, y - 9 * z, w * 2, 1.4 * z);
      if (!o.vuelve) { const s = Math.ceil((480 - o.t) / 60); txt(String(s), x, y - 22 * z, { col: '#ffffff', alinea: 'centro' }); }
    },
  },
  bombita: {
    paso(o) {
      o.t++; o.vy += G;
      const pasos = Math.ceil(Math.hypot(o.vx, o.vy) / 2);
      for (let i = 0; i < pasos; i++) {
        o.x += o.vx / pasos; o.y += o.vy / pasos;
        if (o.y > AGUA_Y) { chapuzon(o.x, 8); o.muerto = true; return; }
        if (Terreno.solido(o.x, o.y) || cucEn(o.x, o.y, 2)) { explota(o.x, o.y, 34, 36, { texto: '¡BOMBA VA!' }); o.muerto = true; return; }
      }
    },
    dibuja(o) { if (!enMundoImg('bombita', o.x, o.y, 12, 0)) enMundo(o.x, o.y, () => elipse(0, 0, 4, 5, '#333')); },
  },
});

const RITA_FRASES = ['¡EL CALORET!!', '¡EL CALORET DEL HIVERN!!', '¡EL CALORET FALLER!', '¡QUÉ HOSTIA!... ¡QUÉ HOSTIA!'];
Object.assign(OBJETOS, {
  rita: {   // Rita borracha andando por el escenario, bajando los brazos de golpe para estampar tros de bac contra el suelo
    ALTO: 205,                                            // en el mundo (el dibujo mide 480)
    PIVOTE: { i: [82, 170], d: [245, 170] },              // hombros en píxeles del dibujo (ver rita_cucs.py)
    MANO: { i: [-47, -155], d: [55, -155] },              // de hombro a mano, con el brazo en alto
    BAJA: 2.5,                                            // lo que gira el brazo al estampar
    giroBrazo(o, lado) {
      const sw = o.lanza > 0 ? (o.lanza > 16 ? (24 - o.lanza) / 8 : o.lanza / 16) * this.BAJA : 0.12 * Math.sin(o.t / 7 + (lado === 'i' ? 0 : 2));
      return (o.lanza > 0 && o.brazo !== lado ? 0.25 : 1) * sw * (lado === 'i' ? -1 : 1);
    },
    aMundo(o, px, py) {   // de píxeles del dibujo a coordenadas del mundo, con el tambaleo
      const s = this.ALTO / 480, lx = (px - 163) * s * (o.dir < 0 ? -1 : 1), ly = (py - 480) * s, ca = Math.cos(o.ang), sa = Math.sin(o.ang);
      return [o.x + lx * ca - ly * sa, o.y + lx * sa + ly * ca];
    },
    mano(o, lado) {
      const [pvx, pvy] = this.PIVOTE[lado], [mx, my] = this.MANO[lado], a = this.giroBrazo(o, lado), ca = Math.cos(a), sa = Math.sin(a);
      return this.aMundo(o, pvx + mx * ca - my * sa, pvy + mx * sa + my * ca);
    },
    paso(o) {
      o.t++;
      o.ang = Math.sin(o.t / 37) * 0.1 + Math.sin(o.t / 9) * 0.04;
      // cae si no hay suelo bajo los pies
      const suelo = [-14, 0, 14].some(d => Terreno.solido(o.x + d, o.y + 1));
      if (!suelo) { o.vy = Math.min(9, (o.vy || 0) + G); o.y += o.vy; if (o.vy > 4) o.cayendo = true; }
      else {
        if (o.cayendo || o.vy > 3) { J.temblor = Math.max(J.temblor, 8); tono(60, 40, 0.3, 'sine', 0.15); rotulo('¡AY!', o.x, o.y - this.ALTO - 10, { tam: 1.5, col: '#ffe070', vida: 40 }); }
        o.vy = 0; o.cayendo = false;
        while (Terreno.solido(o.x, o.y)) o.y--;
      }
      if (o.y > AGUA_Y) { chapuzon(o.x, 60); rotulo('¡GLUP! ¡HIP!', o.x, AGUA_Y - 60, { tam: 2, col: '#8fd8f0', vida: 80 }); o.muerto = true; return; }
      o.hx = o.x; o.hy = o.y - this.ALTO * 0.6; J.foco = { x: o.hx, y: o.hy, t: J.t };
      const quedan = o.n - o.tirados;
      // anda tambaleándose; sube escalones pequeños y se da la vuelta si hay pared
      if (suelo && !o.lanza && quedan > 0) {
        const v = o.dir * (0.7 + 0.5 * Math.sin(o.t / 13)), nx = o.x + v;
        let sube = 0; while (sube <= 12 && Terreno.solido(nx, o.y - sube)) sube++;
        if (sube > 12 || Terreno.solido(nx + o.dir * 10, o.y - this.ALTO * 0.5)) o.dir = -o.dir;
        else { o.x = nx; o.y -= sube; }
        if (o.t % 26 === 0) { tono(70 + rnd(0, 20), 60, 0.12, 'sine', 0.05); J.temblor = Math.max(J.temblor, 1); }
      }
      if (o.t % 110 === 40) {   // va soltando sus frases por orden
        const f = RITA_FRASES[o.frase = ((o.frase ?? -1) + 1) % RITA_FRASES.length];
        rotulo(f, o.x, o.y - this.ALTO - 16, { tam: 1.5, col: '#ffe070', vida: 90, sube: 0.3 }); tono(220, 160, 0.2, 'square', 0.05);
      }
      // estampa un tro de bac: baja el brazo de golpe y lo suelta abajo con fuerza
      if (o.lanza > 0) {
        o.lanza++;
        if (o.lanza === 16) {
          const [hx, hy] = this.mano(o, o.brazo);
          J.obj.push({ tipo: 'trodebac', x: hx, y: hy, vx: o.dir * rnd(0.5, 2.5) + rnd(-1, 1), vy: rnd(5, 7), t: 0, activo: true, r: 3, giro: rnd(-0.4, 0.4), rot: 0, dueño: null });
          o.tirados++; SONIDO.aire();
        }
        if (o.lanza >= 24) o.lanza = 0;
      } else if (quedan > 0 && suelo && o.t > 30 && o.t % 30 === 0) { o.lanza = 1; o.brazo = o.tirados % 2 ? 'd' : 'i'; }
      if (quedan <= 0 && !o.lanza) { o.sale = (o.sale || 0) + 1; if (o.sale > 90) o.muerto = true; }
    },
    dibuja(o) {
      const cuerpo = imagenArma('rita_cuerpo');
      const [sx, sy] = aPantalla(o.x, o.y), H = this.ALTO * Z(), s = H / 480, W = 326 * s;
      g.save(); g.translate(sx, sy); g.rotate(o.ang); g.globalAlpha = Math.min(1, o.t / 15, o.sale ? 1 - o.sale / 90 : 1);
      g.imageSmoothingEnabled = false;
      if (o.dir < 0) g.scale(-1, 1);
      if (!cuerpo) { const im = imagenArma('rita'); if (im) g.drawImage(im, -W / 2, -H, W, H); g.restore(); g.globalAlpha = 1; return; }
      g.drawImage(cuerpo, -W / 2, -H, W, H);
      for (const lado of ['i', 'd']) {
        const im = imagenArma('rita_brazo_' + lado); if (!im) continue;
        // el volteo de cuando mira a la izquierda ya gira los brazos hacia el otro lado
        const [pvx, pvy] = this.PIVOTE[lado];
        g.save(); g.translate((pvx - 163) * s, (pvy - 480) * s); g.rotate(this.giroBrazo(o, lado));
        g.drawImage(im, -pvx * s, -pvy * s, W, H); g.restore();
      }
      g.restore(); g.globalAlpha = 1;
    },
  },
  dana: {   // simulación de aguas someras en 1D: por un lado entra un montón de agua, se forma la ola, cruza, rebota y se calma
    SUBE: 300,                // lo que sube el mar al final
    DX: 10,                   // ancho de cada columna de agua
    HONDO: 400,               // profundidad del mar antes de la Dana (el fondo es imaginario)
    GRAV: 0.07,               // gravedad del agua: velocidad de la ola ~ raíz(GRAV * profundidad) ≈ 5 a 7 por paso
    ENTRADA: 300,             // pasos que tarda en entrar toda el agua
    iniciar(o) {
      const N = Math.ceil((MW + 500) / this.DX) + 1;
      o.N = N; o.x0 = -250; o.fondoY = o.base + this.HONDO;
      o.h = new Float32Array(N).fill(this.HONDO);       // profundidad de cada columna
      o.u = new Float32Array(N + 1);                      // velocidad en las caras entre columnas
      o.metido = 0; o.total = this.SUBE * (N - 1) * this.DX;
    },
    col(o, x) { return clamp((x - o.x0) / this.DX, 0, o.N - 1.001); },
    superficie(o, x) { const f = this.col(o, x), i = Math.floor(f), a = f - i; return o.fondoY - (o.h[i] * (1 - a) + o.h[i + 1] * a); },
    corriente(o, x) { const i = Math.round(this.col(o, x)); return (o.u[i] + o.u[i + 1]) / 2; },
    paso(o) {
      if (!o.h) this.iniciar(o);
      o.t++;
      const { N, h, u } = o, DX = this.DX, Gw = this.GRAV, sub = 2, dt = 1 / sub;
      for (let k = 0; k < sub; k++) {
        // entra agua por el borde de donde viene la ola, con fuerza, hasta completar lo que tiene que subir el mar
        let qin = 0;
        if (o.metido < o.total) { qin = Math.min(o.total - o.metido, (o.total / this.ENTRADA) * Math.min(1, o.t / 25) * 1.25 * dt); o.metido += qin; }
        // aceleración por la diferencia de altura (y un poco de rozamiento para que acabe calmándose)
        const roce = o.metido < o.total || o.t < this.ENTRADA + 250 ? 0.9985 : 0.995;   // tras el primer rebote se va calmando
        for (let f = 1; f < N; f++) u[f] = (u[f] - Gw * dt * (h[f] - h[f - 1]) / DX) * roce;
        u[0] = 0; u[N] = 0;
        // el agua se mueve de columna en columna (lo que lleva cada cara sale de la columna de aguas arriba)
        const q = new Float32Array(N + 1);
        for (let f = 1; f < N; f++) q[f] = u[f] * (u[f] > 0 ? h[f - 1] : h[f]);
        for (let i = 0; i < N; i++) h[i] = Math.max(1, h[i] - dt * (q[i + 1] - q[i]) / DX);
        const ent = o.d > 0 ? 0 : N - 1, ent2 = o.d > 0 ? 1 : N - 2;
        h[ent] += qin / DX * 0.6; h[ent2] += qin / DX * 0.4;
        if (qin) u[o.d > 0 ? 1 : N - 1] += o.d * 0.35 * dt;   // empuje de la riada
      }
      // dónde está el frente: la columna con más pendiente a favor de la ola
      let fi = 0, fp = -1;
      for (let i = 1; i < N - 1; i++) { const pend = (h[i - 1] - h[i + 1]) * o.d; if (pend > fp) { fp = pend; fi = i; } }
      o.x = o.x0 + fi * DX; o.fp = fp;
      // el mar "normal" queda por debajo de la parte más baja de la riada
      let hmin = Infinity, hmax = 0, suma = 0; for (let i = 0; i < N; i++) { hmin = Math.min(hmin, h[i]); hmax = Math.max(hmax, h[i]); suma += h[i]; }
      AGUA_Y = o.fondoY - hmin;
      o.y = this.superficie(o, o.x); o.hx = o.x; o.hy = o.y - 100; J.foco = { x: o.hx, y: o.hy, t: J.t };
      J.temblor = Math.max(J.temblor, clamp(fp / 20, 0, 5));
      if (o.t % 5 === 0) tono(rnd(50, 80), 40, 0.3, 'sawtooth', clamp(fp / 600, 0.01, 0.06));
      if (o.t % 3 === 0 && fp > 30) chasquido(0.2, 0.12, 600);
      // espuma y salpicones donde la ola rompe (mucha pendiente), y se come el terreno que pilla en el frente
      for (let i = 1; i < N - 1; i++) {
        const pend = (h[i - 1] - h[i + 1]) * o.d; if (pend < 25 || Math.random() > pend / 300) continue;
        const x = o.x0 + i * DX, y = o.fondoY - h[i], v = this.corriente(o, x);
        particula({ tipo: 'gota', x: x + rnd(-5, 5), y: y + rnd(-6, 6), vx: v * rnd(0.8, 1.6), vy: rnd(-5, -1.5) - pend / 80, g: G, r: rnd(1.5, 3.2), vida: 40, col: pick(['#ffffff', '#e8f8ff', '#bfefff']) });
        if (Math.abs(v) > 2.5) { const ty = y + rnd(0, 60); if (Terreno.solido(x + o.d * 6, ty)) Terreno.agujero(x + o.d * 6, ty, rnd(6, 11), false); }
      }
      // los cucs y los objetos dentro del agua: flotan y se los lleva la corriente
      for (const c of J.cucs) if (vivo(c) && !c.enviado && this.arrastra(o, c, ALTO_CUC)) {
        const v = this.corriente(o, c.x);
        if (!c.danaT && Math.abs(v) > 2) { c.danaT = true; daña(c, 20); rotulo('¡GLUGLUGLU!', c.x, c.y - ALTO_CUC - 20, { col: '#8fd8f0', tam: 1.5, vida: 50 }); }
        if (c.cuerda) c.cuerda = null;
        if (c.estado !== 'volando') { c.estado = 'volando'; c.y -= 2; }
        c.giro = clamp(c.vx * 0.012, -0.08, 0.08);
      }
      for (const b of J.obj) {
        if (b === o || b.x === undefined || b.y === undefined) continue;
        if (b.tipo === 'bombona') { if (b.y > this.superficie(o, b.x)) OBJETOS.bombona.explosion(b); continue; }
        if (!(b.fisica || b.tipo === 'mierda' || b.tipo === 'sushi' || b.tipo === 'lapida')) continue;
        b.vx = b.vx || 0; b.vy = b.vy || 0;
        if (this.arrastra(o, b, 10)) { b.suelo = false; if (!b.fisica) { b.x += b.vx; b.y += b.vy; } }
      }
      // cuando ya ha entrado toda el agua y se ha calmado, el mar se queda arriba
      if (o.metido >= o.total && o.t > this.ENTRADA + 250 && (hmax - hmin < 40 || o.t > 1500)) {
        // ya casi quieta: se acaba de aplanar poco a poco hasta el nivel final
        const media = suma / N; for (let i = 0; i < N; i++) { h[i] += (media - h[i]) * 0.04; } u.fill(0);
        if (hmax - hmin < 3) { AGUA_Y = o.fondoY - media; J.cucs.forEach(c => { c.danaT = false; }); o.muerto = true; }
      }
    },
    arrastra(o, b, alto) {
      const surf = this.superficie(o, b.x), fondo = b.y - alto * 0.5 - surf;   // > 0: está dentro del agua
      if (fondo < -6) return false;
      b.vx += (this.corriente(o, b.x) * 1.1 - b.vx) * 0.12;
      b.vy += (clamp(-fondo * 0.06, -3.5, 2.5) - b.vy) * 0.18 - G * 0.6;    // flota (compensa casi toda la gravedad)
      return true;
    },
    // la riada se pinta como el mar: una capa detrás del terreno y otra translúcida delante
    capa(o, delante) {
      if (!o.h) return;
      const z = Z(), x0 = J.cam.x - PW / 2 / z - 20, x1 = J.cam.x + PW / 2 / z + 20, esc = J.esc;
      g.fillStyle = delante ? esc.agua[1] : esc.agua[0]; g.globalAlpha = delante ? 0.7 : 1;
      g.beginPath(); g.moveTo(0, PH);
      const pts = [];
      for (let x = x0; x <= x1; x += 6) { const [sx, sy] = aPantalla(x, this.superficie(o, x) + (delante ? 8 : -4) + Math.sin(x / 30 + J.t / 8) * 2.5); pts.push([sx, sy]); g.lineTo(sx, sy); }
      g.lineTo(PW, PH); g.closePath(); g.fill(); g.globalAlpha = 1;
      if (!delante) return;
      // espuma: más gorda donde la ola rompe
      g.strokeStyle = 'rgba(245,252,255,.9)'; g.lineCap = 'round';
      for (let k = 1; k < pts.length; k++) {
        const x = x0 + k * 6, pend = Math.abs(this.superficie(o, x - 8) - this.superficie(o, x + 8));
        g.lineWidth = clamp(1.5 + pend / 6, 1.5, 7) * z; g.beginPath(); g.moveTo(pts[k - 1][0], pts[k - 1][1] - 6 * z); g.lineTo(pts[k][0], pts[k][1] - 6 * z); g.stroke();
      }
    },
    dibujaFondo(o) { this.capa(o, false); },
    dibuja(o) { this.capa(o, true); },
  },
});

// El dron necesita su propia fase: mientras vuela, el turno no corre
// (se reutiliza la fase 'control' del carro: ver pasoPartida)

// ---------------------------------------------------------------------
//  Grupos del menú de armas: cada fila es un grupo con su nombre
// ---------------------------------------------------------------------
const GRUPOS = [
  { nombre: 'LANZAR', ids: ['coet', 'trodebac', 'traca', 'escopeta', 'moco', 'cazalla', 'jagger', 'toxico', 'sushi'] },
  { nombre: 'EXPLOSIVOS', ids: ['masclet', 'petardobomba', 'bombona', 'mierda', 'carro', 'mascleta', 'crema', 'apisonadora'] },
  { nombre: 'DESDE EL CIELO', ids: ['avioneta', 'nitdelfoc', 'castillo', 'dron'] },
  { nombre: 'CUERPO A CUERPO', ids: ['punyo', 'patada', 'rusco', 'hidromiel', 'humareda'] },
  { nombre: 'MOVERSE', ids: ['cuerda', 'extintor', 'alcantarilla', 'wallapop', 'muelle', 'patinete', 'paraguas'] },
  { nombre: 'CONSTRUIR Y CAVAR', ids: ['pale', 'ladrillos', 'escalera', 'martillo', 'taladro'] },
  { nombre: 'SUPERDESTRUCTIVAS', ids: ['caloret', 'dana'] },
  { nombre: 'ESPECIALES', ids: [] },
  { nombre: 'TURNO', ids: ['pasar', 'toalla'] },
];
function grupoDe(a) {
  if (a.especial) return 'ESPECIALES';
  const gr = GRUPOS.find(gr => gr.ids.includes(a.id));
  return gr ? gr.nombre : 'LANZAR';
}
{
  // el orden de ARMAS sigue los grupos (y dentro de cada grupo, el orden de la lista)
  const orden = a => { const gi = GRUPOS.findIndex(gr => gr.nombre === grupoDe(a)), ii = GRUPOS[gi].ids.indexOf(a.id); return gi * 1000 + (ii < 0 ? 500 + ARMAS.indexOf(a) : ii); };
  const ord = [...ARMAS].sort((a, b) => orden(a) - orden(b));
  ARMAS.length = 0; ARMAS.push(...ord);
}
