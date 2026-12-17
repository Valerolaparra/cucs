'use strict';
// =====================================================================
//  2026-12-17: LA TOMATINA (superdestructiva). Eliges una zona y el público, desde fuera de la
//  pantalla, la acribilla a tomatazos durante unos segundos. Al final, un tomate gigante.
// =====================================================================
const TOMATES_N = 54, TOMATE_CADA = 7, TOMATE_ZONA = 240, TOMATE_R = 26, TOMATE_DAÑO = 12, TOMATE_AGUJERO = 15,
  TOMATON_R = 60, TOMATON_DAÑO = 35;
{
  const a = { id: 'tomatina', nombre: 'LA TOMATINA', tipo: 'objetivo', municion: 0, super: true, desc: 'EL PÚBLICO TIRA MÁS DE 50 TOMATES DESDE FUERA DE LA PANTALLA SOBRE LA ZONA QUE ELIJAS. Y AL FINAL, UNO GIGANTE.' };
  ARMAS.push(a); ARMA[a.id] = a; SPEC_IMG.tomatina = { t: 30 };
}

Object.assign(ESP, {
  tomatina(c, k) {
    J.obj.push({ tipo: 'tomatina', x: k.x, y: k.y, t: 0, lanzados: 0, activo: true, camara: true });
    rotulo('¡LA TOMATINA!', c.x, c.y - ALTO_CUC - 30, { tam: 2, col: '#ff3a2a', vida: 90 });
    SONIDO.especial();
    return 'retirada';
  },
});

// un tomate desde fuera de la pantalla (por un lado o por el otro) que cae justo en (tx, ty)
function lanzaTomate(tx, ty, gordo = false) {
  const z = Z(), mitadW = PW / 2 / z, mitadH = PH / 2 / z, lado = Math.random() < 0.5 ? -1 : 1;
  const x = J.cam.x + lado * (mitadW + 40), y = J.cam.y + mitadH * rnd(-0.1, 0.7);
  const T = gordo ? 130 : rnd(70, 105);   // fotogramas de vuelo
  const vx = (tx - x) / T, vy = (ty - y - 0.5 * G * T * T) / T;
  J.obj.push({ tipo: 'tomate', x, y, vx, vy, tx, ty, gordo, rot: rnd(0, 6), giro: rnd(-0.2, 0.2), t: 0, activo: true });
  if (!gordo && Math.random() < 0.25) {   // a veces se oye a quién lo tira
    rotulo(pick(['¡TOMA!', '¡AHÍ VA!', '¡OLÉ!', '¡A POR ÉL!', '¡TOMATAZO!']), J.cam.x + lado * (mitadW - 60), y, { col: '#ffd0c0', vida: 40 });
  }
}

