'use strict';
// =====================================================================
//  ARMAS NUEVAS (2026-12-07): Ronda Loca (especial de Rubi), dragón marino,
//  planta carnívora, mosquitos, avispero, Núvol Kinton, máquina perforadora,
//  trampa de osos y ¡Amunt! (el ratpenat). La Força Universal pasa a superdestructiva.
//  Al final: grupos del menú y orden de destrucción.
// =====================================================================

const FIERAS = [
  { id: 'forca', nombre: 'FORÇA UNIVERSAL', tipo: 'objetivo', municion: 0, super: true, desc: 'ELIGE LA DIANA, LUEGO APUNTA Y CARGA. VA TELEDIRIGIDA Y LLEGA GORDÍSIMA.' },
  { id: 'dragon', nombre: 'DRAGÓN MARINO', tipo: 'objetivo', municion: 0, super: true, desc: 'APUNTA ABAJO, AL MAR: EL DRAGÓN SALE DEL AGUA, BUSCA LA TIERRA MÁS CERCANA Y SE LA ZAMPA DE UN BOCADO.' },
  { id: 'mosquitos', nombre: 'MOSQUITOS', tipo: 'usa', municion: 1, desc: '10 MOSQUITOS VUELAN A LO LOCO Y CADA VEZ VAN MÁS A POR EL QUE TIENEN CERCA. CADA PICADURA QUITA 5.' },
  { id: 'trampa', nombre: 'TRAMPA DE OSOS', tipo: 'objetivo', municion: 2, desc: 'PONLA DONDE QUIERAS, PERO NO ENCIMA DE NADIE. AL QUE LA PISA LE QUITA 20 Y NO SE PUEDE MOVER EN 2 TURNOS.' },
  { id: 'avispero', nombre: 'AVISPERO', tipo: 'objetivo', municion: 1, desc: 'SE QUEDA DONDE LO PONGAS. AL QUE SE MUEVA CERCA LE SALEN AVISPAS. SOLO SE QUITA SI ALGUIEN LO REVIENTA.' },
  { id: 'planta', nombre: 'PLANTA CARNÍVORA', tipo: 'objetivo', municion: 1, desc: 'SE PLANTA DONDE QUIERAS Y CRECE CADA TURNO. MUERDE A TODO EL QUE ALCANZA.' },
  { id: 'kinton', nombre: 'NÚVOL KINTON', tipo: 'usa', municion: 1, desc: 'UNA NUBE AMARILLA TE LLEVA A CUALQUIER SITIO. DISPARA PARA QUEDARTE: LA NUBE SE VUELVE SUELO.' },
  { id: 'perforadora', nombre: 'MÁQUINA PERFORADORA', tipo: 'apunta', municion: 1, desc: 'SALE RECTA HACIA DONDE APUNTAS Y PERFORA TODO HASTA QUE CAE AL AGUA O SE PIERDE.' },
  { id: 'amunt', nombre: '¡AMUNT!', tipo: 'objetivo', municion: 1, desc: 'EL RATPENAT BAJA DONDE DIGAS Y MANDA A TODOS LOS DE CERCA PARA ARRIBA. ¡AMUNT VALÈNCIA!' },
];
for (const a of FIERAS) { ARMAS.push(a); ARMA[a.id] = a; SPEC_IMG[a.id] = { t: 26 }; }
SPEC_IMG.ronda = { t: 26 };

const RONDA_LICORES = ['jagger', 'cazalla', 'toxico', 'nada'];
const RONDA_DURA = 300;      // 5 segundos cambiando
const DRAGON_R = 300;        // el masclet de 20 pavos hace un agujero de 210: el bocado se lleva el doble de tierra
const PLANTA_MAX = 220, PLANTA_CRECE = 30;
const TRAMPA_TURNOS = 2;     // turnos suyos que se pasa sin poder moverse
const AMUNT_R = 120;
const KINTON_W = 96;

// el más cercano a un punto (el centro del cuerpo), con distancia
function masCercano(x, y, salvo = null) {
  let mejor = null, md = Infinity;
  for (const v of J.cucs) { if (v === salvo || !vivo(v) || v.invisible) continue; const d = Math.hypot(v.x - x, v.y - ALTO_CUC / 2 - y); if (d < md) { md = d; mejor = v; } }
  return [mejor, md];
}
// pinta una imagen de IA mirando a la derecha (o a la izquierda con dir -1), centrada, con w de ancho
function pintaFiera(id, w, abajo = false) {
  const im = imagenArma(id); if (!im) return false;
  const h = im.naturalHeight * w / im.naturalWidth;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(im, -w / 2, abajo ? -h : -h / 2, w, h);
  return true;
}
function dibujoNada() {
  RR(-5, -8, 10, 14, '#1a0f1f'); RR(-4, -7, 8, 12, '#e8f4f8'); RR(-4, -7, 2, 12, '#ffffff');
  g.strokeStyle = '#ff3a3a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-8, -9); g.lineTo(8, 7); g.moveTo(8, -9); g.lineTo(-8, 7); g.stroke();
}
function lienzoNube() {
  const im = imagenArma('kinton'), c = document.createElement('canvas'), w = KINTON_W;
  if (im) {
    const h = Math.round(im.naturalHeight * w / im.naturalWidth); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(im, 0, 0, w, h);
  } else {
    c.width = w; c.height = 30; const x = c.getContext('2d');
    x.fillStyle = '#1a0f1f'; for (const [cx, r] of [[20, 13], [44, 15], [70, 13]]) { x.beginPath(); x.arc(cx, 16, r + 1, 0, 7); x.fill(); }
    x.fillStyle = '#ffd23f'; for (const [cx, r] of [[20, 13], [44, 15], [70, 13]]) { x.beginPath(); x.arc(cx, 16, r, 0, 7); x.fill(); }
  }
  return c;
}

