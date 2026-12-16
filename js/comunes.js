'use strict';
// =====================================================================
//  ARMAS COMUNES "GUARRAS": las tiene todo el mundo, pero hacen cosas raras.
//  Rusco (pedo), Hidromiel (meada), Moco, Caçalla, Jagger y Humareda.
//  También los estados que dejan: veneno, moco en la cara, borrachera y sueño.
// =====================================================================

const COMUNES = [
  { id: 'rusco', nombre: 'RUSCO', tipo: 'usa', municion: 2, desc: 'UN PEDO LARGO HACIA ATRÁS. ENVENENA 3 TURNOS.' },
  { id: 'hidromiel', nombre: 'HIDROMIEL', tipo: 'usa', municion: 1, desc: 'MEA 5 SEGUNDOS. ARRIBA Y ABAJO APUNTA.' },
  { id: 'moco', nombre: 'MOCO', tipo: 'carga', municion: 2, desc: 'RUEDA HASTA QUE PILLA A ALGUIEN. A LA CARA.' },
  { id: 'cazalla', nombre: 'CAÇALLA', tipo: 'carga', municion: 2, desc: 'UN CHUPITO. EMBORRACHA 2 TURNOS.' },
  { id: 'jagger', nombre: 'JAGGER', tipo: 'carga', municion: 1, desc: 'UN CHUPITO QUE DUERME. PIERDE EL TURNO.' },
  { id: 'humareda', nombre: 'HUMAREDA', tipo: 'usa', municion: 1, desc: '5 SEGUNDOS DE HUMO. DEJA FUMADO UN TURNO.' },
  { id: 'toxico', nombre: 'TÓXICO', tipo: 'carga', municion: 2, desc: 'UN CHUPITO DE ÁCIDO: SE COME UN BUEN TROZO DE SUELO.' },
  { id: 'sushi', nombre: 'SUSHI PASADO', tipo: 'carga', municion: 1, desc: '3 PIEZAS PODRIDAS. EL QUE SE ACERCA, LO HUELE.' },
  { id: 'cuerda', nombre: 'CUERDA NINJA', tipo: 'apunta', municion: 5, desc: 'SE ENGANCHA. LADOS BALANCEA, ARRIBA Y ABAJO SUBE Y BAJA.' },
];
{
  // van en el menú justo después de la patada voladora
  const i = ARMAS.findIndex(a => a.id === 'patada') + 1;
  ARMAS.splice(i, 0, ...COMUNES);
  for (const a of COMUNES) ARMA[a.id] = a;
}

const ponVeneno = (c, d, n) => { if (!c.veneno || c.veneno.n < n || c.veneno.d < d) c.veneno = { autor: J.actual, d: Math.max(d, c.veneno ? c.veneno.d : 0), n: Math.max(n, c.veneno ? c.veneno.n : 0) }; };

