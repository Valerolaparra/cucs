'use strict';
// =====================================================================
//  2026-12-17: RICKINILLO. Sale Rick convertido en pepinillo al lado del que lo usa y se maneja
//  10 segundos: izquierda y derecha anda, saltar brinca, arriba y abajo apunta y disparar suelta un
//  rayo láser de los ojos (hasta 3). Cada rayo quita 30 y hace un agujero pequeño.
// =====================================================================
const RICK_TIEMPO = 10 * 60, RICK_RAYOS = 3, RICK_DAÑO = 30, RICK_ALCANCE = 650, RICK_R = 9, RICK_ALTO = 80, RICK_RAYO_R = 20;
{
  const a = { id: 'rickinillo', nombre: 'RICKINILLO', tipo: 'usa', municion: 1, desc: 'SALE RICK HECHO UN PEPINILLO Y LO MANEJAS 10 SEGUNDOS: CORRE, SALTA MUCHO (Y OTRA VEZ EN EL AIRE), TREPA POR LAS PAREDES Y DISPARA HASTA 3 RAYOS LÁSER. CADA RAYO QUITA 30.' };
  ARMAS.push(a); ARMA[a.id] = a; SPEC_IMG.rickinillo = { t: 30 };
}
const RICK_FRASES = ['¡SOY RICKINILLO!', '¡WUBBA LUBBA DUB DUB!', '¡PEPINILLO, MORTY!', '¡NADIE SE COME A RICKINILLO!'];
// de dónde sale el rayo: de los ojos, hacia donde mira
const ojosRick = o => [o.x + o.dir * 4, o.y + o.r - RICK_ALTO * 0.78];
const anguloRick = o => o.dir > 0 ? -o.ang : Math.PI + o.ang;

Object.assign(ESP, {
  rickinillo(c) {
    const dir = c.dir || 1;
    // al lado del que lo usa; si ahí hay pared, encima de él
    let x = clamp(c.x + dir * 26, 12, MW - 12), y = c.y - RICK_R - 2;
    if (Terreno.chocaCirculo(x, y, RICK_R)) { x = c.x; y = c.y - ALTO_CUC - RICK_R; }
    J.obj.push({ tipo: 'rickinillo', cuc: c, x, y, vx: dir * 1.5, vy: -4, r: RICK_R, dir, ang: 0.15, rayos: RICK_RAYOS, t: 0, activo: true, camara: true, control: true });
    rotulo(pick(RICK_FRASES), x, y - 60, { tam: 1.6, col: '#8be04e', vida: 90 });
    tono(300, 900, 0.3, 'square', 0.05); tono(900, 400, 0.25, 'sawtooth', 0.03);
    return 'carro';   // se maneja en la fase de control, como el dron
  },
});

