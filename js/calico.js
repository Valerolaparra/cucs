'use strict';
// =====================================================================
//  2026-12-17: CALICO ELECTRÓNICO. Cruza el cielo volando como la avioneta y, cada vez que se
//  pulsa disparar, suelta uno de los tres niños mutantes de Sanildefonso. Cada niño, al caer, apunta
//  con su bazoka al rival más cercano y le dispara: quita 75.
// =====================================================================
const CALICO_V = 5, CALICO_NINOS = 3, NINO_DAÑO = 75, NINO_ALCANCE = 420, NINO_R = 8, NINO_ANCHO = 52, NINO_APUNTA = 45, BAZOKA_V = 7, BAZOKA_R = 30;
// la boca del bazoka (al hombro del niño, hacia donde mira)
const bocaBazoka = (o, dir) => [o.x + dir * NINO_ANCHO * 0.5, o.y + o.r - NINO_ANCHO * 0.44];
// ¿hay tierra entre los dos puntos?
function seVe(x0, y0, x1, y1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6); for (let k = 1; k < n; k++) if (Terreno.solido(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n)) return false; return true; }
{
  const a = { id: 'calico', nombre: 'CALICO ELECTRÓNICO', tipo: 'usa', municion: 1, desc: 'CRUZA EL CIELO VOLANDO. DISPARA PARA SOLTAR LOS NIÑOS MUTANTES, HASTA TRES. CADA UNO CAE CON SU BAZOKA Y DISPARA AL RIVAL MÁS CERCANO: QUITA 75.' };
  ARMAS.push(a); ARMA[a.id] = a; SPEC_IMG.calico = { t: 34 };
}

// a qué altura vuela: por encima del suelo que tiene debajo, pero nunca dentro del techo de las cuevas
const alturaCalico = x => clamp(Terreno.sueloCielo(clamp(x, 10, MW - 10)) - 200, Terreno.cielo(clamp(x, 10, MW - 10)) + 50, AGUA_Y - 160);

Object.assign(ESP, {
  calico(c) {
    // entra por un borde del mapa y lo cruza entero hasta el otro
    const dir = c.dir || 1, x = dir > 0 ? -120 : MW + 120;
    J.obj.push({ tipo: 'calico', control: true, cuc: c, dir, x, y: alturaCalico(x), vx: dir * CALICO_V, soltados: 0, t: 0, activo: true, camara: true });
    rotulo('¡CALICO ELECTRÓNICO AL RESCATE!', c.x, c.y - ALTO_CUC - 30, { tam: 1.5, col: '#ffe070', vida: 90 });
    tono(500, 1200, 0.35, 'square', 0.05);
    return 'carro';   // se pilota en la fase de control, como el dron
  },
});

