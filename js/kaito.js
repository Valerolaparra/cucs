'use strict';
// =====================================================================
//  2026-12-11: tres armas nuevas
//   · ATAC DE KAITO: el personaje se envuelve en una llama roja, sale volando (se pilota como el cerdito
//     cupido) y donde aterriza revienta como un masclet. Muy fuerte.
//   · KAME-HAME: bola de fuego amarilla en línea recta que agujerea todo hasta el borde del mapa
//     y quita 50 a cada uno que toca. Muy fuerte.
//   · LEGOS (id 'chinchetas', antes eran chinchetas): cinco piezas que se dispersan y se quedan en el suelo sin que se vean.
//     Quitan 5 al que le dan y 5 al que pisa una. Duran 10 turnos.
// =====================================================================
const KAITO_V = 5.2, KAITO_GIRO = 0.075, KAITO_TIEMPO = 720, KAITO_R = 210, KAITO_DAÑO = 100;   // la explosión, como la del masclet de 20 pavos
const KAME_V = 9, KAME_R = 15, KAME_DAÑO = 50;
const CHINCHETA_DAÑO = 5, CHINCHETA_TURNOS = 10;
{
  const nuevas = [
    { id: 'kaito', nombre: 'ATAC DE KAITO', tipo: 'usa', municion: 1, desc: 'TE ENVUELVE UNA LLAMA ROJA Y SALES VOLANDO: TÚ GIRAS. DONDE ATERRIZAS REVIENTA COMO UN MASCLET DE 20 PAVOS. DISPARA PARA CAER YA.' },
    { id: 'kamehame', nombre: 'KAME-HAME', tipo: 'apunta', municion: 1, desc: 'UNA BOLA DE FUEGO AMARILLA EN LÍNEA RECTA. AGUJEREA TODO HASTA EL FINAL Y QUITA 50 A CADA UNO QUE PILLA.' },
    { id: 'chinchetas', nombre: 'LEGOS', tipo: 'carga', municion: 2, desc: 'CINCO PIEZAS DE LEGO QUE SE QUEDAN EN EL SUELO Y NO SE VEN. QUITAN 5 AL QUE PILLAN Y 5 AL QUE PISA UNA. DURAN 10 TURNOS.' },
  ];
  for (const a of nuevas) { ARMAS.push(a); ARMA[a.id] = a; }
  Object.assign(SPEC_IMG, { kaito: { t: 28 }, kamehame: { t: 26 }, chinchetas: { t: 24 } });
}

// ---- mientras vuela con el Atac de Kaito, el personaje no tiene física propia: lo lleva la llama
// (juego.js se carga después: se engancha cuando ya está todo cargado)
window.addEventListener('DOMContentLoaded', () => {
  const fisica0 = fisicaCuc;
  fisicaCuc = function (c) {
    if (!c.kaito) return fisica0(c);
    c.t++; if (c.accion && c.accion.t > 0) c.accion.t--;
    c.vidaVista += (c.vida - c.vidaVista) * 0.08;
  };
});

// la llama roja alrededor del personaje
function llamaKaito(x, y, t, fuerza = 1, giro = 0) {
  // un aro de fuego alrededor del cuerpo, con el centro libre para que se vea quién es
  enMundo(x, y, () => {
    g.save(); g.lineWidth = 7; g.strokeStyle = 'rgba(255,40,10,.35)';
    g.beginPath(); g.ellipse(0, -2, 27, 42, 0, 0, 7); g.stroke(); g.restore();
    for (let k = 0; k < 14; k++) {
      const a = k / 14 * 6.28 + t * 0.15, p = 1 + Math.sin(t * 0.5 + k * 2.1) * 0.15;
      const cx = Math.cos(a) * 27 * p, cy = Math.sin(a) * 42 * p - 2;
      elipse(cx, cy, 5 * fuerza, 11 * fuerza, k % 3 ? 'rgba(235,30,10,.75)' : 'rgba(255,140,30,.75)', Math.atan2(cy, cx) + 1.57);
    }
  }, giro);
}