Object.assign(OBJETOS, {
  rickinillo: {
    paso(o) {
      o.t++;
      const quedan = RICK_TIEMPO - o.t, manda = !o.fin;
      o.anda = false;
      if (manda) {
        const d = Entrada.tiene('izq') ? -1 : Entrada.tiene('der') ? 1 : 0;
        if (d) o.dir = d;
        if (Entrada.tiene('arr')) o.ang = Math.min(1.4, o.ang + 0.03);
        if (Entrada.tiene('aba')) o.ang = Math.max(-1.2, o.ang - 0.03);
        const salta = Entrada.pulsa('salto');
        if (o.trepa) {
          // pegado a la pared: hacia ella sube, si la suelta cae, y saltando se impulsa hacia el otro lado
          const pared = Terreno.chocaCirculo(o.x + o.dir * 3, o.y, o.r);
          if (salta) { o.trepa = false; o.dir = -o.dir; o.vx = o.dir * 4; o.vy = -9; o.doble = false; tono(400, 900, 0.12, 'square', 0.04); }
          else if (d !== o.dir) { o.trepa = false; o.suelo = false; o.vx = 0; o.vy = 0; }
          else if (!pared) { o.trepa = false; o.suelo = false; o.x += o.dir * 5; o.vx = o.dir * 1.5; o.vy = -2; }   // arriba del todo: se sube al borde
          else {
            // sube; si la pared se le echa encima (un saliente), se aparta un poco y sigue; si es un techo de verdad, se queda
            const sube = [0, 1, 2, 3].map(k => o.x - o.dir * k).find(x => !Terreno.chocaCirculo(x, o.y - 2.2, o.r));
            if (sube !== undefined) { o.x = sube; o.y -= 2.2; o.anda = true; o.paso = (o.paso || 0) + 1; if (o.paso % 10 === 0) tono(340, 300, 0.03, 'square', 0.02); }
          }
        } else if (o.suelo) {
          o.doble = false;
          if (d) {
            if (andaObjeto(o, 2.4)) { o.anda = true; o.paso = (o.paso || 0) + 1; if (o.paso % 12 === 0) tono(260, 200, 0.04, 'square', 0.02); }
            else { o.trepa = true; o.suelo = false; o.vx = o.vy = 0; }   // una pared: a trepar
          }
          if (salta) { o.suelo = false; o.vy = -10.5; o.vx = o.dir * 3.2; tono(300, 800, 0.14, 'square', 0.05); rotulo('¡HIIIIA!', o.x, o.y - RICK_ALTO - 10, { col: '#8be04e', vida: 30 }); }
        } else {
          // en el aire se le puede dirigir, saltar otra vez y agarrarse a una pared
          if (d) o.vx = clamp(o.vx + d * 0.25, -4, 4);
          if (salta && !o.doble) { o.doble = true; o.vy = -8.5; o.vx = (d || o.dir) * 3; tono(500, 1000, 0.12, 'square', 0.04); for (let k = 0; k < 6; k++) particula({ tipo: 'humo', x: o.x + rnd(-6, 6), y: o.y + o.r, vx: rnd(-1, 1), vy: rnd(0.2, 1), r: rnd(2, 3), vida: 20, col: 'rgba(255,255,255,.7)' }); }
          if (d && Terreno.chocaCirculo(o.x + d * 3, o.y, o.r)) { o.trepa = true; o.vx = o.vy = 0; }
        }
        if (Entrada.pulsa('fuego') && o.rayos > 0 && o.t > 10) rickDispara(o);
        if (quedan <= 0 || (o.rayos <= 0 && !o.rayo)) rickAcaba(o);
      }
      if (!o.suelo && !o.trepa) fisicaObjeto(o, 0.1, 0.5);
      o.x = clamp(o.x, 10, MW - 10);
      if (o.rayo && ++o.rayo.t > 16) o.rayo = null;
      if (o.y > AGUA_Y) { chapuzon(o.x, 12); rotulo('¡GLUB! ¡PEPINILLO EN VINAGRE!', o.x, AGUA_Y - 40, { col: '#8be04e', vida: 70 }); o.muerto = true; o.control = false; return; }
      if (o.fin && ++o.fin > 40) {
        for (let i = 0; i < 14; i++) particula({ tipo: 'gota', x: o.x + rnd(-6, 6), y: o.y - rnd(0, RICK_ALTO), vx: rnd(-2.5, 2.5), vy: rnd(-4, -1), g: G, r: rnd(1.5, 3), vida: 40, col: pick(['#5cae2e', '#8be04e', '#e8f0a0']) });
        chasquido(0.12, 0.3, 500);
        o.muerto = true; o.control = false;
      }
    },
    dibuja(o) {
      // el fotograma (Gemini): disparando, en el aire, andando o trepando (los cuatro pasos) o quieto
      const quieto = !o.anda && (o.suelo || o.trepa);
      const foto = o.fin ? 'ricksalto' : o.rayo ? 'rickdispara' : !o.suelo && !o.trepa ? 'ricksalto' : quieto ? 'ricktraje' : 'rickanda' + (1 + Math.floor((o.paso || 0) / 6) % 4);
      enMundo(o.x, o.y + o.r, () => {
        if (o.dir < 0) g.scale(-1, 1);
        if (o.fin) g.rotate(Math.sin(o.fin / 2) * 0.3);
        if (o.trepa) g.rotate(-0.15);   // inclinado hacia la pared
        if (!pintaImg(foto, RICK_ALTO, true) && !pintaImg('ricktraje', RICK_ALTO, true) && !pintaImg('rickinillo', RICK_ALTO, true)) {   // si aún no ha cargado, el que haya
          elipse(0, -RICK_ALTO / 2, 9, RICK_ALTO / 2, '#1a2a10'); elipse(0, -RICK_ALTO / 2, 8, RICK_ALTO / 2 - 1, '#5cae2e');
          RR(-6, -RICK_ALTO + 4, 12, 4, '#b8d8e8'); RR(-4, -RICK_ALTO * 0.72, 3, 3, '#fff'); RR(2, -RICK_ALTO * 0.72, 3, 3, '#fff');
        }
      });
      const z = Z();
      // el rayo: rojo brillante con el centro blanco
      if (o.rayo) {
        const [ax, ay] = aPantalla(o.rayo.x0, o.rayo.y0), [bx, by] = aPantalla(o.rayo.x1, o.rayo.y1), k = 1 - o.rayo.t / 16;
        g.lineCap = 'round';
        g.strokeStyle = `rgba(255,40,40,${0.5 * k})`; g.lineWidth = 9 * z * k + z; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
        g.strokeStyle = `rgba(255,240,240,${k})`; g.lineWidth = 2.5 * z; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
        g.lineCap = 'butt';
      }
      if (o.fin) return;
      // la mira y lo que queda
      const [ex, ey] = ojosRick(o), a = anguloRick(o), [mx, my] = aPantalla(ex + Math.cos(a) * 70, ey + Math.sin(a) * 70), r = 7 * z;
      g.strokeStyle = '#ff3a3a'; g.lineWidth = 2 * z; g.beginPath(); g.arc(mx, my, r, 0, 7); g.moveTo(mx - r - 4 * z, my); g.lineTo(mx + r + 4 * z, my); g.moveTo(mx, my - r - 4 * z); g.lineTo(mx, my + r + 4 * z); g.stroke();
      const [tx, ty] = aPantalla(o.x, o.y - RICK_ALTO - 4);
      txt(String(Math.max(0, Math.ceil((RICK_TIEMPO - o.t) / 60))), tx, ty - 12 * U, { col: '#ffffff', alinea: 'centro' });
      for (let k = 0; k < RICK_RAYOS; k++) { g.fillStyle = k < o.rayos ? '#ff3a3a' : 'rgba(255,255,255,.25)'; g.fillRect(tx + (k - 1) * 8 * U - 3 * U, ty - 2 * U, 6 * U, 3 * U); }
    },
  },
});