Object.assign(OBJETOS, {
  tomatina: {
    paso(o) {
      o.t++;
      J.foco = { x: o.x, y: o.y, t: J.t };
      if (o.lanzados < TOMATES_N && o.t % TOMATE_CADA === 0) {
        for (let k = 0; k < 2 && o.lanzados < TOMATES_N; k++) {
          const tx = o.x + rnd(-1, 1) * rnd(0.15, 1) * TOMATE_ZONA;   // más tomates cerca del centro
          lanzaTomate(tx, Terreno.sueloBajo(tx, Math.max(Terreno.cielo(tx), o.y - 260)));
          o.lanzados++;
        }
        if (o.t % 21 === 0) chasquido(0.15, 0.08, 900);   // el griterío
      }
      // el final: el tomate gigante
      if (o.lanzados >= TOMATES_N && !o.gordo && o.t > TOMATES_N / 2 * TOMATE_CADA + 50) {
        o.gordo = true; lanzaTomate(o.x, Terreno.sueloBajo(o.x, Math.max(Terreno.cielo(o.x), o.y - 260)), true);
        rotulo('¡Y AHORA EL GORDO!', o.x, o.y - 160, { tam: 2, col: '#ff3a2a', vida: 80 });
      }
      if (o.gordo && !J.obj.some(t => t.tipo === 'tomate')) o.muerto = true;
    },
    dibuja() {},
  },
  tomate: {
    paso(o) {
      o.t++; o.rot += o.giro;
      const pasos = Math.max(1, Math.ceil(Math.hypot(o.vx, o.vy) / 3));
      o.vy += G;
      for (let k = 0; k < pasos; k++) {
        o.x += o.vx / pasos; o.y += o.vy / pasos;
        // vuela por encima de todo hasta llegar a la zona: así no se queda en lo que hay por el camino
        if (o.t < 15 || Math.abs(o.x - o.tx) > 140 || o.y < o.ty - 140) continue;
        if (o.y > AGUA_Y) { chapuzon(o.x, o.gordo ? 30 : 8); o.muerto = true; return; }
        const toca = J.cucs.some(c => vivo(c) && !c.invisible && Math.abs(c.x - o.x) < (o.gordo ? 22 : 10) && o.y > c.y - ALTO_CUC && o.y < c.y + 2);
        if (toca || Terreno.solido(o.x, o.y) || o.t > 400) { OBJETOS.tomate.chof(o); return; }
      }
    },
    chof(o) {
      const r = o.gordo ? TOMATON_R : TOMATE_R;
      const n0 = J.part.length;
      explota(o.x, o.y, r, o.gordo ? TOMATON_DAÑO : TOMATE_DAÑO, { texto: false, agujero: (o.gordo ? 0.8 : TOMATE_AGUJERO / TOMATE_R), empuje: o.gordo ? 1 : 0.5 });
      // la explosión es de tomate: nada de fuego ni humo, todo zumo rojo
      for (const p of J.part.slice(n0)) {
        if (p.tipo === 'fuego') { p.tipo = 'gota'; p.col = pick(['#e8201a', '#c8100a', '#ff4a30']); p.g = G * 0.6; p.r *= 0.5; }
        else if (p.tipo === 'humo') p.vida = 0;
        else if (p.tipo === 'chispa') p.col = pick(['#ff4a30', '#f4e0a0']);
      }
      const txt = o.gordo ? '¡CHOOOF!' : pick(['¡CHOF!', '¡PLAF!', '¡SPLAT!', null, null, null, null, null, null]);
      if (txt) rotulo(txt, o.x, o.y - r * 0.6, { tam: o.gordo ? 3 : 1.6, col: '#ff3a2a', vida: 40, sube: 0.8 });
      // el zumo y las pepitas
      for (let i = 0; i < (o.gordo ? 60 : 14); i++) {
        const a = rnd(3.3, 6.1), v = rnd(1, o.gordo ? 7 : 4);
        particula({ tipo: 'gota', x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: G, r: rnd(1.5, o.gordo ? 4 : 2.8), vida: rnd(40, 80), col: pick(['#e8201a', '#c8100a', '#ff4a30', '#ff7a50', '#f4e0a0']) });
      }
      tono(160, 60, 0.12, 'sawtooth', 0.05);
      o.muerto = true;
    },
    dibuja(o) {
      const s = o.gordo ? 5 : 1.7;
      enMundo(o.x, o.y, () => {
        g.scale(s, s);
        elipse(0, 0, 6.5, 6, '#1a0f1f'); elipse(0, 0, 5.5, 5, '#e8201a'); elipse(-1.8, -1.8, 1.8, 1.4, '#ff9a80');
        g.fillStyle = '#2f8a2a'; for (let i = 0; i < 5; i++) { const a = i * 1.26; g.fillRect(Math.cos(a) * 2 - 0.6, -5 + Math.sin(a) * 1.2 - 0.6, 1.4, 1.4); }
        RR(-0.5, -7, 1, 2.5, '#2f8a2a');
      }, o.rot);
    },
  },
});

{
  const grupo = n => GRUPOS.find(gr => gr.nombre === n);
  grupo('SUPERDESTRUCTIVAS').ids.push('tomatina');
  Object.assign(DESTRUCCION, { tomatina: 8.3 });
  const orden = a => { const gi = GRUPOS.findIndex(gr => gr.nombre === grupoDe(a)), ii = GRUPOS[gi].ids.indexOf(a.id); return gi * 1000 + (ii < 0 ? 500 + ARMAS.indexOf(a) : (DESTRUCCION[a.id] ?? 5) * 20 + ii); };
  const ord = [...ARMAS].sort((a, b) => orden(a) - orden(b));
  ARMAS.length = 0; ARMAS.push(...ord);
}