Object.assign(ESP, {
  kaito(c) {
    const ang = c.dir > 0 ? -0.6 : Math.PI + 0.6;   // sale hacia delante y hacia arriba
    c.kaito = true; c.estado = 'vuela'; c.vx = c.vy = 0; c.cuerda = null; c.golpe = null; c.accion = null; c.rot = 0;
    c.kaitoAng = ang;
    J.obj.push({ tipo: 'kaito', control: true, cuc: c, x: c.x, y: c.y - ALTO_CUC / 2, ang, t: 0, activo: true, camara: true });
    rotulo('¡ATAC DE KAITO!', c.x, c.y - ALTO_CUC - 30, { tam: 2, grad: DEGRADADO.fuego, vida: 70 });
    tono(150, 700, 0.4, 'sawtooth', 0.07); chasquido(0.4, 0.3, 900);
    return 'carro';   // se pilota en la fase de control
  },
  kamehame(c, fuerza, hx, hy, dx, dy) {
    J.obj.push({ tipo: 'kamehame', x: hx + dx * 10, y: hy + dy * 10, dx, dy, t: 0, activo: true, camara: true, dueño: c, pillados: [], estela: [] });
    rotulo('¡KAME-HAME!', c.x, c.y - ALTO_CUC - 30, { tam: 2, col: '#ffe14a', vida: 60 });
    tono(200, 1400, 0.5, 'sawtooth', 0.07); J.temblor = Math.max(J.temblor, 6);
    c.accion = { pose: 'lanza1', t: 30 };
    return 'proyectil';
  },
  chinchetas(c, fuerza, hx, hy, dx, dy) {
    const v = 3 + fuerza * 11, a = Math.atan2(dy, dx);
    for (let k = 0; k < 5; k++) {
      const ak = a + (k - 2) * 0.16 + rnd(-0.05, 0.05), vk = v * rnd(0.8, 1.1);
      J.obj.push({ tipo: 'chincheta', x: hx, y: hy, vx: Math.cos(ak) * vk, vy: Math.sin(ak) * vk, t: 0, activo: true, camara: k === 2, dueño: c, rot: rnd(0, 6), col: pick(['#ff4040', '#3a8bff', '#ffd23f', '#4cd964', '#ff6fb5']) });
    }
    chasquido(0.15, 0.2, 3000); c.accion = { pose: 'lanza1', t: 18 };
    return 'proyectil';
  },
});

