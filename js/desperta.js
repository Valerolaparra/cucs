'use strict';
// =====================================================================
//  2026-12-17: LA DESPERTÀ (superdestructiva). Todos los personajes del mapa sacan el tro de bac y el
//  jugador los maneja a todos a la vez: andan juntos, apuntan juntos y tiran juntos. Cada uno tira 5.
// =====================================================================
const DESPERTA_TIROS = 5, DESPERTA_TIEMPO = 40 * 60;
{
  const a = { id: 'desperta', nombre: 'LA DESPERTÀ', tipo: 'usa', municion: 0, super: true, desc: 'TODOS LOS PERSONAJES SACAN EL TRO DE BAC Y LOS MANEJAS A TODOS A LA VEZ: ANDAN, APUNTAN Y TIRAN JUNTOS. CADA UNO TIRA 5.' };
  ARMAS.push(a); ARMA[a.id] = a; SPEC_IMG.desperta = { t: 26 };
}

const despertaQuien = () => J.cucs.filter(c => vivo(c) && !c.invisible && !c.enviado);

Object.assign(ESP, {
  desperta(c) {
    for (const p of despertaQuien()) { p.anguloAntes = p.angulo; p.angulo = c.angulo ?? -40; }
    J.obj.push({ tipo: 'desperta', control: true, activo: true, ang: c.angulo ?? -40, tiros: 0, carga: null, t: 0 });
    rotulo('¡LA DESPERTÀ!', c.x, c.y - ALTO_CUC - 30, { tam: 2, grad: DEGRADADO.fuego, vida: 90 });
    aviso('¡TODOS CON EL TRO DE BAC!');
    SONIDO.especial();
    return 'carro';   // se juega en la fase de control: mientras, el tiempo del turno no corre
  },
});

Object.assign(OBJETOS, {
  desperta: {
    paso(o) {
      o.t++;
      const todos = despertaQuien();
      if (o.acabada) {
        if (!J.obj.some(t => t.tipo === 'trodebac')) { o.muerto = true; o.control = false; for (const p of todos) if (p.anguloAntes !== undefined) { p.angulo = p.anguloAntes; delete p.anguloAntes; } }
        return;
      }
      // apuntar: todos a la vez
      const v = Entrada.tiene('fuego') ? 0.6 : 1.4;
      if (tieneBorracho('arr')) o.ang = Math.max(-88, o.ang - v);
      if (tieneBorracho('aba')) o.ang = Math.min(88, o.ang + v);
      for (const p of todos) p.angulo = o.ang;
      // andar: todos a la vez (los que están en el suelo)
      if (o.carga === null) {
        const d = tieneBorracho('izq') ? -1 : tieneBorracho('der') ? 1 : 0;
        if (d) for (const p of todos) if (p.estado === 'suelo' && !p.atrapado && !p.congelado) anda(p, d);
        if (Entrada.pulsa('salto')) for (const p of todos) if (p.estado === 'suelo' && !p.atrapado && !p.congelado) salta(p, false);
      }
      // cargar y tirar: todos a la vez
      if (o.carga === null && Entrada.pulsa('fuego') && o.t > 10 && o.tiros < DESPERTA_TIROS) o.carga = 0;
      if (o.carga !== null) {
        o.carga = Math.min(1, o.carga + 1 / 60);
        if (J.t % 4 === 0) tono(200 + o.carga * 600, 200 + o.carga * 600, 0.04, 'square', 0.03);
        if (!Entrada.tiene('fuego') || o.carga >= 1) {
          const f = o.carga * POTENCIA, vel = (3 + f * 14) * ALCANCE_LANZA;
          for (const p of todos) {
            if (p.estado !== 'suelo' && p.estado !== 'aire') continue;
            const [hx, hy] = manoDe(p), a = o.ang * Math.PI / 180;
            J.obj.push({ tipo: 'trodebac', x: hx, y: hy, vx: p.dir * Math.cos(a) * vel, vy: Math.sin(a) * vel, t: 0, dueño: p, activo: true, r: 3, giro: p.dir * 0.3, rot: 0 });
            p.accion = { pose: 'lanza1', t: 18 };
          }
          SONIDO.aire(); chasquido(0.3, 0.2, 1500);
          o.tiros++; o.carga = null;
          rotulo(o.tiros < DESPERTA_TIROS ? `¡${o.tiros}!` : '¡Y CINCO!', J.cam.x, J.cam.y - 80, { tam: 2.5, grad: DEGRADADO.fuego, vida: 50 });
        }
      }
      if (o.tiros >= DESPERTA_TIROS || o.t > DESPERTA_TIEMPO) { o.acabada = true; o.carga = null; }
    },
    dibuja(o) {
      if (o.acabada) return;
      const z = Math.max(Z(), 0.6 * U);   // que se vean aunque la cámara esté lejos
      // la mira de cada uno, como la del jugador
      for (const p of despertaQuien()) {
        if (p.estado !== 'suelo') continue;
        const [hx, hy] = manoDe(p), a = o.ang * Math.PI / 180, dx = p.dir * Math.cos(a), dy = Math.sin(a);
        const [mx, my] = aPantalla(hx + dx * 70, hy + dy * 70);
        g.strokeStyle = p.eq.col; g.lineWidth = Math.max(2, 2 * z);
        g.beginPath(); g.arc(mx, my, 6 * z, 0, 7); g.moveTo(mx - 10 * z, my); g.lineTo(mx - 3 * z, my); g.moveTo(mx + 3 * z, my); g.lineTo(mx + 10 * z, my); g.moveTo(mx, my - 10 * z); g.lineTo(mx, my - 3 * z); g.moveTo(mx, my + 3 * z); g.lineTo(mx, my + 10 * z); g.stroke();
        if (o.carga !== null) {
          const [bx, by] = aPantalla(p.x, p.y + 8);
          g.fillStyle = '#1a0f1f'; g.fillRect(bx - 16 * z, by, 32 * z, 4 * z); g.fillStyle = '#ff8a2a'; g.fillRect(bx - 15 * z, by + z, 30 * z * o.carga, 2 * z);
        }
      }
      txt('TROS: ' + (DESPERTA_TIROS - o.tiros), PW - 14 * U, PH - 76 * U, { tam: 1.5, col: '#ffb040', alinea: 'der', sombra: true });
      txt(String(Math.max(0, Math.ceil((DESPERTA_TIEMPO - o.t) / 60))), PW - 14 * U, PH - 58 * U, { tam: 1.5, col: '#ffffff', alinea: 'der', sombra: true });
    },
  },
});

{
  const grupo = n => GRUPOS.find(gr => gr.nombre === n);
  grupo('SUPERDESTRUCTIVAS').ids.push('desperta');
  Object.assign(DESTRUCCION, { desperta: 8.1 });
  const orden = a => { const gi = GRUPOS.findIndex(gr => gr.nombre === grupoDe(a)), ii = GRUPOS[gi].ids.indexOf(a.id); return gi * 1000 + (ii < 0 ? 500 + ARMAS.indexOf(a) : (DESTRUCCION[a.id] ?? 5) * 20 + ii); };
  const ord = [...ARMAS].sort((a, b) => orden(a) - orden(b));
  ARMAS.length = 0; ARMAS.push(...ord);
}
