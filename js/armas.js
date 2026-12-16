'use strict';
// =====================================================================
//  ARMAS: las básicas que tiene todo el mundo, sus proyectiles y objetos,
//  las explosiones y las partículas.
//  tipo: carga (mantener para más fuerza) · apunta (dispara al momento) · deja (lo suelta a los pies)
//        objetivo (se elige un sitio con un cursor) · usa (cambia lo que hace el cuc) · accion
// =====================================================================

const G = 0.2;   // gravedad (unidades por fotograma al cuadrado)

const ARMAS = [
  { id: 'coet', nombre: 'SALIDA', tipo: 'carga', municion: Infinity, desc: 'COHETE QUE EXPLOTA EN UNA PALMERA DE CHISPAS. PULSA DISPARA OTRA VEZ PARA EXPLOTARLO EN EL AIRE.' },
  { id: 'trodebac', nombre: 'TRO DE BAC', tipo: 'carga', municion: Infinity, desc: 'SE LANZA Y EXPLOTA AL TOCAR EL SUELO.' },
  { id: 'traca', nombre: 'TRACA', tipo: 'carga', municion: 3, desc: 'EXPLOTA Y SUELTA UNA RISTRA DE PETARDOS.' },
  { id: 'masclet', nombre: 'MASCLET', tipo: 'deja', municion: 2, desc: 'DÉJALO Y CORRE. EXPLOTA A LOS 5 SEGUNDOS.' },
  { id: 'escopeta', nombre: 'ESCOPETA DE CORCHOS', tipo: 'apunta', municion: Infinity, desc: 'DOS DISPAROS. EMPUJA MUCHO.' },
  { id: 'avioneta', nombre: 'AVIONETA', tipo: 'objetivo', municion: 1, desc: 'SUELTA PELOTAS DE PLAYA QUE REBOTAN DOS VECES.' },
  { id: 'mierda', nombre: 'MIERDA DE PERRO', tipo: 'deja', municion: 2, desc: 'QUIEN SE ACERQUE, LA PISA. Y EXPLOTA.' },
  { id: 'carro', nombre: 'CARRO DEL SÚPER', tipo: 'deja', municion: 1, desc: 'VA SOLO. DISPARA OTRA VEZ PARA HACERLO EXPLOTAR.' },
  { id: 'punyo', nombre: 'PUÑETAZO', tipo: 'directo', municion: Infinity, desc: 'MANDA AL DE DELANTE POR LOS AIRES.' },
  { id: 'patada', nombre: 'PATADA VOLADORA', tipo: 'directo', municion: Infinity, desc: 'LO LANZA RECTO Y LEJOS. IDEAL PARA TIRAR AL AGUA.' },
  { id: 'alcantarilla', nombre: 'ALCANTARILLA', tipo: 'objetivo', municion: 2, desc: 'SE METE POR UNA TAPA Y SALE DONDE ELIJAS.' },
  { id: 'extintor', nombre: 'EXTINTOR', tipo: 'usa', municion: 2, desc: 'LA MOCHILA PROPULSORA: VUELA A CHORROS DE ESPUMA.' },
  { id: 'pale', nombre: 'PALÉ', tipo: 'objetivo', municion: 3, desc: 'PON UN PUENTE O UNA PARED. NO GASTA EL TURNO.' },
  { id: 'martillo', nombre: 'MARTILLO NEUMÁTICO', tipo: 'usa', municion: 2, desc: 'CAVA UN TÚNEL HACIA ABAJO.' },
  { id: 'pasar', nombre: 'PASAR TURNO', tipo: 'accion', municion: Infinity, desc: 'NO HACE NADA. A VECES ES LO MEJOR.' },
  { id: 'toalla', nombre: 'TIRAR LA TOALLA', tipo: 'accion', municion: Infinity, desc: 'TU EQUIPO SE RINDE.' },
];
const ARMA = Object.fromEntries(ARMAS.map(a => [a.id, a]));