// ---------------------------------------------------------------------
//  Lo que hace cada una al usarla (mismo convenio que ESP)
// ---------------------------------------------------------------------
const HIDROMIEL_MAX = 45;
Object.assign(ESP, {
  rusco(c) {
    c.accion = { pose: 'lanza0', t: 95 };
    J.obj.push({ tipo: 'pedo', cuc: c, t: 0, activo: true, tocados: [] });
    rotulo(pick(['¡PRRRRT!', '¡PFFFFF!', '¡BRRROOOP!']), c.x - c.dir * 20, c.y - ALTO_CUC - 10, { tam: 2, col: '#b8c870', vida: 80 });
    return 'retirada';
  },
  hidromiel(c) {   // quita como mucho HIDROMIEL_MAX a cada uno
    c.chorro = true;
    J.obj.push({ tipo: 'chorro', clase: 'meada', cuc: c, t: 0, gotas: [], daño: new Map(), activo: true });
    if (c.angulo > 20 || c.angulo < -70) c.angulo = -20;
    return 'sigue';
  },
  humareda(c) {
    c.chorro = 'humo';   // con la humareda se puede ir andando
    J.obj.push({ tipo: 'chorro', clase: 'humo', cuc: c, t: 0, gotas: [], daño: new Map(), activo: true });
    if (c.angulo > 20 || c.angulo < -70) c.angulo = -10;
    return 'sigue';
  },
  moco(c, f, hx, hy, dx, dy) {
    const v = 3 + f * 14;
    const o = { tipo: 'moco', x: hx, y: hy, vx: dx * v, vy: dy * v, r: 4, t: 0, activo: true, camara: true, dueño: c, rodando: false, dir: c.dir, parado: 0, salta: 0 };
    J.obj.push(o);
    RepeticionCercana.prepara('moco', o);
    tono(300, 120, 0.15, 'sine', 0.08);
    return 'retirada';
  },
  cazalla(c, f, hx, hy, dx, dy) { return lanzaChupito(c, f, hx, hy, dx, dy, 'cazalla'); },
  jagger(c, f, hx, hy, dx, dy) { return lanzaChupito(c, f, hx, hy, dx, dy, 'jagger'); },
});
Object.assign(ESP, {
  toxico(c, f, hx, hy, dx, dy) { return lanzaChupito(c, f, hx, hy, dx, dy, 'toxico'); },
  sushi(c, f, hx, hy, dx, dy) {
    const v = 3 + f * 13;
    for (let k = -1; k <= 1; k++) J.obj.push({ tipo: 'sushi', x: hx, y: hy, vx: dx * v + k * 1.1, vy: dy * v - Math.abs(k) * 0.6, r: 4, t: 0, activo: true, camara: k === 0, dueño: c, turno: J.turnos || 0, olido: {} });
    SONIDO.aire();
    return 'retirada';
  },
  cuerda(c, f, hx, hy, dx, dy) {
    // la cuerda sale hacia donde apunta; si toca terreno a menos de 380, se engancha
    for (let d = 10; d < 380; d += 3) {
      const x = hx + dx * d, y = hy + dy * d;
      if (x < 0 || x > MW || y < 0) break;
      if (Terreno.solido(x, y)) {
        const px = c.x, py = c.y - 20;
        c.estado = 'cuerda'; c.cuerda = { ax: x, ay: y, L: Math.max(30, Math.hypot(px - x, py - y)) };
        c.vy = Math.min(c.vy, 0);
        chasquido(0.1, 0.25, 2000, null, null, 'bandpass'); tono(900, 500, 0.08, 'square', 0.05);
        return 'sigue';
      }
    }
    c.eq.municion.cuerda = (c.eq.municion.cuerda || 0) + 1;   // si no llega, no gasta
    J.cuerdaFallo = { x0: hx, y0: hy, x1: hx + dx * 380, y1: hy + dy * 380, t: 18 };
    rotulo('NO LLEGA', c.x, c.y - ALTO_CUC - 20, { col: '#ffffff', vida: 40 });
    return 'sigue';
  },
});
// La cuerda ninja: péndulo con la longitud de la cuerda como tope
function pasoCuerda(c) {
  const k = c.cuerda;
  if (!Terreno.solido(k.ax, k.ay) || c.y > AGUA_Y) { sueltaCuerda(c); return; }   // han roto donde estaba enganchada
  c.vy += G;
  let nx = c.x + c.vx, ny = c.y + c.vy;
  let px = nx, py = ny - 20;
  const dx = px - k.ax, dy = py - k.ay, d = Math.hypot(dx, dy) || 1;
  if (d > k.L) {
    const ux = dx / d, uy = dy / d, vr = c.vx * ux + c.vy * uy;
    px = k.ax + ux * k.L; py = k.ay + uy * k.L;
    if (vr > 0) { c.vx -= vr * ux; c.vy -= vr * uy; }
  }
  nx = px; ny = py + 20;
  // si choca, resbala por el suelo o la pared en vez de pararse en seco
  const libre = (x, y) => !chocaCuerpo(x, y) && !Terreno.solido(x, y - 2);
  if (libre(nx, ny)) { c.x = nx; c.y = ny; }
  else if (libre(nx, c.y)) { c.x = nx; c.vy = Math.min(0, c.vy) * 0.3; }
  else if (libre(c.x, ny)) { c.y = ny; c.vx *= 0.3; }
  else {
    let ok = false;
    for (let s = 1; s <= 6 && !ok; s++) if (libre(nx, ny - s)) { c.x = nx; c.y = ny - s; ok = true; }
    if (!ok) { c.vx *= -0.3; c.vy *= -0.3; }
  }
  if (pisa(c.x, c.y)) c.vx *= 0.9;   // rozando el suelo, frena
  c.vx *= 0.996; c.vy *= 0.996;
  c.cima = c.y;
  c.x = clamp(c.x, 5, MW - 5);
}
function sueltaCuerda(c) { c.estado = 'aire'; c.cuerda = null; c.cima = c.y; c.saltoT = -99; c.dobleHecho = true; }
function controlesCuerda(c) {
  const k = c.cuerda;
  if (tieneBorracho('izq')) c.vx -= 0.13;
  if (tieneBorracho('der')) c.vx += 0.13;
  if (Entrada.tiene('izq')) c.dir = -1; else if (Entrada.tiene('der')) c.dir = 1;
  if (tieneBorracho('arr')) k.L = Math.max(24, k.L - 2.6);
  if (tieneBorracho('aba')) k.L = Math.min(420, k.L + 2.6);
  if (Entrada.pulsa('fuego') || Entrada.pulsa('salto')) { sueltaCuerda(c); c.vx *= 1.1; c.vy -= 1; SONIDO.salto(); Entrada.limpia(); }
}
function dibujaCuerda(c) {
  const z = Z();
  if (c.estado === 'cuerda' && c.cuerda) {
    const [hx, hy] = aPantalla(c.x + c.dir * 4, c.y - ALTO_CUC + 8), [ax, ay] = aPantalla(c.cuerda.ax, c.cuerda.ay);
    g.strokeStyle = '#3a2410'; g.lineWidth = Math.max(2, 2.6 * z); g.beginPath(); g.moveTo(hx, hy); g.lineTo(ax, ay); g.stroke();
    g.strokeStyle = '#c8964e'; g.lineWidth = Math.max(1, 1.4 * z); g.beginPath(); g.moveTo(hx, hy); g.lineTo(ax, ay); g.stroke();
    g.fillStyle = '#b0b0b8'; g.fillRect(ax - 3 * z, ay - 3 * z, 6 * z, 6 * z);
  }
}

