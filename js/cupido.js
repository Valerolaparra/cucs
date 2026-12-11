'use strict';
// =====================================================================
//  2026-12-10: el cerdito cupido (superdestructiva que se pilota), y el amplificador y la planta
//  carnívora ya no se ponen con mirilla: los deja el personaje delante de él.
// =====================================================================

// ---- el amplificador y la planta los pone el personaje, justo delante
ARMA.amplificador.tipo = 'usa';
ARMA.amplificador.desc = 'LO DEJAS DELANTE DE TI. APUNTA ARRIBA O ABAJO PARA ELEGIR HACIA DÓNDE MIRA. CADA TURNO SUELTA ONDAS QUE EMPUJAN. DURA 5 TURNOS.';
ARMA.planta.tipo = 'usa';
ARMA.planta.desc = 'LA PLANTAS DELANTE DE TI Y CRECE CADA TURNO. MUERDE A TODO EL QUE ALCANZA.';
{
  const pon = id => {
    const orig = ESP[id];
    ESP[id] = function (c, k) {
      if (k) return orig(c, k);
      const x = c.x + c.dir * 26, kk = { x, y: c.y - 12 };
      if (id === 'amplificador') {   // hacia dónde mira: según lo que apunte (recto, en diagonal o hacia arriba)
        const e = clamp(Math.round(-(c.angulo || 0) / 45), 0, 2);
        kk.angI = c.dir > 0 ? e : ANG_AMPLI.length - 1 - e;
      }
      if (Terreno.chocaCirculo(x, c.y - ALTO_CUC / 2, 6)) { aviso('NO CABE: HAY UNA PARED DELANTE'); devuelve(c, id); return 'otra'; }
      const r = orig(c, kk);
      if (!r) { devuelve(c, id); return 'otra'; }
      return r;
    };
  };
  pon('amplificador'); pon('planta');
}

// ---- el cerdito cupido
const CUPIDO_V = 6.6, CUPIDO_R = 100, CUPIDO_DAÑO = 45, CUPIDO_GIRO = 0.08, CUPIDO_TIEMPO = 600, FLECHA_R = 210, FLECHA_DAÑO = 100;
{
  const a = { id: 'cupido', nombre: 'CERDITO CUPIDO', tipo: 'usa', municion: 0, super: true, desc: 'SALE VOLANDO Y NO PARA: TÚ SOLO LO GIRAS. MANTÉN DISPARAR PARA TENSAR EL ARCO Y SUÉLTALO: LA FLECHA ES COMO UN MASCLET DE 20 PAVOS.' };
  ARMAS.push(a); ARMA[a.id] = a; SPEC_IMG.cupido = { t: 30 };
}

Object.assign(ESP, {
  cupido(c) {
    const ang = c.dir > 0 ? -0.35 : Math.PI + 0.35;   // sale hacia delante y un poco hacia arriba
    J.obj.push({ tipo: 'cupido', control: true, cuc: c, x: c.x + c.dir * 16, y: c.y - ALTO_CUC - 8, ang, carga: null, t: 0, activo: true, camara: true });
    rotulo('¡OINK DE AMOR!', c.x, c.y - ALTO_CUC - 30, { tam: 1.5, col: '#ff6fb5', vida: 60 });
    tono(700, 1100, 0.2, 'triangle', 0.06);
    return 'carro';   // se pilota en la fase de control, como el dron
  },
});