Object.assign(OBJETOS, {
  kaito: {
    paso(o) {
      const c = o.cuc;
      o.t++;
      // se pilota igual que el cerdito cupido: izquierda y derecha giran, arriba y abajo lo llevan hacia allí
      const giro = (Entrada.tiene('der') ? 1 : 0) - (Entrada.tiene('izq') ? 1 : 0);
      o.ang = Math.atan2(Math.sin(o.ang + giro * KAITO_GIRO), Math.cos(o.ang + giro * KAITO_GIRO));
      const quiere = Entrada.tiene('arr') ? -Math.PI / 2 : Entrada.tiene('aba') ? Math.PI / 2 : null;
      if (quiere !== null && !giro) { const d = Math.atan2(Math.sin(quiere - o.ang), Math.cos(quiere - o.ang)); o.ang += clamp(d, -KAITO_GIRO, KAITO_GIRO); }
      let vx = Math.cos(o.ang) * KAITO_V, vy = Math.sin(o.ang) * KAITO_V;
      const nx = o.x + vx, ny = o.y + vy;
      const toca = Terreno.chocaCirculo(nx, ny, 16) ||
        J.cucs.some(q => q !== c && vivo(q) && !q.invisible && Math.abs(q.x - nx) < 20 && ny > q.y - ALTO_CUC - 14 && ny < q.y + 14);
      J.reloj = Math.max(0, KAITO_TIEMPO - o.t);   // el reloj de arriba cuenta lo que le queda de vuelo
      if ((toca && o.t > 12) || o.t >= KAITO_TIEMPO || (o.t > 12 && Entrada.pulsa('fuego'))) { OBJETOS.kaito.aterriza(o, nx, ny); return; }
      // bordes del mapa, arriba del todo y el agua: rebota
      const choca = (x, y) => x < 16 || x > MW - 16 || y < 24 || y > AGUA_Y - 30;
      if (choca(nx, ny)) {
        if (choca(nx, o.y)) vx = -vx;
        if (choca(o.x, ny)) vy = -vy;
        o.ang = Math.atan2(vy, vx);
      }
      if (!Terreno.chocaCirculo(o.x + vx, o.y + vy, 16)) { o.x += vx; o.y += vy; }
      c.x = o.x; c.y = o.y + ALTO_CUC / 2; c.dir = Math.cos(o.ang) < 0 ? -1 : 1; c.estado = 'vuela'; c.kaitoAng = o.ang;
      for (let i = 0; i < 2; i++) particula({ tipo: 'fuego', x: o.x - Math.cos(o.ang) * 18 + rnd(-6, 6), y: o.y - Math.sin(o.ang) * 18 + rnd(-8, 8), vx: -vx * 0.2 + rnd(-0.5, 0.5), vy: -vy * 0.2 + rnd(-0.6, 0.2), r: rnd(4, 8), vida: rnd(14, 24) });
      if (o.t % 8 === 0) tono(90, 130, 0.05, 'sawtooth', 0.025);
    },
    aterriza(o, x, y) {
      const c = o.cuc;
      // explota donde llega; el que lo lanza no se hace daño
      c.invisible = true; explota(x, y, KAITO_R, KAITO_DAÑO, { texto: '¡BOOOM!' }); c.invisible = false;
      J.temblor = Math.max(J.temblor, 40);
      for (let i = 0; i < 24; i++) { const a = rnd(0, 6.28), v = rnd(2, 6); particula({ tipo: 'fuego', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, r: rnd(5, 10), vida: rnd(20, 36) }); }
      // se queda en el hoyo y cae
      c.kaito = false; c.x = clamp(x, 10, MW - 10); c.y = y + ALTO_CUC / 2; c.vx = c.vy = 0; c.estado = 'aire'; c.cima = c.y; c.rot = 0; c.sinCaida = true;   // después de su propio atac no se hace daño al caer
      for (let k = 0; k < 40 && chocaCuerpo(c.x, c.y); k++) c.y--;
      J.foco = { x, y, t: J.t };
      o.muerto = true; o.control = false; o.camara = false; o.activo = false;
    },
    dibuja(o) {
      llamaKaito(o.x, o.y, o.t, 1, o.ang + Math.PI / 2);
      const [x, y] = aPantalla(o.x, o.y), z = Z();
      g.strokeStyle = 'rgba(255,80,40,.85)'; g.lineWidth = 1.5 * z; g.setLineDash([3 * z, 4 * z]);
      g.beginPath(); g.moveTo(x + Math.cos(o.ang) * 34 * z, y + Math.sin(o.ang) * 34 * z); g.lineTo(x + Math.cos(o.ang) * 74 * z, y + Math.sin(o.ang) * 74 * z); g.stroke(); g.setLineDash([]);
      { const s = Math.ceil((KAITO_TIEMPO - o.t) / 60); txt(String(s), x, y + 56 * z, { tam: 2, col: s <= 3 && J.t % 30 < 15 ? '#ff5050' : '#ffe070', alinea: 'centro' }); }
    },
  },
  kamehame: {
    paso(o) {
      if (o.fin) { if (++o.fin > 40) o.muerto = true; o.estela.forEach(p => p.t++); return; }
      o.t++;
      const pasos = 3;
      for (let k = 0; k < pasos; k++) {
        o.x += o.dx * KAME_V / pasos; o.y += o.dy * KAME_V / pasos;
        if (o.y > AGUA_Y) { chapuzon(o.x, 30); OBJETOS.kamehame.acaba(o); return; }
        if (o.x < -40 || o.x > MW + 40 || o.y < -200) { OBJETOS.kamehame.acaba(o); return; }
        if (Terreno.chocaCirculo(o.x, o.y, KAME_R)) Terreno.agujero(o.x, o.y, KAME_R + 3);
        for (const c of J.cucs) {
          if (c === o.dueño && o.t < 15) continue;
          if (!vivo(c) || c.invisible || o.pillados.includes(c)) continue;
          if (Math.abs(c.x - o.x) < 12 + KAME_R && o.y > c.y - ALTO_CUC - KAME_R && o.y < c.y + KAME_R) {
            o.pillados.push(c); daña(c, KAME_DAÑO); empuja(c, o.dx * 4, o.dy * 4 - 3);
            J.destellos.push({ x: o.x, y: o.y, r: 40, t: 0 }); J.temblor = Math.max(J.temblor, 10);
          }
        }
      }
      // los que se quedan sin suelo debajo del túnel, caen
      for (const c of J.cucs) if (c.estado === 'suelo' && !pisa(c.x, c.y)) c.estado = 'aire';
      o.estela.push({ x: o.x, y: o.y, t: 0 }); o.estela.forEach(p => p.t++);
      if (o.estela.length > 160) o.estela.shift();
      if (o.t % 2 === 0) particula({ tipo: 'chispa', x: o.x + rnd(-6, 6), y: o.y + rnd(-6, 6), vx: rnd(-1, 1), vy: rnd(-1, 1), r: rnd(1.2, 2.2), vida: rnd(10, 20), col: pick(['#fff6c2', '#ffe14a', '#ffffff']) });
      if (o.t % 6 === 0) tono(500, 560, 0.05, 'sawtooth', 0.02);
    },
    acaba(o) { o.fin = 1; o.activo = false; o.camara = false; J.foco = { x: o.x, y: o.y, t: J.t }; },
    dibuja(o) {
      // la estela amarilla, cada vez más fina y transparente
      for (const p of o.estela) {
        const vida = Math.max(0, 1 - p.t / 70); if (!vida) continue;
        enMundo(p.x, p.y, () => { elipse(0, 0, 9 * vida + 2, 9 * vida + 2, `rgba(255,225,74,${0.35 * vida})`); elipse(0, 0, 4 * vida + 1, 4 * vida + 1, `rgba(255,255,220,${0.5 * vida})`); });
      }
      if (o.fin) return;
      enMundo(o.x, o.y, () => {
        const p = 1 + Math.sin(o.t * 0.6) * 0.08;
        elipse(0, 0, 26 * p, 26 * p, 'rgba(255,225,74,.25)');
        elipse(0, 0, 18 * p, 18 * p, 'rgba(255,215,40,.6)');
        elipse(0, 0, 12, 12, '#ffe14a');
        elipse(0, 0, 7, 7, '#fffbe0');
      });
    },
  },
  chincheta: {
    paso(o) {
      // en el suelo: no se ve; si se queda sin suelo, vuelve a caer; si alguien la pisa, pincha
      if (o.puesta !== undefined) {
        if ((J.turnos || 0) - o.puesta >= CHINCHETA_TURNOS) { o.muerto = true; return; }
        if (!Terreno.solido(o.x, o.y + 2)) { o.puesta = undefined; o.vx = 0; o.vy = 0; o.activo = true; return; }
        for (const c of J.cucs) {
          if (!vivo(c) || c.invisible || c.kaito) continue;
          if (Math.abs(c.x - o.x) < 9 && Math.abs(c.y - o.y) < 8) { OBJETOS.chincheta.pincha(o, c); return; }
        }
        return;
      }
      o.t++; o.vy += G; o.rot += 0.3;
      const pasos = Math.ceil(Math.hypot(o.vx, o.vy) / 2);
      for (let k = 0; k < pasos; k++) {
        const px = o.x, py = o.y;
        o.x += o.vx / pasos; o.y += o.vy / pasos;
        if (o.y > AGUA_Y) { chapuzon(o.x, 3); o.muerto = true; return; }
        if (o.x < 0 || o.x > MW) { o.muerto = true; return; }
        const c = cucEn(o.x, o.y, 2, o.t < 8 ? o.dueño : null);
        if (c && !c.kaito) { daña(c, CHINCHETA_DAÑO); rotulo('¡AY!', c.x, c.y - ALTO_CUC - 30, { col: '#ffffff', vida: 40 }); o.vx *= -0.2; o.vy = 0; o.x = px; continue; }
        if (Terreno.solido(o.x, o.y)) {
          o.x = px; o.y = py;
          for (let i = 0; i < 6 && !Terreno.solido(o.x, o.y + 1); i++) o.y++;
          o.puesta = J.turnos || 0; o.activo = false; o.camara = false; chasquido(0.05, 0.08, 6000);
          return;
        }
      }
    },
    pincha(o, c) {
      daña(c, CHINCHETA_DAÑO);
      rotulo(pick(['¡AY, UN LEGO!', '¡MI PIE!', '¡AAAY, LEGO!']), c.x, c.y - ALTO_CUC - 30, { col: '#ffffff', tam: 1.5, vida: 60 });
      tono(1500, 900, 0.1, 'square', 0.05);
      o.muerto = true;
    },
    dibuja(o) {
      if (o.puesta !== undefined) return;   // en el suelo no se ve
      // una pieza de lego de 2x1 vista de lado: bloque con dos botones encima
      enMundo(o.x, o.y, () => {
        g.fillStyle = '#1a0f1f'; g.fillRect(-4.6, -2.6, 9.2, 5.6); g.fillRect(-3.6, -4.2, 2.8, 2); g.fillRect(0.8, -4.2, 2.8, 2);
        g.fillStyle = o.col; g.fillRect(-4, -2, 8, 4.4); g.fillRect(-3, -3.6, 1.6, 1.8); g.fillRect(1.4, -3.6, 1.6, 1.8);
        g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(-4, -2, 8, 0.8);
      }, o.rot);
    },
  },
});

{
  const grupo = n => GRUPOS.find(gr => gr.nombre === n);
  grupo('EXPLOSIVOS').ids.push('kaito');
  grupo('LANZAR').ids.push('kamehame', 'chinchetas');
  Object.assign(DESTRUCCION, { kaito: 7.8, kamehame: 7.8, chinchetas: 2 });
  FUERTES.add('kaito'); FUERTES.add('kamehame');   // muy fuertes: casi superdestructivas
  const orden = a => { const gi = GRUPOS.findIndex(gr => gr.nombre === grupoDe(a)), ii = GRUPOS[gi].ids.indexOf(a.id); return gi * 1000 + (ii < 0 ? 500 + ARMAS.indexOf(a) : (DESTRUCCION[a.id] ?? 5) * 20 + ii); };
  const ord = [...ARMAS].sort((a, b) => orden(a) - orden(b));
  ARMAS.length = 0; ARMAS.push(...ord);
}