function lanzaChupito(c, f, hx, hy, dx, dy, licor) {
  const v = 3 + f * 14;
  J.obj.push({ tipo: 'chupito', licor, x: hx, y: hy, vx: dx * v, vy: dy * v, t: 0, rot: 0, activo: true, camara: true, dueño: c });
  SONIDO.aire();
  return 'retirada';
}

// ---------------------------------------------------------------------
//  Objetos
// ---------------------------------------------------------------------
Object.assign(OBJETOS, {
  acido: {   // el tóxico: se va comiendo el suelo hacia abajo durante un rato
    paso(o) {
      o.t++;
      if (o.t % 4 === 0 && o.t < 160) {
        // se come el suelo hacia abajo y hacia los lados, cada vez más ancho
        const p = o.t / 160;
        for (const lado of [-1, 0, 1]) Terreno.agujero(o.x + lado * (14 + p * 26) + rnd(-8, 8), o.y + p * 130 - Math.abs(lado) * 10, 18 + p * 14, false);
        // el borde queda verde amarillento, como quemado por el ácido
        const gt = Terreno.g; gt.save(); gt.globalCompositeOperation = 'source-atop'; gt.fillStyle = 'rgba(190,230,40,.35)';
        gt.beginPath(); gt.arc(o.x, o.y + p * 130, 46 + p * 20, 0, 7); gt.fill(); gt.restore();
      }
      if (o.t % 2 === 0) particula({ tipo: 'humo', x: o.x + rnd(-14, 14), y: o.y + rnd(-6, 40) * Math.min(1, o.t / 60), vx: rnd(-0.3, 0.3), vy: rnd(-1.2, -0.4), r: rnd(2, 4), vida: 40, col: pick(['#e8ff40', '#b8e030', '#f4ff90']) });
      if (o.t % 7 === 0) chasquido(0.08, 0.06, 3000, null, null, 'highpass');
      // quema al que esté dentro
      if (o.t % 20 === 0) for (const c of J.cucs) if (vivo(c) && !c.invisible && Math.abs(c.x - o.x) < 50 && c.y > o.y - 20 && c.y < o.y + 150) {
        daña(c, 4); rotulo('¡QUEMA!', c.x, c.y - ALTO_CUC - 24, { col: '#e8ff40', vida: 30 });
      }
      if (o.t > 180) { o.muerto = true; }
    },
    dibuja(o) {},
  },
  sushi: {   // las piezas se quedan en el suelo y el que se acerca huele la peste (una vez por turno cada pieza)
    paso(o) {
      o.t++;
      if (o.y > AGUA_Y) { chapuzon(o.x, 6); o.muerto = true; return; }
      if (!o.suelo) {
        const ch = fisicaObjeto(o, 0.25, 0.6);
        if (ch && ch.choque > 1.5) chasquido(0.06, 0.15, 500);
        if (o.x < -100 || o.x > MW + 100) { o.muerto = true; return; }
      }
      o.activo = !o.suelo && o.t < 600;
      if ((J.turnos || 0) - o.turno > 8) { rotulo('SE HA DESHECHO', o.x, o.y - 16, { col: '#9ab86a', vida: 40 }); o.muerto = true; return; }
      if (o.t % 9 === 0) particula({ tipo: 'humo', x: o.x + rnd(-6, 6), y: o.y - 6, vx: rnd(-0.2, 0.2), vy: rnd(-0.7, -0.3), r: rnd(2, 3.5), vida: 50, col: pick(['#9ab86a', '#b8c870', '#7a9a50']) });
      if (o.t < 20) return;
      const turno = J.turnos || 0;
      for (const c of J.cucs) if (vivo(c) && !c.invisible && o.olido[c.id] !== turno && Math.hypot(c.x - o.x, c.y - 16 - o.y) < 60) {
        o.olido[c.id] = turno; daña(c, 7);
        rotulo(pick(['¡QUÉ PESTE!', '¡PESCADO PODRIDO!', '¡BUAJ!']), c.x, c.y - ALTO_CUC - 30, { tam: 1.2, col: '#b8c870', vida: 50 });
      }
    },
    dibuja(o) {
      // nube de peste alrededor
      const [x, y] = aPantalla(o.x, o.y - 6), z = Z();
      g.fillStyle = 'rgba(150,180,80,.12)'; g.beginPath(); g.arc(x, y, 60 * z * (1 + 0.05 * Math.sin(J.t / 10 + o.x)), 0, 7); g.fill();
      if (!enMundoImg('sushi', o.x, o.y - 5, 24, o.suelo ? 0 : o.t * 0.2)) enMundo(o.x, o.y, () => { RR(-5, -3, 10, 5, '#ece8d6'); RR(-6, -6, 12, 4, '#96aa5a'); });
    },
  },
  resto: {   // un dibujo que se queda un rato en el sitio y se desvanece (vaso roto, moco en el suelo)
    paso(o) { if (++o.t >= o.vida) o.muerto = true; },
    dibuja(o) { g.globalAlpha = Math.min(1, (o.vida - o.t) / 20); enMundoImg(o.img, o.x, o.y, o.tam); g.globalAlpha = 1; },
  },
  pedo: {
    paso(o) {
      const c = o.cuc; o.t++;
      if (o.t > 95 || !vivo(c)) { if (o.t > 170) o.muerto = true; o.activo = o.t < 170; }
      else {
        // sale por detrás, en ráfagas
        const dir = -c.dir, x = c.x + dir * 9, y = c.y - 27;
        if (o.t % 2 === 0) J.obj.push({ tipo: 'gas', x, y, vx: dir * rnd(2.2, 3.4), vy: rnd(-0.5, 0.4), r: rnd(5, 8), t: 0, vida: rnd(70, 95), pedo: o });
        if (o.t % 6 === 0) tono(rnd(55, 90), rnd(40, 60), 0.12, 'sawtooth', 0.09);
        if (o.t % 9 === 0) chasquido(0.1, 0.12, 300);
      }
    },
    dibuja() {},
  },
  gas: {
    paso(o) {
      o.t++; o.x += o.vx; o.y += o.vy; o.vx *= 0.96; o.vy = o.vy * 0.96 - 0.01; o.r += 0.25;
      if (Terreno.solido(o.x, o.y)) { o.vx *= -0.3; o.vy *= -0.3; }
      if (o.t >= o.vida) { o.muerto = true; return; }
      for (const c of J.cucs) if (c !== o.pedo.cuc && vivo(c) && !c.invisible && !o.pedo.tocados.includes(c) && Math.hypot(c.x - o.x, c.y - 32 - o.y) < o.r + 14) {
        o.pedo.tocados.push(c);
        daña(c, 12); ponVeneno(c, 4, 3);
        rotulo(pick(['¡QUÉ PESTE!', '¡AGH!', '¡ME MAREO!']), c.x, c.y - ALTO_CUC - 30, { tam: 1.5, col: '#b8c870', vida: 60 });
      }
    },
    dibuja(o) {
      const a = Math.min(1, o.t / 6, (o.vida - o.t) / 30);
      g.globalAlpha = 0.6 * a;
      if (!enMundoImg('gas', o.x, o.y, o.r * 2.4, o.t / 40) && !enMundoImg('nube', o.x, o.y, o.r * 2.4, o.t / 40)) { const [x, y] = aPantalla(o.x, o.y); g.fillStyle = '#9aa060'; g.beginPath(); g.arc(x, y, o.r * Z(), 0, 7); g.fill(); }
      g.globalAlpha = 1;
    },
  },
  chorro: {
    paso(o) {
      const c = o.cuc, meada = o.clase === 'meada'; o.t++;
      // la humareda: primero se pone el porro en la boca y le da una calada larga; luego echa el humo
      const CALADA = meada ? 0 : 75;
      const vale = vivo(c) && o.t < 300 + CALADA && J.fase === 'turno';
      if (vale && o.t <= CALADA) {
        if (o.t === 1) rotulo('UNA CALADITA...', c.x, c.y - ALTO_CUC - 26, { col: '#ffb070', vida: 70 });
        if (o.t % 6 === 0) chasquido(0.12, 0.03, 900);
        if (o.t === CALADA) { tono(180, 90, 0.4, 'sine', 0.06); rotulo('¡FFFFFF!', c.x, c.y - ALTO_CUC - 20, { tam: 1.5, col: '#e0e0e0', vida: 60 }); }
        o.calada = o.t / CALADA;
      } else if (vale) {
        if (Entrada.tiene('arr')) c.angulo = Math.max(-80, c.angulo - 1.1);
        if (Entrada.tiene('aba')) c.angulo = Math.min(45, c.angulo + 1.1);
        if (meada) { if (Entrada.pulsa('izq')) c.dir = -1; if (Entrada.pulsa('der')) c.dir = 1; }
        const a = c.angulo * Math.PI / 180, v = meada ? 5.6 : 4.6;
        const [x, y] = meada ? [c.x + c.dir * 9, c.y - 24] : bocaDe(c);
        for (let k = 0; k < (meada ? 2 : 1); k++) o.gotas.push({ x, y, vx: c.dir * Math.cos(a) * v + rnd(-0.25, 0.25), vy: Math.sin(a) * v + rnd(-0.25, 0.25), t: 0, r: meada ? 1.6 : 6 });
        if (meada && o.t % 4 === 0) chasquido(0.06, 0.05, 2500, null, null, 'bandpass');
        if (!meada && o.t % 10 === 0) chasquido(0.15, 0.06, 1200);
      } else if (c.chorro) {
        c.chorro = false;
        if (J.fase === 'turno' && vivo(c)) tras(c, 'retirada');
      }
      for (const p of o.gotas) {
        p.t++;
        if (meada) p.vy += G * 0.9; else { p.vx *= 0.982; p.vy = p.vy * 0.982 - 0.006; p.r += 0.17; }
        p.x += p.vx; p.y += p.vy;
        if (meada && (Terreno.solido(p.x, p.y) || p.y > AGUA_Y)) {
          p.muerta = true;
          if (Math.random() < 0.3) particula({ tipo: 'gota', x: p.x, y: p.y - 2, vx: rnd(-1, 1), vy: rnd(-1.5, -0.3), g: G, r: 1.2, vida: 20, col: '#f2d64a' });
          continue;
        }
        if (!meada && (p.t > 160 || Terreno.solido(p.x, p.y))) { p.muerta = true; continue; }
        const v = cucEn(p.x, p.y, meada ? 2 : p.r * 0.6, c);
        if (v) {
          if (meada) { p.muerta = true; o.daño.set(v, (o.daño.get(v) || 0) + 0.15); v.vx += p.vx * 0.01; }
          else if (!(v.borracho > 0) && v.fumadoPor !== o) {
            v.borracho = Math.max(v.borracho || 0, 1); v.fumadoPor = o;
            rotulo(pick(['¡QUÉ COLOCÓN!', '¡JAJAJA!', '¡QUÉ HAMBRE!']), v.x, v.y - ALTO_CUC - 30, { tam: 1.5, col: '#c8f0a0', vida: 70 });
          }
        }
      }
      o.gotas = o.gotas.filter(p => !p.muerta);
      // la meada quita vida poco a poco (se enseña de vez en cuando, no gota a gota)
      if (o.t % 20 === 0) for (const [v, n] of o.daño) { let d = Math.floor(n);
        if (meada) { o.total = o.total || new Map(); d = Math.min(d, HIDROMIEL_MAX - (o.total.get(v) || 0)); o.total.set(v, (o.total.get(v) || 0) + Math.max(0, d)); } if (d > 0) { daña(v, d); o.daño.set(v, n - d); if (meada) rotulo(pick(['¡AJ!', '¡QUÉ ASCO!', '¡EH!']), v.x, v.y - ALTO_CUC - 30, { tam: 1.2, col: '#f2d64a', vida: 30 }); } }
      if (!vale && !o.gotas.length) { o.muerto = true; c.chorro = false; }
    },
    dibuja(o) {
      const meada = o.clase === 'meada', z = Z();
      if (meada) {
        g.fillStyle = '#f2d64a';
        for (const p of o.gotas) { const [x, y] = aPantalla(p.x, p.y); g.fillRect(x - p.r * z, y - p.r * z, p.r * 2 * z, p.r * 2 * z); }
      } else {
        for (const p of o.gotas) {
          g.globalAlpha = 0.5 * Math.max(0, 1 - p.t / 160);
          if (!enMundoImg('humo', p.x, p.y, p.r * 2.2, p.t / 50)) { const [x, y] = aPantalla(p.x, p.y); g.fillStyle = '#dcdce4'; g.beginPath(); g.arc(x, y, p.r * z, 0, 7); g.fill(); }
        }
        g.globalAlpha = 1;
        // el porro en la boca (mientras da la calada, la punta se pone al rojo)
        const c = o.cuc;
        if (c.chorro && imagenArma('porro')) {
          const [bx, by] = bocaDe(c), [x, y] = aPantalla(bx, by); g.save(); g.translate(x, y); g.scale(c.dir * z, z); g.rotate(0.15); g.translate(6, 0); pintaImg('porro', 14);
          if (o.calada !== undefined && o.calada < 1) { const k = 0.5 + 0.5 * Math.sin(o.t / 3); g.fillStyle = `rgba(255,${90 + 80 * k},40,${0.6 + 0.4 * o.calada})`; g.beginPath(); g.arc(7, 0, 1.6 + 1.4 * o.calada * k, 0, 7); g.fill(); }
          g.restore();
        }
        else if (c.chorro) { const [bx, by] = bocaDe(c), [x, y] = aPantalla(bx, by); g.save(); g.translate(x, y); g.scale(c.dir * z, z); g.fillStyle = '#f4f0e6'; g.fillRect(-1, -1, 9, 2.4); g.fillStyle = '#ff6a20'; g.fillRect(7.5, -1, 2, 2.4); g.restore(); }
      }
    },
  },
  moco: {
    paso(o) {
      o.t++;
      if (o.y > AGUA_Y) { chapuzon(o.x, 6); o.muerto = true; return; }
      if (o.t > 720) { rotulo('SE HA SECADO', o.x, o.y - 20, { col: '#9ab86a', vida: 40 }); o.muerto = true; J.obj.push({ tipo: 'resto', img: 'moco_suelo', x: o.x, y: o.y + 2, t: 0, vida: 200, tam: 16 }); return; }
      const v = J.cucs.find(c => vivo(c) && !c.invisible && (o.t > 12 || c !== o.dueño) && Math.abs(c.x - o.x) < 12 && o.y > c.y - ALTO_CUC - 4 && o.y < c.y + 4);
      if (v) {
        v.moco = 2; v.mocoCara = true; daña(v, 5);
        muestraCita(['tomate', 'castanya'], 3);
        RepeticionCercana.impacto('moco', v.x, v.y - ALTO_CUC * 0.8);
        rotulo(pick(['¡PUAJ!', '¡EN TODA LA CARA!', '¡QUÉ ASCO!']), v.x, v.y - ALTO_CUC - 30, { tam: 1.5, col: '#9be564', vida: 70 });
        chasquido(0.15, 0.3, 600); tono(200, 90, 0.2, 'sine', 0.1);
        o.muerto = true; return;
      }
      if (!o.rodando) {
        o.vy += G;
        const pasos = Math.ceil(Math.hypot(o.vx, o.vy) / 2);
        for (let i = 0; i < pasos; i++) {
          const nx = o.x + o.vx / pasos, ny = o.y + o.vy / pasos;
          if (Terreno.chocaCirculo(nx, ny, o.r)) { o.rodando = true; o.suelo = true; o.dir = Math.sign(o.vx) || o.dir; o.vx = o.vy = 0; chasquido(0.08, 0.2, 500); break; }
          o.x = nx; o.y = ny;
        }
        if (o.x < -300 || o.x > MW + 300) o.muerto = true;
        return;
      }
      // rueda por el suelo hacia donde iba; si cae a un agujero, cae
      if (o.suelo) {
        if (andaObjeto(o, 1.5)) { o.parado = 0; o.salta = 0; }
        else if (o.salta < 1) { o.vy = -3; o.vx = o.dir * 1.2; o.suelo = false; o.salta++; o.y -= 2; }
        else if (++o.parado > 50) { rotulo('ATASCADO', o.x, o.y - 20, { col: '#9ab86a', vida: 40 }); o.muerto = true; J.obj.push({ tipo: 'resto', img: 'moco_suelo', x: o.x, y: o.y + 2, t: 0, vida: 200, tam: 16 }); }
      } else fisicaObjeto(o, 0.1, 0.9);
      if (o.t % 15 === 0) chasquido(0.05, 0.05, 400);
    },
    dibuja(o) {
      if (!o.rodando && imagenArma('moco')) {   // en el aire tiembla como una gelatina
        const k = Math.sin(o.t / 2.6), t = 13 * (1 + 0.14 * Math.sin(o.t / 4.3));
        enMundo(o.x, o.y - 1, () => { g.scale(1 + 0.24 * k, 1 - 0.2 * k); pintaImg('moco', t); }, Math.atan2(o.vy, o.vx) * 0.3);
        return;
      }
      if (enMundoImg('moco', o.x, o.y - 1, 13, o.rodando ? o.t * 0.25 * o.dir : 0)) return;
      enMundo(o.x, o.y, () => {
        const s = 1 + Math.sin(o.t / 4) * 0.08;
        elipse(0, 0, 5.4 * s, 4.6 / s, '#2a5a10'); elipse(0, 0, 4.6 * s, 3.8 / s, '#7ac83a'); elipse(-1.4, -1.4, 1.4, 1, '#c8f890');
      }, o.rodando ? o.t * 0.25 * o.dir : 0);
    },
  },
  chupito: {
    paso(o) {
      o.t++; o.vy += G; o.rot += 0.25; if (o.para && vivo(o.para)) { o.x = o.para.x; o.vx = 0; }   // el de la ronda loca va a su cabeza
      const pasos = Math.ceil(Math.hypot(o.vx, o.vy) / 2);
      for (let i = 0; i < pasos; i++) {
        o.x += o.vx / pasos; o.y += o.vy / pasos;
        if (o.y > AGUA_Y) { chapuzon(o.x, 6); o.muerto = true; return; }
        const v = cucEn(o.x, o.y, 3, o.t < 8 ? o.dueño : null);
        if (v || Terreno.solido(o.x, o.y)) {
          for (let k = 0; k < 10; k++) particula({ tipo: 'chispa', x: o.x, y: o.y, vx: rnd(-2.5, 2.5), vy: rnd(-3.5, -0.5), g: G, r: rnd(0.8, 1.6), vida: 30, col: pick(['#e8fbff', '#ffffff', o.licor === 'jagger' ? '#6a3010' : '#f8f4d8']) });
          chasquido(0.1, 0.3, 4000, null, null, 'highpass');
          if (o.licor === 'toxico') {
            J.obj.push({ tipo: 'acido', x: o.x, y: o.y, t: 0, activo: true, dañados: new Map() });
            if (v) daña(v, 12);
            rotulo('¡FSSSS!', o.x, o.y - 20, { tam: 1.5, col: '#e8ff40', vida: 50 });
            o.muerto = true; return;
          }
          if (v) {
            daña(v, 5);
            if (o.licor === 'jagger') { v.dormido = 1; v.durmiendo = true; rotulo('¡ZZZ...!', v.x, v.y - ALTO_CUC - 30, { tam: 2, col: '#c8a0ff', vida: 80 }); }
            else { v.borracho = Math.max(v.borracho || 0, 2); rotulo('¡HIP!', v.x, v.y - ALTO_CUC - 30, { tam: 2, col: '#f8f4d8', vida: 80 }); tono(500, 900, 0.12, 'square', 0.06); }
          } else rotulo('¡CRASH!', o.x, o.y - 16, { col: '#e8fbff', vida: 30 });
          J.obj.push({ tipo: 'resto', img: 'vaso_roto', x: o.x, y: o.y - 5, t: 0, vida: 50, tam: 13 });
          o.muerto = true; return;
        }
      }
      if (o.x < -300 || o.x > MW + 300) o.muerto = true;
    },
    dibuja(o) { if (!enMundoImg(o.licor, o.x, o.y, 11, o.rot)) enMundo(o.x, o.y, () => dibujoChupito(o.licor), o.rot); },
  },
});