Object.assign(ESP, {
  ronda(c) {
    const quienes = J.cucs.filter(o => vivo(o) && !o.invisible).map(o => ({ c: o, i: Math.floor(rnd(0, 4)), sig: 0 }));
    J.obj.push({ tipo: 'ronda', t: 0, quienes, activo: true });
    titulo('¡RONDA LOCA!', '#ffd23f', 4, 90);
    tono(500, 1000, 0.3, 'square', 0.06);
    return 'espera';
  },
  dragon(c, k) {
    if (k.y < AGUA_Y - 200) { aviso('PONLO ABAJO, EN EL MAR'); return null; }
    // sale del agua más cercana al sitio elegido (si la isla llega a los bordes, por fuera del mapa)
    let x0 = null;
    for (let d = 0; d <= MW + 60 && x0 === null; d += 4) for (const x of [k.x - d, k.x + d]) if (!Terreno.solido(x, AGUA_Y - 4) && !Terreno.solido(x, AGUA_Y + 12)) { x0 = clamp(x, -60, MW + 60); break; }
    if (x0 === null) { aviso('NO HAY MAR'); return null; }
    // y va a por la tierra más cercana
    const y0 = AGUA_Y - 10;
    let mx = 0, my = 0, md = Infinity;
    for (let y = 0; y < AGUA_Y - 40; y += 8) for (let x = 4; x < MW; x += 8) {   // solo tierra por encima del mar
      if (!Terreno.solido(x, y)) continue;
      const d = Math.hypot(x - x0, y - y0); if (d < md) { md = d; mx = x; my = y; }
    }
    if (md === Infinity) { aviso('NO HAY TIERRA QUE COMER'); return null; }
    // muerde un poco hacia dentro, para llevarse un buen trozo
    const ux = (mx - x0) / (md || 1), uy = (my - y0) / (md || 1);
    J.obj.push({ tipo: 'dragon', fase: 'sale', x: x0, y: AGUA_Y + 80, x0, tx: mx + ux * 90, ty: my + uy * 90, vx: 0, vy: -3, t: 0, activo: true, camara: true });
    titulo('¡DRAGÓN MARINO!', '#3ad0a0', 4, 90);
    tono(80, 50, 1.2, 'sawtooth', 0.12); chapuzon(x0, 60);
    return 'retirada';
  },
  mosquitos(c) {
    for (let k = 0; k < 10; k++) J.obj.push({ tipo: 'mosquito', x: c.x + c.dir * 12, y: c.y - 40, vx: rnd(-2, 2), vy: rnd(-2, 0.5), t: -k * 3, dueño: c, activo: true, camara: k === 0 });
    rotulo('¡BZZZZZ!', c.x, c.y - ALTO_CUC - 24, { tam: 1.5, col: '#e0e0a0', vida: 60 });
    c.accion = { pose: 'punyo0', t: 14 };
    return 'retirada';
  },
  trampa(c, k) {
    const ys = Terreno.sueloBajo(k.x, k.y);
    if (ys >= AGUA_Y - 4) { aviso('TIENE QUE SER ENCIMA DEL SUELO'); return null; }
    if (J.cucs.some(o => vivo(o) && Math.abs(o.x - k.x) < 18 && ys > o.y - ALTO_CUC - 10 && ys < o.y + 12)) { aviso('ENCIMA DE NADIE, AL LADO SÍ'); return null; }
    J.obj.push({ tipo: 'trampa', x: k.x, y: Math.min(k.y, ys - 6), vx: 0, vy: 0, r: 5, t: 0, activo: true });
    chasquido(0.1, 0.2, 2000);
    return 'retirada';
  },
  avispero(c, k) {
    if (Terreno.solido(k.x, k.y)) { aviso('AHÍ DENTRO NO CABE'); return null; }
    // si hay techo cerca se queda colgado de él; si no, cae al suelo
    let techo;
    for (let d = 0; d < 90; d += 2) if (Terreno.solido(k.x, k.y - d)) { techo = k.y - d; break; }
    J.obj.push({ tipo: 'avispero', x: k.x, y: techo !== undefined ? techo + 30 : k.y, techo, cae: techo === undefined, vx: 0, vy: 0, r: 9, t: 0, ultimo: new Map(), enfado: new Map() });
    rotulo('¡CUIDADO!', k.x, k.y - 30, { tam: 1.5, col: '#ffd23f', vida: 60 });
    return 'retirada';
  },
  planta(c, k) {
    const ys = Terreno.sueloBajo(k.x, k.y);
    if (ys >= AGUA_Y - 4) { aviso('TIENE QUE SER ENCIMA DEL SUELO'); return null; }
    J.obj.push({ tipo: 'planta', x: k.x, y: ys, alto: 10, crece: 40, turno: J.turnos || 0, mordidos: new Map(), t: 0, dueño: c, mira: c.dir, bocado: null });
    rotulo('¡A CRECER!', k.x, ys - 40, { tam: 1.5, col: '#7aff6a', vida: 60 });
    for (let i = 0; i < 10; i++) particula({ tipo: 'tierra', x: k.x, y: ys, vx: rnd(-1.5, 1.5), vy: rnd(-2.5, -0.5), g: G, r: 1.5, col: Terreno.esc.capas.tierra[0], vida: 30 });
    return 'retirada';
  },
  kinton(c) {
    J.obj.push({ tipo: 'kinton', control: true, cuc: c, x: c.x, y: c.y, vx: 0, vy: 0, t: 0, activo: true, camara: true });
    c.congelado = true; c.vx = c.vy = 0; c.estado = 'suelo';
    rotulo('¡KINTON!', c.x, c.y - ALTO_CUC - 24, { tam: 2, col: '#ffd23f', vida: 60 });
    tono(400, 1200, 0.4, 'sine', 0.06);
    return 'carro';   // se pilota como el dron
  },
  perforadora(c, f, hx, hy, dx, dy) {
    J.obj.push({ tipo: 'perforadora', x: c.x + dx * 22, y: c.y - 30 + dy * 22, dx, dy, t: 0, dueño: c, pillados: new Set(), activo: true, camara: true });
    c.accion = null; tono(120, 160, 0.5, 'sawtooth', 0.06);
    return 'retirada';
  },
  amunt(c, k) {
    const dir = c.dir;
    J.obj.push({ tipo: 'ratpenat', x: k.x - dir * 520, y: Math.min(k.y, J.cam.y) - 420, tx: k.x, ty: k.y, dir, t: 0, activo: true, camara: true });
    titulo('¡AMUNT VALÈNCIA!', '#ff8a1c', 4, 100);
    for (let i = 0; i < 6; i++) tono(392 + (i % 2) * 131, 392 + (i % 2) * 131, 0.12, 'square', 0.05, AC ? AC.currentTime + i * 0.16 : null);
    return 'retirada';
  },
});