// el rayo va en línea recta desde los ojos hasta la primera tierra o el primer personaje
function rickDispara(o) {
  o.rayos--;
  const [x0, y0] = ojosRick(o), a = anguloRick(o), ca = Math.cos(a), sa = Math.sin(a);
  let x1 = x0 + ca * RICK_ALCANCE, y1 = y0 + sa * RICK_ALCANCE, pega = false;
  for (let d = 8; d < RICK_ALCANCE; d += 3) {
    const x = x0 + ca * d, y = y0 + sa * d;
    if (y > AGUA_Y || Terreno.solido(x, y) || cucEn(x, y, 2)) { x1 = x; y1 = y; pega = y <= AGUA_Y; break; }
  }
  o.rayo = { x0, y0, x1, y1, t: 0 };
  tono(1400, 200, 0.25, 'sawtooth', 0.06); tono(2000, 600, 0.15, 'square', 0.03);
  if (pega) {
    // el impacto directo quita 30 justos: la onda siempre resta algo, así que se compensa y se pone tope
    const f = caidaOnda(10, ALCANCE_ONDA * (RICK_RAYO_R + ALTO_CUC * 0.5));
    explota(x1, y1, RICK_RAYO_R, Math.ceil(RICK_DAÑO / f), { texto: pick(['¡ZAP!', '¡ZZZAP!', '¡PIUM!']), tope: RICK_DAÑO, empuje: 0.6 });
  }
}
function rickAcaba(o) {
  o.fin = 1; o.camara = true;
  rotulo(pick(['¡AHÍ OS QUEDÁIS!', '¡ADIÓS, PRINGADOS!', '¡WUBBA LUBBA DUB DUB!']), o.x, o.y - 60, { col: '#8be04e', vida: 60 });
}

{
  const grupo = n => GRUPOS.find(gr => gr.nombre === n);
  grupo('EXPLOSIVOS').ids.push('rickinillo');
  Object.assign(DESTRUCCION, { rickinillo: 6 });
  FUERTES.add('rickinillo');   // no sale al principio
  const orden = a => { const gi = GRUPOS.findIndex(gr => gr.nombre === grupoDe(a)), ii = GRUPOS[gi].ids.indexOf(a.id); return gi * 1000 + (ii < 0 ? 500 + ARMAS.indexOf(a) : (DESTRUCCION[a.id] ?? 5) * 20 + ii); };
  const ord = [...ARMAS].sort((a, b) => orden(a) - orden(b));
  ARMAS.length = 0; ARMAS.push(...ord);
}