function bocaDe(c) {
  const d = SPR.personajes[c.id], h = d.heridas && d.heridas[poseDe(c)];
  if (!h || !h.b) return [c.x + c.dir * 8, c.y - ALTO_CUC + 12];
  return [c.x + c.dir * (h.b[0] - OX) * S, c.y + (h.b[1] - OY) * S];
}
function enMundoImg(id, x, y, t, ang = 0) { if (!imagenArma(id)) return false; enMundo(x, y, () => pintaImg(id, t), ang); return true; }
function dibujoChupito(licor) {
  RR(-3.6, -5, 7.2, 9, '#1a0f1f'); RR(-3, -4.4, 6, 7.8, '#e8f4f8');
  RR(-2.4, -1.6, 4.8, 4.6, licor === 'jagger' ? '#5a2408' : '#f6f0c8');
  RR(-3, -4.4, 1.2, 7.8, 'rgba(255,255,255,.7)');
}
function dibujoComun(id) {
  const IMG = { rusco: 'gas', hidromiel: 'hidromiel', moco: 'moco', cazalla: 'cazalla', jagger: 'jagger', humareda: 'porro', toxico: 'toxico', sushi: 'sushi', cuerda: 'cuerda' };
  if (IMG[id] && pintaImg(IMG[id], 22)) return;
  switch (id) {
    case 'rusco':
      if (pintaImg('nube', 22)) break;
      elipse(0, 0, 9, 7, '#9aa060'); break;
    case 'hidromiel':
      g.strokeStyle = '#f2d64a'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-9, 6); g.quadraticCurveTo(-2, -12, 7, 4); g.stroke();
      for (const [x, y] of [[8, 7], [5, 9], [10, 10]]) RR(x - 1, y - 1, 2, 2, '#f2d64a');
      RR(-11, 4, 4, 4, '#1a0f1f'); RR(-10.4, 4.6, 2.8, 2.8, '#eeb088'); break;
    case 'moco':
      elipse(0, 2, 8, 6.5, '#2a5a10'); elipse(0, 2, 7, 5.5, '#7ac83a'); elipse(-2.5, -0.5, 2.2, 1.5, '#c8f890'); RR(2, 6, 2, 5, '#7ac83a'); break;
    case 'cazalla': g.save(); g.scale(1.9, 1.9); dibujoChupito('cazalla'); g.restore(); break;
    case 'jagger': g.save(); g.scale(1.9, 1.9); dibujoChupito('jagger'); g.restore(); break;
    case 'humareda':
      g.globalAlpha *= 0.6; elipse(-3, -5, 6, 5, '#dcdce4'); elipse(3, -8, 5, 4, '#dcdce4'); g.globalAlpha /= 0.6;
      g.save(); g.rotate(-0.3); RR(-9, 3, 16, 3.4, '#1a0f1f'); RR(-8.4, 3.6, 14.8, 2.2, '#f4f0e6'); RR(5.5, 3.6, 2.5, 2.2, '#ff6a20'); g.restore(); break;
  }
}