Object.assign(OBJETOS, {
  ronda: {   // encima de cada uno un chupito que va cambiando; a los 5 segundos el que queda le cae en la cabeza
    paso(o) {
      o.t++;
      if (o.t < RONDA_DURA) {
        for (const q of o.quienes) if (o.t >= q.sig) {
          q.i = (q.i + 1 + Math.floor(rnd(0, 3))) % 4;
          q.sig = o.t + 3 + Math.floor(16 * (o.t / RONDA_DURA) ** 2);   // cada vez más despacio, como una ruleta
        }
        if (o.t % 5 === 0) tono(700 + (o.t % 20) * 20, 700, 0.03, 'square', 0.03);
        return;
      }
      if (o.t === RONDA_DURA) {
        for (const q of o.quienes) {
          const p = q.c, licor = RONDA_LICORES[q.i]; if (!vivo(p)) continue;
          if (licor === 'nada') { rotulo('¡NADA!', p.x, p.y - ALTO_CUC - 40, { tam: 1.5, col: '#c0c0d0', vida: 70 }); habla(p, pick(['¡ME HE LIBRADO!', '¿Y LO MÍO?', '¡QUÉ SUERTE!'])); continue; }
          J.obj.push({ tipo: 'chupito', licor, x: p.x, y: p.y - ALTO_CUC - 70, vx: 0, vy: 0.5, r: 3, t: 20, rot: 0, dueño: null, activo: true });
        }
        tono(1200, 600, 0.3, 'square', 0.06);
      }
      if (o.t > RONDA_DURA + 20) o.muerto = true;
    },
    dibuja(o) {
      if (o.t >= RONDA_DURA) return;
      for (const q of o.quienes) {
        const p = q.c; if (!vivo(p)) continue;
        const id = RONDA_LICORES[q.i];
        // por encima del nombre y la vida, bien grande
        enMundo(p.x, p.y - ALTO_CUC - 70, () => {
          elipse(0, 0, 21, 21, 'rgba(12,8,22,.8)');
          g.strokeStyle = '#ffd23f'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 21, 0, 7); g.stroke();
          if (id === 'nada') { g.save(); g.scale(1.4, 1.4); dibujoNada(); g.restore(); }
          else if (!pintaImg(id, 30)) { g.save(); g.scale(2.6, 2.6); dibujoChupito(id); g.restore(); }
        });
      }
    },
  },
  dragon: {   // sale del agua, va en arco hasta la tierra más cercana, le pega un bocado y se vuelve al agua
    paso(o) {
      o.t++;
      const px = o.x, py = o.y;
      if (o.fase === 'sale') {
        o.y -= 3;
        if (o.t % 3 === 0) particula({ tipo: 'gota', x: o.x + rnd(-30, 30), y: AGUA_Y, vx: rnd(-2, 2), vy: rnd(-5, -2), g: G, r: rnd(1.5, 3), vida: 40, col: pick(['#bfefff', '#8fd8f0', '#ffffff']) });
        if (o.y < AGUA_Y - 60) { o.fase = 'va'; o.t = 0; o.ax = o.x; o.ay = o.y; o.d = Math.max(120, Math.hypot(o.tx - o.x, o.ty - o.y)); }
      } else if (o.fase === 'va') {
        // en arco: sube por encima de la recta y cae sobre el bocado
        const k = Math.min(1, o.t / (o.d / 7)), cx = (o.ax + o.tx) / 2, cy = Math.min(o.ay, o.ty) - 120 - o.d * 0.25;
        o.x = (1 - k) ** 2 * o.ax + 2 * (1 - k) * k * cx + k * k * o.tx;
        o.y = (1 - k) ** 2 * o.ay + 2 * (1 - k) * k * cy + k * k * o.ty;
        if (o.t % 12 === 0) tono(90, 70, 0.2, 'sawtooth', 0.06);
        if (k >= 1) { this.muerde(o); o.fase = 'vuelve'; o.t = 0; o.ax = o.x; o.ay = o.y; }
      } else {
        // se tira de cabeza al agua
        const k = Math.min(1, o.t / 60), tx = o.x0, ty = AGUA_Y + 120;
        o.x = lerp(o.ax, tx, k); o.y = o.ay + (ty - o.ay) * k * k - Math.sin(k * Math.PI) * 80;
        if (o.y > AGUA_Y && !o.chof) { o.chof = true; chapuzon(o.x, 60); }
        if (k >= 1) { o.muerto = true; return; }
      }
      if (o.x !== px || o.y !== py) { o.vx = o.x - px; o.vy = o.y - py; }
    },
    muerde(o) {
      const x = o.tx, y = o.ty;
      Terreno.agujero(x, y, DRAGON_R, false);
      J.temblor = Math.max(J.temblor, 45); J.foco = { x, y, t: J.t };
      rotulo('¡ÑAAAAM!', x, y - 80, { tam: 3, grad: DEGRADADO.fuego, vida: 80, sube: 0.6 });
      SONIDO.boom(); chasquido(0.5, 0.6, 600);
      for (const c of J.cucs) {
        if (!vivo(c)) continue;
        const d = Math.hypot(c.x - x, c.y - ALTO_CUC / 2 - y), alcance = DRAGON_R + ALTO_CUC * 0.5;
        if (d > alcance) continue;
        const f = 1 - d / alcance;
        daña(c, Math.round(90 * (0.4 + 0.6 * f)));
        const nx = (c.x - x) / (d || 1), ny = (c.y - ALTO_CUC / 2 - y) / (d || 1);
        empuja(c, nx * (3 + 6 * f), ny * (3 + 6 * f) - 3);
      }
      const col = Terreno.esc.capas.tierra[0];
      for (let i = 0; i < 90; i++) { const a = rnd(0, 6.28), v = rnd(2, 8), r = rnd(0, DRAGON_R * 0.8); particula({ tipo: 'tierra', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, g: G, r: rnd(1.5, 3.5), vida: rnd(50, 90), col: pick([col, Terreno.esc.capas.tierra[1], Terreno.esc.capas.piedra[0]]) }); }
      for (const c of J.cucs) if (c.estado === 'suelo' && !pisa(c.x, c.y)) c.estado = 'aire';
      for (const ob of J.obj) if (ob.fisica || ob.tipo === 'trampa' || ob.tipo === 'avispero') ob.suelo = false;
    },
    dibuja(o) {
      const ang = Math.atan2(o.vy || -1, Math.abs(o.vx) || 0.001) * 0.5, dir = (o.vx || (o.tx - o.x0)) >= 0 ? 1 : -1;
      enMundo(o.x, o.y, () => {
        // en la imagen la cabeza está arriba a la derecha: se mueve para que el punto sea la boca
        const im = imagenArma('dragon_spr');
        if (im) { const w = 230, h = im.naturalHeight * w / im.naturalWidth; g.translate(-0.36 * w, 0.3 * h); pintaFiera('dragon_spr', w); return; }
        elipse(-40, 10, 70, 18, '#1a5a3a'); elipse(30, 0, 34, 22, '#2a8a5a');
        g.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(40 + i * 6, -4); g.lineTo(43 + i * 6, 6); g.lineTo(46 + i * 6, -4); g.fill(); }
        RR(28, -12, 5, 5, '#ffe040');
      }, ang, dir);
    },
  },
  mosquito: {   // al principio a lo loco; cada vez más a por el que tienen más cerca
    paso(o) {
      o.t++; if (o.t < 0) return;
      const caza = clamp((o.t - 40) / 360, 0, 1);
      let obj = null, md = Infinity;
      for (const v of J.cucs) {
        if (!vivo(v) || v.invisible || (v === o.dueño && o.t < 150)) continue;
        const d = Math.hypot(v.x - o.x, v.y - ALTO_CUC / 2 - o.y); if (d < md) { md = d; obj = v; }
      }
      const loco = 0.6 * (1 - caza * 0.7);
      o.vx += rnd(-loco, loco); o.vy += rnd(-loco, loco);
      if (obj) { o.vx += (obj.x - o.x) / (md || 1) * 0.3 * caza; o.vy += (obj.y - ALTO_CUC / 2 - o.y) / (md || 1) * 0.3 * caza; }
      const vmax = 1.6 + caza * 1.3, v = Math.hypot(o.vx, o.vy); if (v > vmax) { o.vx *= vmax / v; o.vy *= vmax / v; }
      o.x += o.vx; o.y += o.vy;
      if (Terreno.solido(o.x, o.y)) { o.x -= o.vx; o.y -= o.vy; o.vx *= -1; o.vy *= -1; }
      if (o.y > AGUA_Y - 10) o.vy = -Math.abs(o.vy) - 0.3;
      if (o.x < 10 || o.x > MW - 10) o.vx = -o.vx;
      if (obj && md < 14) {
        daña(obj, 5); rotulo('¡PIC!', obj.x, obj.y - ALTO_CUC - 20, { tam: 1.5, col: '#ff6060', vida: 40 });
        if (Math.random() < 0.4) habla(obj, pick(['¡MALDITO MOSQUITO!', '¡QUÉ PICOR!', '¡FUERA, BICHO!']));
        tono(2400, 1800, 0.05, 'square', 0.03); o.muerto = true; return;
      }
      if (o.t % 7 === 0 && Math.random() < 0.3) tono(rnd(600, 700), rnd(600, 700), 0.08, 'sawtooth', 0.01);
      if (o.t > 900) o.muerto = true;
    },
    dibuja(o) {
      if (o.t < 0) return;
      enMundo(o.x, o.y, () => {
        g.scale(1, o.t % 4 < 2 ? 1 : 0.85);
        if (pintaFiera('mosquitos', 14)) return;
        elipse(0, 0, 3, 1.5, '#2a2a30'); g.globalAlpha *= 0.6; elipse(-1, -3, 2.5, 1.5, '#e0f0ff'); elipse(1, -3, 2.5, 1.5, '#e0f0ff'); g.globalAlpha /= 0.6;
      }, 0, o.vx >= 0 ? 1 : -1);
    },
  },
  avispa: {   // sale del avispero a por quien se ha movido cerca, le pica y se va
    paso(o) {
      o.t++; if (o.t < 0) return;
      const v = o.obj;
      if (v && vivo(v) && !v.invisible && !o.picado) {
        const dx = v.x - o.x, dy = v.y - ALTO_CUC / 2 - o.y, d = Math.hypot(dx, dy) || 1;
        o.vx += dx / d * 0.45 + rnd(-0.3, 0.3); o.vy += dy / d * 0.45 + rnd(-0.3, 0.3);
        const s = Math.hypot(o.vx, o.vy); if (s > 3.4) { o.vx *= 3.4 / s; o.vy *= 3.4 / s; }
        if (d < 12) {
          o.picado = true; daña(v, 5);
          rotulo('¡PIC!', v.x, v.y - ALTO_CUC - 20, { tam: 1.5, col: '#ffd23f', vida: 40 });
          if (Math.random() < 0.5) habla(v, pick(['¡AVISPAS!', '¡AY, AY, AY!', '¡CORRED!']));
          tono(1800, 1200, 0.06, 'square', 0.04);
        }
      } else { o.vy -= 0.08; o.vx += rnd(-0.3, 0.3); o.vx *= 0.97; o.vy = Math.max(o.vy, -3); if (!o.vete) o.vete = o.t; if (o.t - o.vete > 150) o.muerto = true; }
      o.x += o.vx; o.y += o.vy;
      if (o.t % 6 === 0 && Math.random() < 0.4) tono(rnd(300, 380), rnd(300, 380), 0.06, 'sawtooth', 0.015);
      if (o.t > 600 || o.y < -200) o.muerto = true;
    },
    dibuja(o) {
      if (o.t < 0) return;
      enMundo(o.x, o.y, () => { g.scale(1, o.t % 4 < 2 ? 1 : 0.85); if (!pintaFiera('avispa', 13)) { elipse(0, 0, 4, 2.4, '#1a0f1f'); elipse(0, 0, 3.2, 1.8, '#ffd23f'); RR(-1, -2, 1.5, 4, '#1a0f1f'); } }, 0, o.vx >= 0 ? 1 : -1);
    },
  },
  avispero: {
    paso(o) {
      o.t++;
      if (o.cae) { fisicaObjeto(o, 0.2, 0.6); if (o.y > AGUA_Y) { chapuzon(o.x, 10); o.muerto = true; return; } if (o.suelo) o.cae = false; }
      else if (o.techo !== undefined && !Terreno.solido(o.x, o.techo) && !Terreno.solido(o.x, o.techo - 2)) { o.techo = undefined; o.cae = true; o.suelo = false; }   // le han quitado el techo
      else if (o.techo === undefined && !Terreno.chocaCirculo(o.x, o.y + 2, o.r)) { o.cae = true; o.suelo = false; }   // le han quitado el suelo
      if (o.t < 90) return;
      // al que se mueva cerca le salen avispas (a cada uno, como mucho cada 6 segundos)
      for (const v of J.cucs) {
        if (!vivo(v) || v.invisible) continue;
        const u = o.ultimo.get(v); o.ultimo.set(v, [v.x, v.y]);
        if (!u || Math.abs(v.x - u[0]) + Math.abs(v.y - u[1]) < 0.4) continue;
        if (Math.hypot(v.x - o.x, v.y - ALTO_CUC / 2 - o.y) > 110 || (o.enfado.get(v) ?? -1e9) > J.t) continue;
        o.enfado.set(v, J.t + 360);
        for (let k = 0; k < 3; k++) J.obj.push({ tipo: 'avispa', x: o.x, y: o.y + 8, vx: rnd(-2, 2), vy: rnd(0.5, 2), obj: v, t: -k * 8, activo: true });
        rotulo('¡BZZZ!', o.x, o.y - 24, { tam: 1.5, col: '#ffd23f', vida: 40 });
        tono(300, 360, 0.4, 'sawtooth', 0.04);
      }
    },
    explosion(o) {   // reventado: las avispas se van
      o.muerto = true;
      rotulo('¡AVISPERO ROTO!', o.x, o.y - 30, { tam: 1.5, col: '#ffd23f', vida: 60 });
      for (let i = 0; i < 16; i++) particula({ tipo: 'tierra', x: o.x, y: o.y, vx: rnd(-3, 3), vy: rnd(-4, -1), g: G, r: rnd(1.5, 3), col: pick(['#b8b0a0', '#8a8478', '#d8d0c0']), vida: 60 });
      for (let k = 0; k < 4; k++) J.obj.push({ tipo: 'avispa', x: o.x, y: o.y, vx: rnd(-3, 3), vy: rnd(-3, 0), obj: null, t: 0, activo: true });
    },
    dibuja(o) {
      if (o.techo !== undefined) { const [x, y0] = aPantalla(o.x, o.techo), [, y1] = aPantalla(o.x, o.y - 12); g.strokeStyle = '#4a3a2a'; g.lineWidth = Math.max(1, Z()); g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); }
      enMundo(o.x, o.y + (o.techo === undefined ? o.r : 0), () => {
        if (pintaFiera('avispero', 30, o.techo === undefined)) return;
        elipse(0, -12, 11, 13, '#1a0f1f'); elipse(0, -12, 10, 12, '#b8b0a0'); elipse(0, -4, 3, 2.5, '#2a2018');
      }, Math.sin(J.t / 30) * 0.04);
    },
  },
  planta: {   // crece cada turno; muerde (una vez por turno) a todo el que alcanza
    paso(o) {
      o.t++;
      if (!Terreno.solido(o.x, o.y + 1) && !Terreno.solido(o.x, o.y + 4)) { o.y += 3; if (o.y > AGUA_Y) { chapuzon(o.x, 20); o.muerto = true; return; } }
      if ((J.turnos || 0) !== o.turno) {
        o.turno = J.turnos; o.crece = Math.min(PLANTA_MAX, o.crece + PLANTA_CRECE);
        if (o.crece < PLANTA_MAX) rotulo('¡CRECE!', o.x, o.y - o.crece - 30, { col: '#7aff6a', vida: 50 });
      }
      o.alto += (o.crece - o.alto) * 0.04;
      if (o.bocado) {
        const b = o.bocado; b.t++;
        if (b.t === 12 && vivo(b.c)) {
          const v = b.c; daña(v, 15); empuja(v, Math.sign(v.x - o.x || 1) * 2.5, -3);
          rotulo('¡ÑAM!', v.x, v.y - ALTO_CUC - 20, { tam: 2, col: '#7aff6a', vida: 50 });
          habla(v, pick(['¡ME COME!', '¡SUELTA, HIERBAJO!', '¡QUE NO SOY ABONO!']));
          chasquido(0.12, 0.3, 1200);
        }
        if (b.t > 32) o.bocado = null;
        return;
      }
      if (o.t % 4) return;
      const hx = o.x, hy = o.y - o.alto, alcance = o.alto * 0.7 + 30;
      for (const v of J.cucs) {
        if (!vivo(v) || v.invisible || (o.mordidos.get(v) ?? -1) === J.turnos || (o.t < 60 && v === o.dueño)) continue;
        if (Math.hypot(v.x - hx, v.y - ALTO_CUC / 2 - hy) < alcance) {
          o.mordidos.set(v, J.turnos); o.bocado = { c: v, t: 0 }; o.mira = v.x >= o.x ? 1 : -1;
          tono(200, 120, 0.15, 'sawtooth', 0.06); break;
        }
      }
    },
    cabeza(o) {
      // en reposo arriba balanceándose; al morder se estira hasta el que muerde
      let hx = o.x + Math.sin(o.t / 40) * o.alto * 0.08, hy = o.y - o.alto;
      if (o.bocado) {
        const b = o.bocado, k = b.t < 12 ? b.t / 12 : Math.max(0, 1 - (b.t - 12) / 20), v = b.c;
        hx = lerp(hx, v.x - Math.sign(v.x - o.x || 1) * 8, k); hy = lerp(hy, v.y - ALTO_CUC * 0.6, k);
      }
      return [hx, hy];
    },
    explosion(o) {   // cada explosión cerca la deja más pequeña; si se queda en nada, arrancada
      o.crece -= 70; o.alto = Math.min(o.alto, Math.max(0, o.crece));
      for (let i = 0; i < 12; i++) particula({ tipo: 'tierra', x: o.x, y: o.y - o.alto / 2, vx: rnd(-3, 3), vy: rnd(-4, -1), g: G, r: rnd(1.5, 3), col: pick(['#3aa040', '#7ad04a', '#1a6a2a']), vida: 50 });
      if (o.crece < 20) { o.muerto = true; rotulo('¡ARRANCADA!', o.x, o.y - 40, { tam: 1.5, col: '#7aff6a', vida: 60 }); }
    },
    dibuja(o) {
      const [hx, hy] = this.cabeza(o), [bx, by] = aPantalla(o.x, o.y), [sx, sy] = aPantalla(hx, hy), z = Z();
      const [cx, cy] = aPantalla((o.x + hx) / 2 - o.mira * o.alto * 0.12, (o.y + hy) / 2);
      g.lineCap = 'round';
      for (const [w, c] of [[7, '#0e3a14'], [4.5, '#3aa040'], [1.5, '#7ad04a']]) { g.strokeStyle = c; g.lineWidth = Math.max(1, w * z); g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(cx, cy, sx, sy); g.stroke(); }
      g.lineCap = 'butt';
      // hojas en la base
      enMundo(o.x, o.y, () => { elipse(-9, -3, 10, 3.5, '#1a6a2a', -0.4); elipse(9, -3, 10, 3.5, '#1a6a2a', 0.4); elipse(-8, -3.5, 8, 2, '#3aa040', -0.4); elipse(8, -3.5, 8, 2, '#3aa040', 0.4); });
      const t = 26 + Math.min(1, o.alto / PLANTA_MAX) * 14, abre = o.bocado ? Math.abs(Math.sin(o.bocado.t / 4)) * 0.25 : 0;
      enMundo(hx, hy, () => {
        if (pintaFiera('planta_cabeza', t)) return;
        elipse(0, 0, t / 2, t / 2.6, '#1a0f1f'); elipse(0, 0, t / 2 - 1, t / 2.6 - 1, '#d03030'); elipse(2, 0, t / 3, t / 8, '#5a0a0a');
      }, -abre, o.mira);
    },
  },
  kinton: {   // la nube amarilla: se pilota con las flechas; al disparar se queda y se vuelve suelo
    paso(o) {
      o.t++;
      const c = o.cuc;
      if (!vivo(c)) { c.congelado = false; o.muerto = true; return; }
      const a = 0.22;
      if (Entrada.tiene('izq')) { o.vx -= a; c.dir = -1; }
      if (Entrada.tiene('der')) { o.vx += a; c.dir = 1; }
      if (Entrada.tiene('arr') || Entrada.tiene('salto')) o.vy -= a;
      if (Entrada.tiene('aba')) o.vy += a;
      o.vx = clamp(o.vx * 0.94, -4, 4); o.vy = clamp(o.vy * 0.94, -3.5, 3.5);
      o.x = clamp(o.x + o.vx, 40, MW - 40); o.y = clamp(o.y + o.vy, 90, AGUA_Y - 30);
      c.x = o.x; c.y = o.y; c.estado = 'suelo';
      if (o.t % 3 === 0) particula({ tipo: 'chispa', x: o.x + rnd(-40, 40), y: o.y + rnd(4, 20), vx: -o.vx * 0.3, vy: rnd(0, 0.5), r: rnd(1, 2), vida: 25, col: pick(['#fff6a0', '#ffd23f', '#ffffff']) });
      if ((Entrada.pulsa('fuego') && o.t > 15) || o.t > 1500) {
        if (chocaCuerpo(c.x, c.y - 6)) {
          if (o.t > 1500) { o.y -= 3; return; }   // se acaba el tiempo dentro del suelo: sube hasta que quepa
          aviso('AHÍ NO CABE'); return;
        }
        const cv = lienzoNube();
        Terreno.pega(cv, Math.round(o.x), Math.round(o.y - 4 + cv.height / 2), 0);
        c.congelado = false; c.estado = 'suelo'; c.vx = c.vy = 0; asienta(c);
        rotulo('¡AQUÍ ME QUEDO!', c.x, c.y - ALTO_CUC - 24, { tam: 1.5, col: '#ffd23f', vida: 60 });
        tono(800, 400, 0.3, 'sine', 0.06);
        o.muerto = true;
      }
    },
    dibuja(o) {
      const im = imagenArma('kinton'), h = im ? im.naturalHeight * KINTON_W / im.naturalWidth : 30;
      enMundo(o.x, o.y - 4 + h / 2 + Math.sin(o.t / 10) * 1.5, () => {
        if (pintaFiera('kinton', KINTON_W)) return;
        for (const [x, r] of [[-26, 13], [0, 15], [26, 13]]) elipse(x, 0, r + 1, r * 0.8 + 1, '#1a0f1f');
        for (const [x, r] of [[-26, 13], [0, 15], [26, 13]]) elipse(x, 0, r, r * 0.8, '#ffd23f');
      });
    },
  },
  perforadora: {   // recta para siempre, abriendo túnel, hasta que cae al agua o se sale del mapa
    paso(o) {
      o.t++;
      const v = 3; o.x += o.dx * v; o.y += o.dy * v;
      if (o.t % 3 === 0) {
        Terreno.agujero(o.x + o.dx * 10, o.y + o.dy * 10, 22, false);
        particula({ tipo: 'tierra', x: o.x + o.dx * 20, y: o.y + o.dy * 20, vx: rnd(-2, 2), vy: rnd(-3, -1), g: G, r: 1.8, col: Terreno.esc.capas.tierra[0], vida: 40 });
        if (o.t % 9 === 0) tono(110, 130, 0.08, 'sawtooth', 0.04);
      }
      J.temblor = Math.max(J.temblor, 0.8);
      for (const c of J.cucs) {
        if (!vivo(c) || c.invisible || o.pillados.has(c) || (c === o.dueño && o.t < 30)) continue;
        if (Math.hypot(c.x - o.x, c.y - ALTO_CUC / 2 - o.y) > 28) continue;
        o.pillados.add(c); daña(c, 20); empuja(c, o.dx * 3, -4);
        rotulo('¡RRRRRR!', c.x, c.y - ALTO_CUC - 20, { tam: 1.5, col: '#ffd23f', vida: 50 });
      }
      if (o.y > AGUA_Y) { chapuzon(o.x, 24); rotulo('¡GLUB!', o.x, AGUA_Y - 40, { tam: 1.5, col: '#bfefff', vida: 50 }); o.muerto = true; return; }
      if (o.x < -80 || o.x > MW + 80 || o.y < -300 || o.t > 3000) o.muerto = true;
    },
    dibuja(o) {
      enMundo(o.x + rnd(-0.6, 0.6), o.y + rnd(-0.6, 0.6), () => {
        if (pintaFiera('perforadora', 46)) return;
        RR(-18, -9, 26, 18, '#1a0f1f'); RR(-17, -8, 24, 16, '#ffc020'); g.fillStyle = '#9aa0b0'; g.beginPath(); g.moveTo(7, -9); g.lineTo(24, 0); g.lineTo(7, 9); g.fill();
      }, Math.atan2(o.dy, Math.abs(o.dx)), o.dx >= 0 ? 1 : -1);
    },
  },
  trampa: {   // cae al suelo y espera; al que la pisa le pilla el pie
    paso(o) {
      o.t++;
      if (o.cerrada) {
        const v = o.presa;
        const suelta = (txt) => { v.atrapado = null; o.muerto = true; if (txt) rotulo(txt, v.x, v.y - ALTO_CUC - 24, { tam: 1.5, col: '#ffffff', vida: 60 }); chasquido(0.08, 0.2, 1500); };
        // solo se suelta si un golpe lo manda volando (o si se lo lleva el ovni, la grúa...)
        if (!vivo(v) || v.estado === 'volando' || v.congelado || v.estado === 'cuerda') { suelta(vivo(v) ? '¡SE SUELTA!' : null); return; }
        v.x = o.x; v.vx = 0; o.y = v.y - o.r;
        if (J.actual === v && J.fase === 'turno' && o.turnoVisto !== J.turnos) {
          o.turnoVisto = J.turnos; o.propios++;
          if (o.propios > TRAMPA_TURNOS) { suelta('¡LIBRE!'); return; }
          if (J.faseT < 3) aviso(`${v.p.nombre} TIENE EL PIE EN LA TRAMPA`);
        }
        return;
      }
      if (!o.suelo) { fisicaObjeto(o, 0.1, 0.5); if (o.y > AGUA_Y) { chapuzon(o.x, 8); o.muerto = true; return; } if (o.suelo) { o.activo = false; chasquido(0.05, 0.15, 2500); } return; }
      if (!Terreno.chocaCirculo(o.x, o.y + 2, o.r)) { o.suelo = false; return; }
      for (const v of J.cucs) {
        if (!vivo(v) || v.invisible || v.estado !== 'suelo' || v.atrapado || Math.abs(v.x - o.x) > 12 || v.y < o.y - 16 || v.y > o.y + o.r + 10) continue;
        o.cerrada = true; o.presa = v; o.propios = 0; o.turnoVisto = J.actual === v ? J.turnos : -1;
        v.atrapado = o; v.vx = 0; v.x = o.x; v.andando = false;
        daña(v, 20);
        rotulo('¡CLAC!', o.x, o.y - 30, { tam: 2, col: '#e0e0e8', vida: 50 });
        habla(v, pick(['¡MI PIE!', '¡AAAY, QUE ME HA PILLADO!', '¡QUIÉN HA PUESTO ESTO AQUÍ!']), true);
        chasquido(0.2, 0.5, 1500); tono(900, 300, 0.1, 'square', 0.08);
        break;
      }
    },
    dibuja(o) {
      enMundo(o.x, o.y + o.r + 1, () => {
        if (pintaFiera(o.cerrada ? 'trampa_cerrada' : 'trampa', o.cerrada ? 20 : 26, true)) return;
        RR(-11, -3, 22, 3, '#1a0f1f'); RR(-10, -2.5, 20, 2, '#9aa0b0');
        g.fillStyle = '#c8ccd8'; for (let i = -9; i < 10; i += 3) { g.beginPath(); g.moveTo(i, -3); g.lineTo(i + 1.5, o.cerrada ? -9 : -6); g.lineTo(i + 3, -3); g.fill(); }
      });
    },
  },
  ratpenat: {   // baja en picado y manda a todos los de cerca para arriba
    paso(o) {
      o.t++;
      if (!o.fet) {
        const dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy), v = Math.min(10, 3 + o.t * 0.12);
        o.vx = dx / (d || 1) * v;
        if (d < v + 2) { o.fet = 1; this.amunt(o); return; }
        o.x += dx / d * v; o.y += dy / d * v;
        if (o.t % 14 === 0) tono(220, 160, 0.06, 'triangle', 0.04);
      } else {
        o.fet++; o.x += o.dir * 5; o.y -= 5; o.vx = o.dir * 5;
        if (o.fet > 20) o.camara = false;
        if (o.fet > 120) o.muerto = true;
      }
    },
    amunt(o) {
      const x = o.tx, y = o.ty;
      rotulo('¡AMUNT!', x, y - 50, { tam: 3, col: '#ff8a1c', vida: 70, sube: 1 });
      for (let i = 0; i < 40; i++) particula({ tipo: 'chispa', x, y, vx: rnd(-4, 4), vy: rnd(-7, -1), g: 0.1, r: rnd(1.5, 3), vida: rnd(30, 60), col: pick(['#ff8a1c', '#ffffff', '#1a1a1a', '#ffd23f']) });
      chasquido(0.2, 0.4, 900); J.temblor = Math.max(J.temblor, 6);
      let n = 0;
      for (const c of J.cucs) {
        if (!vivo(c) || c.invisible || c.congelado) continue;
        const d = Math.hypot(c.x - x, c.y - ALTO_CUC / 2 - y); if (d > AMUNT_R) continue;
        daña(c, 8);
        // para arriba del todo: luego la caída hace el resto
        c.estado = 'aire'; c.y -= 3; c.vy = -15 * (0.75 + 0.25 * (1 - d / AMUNT_R)); c.vx = rnd(-0.8, 0.8);
        c.cima = undefined; c.voltereta = null; c.sinCaida = false; c.cuerda = null; n++;
      }
      if (!n) rotulo('NO HABÍA NADIE', x, y - 20, { col: '#c0c0d0', vida: 50 });
    },
    dibuja(o) {
      const aleteo = 0.65 + 0.35 * Math.abs(Math.sin(o.t / 3));
      enMundo(o.x, o.y, () => {
        g.scale(1, aleteo);
        if (pintaFiera('amunt', 46)) return;
        g.fillStyle = '#1a1a1a'; g.beginPath(); g.moveTo(-22, -4); g.quadraticCurveTo(-10, -14, 0, -2); g.quadraticCurveTo(10, -14, 22, -4); g.lineTo(0, 6); g.fill();
        RR(-3, -4, 2, 2, '#ffffff'); RR(1, -4, 2, 2, '#ffffff');
      }, 0, (o.vx || o.dir) >= 0 ? 1 : -1);
    },
  },
});

