'use strict';
// Pruebas automáticas (solo con ?prueba=...): ?demo=partida&pasos=N&prueba=coet dispara esa arma en cada turno
const Prueba = {
  paso() {
    const id = PARAMS.get('prueba'), c = J.actual;
    if (!ARMA[id]) return;
    if (J.pantalla !== 'partida' || !c) return;
    if (J.fase === 'turno' && J.faseT === 3) {
      c.eq.arma = id; c.eq.municion[id] = 9; c.angulo = +(PARAMS.get('angulo') || -40);
      const otro = J.cucs.filter(o => o.eq !== c.eq && o.vida > 0).sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x))[0];
      if (otro) c.dir = otro.x > c.x ? 1 : -1;
      if (otro && PARAMS.has('dist')) {   // pone al rival a esa distancia, en el suelo
        const x = c.x + c.dir * +PARAMS.get('dist');
        let y = 40; while (y < AGUA_Y && (chocaCuerpo(x, y) || !pisa(x, y))) y++;
        otro.x = x; otro.y = y; otro.estado = 'suelo';
      }
      this.pulsa = ARMA[id].tipo === 'carga' ? 45 : 2;
      J.registro = { arma: id, eqArma: c.eq.arma, municion: c.eq.municion[id], angulo: c.angulo, dir: c.dir, x: c.x, y: c.y };
      if (ARMA[id].tipo === 'objetivo') this.otra = 10;
    }
    if (this.pulsa > 0) { teclasAbajo.add('Space'); if (--this.pulsa === 0) teclasAbajo.delete('Space'); else if (this.pulsa === 44 || ARMA[id].tipo !== 'carga') teclasToque.add('Space'); }
    if (this.otra > 0 && --this.otra === 0) {
      const o = id === 'masaje' ? (PARAMS.has('companero') ? c.eq.cucs.find(x => x !== c && x.vida > 0) : c) : J.cucs.filter(o => o.eq !== c.eq && o.vida > 0).sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x))[0];
      if (J.cursor && o) {
        if ((id === 'grua' && J.cursor.presa) || (id === 'ovni' && J.cursor.presas)) { J.cursor.x = clamp(o.x + 260, 50, MW - 50); J.cursor.y = 150; }
        else if (id === 'alcantarilla' && J.cursor.presa) { for (let d = 40; d < 600; d += 6) for (const x of [c.x - d, c.x + d]) { const y = Terreno.sueloBajo(x, c.y - 200); if (J.cursor.x === undefined || !J.cursor.ok) if (sueloAlcantarilla(x, y - 4) !== null) { J.cursor.x = x; J.cursor.y = y - 4; J.cursor.ok = true; } } }
        else if (id === 'alcantarilla') { J.cursor.x = o.x; J.cursor.y = o.y - 20; this.otra = 20; }
        else { J.cursor.x = o.x; J.cursor.y = o.y - (id === 'masaje' || id === 'grua' || id === 'ovni' ? 30 : +(PARAMS.get('alto') ?? 120)); if (id === 'grua' || id === 'ovni') this.otra = 20; }
      }
      // armas nuevas: dónde se pone el cursor respecto al rival más cercano
      const AJUSTE = { ascensor: [0, -30], trampa: [30, -20], planta: [40, -20], avispero: [50, -60], amplificador: [-120, -20], portales: [60, -80] };
      if (J.cursor && o && AJUSTE[id]) { J.cursor.x = o.x + AJUSTE[id][0]; J.cursor.y = o.y + AJUSTE[id][1]; }
      if (J.cursor && id === 'dragon') { J.cursor.x = 30; J.cursor.y = AGUA_Y - 20; }
      teclasToque.add('Space');
      if (id === 'forca') this.forca = 8;
    }
    // la força: después de la diana, apunta y carga
    if (this.forca > 0 && --this.forca === 0) this.pulsa = 45;
    // el dron va a la derecha y suelta la bomba; el patinete corre
    const t = J.faseT;
    // el ovni: espera, abduce, va a la derecha un rato y los suelta
    if (id === 'ovni' && J.fase === 'control') { if (!this.ovniT) this.ovniT = J.t; const d = J.t - this.ovniT; if (d === 30 || d === 150) teclasToque.add('Space'); if (d === 60) teclasAbajo.add('ArrowRight'); if (d === 140) teclasAbajo.delete('ArrowRight'); }
    if (id === 'ovni' && J.fase !== 'control') this.ovniT = 0;
    // la nube: sube un poco, va hacia el rival y se queda
    if (id === 'kinton' && J.fase === 'control') { if (!this.kT) this.kT = J.t; const d = J.t - this.kT; if (d === 5) { teclasAbajo.add('ArrowUp'); teclasAbajo.add(c.dir > 0 ? 'ArrowRight' : 'ArrowLeft'); } if (d === 50) teclasAbajo.delete('ArrowUp'); if (d === 120) { teclasAbajo.delete('ArrowRight'); teclasAbajo.delete('ArrowLeft'); } if (d === 160) teclasToque.add('Space'); }
    if (id === 'kinton' && J.fase !== 'control') this.kT = 0;
    if (id === 'dron' && J.fase === 'control') { if (!this.dronT) this.dronT = J.t; const d = J.t - this.dronT; if (d === 5) teclasAbajo.add(J.actual.dir > 0 ? 'ArrowRight' : 'ArrowLeft'); if (d === 70) { teclasAbajo.delete('ArrowRight'); teclasAbajo.delete('ArrowLeft'); teclasToque.add('Space'); } }
    if (id === 'piara' && J.faseT > 0 && [70, 110, 150].includes(J.faseT) && J.fase === 'retirada') teclasToque.add('Space');
    if (id === 'humareda' && J.fase === 'turno') { if (t === 120) teclasAbajo.add(c.dir > 0 ? 'ArrowRight' : 'ArrowLeft'); if (t === 260) { teclasAbajo.delete('ArrowRight'); teclasAbajo.delete('ArrowLeft'); } }
    if (id === 'patinete' && J.fase === 'turno') { if (t === 10) teclasAbajo.add(c.dir > 0 ? 'ArrowRight' : 'ArrowLeft'); if (t === 200) { teclasAbajo.delete('ArrowRight'); teclasAbajo.delete('ArrowLeft'); } }
    if (J.fase === 'turno' && t % 30 === 0) { if (!Array.isArray(J.registro)) J.registro = []; J.registro.push([t, J.fase, J.cucs.map(o => o.vida).join(' '), J.aviso && J.aviso.texto, J.cursor && Math.round(J.cursor.x) + ',' + Math.round(J.cursor.y)]); }
  },
};
if (PARAMS.get('prueba') === 'menu') Prueba.paso = function () { if (J.fase === 'turno' && J.faseT === 3) { J.menuArmas = true; J.actual.eq.municion.forca = 1; J.lista = listaArmas(J.actual); J.selArma = J.lista.length - 1; } };
if (PARAMS.get('prueba') === 'fin') Prueba.paso = function () { if (J.fase === 'turno' && J.faseT === 3) { const e = J.equipos.find(e => e !== J.actual.eq); e.cucs.forEach(c => { c.vida = 0; }); J.fase = 'espera'; } };
if (PARAMS.has('vidas')) { const v = PARAMS.get('vidas').split(',').map(Number); const o = Prueba.paso.bind(Prueba); Prueba.paso = function (i) { if (i === 5) J.cucs.forEach((c, k) => { c.vida = c.vidaVista = v[k % v.length]; }); o(i); }; }
// ?estados=moco,borracho,dormido,veneno: todos empiezan con esos estados
if (PARAMS.has('estados')) { const e = PARAMS.get('estados').split(','); const o = Prueba.paso.bind(Prueba); Prueba.paso = function (i) { if (i === 5) J.cucs.forEach(c => { if (e.includes('moco')) c.moco = 2; if (e.includes('borracho')) c.borracho = 2; if (e.includes('dormido')) { c.dormido = 1; c.durmiendo = true; } if (e.includes('veneno')) c.veneno = { d: 4, n: 3 }; }); o(i); }; }
// ?prueba=mecha: abre el menú, elige la traca, sube la mecha con flechas, confirma; luego prueba la tecla 2 y el avance de la tele
if (PARAMS.get('prueba') === 'mecha') Prueba.paso = function () {
  if (J.fase !== 'turno') return;
  const t = J.faseT, k = c => teclasToque.add(c), eq = J.actual.eq;
  if (t === 3) { eq.municion.traca = 9; J.menuArmas = true; J.lista = listaArmas(J.actual); J.selArma = J.lista.findIndex(a => a.id === 'traca'); }
  if (t === 6) k('Space');
  if (t === 10 || t === 14) k('ArrowRight');
  if (t === 18) J.registro = ['selector ' + J.mechaSel.v];
  if (t === 22) k('Enter');
  if (t === 26) J.registro.push('elegida ' + eq.arma + ' ' + mechaDe(eq, 'traca'));
  if (t === 30) k('Digit2');
  if (t === 34) J.registro.push('tecla2 ' + mechaDe(eq, 'traca'));
  if (t === 38) k('MediaFastForward');
  if (t === 42) { J.registro.push('avance ' + mechaDe(eq, 'traca')); console.log(J.registro.join(' | ')); document.title = J.registro.join(' | '); }
};
// ?arma=farola: todos los equipos llevan esa arma elegida (para ver cómo se ve en la mano)
if (PARAMS.has('arma')) { const o = Prueba.paso.bind(Prueba); Prueba.paso = function (i) { if (i === 5) J.equipos.forEach(e => { e.arma = PARAMS.get('arma'); e.municion[e.arma] = 9; }); o(i); }; }
// ?prueba=ninja: lanza la cuerda (como prueba=cuerda), se balancea a la derecha, la acorta y se suelta
if (PARAMS.get('prueba') === 'ninja') { const base = Prueba.paso.bind(Prueba); PARAMS.set('prueba', 'cuerda'); Prueba.paso = function (i) {
  base(i);
  if (J.fase !== 'turno' || !J.actual) return;
  const t = J.faseT, c = J.actual;
  if (t === 12) J.registro = [];
  if (t > 12 && t % 15 === 0) J.registro.push([t, c.estado, Math.round(c.x), Math.round(c.y), c.cuerda ? Math.round(c.cuerda.L) : 0]);
  if (t === 10) teclasAbajo.add('ArrowLeft');
  if (t === 70) teclasAbajo.add('ArrowUp');
  if (t === 100) teclasAbajo.delete('ArrowUp');
  if (t === 120) { teclasAbajo.delete('ArrowLeft'); teclasAbajo.add('ArrowRight'); }
  if (t === 170) { teclasAbajo.delete('ArrowRight'); teclasToque.add('Space'); }
}; }
// ?prueba=saltos: un salto normal, luego una voltereta (doble pulsación), luego anda contra un escalón
if (PARAMS.get('prueba') === 'saltos') Prueba.paso = function () {
  if (J.fase !== 'turno' || !J.actual) return;
  const t = J.faseT, c = J.actual;
  if (!Array.isArray(J.registro)) J.registro = [];
  if (t % 6 === 0 && t < 260) J.registro.push([t, c.estado, poseDe(c), Math.round(c.x), Math.round(c.y), +(c.rot || 0).toFixed(2)]);
  if (t === 5) teclasToque.add('Enter');
  if (t === 90) teclasToque.add('Enter');
  if (t === 96) teclasToque.add('Enter');
};
// ?prende=N: en el fotograma N del turno, todas las bombonas reciben un golpe
if (PARAMS.has('prende')) { const o = Prueba.paso.bind(Prueba); Prueba.paso = function (i) { o(i); if (J.fase !== 'pantalla' && J.faseT === +PARAMS.get('prende')) for (const b of J.obj) if (b.tipo === 'bombona') OBJETOS.bombona.explosion(b); }; }
// ?paraguas=1: el que juega abre el paraguas al empezar (para ver cómo cae con el muelle)
if (PARAMS.has('paraguas')) { const o = Prueba.paso.bind(Prueba); Prueba.paso = function (i) { o(i); if (J.fase === 'turno' && J.faseT === 2) J.actual.paraguas = true; }; }
// ?revienta=N: N fotogramas después de disparar vuelve a pulsar (la Salida explota en el aire)
if (PARAMS.has('revienta')) { const o = Prueba.paso.bind(Prueba); Prueba.paso = function (i) { o(i); if (J.fase === 'retirada' && J.faseT === +PARAMS.get('revienta')) teclasToque.add('Space'); if (J.obj.some(b => b.tipo === 'coet') && !this.visto) { this.visto = true; this.t0 = J.t; } }; }
// ?prueba=manos: todos los personajes en fila apuntando con el arma del equipo (para revisar cómo la cogen)
if (PARAMS.get('prueba') === 'manos') { Prueba.paso = function () { if (J.pantalla !== 'partida' || !J.cucs) return; poseDe = () => 'apunta0';
  J.cucs.forEach((c, i) => { c.x = 300 + i * 70; c.y = Terreno.sueloBajo(300 + i * 70, 0); c.vx = c.vy = 0; c.estado = 'suelo'; c.congelado = true; c.dir = 1; c.angulo = -20; });
  J.cam.x = 300 + J.cucs.length * 35; J.cam.y = J.cucs[0].y - 60; J.reloj = 99; J.equipos.forEach(e => { e.arma = PARAMS.get('arma') || 'coet'; });
}; }
// ?prueba=migas: pega trocitos sueltos junto a un agujero y comprueba que desaparecen (los grandes no)
if (PARAMS.get('prueba') === 'migas') Prueba.paso = function () {
  if (J.pantalla !== 'partida' || J.registro) return;
  const cuenta = (x, y, w, h) => { let n = 0; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) n += Terreno.mascara[j * MW + i] ? 1 : 0; return n; };
  const bloque = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').fillStyle = '#888'; c.getContext('2d').fillRect(0, 0, w, h); return c; };
  const x = 900, y = 120;
  Terreno.pega(bloque(10, 10), x + 25, y, 0); Terreno.pega(bloque(40, 40), x - 40, y, 0);
  const antes = [cuenta(x + 15, y - 10, 20, 20), cuenta(x - 65, y - 25, 50, 50)];
  Terreno.agujero(x, y, 20, false);
  J.registro = { antes, despues: [cuenta(x + 15, y - 10, 20, 20), cuenta(x - 65, y - 25, 50, 50)] };
};
// ?prueba=atasco: le pega un bloque de tierra encima a un personaje y mira si sale solo
if (PARAMS.get('prueba') === 'atasco') Prueba.paso = function (i) {
  if (J.pantalla !== 'partida' || !J.cucs) return;
  const c = J.cucs[1];
  if (!this.hecho && J.fase === 'turno') { this.hecho = J.t; const b = document.createElement('canvas'); b.width = 40; b.height = 50; b.getContext('2d').fillStyle = '#888'; b.getContext('2d').fillRect(0, 0, 40, 50); Terreno.pega(b, c.x, c.y - 30, 0); J.registro = { antes: chocaCuerpo(c.x, c.y), x0: Math.round(c.x), y0: Math.round(c.y) }; }
  if (this.hecho && J.t - this.hecho === 30) Object.assign(J.registro, { despues: chocaCuerpo(c.x, c.y), x1: Math.round(c.x), y1: Math.round(c.y), estado: c.estado });
};
// ?prueba=pisatrampa: le ponen una trampa delante al del turno y anda hacia ella (y en su siguiente turno intenta andar)
if (PARAMS.get('prueba') === 'pisatrampa') Prueba.paso = function () {
  const c = J.actual; if (J.fase !== 'turno' || !c) return;
  const t = J.faseT;
  if (t === 3 && !J.cucs.some(o => o.atrapado) && !J.obj.some(o => o.tipo === 'trampa')) { const x = c.x + c.dir * 30; J.obj.push({ tipo: 'trampa', x, y: Terreno.sueloBajo(x, c.y - 40) - 5, vx: 0, vy: 0, r: 5, t: 0, activo: true }); }
  if (t === 40) teclasAbajo.add(c.dir > 0 ? 'ArrowRight' : 'ArrowLeft');
  if (t === 400) { teclasAbajo.delete('ArrowRight'); teclasAbajo.delete('ArrowLeft'); }
  if (t % 30 === 0) { if (!Array.isArray(J.registro)) J.registro = []; { const tr = J.obj.find(o => o.tipo === 'trampa'); J.registro.push([J.turnos, c.id, Math.round(c.x), Math.round(c.y), c.vida, !!c.atrapado, tr && [Math.round(tr.x), Math.round(tr.y), tr.suelo, tr.cerrada]]); } }
};
// ?prueba=rompe: pone una planta, una trampa y un avispero y les da con escopeta, explosión, coet y se mira la planta llegar abajo
if (PARAMS.get('prueba') === 'rompe') Prueba.paso = function () {
  const c = J.actual; if (J.fase !== 'turno' || !c || this.fin) return;
  const t = J.faseT, R = J.registro = J.registro || {};
  const ver = () => J.obj.filter(o => ['planta', 'trampa', 'avispero'].includes(o.tipo)).map(o => [o.tipo, !o.muerto, o.vida ?? null]);
  if (t === 3) {
    const x = c.x + 200, y = Terreno.sueloBajo(x, c.y - 200);
    J.obj.push({ tipo: 'trampa', x: c.x - 150, y: Terreno.sueloBajo(c.x - 150, c.y - 200) - 5, vx: 0, vy: 0, r: 5, t: 0, activo: true });
    J.obj.push({ tipo: 'avispero', x: c.x - 300, y: Terreno.sueloBajo(c.x - 300, c.y - 200) - 9, cae: true, vx: 0, vy: 0, r: 9, t: 0, ultimo: new Map(), enfado: 0 });
    J.obj.push({ tipo: 'planta', x, y, alto: 220, crece: 220, vida: 100, mordidos: new Map(), dueño: null, t: 100, activo: true });
    R.inicio = ver();
  }
  if (t === 60) { const tr = J.obj.find(o => o.tipo === 'trampa'); R.escopetaTrampa = golpeaObjetos(tr.x, tr.y - 2, 10); R.trasEscopeta = ver(); }
  if (t === 70) { const p = J.obj.find(o => o.tipo === 'planta'); R.dbg = [p.x, p.y, p.alto, !!p.bocado, OBJETOS.planta.puntos(p).map(q => q.map(Math.round)), OBJETOS.planta.distancia(p, p.x + 2, p.y - p.alto * 0.5)]; R.escopetaPlanta = golpeaObjetos(p.x + 2, p.y - p.alto * 0.5, 10); R.trasEscopeta2 = ver(); }
  if (t === 80) { const p = J.obj.find(o => o.tipo === 'planta'); explota(p.x + 30, p.y - p.alto * 0.8, 30, 0); R.trasExplosion = ver(); }
  if (t === 90) { const a = J.obj.find(o => o.tipo === 'avispero'); J.obj.push({ tipo: 'coet', x: a.x - 60, y: a.y - 12, vx: 6, vy: 0, rot: 0, t: 7, activo: true }); }
  if (t === 110) { R.trasCoet = ver(); this.fin = true; }
};
// con ?prueba=splinter: apunta el túnel de la rata y mira luego si está hueco
if (PARAMS.get('prueba') === 'splinter') { const antes = Prueba.paso; Prueba.paso = function () { antes.call(this); const r = J.obj.find(o => o.tipo === 'rata'); if (r) this.rata = r; if (this.rata && J.t % 20 === 0) { const q = this.rata; J.registro = { modo: q.modo, xy: [q.x, q.y].map(Math.round), t: q.t, n: q.perfil.length, pf: q.perfil[Math.round(Math.abs(q.x - q.x0) / 4)], hondo: q.hondo, sol: Terreno.solido(q.x, q.y - 14), sup: Math.round(Terreno.sueloBajo(q.x, q.y - 120)) }; } }; }
// ?prueba=niveles: qué armas hay en cada nivel y su destrucción
if (PARAMS.get('prueba') === 'niveles') Prueba.paso = function () { J.registro = ARMAS.filter(a => a.tipo !== 'pronto').map(a => [a.id, nivelDe(a), DESTRUCCION[a.id] ?? null, a.municion === Infinity ? 'inf' : a.municion]); };
// ?prueba=ciego: al del turno le ponen la bandera del Amunt como si se la hubieran puesto antes
if (PARAMS.get('prueba') === 'ciego') Prueba.paso = function () { const c = J.actual; if (J.fase === 'inicio' && c && !this.hecho) { this.hecho = 1; c.bandera = true; J.obj.push({ tipo: 'bandera', c, t: 0, puesta: J.turnos - 1 }); } J.registro = { musica: Musica.actual, ciego: J.obj.some(o => o.tipo === 'bandera' && o.ciego), actual: c && c.id, fase: J.fase }; };
// ?prueba=galeria: todos en fila, para ver cómo quedan (con &gusano=1, los gusanos)
if (PARAMS.get('prueba') === 'galeria') Prueba.paso = function () {
  if (J.pantalla !== 'partida' || !J.cucs) return;
  const x0 = 1300, y0 = 300;
  const ids = Object.keys(SPRITES_DATOS.personajes), des = PARAMS.has('desde') ? +PARAMS.get('desde') : -1;
  J.cucs.forEach((c, i) => { if (des >= 0 && ids[des + i]) c.id = ids[des + i]; c.x = x0 + (i - J.cucs.length / 2) * 60; c.y = y0; c.estado = 'suelo'; c.vx = c.vy = 0; c.congelado = true; });
  J.cam.x = x0; J.cam.y = y0 - 40; J.cam.z = 2.4; J.manual = 1e9;
};
// ?prueba=wallapop&rompecaja=1: cuando hay una caja de Wallapop, le explota algo al lado y se apunta qué le pasa al de dentro
if (PARAMS.has('rompecaja')) { const antes = Prueba.paso; Prueba.paso = function (i) { antes.call(this, i); const o = J.obj.find(o => o.tipo === 'paquete' && !o.muerto); if (o && !this.roto && o.t === 40) { this.roto = o.cuc; this.vidaAntes = o.cuc.vida; explota(o.x + 10, o.y - 10, 30, 30); } if (this.roto) J.registro = { id: this.roto.id, enviado: !!this.roto.enviado, invisible: !!this.roto.invisible, vida: [this.vidaAntes, this.roto.vida], estado: this.roto.estado }; }; }