Object.assign(OBJETOS, {
  calico: {
    paso(o) {
      o.t++;
      o.x += o.vx;
      o.y += (alturaCalico(o.x) - o.y) * 0.03;
      if (o.t % 5 === 0) particula({ tipo: 'humo', x: o.x - o.dir * 40, y: o.y + rnd(-4, 4), vx: -o.dir * 0.5, vy: rnd(-0.2, 0.2), r: rnd(2, 3.5), vida: 30, col: 'rgba(255,255,255,.7)' });
      if (o.t % 9 === 0) tono(140, 150, 0.06, 'sawtooth', 0.015);
      // disparar: suelta un niño (el último, más tarde no)
      if (o.soltados < CALICO_NINOS && Entrada.pulsa('fuego') && o.t > 8 && o.x > 20 && o.x < MW - 20) {
        o.soltados++;
        J.obj.push({ tipo: 'nino', n: o.soltados, eq: o.cuc.eq, x: o.x, y: o.y + 22, vx: o.vx * 0.45, vy: 0.5, r: NINO_R, dir: o.dir, fase: 'cae', t: 0, activo: true, camara: true, control: true });
        rotulo(['¡AHÍ VA UNO!', '¡OTRO!', '¡Y EL ÚLTIMO!'][o.soltados - 1], o.x, o.y - 40, { tam: 1.3, col: '#ffe070', vida: 50 });
        tono(900, 300, 0.2, 'square', 0.05);
        o.camara = false;   // la cámara sigue al niño
      }
      const fuera = o.dir > 0 ? o.x > MW + 200 : o.x < -200;
      if (fuera || (o.soltados >= CALICO_NINOS && o.t > 60 && !J.obj.some(n => n.tipo === 'nino' && n.fase === 'cae'))) {
        if (fuera) o.muerto = true;
        o.control = false;   // ya no hay que esperarle
        if (o.soltados >= CALICO_NINOS) { o.vx += o.dir * 0.15; o.camara = false; }
      }
      if (fuera) o.muerto = true;
    },
    dibuja(o) {
      enMundo(o.x, o.y + Math.sin(o.t / 8) * 2, () => {
        if (o.dir < 0) g.scale(-1, 1);
        if (!pintaFiera('calico', 130)) {
          elipse(0, 0, 30, 12, '#1a0f1f'); elipse(0, 0, 29, 11, '#50d3ff'); RR(-30, -14, 22, 8, '#e83a3a'); elipse(22, -6, 8, 8, '#f0b890');
        }
      });
      if (o.control) {
        const [x, y] = aPantalla(o.x, o.y), z = Z();
        txt('NIÑOS: ' + (CALICO_NINOS - o.soltados), x, y - 56 * z, { col: '#ffe070', alinea: 'centro' });
      }
    },
  },
  nino: {
    paso(o) {
      o.t++;
      if (o.y > AGUA_Y) { chapuzon(o.x, 10); o.muerto = true; return; }
      if (o.fase === 'cae') {
        fisicaObjeto(o, 0.1, 0.5);
        if (o.t > 600) { o.fase = 'nada'; o.t = 0; return; }   // atascado en algún sitio raro
        if (!o.suelo) return;
        // en el suelo: busca a quién disparar. Primero rivales del que ha llamado a Calico, y mejor si los ve
        o.camara = true;
        const boca = bocaBazoka(o, 1);
        const lista = J.cucs.filter(c => vivo(c) && !c.invisible && Math.hypot(c.x - o.x, c.y - o.y) < NINO_ALCANCE)
          .map(c => ({ c, d: Math.hypot(c.x - o.x, c.y - o.y), ve: seVe(boca[0], boca[1], c.x, c.y - ALTO_CUC / 2), rival: !o.eq || c.eq !== o.eq }))
          .sort((a, b) => (b.rival - a.rival) || (b.ve - a.ve) || (a.d - b.d));
        if (lista.length) { o.presa = lista[0].c; o.fase = 'apunta'; o.t = 0; rotulo('¡JE JE JE!', o.x, o.y - 50, { col: '#9be064', vida: 50 }); }
        else { o.fase = 'nada'; o.t = 0; rotulo('¿Y AQUÍ QUIÉN HAY?', o.x, o.y - 50, { col: '#9be064', vida: 60 }); }
        return;
      }
      if (!o.suelo) fisicaObjeto(o, 0.1, 0.5);
      if (o.fase === 'apunta') {
        const p = o.presa;
        if (!vivo(p)) { o.fase = 'nada'; o.t = 0; return; }
        o.dir = Math.sign(p.x - o.x) || o.dir;
        if (o.t % 8 === 0) tono(700, 700, 0.04, 'square', 0.03);
        if (o.t >= NINO_APUNTA) {
          const [bx, by] = bocaBazoka(o, o.dir), a = Math.atan2(p.y - ALTO_CUC / 2 - by, p.x - bx);
          J.obj.push({ tipo: 'bazokazo', x: bx, y: by, vx: Math.cos(a) * BAZOKA_V, vy: Math.sin(a) * BAZOKA_V, t: 0, activo: true, camara: true, control: true });
          for (let k = 0; k < 8; k++) particula({ tipo: 'humo', x: bx - o.dir * 40, y: by + rnd(-3, 3), vx: -o.dir * rnd(0.5, 1.5), vy: rnd(-0.4, 0.2), r: rnd(2, 4), vida: 40, col: 'rgba(220,220,220,.8)' });
          SONIDO.fuerte(); tono(200, 900, 0.2, 'sawtooth', 0.05);
          o.fase = 'retroceso'; o.t = 0; o.camara = false;
        }
        return;
      }
      if (o.fase === 'retroceso') { if (o.t > 40) { o.fase = 'nada'; o.t = 0; } return; }
      // nada que hacer: desaparece en una nube verde
      o.control = false; o.camara = false;
      if (o.t > 50) {
        for (let i = 0; i < 10; i++) particula({ tipo: 'humo', x: o.x + rnd(-8, 8), y: o.y + rnd(-14, 4), vx: rnd(-0.6, 0.6), vy: rnd(-1, -0.2), r: rnd(2, 4), vida: 35, col: '#9be064' });
        o.muerto = true;
      }
    },
    dibuja(o) {
      let ang = 0, dx = 0;
      if (o.fase === 'cae') ang = Math.sin(o.t / 4) * 0.4;
      else if (o.fase === 'retroceso') dx = -o.dir * 5 * Math.max(0, 1 - o.t / 15);   // el culatazo
      enMundo(o.x + dx, o.y + o.r, () => {
        if (o.dir < 0) g.scale(-1, 1);
        g.rotate(ang);
        if (!pintaFiera('nino' + o.n, NINO_ANCHO, true) && !pintaFiera('nino', 46, true)) {
          RR(-6, -20, 12, 12, '#1a0f1f'); RR(-5, -19, 10, 10, '#9be064'); RR(-5, -9, 10, 9, '#e83a3a');
        }
      });
      if (o.fase === 'apunta' && vivo(o.presa)) {   // la mira roja sobre a quién va a disparar
        const [x, y] = aPantalla(o.presa.x, o.presa.y - ALTO_CUC / 2), z = Z(), r = (14 + 8 * (1 - o.t / NINO_APUNTA)) * z;
        g.strokeStyle = '#ff3a3a'; g.lineWidth = 2 * z; g.beginPath(); g.arc(x, y, r, 0, 7); g.moveTo(x - r - 5 * z, y); g.lineTo(x + r + 5 * z, y); g.moveTo(x, y - r - 5 * z); g.lineTo(x, y + r + 5 * z); g.stroke();
      }
    },
  },
  bazokazo: {
    paso(o) {
      o.t++;
      const pasos = Math.ceil(BAZOKA_V / 2);
      for (let k = 0; k < pasos; k++) {
        o.x += o.vx / pasos; o.y += o.vy / pasos;
        if (o.y > AGUA_Y) { chapuzon(o.x, 14); o.muerto = true; o.control = false; return; }
        const toca = J.cucs.some(c => vivo(c) && !c.invisible && Math.abs(c.x - o.x) < 11 && o.y > c.y - ALTO_CUC && o.y < c.y + 2);
        if (toca || Terreno.solido(o.x, o.y) || o.t > 240 || o.x < -50 || o.x > MW + 50) {
          // el impacto directo quita 75 justos: la onda siempre resta algo, así que se compensa y se pone tope
          const f = caidaOnda(10, ALCANCE_ONDA * (BAZOKA_R + ALTO_CUC * 0.5));
          explota(o.x, o.y, BAZOKA_R, Math.ceil(NINO_DAÑO / f), { texto: '¡BAZOKAZO!', tope: NINO_DAÑO });
          o.muerto = true; o.control = false; return;
        }
      }
      if (o.t % 2 === 0) particula({ tipo: 'humo', x: o.x - o.vx, y: o.y - o.vy, vx: 0, vy: -0.2, r: 2.5, vida: 30, viento: true, col: '#b8b4bc' });
    },
    dibuja(o) {
      enMundo(o.x, o.y, () => {
        RR(-8, -2.5, 14, 5, '#1a0f1f'); RR(-7, -1.5, 12, 3, '#7a8a5a'); RR(4, -2, 4, 4, '#e83a3a');
        elipse(-10, 0, 3 + Math.random() * 2, 2, '#ffb030');
      }, Math.atan2(o.vy, o.vx));
    },
  },
});

{
  const grupo = n => GRUPOS.find(gr => gr.nombre === n);
  grupo('DESDE EL CIELO').ids.push('calico');
  Object.assign(DESTRUCCION, { calico: 7 });
  FUERTES.add('calico');   // no sale al principio
  const orden = a => { const gi = GRUPOS.findIndex(gr => gr.nombre === grupoDe(a)), ii = GRUPOS[gi].ids.indexOf(a.id); return gi * 1000 + (ii < 0 ? 500 + ARMAS.indexOf(a) : (DESTRUCCION[a.id] ?? 5) * 20 + ii); };
  const ord = [...ARMAS].sort((a, b) => orden(a) - orden(b));
  ARMAS.length = 0; ARMAS.push(...ord);
}