// ---------------------------------------------------------------------
//  Grupos del menú y orden de destrucción
// ---------------------------------------------------------------------
{
  const grupo = n => GRUPOS.find(gr => gr.nombre === n);
  grupo('SUPERDESTRUCTIVAS').ids = ['nitdelfoc', 'petardobomba', 'forca', 'caloret', 'ovni', 'dragon', 'ximobayo', 'dana'];
  grupo('LANZAR').ids.push('mosquitos');
  grupo('DESDE EL CIELO').ids.push('amunt');
  grupo('MOVERSE').ids.push('kinton');
  grupo('CONSTRUIR Y CAVAR').ids.push('perforadora');
  GRUPOS.splice(GRUPOS.indexOf(grupo('CONSTRUIR Y CAVAR')) + 1, 0, { nombre: 'TRAMPAS', ids: ['trampa', 'avispero', 'planta'] });
  Object.assign(DESTRUCCION, { mosquitos: 4.5, trampa: 3.5, avispero: 4, planta: 5, kinton: 3, perforadora: 4.5, amunt: 5.5, forca: 7.8, dragon: 9.2 });
  const orden = a => { const gi = GRUPOS.findIndex(gr => gr.nombre === grupoDe(a)), ii = GRUPOS[gi].ids.indexOf(a.id); return gi * 1000 + (ii < 0 ? 500 + ARMAS.indexOf(a) : (DESTRUCCION[a.id] ?? 5) * 20 + ii); };
  const ord = [...ARMAS].sort((a, b) => orden(a) - orden(b));
  ARMAS.length = 0; ARMAS.push(...ord);
}