// ---------------------------------------------------------------------
//  Borrachera: los controles van lentos y a veces al revés o se tambalea
// ---------------------------------------------------------------------
function tieneBorracho(n) {
  const c = J.actual;
  if (!c || J.borrachera !== c) return Entrada.tiene(n);
  if (J.tambaleo > 0 && (n === 'izq' || n === 'der')) return n === (J.tambaleoDir < 0 ? 'izq' : 'der');
  if (J.t % 3 === 0) return false;                    // todo va más lento
  if (J.lio && (n === 'izq' || n === 'der')) return Entrada.tiene(n === 'izq' ? 'der' : 'izq');
  if (J.lio && (n === 'arr' || n === 'aba')) return Entrada.tiene(n === 'arr' ? 'aba' : 'arr');
  return Entrada.tiene(n);
}
function pasoBorrachera() {
  const c = J.actual;
  if (!c || J.borrachera !== c || J.fase !== 'turno') return;
  if (J.t % 100 === 0) { J.lio = Math.random() < 0.5; if (J.lio) rotulo('¿EH?', c.x, c.y - ALTO_CUC - 24, { col: '#f8f4d8', vida: 40 }); }
  if (J.tambaleo > 0) J.tambaleo--;
  else if (Math.random() < 0.006 && c.estado === 'suelo') { J.tambaleo = 24; J.tambaleoDir = Math.random() < 0.5 ? -1 : 1; tono(400, 300, 0.1, 'square', 0.05); }
  if (J.t % 90 === 0) { tono(700, 1100, 0.08, 'square', 0.05); rotulo('¡HIP!', c.x, c.y - ALTO_CUC - 24, { col: '#f8f4d8', vida: 40 }); }
  c.angulo = clamp(c.angulo + Math.sin(J.t / 11) * 0.5, -88, 88);
}