Object.assign(OBJETOS, {
  cupido: {
    paso(o) {
      o.t++;
      if (o.seVa) {   // ya ha disparado: se va volando hacia arriba
        o.ang += (-Math.PI / 2 - o.ang) * 0.04; o.x += Math.cos(o.ang) * 3; o.y += Math.sin(o.ang) * 3;
        if (o.y < -200) o.muerto = true;
        return;
      }
      // girar: izquierda y derecha giran como un volante; arriba y abajo lo llevan hacia arriba o hacia abajo
      const giro = (Entrada.tiene('der') ? 1 : 0) - (Entrada.tiene('izq') ? 1 : 0);
      o.ang = Math.atan2(Math.sin(o.ang + giro * CUPIDO_GIRO), Math.cos(o.ang + giro * CUPIDO_GIRO));
      const quiere = Entrada.tiene('arr') ? -Math.PI / 2 : Entrada.tiene('aba') ? Math.PI / 2 : null;
      if (quiere !== null && !giro) { const d = Math.atan2(Math.sin(quiere - o.ang), Math.cos(quiere - o.ang)); o.ang += clamp(d, -CUPIDO_GIRO, CUPIDO_GIRO); }
      // siempre hacia delante; si toca el suelo, el agua o a alguien, explota (menos que la flecha)
      let vx = Math.cos(o.ang) * CUPIDO_V, vy = Math.sin(o.ang) * CUPIDO_V;
      const nx = o.x + vx, ny = o.y + vy;
      const toca = Terreno.chocaCirculo(nx, ny, 9) || ny > AGUA_Y - 8 ||
        J.cucs.some(c => vivo(c) && !c.invisible && (c !== o.cuc || o.t > 40) && Math.abs(c.x - nx) < 14 && ny > c.y - ALTO_CUC - 8 && ny < c.y + 4);
      if (toca && o.t > 10) {
        explota(nx, ny, CUPIDO_R, CUPIDO_DAÑO, { texto: '¡OINK BUM!' });
        for (let i = 0; i < 16; i++) { const a = rnd(0, 6.28), v = rnd(1, 4); particula({ tipo: 'corazon', x: nx, y: ny, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, r: rnd(2.5, 4.5), vida: rnd(40, 70), col: pick(['#ff6fb5', '#ff3a7a', '#ffb0d8']) }); }
        o.muerto = true; o.control = false; o.camara = false; o.activo = false; return;
      }
      // en los bordes del mapa y arriba del todo rebota
      const choca = (x, y) => Terreno.chocaCirculo(x, y, 9) || x < 12 || x > MW - 12 || y < 20 || y > AGUA_Y - 12;
      if (choca(o.x + vx, o.y + vy)) {
        if (choca(o.x + vx, o.y)) vx = -vx;
        if (choca(o.x, o.y + vy)) vy = -vy;
        if (choca(o.x + vx, o.y + vy)) { vx = -vx; vy = -vy; }
        o.ang = Math.atan2(vy, vx); tono(300, 200, 0.06, 'square', 0.04);
      }
      if (!choca(o.x + vx, o.y + vy)) { o.x += vx; o.y += vy; }
      else for (let k = 0; k < 20 && choca(o.x, o.y); k++) o.y -= 2;   // atrapado dentro: sale hacia arriba
      if (o.t % 7 === 0) particula({ tipo: 'corazon', x: o.x - Math.cos(o.ang) * 12, y: o.y - Math.sin(o.ang) * 12, vx: rnd(-0.3, 0.3), vy: rnd(-0.6, -0.1), r: rnd(1.8, 2.8), vida: 40, col: pick(['#ff6fb5', '#ff3a7a', '#ffb0d8']) });
      if (o.t % 10 === 0) tono(900, 1000, 0.03, 'triangle', 0.015);
      // el arco: mientras se mantiene disparar se tensa; al soltar (o a tope) sale la flecha
      if (o.carga === null) {
        if (Entrada.pulsa('fuego') && o.t > 12) o.carga = 0;
        else if (o.t >= CUPIDO_TIEMPO) o.carga = 0.4;
      }
      if (o.carga !== null) {
        o.carga = Math.min(1, o.carga + 1 / 60);
        if (J.t % 4 === 0) tono(200 + o.carga * 600, 200 + o.carga * 600, 0.04, 'square', 0.03);
        if (!Entrada.tiene('fuego') || o.carga >= 1 || o.t >= CUPIDO_TIEMPO) {
          const v = 4 + o.carga * 9;
          J.obj.push({ tipo: 'flecha', x: o.x + Math.cos(o.ang) * 16, y: o.y + Math.sin(o.ang) * 16, vx: Math.cos(o.ang) * v, vy: Math.sin(o.ang) * v, t: 0, activo: true, camara: true });
          tono(1200, 300, 0.25, 'sawtooth', 0.06);
          rotulo('¡FLECHAZO!', o.x, o.y - 30, { tam: 1.8, col: '#ff3a7a', vida: 60 });
          o.carga = null; o.seVa = true; o.control = false; o.camara = false; o.activo = false;
        }
      }
    },
    dibuja(o) {
      const izq = Math.cos(o.ang) < 0, aleteo = Math.sin(o.t * 0.5) * 0.08;
      enMundo(o.x, o.y + Math.sin(o.t / 6) * 1.5, () => {
        g.save(); g.rotate(izq ? o.ang - Math.PI : o.ang); if (izq) g.scale(-1, 1); g.scale(1, 1 + aleteo);
        if (!pintaFiera('cupido', 36)) {
          elipse(0, 0, 13, 10, '#1a0f1f'); elipse(0, 0, 12, 9, '#ffa6c9'); elipse(10, -1, 5, 4, '#ff8ab8');
          elipse(-5, -10, 6, 4, '#ffffff'); corazon(0, 2, 4, '#ff3a3a');
        }
        g.restore();
      });
      if (!o.seVa) {
        const [x, y] = aPantalla(o.x, o.y), z = Z();
        // hacia dónde va
        g.strokeStyle = 'rgba(255,111,181,.8)'; g.lineWidth = 1.5 * z; g.setLineDash([3 * z, 4 * z]);
        g.beginPath(); g.moveTo(x + Math.cos(o.ang) * 22 * z, y + Math.sin(o.ang) * 22 * z); g.lineTo(x + Math.cos(o.ang) * 60 * z, y + Math.sin(o.ang) * 60 * z); g.stroke(); g.setLineDash([]);
        const s = Math.ceil((CUPIDO_TIEMPO - o.t) / 60);
        txt(String(s), x, y - 30 * z, { col: '#ffffff', alinea: 'centro' });
        if (o.carga !== null) { g.fillStyle = '#1a0f1f'; g.fillRect(x - 20 * z, y + 22 * z, 40 * z, 5 * z); g.fillStyle = '#ff3a7a'; g.fillRect(x - 19 * z, y + 23 * z, 38 * z * o.carga, 3 * z); }
      }
    },
  },
  flecha: {
    paso(o) {
      if (o.boom) { if (++o.boom > 80) o.muerto = true; J.foco = { x: o.x, y: o.y, t: J.t }; return; }
      o.t++; o.vy += G * 0.5;
      const pasos = Math.ceil(Math.hypot(o.vx, o.vy) / 3);
      for (let k = 0; k < pasos; k++) {
        o.x += o.vx / pasos; o.y += o.vy / pasos;
        const toca = J.cucs.some(c => vivo(c) && !c.invisible && Math.abs(c.x - o.x) < 10 && o.y > c.y - ALTO_CUC && o.y < c.y + 2);
        if (o.y > AGUA_Y) { chapuzon(o.x, 14); o.muerto = true; return; }
        if (toca || Terreno.solido(o.x, o.y)) {
          explota(o.x, o.y, FLECHA_R, FLECHA_DAÑO, { texto: '¡FLECHAZO!' }); J.temblor = Math.max(J.temblor, 40);
          for (let i = 0; i < 30; i++) { const a = rnd(0, 6.28), v = rnd(1, 5); particula({ tipo: 'corazon', x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, r: rnd(3, 6), vida: rnd(50, 90), col: pick(['#ff6fb5', '#ff3a7a', '#ffb0d8', '#ffffff']) }); }
          o.boom = 1; return;
        }
      }
      if (o.x < -100 || o.x > MW + 100) o.muerto = true;
      if (o.t % 3 === 0) particula({ tipo: 'corazon', x: o.x, y: o.y, vx: 0, vy: -0.3, r: 1.6, vida: 25, col: '#ff6fb5' });
    },
    dibuja(o) {
      if (o.boom) return;
      enMundo(o.x, o.y, () => {
        g.rotate(0.09); if (pintaFiera('flecha', 34)) return; g.rotate(-0.09);
        g.fillStyle = '#8a5a30'; g.fillRect(-15, -1, 26, 2); corazon(13, 0, 4, '#ff3a3a');
        g.fillStyle = '#ffffff'; g.fillRect(-17, -3, 5, 2); g.fillRect(-17, 1, 5, 2);
      }, Math.atan2(o.vy, o.vx));
    },
  },
});

{
  const grupo = n => GRUPOS.find(gr => gr.nombre === n);
  grupo('SUPERDESTRUCTIVAS').ids.push('cupido');
  Object.assign(DESTRUCCION, { cupido: 8.6 });
  const orden = a => { const gi = GRUPOS.findIndex(gr => gr.nombre === grupoDe(a)), ii = GRUPOS[gi].ids.indexOf(a.id); return gi * 1000 + (ii < 0 ? 500 + ARMAS.indexOf(a) : (DESTRUCCION[a.id] ?? 5) * 20 + ii); };
  const ord = [...ARMAS].sort((a, b) => orden(a) - orden(b));
  ARMAS.length = 0; ARMAS.push(...ord);
}