// ---------------------------------------------------------------------
//  Partículas (en el mundo)
// ---------------------------------------------------------------------
function particula(p) { J.part.push({ vx: 0, vy: 0, t: 0, vida: 40, r: 3, g: 0, ...p }); }
function pasoParticulas() {
  for (const p of J.part) {
    if (p.cara) {
      const [x, y] = posicionSangreCara(p.cara);
      p.x += x; p.y += y; p.cara = null;
      continue;
    }
    p.t++; p.vy += p.g; p.vx += (p.viento ? J.viento * 0.02 : 0); p.x += p.vx; p.y += p.vy;
    if (p.tipo === 'humo') { p.vx *= 0.97; p.vy *= 0.97; p.r += 0.25; }
    if (p.tipo === 'fuego') { p.vx *= 0.9; p.vy *= 0.9; p.r += 0.4; }
    if (p.tipo === 'tierra' && p.y > AGUA_Y) p.t = p.vida;
    if ((p.tipo === 'tierra' || p.tipo === 'chispa' || p.tipo === 'gota' || p.tipo === 'sangre') && p.g && Terreno.solido(p.x, p.y)) { p.vx *= -0.3; p.vy *= -0.3; p.g = 0; p.vida = Math.min(p.vida, p.t + 25); }
  }
  J.part = J.part.filter(p => p.t < p.vida);
  if (J.part.length > 900) J.part.splice(0, J.part.length - 900);
}
function dibujaParticulas() {
  for (const p of J.part) {
    const [x, y] = aPantalla(p.x, p.y), r = p.r * Z(), f = p.t / p.vida;
    if (x < -50 || y < -50 || x > PW + 50 || y > PH + 50) continue;
    g.globalAlpha = p.tipo === 'humo' ? 0.55 * (1 - f) : p.tipo === 'fuego' ? 1 - f * 0.8 : 1 - f * f;
    if (p.tipo === 'fuego') g.fillStyle = f < 0.2 ? '#fff6c2' : f < 0.45 ? '#ffb000' : f < 0.7 ? '#e83a2c' : '#3a2a2a';
    else if (p.tipo === 'humo') g.fillStyle = p.col || '#6a6470';
    else g.fillStyle = p.col || '#ffe070';
    if (p.tipo === 'sangre') {
      const velocidad = Math.hypot(p.vx, p.vy);
      const largo = r * (1 + Math.min(1.1, velocidad / 5));
      g.save(); g.translate(x, y); g.rotate(Math.atan2(p.vy, p.vx));
      // El extremo que avanza es redondo, con una cola fina detrás.
      g.beginPath(); g.moveTo(-largo, 0);
      g.quadraticCurveTo(r * 0.35, -r, largo * 0.55, -r * 0.43);
      g.quadraticCurveTo(largo * 1.15, 0, largo * 0.55, r * 0.43);
      g.quadraticCurveTo(r * 0.1, r, -largo, 0); g.fill();
      if (r >= 1.8) {
        g.fillStyle = '#e76862';
        g.beginPath(); g.ellipse(largo * 0.45, -r * 0.28, r * 0.27, r * 0.13, 0, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    } else if (p.tipo === 'tierra' || p.tipo === 'corcho') g.fillRect(x - r, y - r, r * 2, r * 2);
    else if (p.tipo === 'corazon') corazon(x, y, r, p.col);
    else { g.beginPath(); g.arc(x, y, Math.max(0.8, r), 0, Math.PI * 2); g.fill(); }
  }
  g.globalAlpha = 1;
}
// Textos que flotan en el mundo (daño, ¡PUM!...)
function rotulo(texto, x, y, op = {}) { J.rotulos.push({ texto, x, y, t: 0, vida: op.vida || 70, col: op.col || '#ffffff', tam: op.tam || 1, sube: op.sube ?? 0.5, grad: op.grad }); }

// ---------------------------------------------------------------------
//  Explosiones
// ---------------------------------------------------------------------
// alcance de las explosiones sobre los personajes (un 20% más que el radio más medio personaje) y cómo cae su fuerza
const ALCANCE_ONDA = 1.2;
const caidaOnda = (d, alcance) => Math.pow(Math.max(0, 1 - d / alcance), 1.5);
// cuánto empuja una explosión según su tamaño: las pequeñas como siempre, las grandes crecen mucho menos y con tope
// (antes 2 + r/7 sin límite: el masclet lanzaba a 12.6 y el de 20 pavos a 32, se iban al otro lado del mapa)
const EMPUJE_MAX = 11;
const empujeOnda = r => Math.min(EMPUJE_MAX, 2 + Math.min(r, 40) / 7 + Math.max(0, r - 40) / 25);
function explota(x, y, r, dano, op = {}) {
  J.explosion = { x, y, r, dano, empuje: op.empuje ?? 1 };   // para los objetos que reparten el daño por su cuenta (la caja de Wallapop)
  if (y > AGUA_Y + 6) { chapuzon(x, r); return; }
  Terreno.agujero(x, y, r * (op.agujero ?? 1));
  J.temblor = Math.max(J.temblor, r / 5);
  if (!(J.foco && J.foco.c && J.t - J.foco.t < 5)) J.foco = { x, y, t: J.t };   // la cámara se queda a ver qué pasa
  for (const o of J.obj) if (o.tipo === 'sushi' && Math.hypot(o.x - x, o.y - y) < r) { o.muerto = true; for (let k = 0; k < 5; k++) particula({ tipo: 'gota', x: o.x, y: o.y, vx: rnd(-2, 2), vy: rnd(-3, -1), g: G, r: 1.5, vida: 30, col: '#9ab86a' }); }
  const col = Terreno.esc.capas.tierra[0];
  for (let i = 0; i < r / 2; i++) { const a = rnd(0, 6.28), v = rnd(0.5, 3); particula({ tipo: 'fuego', x: x + Math.cos(a) * rnd(0, r * 0.4), y: y + Math.sin(a) * rnd(0, r * 0.4), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.5, r: rnd(r * 0.15, r * 0.3), vida: rnd(18, 32) }); }
  for (let i = 0; i < r / 3; i++) particula({ tipo: 'humo', x: x + rnd(-r / 2, r / 2), y: y + rnd(-r / 2, r / 3), vx: rnd(-0.6, 0.6), vy: rnd(-1.4, -0.4), r: rnd(r * 0.15, r * 0.3), vida: rnd(50, 90), viento: true });
  for (let i = 0; i < r * 0.7; i++) { const a = rnd(3.4, 6.0), v = rnd(2, 6); particula({ tipo: 'tierra', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: G, r: rnd(1.2, 2.6), vida: rnd(50, 90), col: pick([col, Terreno.esc.capas.tierra[1], Terreno.esc.capas.piedra[0]]) }); }
  for (let i = 0; i < 10; i++) { const a = rnd(0, 6.28), v = rnd(3, 7); particula({ tipo: 'chispa', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: G * 0.6, r: 1.3, vida: rnd(15, 30) }); }
  J.destellos.push({ x, y, r: r * 1.4, t: 0 });
  if (op.texto !== false) rotulo(op.texto || pick(['¡PUM!', '¡BUM!', '¡CATAPUM!', '¡PATAPAM!', '¡BOOM!']), x, y - r * 0.6, { tam: r > 50 ? 3 : 2, grad: DEGRADADO.fuego, vida: 45, sube: 0.8 });
  r > 40 ? SONIDO.boom() : SONIDO.fuerte();
  if (dano > 0) {
    const cerca = J.cucs.some(c => vivo(c) && Math.hypot(c.x - x, c.y - y) < 38);
    const desdeArriba = J.cucs.some(c => vivo(c) && y < c.y - ALTO_CUC && Math.hypot(c.x - x, c.y - ALTO_CUC / 2 - y) < ALCANCE_ONDA * (r + ALTO_CUC / 2));
    if (cerca) muestraCita(['cagat', 'oigo', 'malament'], 1, 0.35);
    else if (desdeArriba) muestraCita(['enganyifa', 'cagat'], 1, 0.35);
    else if (r >= 70) muestraCita(['oigo', 'follon'], 1, 0.3);
  }
  // a quién le llega
  const equiposGolpeados = new Map();
  for (const c of J.cucs) {
    if (c.estado === 'muerto' || c.estado === 'ahogado') continue;
    const cx = c.x, cy = c.y - ALTO_CUC / 2;
    // si revienta encima del cuerpo (impacto directo) cuenta como en el centro, venga de lado o cayendo en la cabeza
    const encima = Math.abs(x - c.x) < 15 && y > c.y - ALTO_CUC - 6 && y < c.y + 6;
    const d = encima ? Math.min(10, Math.hypot(cx - x, cy - y)) : Math.hypot(cx - x, cy - y), alcance = ALCANCE_ONDA * (r + ALTO_CUC * 0.5);
    if (d > alcance) continue;
    // la onda pierde fuerza deprisa con la distancia y en el borde ya no hace nada
    const f = caidaOnda(d, alcance);
    const acumulado = op.dañoCompartido?.porCuc;
    const previo = acumulado?.get(c) ?? 0;
    const restante = op.dañoCompartido ? op.dañoCompartido.maximo - previo : Infinity;
    const n = Math.min(op.tope ?? Infinity, restante, Math.round(dano * f));
    if (n > 0) {
      const vidaAntes = c.vida;
      daña(c, n);
      if (acumulado) acumulado.set(c, previo + vidaAntes - c.vida);
      if (c.vida < vidaAntes) {
        equiposGolpeados.set(c.eq, (equiposGolpeados.get(c.eq) || 0) + 1);
        if (acumulado && previo < 50 && acumulado.get(c) === 50) muestraCita(['en-to-lo-negro', 'tela-eh-tela', 'maravilloso-espectacular'], 5, 0.6);
        if (c === op.dueno) muestraCita(['consta', 'tragame', 'houston'], 3);
      }
    }
    const nx = (cx - x) / (d || 1), ny = (cy - y) / (d || 1);
    const fuerza = (op.empuje ?? 1) * empujeOnda(r) * f;
    if (f > 0.03) empuja(c, nx * fuerza, ny * fuerza - 3.2 * f);
  }
  if (J.enParejas && J.equipos.some(e => equiposGolpeados.has(e) && [...equiposGolpeados.keys()].some(o => o !== e && aliados(o, e)))) muestraCita(['que-esteu-fent', 'aixo-quina-broma-es', 'dispensi'], 4);
  if ([...equiposGolpeados.values()].some(n => n >= 2)) muestraCita(['nosPegan', 'hostias', 'follon'], 2);
  // los objetos también saltan, y las mierdas y masclets cercanos se disparan
  for (const o of J.obj) {
    if (o.muerto) continue;
    const d = OBJETOS[o.tipo].distancia ? OBJETOS[o.tipo].distancia(o, x, y) : Math.hypot(o.x - x, o.y - y);   // la planta mira todo el tallo
    if (d > r * 1.8) continue;
    if (o.tipo === 'mierda' && !o.pisada) {
      o.pisada = true; o.cuenta = 30;
      o.encadenada = true;
      if (J.jugada && !J.jugada.cerrada) {
        J.jugada.trampas = (J.jugada.trampas || 0) + 1;
        if (J.jugada.trampas === 2) muestraCita(['mala-llet-eh', 'enganyifa', 'todo-eso-es-una-burda-manipulacion'], 5);
      }
    }
    if (OBJETOS[o.tipo].explosion && d < r + 12) OBJETOS[o.tipo].explosion(o);
    if (o.fisica) { const f = 1 - d / (r * 1.8); o.vx += (o.x - x) / (d || 1) * f * 5; o.vy += ((o.y - y) / (d || 1) * f - 0.5) * 5; o.suelo = false; }
  }
  // lo que queda flotando por encima del agujero ya no está apoyado
  for (const c of J.cucs) if (c.estado === 'suelo' && !pisa(c.x, c.y)) c.estado = 'aire';
  for (const o of J.obj) if (o.fisica) o.suelo = false;
}
function palmeraCoet(x, y) {
  explota(x, y, 34, 40, { texto: '¡PALMERA!' });
  J.destellos.push({ x, y, r: 70, t: 0 });
  for (let k = 0; k < 22; k++) {
    const a = -Math.PI / 2 + (k / 21 - 0.5) * 2.8 + rnd(-0.1, 0.1), v = rnd(2.6, 4.6);
    J.obj.push({ tipo: 'chispazo', x, y: y - 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, activo: true, quemados: [], col: pick(['#fff6c2', '#ffd23f', '#ff9f1c']) });
  }
}
function chapuzon(x, r = 20) {
  for (let i = 0; i < 14 + r / 2; i++) particula({ tipo: 'gota', x: x + rnd(-8, 8), y: AGUA_Y, vx: rnd(-2, 2), vy: rnd(-6, -2), g: G, r: rnd(1.5, 3), vida: 50, col: pick(['#bfefff', '#8fd8f0', '#ffffff']) });
  chasquido(0.35, 0.3, 900); tono(400, 120, 0.25, 'sine', 0.12);
}
function daña(c, n) {
  if (n <= 0 || c.estado === 'muerto' || c.estado === 'ahogado' || c.invisible) return;
  anotaDaño(c, n);
  if (J.actual && c !== J.actual && aliados(c.eq, J.actual.eq)) muestraCita(['dispensi', 'persona', 'consta'], 3);
  const vidaAntes = c.vida;
  c.vida = Math.max(0, c.vida - n);
  if (c.vida === 1 && vidaAntes > 1) muestraCita(['aixo-quina-broma-es', 'casi', 'imposible', 'tela-eh-tela'], 4, 0.6);
  c.dañoTurno += n;
  if (J.fase !== 'inicio') J.foco = { c, t: J.t };
  rotulo('-' + n, c.x, c.y - ALTO_CUC - 14, { col: c.eq.col, tam: 2, vida: 80, sube: 0.6 });
  if (n >= 12 && c.vida > 0 && Math.random() < 0.55 && typeof frase === 'function') frase(c, 'golpe', FRASES.golpe);
  if (c === J.actual && J.fase === 'turno') J.acabaTurno = true;   // si te haces daño a ti mismo, se acaba el turno
}
// Tope para todos los empujones: aunque se sumen varios (los petardos de la traca, la bola atómica...) nadie sale
// más rápido que esto. Con 8.5 lo más lejos que llega alguien en el aire son unos 360 píxeles.
const EMPUJE_TOPE = 8.5;
function empuja(c, vx, vy, tope = EMPUJE_TOPE) {
  if (c.invisible || c.congelado) return;
  c.vx += vx; c.vy += vy;
  const v = Math.hypot(c.vx, c.vy); if (v > tope) { c.vx *= tope / v; c.vy *= tope / v; }
  c.estado = 'volando'; c.y -= 2; c.giro = rnd(-0.25, 0.25) * Math.sign(vx || 1);
  if (c.cuerda) c.cuerda = null;
}

// ---------------------------------------------------------------------
//  Física de objetos que caen y rebotan (masclet, mierda, lápidas, pelotas...)
// ---------------------------------------------------------------------
function fisicaObjeto(o, rebote = 0.35, roce = 0.7) {
  if (o.suelo) {
    if (!Terreno.chocaCirculo(o.x, o.y + 2, o.r)) o.suelo = false;
    else return null;
  }
  o.vy += G; o.vx += (o.viento ? J.viento * 0.04 : 0);
  const pasos = Math.max(1, Math.ceil(Math.hypot(o.vx, o.vy) / 2));
  for (let i = 0; i < pasos; i++) {
    const nx = o.x + o.vx / pasos, ny = o.y + o.vy / pasos;
    if (Terreno.chocaCirculo(nx, ny, o.r)) {
      const [ax, ay] = Terreno.normal(nx, ny, o.r + 2);
      const vn = o.vx * ax + o.vy * ay;
      const choque = Math.hypot(o.vx, o.vy);
      o.vx = (o.vx - 2 * vn * ax) * rebote; o.vy = (o.vy - 2 * vn * ay) * rebote;
      o.vx *= roce;
      // si queda casi parado, se apoya
      if (Math.hypot(o.vx, o.vy) < 0.8 && (ay < -0.4 || (o.atascado = (o.atascado || 0) + 1) > 20)) { o.vx = o.vy = 0; o.suelo = true; o.atascado = 0; }
      // sacarlo de la tierra
      for (let k = 0; k < 6 && Terreno.chocaCirculo(o.x, o.y, o.r); k++) { o.x += ax; o.y += ay; }
      return { choque, ax, ay };
    }
    o.x = nx; o.y = ny;
  }
  return null;
}

// ¿Hay algún cuc en el punto? (para los impactos directos)
function cucEn(x, y, m = 0, salvo = null) {
  for (const c of J.cucs) {
    if (c === salvo || c.estado === 'muerto' || c.estado === 'ahogado' || c.invisible) continue;
    if (Math.abs(x - c.x) < 9 + m && y > c.y - ALTO_CUC - m && y < c.y + m) return c;
  }
  return null;
}

// ---------------------------------------------------------------------
//  Disparar
// ---------------------------------------------------------------------
function dispara(c, arma, fuerza) {
  const [hx, hy] = manoDe(c), a = c.angulo * Math.PI / 180;
  const dx = c.dir * Math.cos(a), dy = Math.sin(a);
  const eq = c.eq;
  if (J.jugada) J.jugada.arma = arma.id;
  if (DRAC_RONDA[arma.id]) muestraCita(['dame-tu-fuerza-pegaso', 'estan-ustedes-jugando', 'fuego-into-my-body', 'follon'], 4);
  gasta(c, arma.id);
  c.accion = { pose: 'lanza1', t: 18 };
  if (ESP[arma.id]) return ESP[arma.id](c, fuerza, hx, hy, dx, dy);
  switch (arma.id) {
    case 'coet': {
      const v = 4 + fuerza * 17;
      J.obj.push({ tipo: 'coet', x: hx, y: hy, vx: dx * v, vy: dy * v, t: 0, dueño: c, activo: true });
      chasquido(0.4, 0.25, 2500, null, null, 'bandpass'); tono(300, 900, 0.3, 'sawtooth', 0.05);
      c.accion = null;
      return 'proyectil';
    }
    case 'trodebac': case 'traca': {
      if (arma.id === 'traca') muestraCita(['falles', 'tomate'], 2);
      const v = 3 + fuerza * 14;
      J.obj.push({ tipo: arma.id, x: hx, y: hy, vx: dx * v, vy: dy * v, t: 0, dueño: c, activo: true, r: 3, giro: c.dir * 0.3, rot: 0,
        mecha: Math.round(mechaDe(c.eq, 'traca') * 60 * LENTO) });
      SONIDO.aire();
      return 'proyectil';
    }
    case 'masclet': case 'mierda': {
      if (arma.id === 'masclet') muestraCita(['estan-ustedes-jugando', 'ojo-ojo-ojo', 'pot-acabar-molt-malament'], 3, 0.35);
      J.obj.push({ tipo: arma.id, x: c.x + c.dir * 14, y: c.y - 10, vx: c.dir * 0.6, vy: -1.5, r: arma.id === 'masclet' ? 7 : 5, fisica: true, t: 0,
        mecha: arma.id === 'masclet' ? 300 : 0, activo: arma.id === 'masclet', dueño: c });
      c.accion = { pose: 'punyo0', t: 14 };
      tono(200, 120, 0.1, 'square', 0.05);
      return 'retirada';
    }
    case 'carro': {
      if (J.cucs.filter(o => o !== c && vivo(o) && Math.hypot(o.x - c.x, o.y - c.y) < 160).length >= 2) muestraCita(['cuidao-con-este-que-esta-loco', 'ojo-ojo-ojo', 'hostias'], 3);
      J.obj.push({ tipo: 'carro', x: c.x + c.dir * 26, y: c.y - 16, vx: 0, vy: 0, r: 13, fisica: true, dir: c.dir, t: 0, activo: true, dueño: c, salta: 0 });
      return 'carro';
    }
    case 'escopeta': {
      if (escopetazo(c, hx, hy, dx, dy) && J.jugada) {
        J.jugada.corchos = (J.jugada.corchos || 0) + 1;
        if (J.jugada.corchos === 2) muestraCita(['pim-pam-toma-lacasitos', 'toma-ya', 'tomate'], 4);
      }
      c.accion = null;
      c.disparos = (c.disparos || 0) + 1;
      if (c.disparos < 2) { eq.municion[arma.id] = Infinity; return 'otra'; }
      return 'retirada';
    }
    case 'punyo': case 'patada': {
      // la animación entera (carga, golpe, aguanta y recoge); el golpe llega en el fotograma 8
      c.accion = null; c.golpe = { tipo: arma.id, t: 0 };
      RepeticionCercana.prepara(arma.id, c);
      return 'retirada';
    }
  }
  return 'retirada';
}

// Puñetazo y patada: se anima en varios fotogramas y el golpe llega a mitad
const GOLPE_POSES = { punyo: ['punyo0', 'punyo1', 'punyo2', 'punyo3'], patada: ['patada0', 'patada1', 'patada2', 'patada3'] };
const GOLPE_TIEMPOS = [8, 12, 7, 8];   // fotogramas de cada postura
const GOLPE_DAÑO = 30, PATADA_RECTO = 30;   // los dos quitan lo mismo · fotogramas que la patada lo lleva en línea recta
function poseGolpe(c) {
  let t = c.golpe.t;
  for (let i = 0; i < 4; i++) { if (t < GOLPE_TIEMPOS[i]) return GOLPE_POSES[c.golpe.tipo][i]; t -= GOLPE_TIEMPOS[i]; }
  return GOLPE_POSES[c.golpe.tipo][3];
}
function pasoGolpe(c) {
  const G0 = c.golpe, t = G0.t++;
  if (t === 0) SONIDO.aire();
  // se echa hacia delante al golpear
  if (t >= 6 && t < 12 && !chocaCuerpo(c.x + c.dir * 1.6, c.y - 1)) { c.x += c.dir * 1.6; asienta(c); }
  if (t === GOLPE_TIEMPOS[0]) {
    const punyo = G0.tipo === 'punyo', alc = punyo ? 34 : 40;
    const ix = c.x + c.dir * (punyo ? 26 : 30), iy = c.y - (punyo ? 46 : 30);
    let alguno = false, caraGolpeada = null;
    for (const o of J.cucs) {
      if (o === c || o.estado === 'muerto' || o.estado === 'ahogado') continue;
      const ddx = (o.x - c.x) * c.dir;
      if (ddx > -4 && ddx < alc && Math.abs(o.y - c.y) < 40) {
        alguno = true;
        const porDetras = o.dir === c.dir && ddx >= 0;
        o.dir = -c.dir;                                   // se gira hacia quien le pega y encaja el golpe
        const vidaAntes = o.vida;
        daña(o, GOLPE_DAÑO);   // los dos quitan lo mismo: cambia hacia dónde lo mandan
        if (punyo) empuja(o, c.dir * 3.5, -10.5, 11.1);   // el puñetazo lo manda por los aires en parábola
        else { empuja(o, c.dir * 7, 0); o.vy = 0; o.recto = PATADA_RECTO; o.giro *= 0.3; }   // la patada lo lanza recto, sin caer, y luego cae
        o.accion = { pose: 'golpe0', t: 16 }; o.rot = 0; o.giro *= 0.5;
        if (o.vida < vidaAntes) {
          o.ojoMorado = true;
          o.ultimoGolpe = { tipo: G0.tipo, x: o.x, turno: J.turnos };
          if (punyo) muestraCita(['aixo-es-un-delicte', 'calli', 'castanya', 'tomate'], 4, 0.4);
          if (punyo) muestraCita(['calli', 'castanya', 'tomate'], 3, 0.4);
          if (!punyo) muestraCita(porDetras ? ['maldat', 'enganyifa'] : ['castanya', 'tomate', 'calli'], 3);
          o.sangreCaraHasta = J.t + 155;
          caraGolpeada ??= o;
          for (let i = 0; i < 13; i++) {
            const principal = i < 8, angulo = rnd(-0.88, 0.21), v = principal ? rnd(1.7, 5.2) : rnd(0.55, 2.4);
            particula({
              tipo: 'sangre', cara: o, x: rnd(-1.3, 1.3), y: rnd(-1, 1),
              vx: c.dir * v * Math.cos(angulo) + o.vx * 0.25, vy: v * Math.sin(angulo) + o.vy * 0.17,
              g: 0.28, r: principal ? rnd(1.45, 2.9) : rnd(0.6, 1.2),
              vida: rnd(20, 33), col: pick(['#a51825', '#801320', '#671018', '#c02731']),
            });
          }
        }
        for (let i = 0; i < (o.vida < vidaAntes ? 3 : 14); i++) { const a = rnd(0, 6.28), v = rnd(2, 5); particula({ tipo: 'chispa', x: ix, y: iy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(1.2, 2.2), vida: rnd(10, 20), col: pick(['#ffffff', '#fff6c2', '#ffd23f']) }); }
        J.destellos.push({ x: ix, y: iy, r: o.vida < vidaAntes ? 7 : 18, t: 0 });
        rotulo(punyo ? pick(['¡ZASCA!', '¡PAM!', '¡TOMA!']) : pick(['¡FUERA!', '¡A VOLAR!', '¡PATADÓN!']), o.x, o.y - 80, { tam: 2, grad: DEGRADADO.oro, vida: 50 });
      }
    }
    const centro = caraGolpeada ? posicionSangreCara(caraGolpeada) : [ix, iy];
    RepeticionCercana.impacto(G0.tipo, ...centro);
    if (typeof golpeaObjetos === 'function' && golpeaObjetos(c.x + c.dir * alc * 0.6, c.y - 20, alc * 0.7)) alguno = true;
    if (alguno) { SONIDO.fuerte(); J.temblor = 7; J.parada = 7; }
  }
  if (G0.t >= GOLPE_TIEMPOS.reduce((a, b) => a + b)) c.golpe = null;
}

function escopetazo(c, x, y, dx, dy) {
  tono(900, 200, 0.12, 'square', 0.14); chasquido(0.15, 0.4, 2000);
  J.temblor = Math.max(J.temblor, 3);
  for (let d = 0; d < 1100; d += 2) {
    const px = x + dx * d, py = y + dy * d;
    const o = cucEn(px, py, 0, c);
    if (d > 12 && typeof golpeaObjetos === 'function' && golpeaObjetos(px, py, 10)) { J.trazas.push({ x0: x, y0: y, x1: px, y1: py, t: 0 }); return; }
    if (o) {
      daña(o, 25); empuja(o, dx * 5.5, dy * 3 - 2.5);
      J.trazas.push({ x0: x, y0: y, x1: px, y1: py, t: 0 });
      particula({ tipo: 'corcho', x: px, y: py, vx: -dx * 2 + rnd(-1, 1), vy: -3, g: G, r: 2, col: '#c89a5a', vida: 60 });
      rotulo('¡PLOC!', px, py - 20, { tam: 2, col: '#ffe070', vida: 35 });
      return true;
    }
    if (J.jugada && cucEn(px, py, 8, c)) J.jugada.rozo = true;
    if (Terreno.solido(px, py) || py > AGUA_Y) {
      J.trazas.push({ x0: x, y0: y, x1: px, y1: py, t: 0 });
      if (py <= AGUA_Y) { Terreno.agujero(px, py, 9); for (let i = 0; i < 8; i++) particula({ tipo: 'tierra', x: px, y: py, vx: -dx * rnd(1, 3) + rnd(-1, 1), vy: rnd(-3, -1), g: G, r: 1.6, col: Terreno.esc.capas.tierra[0], vida: 50 }); }
      else chapuzon(px, 6);
      for (const m of J.obj) if (m.tipo === 'mierda' && Math.hypot(m.x - px, m.y - py) < 14) { m.pisada = true; m.cuenta = 20; }
      return;
    }
  }
  J.trazas.push({ x0: x, y0: y, x1: x + dx * 1100, y1: y + dy * 1100, t: 0 });
}

// ---------------------------------------------------------------------
//  Cada tipo de objeto: paso y dibujo
// ---------------------------------------------------------------------
const OBJETOS = {
  coet: {
    paso(o) {
      o.t++; o.vx += J.viento * 0.085; o.vy += G;
      const pasos = Math.ceil(Math.hypot(o.vx, o.vy) / 2);
      for (let i = 0; i < pasos; i++) {
        o.x += o.vx / pasos; o.y += o.vy / pasos;
        if (o.y > AGUA_Y) { chapuzon(o.x, 14); o.muerto = true; return; }
        if (o.t > 8 && J.jugada) {
          const cerca = cucEn(o.x, o.y, 8, o.dueño);
          if (cerca && !cucEn(o.x, o.y, 0, o.dueño)) {
            J.jugada.rozo = true;
            if (cerca.andando && J.jugada.esquiva !== cerca) {
              J.jugada.esquiva = cerca;
              muestraCita(['fantasma','hay-alguien-ahi','surrealismo'], 3);
            }
          }
        }
        if (Terreno.solido(o.x, o.y) || cucEn(o.x, o.y, 0, o.t < 8 ? o.dueño : null)) { palmeraCoet(o.x - o.vx / pasos * 2, o.y - o.vy / pasos * 2); o.muerto = true; return; }
      }
      if (o.x < -400 || o.x > MW + 400) { o.muerto = true; muestraCita(['no-porta-pas-gps-voste', 'houston'], 3); }
      particula({ tipo: 'chispa', x: o.x - o.vx, y: o.y - o.vy, vx: rnd(-0.6, 0.6), vy: rnd(-0.3, 0.6), r: rnd(1, 2), vida: rnd(10, 20), col: pick(['#fff6c2', '#ffd23f', '#ff9f1c']) });
      if (o.t % 2) particula({ tipo: 'humo', x: o.x - o.vx * 1.5, y: o.y - o.vy * 1.5, vx: 0, vy: -0.2, r: 2.5, vida: 40, viento: true, col: '#9a96a2' });
    },
    dibuja(o) { dibujaArma('coet', o.x, o.y, Math.atan2(o.vy, o.vx), 1); },
  },
  trodebac: {
    paso(o) {
      o.t++; o.vy += G; o.rot += o.giro;
      const pasos = Math.ceil(Math.hypot(o.vx, o.vy) / 2);
      for (let i = 0; i < pasos; i++) {
        o.x += o.vx / pasos; o.y += o.vy / pasos;
        if (o.y > AGUA_Y) { chapuzon(o.x, 10); o.muerto = true; return; }
        if (Terreno.solido(o.x, o.y) || cucEn(o.x, o.y, 0, o.t < 8 ? o.dueño : null)) { explota(o.x, o.y, 38, 61, { texto: '¡TRO!', tope: 50, dueno: o.dueño }); o.muerto = true; return; }   // un impacto directo quita 50 justos
      }
      if (o.x < -400 || o.x > MW + 400) o.muerto = true;
    },
    dibuja(o) { dibujaArma('trodebac', o.x, o.y, o.rot, 1); },
  },
  traca: {   // rebota como una granada y explota al acabarse la mecha (1 a 5 segundos)
    paso(o) {
      o.t++;
      const ch = fisicaObjeto(o, 0.45, 0.8);
      if (ch && ch.choque > 1.5) chasquido(0.05, 0.08, 1800, null, null, 'bandpass');
      if (!o.suelo) o.rot += o.giro; else o.giro *= 0.9;
      if (o.y > AGUA_Y) { chapuzon(o.x, 10); o.muerto = true; return; }
      if (o.t % 2 === 0) particula({ tipo: 'chispa', x: o.x, y: o.y - 4, vx: rnd(-0.8, 0.8), vy: rnd(-1.5, -0.3), r: 1, vida: rnd(6, 12), g: 0.05 });
      if (o.t % 20 === 0) chasquido(0.05, 0.05, 5000, null, null, 'highpass');
      if (o.t >= o.mecha) {
        muestraCita(['fuego-into-my-body', 'estan-ustedes-jugando'], 3);
        explota(o.x, o.y - 2, 28, 26, { texto: '¡TRACA!', dueno: o.dueño });
        for (let k = 0; k < 7; k++) J.obj.push({ tipo: 'petardo', x: o.x, y: o.y - 4, vx: rnd(-3.2, 3.2), vy: rnd(-7, -3.5), t: 0, mecha: 30 + Math.round(60 * LENTO) + k * 9 + rnd(0, 8), activo: true, rot: 0 });
        o.muerto = true; return;
      }
      if (o.x < -400 || o.x > MW + 400) o.muerto = true;
    },
    dibuja(o) {
      dibujaArma('traca', o.x, o.y, o.rot, 1);
      const s = Math.ceil((o.mecha - o.t) / (60 * LENTO)), [x, y] = aPantalla(o.x, o.y - 26);
      txt(String(s), x, y - 4 * U, { tam: 1.5, col: s <= 1 ? '#ff5050' : '#ffffff', alinea: 'centro' });
    },
  },
  chispazo: {   // las chispas de la palmera del coet: caen, queman a quien tocan y chamuscan el suelo
    paso(o) {
      o.t++; o.vy += G * 0.55; o.vx *= 0.985; o.x += o.vx; o.y += o.vy;
      if (o.y > AGUA_Y) { o.muerto = true; return; }
      if (o.t % 2 === 0) particula({ tipo: 'chispa', x: o.x, y: o.y, vx: rnd(-0.3, 0.3), vy: rnd(-0.2, 0.4), r: rnd(0.8, 1.4), vida: 14, col: o.col });
      const v = cucEn(o.x, o.y, 4);
      if (v && !o.quemados.includes(v)) { o.quemados.push(v); daña(v, 5); rotulo('¡QUEMA!', v.x, v.y - ALTO_CUC - 24, { col: '#ffb000', vida: 30 }); }
      if (Terreno.solido(o.x, o.y)) {
        Terreno.agujero(o.x, o.y, 6);
        for (let i = 0; i < 4; i++) particula({ tipo: 'fuego', x: o.x, y: o.y - 3, vx: rnd(-0.5, 0.5), vy: rnd(-1.2, -0.3), r: rnd(2, 4), vida: rnd(14, 24) });
        for (const c of J.cucs) if (vivo(c) && !c.invisible && !o.quemados.includes(c) && Math.hypot(c.x - o.x, c.y - 10 - o.y) < 22) { o.quemados.push(c); daña(c, 5); }
        if (o.t % 7 === 0) chasquido(0.05, 0.1, 2500, null, null, 'bandpass');
        o.muerto = true;
      }
      if (o.t > 160) o.muerto = true;
    },
    dibuja(o) {
      const [x, y] = aPantalla(o.x, o.y), [ex, ey] = aPantalla(o.x - o.vx * 7, o.y - o.vy * 7), z = Z();
      g.strokeStyle = o.col; g.globalAlpha = 0.6; g.lineWidth = 3 * z; g.lineCap = 'round'; g.beginPath(); g.moveTo(ex, ey); g.lineTo(x, y); g.stroke(); g.globalAlpha = 1;
      g.fillStyle = o.col; g.beginPath(); g.arc(x, y, 3.6 * z, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 1.6 * z, 0, 7); g.fill();
    },
  },
  petardo: {
    paso(o) {
      o.t++; o.vy += G; o.rot += 0.3;
      o.x += o.vx; o.y += o.vy;
      if (o.y > AGUA_Y) { o.muerto = true; return; }
      if (Terreno.solido(o.x, o.y)) { o.y -= o.vy; o.x -= o.vx; o.vx *= 0.3; o.vy *= -0.25; if (Math.abs(o.vy) < 0.6) { o.vy = 0; o.vx = 0; o.y -= 0.5; } }
      if (o.t > o.mecha || (o.t > 10 && cucEn(o.x, o.y))) {
        explota(o.x, o.y, 24, 24, { texto: pick(['¡PA!', '¡PAM!', '¡PUM!']), empuje: 0.8 });
        o.muerto = true;
      }
      if (o.t % 3 === 0) particula({ tipo: 'chispa', x: o.x, y: o.y, vx: rnd(-0.5, 0.5), vy: rnd(-1, 0), r: 1, vida: 10 });
    },
    dibuja(o) { dibujaArma('petardo', o.x, o.y, o.rot, 1); },
  },
  masclet: {
    paso(o) {
      o.t++; fisicaObjeto(o, 0.3);
      if (o.y > AGUA_Y) { chapuzon(o.x, 10); o.muerto = true; return; }
      if (o.t % 2 === 0) particula({ tipo: 'chispa', x: o.x + 3, y: o.y - 9, vx: rnd(-0.8, 0.8), vy: rnd(-1.5, -0.3), r: 1.1, vida: rnd(8, 16), g: 0.05 });
      if (o.t === o.mecha - 45 && J.cucs.some(c => vivo(c) && Math.hypot(c.x - o.x, c.y - o.y) < 80)) muestraCita(['ojo-ojo-ojo', 'pot-acabar-molt-malament', 'cagat'], 4);
      if (o.t % 30 === 0) chasquido(0.08, 0.06, 5000, null, null, 'highpass');
      if (o.t >= o.mecha) { explota(o.x, o.y - 4, 74, 75, { texto: '¡MASCLETÀ!' }); o.muerto = true; }
    },
    dibuja(o) {
      dibujaArma('masclet', o.x, o.y + 1, 0, 1);
      const s = Math.ceil((o.mecha - o.t) / 60), [x, y] = aPantalla(o.x, o.y - 38);
      txt(String(s), x, y - 4 * U, { tam: 1.5, col: s <= 1 ? '#ff5050' : '#ffffff', alinea: 'centro' });
    },
  },
  mierda: {
    paso(o) {
      o.t++; fisicaObjeto(o, 0.15);
      if (o.y > AGUA_Y) { o.muerto = true; return; }
      if (!o.pisada && o.t > 60 && o.suelo) {
        for (const c of J.cucs) if (c.estado !== 'muerto' && c.estado !== 'ahogado' && Math.abs(c.x - o.x) < 22 && Math.abs(c.y - o.y) < 26) {
          o.pisada = true; o.cuenta = 110; rotulo('¡QUÉ ASCO!', o.x, o.y - 40, { tam: 1.5, col: '#c8f07a', vida: 50 }); break;
        }
      }
      o.activo = !!o.pisada || !o.suelo;
      if (o.pisada) {
        o.cuenta--;
        if (o.cuenta % (o.cuenta < 40 ? 6 : 12) === 0) tono(1200, 1200, 0.05, 'square', 0.06);
        if (o.cuenta <= 0) {
          const dañoAntes = J.jugada?.daño;
          explota(o.x, o.y - 3, 40, 48, { texto: '¡PLAF!' });
          if (o.encadenada && J.jugada?.daño > dañoAntes) muestraCita(['surrealismo','maravilloso-espectacular','tela-eh-tela'], 4);
          for (let i = 0; i < 18; i++) particula({ tipo: 'tierra', x: o.x, y: o.y, vx: rnd(-4, 4), vy: rnd(-6, -1), g: G, r: rnd(1.5, 3), col: pick(['#5a3a1e', '#6e4a26', '#3e2812']), vida: 80 });
          o.muerto = true;
        }
      }
      if (o.t % 20 === 0 && Math.random() < 0.6) particula({ tipo: 'chispa', x: o.x + rnd(-8, 8), y: o.y - rnd(6, 14), vx: rnd(-0.5, 0.5), vy: rnd(-0.3, 0.3), r: 0.9, vida: 30, col: '#1a1a1a' });
    },
    dibuja(o) { dibujaArma('mierda', o.x, o.y + o.r, 0, 1, o.pisada && o.cuenta % 12 < 6); },
  },
  carro: {
    paso(o) {
      o.t++;
      if (Entrada.pulsa('fuego') && o.t > 15) { this.revienta(o); return; }
      if (o.t > 480) { this.revienta(o); return; }
      if (o.y > AGUA_Y) { chapuzon(o.x, 14); o.muerto = true; return; }
      if (o.suelo) {
        // anda: sube escalones pequeños y si choca, salta
        const nx = o.x + o.dir * 1.5;
        let sube = -1;
        for (let k = 0; k <= 9; k++) if (!Terreno.chocaCirculo(nx, o.y - k, o.r)) { sube = k; break; }
        if (sube >= 0) { o.x = nx; o.y -= sube; for (let k = 0; k < 9 && !Terreno.chocaCirculo(o.x, o.y + 1, o.r); k++) o.y++; if (!Terreno.chocaCirculo(o.x, o.y + 2, o.r)) o.suelo = false; o.salta = 0; }
        else if (o.salta < 2) { o.vy = -4.6; o.vx = o.dir * 1.6; o.suelo = false; o.salta++; o.y -= 2; }
        else {
          o.dir *= -1; o.salta = 0;
          if (!o.citaAtasco) { o.citaAtasco = true; muestraCita(['arrancarlo', 'houston', 'malament'], 2); }
        }
      } else fisicaObjeto(o, 0.2, 0.8);
      if (o.t % 8 === 0) tono(110, 100, 0.05, 'square', 0.03);
      if (o.t % 2) particula({ tipo: 'chispa', x: o.x - o.dir * 6, y: o.y - 16, vx: rnd(-0.6, 0.6), vy: rnd(-1.2, -0.2), r: 1, vida: 12, g: 0.05 });
    },
    revienta(o) { explota(o.x, o.y - 4, 60, 68, { texto: '¡OFERTA!' }); o.muerto = true; },
    dibuja(o) { dibujaArma('carro', o.x, o.y + o.r, 0, o.dir, o.t); },
  },
  avion: {
    paso(o) {
      o.t++; o.x += o.vx;
      if (o.x >= 0 && o.x <= MW && !o.citaEntrada) { o.citaEntrada = true; muestraCita(['tenemos-una-cacatua', 'marsupielago', 'surrealismo'], 3); }
      if (o.t % 6 === 0) tono(90, 90, 0.08, 'sawtooth', 0.025);
      const k = o.soltadas;
      if (k < 5 && (o.x - (o.obj - o.dirv * 70 + o.dirv * k * 35)) * o.dirv >= 0) {
        J.obj.push({ tipo: 'pelota', x: o.x, y: o.y + 24, vx: o.vx * 0.5, vy: 0.5, r: 10, golpes: 0, t: 0, activo: true, rot: 0 });
        o.soltadas++;
      }
      if ((o.dirv > 0 && o.x > MW + 300) || (o.dirv < 0 && o.x < -300)) o.muerto = true;
    },
    dibuja(o) { dibujaArma('avion', o.x, o.y, 0, o.dirv, o.t); },
  },
  pelota: {
    paso(o) {
      o.t++; o.rot += o.vx * 0.06;
      if (o.y > AGUA_Y) { chapuzon(o.x, 8); o.muerto = true; return; }
      const c = o.t > 4 ? cucEn(o.x, o.y + o.r, 2) : null;
      let golpe = null;
      if (c) golpe = { ax: Math.sign(o.x - c.x) * 0.3 || 0.3, ay: -1 };
      else { const r = fisicaObjeto(o, 1, 1); if (r) golpe = r; else return; }
      o.golpes++;
      if (c && o.golpes === 3) muestraCita(['que-dius-ara', 'pero-que-me-estas-container', 'surrealismo'], 4);
      else if (c && o.golpes === 2) muestraCita(['efectivament','molt-ben-pensat-doctor','aqui-hay-nivel'], 4);
      if (o.golpes >= 3) {
        rotulo('¡PSSSS!', o.x, o.y - 18, { tam: 1.5, col: '#bfe8ff', vida: 40 });
        explota(o.x, o.y, 14, 10, { texto: false, agujero: 0.6, empuje: 0.5 });
        for (let i = 0; i < 10; i++) particula({ tipo: 'tierra', x: o.x, y: o.y, vx: rnd(-3, 3), vy: rnd(-4, -1), g: G, r: 2, col: pick(['#2a6fd6', '#ffffff']), vida: 50 });
        o.muerto = true; return;
      }
      explota(o.x, o.y, 20, 16, { texto: pick(['¡BOING!', '¡TOING!']), agujero: 0.6, empuje: 0.7 });
      // rebota hacia arriba con fuerza
      o.vy = -Math.max(4.5, Math.abs(o.vy) * 0.75); o.vx = o.vx * 0.8 + (golpe.ax || 0) * 1.5; o.suelo = false; o.y -= 3;
    },
    dibuja(o) { dibujaArma('pelota', o.x, o.y, o.rot, 1); },
  },
  lapida: {
    paso(o) { fisicaObjeto(o, 0.2); o.activo = !o.suelo; if (o.y > AGUA_Y + 20) o.muerto = true; },
    dibuja(o) { dibujaLapida(o); },
  },
  alcantarilla: {
    // 0-14 se abre la tapa · 14-46 se hunde · 46 viaja · 46-60 se abre la otra · 60-86 sale · 86 salta fuera · 86-110 se cierran
    paso(o) {
      o.t++;
      const c = o.cuc, t = o.t, suave = f => f * f * (3 - 2 * f);
      if (t === 1) { c.congelado = true; c.vx = c.vy = 0; c.linea = o.oy; c.hundido = 0; chasquido(0.15, 0.2, 700); tono(220, 160, 0.15, 'square', 0.05); }
      if (t > 14 && t <= 46) c.hundido = suave((t - 14) / 32);
      if (t === 20) tono(500, 120, 0.4, 'sine', 0.08);
      if (t === 40) for (let i = 0; i < 16; i++) particula({ tipo: 'gota', x: o.ox + rnd(-10, 10), y: o.oy, vx: rnd(-1.6, 1.6), vy: rnd(-4, -1.5), g: G, r: rnd(1.4, 2.6), vida: 45, col: pick(['#7a9a4a', '#5a7a3a', '#9ab86a']) });
      if (t === 46) { c.x = o.dx; c.y = o.dy; c.linea = o.dy; c.hundido = 1; c.dir = o.dx >= o.ox ? 1 : -1; chasquido(0.15, 0.2, 700); }
      if (t === 86) muestraCita(['hay-alguien-ahi', 'fantasma'], 3);
      if (t > 60 && t <= 86) c.hundido = 1 - suave((t - 60) / 26);
      if (t === 62) tono(150, 450, 0.3, 'square', 0.06);
      if (t === 86) {
        c.hundido = 0; c.congelado = false; c.vy = -3.2; c.vx = 0; c.y -= 2; c.estado = 'aire';
        for (let i = 0; i < 12; i++) particula({ tipo: 'gota', x: o.dx + rnd(-10, 10), y: o.dy, vx: rnd(-1.6, 1.6), vy: rnd(-4, -1.5), g: G, r: rnd(1.4, 2.6), vida: 45, col: pick(['#7a9a4a', '#5a7a3a', '#9ab86a']) });
        rotulo('¡TACHÁN!', o.dx, o.dy - ALTO_CUC - 20, { tam: 1.5, col: '#ffe070', vida: 50 });
      }
      if (t >= 110) o.muerto = true;
    },
    // cuánto está abierta cada tapa (0 cerrada, 1 abierta) y su opacidad
    abre(o, cual) {
      const t = o.t;
      if (cual === 'origen') return { a: t < 70 ? 1 : Math.max(0, 1 - (t - 70) / 14), f: t < 14 ? t / 14 : t < 48 ? 1 : Math.max(0, 1 - (t - 48) / 14) };
      if (t < 40) return { a: 0, f: 0 };
      return { a: t < 92 ? Math.min(1, (t - 40) / 6) : Math.max(0, 1 - (t - 92) / 16), f: t < 60 ? (t - 46) / 14 : t < 88 ? 1 : Math.max(0, 1 - (t - 88) / 12) };
    },
    dibuja(o) {
      const im = imagenArma('alcantarilla');
      const ver = (x, y, { a, f }) => {
        if (a <= 0) return;
        f = clamp(f, 0, 1);
        const [sx, sy] = aPantalla(x, y), z = Z(), W = 40 * z, H = 12 * z;
        g.save(); g.globalAlpha = a;
        // el agujero
        g.fillStyle = '#0c0a10'; g.beginPath(); g.ellipse(sx, sy, W * 0.5 * Math.max(0.25, f), H * 0.5 * Math.max(0.25, f), 0, 0, 7); g.fill();
        g.strokeStyle = '#3a3a44'; g.lineWidth = 1.5 * z; g.stroke();
        // la tapa: se desliza hacia un lado y queda de canto
        const dx = f * W * 0.85;
        if (im) { g.imageSmoothingEnabled = true; g.drawImage(im, sx - W / 2 + dx, sy - H / 2 - f * 2 * z, W, H * (1 - f * 0.35)); }
        else { g.fillStyle = '#5a5a64'; g.beginPath(); g.ellipse(sx + dx, sy, W / 2, H / 2, 0, 0, 7); g.fill(); }
        g.restore();
      };
      ver(o.ox, o.oy, this.abre(o, 'origen'));
      ver(o.dx, o.dy, this.abre(o, 'destino'));
    },
  },
};

// Lo que se lanza va a cámara lenta: la misma trayectoria y la misma fuerza, pero se ve más despacio.
// Cada objeto avanza LENTO pasos por fotograma y se dibuja entre su posición anterior y la nueva.
const LENTO = 0.7;   // antes 0.6: lo que se lanza vuela un pelín más rápido
const LANZADOS = new Set(['coet', 'trodebac', 'traca', 'petardo', 'pelota', 'chupito', 'moco', 'cubito', 'balon', 'cerveza', 'botecito', 'sushi', 'chispazo']);
const VIENTO = 0.05;   // cuánto empuja el viento a lo que va por el aire (el coet tiene el suyo)
function pasoObjetos() {
  for (const o of [...J.obj]) {
    if (o.muerto) continue;
    if (!LANZADOS.has(o.tipo)) { OBJETOS[o.tipo].paso(o); continue; }
    // la Salida (coet): volver a pulsar dispara la palmera donde esté (se mira en cada fotograma, no en cada paso lento)
    if (o.tipo === 'coet' && o.t > 8 && J.actual === o.dueño && Entrada.pulsa('fuego')) { palmeraCoet(o.x, o.y); o.muerto = true; continue; }
    o.acum = (o.acum ?? 1) + LENTO;
    while (o.acum >= 1 && !o.muerto) {
      o.acum -= 1; o.ax = o.x; o.ay = o.y;
      if (o.tipo !== 'coet' && !o.suelo && !o.rodando && !o.sinViento) o.vx += J.viento * VIENTO;
      OBJETOS[o.tipo].paso(o);
    }
  }
  J.obj = J.obj.filter(o => !o.muerto);
}

// ---------------------------------------------------------------------
//  Dibujos de las armas (en coordenadas del mundo). ang en radianes.
// ---------------------------------------------------------------------
// Imágenes en pixel art (img/armas, recortadas con herramientas/armas_cucs.py)
const IMG_ARMA = {};
for (const id in (typeof ARMAS_IMG_TAM !== 'undefined' ? ARMAS_IMG_TAM : {})) { const im = new Image(); im.src = (typeof ARMAS_IMG_DATOS !== 'undefined' && ARMAS_IMG_DATOS[id]) || 'img/armas/' + id + '.png'; IMG_ARMA[id] = im; }
// t: lado mayor en unidades del mundo · rot: giro para que apunte a la derecha · abajo: apoyado por la base
const SPEC_IMG = {
  coet: { t: 30, rot: 0.75, mano: -0.12 }, trodebac: { t: 14 }, traca: { t: 24 }, petardo: { t: 12 }, masclet: { t: 32, rot: -0.71 },
  escopeta: { t: 30, rot: 0.62 }, avion: { t: 76 }, pelota: { t: 21 }, mierda: { t: 20, abajo: true }, carro: { t: 40, abajo: true },
  punyo: { t: 22 }, patada: { t: 24 }, alcantarilla: { t: 30 }, extintor: { t: 28 }, manguera: { t: 24 }, pale: { t: 28 },
  martillo: { t: 28 }, pasar: { t: 22 }, toalla: { t: 24 }, lapida: { t: 34, abajo: true },
  cerveza: { t: 17 }, caja_vida: { t: 26, abajo: true }, caja_armas: { t: 26, abajo: true }, bomba: { t: 18 }, lata: { t: 14 },
};
const ICONO_DE = { avioneta: 'avion' };
function imagenArma(id) { const im = IMG_ARMA[ICONO_DE[id] || id]; return im && im.complete && im.naturalWidth ? im : null; }

const TAMANO_OBJETO = { masclet: 1.5, carro: 1.6, avion: 2.2, pelota: 1.5, mierda: 1.3, trodebac: 1.3, traca: 1.3, coet: 1.3, petardo: 1.3 };
function dibujaArma(id, x, y, ang, dir = 1, extra = 0) {
  const [sx, sy] = aPantalla(x, y), z = Z() * (imagenArma(id) ? 1 : (TAMANO_OBJETO[id] || 1));
  g.save(); g.translate(sx, sy); g.scale(z, z); g.rotate(ang); if (dir < 0 && (id === 'carro' || id === 'avion')) g.scale(-1, 1);
  dibujoArma(id, extra);
  g.restore();
}
// El dibujo en sí, centrado en 0,0, en unidades del mundo.
// modo: 'mundo' (gira para apuntar a la derecha), 'mano' (igual, con la empuñadura en la mano) o 'icono' (tal cual, para menús)
function dibujoArma(id, extra = 0, modo = 'mundo') {
  const im = imagenArma(id), sp = SPEC_IMG[ICONO_DE[id] || id];
  if (im && sp) {
    const t = modo === 'icono' ? 22 : sp.t, s = t / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
    g.save();
    if (modo === 'mano' && sp.mano !== undefined) g.translate(t * sp.mano, 0);   // a lo largo del brazo
    if (modo !== 'icono' && sp.rot) g.rotate(sp.rot);
    if (modo === 'mano' && sp.mano === undefined) g.translate(t * 0.18, 0);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(im, -w / 2, sp.abajo && modo !== 'icono' ? -h : -h / 2, w, h);
    // la mierda pisada parpadea en rojo
    if (id === 'mierda' && extra) { g.fillStyle = '#ff3030'; g.beginPath(); g.arc(0, -h - 3, 2.4, 0, 7); g.fill(); }
    g.restore();
    return;
  }
  dibujoViejo(id, extra);
}
function dibujoViejo(id, extra = 0) {
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const borde = '#1a0f1f';
  switch (id) {
    case 'coet':
      R(-12, -1, 9, 2, '#c8a060');                     // varilla
      R(-4, -3, 12, 6, borde); R(-3, -2, 10, 4, '#e83a3a'); R(-3, -2, 10, 1, '#ff8a7a');
      g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(7, -3); g.lineTo(12, 0); g.lineTo(7, 3); g.fill();
      R(-1, -2, 2, 4, '#ffffff');
      break;
    case 'trodebac':
      R(-5, -3, 10, 6, borde); R(-4, -2, 8, 4, '#f0f0f0'); R(-1, -2, 2, 4, '#e83a3a'); R(-4, -2, 8, 1, '#ffffff');
      R(4, -1, 3, 1, '#4a3a2a');
      break;
    case 'petardo':
      R(-3, -1.5, 6, 3, borde); R(-2.5, -1, 5, 2, '#e83a3a');
      break;
    case 'traca':
      for (let i = -2; i <= 2; i++) { R(i * 5 - 2, -3 + Math.abs(i), 4, 6, borde); R(i * 5 - 1.5, -2.5 + Math.abs(i), 3, 5, i % 2 ? '#e83a3a' : '#ffd23f'); }
      g.strokeStyle = '#3a2a1a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-12, -2); g.quadraticCurveTo(0, 4, 12, -2); g.stroke();
      break;
    case 'masclet':
      R(-5, -14, 10, 14, borde); R(-4, -13, 8, 13, '#c0302a'); R(-4, -13, 2, 13, '#e85a4a'); R(-4, -10, 8, 2, '#ffd23f'); R(-4, -5, 8, 2, '#ffd23f');
      g.strokeStyle = '#3a2a1a'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -14); g.quadraticCurveTo(3, -17, 3, -19); g.stroke();
      break;
    case 'mierda':
      g.fillStyle = borde; g.beginPath(); g.ellipse(0, -2, 9, 4, 0, 0, 7); g.fill();
      g.fillStyle = '#6e4a26'; g.beginPath(); g.ellipse(0, -2, 8, 3, 0, 0, 7); g.fill();
      g.fillStyle = '#5a3a1e'; g.beginPath(); g.ellipse(0, -5, 6, 3, 0, 0, 7); g.fill();
      g.fillStyle = '#7e5a30'; g.beginPath(); g.ellipse(0, -8, 3.5, 2.4, 0, 0, 7); g.fill();
      g.fillStyle = '#9a7240'; g.fillRect(-2, -9, 1.5, 1);
      if (extra) { g.fillStyle = '#ff3030'; g.beginPath(); g.arc(0, -13, 2, 0, 7); g.fill(); }
      break;
    case 'carro': {
      const rueda = (x) => { g.fillStyle = borde; g.beginPath(); g.arc(x, -2, 2.6, 0, 7); g.fill(); g.fillStyle = '#9a9aa8'; g.beginPath(); g.arc(x, -2, 1.3, 0, 7); g.fill(); };
      g.strokeStyle = borde; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-11, -16); g.lineTo(9, -16); g.lineTo(7, -6); g.lineTo(-8, -6); g.closePath(); g.stroke();
      g.strokeStyle = '#c8ccd8'; g.lineWidth = 1.2; g.stroke();
      g.strokeStyle = '#9aa0b0'; g.lineWidth = 0.6;
      for (let i = -8; i <= 6; i += 3.5) { g.beginPath(); g.moveTo(i, -16); g.lineTo(i * 0.9, -6); g.stroke(); }
      g.beginPath(); g.moveTo(-10, -11); g.lineTo(8, -11); g.stroke();
      g.strokeStyle = '#c8ccd8'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-11, -16); g.lineTo(-15, -20); g.stroke();
      R(-17, -21, 4, 2, '#e83a3a');
      R(-6, -21, 9, 5, '#e83a3a'); R(-5, -20, 7, 3, '#ffd23f');    // un petardo gordo dentro
      rueda(-7); rueda(6);
      break;
    }
    case 'pelota': {
      g.fillStyle = borde; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill();
      g.fillStyle = '#1f5fc8'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, 3.4, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(-7, -0.8, 14, 1.6);
      g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(-3, -3.5, 1.6, 0, 7); g.fill();
      break;
    }
    case 'avion': {
      // pancarta
      g.strokeStyle = '#5a5a60'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-26, 0); g.lineTo(-36, 0); g.stroke();
      R(-90, -7, 54, 14, borde); R(-89, -6, 52, 12, '#fff6e0');
      g.save(); g.scale(-1 * Math.sign(1), 1); g.restore();
      R(-26, -5, 40, 10, borde); R(-25, -4, 38, 8, '#e83a3a'); R(-25, -4, 38, 2, '#ff8a7a');
      R(-8, -12, 6, 22, borde); R(-7, -11, 4, 20, '#c0302a');
      R(-28, -10, 6, 8, borde); R(-27, -9, 4, 6, '#c0302a');
      R(4, -4, 6, 4, '#8fd8f0');
      R(14, -6, 2, 12, (extra >> 1) % 2 ? '#3a3a40' : '#9a9aa8');
      break;
    }
    case 'avioneta':
      g.save(); g.scale(0.62, 0.62); g.translate(6, 0);
      R(-26, -5, 40, 10, borde); R(-25, -4, 38, 8, '#e83a3a'); R(-25, -4, 38, 2, '#ff8a7a');
      R(-8, -12, 6, 22, borde); R(-7, -11, 4, 20, '#c0302a'); R(-28, -10, 6, 8, borde); R(-27, -9, 4, 6, '#c0302a');
      R(4, -4, 6, 4, '#8fd8f0'); R(14, -6, 2, 12, '#9a9aa8');
      g.restore();
      g.fillStyle = borde; g.beginPath(); g.arc(-2, 10, 4.5, 0, 7); g.fill(); g.fillStyle = '#1f5fc8'; g.beginPath(); g.arc(-2, 10, 3.6, 0, 7); g.fill(); R(-5.6, 9.4, 7.2, 1.2, '#ffffff');
      break;
    case 'escopeta':
      R(-12, -2, 24, 4, borde); R(-11, -1.5, 22, 2, '#7a7a84'); R(-12, -1, 9, 4, '#8a5a30'); R(-13, 0, 4, 4, borde); R(-12.5, 0.5, 3, 3, '#8a5a30');
      R(10, -1.5, 3, 3, '#c89a5a');
      break;
    case 'punyo':
      g.fillStyle = borde; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); g.fillStyle = '#eeb088'; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill();
      R(-1, -4, 1, 8, '#c48460'); R(2, -4, 1, 8, '#c48460');
      break;
    case 'patada':
      R(-6, -6, 6, 10, borde); R(-5, -5, 4, 8, '#2a3a6a'); R(-7, 2, 14, 5, borde); R(-6, 3, 12, 3, '#ffffff'); R(-6, 5, 12, 1, '#e83a3a');
      break;
    case 'alcantarilla':
      g.fillStyle = borde; g.beginPath(); g.ellipse(0, 0, 10, 10, 0, 0, 7); g.fill();
      g.fillStyle = '#5a5a64'; g.beginPath(); g.ellipse(0, 0, 9, 9, 0, 0, 7); g.fill();
      g.strokeStyle = '#3a3a40'; g.lineWidth = 1; for (let i = -6; i <= 6; i += 3) { g.beginPath(); g.moveTo(-7, i); g.lineTo(7, i); g.stroke(); }
      break;
    case 'extintor':
      R(-4, -10, 8, 18, borde); R(-3, -9, 6, 16, '#e83a3a'); R(-3, -9, 2, 16, '#ff7a6a'); R(-2, -13, 4, 4, '#2a2a2a'); R(1, -13, 6, 2, '#2a2a2a');
      R(-3, -4, 6, 4, '#ffffff');
      break;
    case 'manguera':
      g.strokeStyle = '#e8c020'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 7, 0, 5.5); g.stroke(); R(4, -7, 6, 3, '#9a9aa8');
      break;
    case 'pale':
      for (let i = 0; i < 3; i++) { R(-12, -6 + i * 4.5, 24, 3, borde); R(-11.5, -5.5 + i * 4.5, 23, 2, '#c8965a'); }
      R(-11, -6, 3, 12, '#8a5a30'); R(-1.5, -6, 3, 12, '#8a5a30'); R(8, -6, 3, 12, '#8a5a30');
      break;
    case 'martillo':
      R(-2, -12, 4, 6, borde); R(-6, -14, 12, 3, '#4a4a54'); R(-4, -6, 8, 8, borde); R(-3, -5, 6, 6, '#ffb000'); R(-1, 2, 2, 8, '#9a9aa8');
      break;
    case 'pasar':
      g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.stroke(); R(-1, -5, 2, 6, '#ffffff'); R(-1, -1, 5, 2, '#ffffff');
      break;
    case 'toalla':
      R(-7, -9, 14, 16, borde); R(-6, -8, 12, 14, '#ffffff'); R(-6, 2, 12, 2, '#4cc9f0'); R(-6, -6, 12, 1, '#4cc9f0');
      break;
    default:
      dibujoEspecial(id, extra);
  }
}

