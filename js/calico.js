'use strict';
// =====================================================================
//  2026-12-17: CALICO ELECTRÓNICO. Cruza el cielo volando como la avioneta y, cada vez que se
//  pulsa disparar, suelta un niño mutante de Alfonso (hasta tres). El niño que cae junto a alguien
//  va a por él y le pega un vasocazo que quita 75.
// =====================================================================
const CALICO_V = 4.2, CALICO_NINOS = 3, NINO_DAÑO = 75, NINO_CERCA = 110, NINO_R = 8;
{
  const a = { id: 'calico', nombre: 'CALICO ELECTRÓNICO', tipo: 'usa', municion: 1, desc: 'CRUZA EL CIELO VOLANDO. DISPARA PARA SOLTAR UN NIÑO MUTANTE DE ALFONSO, HASTA TRES. EL QUE CAE CERCA DE ALGUIEN LE PEGA UN VASOCAZO QUE QUITA 75.' };
  ARMAS.push(a); ARMA[a.id] = a; SPEC_IMG.calico = { t: 34 };
}

// a qué altura vuela: por encima del suelo que tiene debajo, pero nunca dentro del techo de las cuevas
const alturaCalico = x => clamp(Terreno.sueloCielo(clamp(x, 10, MW - 10)) - 200, Terreno.cielo(clamp(x, 10, MW - 10)) + 50, AGUA_Y - 160);

Object.assign(ESP, {
  calico(c) {
    const dir = c.dir || 1, x = clamp(c.x - dir * 600, -120, MW + 120);
    J.obj.push({ tipo: 'calico', control: true, cuc: c, dir, x, y: alturaCalico(c.x), vx: dir * CALICO_V, soltados: 0, t: 0, activo: true, camara: true });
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
      if (o.soltados < CALICO_NINOS && Entrada.pulsa('fuego') && o.t > 8) {
        o.soltados++;
        J.obj.push({ tipo: 'nino', x: o.x, y: o.y + 22, vx: o.vx * 0.45, vy: 0.5, r: NINO_R, dir: o.dir, fase: 'cae', t: 0, activo: true, camara: true, control: true });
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
      const vivos = J.cucs.filter(c => vivo(c) && !c.invisible);
      if (o.fase === 'cae') {
        // si cae encima de alguien, vasocazo directo
        const encima = vivos.find(c => Math.abs(c.x - o.x) < 16 && o.y + o.r > c.y - ALTO_CUC && o.y < c.y);
        if (encima) { o.presa = encima; o.fase = 'pega'; o.t = 0; return; }
        fisicaObjeto(o, 0.1, 0.5);
        if (o.t > 600) { o.fase = 'nada'; o.t = 0; return; }   // atascado en algún sitio raro
        if (o.suelo) {
          o.camara = true;
          const cerca = vivos.filter(c => Math.abs(c.x - o.x) < NINO_CERCA && Math.abs(c.y - (o.y + o.r)) < 70).sort((a, b) => Math.abs(a.x - o.x) - Math.abs(b.x - o.x))[0];
          if (cerca) { o.presa = cerca; o.fase = 'corre'; o.t = 0; rotulo('¡JE JE JE!', o.x, o.y - 40, { col: '#9be064', vida: 50 }); }
          else { o.fase = 'nada'; o.t = 0; rotulo('¿Y AQUÍ QUIÉN HAY?', o.x, o.y - 40, { col: '#9be064', vida: 60 }); }
        }
        return;
      }
      if (o.fase === 'corre') {
        const p = o.presa;
        if (!vivo(p) || o.t > 150) { o.fase = 'nada'; o.t = 0; return; }
        o.dir = Math.sign(p.x - o.x) || o.dir;
        if (Math.abs(p.x - o.x) < 18 && Math.abs(p.y - (o.y + o.r)) < 50) { o.fase = 'pega'; o.t = 0; return; }
        if (!o.suelo) { fisicaObjeto(o, 0.1, 0.5); return; }
        if (!andaObjeto(o, 2.6, 9)) { o.vy = -3.5; o.vx = o.dir * 1.5; o.suelo = false; o.y -= 2; }   // un saltito
        if (!Terreno.chocaCirculo(o.x, o.y + 3, o.r)) o.suelo = false;
        return;
      }
      if (o.fase === 'pega') {
        const p = o.presa;
        if (o.t === 1) { o.dir = Math.sign(p.x - o.x) || o.dir; tono(300, 600, 0.1, 'square', 0.05); }
        if (o.t === 10 && vivo(p)) {
          daña(p, NINO_DAÑO);
          empuja(p, o.dir * 2.2, -2.8);
          rotulo('¡VASOCAZO!', p.x, p.y - ALTO_CUC - 34, { tam: 2, col: '#ffffff', vida: 70 });
          J.temblor = Math.max(J.temblor, 14);
          chasquido(0.25, 0.5, 2400); tono(1800, 600, 0.15, 'triangle', 0.06);
          for (let i = 0; i < 16; i++) particula({ tipo: 'chispa', x: p.x, y: p.y - ALTO_CUC + 10, vx: rnd(-3, 3), vy: rnd(-4, -0.5), g: G, r: rnd(1.2, 2.5), vida: rnd(25, 45), col: pick(['#e8f8ff', '#bfe8ff', '#ffffff', '#ff9a3a']) });
        }
        if (o.t > 40) { o.fase = 'nada'; o.t = 0; }
        if (!o.suelo) fisicaObjeto(o, 0.1, 0.5);
        return;
      }
      // nada que hacer: se ríe y desaparece en una nube verde
      if (!o.suelo) fisicaObjeto(o, 0.1, 0.5);
      o.control = false; o.camara = false;
      if (o.t > 50) {
        for (let i = 0; i < 10; i++) particula({ tipo: 'humo', x: o.x + rnd(-8, 8), y: o.y + rnd(-14, 4), vx: rnd(-0.6, 0.6), vy: rnd(-1, -0.2), r: rnd(2, 4), vida: 35, col: '#9be064' });
        o.muerto = true;
      }
    },
    dibuja(o) {
      // la porra: el vaso hacia atrás y luego de golpe hacia delante
      let ang = 0, dy = 0;
      if (o.fase === 'cae') ang = Math.sin(o.t / 4) * 0.5;
      else if (o.fase === 'corre') dy = -Math.abs(Math.sin(o.t / 3)) * 3;
      else if (o.fase === 'pega') ang = o.t < 10 ? -0.35 * o.t / 10 : o.t < 16 ? 0.45 : 0.45 * (1 - (o.t - 16) / 24);
      enMundo(o.x, o.y + o.r + dy, () => {
        if (o.dir < 0) g.scale(-1, 1);
        g.rotate(ang);
        if (!pintaFiera('nino', 46, true)) {
          RR(-6, -20, 12, 12, '#1a0f1f'); RR(-5, -19, 10, 10, '#9be064'); RR(-5, -9, 10, 9, '#e83a3a');
        }
      });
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