function dibujaLapida(o) {
  const [sx, sy] = aPantalla(o.x, o.y), z = Z();
  g.save(); g.translate(sx, sy); g.scale(z, z);
  const im = imagenArma('lapida');
  if (im) {
    // la lápida en pixel art con la cara del difunto encima de la cruz
    dibujoArma('lapida');
    const cara = caraCanvas(o.id, 'juego'), hh = 13, s = hh / cara.height;
    g.imageSmoothingEnabled = true;
    g.drawImage(cara, -cara.width * s / 2 - 1, -28, cara.width * s, hh);
    g.restore();
    return;
  }
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  R(-11, -30, 22, 30, '#1a0f1f'); R(-10, -29, 20, 29, '#8a8a96'); R(-10, -29, 20, 3, '#b0b0bc'); R(-10, -29, 3, 29, '#a0a0ac');
  R(-12, -2, 24, 3, '#1a0f1f'); R(-11, -2, 22, 2, '#5a5a64');
  const cara = caraCanvas(o.id, 'juego');
  const s = 14 / cara.height;
  g.imageSmoothingEnabled = true;
  g.drawImage(cara, -cara.width * s / 2, -26, cara.width * s, 14);
  R(-7, -9, 14, 1, '#5a5a64'); R(-5, -6, 10, 1, '#5a5a64');
  // una flor
  R(8, -6, 1, 6, '#3a8a2a'); R(7, -8, 3, 3, '#ff6fb5');
  g.restore();
}
