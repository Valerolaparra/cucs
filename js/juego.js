'use strict';
// =====================================================================
//  CUCS · la partida: cucs, turnos, cámara, marcador y menús
// =====================================================================

const ALTO_CUC = 64;                                   // alto de un cuc en unidades del mundo
const SPR = SPRITES_DATOS, [CW, CH] = SPR.celda, [OX, OY] = SPR.origen;
const S = ALTO_CUC / SPR.alto;                         // unidades del mundo por píxel del sprite
const EQUIPOS = [
  { nombre: 'ROJOS', col: '#ff5a4d', osc: '#8a1e1a' },
  { nombre: 'AZULES', col: '#4da6ff', osc: '#1a3e8a' },
  { nombre: 'VERDES', col: '#5ad65a', osc: '#1e6a24' },
  { nombre: 'AMARILLOS', col: '#ffd23f', osc: '#8a6a10' },
  { nombre: 'MORADOS', col: '#c86aff', osc: '#5a1e8a' },
  { nombre: 'NARANJAS', col: '#ff9f1c', osc: '#8a4a0a' },
];
const DISPONIBLES = PERSONAJES.filter(p => SPR.personajes[p.id]);
const CUCS_POR_EQUIPO = 4, VIDA_INICIAL = 100;
const TIEMPO_TURNO = 45 * 60, TIEMPO_RETIRADA = 5 * 60;

const MODO_SIMPLE = 7, MODO_NORMAL = 8, MODO_A_HOSTIAS = 9;

const J = {
  pantalla: 'titulo', frames: 0, t: 0,
  // configuración
  parejas: false, mejorDeTres: false, nEquipos: 2, modo: 0, modoJuego: MODO_NORMAL, escenario: 0, filaCfg: 0, gusano: (() => { try { return !!localStorage.getItem('cucs_gusano'); } catch (e) { return false; } })(),
  frases: (() => { try { return localStorage.getItem('cucs_frases') !== 'no'; } catch (e) { return true; } })(),
  // partida
  cucs: [], equipos: [], obj: [], part: [], rotulos: [], destellos: [], trazas: [],
  viento: 0, temblor: 0, actual: null, fase: 'inicio', faseT: 0, reloj: 0, turnoEq: -1,
  carga: null, menuArmas: false, selArma: 0, cursor: null, acabaTurno: false, pausa: false,
  cam: { x: MW / 2, y: MH / 2, z: 1 }, manual: 0, aviso: null,
};

// ---------------------------------------------------------------------
//  Cámara
// ---------------------------------------------------------------------
const Z = () => PH / 760 * J.cam.z;
function aPantalla(x, y) {
  const z = Z(), t = J.temblor;
  const m = J.borrachera && J.borrachera === J.actual && J.fase === 'turno' ? 1 : 0;   // borracho: todo se balancea
  return [(x - J.cam.x) * z + PW / 2 + (t ? rnd(-t, t) : 0) + m * Math.sin(J.t / 37) * 14 * U, (y - J.cam.y) * z + PH / 2 + (t ? rnd(-t, t) : 0) + m * Math.sin(J.t / 23) * 7 * U];
}
function limitaCamara() {
  const z = Z(), vw = PW / 2 / z, vh = PH / 2 / z;
  const x0 = -250 + vw, x1 = MW + 250 - vw, y0 = -260 + vh, y1 = AGUA_Y + 160 - vh;
  J.cam.x = x0 > x1 ? MW / 2 : clamp(J.cam.x, x0, x1);
  J.cam.y = y0 > y1 ? (AGUA_Y - 300) : clamp(J.cam.y, y0, y1);
}
// la alcantarilla solo se pone pegada al suelo: busca suelo un poco por debajo del cursor
function sueloAlcantarilla(x, y) {
  for (let d = -10; d <= 18; d++) {
    const yy = Math.round(y + d);
    if (yy > AGUA_Y - 20) return null;
    if (pisa(x, yy) && !chocaCuerpo(x, yy) && pisa(x - 10, yy + 3) && pisa(x + 10, yy + 3)) return yy;
  }
  return null;
}
const CAIDA_MAX = 50;   // una caída nunca quita más de esto, y solo las más largas de todas llegan
// hasta 350 de caída como siempre (como mucho 20); a partir de ahí sube más despacio hasta 50 en las de 1000 o más
const dañoCaida = caida => Math.min(CAIDA_MAX, Math.round(caida <= 350 ? (caida - 230) / 6 : 20 + (caida - 350) * 30 / 650));
const POTENCIA = 1.3;   // todo lo que se lanza cargando sale un 30% más fuerte
const ALCANCE_LANZA = Math.sqrt(1.2);   // y llega un 20% más lejos (el alcance crece con la velocidad al cuadrado)
function objetivoCamara() {
  // después de un golpe o una explosión, la cámara se queda en la acción hasta el turno siguiente
  // (si el que ha tirado se mueve durante la retirada, se le sigue a él)
  if (J.fase === 'retirada' && J.foco && (Entrada.tiene('izq') || Entrada.tiene('der') || Entrada.tiene('salto'))) J.focoSuelta = true;
  if (J.fase === 'muertes' && J.muriendo) return [J.muriendo.x, J.muriendo.y - 40];
  // lo que hay que ver entero (Splinter cavando, la perforadora) manda sobre todo lo demás
  const fija = J.obj.find(o => o.fija && !o.muerto);
  if (fija) return [fija.x, fija.y - 40];
  if (J.foco && !J.focoSuelta && ['retirada', 'espera', 'muertes'].includes(J.fase)) return J.foco.c ? [J.foco.c.x, J.foco.c.y - 40] : [J.foco.x, J.foco.y - 40];
  const cam = J.obj.find(o => o.camara && o.activo && (o.t ?? 0) >= 0);
  if (cam && cam.tipo === 'ovni') return [cam.x, cam.y + 110];
  if (cam && cam.tipo === 'grua' && cam.fase !== 'baja') {   // entre el colgado y el sitio donde caerá, para ver las dos cosas
    const p = cam.presa; if (cam.fase === 'suelta') return [p.x, p.y - 40];
    const ys = Terreno.sueloBajo(cam.dx, cam.dy);   // si no caben los dos, manda el sitio donde caerá
    return [lerp(p.x, cam.dx, 0.5), Math.max(p.y - 40, (p.y + ys) / 2 - 40, ys - 110)];
  }
  if (cam) return [cam.hx ?? cam.x, (cam.hy ?? cam.y) - 40];
  const vivos = J.obj.filter(o => o.activo && ['coet', 'trodebac', 'traca', 'carro', 'pelota', 'avion', 'masclet', 'mierda'].includes(o.tipo));
  const pro = vivos.find(o => ['coet', 'trodebac', 'traca', 'carro'].includes(o.tipo)) || vivos.find(o => o.tipo === 'pelota') || vivos.find(o => o.tipo === 'avion');
  if (pro) return [pro.x, pro.y - 40];
  const alc = J.obj.find(o => o.tipo === 'alcantarilla');
  if (alc) return alc.t < 46 ? [alc.ox, alc.oy - 40] : [alc.dx, alc.dy - 40];
  const vuela = J.cucs.find(c => c.estado === 'volando' && Math.hypot(c.vx, c.vy) > 2);
  if (vuela) return [vuela.x, vuela.y - 40];
  if (J.cursor) return [J.cursor.x, J.cursor.y];
  if (J.fase === 'muertes' && J.muriendo) return [J.muriendo.x, J.muriendo.y - 40];
  const pet = J.obj.find(o => o.activo && o.tipo === 'petardo') || vivos[0];
  if (pet) return [pet.x, pet.y - 40];
  if (J.actual) return [J.actual.x, J.actual.y - 60];
  return [J.cam.x, J.cam.y];
}
// zoom con el que se ve el mapa entero
const zoomMapaEntero = () => Math.min(PW / (MW + 120), PH / (AGUA_Y + 140)) * 760 / PH;
function pasoCamara() {
  // eligiendo mapa: se ve entero, por debajo del cartel de arriba
  if (J.fase === 'mapa') { Arrastre.toma(); J.cam.z = Math.min(PW / (MW + 120), PH * 0.8 / (AGUA_Y + 140)) * 760 / PH; J.cam.x = MW / 2; J.cam.y = AGUA_Y + 110 - PH / 2 / Z(); return; }
  // zoom y movimiento a mano (teclas, stick derecho, arrastrar, rueda)
  const a = Arrastre.toma();
  let z = J.cam.z * a.zoom;
  if (Entrada.tiene('zoomMas')) z *= 1.025;
  if (Entrada.tiene('zoomMenos')) z /= 1.025;
  J.cam.z = J.zoomPrueba || clamp(z, Math.min(0.45, zoomMapaEntero()), 3.2);   // en los mapas grandes se puede alejar más
  let mx = -a.dx * (devicePixelRatio || 1) / Z(), my = -a.dy * (devicePixelRatio || 1) / Z();
  const v = 12 / J.cam.z;
  if (Entrada.tiene('camIzq')) mx -= v; if (Entrada.tiene('camDer')) mx += v;
  if (Entrada.tiene('camArr')) my -= v; if (Entrada.tiene('camAba')) my += v;
  mx += Entrada.pan.x * v; my += Entrada.pan.y * v;
  if (mx || my) { J.cam.x += mx; J.cam.y += my; J.manual = 150; }
  if (J.manual > 0) J.manual--;
  else { const [tx, ty] = objetivoCamara(); const k = J.foco && J.t - J.foco.t < 110 ? 0.07 : 0.06; J.cam.x = lerp(J.cam.x, tx, k); J.cam.y = lerp(J.cam.y, ty, k); }
  limitaCamara();
  J.temblor = J.temblor > 0.3 ? J.temblor * 0.88 : 0;
}

// ---------------------------------------------------------------------
//  Sprites de los cucs
// ---------------------------------------------------------------------
const hojas = {};
function hoja(id) {
  if (!hojas[id]) { hojas[id] = new Image(); hojas[id].src = `sprites/${id}.png`; }
  return hojas[id];
}
function celda(img, d, pose, dx = -OX, dy = -OY) {
  const i = d.indice[pose] ?? 0, c = i % d.columnas, f = Math.floor(i / d.columnas);
  g.drawImage(img, c * CW, f * CH, CW, CH, dx, dy, CW, CH);
}
function manoDe(c) {
  if (J.gusano) return [c.x + c.dir * GUSANO.mano[0] * S, c.y + GUSANO.mano[1] * S];   // el gusano dispara desde su manita
  const d = SPR.personajes[c.id], h = d.hombro, a = c.angulo * Math.PI / 180;
  const sx = c.x + c.dir * (h[0] - OX) * S, sy = c.y + (h[1] - OY) * S;
  return [sx + c.dir * Math.cos(a) * d.mano * S, sy + Math.sin(a) * d.mano * S];
}
const armaDe = c => ARMA[c.eq.arma];
const apuntable = a => a.tipo === 'carga' || a.tipo === 'apunta' || a.id === 'amplificador' || (a.id === 'forca' && !!J.diana);

function poseDe(c) {
  if (J.pantalla === 'fin' && c.vida > 0) return Math.floor((J.t + c.fase) / 24) % 2 ? 'gana0' : 'gana1';
  if (c.golpe) return poseGolpe(c);
  if (c.estado === 'cuerda') return 'cuelga0';
  if (c.durmiendo && c.estado === 'suelo') return 'ko0';
  if (c.baila && c.estado === 'suelo') return Math.floor((J.t + c.fase) / 9) % 2 ? 'gana0' : 'gana1';
  if (c.enMoto) return c.estado === 'aire' ? 'subida0' : 'quieto0';
  if (c.accion && c.accion.t > 0) return c.accion.pose;
  if (c.estado === 'suelo' && (c.preSalto || c.aterriza > 0)) return 'aterriza0';
  switch (c.estado) {
    case 'ahogado': return 'golpe1';
    case 'volando': return 'golpe0';
    case 'vuela': return 'vuela0';
    case 'aire': return c.voltereta ? 'cumbre0' : c.vy < -1.3 ? 'subida0' : c.vy < 1.3 ? 'cumbre0' : 'bajada0';
    case 'cava': return 'anda' + (Math.floor(c.t / 2) % 8);
  }
  if (c.vida <= 0) return 'ko0';
  if (c.andando) return 'anda' + (Math.floor(c.t / 5) % 8);
  if (c === J.actual && (J.fase === 'turno' || c.rafaga) && !J.menuArmas && !J.cursor && apuntable(armaDe(c))) return 'apunta0';
  return 'quieto' + (Math.floor((J.t + c.fase) / 9) % 6);
}

function dibujaCuc(c) {
  if (c.estado === 'muerto' || c.enviado) return;
  const d = SPR.personajes[c.id], img = hoja(c.id);
  if (!img.complete || !img.naturalWidth) return;
  let [sx, sy] = aPantalla(c.x, c.y); const z = Z() * S;
  if (sx < -200 || sx > PW + 200 || sy < -200 || sy > PH + 300) return;
  const pose = poseDe(c);
  dibujaCuerda(c);
  if (c === J.actual && J.cuerdaFallo && J.cuerdaFallo.t-- > 0) { const f = J.cuerdaFallo, [a, b] = aPantalla(f.x0, f.y0), [e, h] = aPantalla(f.x1, f.y1); g.strokeStyle = 'rgba(200,150,78,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(a, b); g.lineTo(e, h); g.stroke(); }
  // con la farola de Poti elegida, la lleva en la mano para ver su tamaño
  if (c === J.actual && J.fase === 'turno' && c.estado === 'suelo' && !J.menuArmas && !J.cursor && armaDe(c).id === 'farola' && typeof dibujoFarola === 'function') {
    const bx = c.x + c.dir * 16;
    enMundo(bx, c.y, () => dibujoFarola(true), Math.sin(J.t / 30) * 0.02 * c.dir, c.dir);
  }
  // el paraguas abierto encima de la cabeza
  if (c.paraguas && c.estado === 'aire') enMundo(c.x + c.dir * 3, c.y - ALTO_CUC - 40, () => { if (!pintaImg('paraguas', 64)) elipse(0, 0, 28, 12, '#e83a3a'); RR(-1, 0, 2, 30, '#5a3a28'); }, Math.sin(J.t / 14) * 0.08);
  g.save();
  if (c.hundido > 0) {
    const ly = aPantalla(c.x, c.linea)[1];
    g.beginPath(); g.rect(sx - 400, ly - 900, 800, 900); g.clip();
    sy += c.hundido * (ALTO_CUC + 10) * Z();
  }
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.translate(sx, sy);
  if (c.estado === 'volando' || c.voltereta) { const m = ALTO_CUC / 2 * Z(); g.translate(0, -m); g.rotate(c.rot); g.translate(0, m); }
  // atac de Kaito: todo el cuerpo gira y vuela con la cabeza por delante, tumbado boca abajo
  else if (c.kaito && c.kaitoAng !== undefined) { const m = ALTO_CUC / 2 * Z(); g.translate(0, -m); g.rotate(c.kaitoAng + Math.PI / 2); g.translate(0, m); }
  if (c.oculto) g.globalAlpha = clamp(1 - c.oculto, 0, 1);
  if (c.invisible) g.globalAlpha = 0.16 + 0.06 * Math.sin(J.t / 8);
  // chafado por la moto: aplastado contra el suelo y luego se recupera
  if (c.chafado > J.t) { const k = Math.min(1, (c.chafado - J.t) / 20); g.scale(1 + 0.4 * k, 1 - 0.7 * k); }
  g.scale(c.dir * z, z);
  if (J.gusano) { dibujaGusano(c, img, d, pose); g.restore(); return; }
  if (c.estado === 'vuela' && !c.kaito) { g.save(); if (d.mochila && d.ia?.includes('vuela0')) { g.translate(d.mochila[0] - OX, d.mochila[1] - OY); g.rotate(d.mochila[2]); } else g.translate(-60, -150);   // postura nueva: pegado a la espalda (herramientas/posturas_ia_cucs.py)
  g.scale(1 / S, 1 / S); dibujoArma('extintor'); g.restore(); }
  celda(img, d, pose);
  if (c.estado === 'cava' && !c.cavaDir) { g.save(); g.scale(1 / S, 1 / S); g.translate(13 + Math.sin(J.t * 2.3) * 0.8, -ALTO_CUC * 0.36 + (J.t % 3) * 1.2); pintaImg('martillo', 44); g.restore(); }
  if (c.estado === 'cava' && c.cavaDir) { g.save(); g.scale(1 / S, 1 / S); g.translate(10, -ALTO_CUC / 2); g.rotate(Math.atan2(c.cavaDir[1], Math.abs(c.cavaDir[0]) || 0.001)); g.translate(14 + Math.sin(J.t) * 1.2, 0); pintaImg('taladro', 30); g.restore(); }
  dibujaHeridas(c, d, pose);
  if (pose === 'apunta0') {
    const [hx, hy] = d.hombro;
    g.translate(hx - OX, hy - OY); g.rotate(c.angulo * Math.PI / 180);
    const a = armaDe(c);
    celda(img, d, 'brazo', -hx, -hy);
    { const [H, im] = datosHeridas(c); if (H && nivelHeridas(c) === 2 && H.poses.brazo && H.calcas.yeso) calca(im, H.calcas.yeso, H.poses.brazo.y, -hx, -hy); }
    g.translate(d.mano, 0); g.scale(1 / S, 1 / S);
    dibujoArma(a.id, 0, 'mano');
  }
  g.restore();
}

// Modo gusano: cuerpo de gusano dibujado (en píxeles del sprite, los pies en 0,0, mirando a la derecha) y encima la cabeza de su dibujo
// El cuerpo es una imagen de klein (img/armas_extra/gusano.png) al mismo tamaño de píxel que los personajes, para que cuadre con la cabeza.
// Medidas en píxeles del sprite: dónde va la imagen respecto a los pies y dónde queda la barbilla
const GUSANO = { dx: -58, dy: -118, barbilla: -102, mano: [40, -62], hombro: [14, -56] };
// dónde acaba la barbilla (con la barba) de cada uno, en píxeles de su celda quieto0
// a los que tienen la oreja más baja, lo ancho del recorte les llega más abajo
const OREJA = { cerdo: 12, concu: 12, edgar: 12, heman: 12, miquel: 20, moya: 20, prosikito: 20, silver: 12, timpi: 28 };
// a quien tiene la cabeza pequeña en su dibujo se le agranda
const TAMAÑO_CABEZA = { manza: 1.25 };
const BARBILLA = { cerdo: 108, concu: 121, dani: 104, edgar: 112, garri: 111, heman: 108, jaume: 99, manza: 93, miquel: 117, moya: 114,
  negro: 106, pirul: 100, poti: 104, prosikito: 112, rubi: 105, salva: 108, silver: 111, timpi: 117 };
function cabezaGusano(c, d, pose) {
  const anda = c.andando || (c.estado === 'suelo' && Math.abs(c.vx) > 0.3);
  const sk = anda ? Math.sin(J.t / 3.5) * 0.12 : c.estado !== 'suelo' ? -0.08 : Math.sin(J.t / 30) * 0.02;
  const sy = 1 - (anda ? Math.abs(Math.sin(J.t / 3.5)) * 0.06 : Math.sin(J.t / 22) * 0.015);
  // Desplazamiento de la cabeza en la postura actual y anclaje de la barbilla al cuerpo.
  const h0 = d.heridas?.quieto0, h = d.heridas?.[pose];
  const mx = h?.f && h0?.f ? h.f[0] - h0.f[0] : 0;
  const my = h?.f && h0?.f ? h.f[1] - h0.f[1] : 0;
  return {
    cx: d.cabeza[0] + 5 + mx - OX, ey: d.cabeza[1] + 4 + my - OY,
    chin: (BARBILLA[c.id] ?? d.cabeza[1] + 28) + 1 + my - OY,
    x: 29 - sk * GUSANO.barbilla * sy,
    y: GUSANO.barbilla * sy + (anda ? Math.abs(Math.sin(J.t / 3.5)) * 2 : 0),
    k: TAMAÑO_CABEZA[c.id] || 1, sk, sy,
  };
}
function dibujaGusano(c, img, d, pose) {
  const G0 = GUSANO, cuerpo = imagenArma('gusano');
  const { cx, ey, chin, x, y, k, sk, sy } = cabezaGusano(c, d, pose);
  g.save(); g.transform(1, 0, -sk, sy, 0, 0);
  if (cuerpo) g.drawImage(cuerpo, G0.dx, G0.dy, cuerpo.naturalWidth, cuerpo.naturalHeight);
  else { g.fillStyle = '#f3a5b4'; g.fillRect(-20, -110, 40, 110); }
  g.restore();
  const pon = () => { g.translate(x, y); g.scale(k, k); g.translate(-cx, -chin); };
  g.save(); pon();
  g.beginPath();   // por encima de los ojos todo (pelo, orejas, nuca); por debajo, solo la mandíbula hasta la barbilla
  const ej = ey - 8 + (OREJA[c.id] || 0);   // a la altura de las orejas acaba lo ancho (más abajo asoman cuellos de camisa por la nuca)
  g.moveTo(cx - 80, ey - 100); g.lineTo(cx + 80, ey - 100); g.lineTo(cx + 80, ej);
  g.lineTo(cx + 31, ej); g.ellipse(cx, ej, 31, chin - ej, 0, 0, Math.PI); g.lineTo(cx - 80, ej); g.closePath();
  g.clip(); celda(img, d, pose); g.restore();
  g.save(); pon(); dibujaHeridas(c, d, pose); g.restore();
  // el arma, delante del cuerpo
  if (pose === 'apunta0') {   // un bracito rosa que sale del cuerpo y una mano que coge el arma
    const [mx, my] = G0.mano, [hx, hy] = G0.hombro, a = c.angulo * Math.PI / 180;
    g.lineCap = 'round'; g.strokeStyle = '#14101a'; g.lineWidth = 13; g.beginPath(); g.moveTo(hx, hy); g.lineTo(mx, my); g.stroke();
    g.strokeStyle = '#f364ba'; g.lineWidth = 8; g.stroke();
    g.save(); g.translate(mx, my); g.rotate(a);
    g.save(); g.scale(1 / S, 1 / S); dibujoArma(armaDe(c).id, 0, 'mano'); g.restore();
    g.fillStyle = '#14101a'; g.beginPath(); g.ellipse(0, 0, 13, 11, 0, 0, 7); g.fill();
    g.fillStyle = '#f364ba'; g.beginPath(); g.ellipse(0, 0, 10.5, 8.5, 0, 0, 7); g.fill();
    g.fillStyle = '#ff9ad6'; g.beginPath(); g.ellipse(-3, -4, 4, 2.5, 0, 0, 7); g.fill();
    g.strokeStyle = '#14101a'; g.lineWidth = 1.6; g.beginPath(); for (const k of [-4, 0, 4]) { g.moveTo(k, -8); g.lineTo(k, 2); } g.stroke();
    g.restore();
  }
}

// Signos de desgaste: pintados sobre la ilustración (herramientas/heridas_cucs.py) y pegados
// con la transformación de cada pieza en esta postura, como si fueran parte del sprite
const imgHeridas = {};
function imagenHeridas(id) { if (!imgHeridas[id]) { const im = new Image(); im.src = `heridas/${id}.png`; imgHeridas[id] = im; } return imgHeridas[id]; }
function calca(im, cl, t, x0 = -OX, y0 = -OY) {
  const [sx, sy, w, h, ox, oy, esc] = cl;
  g.save(); g.translate(x0, y0); g.transform(...t);
  g.drawImage(im, sx, sy, w, h, ox, oy, w * esc, h * esc);
  g.restore();
}
const nivelHeridas = c => c.vida <= 30 ? 2 : c.vida <= 60 ? 1 : 0;
function datosHeridas(c) {
  const H = typeof HERIDAS_DATOS !== 'undefined' && HERIDAS_DATOS[c.id], im = H && imagenHeridas(c.id);
  return H && im.complete && im.naturalWidth ? [H, im] : [null, null];
}
function puntoSangreCara(d, h) {
  return h?.b ? [h.b[0] - OX, h.b[1] - OY] : [d.cabeza[0] - OX, d.cabeza[1] + 14 - OY];
}
// Usa los puntos de la cara de la misma pose que se está dibujando.
function posicionSangreCara(c) {
  const d = SPR.personajes[c.id], pose = poseDe(c);
  const h = d.heridas?.[pose] || d.heridas?.quieto0;
  const [bocaX, bocaY] = puntoSangreCara(d, h);
  let x = bocaX, y = bocaY;
  if (J.gusano) {
    const cabeza = cabezaGusano(c, d, pose);
    x = cabeza.x + (x - cabeza.cx) * cabeza.k;
    y = cabeza.y + (y - cabeza.chin) * cabeza.k;
  }
  x *= S * c.dir;
  y *= S;
  if (c.estado !== 'volando' && !c.voltereta) return [c.x + x, c.y + y];
  const a = c.rot || 0, centro = ALTO_CUC / 2;
  return [c.x + x * Math.cos(a) - (y + centro) * Math.sin(a),
    c.y - centro + x * Math.sin(a) + (y + centro) * Math.cos(a)];
}
function dibujaOjoMorado(h) {
  if (!h?.o1 || !h.r) return;
  const [x, y] = [h.o1[0] - OX, h.o1[1] - OY];
  g.save();
  g.translate(x, y + h.r * 0.10);
  g.rotate(-0.2);
  g.scale(1, 0.77);
  const r = h.r * 0.53;
  const pigmento = g.createRadialGradient(0, -r * 0.14, 0, 0, 0, r);
  pigmento.addColorStop(0, 'rgba(49,27,64,.79)');
  pigmento.addColorStop(0.55, 'rgba(80,46,99,.63)');
  pigmento.addColorStop(0.83, 'rgba(111,55,96,.31)');
  pigmento.addColorStop(1, 'rgba(111,55,96,0)');
  g.fillStyle = pigmento;
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
  g.restore();
}
// a∘b de dos transformaciones de canvas [a, b, c, d, e, f]
const componAfin = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
  A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
function dibujaHeridas(c, d, pose) {
  const n = nivelHeridas(c), [H, im] = datosHeridas(c);
  // postura redibujada con IA: la cabeza es la de quieto0 movida con 'T' (sin escayola, el brazo no cuadraría)
  const T = d.heridas?.[pose]?.T;
  const t = !d.ia?.includes(pose) ? H?.poses[pose] : T && H?.poses.quieto0?.c ? { c: componAfin(T, H.poses.quieto0.c) } : null;
  if (n && H) {
    if (t && t.c && H.calcas['cab' + n]) calca(im, H.calcas['cab' + n], t.c);
    if (n === 2 && t && t.y && H.calcas.yeso) calca(im, H.calcas.yeso, t.y);
  }
  const h = d.heridas && d.heridas[pose];
  if (c.ojoMorado && !(n && t?.c && H.calcas['cab' + n])) dibujaOjoMorado(h || d.heridas?.quieto0);
  if (c.sangreCaraHasta > J.t && h?.r) {
    const [x, y] = puntoSangreCara(d, h);
    const r = h.r;
    g.save();
    g.globalAlpha *= Math.min(1, (c.sangreCaraHasta - J.t) / 40);
    g.strokeStyle = '#781823'; g.lineWidth = Math.max(1.7, r * 0.15); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x + r * 0.12, y);
    g.quadraticCurveTo(x + r * 0.23, y + r * 0.15, x + r * 0.09, y + r * 0.34); g.stroke();
    g.fillStyle = '#a93135';
    g.beginPath(); g.ellipse(x + r * 0.1, y + r * 0.31, r * 0.065, r * 0.1, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  // el moco pegado en la cara
  if (h && h.r && c.mocoCara) {
    const r = h.r, b = h.b, o = h.o1, x = (b[0] + o[0]) / 2 - OX, y = (b[1] + o[1]) / 2 - OY;
    if (imagenArma('moco')) { g.save(); g.translate(x, y); g.rotate(0.3); pintaImg('moco', r * 0.95); g.restore(); }
    else {
    g.fillStyle = '#2a5a10'; g.beginPath(); g.ellipse(x, y, r * 0.42, r * 0.34, 0.3, 0, 7); g.fill();
    g.fillStyle = '#7ac83a'; g.beginPath(); g.ellipse(x, y, r * 0.36, r * 0.28, 0.3, 0, 7); g.fill();
    g.fillStyle = '#b8f070'; g.beginPath(); g.ellipse(x - r * 0.1, y - r * 0.1, r * 0.1, r * 0.07, 0.3, 0, 7); g.fill();
    g.fillStyle = '#7ac83a'; g.fillRect(x - r * 0.05, y + r * 0.2, r * 0.1, r * 0.35); g.beginPath(); g.arc(x, y + r * 0.55, r * 0.08, 0, 7); g.fill();
    }
  }
  // zetas encima si duerme, y el mareo de pájaro y estrellas si va borracho
  if (h && h.f && h.r && c.durmiendo && imagenArma('zzz')) {
    const r = h.r, f = (J.t % 90) / 90;
    g.save(); g.globalAlpha = Math.min(1, 3 * (1 - f)); g.translate(h.f[0] - OX + r * 1.2, h.f[1] - OY - r * (2 + f * 1.4)); pintaImg('zzz', r * (3 + f * 1)); g.restore(); g.globalAlpha = 1;
  }
  const mareado = c.borracho > 0 || J.borrachera === c;
  if (h && h.f && h.r && c.estado === 'suelo' && mareado && imagenArma('mareo')) {
    const r = h.r;
    g.save(); g.translate(h.f[0] - OX, h.f[1] - OY - r * 1.1); g.rotate(Math.sin(J.t / 15) * 0.15); pintaImg('mareo', r * 5.2); g.restore();
    return;
  }
  // estrellitas de mareo cuando ya casi no puede más, y zetas si duerme
  if (h && h.f && h.r && c.estado === 'suelo' && (c.vida <= 18 || c.borracho > 0 || J.borrachera === c)) {
    const r = h.r, [x, y] = [h.f[0] - OX, h.f[1] - OY];
    for (let i = 0; i < 3; i++) {
      const a = J.t / 12 + i * 2.1, sx = x + Math.cos(a) * r * 0.9, sy = y - r * 0.85 + Math.sin(a) * r * 0.25, s = r * 0.12;
      g.fillStyle = c.borracho > 0 || J.borrachera === c ? '#9be564' : '#ffe066'; g.beginPath();
      for (let k = 0; k < 10; k++) { const rr = k % 2 ? s * 0.45 : s, aa = k * Math.PI / 5 - Math.PI / 2; g.lineTo(sx + Math.cos(aa) * rr, sy + Math.sin(aa) * rr); }
      g.fill();
    }
  }
}

function dibujaEtiqueta(c) {
  if (c.estado === 'muerto' || c.enviado || c.oculto > 0.5 || c.hundido > 0.3 || (c.invisible && c !== J.actual)) return;
  const [sx, sy] = aPantalla(c.x, c.y - ALTO_CUC - 6);
  const vida = String(Math.round(c.vidaVista));
  const w = anchoTxt(vida) + 4 * U;
  g.fillStyle = 'rgba(10,6,16,.75)'; g.fillRect(sx - w / 2, sy - 9 * U, w, 9 * U);
  g.fillStyle = c.eq.col; g.fillRect(sx - w / 2, sy - 1 * U, w, U);
  txt(vida, sx, sy - 7 * U, { col: c.eq.col, alinea: 'centro' });
  if (J.cam.z >= 1.6 || c === J.actual) txt(c.p.nombre, sx, sy - 18 * U, { col: '#ffffff', alinea: 'centro' });
  if (c === J.actual && (J.fase === 'inicio' || J.fase === 'turno') && !J.cursor) {
    const b = Math.sin(J.t / 6) * 3 * U;
    g.fillStyle = c.eq.col;
    g.beginPath(); g.moveTo(sx - 5 * U, sy - 30 * U + b); g.lineTo(sx + 5 * U, sy - 30 * U + b); g.lineTo(sx, sy - 22 * U + b); g.fill();
  }
}

// ---------------------------------------------------------------------
//  Movimiento de los cucs
// ---------------------------------------------------------------------
function chocaCuerpo(x, y) {
  for (let yy = y - 4; yy > y - ALTO_CUC + 6; yy -= 7) {
    if (Terreno.solido(x - 6, yy) || Terreno.solido(x + 6, yy) || Terreno.solido(x, yy)) return true;
  }
  return Terreno.solido(x, y - ALTO_CUC + 8);
}
function pisa(x, y) { const yy = Math.floor(y) + 1; return Terreno.solido(x - 5, yy) || Terreno.solido(x, yy) || Terreno.solido(x + 5, yy); }
// deja los pies justo encima del suelo
function asienta(c) { c.y = Math.floor(c.y); for (let k = 0; k < 4 && !pisa(c.x, c.y); k++) c.y++; for (let k = 0; k < 12 && chocaCuerpo(c.x, c.y); k++) c.y--; }

// Busca el hueco libre más cercano (primero hacia arriba, luego a los lados); si no hay, abre uno
function desatasca(c) {
  for (let d = 1; d <= 48; d++) {
    for (const [dx, dy] of [[0, -d], [d, -d * 0.5], [-d, -d * 0.5], [d, 0], [-d, 0]]) {
      if (!chocaCuerpo(c.x + dx, c.y + dy)) { c.x += dx; c.y += dy; asienta(c); if (!pisa(c.x, c.y)) { c.estado = 'aire'; c.vy = Math.max(c.vy || 0, 0); } return; }
    }
  }
  Terreno.agujero(c.x, c.y - ALTO_CUC / 2, ALTO_CUC / 2 + 6, false);
  Terreno.agujero(c.x, c.y - ALTO_CUC + 10, 14, false);
}
function anda(c, dir) {
  if (c.dir !== dir) { c.dir = dir; c.giroT = 6; return; }
  if (c.giroT > 0) return;
  c.andando = true;
  const nx = c.x + dir * 1.05;
  // sube solo escalones y piedrecitas de hasta 16 de alto; si es más, no pasa
  for (let sube = 0; sube <= 16; sube++) {
    if (!chocaCuerpo(nx, c.y - sube)) {
      c.x = nx; c.y -= sube;
      let baja = 0; while (baja < 12 && !pisa(c.x, c.y)) { c.y++; baja++; }
      if (!pisa(c.x, c.y)) { c.estado = 'aire'; c.vx = dir * 0.8; c.vy = 0; }
      return;
    }
  }
}
// salto hacia delante; si se vuelve a pulsar enseguida, se convierte en un salto alto hacia arriba
// Primero se agacha un momento; si en ese momento se vuelve a pulsar, el salto es una voltereta alta hacia atrás.
function salta(c, alto) {
  if (c.preSalto) { c.preSalto.alto = true; return; }
  if (c.estado !== 'suelo') return;
  c.preSalto = { t: alto ? 6 : 10, alto };
}
function despega(c) {
  const alto = c.preSalto.alto; c.preSalto = null;
  if (alto) {
    c.vx = -c.dir * 0.7; c.vy = -5.9; c.voltereta = { giro: 0 };
    tono(330, 880, 0.14, 'square', 0.06);
  } else { c.vx = c.dir * 2.3; c.vy = -4.3; SONIDO.salto(); }
  c.saltoT = J.t; c.dobleHecho = true; c.estado = 'aire'; c.y -= 1; c.cima = c.y;
  for (let i = 0; i < 4; i++) particula({ tipo: 'tierra', x: c.x + rnd(-6, 6), y: c.y, vx: rnd(-1, 1), vy: rnd(-1.2, -0.3), g: G, r: 1.5, col: Terreno.esc.capas.borde[0], vida: 20 });
}

function fisicaCuc(c) {
  c.t++;
  if (c.golpe) pasoGolpe(c);
  if (c.accion && c.accion.t > 0) c.accion.t--;
  if (c.giroT > 0) c.giroT--;
  c.vidaVista += (c.vida - c.vidaVista) * 0.08; if (Math.abs(c.vida - c.vidaVista) < 0.5) c.vidaVista = c.vida;
  if (c.estado === 'muerto') return;
  if (c.congelado) return;
  if (c.estado === 'cuerda') { pasoCuerda(c); return; }
  if (c.veneno && c.t % 22 === 0) particula({ tipo: 'humo', x: c.x + rnd(-8, 8), y: c.y - ALTO_CUC + rnd(-4, 8), vx: rnd(-0.3, 0.3), vy: rnd(-0.8, -0.3), r: rnd(1.5, 3), vida: 40, col: '#8fe36a' });
  if (c.durmiendo && c.estado === 'suelo' && c.t % 40 === 0 && !imagenArma('zzz')) rotulo('Z', c.x + c.dir * 10, c.y - 30, { col: '#c8a0ff', tam: 1.5, vida: 60, sube: 0.5 });
  if (c.baila && c.t % 26 === 0) particula({ tipo: 'corazon', x: c.x + rnd(-14, 14), y: c.y - ALTO_CUC - 6, vx: rnd(-0.4, 0.4), vy: -0.8, r: 2.5, vida: 45, col: pick(['#ff6fb5', '#ffd23f', '#4da6ff']) });
  if (c.estado === 'ahogado') { c.y += 0.5; c.t2 = (c.t2 || 0) + 1; if (c.t2 > 90) { c.estado = 'muerto'; } return; }
  if (c.y > AGUA_Y + 8) {
    anotaDaño(c, c.vida);
    c.estado = 'ahogado'; c.vida = 0; c.vx = c.vy = 0; chapuzon(c.x, 30);
    rotulo('¡AL AGUA!', c.x, AGUA_Y - 60, { tam: 2, col: '#bfefff', vida: 80 });
    const j = J.jugada;
    if (j && !j.cerrada) {
      j.agua = (j.agua || 0) + 1;
      if (j.agua === 2) muestraCita(['que-nos-vamos-a-ahogar', 'houston', 'tragame'], 6, 0.7);
      else if (c === J.actual && c.saltoT >= j.inicio && !c.ultimoGolpe) muestraCita(['sa-tirao', 'paco', 'surrealismo'], 4);
      else if (c === J.actual) muestraCita(['claro-que-si-campeon', 'es-lamentable-y-es-lamentable', 'tragame'], 4);
      else if (c.ultimoGolpe?.turno === J.turnos && c.ultimoGolpe.tipo === 'punyo') muestraCita(['jajaja-hasta-manyana', 'tomate', 'castanya', 'toma-ya'], 5);
    }
    if (!muestraCita(c.cavoEnTurno === J.turnos ? ['tragame', 'houston'] : ['paco', 'piscinas', 'tragame', 'houston'], 3)) habla(c, pick(FRASES.agua), true, AGUA_Y - 100);
    if (c === J.actual) J.acabaTurno = true;
    return;
  }
  if (c.aterriza > 0) c.aterriza--;
  if (c.estado === 'suelo' && c.preSalto && --c.preSalto.t <= 0) despega(c);
  // si se ha quedado con el cuerpo metido en el terreno (algo pegado encima, un agujero que se cierra...), se le saca
  if ((c.estado === 'suelo' || c.estado === 'aire') && chocaCuerpo(c.x, c.y)) {
    if (++c.dentro > 3) { desatasca(c); c.dentro = 0; }
  } else c.dentro = 0;
  // si se queda atascado en el aire sin moverse, se le posa (si no, el turno no acaba nunca)
  if (c.estado === 'aire' || c.estado === 'volando') {
    const mov = Math.abs(c.x - (c.ux ?? c.x)) + Math.abs(c.y - (c.uy ?? c.y));
    c.atasco = mov < 0.25 ? (c.atasco || 0) + 1 : 0;
    if (c.atasco > 40) { c.atasco = 0; for (let k = 0; k < 30 && chocaCuerpo(c.x, c.y); k++) c.y--; asienta(c); c.estado = 'suelo'; c.vx = c.vy = 0; c.rot = 0; c.voltereta = null; }
  } else c.atasco = 0;
  c.ux = c.x; c.uy = c.y;
  if (c.estado === 'suelo') {
    const puente = J.puenteCita;
    if (puente && c.andando && Math.abs(c.x - puente.x) < 14 && Math.abs(c.y - puente.y) < 15) {
      J.puenteCita = null;
      muestraCita(['molt-be-estupendo', 'fas', 'enhorabuena', 'ole-tu'], 3);
    }
    // sigue de pie con la misma regla con la que se aterriza: si tiene suelo debajo o si no puede bajar ni un píxel
    // (si no, en algunos huecos se pasaba cada fotograma de 'suelo' a 'aire' y se veía entre dos posturas)
    const apoyado = () => pisa(c.x, c.y) || chocaCuerpo(c.x, c.y + 1);
    if (!apoyado()) { const y0 = c.y; asienta(c); if (!apoyado()) { c.y = y0; c.estado = 'aire'; c.vx = 0; c.vy = 0; } }
    return;
  }
  if (c.estado === 'cava') return;
  if (c.estado === 'vuela') {
    c.vy += G * 0.55;
    c.vx *= 0.99; c.vy = clamp(c.vy, -4, 5); c.vx = clamp(c.vx, -4, 4);
  } else if (c.recto > 0 && c.estado === 'volando') { c.recto--; c.vy = 0; }   // la patada: en línea recta un rato
  else { c.recto = 0; c.vy += G; }
  if (c.paraguas && c.estado === 'aire' && c.vy > 1.1) { c.vy = 1.1; c.cima = c.y; c.vx = clamp(c.vx + J.viento * 0.02, -2, 2); }
  if (c.estado === 'volando') c.rot += c.giro;
  if (c.voltereta) {   // una vuelta entera hacia atrás mientras sube y baja
    const v = Math.min(0.2, 2 * Math.PI - Math.abs(c.voltereta.giro));
    c.voltereta.giro -= c.dir * v; c.rot = c.voltereta.giro;
    if (v <= 0) { c.voltereta = null; c.rot = 0; }
  }
  // con el extintor la caída se cuenta desde donde deja de frenar: si baja despacio y aterriza, no duele.
  // Si se le acaba o lo suelta en lo alto, pasa a 'aire' y la caída desde ahí sí cuenta
  if (c.estado === 'vuela' && c.vy < 3.5) c.cima = c.y;
  c.cima = Math.min(c.cima ?? c.y, c.y);
  const pasos = Math.max(1, Math.ceil(Math.hypot(c.vx, c.vy)));
  for (let i = 0; i < pasos; i++) {
    const nx = c.x + c.vx / pasos;
    if (chocaCuerpo(nx, c.y)) {
      // ¿es un escalón pequeño?
      if (!chocaCuerpo(nx, c.y - 5) && c.vy >= 0) { c.x = nx; c.y -= 5; }
      else { c.vx = c.estado === 'volando' ? -c.vx * 0.4 : 0; c.recto = 0; }
    } else c.x = nx;
    const ny = c.y + c.vy / pasos;
    if (c.vy > 0 && (pisa(c.x, ny) || chocaCuerpo(c.x, ny))) {
      const golpe = c.vy;
      if (c.estado === 'volando' && Math.hypot(c.vx, c.vy) > 3) {
        const [ax, ay] = Terreno.normal(c.x, ny + 2, 8);
        const vn = c.vx * ax + c.vy * ay;
        c.vx = (c.vx - 2 * vn * ax) * 0.45; c.vy = (c.vy - 2 * vn * ay) * 0.35;
        if (golpe > 8.5) daña(c, Math.round((golpe - 8.5) * 4));
        if (c.vy > -1) c.vy = Math.min(c.vy, -1);
        break;
      }
      // al caer andando o saltando solo duele si la caída es de verdad alta (no por saltar)
      const caida = c.y - (c.cima ?? c.y);
      if (caida > 230 && !c.sinCaida && !c.paraguas) daña(c, dañoCaida(caida));
      c.sinCaida = false;
      c.cima = undefined;
      c.estado = 'suelo'; c.vx = c.vy = 0; c.rot = 0; c.voltereta = null;
      if (c.accion) c.accion = null;
      c.y = ny; asienta(c);
      if (c.ultimoGolpe?.turno === J.turnos && c.vida > 0) {
        const { x, tipo } = c.ultimoGolpe;
        c.ultimoGolpe = null;
        if (tipo === 'patada' && Math.abs(c.x - x) >= Math.min(250, MW * 0.15)) muestraCita(['como-un-pepino', 'castanya', 'toma-ya'], 4);
        else if (c.y > AGUA_Y - 70) muestraCita(['imposible','casi','que-nos-vamos-a-ahogar'], 4);
      }
      // aterriza flexionando las piernas y levantando un poco de polvo
      if (golpe > 1.5) {
        c.aterriza = Math.min(12, 4 + golpe * 1.5);
        for (let i = 0; i < Math.min(8, golpe * 1.5); i++) particula({ tipo: 'humo', x: c.x + rnd(-10, 10), y: c.y - 2, vx: rnd(-1.2, 1.2), vy: rnd(-0.6, -0.1), r: rnd(2, 3.5), vida: 25, col: 'rgba(220,210,190,.8)' });
        chasquido(0.06, Math.min(0.25, golpe * 0.03), 400);
      }
      return;
    }
    if (c.vy < 0 && chocaCuerpo(c.x, ny)) { c.vy = 0; break; }
    c.y = ny;
  }
  if (c.x < -200 || c.x > MW + 200) { c.vx *= 0.98; }
}

// ---------------------------------------------------------------------
//  Empezar partida
// ---------------------------------------------------------------------
function nuevoCuc(p, eq) {
  return { p, id: p.id, eq, x: 0, y: 0, vx: 0, vy: 0, dir: 1, vida: VIDA_INICIAL, vidaVista: VIDA_INICIAL, puntos: { rival: 0, bajas: 0, propio: 0, amigo: 0 }, estado: 'aire', angulo: -25, t: 0, fase: Math.floor(Math.random() * 60),
    rot: 0, giro: 0, accion: null, dañoTurno: 0, andando: false, giroT: 0, oculto: 0 };
}
// Se buscan apoyos con suficiente terreno bajo los pies y espacio para caer sin rozar el techo.
function sitiosLibres(n, azar) {
  const candidatos = [];
  const alturas = Terreno.alturas;
  const porAltura = alturas.map(() => 0);
  for (let x = 70; x < MW - 70; x += 8) {
    let aire = 0, cielo = true;
    for (let y = 16; y < AGUA_Y - 70; y++) {
      if (!Terreno.solido(x, y)) { aire++; continue; }
      if (aire >= ALTO_CUC + 38 &&
          [-14, 0, 14].every(dx => Terreno.solido(x + dx, y + 10) && Terreno.solido(x + dx, y + 22))) {
        const pie = y - 1;
        let despejado = !chocaCuerpo(x, pie);
        for (let yy = pie - 8; despejado && yy >= pie - ALTO_CUC - 36; yy -= 4) {
          if (Terreno.solido(x - 9, yy) || Terreno.solido(x + 9, yy)) { despejado = false; break; }
        }
        if (despejado) {
          const altura = alturas.findIndex(yNivel => Math.abs(yNivel - pie) < 55 * Terreno.escala);
          if (!alturas.length || altura >= 0) candidatos.push({ x, y: pie, altura, cielo, distancia: Infinity, desempate: azar() * 18 });
        }
      }
      aire = 0; cielo = false;
    }
  }
  const puestos = [];
  // Prioridad al cielo abierto y a los puntos alejados de los que ya se han elegido.
  while (puestos.length < n) {
    let mejor = null, valor = -Infinity;
    let menorOcupacion = Infinity;
    for (const c of candidatos) {
      if (c.distancia < 76) continue;
      const ocupacion = porAltura[c.altura] ?? 0;
      if (ocupacion > menorOcupacion) continue;
      const puntuacion = Math.min(410, c.distancia) + (c.cielo ? 170 : 0) + c.desempate;
      if (ocupacion < menorOcupacion || puntuacion > valor) {
        mejor = c; valor = puntuacion; menorOcupacion = ocupacion;
      }
    }
    if (!mejor) break;
    puestos.push(mejor);
    if (mejor.altura >= 0) porAltura[mejor.altura]++;
    for (const c of candidatos) c.distancia = Math.min(c.distancia, Math.hypot(c.x - mejor.x, c.y - mejor.y));
  }
  return puestos;
}
// Munición inicial para cada modo.
const armaPermanente = id => id === 'boladrac' || id === 'pasar' || id === 'toalla';
const ARMAS_A_HOSTIAS = new Set([
  'punyo', 'patada', 'pasar', 'toalla', 'cuerda', 'extintor', 'alcantarilla', 'wallapop',
  'muelle', 'paraguas', 'portales', 'pale', 'ladrillos', 'escalera', 'amplificador',
  'ultrasonido', 'taladro', 'martillo',
]);
const DRAC_MINUTOS_A_HOSTIAS = {
  kinton: 2, basto: 4, mosdelsol: 6, triangle: 8, kaito: 10, kamehame: 12, forca: 14,
};
function habilitadaAHostias(id) {
  return ARMAS_A_HOSTIAS.has(id) || J.dracDado?.has(id);
}
const armaBase = () => J.modoJuego === MODO_A_HOSTIAS ? 'punyo' : 'coet';
const BASICAS_PROGRESIVO = ['coet', 'trodebac', 'escopeta', 'punyo', 'patada'];
const ARMAS_SIMPLE = new Set(['coet', 'trodebac', 'escopeta', 'punyo', 'patada', 'traca', 'masclet', 'cuerda', 'extintor', 'pale']);
const ARMAS_NORMAL = new Set([
  ...ARMAS_SIMPLE, 'avioneta', 'mierda', 'martillo', 'escalera', 'paraguas', 'dron', 'carro', 'muelle',
]);
function municionInicial(a) {
  const m = J.modoJuego ?? 1;
  if (m === MODO_A_HOSTIAS) return ARMAS_A_HOSTIAS.has(a.id) ? a.municion : 0;
  if (armaPermanente(a.id)) return Infinity;
  if (m === MODO_SIMPLE) return ARMAS_SIMPLE.has(a.id) ? a.municion : 0;
  if (m === MODO_NORMAL) return ARMAS_NORMAL.has(a.id) ? a.municion : 0;
  if (m === 3 || m === 4) return Infinity;
  if (m === 5 || m === 6) return 0;   // random: las reparte armasRandom al empezar (o cada turno)   // una sola arma: al principio están todas, hasta que el primero elige
  if (m === 2) return a.especial || a.super || DRAC_RONDA_TOPE[a.id] ? 0 : a.municion === Infinity ? Infinity : Math.max(1, a.municion);   // a tope: cada uno su especial; las superdestructivas van saliendo
  if (m === 0) return BASICAS_PROGRESIVO.includes(a.id) ? a.municion : 0;
  if (DRAC_RONDA[a.id]) return 0;   // las de bola de drac llegan más tarde, cada una en su ronda
  return nivelDe(a) === 'normal' && !esMedia(a) ? a.municion : 0;   // chetado: al principio las flojitas; las demás y las superdestructivas salen más tarde
}
// Orden en que se desbloquean: primero las normales (de menos a más destructivas), luego las especiales,
// luego las más destructivas de cada grupo y al final las superdestructivas
function ordenDesbloqueo() {
  const de = n => ARMAS.filter(a => nivelDe(a) === n && municionInicial(a) === 0 && (n === 'super' || a.municion !== 0)).sort((a, b) => (DESTRUCCION[a.id] ?? 5) - (DESTRUCCION[b.id] ?? 5)).map(a => a.id);
  return [...de('normal'), '*especiales', ...de('fuerte'), ...de('super')];
}
// En el modo chetado todo eso llega por rondas (una ronda = un turno de cada equipo)
// las superdestructivas no llegan por rondas: solo en las cajas, o cuando la partida ya lleva 15 minutos
const ETAPAS_NORMAL = [{ ronda: 7, nivel: 'especial' }];
const ETAPAS_CHETADO = [{ ronda: 4, nivel: 'media' }, { ronda: 7, nivel: 'especial' }, { ronda: 12, nivel: 'fuerte' }, { minutos: 20, nivel: 'super' }];
// en el modo chetado las armas de la sección BOLA DE DRAC salen casi al final: la ronda en que llega cada una
// (la Força Universal es superdestructiva y sigue llegando con ellas)
const DRAC_RONDA = { kinton: 15, basto: 15, mosdelsol: 15, triangle: 15, kaito: 17, kamehame: 17 };
// en el modo a tope el núvol y el bastó están desde el principio y las otras llegan más tarde
const DRAC_RONDA_TOPE = { mosdelsol: 3, triangle: 3, kaito: 5, kamehame: 5 };
const MEDIA_DESDE = 3;
// En Chetado, estas armas están disponibles desde el inicio aunque superen el umbral de las básicas.
const AL_PRINCIPIO = new Set([
  'coet', 'trodebac', 'cuerda', 'patinete', 'martillo', 'extintor', 'portales',
  'traca', 'masclet', 'dron', 'bombona', 'taladro',
]);
const esMedia = a => nivelDe(a) === 'normal' && (DESTRUCCION[a.id] ?? 0) >= MEDIA_DESDE && !AL_PRINCIPIO.has(a.id);
// En el modo a tope las superdestructivas salen de una en una, una cada ronda, de menos a más bestia
function etapasATope() {
  if ((J.modoJuego ?? 1) !== 2 || !J.equipos.length) return;
  const ronda = Math.floor(J.turnos / J.equipos.length);
  const supers = ARMAS.filter(a => a.super).sort((a, b) => (DESTRUCCION[a.id] ?? 9) - (DESTRUCCION[b.id] ?? 9));
  while ((J.superSig || 0) < Math.min(ronda, supers.length)) {
    const a = supers[J.superSig = (J.superSig || 0) + 1, J.superSig - 1];
    for (const e of J.equipos) e.municion[a.id] = Math.max(e.municion[a.id] || 0, 1);
    J.nueva = { id: a.id, t: 150 }; aviso(`¡SUPERDESTRUCTIVA: ${a.nombre}!`); titulo('¡SUPERDESTRUCTIVA!', '#ff3a3a', 4, 90);
  }
}
// Modos RANDOM: una selección al azar de armas para toda la partida, o una pequeña nueva en cada turno.
// Casi todas normales, alguna bestia y de vez en cuando una superdestructiva. Las especiales de cada uno van aparte.
const RANDOM_PARTIDA = { normal: 9, fuerte: 3, super: 1 };
const RANDOM_ESPECIAL = 0.25;   // en RANDOM TOTAL, probabilidad de poder usar la especial en un turno
function armasRandom(cuantas) {
  const vale = a => a.tipo !== 'pronto' && !armaPermanente(a.id) && !a.especial && !(typeof OCULTAS !== 'undefined' && OCULTAS.has(a.id));
  const sel = [];
  for (const [nivel, n] of Object.entries(cuantas)) {
    const bolsa = ARMAS.filter(a => vale(a) && nivelDe(a) === nivel);
    for (let i = 0; i < n && bolsa.length; i++) sel.push(bolsa.splice(Math.floor(Math.random() * bolsa.length), 1)[0]);
  }
  return sel;
}
// RANDOM TOTAL: al empezar su turno, el equipo pierde las 4 del turno anterior (lo de las cajas y los deseos se queda) y le tocan 4 nuevas
function repartoRandomTotal(eq) {
  for (const [id, n] of Object.entries(eq.randomDadas || {})) eq.municion[id] = n === Infinity || eq.municion[id] === Infinity ? 0 : Math.max(0, (eq.municion[id] || 0) - n);
  const sel = armasRandom(Math.random() < 0.1 ? { normal: 3, super: 1 } : Math.random() < 0.5 ? { normal: 3, fuerte: 1 } : { normal: 4 });
  eq.randomDadas = {};
  for (const a of sel) { const n = a.municion > 0 ? a.municion : 1; eq.randomDadas[a.id] = n; eq.municion[a.id] = (eq.municion[a.id] || 0) + n; }
  eq.arma = sel[0].id;
  // la especial de cada personaje solo se puede usar en algunos turnos, al azar (más o menos 1 de cada 4)
  J.especialesListos = Math.random() < RANDOM_ESPECIAL;
  aviso('ARMAS DE ESTE TURNO: ' + sel.map(a => a.nombre).join(' · ') + (J.especialesListos ? ' · ¡Y TU ESPECIAL!' : ''));
}
function etapasDrac() {
  const m = J.modoJuego ?? 1, aHostias = m === MODO_A_HOSTIAS;
  const tabla = aHostias ? DRAC_MINUTOS_A_HOSTIAS : m === 1 ? DRAC_RONDA : m === 2 ? DRAC_RONDA_TOPE : null;
  if (!tabla || !J.equipos.length) return;
  const progreso = aHostias
    ? (J.t - J.inicioPartida) / 3600 * (PARAMS.has('reloj') ? +PARAMS.get('reloj') : 1)
    : Math.floor(J.turnos / J.equipos.length);
  const llegan = Object.keys(tabla).filter(id => ARMA[id] && !J.dracDado.has(id) && progreso >= tabla[id]);
  for (const id of llegan) { J.dracDado.add(id); const a = ARMA[id]; for (const e of J.equipos) e.municion[id] = Math.max(e.municion[id] || 0, a.municion > 0 ? a.municion : 1); J.nueva = { id, t: 150 }; }
  if (llegan.length) { aviso(`¡BOLA DE DRAC: ${llegan.map(id => ARMA[id].nombre).join(' Y ')}!`); titulo('¡BOLA DE DRAC!', '#ff9f1c', 4, 90); }
}
function etapasArmas() {
  const etapas = J.modoJuego === MODO_NORMAL ? ETAPAS_NORMAL : J.modoJuego === 1 ? ETAPAS_CHETADO : null;
  if (!etapas || !J.equipos.length) return;
  const ronda = Math.floor(J.turnos / J.equipos.length);
  const minutos = (J.t - (J.inicioPartida ?? J.t)) / 3600 * (PARAMS.has('reloj') ? +PARAMS.get('reloj') : 1);
  const llega = e => e.minutos != null ? minutos >= e.minutos : ronda >= e.ronda;
  while (J.etapa < etapas.length && llega(etapas[J.etapa])) {
    const n = etapas[J.etapa++].nivel;
    if (n === 'especial') { J.especialesListos = true; aviso('¡YA SE PUEDEN USAR LAS ESPECIALES!'); titulo('¡ESPECIALES!', '#ffd23f', 4, 90); continue; }
    if (n === 'media') { for (const a of ARMAS) if (esMedia(a) && !DRAC_RONDA[a.id]) for (const e of J.equipos) e.municion[a.id] = Math.max(e.municion[a.id] || 0, a.municion > 0 ? a.municion : 1); aviso('¡LLEGAN MÁS ARMAS!'); titulo('¡MÁS ARMAS!', '#7ad0ff', 4, 90); continue; }
    for (const a of ARMAS) if (nivelDe(a) === n && !DRAC_RONDA[a.id]) for (const e of J.equipos) e.municion[a.id] = Math.max(e.municion[a.id] || 0, a.municion > 0 ? a.municion : 1);
    aviso(n === 'fuerte' ? '¡LLEGAN LAS ARMAS MÁS BESTIAS!' : '¡SUPERDESTRUCTIVAS DESBLOQUEADAS!');
    titulo(n === 'fuerte' ? '¡MÁS DESTRUCCIÓN!' : '¡SUPERDESTRUCTIVAS!', n === 'fuerte' ? '#ff9f1c' : '#ff3a3a', 4, 100);
  }
}
function desbloquea() {
  const id = J.desbloqueo && J.desbloqueo.shift();
  if (!id) return;
  if (id === '*especiales') { J.especialesListos = true; aviso('¡YA SE PUEDEN USAR LAS ESPECIALES!'); titulo('¡ESPECIALES!', '#ffd23f', 4, 90); return; }
  const a = ARMA[id];
  for (const e of J.equipos) e.municion[id] = Math.max(e.municion[id] || 0, a.municion > 0 ? a.municion : 1);
  J.nueva = { id, t: 150 };
  aviso(`¡NUEVA ARMA: ${a.nombre}!`);
}
// El mapa combina el escenario, la escala y la forma del terreno.
function generaMapa() {
  const fija = PARAMS.has('semilla');
  const inicial = fija ? +PARAMS.get('semilla') : Math.floor(Math.random() * 1e9);
  const azar = semillaAzar(inicial);
  const esc = ESCENARIOS[J.escenario === ESCENARIOS.length ? Math.floor(azar() * ESCENARIOS.length) : J.escenario];
  const n = J.cucs.length;
  const tamañoMinimo = lerp(0.61, 1.08, clamp((n - 4) / 20, 0, 1));
  let sitios;
  for (let intento = 0; intento < 3; intento++) {
    const reserva = intento === 2;
    const normal = fija ? 1 : azar() < (n >= 16 ? 0.4 : 0.24) ? lerp(1.5, 1.8, azar()) : lerp(tamañoMinimo, 1.45, azar());
    let tamaño = PARAMS.has('tamano') ? +PARAMS.get('tamano') : normal;
    if (reserva) tamaño = 1.25;
    else if (intento === 1 && !fija && !PARAMS.has('tamano')) tamaño = Math.max(1.24, tamaño);
    Terreno.tamaño(tamaño);
    Terreno.genera(esc, intento === 0 ? inicial : Math.floor(azar() * 1e9), {
      evitar: fija ? null : J.ultimaPlantilla, reserva,
    });
    sitios = sitiosLibres(n + 4, azar);
    const alturasOcupadas = new Set(sitios.slice(0, n).map(p => p.altura));
    if (sitios.length >= n && alturasOcupadas.size >= Terreno.alturas.length) break;
  }
  J.ultimaPlantilla = Terreno.plantilla;
  if (!J.fondo || !J.fondo.src.endsWith(`fondos/${esc.id}.jpg`)) { J.fondo = new Image(); J.fondo.src = `fondos/${esc.id}.jpg`; J.fondoListo = null; }
  J.esc = esc;
  colocaCucs(sitios);
  return esc;
}
function colocaCucs(sitios) {
  // En los mapas escalonados el reparto alterna equipos dentro de cada nivel.
  const puestos = sitios.slice(0, J.cucs.length);
  puestos.sort((a, b) => a.altura - b.altura || a.x - b.x);
  const equipos = baraja(J.equipos);
  if (Terreno.alturas.length) {
    puestos.forEach((p, i) => coloca(equipos[i % equipos.length].cucs[Math.floor(i / equipos.length)], p));
  } else for (let i = 0; i < puestos.length; i += equipos.length) {
    const franja = puestos.slice(i, i + equipos.length).sort((a, b) => a.y - b.y);
    franja.forEach((p, k) => coloca(equipos[(k + i / equipos.length) % equipos.length].cucs[i / equipos.length], p));
  }
  function coloca(c, {x, y}) {
    Object.assign(c, { x, y: y - 24, dir: x < MW / 2 ? 1 : -1, vx: 0, vy: 0, estado: 'aire', cima: y - 24 });
  }
  J.obj = J.modoJuego === MODO_A_HOSTIAS ? [] : sitios.slice(J.cucs.length).map(({x,y}) =>
    ({ tipo: 'mierda', x, y: y - 4, vx: 0, vy: 0, r: 4, fisica: true, t: 61, mecha: 0 }));
}
function otroMapa() {
  generaMapa();
  Object.assign(J, { part: [], rotulos: [], destellos: [], trazas: [] });
  J.cam = { x: MW / 2, y: MH / 2, z: 1 };
}
function empiezaPartida(equipos, revancha = false) {
  if (!revancha) {
    J.enParejas = J.parejas && equipos.length === 4;
    J.enSerie = J.mejorDeTres;
    J.victorias = Array(J.enParejas ? 2 : equipos.length).fill(0);
    J.finSerie = false;
  }
  J.plantillas = equipos.map(lista => lista.slice());
  Object.assign(J, { jugada: null, cita: null, puenteCita: null, primeraCaja: false, confirmar: false, parada: 0, temblor: 0, aviso: null,
    titulo: null, foco: null, manchas: null, azul: null, alarma: 0, perreo: 0, muriendo: null, manual: 0 });
  Video.reinicia();
  J.equipos = equipos.map((lista, i) => ({ ...EQUIPOS[i], n: i, bando: J.enParejas ? i % 2 : i, cucs: [], sig: 0, arma: armaBase(),
    municion: Object.fromEntries(ARMAS.map(a => [a.id, municionInicial(a)])) }));
  J.armaUnica = null; J.menuUnicaAbierto = false; J.desbloqueo = ordenDesbloqueo(); J.etapa = 0; J.superSig = 0; J.inicioPartida = J.t; J.dracDado = new Set(); J.especialesListos = J.modoJuego >= 2 && J.modoJuego <= 6;
  J.cucs = [];
  J.equipos.forEach((eq, i) => equipos[i].forEach(p => { const c = nuevoCuc(p, eq); eq.cucs.push(c); J.cucs.push(c); hoja(p.id); }));
  const esc = generaMapa();
  Object.assign(J, { part: [], rotulos: [], destellos: [], trazas: [], turnoEq: Math.floor(Math.random() * J.equipos.length) - 1,
    pantalla: 'partida', fase: PARAMS.has('demo') && !PARAMS.has('mapa') ? 'espera' : 'mapa', faseT: 0, actual: null, menuArmas: false, cursor: null, pausa: false, carga: null, esc });
  J.cam = { x: MW / 2, y: MH / 2, z: 1 }; J.fondoListo = null;
  if (J.modoJuego === 5) { const sel = armasRandom(RANDOM_PARTIDA); for (const e of J.equipos) { for (const a of sel) e.municion[a.id] = a.municion > 0 ? a.municion : 1; e.arma = sel[0].id; } }
  Musica.toca(pick(PELEAS)); J.turnos = 0;
}

// al cambiar de turno nadie se queda a medias entre dos animaciones: sin acciones, golpes ni saltos pendientes, y
// el que está quieto en el suelo (aunque el juego lo crea en el aire) se queda de pie
function reposa(c) {
  if (c.estado === 'muerto' || c.estado === 'ahogado' || c.congelado || c.enviado || c.atrapado) return;
  c.andando = false; c.preSalto = null; c.aterriza = 0; c.golpe = null;
  if (c.accion && c.accion.t < 9000) c.accion = null;
  if (c.estado === 'cava' || c.estado === 'vuela') c.estado = 'aire';
  // al cambiar de turno nadie se queda a medias: si está casi parado se le busca el suelo de debajo y se queda de pie;
  // si de verdad está en el aire, cae con la postura normal de caer (sin girar ni la de golpe)
  if ((c.estado === 'aire' || c.estado === 'volando') && Math.abs(c.vx) + Math.abs(c.vy) < 2) {
    for (let k = 0; k < 30 && chocaCuerpo(c.x, c.y); k++) c.y--;
    asienta(c);
    for (let k = 0; k < 60 && !pisa(c.x, c.y) && !chocaCuerpo(c.x, c.y + 1); k++) c.y++;
    if (pisa(c.x, c.y)) { c.estado = 'suelo'; c.vx = c.vy = 0; }
    else { c.estado = 'aire'; c.vx = 0; c.vy = Math.max(0, c.vy); }
  }
  if (c.estado !== 'volando') { c.rot = 0; c.voltereta = null; }
  if (c.estado === 'suelo') c.cima = undefined;
}
const vivosDe = eq => eq.cucs.filter(c => c.estado !== 'muerto' && c.estado !== 'ahogado' && c.vida > 0);
const nombrePareja = bando => bando === 0 ? 'ROJOS Y VERDES' : 'AZULES Y AMARILLOS';
const aliados = (a, b) => a === b || (a.bando !== undefined && a.bando === b.bando);
const bandosVivos = () => [...new Set(J.equipos.filter(e => vivosDe(e).length).map(e => e.bando))];
const jugables = eq => vivosDe(eq).filter(c => !c.enviado);
function empiezaTurno() {
  // los envíos de Wallapop llegan 3 turnos después (mientras, el que se ha enviado espera metido en la caja)
  const entrega = o => {
    for (const q of J.obj) if ((q.tipo === 'paquete' || q.tipo === 'envio') && q.cuc === o) q.muerto = true;
    o.x = o.enviado.x; o.y = o.enviado.y; o.enviado = null; o.congelado = false; o.invisible = false; o.estado = 'aire'; o.vx = o.vy = 0; o.cima = o.y;
    J.obj.push({ tipo: 'resto', img: 'wallapop', x: o.x + 18, y: o.y - 12, t: 0, vida: 120, tam: 26 });
    rotulo('¡ENTREGADO!', o.x, o.y - ALTO_CUC - 20, { tam: 1.5, col: '#13c1ac', vida: 80 }); tono(800, 1200, 0.15, 'square', 0.06);
  };
  for (const o of J.cucs) if (o.enviado && (J.turnos || 0) >= (o.enviado.llega ?? 0)) entrega(o);
  // si ya no queda nadie fuera de una caja en ningún equipo, los paquetes llegan ya (si no, nadie podría jugar)
  if (!J.equipos.some(e => jugables(e).length)) for (const o of J.cucs) if (o.enviado) entrega(o);
  J.cucs.forEach(o => { o.paraguas = false; });
  J.cucs.forEach(reposa);
  J.diana = null;
  if ((J.modoJuego ?? 1) === 0 && J.turnos > 0) desbloquea();
  if (J.modoJuego === MODO_A_HOSTIAS && J.turnos === 0) J.inicioPartida = J.t;
  etapasArmas(); etapasATope(); etapasDrac();
  const vivos = bandosVivos();
  if (vivos.length <= 1) {
    acaba(J.equipos.find(e => e.bando === vivos[0] && vivosDe(e).length));
    return;
  }
  do { J.turnoEq = (J.turnoEq + 1) % J.equipos.length; } while (!jugables(J.equipos[J.turnoEq]).length);   // un equipo con todos en cajas de Wallapop se salta el turno
  // pantallazo azul: este equipo se lo salta
  if (J.equipos[J.turnoEq].pantallazo) {
    J.equipos[J.turnoEq].pantallazo = false; aviso(`LOS ${J.equipos[J.turnoEq].nombre} PIERDEN EL TURNO`);
    do { J.turnoEq = (J.turnoEq + 1) % J.equipos.length; } while (!jugables(J.equipos[J.turnoEq]).length);
  }
  const eq = J.equipos[J.turnoEq];
  if (J.modoJuego === 6) repartoRandomTotal(eq);
  // el veneno quita 5 en cada turno (pero no mata)
  for (const o of J.cucs) if (o.veneno && vivosDe(o.eq).includes(o)) {
    if (o.vida > 1) { const n = Math.min(o.veneno.d, o.vida - 1); if (o.veneno.autor) puntua(o.veneno.autor, o, n); o.vida -= n; rotulo('-' + n, o.x, o.y - ALTO_CUC - 14, { col: '#8fe36a', tam: 2, vida: 70, sube: 0.6 }); }
    if (--o.veneno.n <= 0) o.veneno = null;
  }
  J.turnos = (J.turnos || 0) + 1; J.cajaTurno = false;
  if (J.turnos % 8 === 0 && !J.obj.some(o => o.tipo === 'ximo' && !o.muerto)) Musica.toca(pick(PELEAS.filter(t => t !== Musica.actual)));
  let c; do { c = eq.cucs[eq.sig % eq.cucs.length]; eq.sig++; } while (!(c.vida > 0 && c.estado !== 'muerto' && c.estado !== 'ahogado' && !c.enviado));
  J.jugada = { daño: 0, rival: 0, tiro: false, lenta: 0, inicio: J.t };
  Video.reinicia();
  J.actual = c;
  if (J.modoJuego === MODO_A_HOSTIAS && J.turnos === 1) muestraCita('hostias', 4, 1);
  if (!eq.citaUltimo && eq.cucs.length > 1 && vivosDe(eq).length === 1) {
    eq.citaUltimo = true;
    muestraCita(['estoy-un-poquito-nerviosa', 'alcalde', 'malament', 'follon'], 2, 1);
  }
  if (J.enSerie && J.turnos === 1 && J.victorias.every(v => v === 1)) muestraCita(['no-estoy-preparado-senyor', 'estoy-un-poquito-nerviosa', 'alcalde'], 5, 0.7);
  J.foco = null; J.focoSuelta = false;
  if (c.invisible) { c.invisible = false; rotulo('¡AQUÍ ESTOY!', c.x, c.y - ALTO_CUC - 20, { tam: 1.5, col: '#ffffff', vida: 60 }); }
  // estados que trae de turnos anteriores
  J.pierde = null; J.borrachera = null; J.lio = false; J.tambaleo = 0; J.manchas = null;
  if (c.helado > 0) { J.pierde = { c, texto: `${c.p.nombre} ESTÁ CONGELADO`, fin() { c.helado = 0; } }; }
  else if (c.dormido > 0) { c.dormido--; J.pierde = { c, texto: `${c.p.nombre} SE HA QUEDADO DORMIDO`, fin() { c.durmiendo = false; } }; }
  else if (c.baila) J.pierde = { c, texto: `${c.p.nombre} NO PUEDE PARAR DE BAILAR`, fin() { c.baila = false; } };
  if (c.borracho > 0) { c.borracho--; J.borrachera = c; }
  J.cucs.forEach(o => { o.mocoCara = o.moco > 0; });
  if (c.moco > 0) { c.moco--; c.mocoCara = true; J.manchas = Array.from({ length: 14 }, () => ({ x: rnd(0.03, 0.97), y: rnd(0.05, 0.9), r: rnd(0.08, 0.19), g: Math.floor(rnd(1, 4)), s: rnd(0, 6) }));
    // y dos que siempre tapan al personaje, para que no se le vea bien
    J.manchas.push({ cuc: true, dx: -0.25, dy: -0.1, r: 1, g: 2, s: rnd(0, 6) }, { cuc: true, dx: 0.3, dy: 0.25, r: 0.75, g: 1, s: rnd(0, 6) }); }
  J.cucs.forEach(o => { o.dañoTurno = 0; o.disparos = 0; });
  Object.assign(J, { fase: 'inicio', faseT: 0, reloj: TIEMPO_TURNO, carga: null, cursor: null, menuArmas: false, mechaSel: null, acabaTurno: false, palesTurno: 0, extintorUsado: false, manual: 0 });
  J.viento = Math.round(rnd(-10, 10)) / 10;
  if (quedan(c, eq.arma) <= 0) eq.arma = armaBase();
  SONIDO.ok();
}
function acaba(eq) {
  if (J.pantalla === 'fin') return;
  if (eq) J.victorias[eq.bando]++;
  J.finSerie = J.enSerie && !!eq && J.victorias[eq.bando] >= 2;
  Video.libera();
  J.pantalla = 'fin'; J.ganador = eq || null; J.t = 0;
  Musica.toca('victoria');
  if (eq) {
    const v = vivosDe(eq);
    if (v.length) J.actual = v[0];
    const ganadores = J.equipos.filter(e => aliados(e, eq));
    if (J.finSerie) muestraCita('enhorabuena', 8, 1);
    else if (J.enSerie && J.victorias.every(n => n === 1)) muestraCita('al-loro', 8, 1);
    else if (J.enParejas && ganadores.every(e => vivosDe(e).length)) muestraCita(['sou-uns-autentics-herois', 'ole-tu'], 8, 1);
    else if (ganadores.every(e => vivosDe(e).length === e.cucs.length)) muestraCita(['aqui-hay-nivel', 'maravilloso-espectacular', 'enhorabuena'], 8, 1);
  }
}
function todoQuieto() {
  if (J.obj.some(o => o.activo)) return false;
  return J.cucs.every(c => ['suelo', 'muerto'].includes(c.estado) && !(c.accion && c.accion.t > 0) && !c.golpe);
}

// ---------------------------------------------------------------------
//  Opciones de la pausa: volumen general, efectos, música y frases; seguir o salir al menú
// ---------------------------------------------------------------------
const OPCIONES_PAUSA = ['SONIDO', 'EFECTOS', 'MÚSICA', 'FRASES', 'SEGUIR', 'SALIR AL MENÚ'];
// las cuatro primeras filas (sonido, efectos, música y frases) son iguales en la pausa y en el menú de sonido
function cambiaOpcionSonido(f, d) {
  if (f === 0) VOLUMEN.general = clamp(VOLUMEN.general + d, 0, 10);
  if (f === 1) VOLUMEN.efectos = clamp(VOLUMEN.efectos + d, 0, 10);
  if (f === 2) {   // por debajo de 1 la música se apaga (como con la tecla M)
    if (!Musica.activa) { if (d > 0) { Musica.alterna(); VOLUMEN.musica = 1; } }
    else if (VOLUMEN.musica + d < 1) Musica.alterna();
    else VOLUMEN.musica = clamp(VOLUMEN.musica + d, 1, 10);
  }
  if (f === 3) { J.frases = !J.frases; try { localStorage.setItem('cucs_frases', J.frases ? 'si' : 'no'); } catch (e) {} if (!J.frases) { J.cita = null; for (const a of Object.values(VOCES_CITAS)) if (a) a.pause(); } }
  guardaVolumen(); SONIDO.menu();
}
function dibujaFilaSonido(i, y, sel) {
  const x0 = PW * 0.3, x1 = PW * 0.7;
  txt(OPCIONES_PAUSA[i], x0, y, { tam: 1.2, col: sel ? '#ffffff' : '#9a9aba' });
  if (i === 3 || (i === 2 && !Musica.activa)) { txt(`◀ ${i === 3 && J.frases ? 'SÍ' : 'NO'} ▶`, x1, y, { tam: 1.2, col: sel ? '#ffe066' : '#c8c8e0', alinea: 'der' }); return; }
  const v = i === 0 ? VOLUMEN.general : i === 1 ? VOLUMEN.efectos : VOLUMEN.musica;
  // diez rayitas, encendidas hasta el volumen
  const w = 5 * U, hueco = 2 * U, xa = x1 - 10 * (w + hueco);
  for (let k = 0; k < 10; k++) { g.fillStyle = k < v ? (sel ? '#ffe066' : '#c8c8e0') : 'rgba(255,255,255,.15)'; g.fillRect(xa + k * (w + hueco), y + 7 * U - (3 + k * 0.6) * U, w, (3 + k * 0.6) * U); }
}
function pasoOpcionesPausa() {
  const n = OPCIONES_PAUSA.length;
  J.filaPausa = J.filaPausa ?? 4;
  if (Entrada.pulsa('arr')) { J.filaPausa = (J.filaPausa + n - 1) % n; SONIDO.menu(); }
  if (Entrada.pulsa('aba')) { J.filaPausa = (J.filaPausa + 1) % n; SONIDO.menu(); }
  const d = Entrada.pulsa('izq') ? -1 : Entrada.pulsa('der') ? 1 : 0, f = J.filaPausa;
  if (d && f < 4) cambiaOpcionSonido(f, d);
  if (Entrada.pulsa('fuego') || Entrada.pulsa('aceptar')) {
    if (f === 5) J.confirmar = true;
    else if (f === 4 || Entrada.control !== 'tactil') { J.pausa = false; J.filaPausa = 4; }
  }
}
function dibujaOpcionesPausa() {
  OPCIONES_PAUSA.forEach((nombre, i) => {
    const y = PH * 0.2 + i * PH * 0.08 + (i >= 4 ? PH * 0.03 : 0), sel = (J.filaPausa ?? 4) === i;
    if (sel) { g.fillStyle = 'rgba(255,210,63,.15)'; g.fillRect(PW * 0.27, y - 5 * U, PW * 0.46, 18 * U); }
    if (i >= 4) { txt(nombre, PW / 2, y, { tam: 1.4, col: sel ? '#ffe066' : '#c8c8e0', alinea: 'centro' }); return; }
    dibujaFilaSonido(i, y, sel);
  });
  const ayuda = { teclado: 'ARRIBA Y ABAJO ELEGIR · IZQUIERDA Y DERECHA CAMBIAR · ESPACIO SEGUIR', mando: 'CRUCETA ELEGIR Y CAMBIAR · A SEGUIR · B SALIR', tactil: 'FLECHAS ELEGIR Y CAMBIAR · DISPARA SOBRE SEGUIR' }[Entrada.control];
  txt(ayuda, PW / 2, PH * 0.73, { tam: 0.85, col: '#ffe066', alinea: 'centro' });
}

// ---------------------------------------------------------------------
//  Paso de la partida
// ---------------------------------------------------------------------
function pasoPartida() {
  if (J.pausa) {
    if (J.confirmar) {
      if (Entrada.pulsa('fuego')) { Video.libera(); J.pantalla = 'titulo'; Musica.toca('titulo'); }
      else if (Entrada.pulsa('volver') || Entrada.pulsa('pausa') || Entrada.pulsa('salir')) J.confirmar = false;
    } else if (Entrada.pulsa('salir') || Entrada.pulsa('atras') || (Entrada.pulsa('volver') && !Entrada.pulsa('pausa'))) J.confirmar = true;
    else if (Entrada.pulsa('pausa')) J.pausa = false;
    else pasoOpcionesPausa();
    return;
  }
  if (Entrada.pulsa('pausa') && !J.menuArmas && !J.cursor) { J.pausa = true; J.filaPausa = 4; SONIDO.menu(); return; }
  if (RepeticionCercana.avanza()) return;
  if (J.fase === 'resumen') {
    J.faseT++;
    if (J.faseT >= Video.duracion() + 85 || (J.faseT > 12 && Entrada.pulsa('fuego'))) {
      J.fase = 'muertes'; J.faseT = 0;
    }
    return;
  }
  if (J.jugada?.lenta > 0 && --J.jugada.lenta % 2) return;
  if (J.parada > 0) { J.parada--; pasoCamara(); return; }
  J.t++; J.faseT++;
  const c = J.actual;
  // nadie se queda con la animación de andar (o de preparar el salto) colgada al cambiar de turno
  for (const o of J.cucs) { o.andando = false; if (o !== c && o.preSalto && o.estado !== 'suelo') o.preSalto = null; }
  if (J.fase === 'turno' || J.fase === 'retirada') controles(c);
  for (const o of J.cucs) fisicaCuc(o);
  pasoObjetos();
  pasoParticulas();
  pasoEfectos();
  pasoBorrachera();
  J.rotulos.forEach(r => { r.t++; r.y -= r.sube; }); J.rotulos = J.rotulos.filter(r => r.t < r.vida);
  J.destellos.forEach(d => d.t++); J.destellos = J.destellos.filter(d => d.t < 8);
  J.trazas.forEach(d => d.t++); J.trazas = J.trazas.filter(d => d.t < 10);
  RepeticionCercana.graba();
  pasoCamara();

  if (J.jugada && !J.jugada.final && J.jugada.daño && bandosVivos().length <= 1) {
    J.jugada.final = true;
    J.jugada.lenta = 100;
  }
  switch (J.fase) {
    case 'mapa':   // antes de empezar: se ve el mapa entero y se puede pedir otro
      if (J.faseT > 20 && Entrada.pulsa('salto')) { otroMapa(); J.faseT = 0; SONIDO.menu(); }
      else if (J.faseT > 20 && Entrada.pulsa('fuego')) { J.fase = 'espera'; J.faseT = 0; Entrada.limpia(); SONIDO.ok(); }
      break;
    case 'inicio':
      if (J.pierde) { if (J.faseT === 2) aviso(J.pierde.texto); if (J.faseT > 150) { J.pierde.fin(); J.pierde = null; J.fase = 'espera'; J.faseT = 0; } break; }
      if (J.faseT > 70 || (J.faseT > 15 && (Entrada.pulsa('fuego') || Entrada.pulsa('izq') || Entrada.pulsa('der') || Entrada.pulsa('salto') || Entrada.pulsa('armas')))) { J.fase = 'turno'; J.faseT = 0; Entrada.limpia(); if (Math.random() < 0.6) frase(J.actual, 'turno', frasesDe(J.actual)); }
      break;
    case 'turno':
      if (J.reloj <= 300 && J.reloj > 0 && J.reloj % 60 === 0) tono(880, 1100, 0.1, 'sine', 0.12);
      J.reloj--;   // el tiempo corre también mientras se elige arma
      if (J.reloj === 0 && !J.jugada?.arma) muestraCita(['pues-no-tengo-ni-puta-idea', 'hay-alguien-ahi', 'estoy-un-poquito-nerviosa'], 4);
      if (J.reloj <= 0 || J.acabaTurno) { J.fase = 'espera'; J.faseT = 0; J.menuArmas = false; J.mechaSel = null; J.cursor = null; J.carga = null; if (c.estado === 'vuela' || c.estado === 'cava') c.estado = 'aire'; }
      break;
    case 'control':   // el carro va solo
      if (!J.obj.some(o => o.tipo === 'carro' || (o.tipo === 'dron' && !o.vuelve) || (o.tipo === 'ovni' && !o.vuelve) || o.tipo === 'bombita' || (o.control && !o.muerto))) { J.fase = 'retirada'; J.reloj = 3 * 60; J.faseT = 0; }
      break;
    case 'retirada':
      J.reloj--;
      if (J.reloj <= 0 || J.acabaTurno) { J.fase = 'espera'; J.faseT = 0; if (c.estado === 'vuela' || c.estado === 'cava') c.estado = 'aire'; }
      break;
    case 'espera': {
      for (const o of J.cucs) if (o.estado === 'cuerda') sueltaCuerda(o);   // al acabar el turno se suelta la cuerda
      // por si algo se queda atascado, a los 15 segundos se sigue igualmente
      const ximo = J.obj.some(o => (o.tipo === 'ximo' || o.tipo === 'ovni' || o.esperaEntera) && !o.muerto);   // la discoteca (y Splinter, la perforadora) se esperan enteras
      if (J.faseT > 900 && !ximo) { for (const o of J.obj) if (o.activo && !o.cuc && !o.presa) o.activo = false; for (const o of J.cucs) if (o.estado === 'volando' || o.estado === 'aire') { asienta(o); if (pisa(o.x, o.y)) { o.estado = 'suelo'; o.vx = o.vy = 0; } } }
      if (!ximo && (todoQuieto() || J.faseT > 1200) && J.faseT > 30 && !(J.foco && J.t - J.foco.t < 100 && J.faseT < 300)) { J.fase = 'muertes'; J.faseT = 0; J.muriendo = null; }
      break;
    }
    case 'muertes': {
      if (!J.muriendo) {
        J.muriendo = J.cucs.find(o => o.vida <= 0 && o.estado !== 'muerto' && o.estado !== 'ahogado');
        if (J.muriendo && J.muriendo.estado !== 'suelo') {
          // colgado de la grúa o de la cuerda, atascado...: muere igual donde esté
          const m = J.muriendo; m.congelado = false; m.cuerda = null; m.voltereta = null; m.golpe = null; m.rot = 0; m.estado = 'suelo'; m.vx = m.vy = 0;
        }
        J.cucs.filter(o => o.estado === 'ahogado' || (o.vida <= 0 && o.estado === 'muerto')).forEach(() => {});
        if (!J.muriendo) {
          const j = J.jugada;
          if (j && !j.cerrada) {
            j.cerrada = true;
            if (j.daño || j.tiro) {
              j.burla = !j.rival && j.tiro ? pick(['¡EL AIRE HA PEDIDO LA BAJA!', '¡A LA PRÓXIMA ABRE LOS OJOS!', '¡CASI LE DAS AL MAPA!']) : '';
              J.fase = 'resumen'; J.faseT = 0;
              if (Video.duracion()) muestraCita(j.daño - j.rival > j.rival ? 'todo-eso-es-una-burda-manipulacion' : 'maravilloso-espectacular', 6, 1);
              else if (j.daño - j.rival > j.rival) muestraCita(['cuanto-mejor-es-peor', 'es-lamentable-y-es-lamentable', 'consta'], 4);
              else if (j.burla && j.rozo) muestraCita(['casi','imposible','cuanto-mejor-es-peor'], 4);
              else if (j.burla) muestraCita(['fas', 'persona'], 1);
              else if (j.tiro && j.rival > 0 && Math.random() < 0.2) muestraCita('conceto', 1);
              break;
            }
          }
          // a veces cae una caja antes del turno siguiente
          if (!J.cajaTurno) { J.cajaTurno = true; if ((Math.random() < 0.5 || PARAMS.has('cajas')) && J.obj.filter(o => o.tipo === 'caja').length < 5) { J.foco = null; soltarCaja(); J.fase = 'espera'; J.faseT = 0; break; } }
          empiezaTurno(); break;
        }
        J.faseT = 0;
      }
      if (J.faseT === 32 && J.jugada?.final && !J.cucs.some(o => o !== J.muriendo && o.vida <= 0 && !['muerto', 'ahogado'].includes(o.estado))) J.jugada.lenta = 56;
      if (J.faseT === 45) {
        const m = J.muriendo;
        m.estado = 'muerto';
        if (J.modoJuego !== MODO_A_HOSTIAS) explota(m.x, m.y - 20, 35, 20, { texto: pick(['¡ADIÓS!', '¡HASTA LUEGO!', '¡AGUR!', '¡ME VOY!']) });
        if (!muestraCita(J.jugada?.final ? ['parsimonia', 'divinamente'] : ['divinamente', 'paco', 'parsimonia', 'tragame'], 2)) habla(m, pick(FRASES.muere), true);
        J.obj.push({ tipo: 'lapida', id: m.id, x: m.x, y: m.y - 20, vx: 0, vy: -2, r: 8, fisica: true, activo: true });
        SONIDO.ko();
      }
      if (J.faseT > 60) { J.muriendo = null; J.fase = 'espera'; J.faseT = 0; }
      break;
    }
  }
}

function controles(c) {
  const arma = armaDe(c), eq = c.eq;
  // menú de armas
  if (J.menuArmas) { menuArmas(eq); return; }
  // elegir un sitio con el cursor
  if (J.cursor) { cursorObjetivo(c, arma); return; }
  // fumando se puede ir andando (el humo sale hacia donde mira)
  if (c.chorro === 'humo') { const dir = tieneBorracho('izq') ? -1 : tieneBorracho('der') ? 1 : 0; if (dir && c.estado === 'suelo') { c.dir = dir; c.giroT = 0; anda(c, dir); } else c.andando = false; return; }
  if (c.enMoto || c.rafaga || c.chorro || c.masajeando) return;
  if (J.armaUnica && J.fase === 'turno' && J.carga === null && quedan(c, eq.arma) <= 0) eq.arma = J.armaUnica;   // gastada la de la caja, se vuelve a la de la partida
  if (J.modoJuego === 4 && !J.armaUnica && !J.menuUnicaAbierto && J.fase === 'turno' && c.estado === 'suelo' && J.carga === null) {
    J.menuUnicaAbierto = true; J.menuArmas = true; J.diana = null; J.lista = listaArmas(c); J.selArma = Math.max(0, J.lista.findIndex(a => a.id === eq.arma));
    return;
  }
  if (J.fase === 'turno' && Entrada.pulsa('armas') && c.estado === 'suelo' && J.carga === null && !(c.disparos > 0)) {   // con el segundo corcho pendiente no se cambia de arma
    J.menuArmas = true; J.diana = null; J.lista = listaArmas(c); J.selArma = Math.max(0, J.lista.findIndex(a => a.id === eq.arma)); SONIDO.menu(); return;
  }
  // volando con el extintor
  if (c.estado === 'vuela') {
    if (c.y > AGUA_Y - 65 && !pisa(c.x, c.y)) muestraCita(['pot-acabar-molt-malament', 'ojo-ojo-ojo', 'que-nos-vamos-a-ahogar'], 3);
    const sube = tieneBorracho('arr') || Entrada.tiene('salto') || J.t - c.vuelaDesde < 25;   // al principio despega solo
    if (c.combustible > 0) {
      // un poco difícil de llevar: el chorro no siempre empuja igual, da bandazos y el viento lo mueve
      const chorro = 0.8 + 0.4 * Math.random();
      if (sube) { c.vy -= 0.3 * chorro; c.vx += Math.sin(J.t / 9 + c.fase) * 0.05; c.combustible -= 0.28; espuma(c, 0, 1); }
      if (tieneBorracho('izq')) { c.vx -= 0.12 * chorro; c.dir = -1; c.combustible -= 0.15; espuma(c, 1, 0); }
      if (tieneBorracho('der')) { c.vx += 0.12 * chorro; c.dir = 1; c.combustible -= 0.15; espuma(c, -1, 0); }
      c.vx += (J.viento || 0) * 0.012 + rnd(-0.03, 0.03);
    }
    if (c.combustible <= 0 || (Entrada.pulsa('fuego') && J.t - c.vuelaDesde > 15)) { c.estado = 'aire'; }
    else if (pisa(c.x, c.y) && c.vy >= 0 && !sube && J.t - c.vuelaDesde > 40) { c.estado = 'suelo'; c.vx = c.vy = 0; asienta(c); }
    return;
  }
  // taladro y martillo: paran al volver a pulsar o cuando ya no queda nada que romper
  if (c.estado === 'cava') {
    if (c.cavoEnTurno !== J.turnos && !c.cavaDir) muestraCita(['molt-ben-pensat-doctor', 'pala', 'efectivament'], 3);
    c.cavoEnTurno = J.turnos;
    // lo que tiene delante la broca (un círculo del tamaño del túnel) o debajo del martillo
    const [ax, ay, ar] = c.cavaDir ? [c.x + c.cavaDir[0] * 34, c.y - 32 + c.cavaDir[1] * 34, 28] : [c.x, c.y + 10, 14];
    let hay = false;
    for (let i = -4; i <= 4 && !hay; i++) for (let j = -4; j <= 4 && !hay; j++) if (i * i + j * j <= 16) hay = Terreno.solido(ax + i * ar / 4, ay + j * ar / 4);
    c.cavaVacio = hay ? 0 : (c.cavaVacio || 0) + 1;
    const para = (J.t - (c.cavaDesde ?? -99) > 12 && Entrada.pulsa('fuego')) || c.cavaVacio > 24;
    if (para) { c.cavaT = 0; c.cavaVacio = 0; }
  }
  if (c.estado === 'cava' && c.cavaDir) {   // el taladro: túnel hacia donde apuntaba, se dirige con las flechas
    c.cavaT--;
    { let a = Math.atan2(c.cavaDir[1], c.cavaDir[0]); const der = Math.cos(a) >= 0;
      if (Entrada.tiene('arr')) a += der ? -0.035 : 0.035;
      if (Entrada.tiene('aba')) a += der ? 0.035 : -0.035;
      if ((Entrada.tiene('izq') && der) || (Entrada.tiene('der') && !der)) a = Math.PI - a;
      c.cavaDir = [Math.cos(a), Math.sin(a)]; if (Math.abs(c.cavaDir[0]) > 0.05) c.dir = Math.sign(c.cavaDir[0]); }
    const [dx, dy] = c.cavaDir;
    if (c.cavaT % 3 === 0) {
      Terreno.agujero(c.x + dx * 14, c.y - 34 + dy * 14, 38, false);   // cabe un cuc entero (64 de alto)
      J.temblor = Math.max(J.temblor, 1.2);
      particula({ tipo: 'tierra', x: c.x + dx * 26, y: c.y - 22 + dy * 26, vx: rnd(-2, 2), vy: rnd(-3, -1), g: G, r: 1.8, col: Terreno.esc.capas.tierra[0], vida: 40 });
      if (c.cavaT % 6 === 0) tono(140, 150, 0.06, 'sawtooth', 0.04);
    }
    const nx = c.x + dx * 0.9, ny = c.y + dy * 0.9;
    if (nx > 10 && nx < MW - 10 && ny > 60 && ny < AGUA_Y - 4) { c.x = nx; c.y = ny; }
    if (c.cavaT <= 0) { c.estado = 'aire'; c.cavaDir = null; J.fase = 'retirada'; J.reloj = 3 * 60; }
    return;
  }
  if (c.estado === 'cava') {
    c.cavaT--;
    if (c.cavaT % 4 === 0) {
      Terreno.agujero(c.x, c.y - 34, 30, false);
      Terreno.agujero(c.x, c.y - 8, 24, false);
      J.temblor = Math.max(J.temblor, 1.5);
      for (let i = 0; i < 3; i++) particula({ tipo: 'tierra', x: c.x + rnd(-8, 8), y: c.y, vx: rnd(-2, 2), vy: rnd(-3, -1), g: G, r: 1.8, col: Terreno.esc.capas.tierra[0], vida: 40 });
      if (c.cavaT % 8 === 0) chasquido(0.06, 0.2, 700);
    }
    c.y += 0.45;
    if (c.cavaT <= 0 || c.y > AGUA_Y - 4) { c.estado = 'aire'; J.fase = 'retirada'; J.reloj = 3 * 60; }
    return;
  }
  if (c.golpe) return;
  if (c.estado === 'cuerda') { if (J.fase === 'turno' || J.fase === 'retirada') controlesCuerda(c); return; }
  // si la segunda pulsación llega justo al despegar, todavía se convierte en voltereta
  if (c.estado === 'aire' && !c.voltereta && J.t - (c.saltoT || -99) < 6 && c.vy < 0 && Entrada.pulsa('salto')) {
    c.vx = -c.dir * 0.7; c.vy = -5.9; c.voltereta = { giro: 0 }; tono(330, 880, 0.14, 'square', 0.06); return;
  }
  // en el aire, con la cuerda elegida, se puede apuntar y volver a lanzarla
  if (c.estado === 'aire' && J.fase === 'turno' && armaDe(c).id === 'cuerda' && !J.menuArmas) {
    if (Entrada.tiene('arr')) c.angulo = Math.max(-88, c.angulo - 2); if (Entrada.tiene('aba')) c.angulo = Math.min(88, c.angulo + 2);
    if (Entrada.tiene('izq')) c.dir = -1; else if (Entrada.tiene('der')) c.dir = 1;
    if (Entrada.pulsa('fuego') && quedan(c, 'cuerda') > 0) { tras(c, dispara(c, ARMA.cuerda, 1)); return; }
  }
  // el paraguas también se abre en el aire, y con él abierto se puede dirigir un poco la caída
  if (c.estado === 'aire' && J.fase === 'turno' && armaDe(c).id === 'paraguas' && !c.paraguas && Entrada.pulsa('fuego') && quedan(c, 'paraguas') > 0) { gasta(c, 'paraguas'); ESP.paraguas(c); return; }
  if (c.estado === 'aire' && c.paraguas) { if (tieneBorracho('izq')) { c.vx = Math.max(-1.6, c.vx - 0.06); c.dir = -1; } if (tieneBorracho('der')) { c.vx = Math.min(1.6, c.vx + 0.06); c.dir = 1; } }
  if (c.estado !== 'suelo') return;
  // entre los dos tiros de la escopeta sí se puede andar y saltar. Con el pie en la trampa, no
  const bloqueado = J.fase === 'control' || !!c.atrapado;
  // cargar y disparar
  if (J.fase === 'turno' && J.carga !== null) {
    J.carga = Math.min(1, J.carga + 1 / 60);
    if (J.t % 4 === 0) tono(200 + J.carga * 600, 200 + J.carga * 600, 0.04, 'square', 0.03);
    if (!Entrada.tiene('fuego') || J.carga >= 1) { const f = J.carga * POTENCIA; J.carga = null; const n0 = J.obj.length; const r = dispara(c, arma, f);
      if (arma.id !== 'forca') for (const o of J.obj.slice(n0)) if (typeof o.vx === 'number' && typeof o.vy === 'number') { o.vx *= ALCANCE_LANZA; o.vy *= ALCANCE_LANZA; }
      tras(c, r); }
    return;
  }
  // apuntar
  if (J.fase === 'turno' && apuntable(arma)) {
    const v = Entrada.tiene('fuego') ? 0.6 : 1.4;
    if (tieneBorracho('arr')) c.angulo = Math.max(-88, c.angulo - v);
    if (tieneBorracho('aba')) c.angulo = Math.min(88, c.angulo + v);
  }
  // mecha de la traca: teclas 1 a 5, o el botón de salto atrás (en el móvil, MECHA) para ir cambiando
  const conMecha = !!CON_MECHA[arma.id] && J.fase === 'turno';
  if (conMecha) {
    const m = mechaDe(c.eq, arma.id), pon = v => { ponMecha(c.eq, arma.id, v); SONIDO.menu(); };
    for (let k = 1; k <= 5; k++) if (Entrada.pulsa('mecha' + k)) pon(k);
    if (Entrada.pulsa('mechaMenos')) pon(Math.max(1, m - 1));
    if (Entrada.pulsa('mechaMas')) pon(Math.min(5, m + 1));
    if (Entrada.pulsa('atras')) pon(m % 5 + 1);
  }
  if (c.preSalto) { if (Entrada.pulsa('salto') || Entrada.pulsa('atras')) salta(c, true); return; }
  if (!bloqueado) {
    if (tieneBorracho('izq')) anda(c, -1);
    else if (tieneBorracho('der')) anda(c, 1);
    if (Entrada.pulsa('salto')) salta(c, false);
    else if (Entrada.pulsa('atras') && !conMecha) salta(c, true);
  } else if (apuntable(arma)) {
    if (Entrada.pulsa('izq')) c.dir = -1; if (Entrada.pulsa('der')) c.dir = 1;
  }
  if (J.fase !== 'turno' || !Entrada.pulsa('fuego')) return;
  if (quedan(c, arma.id) <= 0) { aviso('NO TE QUEDAN'); return; }
  fijaArmaUnica(arma.id);
  if (arma.id === 'forca' && J.diana) { J.carga = 0; return; }
  switch (arma.tipo) {
    case 'carga': J.carga = 0; break;
    case 'apunta': case 'deja': case 'directo': tras(c, dispara(c, arma, 1)); break;
    case 'objetivo':
      J.cursor = { x: c.x + c.dir * 160, y: c.y - 120, ang: 0 };
      if (arma.id === 'avioneta') J.cursor.y = Terreno.sueloCielo(J.cursor.x) - 10;
      break;
    case 'usa':
      if (ESP[arma.id]) { gasta(c, arma.id); tras(c, ESP[arma.id](c)); break; }
      gasta(c, arma.id);
      if (arma.id === 'extintor') { if (J.extintorUsado) { aviso('UNA VEZ POR TURNO'); devuelve(c, arma.id); break; } J.extintorUsado = true; c.estado = 'vuela'; c.combustible = 100; c.vy = -3; c.y -= 3; c.vuelaDesde = J.t; SONIDO.especial(); }
      if (arma.id === 'martillo') { c.estado = 'cava'; c.cavaT = 420; c.cavaDir = null; c.cavaDesde = J.t; c.cavaVacio = 0; muestraCita(['pala', 'arrancarlo'], 2); }
      break;
    case 'accion':
      if (ESP[arma.id]) { gasta(c, arma.id); tras(c, ESP[arma.id](c)); break; }
      if (arma.id === 'pasar') { J.fase = 'espera'; J.faseT = 0; aviso('PASA'); }
      if (arma.id === 'toalla') { muestraCita('ja-esta-no-cal-dir', 6, 1); J.jugada.rendicion = true; for (const o of eq.cucs) if (o.vida > 0) { o.vida = 0; } J.fase = 'espera'; J.faseT = 0; aviso(`LOS ${eq.nombre} SE RINDEN`); }
      break;
    case 'pronto': aviso('PRÓXIMAMENTE'); break;
  }
}
// Modo una sola arma: la primera que se elige es la única de la partida, para todos y sin fin
function fijaArmaUnica(id) {
  if (J.modoJuego !== 4 || J.armaUnica || armaPermanente(id)) return;
  J.armaUnica = id;
  for (const e of J.equipos) { e.arma = id; e.municion[id] = Infinity; e.cajas = {}; }
  titulo(`¡SOLO ${ARMA[id].nombre}!`, DEGRADADO.oro, 4, 140);
}
function tras(c, r) {
  if (r && grupoDe(armaDe(c)) === 'BOLA DE DRAC') muestraCita(['follon', 'hostias', 'alcalde'], 3);
  if (J.jugada && ['carga', 'apunta', 'directo'].includes(armaDe(c).tipo)) J.jugada.tiro = true;
  if (r === 'otra' || r === 'sigue') return;
  if (r === 'espera') { J.fase = 'espera'; J.faseT = 0; return; }
  if (r === 'carro') { J.fase = 'control'; return; }
  J.fase = 'retirada'; J.reloj = TIEMPO_RETIRADA; J.faseT = 0;
}
// por dónde sale la espuma: la boca del extintor (abajo del todo) si lo lleva a la espalda con la postura nueva
function boquilla(c) {
  const d = SPR.personajes[c.id];
  if (!(d?.mochila && d.ia?.includes('vuela0'))) return [c.x - c.dir * 10, c.y - 30];
  const [mx, my, a] = d.mochila, h = 44;
  return [c.x + (mx - OX - Math.sin(a) * h) * S * c.dir, c.y + (my - OY + Math.cos(a) * h) * S];
}
function espuma(c, dx, dy) {
  const [bx, by] = boquilla(c);
  particula({ tipo: 'humo', x: bx + dx * 6, y: by + dy * 10, vx: dx * 2 + rnd(-0.5, 0.5), vy: dy * 3 + rnd(-0.3, 0.3), r: 3, vida: 30, col: '#f4f8ff' });
  if (J.t % 5 === 0) chasquido(0.08, 0.08, 3000, null, null, 'bandpass');
}
function titulo(texto, col, tam = 5, vida = 110) { J.titulo = { texto, col, tam, vida, t: 0 }; }
// Frases graciosas: las suyas al empezar el turno y otras al llevarse una buena, al caer al agua o al morir
const CITAS_APM = {
  "a-lo-mejor-es-por-la-fotosintesis": "A lo mejor es por la fotosíntesis",
  "aqui-hay-nivel": "Aquí hay nivel",
  "es-lamentable-y-es-lamentable": "Es lamentable y es… lamentable",
  "estan-ustedes-jugando": "Están ustedes jugando con fuego",
  "aixo-es-un-delicte": "Això és un delicte!",
  "aixo-quina-broma-es": "Això quina broma és?",
  "al-loro": "¡Al loro! ¡Que no estamos tan mal, hombre!",
  "casi": "¡Casi!",
  "claro-que-si-campeon": "Claro que sí, campeón",
  "cuidao-con-este-que-esta-loco": "Cuidao con este que está loco",
  "como-un-pepino": "Como un pepino",
  "cuanto-mejor-es-peor": "Cuanto mejor es peor",
  "dame-tu-fuerza-pegaso": "Dame tu fuerza, Pegaso",
  "donde-esta-la-pelotita": "¿Dónde está la pelotita?",
  "efectivament": "Efectivament",
  "en-to-lo-negro": "¡En tó lo negro!",
  "enhorabuena": "¡Enhorabuena!",
  "es-motiu-de-cese": "És motiu de cese",
  "estoy-un-poquito-nerviosa": "Estoy un poquito nerviosa",
  "fantasma": "¡Fantasma!",
  "fuego-into-my-body": "Fuego into my body",
  "hay-alguien-ahi": "¿Hay alguien ahí?",
  "imposible": "¡Imposible!",
  "ja-esta-no-cal-dir": "Ja està, no cal dir res més",
  "jajaja-hasta-manyana": "Jajajaja, ¡hasta mañana!",
  "mala-llet-eh": "Mala llet, eh?",
  "maravilloso-espectacular": "Maravilloso, espectacular…",
  "marsupielago": "¡Marsupiélago!",
  "me-quedo-mas-a-gusto": "Me quedo más a gusto que un arbusto",
  "molt-be-estupendo": "Molt bé, estupendo!",
  "molt-ben-pensat-doctor": "Molt ben pensat, doctor",
  "no-estoy-preparado-senyor": "No estoy preparado, señor",
  "no-porta-pas-gps-voste": "No porta pas GPS, vostè?",
  "ojo-ojo-ojo": "Ojo, ojo, ojo",
  "ole-tu": "¡Ole tú!",
  "pero-que-me-estas-container": "¿Pero qué me estás contáiner?",
  "pim-pam-toma-lacasitos": "Pim pam, toma lacasitos",
  "ponga-tres-canyas": "Ponga tres cañas",
  "pot-acabar-molt-malament": "Pot acabar molt malament",
  "pues-no-tengo-ni-puta-idea": "Pues no tengo ni puta idea",
  "que-dius-ara": "Què dius ara?",
  "que-esteu-fent": "Què esteu fent?",
  "que-nos-vamos-a-ahogar": "¡Que nos vamos a ahogar!",
  "sa-tirao": "¡Si sa tirao!",
  "surrealismo": "¡Surrealismooo!",
  "tela-eh-tela": "Tela, eh, tela",
  "tenemos-una-cacatua": "¡Tenemos una cacatúa!",
  "todo-eso-es-una-burda-manipulacion": "Todo eso es una burda manipulación",
  "toma-ya": "¡Toooma ya!",
  "sou-uns-autentics-herois": "Sou uns autèntics… herois",
};
const CITAS_CUCS = {
  ...CITAS_APM,
  alcalde: "¡Alcalde, todos somos contingentes, pero tú eres necesario!",
  divinamente: "Se me está muriendo divinamente…",
  parsimonia: "Qué irse, qué apagarse, con qué parsimonia.",
  haveu: "Ho haveu vist?",
  paco: "¡Sa matao Paco!",
  follon: "Se va a habé un follón que no sabe ni dónde se ha metío.",
  oigo: "¡No oigo ná!",
  piscinas: "Tengo tres piscinas.",
  maldat: "Hi ha molta maldat en este món!",
  fas: "Ho fas molt bé.",
  persona: "Mira si es buena persona.",
  conceto: "El conceto es el conceto.",
  hostias: "Aquí va a haber hondonadas de hostias.",
  cagat: "Ara m’he cagat!",
  calli: "Calli!",
  enganyifa: "És una enganyifa dels de dalt.",
  pala: "A pic i pala tots!",
  dispensi: "Dispensi!",
  malament: "De moment tot va malament.",
  nosPegan: "¡Nos pegan!",
  tragame: "Tierra, trágame.",
  arrancarlo: "¡Trata de arrancarlo, por Dios!",
  falles: "Ja estem en falles.",
  castanya: "¡Hala, toma castaña!",
  consta: "¡No me consta!",
  houston: "Houston, tenim un problema.",
  tomate: "¡Toma tomate!",
};
// Las citas salen de vez en cuando, no siempre: cada situación tiene varias posibles y se elige una al azar,
// la misma no se repite en unos minutos y entre una y otra pasa un rato. Devuelve true si ha salido.
const CITA_PROB = 0.5, CITA_MENOS = 0.5, CITA_HUECO = 20 * 60, CITA_REPITE = 4 * 60 * 60;
// las que pueden sustituir a una frase normal del bocadillo, según lo que pase
const CITAS_SITUACION = {
  turno: ['alcalde', 'malament', 'follon', 'conceto', 'hostias', 'pala', 'estoy-un-poquito-nerviosa', 'dame-tu-fuerza-pegaso', 'al-loro', 'no-estoy-preparado-senyor', 'ojo-ojo-ojo', 'estan-ustedes-jugando'],
  golpe: ['cagat', 'oigo', 'nosPegan', 'enganyifa', 'malament', 'castanya', 'calli', 'aixo-es-un-delicte', 'mala-llet-eh', 'tela-eh-tela', 'que-dius-ara', 'pero-que-me-estas-container', 'todo-eso-es-una-burda-manipulacion', 'imposible'],
  agua: ['tragame', 'paco', 'piscinas', 'houston', 'que-nos-vamos-a-ahogar', 'sa-tirao', 'hay-alguien-ahi'],
  muere: ['divinamente', 'parsimonia', 'paco', 'tragame', 'ja-esta-no-cal-dir', 'tela-eh-tela'],
};
function muestraCita(ids, prioridad = 0, prob = CITA_PROB) {
  if (!J.frases || !['partida', 'fin'].includes(J.pantalla) || (J.cita?.hasta > J.frames && J.cita.prioridad >= prioridad)) return false;
  if (prob < 1 && (J.citaUltima ?? -1e9) > J.frames - CITA_HUECO) return false;   // hace poco que ha salido otra
  if (Math.random() >= (prob < 1 ? prob * CITA_MENOS : prob)) return false;   // las que van a suertes, la mitad de veces
  const usadas = J.citaUsada || (J.citaUsada = {});
  const libres = [].concat(ids).filter(id => CITAS_CUCS[id] && (usadas[id] ?? -1e9) <= J.frames - CITA_REPITE);
  if (!libres.length) return false;
  const id = pick(libres), texto = CITAS_CUCS[id];
  usadas[id] = J.citaUltima = J.frames;
  J.cita = { texto, prioridad, hasta: J.frames + Math.max(90, 34 + texto.length * 2.4) };
  vozCita(id);
  return true;
}
// una frase de la situación: a veces una cita (subtítulo y voz) y si no, la normal en el bocadillo
function frase(c, situacion, lista, siempre, y) {
  if (muestraCita(CITAS_SITUACION[situacion], 1, 0.3)) return;
  habla(c, pick(lista), siempre, y);
}
// la voz de cada cita: musica/citas/<id>.mp3 (si no está, solo sale el subtítulo)
const VOCES_CITAS = {};
function vozCita(id) {
  if (PARAMS.has('pasos')) return;   // en las pruebas automáticas no suena
  try {
    let a = VOCES_CITAS[id];
    if (a === null) return;
    if (!a) { a = VOCES_CITAS[id] = new Audio(`musica/citas/${id}.mp3`); a.volume = 1; a.addEventListener('error', () => { VOCES_CITAS[id] = null; }); }
    for (const otra of Object.values(VOCES_CITAS)) if (otra && otra !== a && !otra.paused) otra.pause();   // una voz cada vez
    a.currentTime = 0; a.play().catch(() => {});
  } catch (e) {}
}
function dibujaCita() {
  const cita = J.cita;
  if (!['partida', 'fin'].includes(J.pantalla) || J.pausa || J.deseo || J.menuArmas || !cita || cita.hasta <= J.frames) return;
  const tam = Math.min(1.3, Math.max(1 / U, 0.78 * PW / anchoTxt(cita.texto)));
  const lineas = [''];
  for (const palabra of cita.texto.split(' ')) {
    const ultima = lineas.length - 1;
    const linea = lineas[ultima] ? lineas[ultima] + ' ' + palabra : palabra;
    if (lineas[ultima] && anchoTxt(linea, tam) > PW * 0.85) lineas.push(palabra);
    else lineas[ultima] = linea;
  }
  const ancho = Math.max(...lineas.map(linea => anchoTxt(linea, tam)));
  const altoLinea = 14 * U, y = PH * (J.pantalla === 'fin' ? 0.86 : 0.69);
  caja((PW - ancho) / 2 - 9 * U, y - 4 * U, ancho + 18 * U, altoLinea * lineas.length + 9 * U, 'rgba(20,14,25,.89)', '#eee1ac');
  lineas.forEach((linea, i) => txt(linea, PW / 2, y + i * altoLinea, { tam, alinea: 'centro', col: '#fff2ca' }));
}
const FRASES = {
  turno: ['¡ESTA VEZ SÍ QUE SÍ!', '¡AGARRAOS LOS MACHOS!', '¡QUE NO CUNDA EL PÁNICO!', '¡HOY ESTOY QUE LO PETO!', '¡ESTO ES PAN COMIDO!', '¡MIRAD Y APRENDED!', '¡ALLÁ VAMOS, TOMÁS!', '¡NI TU MADRE TE VA A RECONOCER!'],
  golpe: ['¡AY, MI MADRE!', '¡ESO NO VALE!', '¡MI ESPALDA!', '¡QUE ME HAS DADO, BURRO!', '¡ME CAGO EN LA MAR!', '¡AYYY, QUE ME ESCUECE!', '¡PERO QUÉ HACES, ANIMAL!', '¡QUE TENGO UNA EDAD!', '¡ESTO LO PAGAS EN EL LOCALITO!', '¡MAMÁÁÁ!', '¡PENALTI!', '¡SE LO VOY A DECIR A TU MADRE!', '¡ME HAS DESPEINADO!', '¡HE VISTO LA LUZ!', '¡VA, HOMBRE, VA!'],
  agua: ['¡QUE NO SÉ NADAR!', '¡ME HE DEJADO EL BAÑADOR!', '¡ESTÁ HELADAAA!', '¡GLUB, GLUB, GLUB!', '¡ME HE MOJADO EL MÓVIL!', '¡HAY TIBURONES!'],
  muere: ['¡ADIÓS, MUNDO CRUEL!', '¡ME VOY AL LOCALITO!', '¡ESTO ES UN ROBO!', '¡VOLVERÉ!', '¡QUE ME ENTIERREN CON EL MÓVIL!', '¡DECIDLE A MI MADRE QUE LA QUIERO!', '¡PIDO REVANCHA!', '¡HA SIDO CULPA DEL VIENTO!'],
};
function frasesDe(c) { const p = PERSONAJES.find(p => p.id === c.id); return (p && p.frases ? p.frases : []).concat(FRASES.turno); }
// lo dice encima de la cabeza; si ya está hablando no lo pisa (salvo que sea importante)
function habla(c, texto, siempre = false, y) {
  if (!c || (!siempre && (c.hablaT || 0) > J.t)) return;
  c.hablaT = J.t + 120;
  rotulo(texto, c.x, y ?? c.y - ALTO_CUC - 46, { tam: 1.2, col: '#fff6c8', vida: 110, sube: 0.25 });
}
function aviso(texto) { J.aviso = { texto, t: 90 }; SONIDO.menu(); }

function cursorObjetivo(c, arma) {
  const k = J.cursor, v = 7 / Math.sqrt(J.cam.z);
  if (Entrada.tiene('izq')) k.x -= v; if (Entrada.tiene('der')) k.x += v;
  if (Entrada.tiene('arr')) k.y -= v; if (Entrada.tiene('aba')) k.y += v;
  k.x = clamp(k.x, 20, MW - 20); k.y = clamp(k.y, 20, AGUA_Y - 10);
  if (arma.id === 'pale' && (Entrada.pulsa('salto') || Entrada.pulsa('atras'))) { k.ang = (k.ang + 1) % 6; SONIDO.menu(); }
  if (arma.id === 'avioneta' && (Entrada.pulsa('salto') || Entrada.pulsa('atras'))) { k.dirv = -(k.dirv ?? c.dir); SONIDO.menu(); }   // de qué lado viene la avioneta
  if (arma.id === 'amplificador' && (Entrada.pulsa('salto') || Entrada.pulsa('atras'))) { k.angI = ((k.angI ?? (k.x >= c.x ? 0 : ANG_AMPLI.length - 1)) + 1) % ANG_AMPLI.length; SONIDO.menu(); }
  if (Entrada.pulsa('armas') || (Entrada.pulsa('volver') && !Entrada.pulsa('salto'))) { J.cursor = null; return; }
  if (!Entrada.pulsa('fuego')) return;
  const eq = c.eq;
  if (arma.id === 'forca') { J.diana = { x: k.x, y: k.y }; J.cursor = null; aviso('AHORA APUNTA Y CARGA'); Entrada.limpia(); return; }
  if (ESP[arma.id]) {
    const r = ESP[arma.id](c, k);
    if (r) { gasta(c, arma.id); J.cursor = null; tras(c, r); }
    return;
  }
  if (arma.id === 'avioneta') {
    gasta(c, 'avioneta');
    const dirv = k.dirv ?? c.dir;   // 1: viene por la izquierda y va hacia la derecha
    J.obj.push({ tipo: 'avion', x: dirv > 0 ? Math.max(-200, k.x - 900) : Math.min(MW + 200, k.x + 900), y: 70, vx: dirv * 5, dirv, obj: k.x, soltadas: 0, t: 0, activo: true });
    J.cursor = null; tras(c, 'retirada'); SONIDO.especial();
    rotulo('¡AHÍ VIENE LA AVIONETA!', c.x, c.y - 90, { tam: 1.5, col: '#ffe070', vida: 70 });
  } else if (arma.id === 'alcantarilla') {
    // primero a quién se traga (un rival) y luego dónde sale
    if (!k.presa) {
      const p = J.cucs.filter(o => o !== c && vivo(o) && !o.invisible && Math.hypot(o.x - k.x, o.y - ALTO_CUC / 2 - k.y) < 50).sort((a, b) => Math.hypot(a.x - k.x, a.y - k.y) - Math.hypot(b.x - k.x, b.y - k.y))[0];
      if (!p) { aviso('PRIMERO ELIGE A QUIÉN SE TRAGA'); return; }
      if (p.estado !== 'suelo' || !sueloAlcantarilla(p.x, p.y)) { aviso('TIENE QUE ESTAR EN EL SUELO'); return; }
      k.presa = p; aviso('AHORA ELIGE DÓNDE SALE'); SONIDO.menu(); return;
    }
    const ys = sueloAlcantarilla(k.x, k.y);
    if (ys === null) { aviso('TIENE QUE SER JUSTO ENCIMA DEL SUELO'); return; }
    gasta(c, 'alcantarilla');
    const p = k.presa;
    J.obj.push({ tipo: 'alcantarilla', cuc: p, ox: p.x, oy: p.y, dx: k.x, dy: ys, t: 0, activo: true });
    habla(p, pick(['¡EH! ¡QUE ME CAIGO!', '¿PERO QUÉ...?', '¡SOCORRO!']), true);
    J.cursor = null; tras(c, 'retirada');
  } else if (arma.id === 'pale') {
    if (J.palesTurno >= 1) { aviso('UNO POR TURNO'); return; }
    const ang = PALE_ANG[k.ang] * Math.PI / 180;
    if (J.cucs.some(o => o.estado !== 'muerto' && Math.abs(o.x - k.x) < 44 && Math.abs(o.y - ALTO_CUC / 2 - k.y) < 44)) { aviso('HAY ALGUIEN EN MEDIO'); return; }
    gasta(c, 'pale'); J.palesTurno++;
    const esPuente = k.ang === 0 && !Terreno.solido(k.x, k.y + 8);
    Terreno.pega(imagenPale(), k.x, k.y, ang);
    if (esPuente) J.puenteCita = { x: k.x, y: k.y };
    tono(300, 200, 0.12, 'square', 0.08); chasquido(0.1, 0.3, 900);
    J.cursor = null;
  }
}
const PALE_ANG = [0, -30, 30, -60, 60, 90];
let _pale = null;
function imagenPale() {
  if (_pale) return _pale;
  const c = document.createElement('canvas'); c.width = 78; c.height = 12;
  const x = c.getContext('2d');
  x.fillStyle = '#1a0f1f'; x.fillRect(0, 0, 78, 12);
  x.fillStyle = '#c8965a'; for (let i = 0; i < 3; i++) x.fillRect(1, 1 + i * 3.6, 76, 2.6);
  x.fillStyle = '#8a5a30'; for (const i of [1, 37, 73]) x.fillRect(i, 1, 4, 10);
  x.fillStyle = '#e0b07a'; x.fillRect(1, 1, 76, 1);
  return (_pale = c);
}

// Armas a las que se les elige el tiempo (1 a 5 segundos), cada una con el suyo
const CON_MECHA = { traca: 'MECHA DE LA TRACA', cerveza: 'TIEMPO DE LAS BIRRAS', boladrac: 'MECHA DE LA BOLA', borracho: 'MECHA DEL BORRACHO', corda: 'MECHA DE LA CORDÀ' };
const mechaDe = (eq, id) => (eq.mechas && eq.mechas[id]) || 3;
function ponMecha(eq, id, v) { (eq.mechas = eq.mechas || {})[id] = v; }
function menuArmas(eq) {
  // al elegir la traca se elige también la mecha: izquierda y derecha, y se confirma con el botón de siempre
  if (J.mechaSel) {
    const m = J.mechaSel;
    if (Entrada.pulsa('izq') || Entrada.pulsa('aba') || Entrada.pulsa('mechaMenos')) { m.v = Math.max(1, m.v - 1); SONIDO.menu(); }
    if (Entrada.pulsa('der') || Entrada.pulsa('arr') || Entrada.pulsa('mechaMas')) { m.v = Math.min(5, m.v + 1); SONIDO.menu(); }
    for (let k = 1; k <= 5; k++) if (Entrada.pulsa('mecha' + k)) { m.v = k; SONIDO.menu(); }
    if (Entrada.pulsa('armas') || Entrada.pulsa('volver')) { J.mechaSel = null; return; }
    if (Entrada.pulsa('fuego') || Entrada.pulsa('aceptar')) { ponMecha(eq, m.id, m.v); eq.arma = m.id; J.mechaSel = null; J.menuArmas = false; SONIDO.ok(); Entrada.limpia(); }
    return;
  }
  const L = J.lista || ARMAS, n = L.length, filas = filasMenu(L);
  if (Entrada.pulsa('izq')) J.selArma = (J.selArma + n - 1) % n;
  if (Entrada.pulsa('der')) J.selArma = (J.selArma + 1) % n;
  if (Entrada.pulsa('arr') || Entrada.pulsa('aba')) {
    // arriba y abajo cambian de fila (de grupo) quedándose en la misma columna si se puede
    const f = filas.findIndex(r => r.items.includes(J.selArma)), col = filas[f].items.indexOf(J.selArma);
    const nf = (f + (Entrada.pulsa('arr') ? -1 : 1) + filas.length) % filas.length;
    J.selArma = filas[nf].items[Math.min(col, filas[nf].items.length - 1)];
  }
  if (['izq', 'der', 'arr', 'aba'].some(Entrada.pulsa)) SONIDO.menu();
  if (Entrada.pulsa('armas') || Entrada.pulsa('volver')) { J.menuArmas = false; return; }
  if (Entrada.pulsa('fuego') || (Entrada.pulsa('aceptar') && !Entrada.pulsa('salto'))) {
    const a = L[J.selArma];
    if (quedan(J.actual, a.id) <= 0 || a.tipo === 'pronto') { aviso(a.tipo === 'pronto' ? 'PRÓXIMAMENTE' : 'NO TE QUEDAN'); return; }
    fijaArmaUnica(a.id);
    if (CON_MECHA[a.id]) { J.mechaSel = { v: mechaDe(eq, a.id), id: a.id }; SONIDO.ok(); Entrada.limpia(); return; }
    eq.arma = a.id; J.menuArmas = false; SONIDO.ok(); Entrada.limpia();
  }
}

// ---------------------------------------------------------------------
//  Dibujo de la partida
// ---------------------------------------------------------------------
function dibujaFondo(esc) {
  const gr = g.createLinearGradient(0, 0, 0, PH);
  gr.addColorStop(0, esc.cielo[0]); gr.addColorStop(1, esc.cielo[1]);
  g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
  const f = fondoPreparado(esc);
  if (f) {
    const ph = PH * 0.85, pw = ph * f.width / f.height;
    const wy = aPantalla(0, AGUA_Y)[1];
    const top = PH - ph + (wy - PH) * 0.3 + PH * 0.06;
    let x0 = -((J.cam.x * Z() * 0.15) % pw); if (x0 > 0) x0 -= pw;
    g.imageSmoothingEnabled = true;
    for (let x = x0, k = Math.floor(J.cam.x * Z() * 0.15 / pw); x < PW; x += pw, k++) {
      if (k % 2 && !esc.sinEspejo) { g.save(); g.translate(x + pw, top); g.scale(-1, 1); g.drawImage(f, 0, 0, pw + 1, ph); g.restore(); }
      else g.drawImage(f, x, top, pw + 1, ph);
    }
  }
}
// la foto del escenario, difuminada y teñida del color del cielo, con el borde de arriba fundido
function fondoPreparado(esc) {
  const f = J.fondo;
  if (J.fondoListo && J.fondoListo.esc === esc) return J.fondoListo;
  if (!f || !f.complete || !f.naturalWidth) return null;
  const w = Math.round(f.naturalWidth / 2), h = Math.round(f.naturalHeight / 2);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.filter = 'blur(1.5px) saturate(0.8)'; x.drawImage(f, -6, -6, w + 12, h + 12); x.filter = 'none';
  x.fillStyle = esc.cielo[1]; x.globalAlpha = 0.38; x.fillRect(0, 0, w, h); x.globalAlpha = 1;
  x.globalCompositeOperation = 'destination-out';
  const gr = x.createLinearGradient(0, 0, 0, h * 0.35); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, w, h * 0.35);
  c.esc = esc; J.fondoListo = c;
  return c;
}
function dibujaAgua(esc, delante) {
  const [, wy] = aPantalla(0, AGUA_Y), z = Z();
  g.fillStyle = delante ? esc.agua[1] : esc.agua[0];
  g.globalAlpha = delante ? 0.75 : 1;
  g.beginPath(); g.moveTo(0, PH);
  const fase = J.t * (delante ? 0.05 : 0.03), off = delante ? 8 * z : -4 * z;
  for (let x = 0; x <= PW + 20; x += 16) {
    const wx = (x - PW / 2) / z + J.cam.x;
    g.lineTo(x, wy + off + Math.sin(wx / 40 + fase) * 4 * z + Math.sin(wx / 17 - fase * 1.7) * 2 * z);
  }
  g.lineTo(PW, PH); g.fill();
  if (delante) { g.fillStyle = '#ffffff'; g.globalAlpha = 0.25; for (let x = 0; x <= PW; x += 22) { const wx = (x - PW / 2) / z + J.cam.x; g.fillRect(x, wy + off + Math.sin(wx / 40 + fase) * 4 * z - 1, 10, Math.max(1, z)); } }
  g.globalAlpha = 1;
}
function dibujaTerreno() {
  const z = Z();
  const x0 = Math.max(0, Math.floor(J.cam.x - PW / 2 / z)), x1 = Math.min(MW, Math.ceil(J.cam.x + PW / 2 / z) + 1);
  const y0 = Math.max(0, Math.floor(J.cam.y - PH / 2 / z)), y1 = Math.min(MH, Math.ceil(J.cam.y + PH / 2 / z) + 1);
  if (x1 <= x0 || y1 <= y0) return;
  const [sx, sy] = aPantalla(x0, y0);
  g.imageSmoothingEnabled = z < 1.4;
  g.drawImage(Terreno.lienzo, x0, y0, x1 - x0, y1 - y0, sx, sy, (x1 - x0) * z, (y1 - y0) * z);
}
function dibujaEscena() {
  const esc = J.esc;
  dibujaFondo(esc);
  dibujaAgua(esc, false);
  for (const o of J.obj) if (o.fondo) OBJETOS[o.tipo].dibujaFondo(o);
  dibujaTerreno();
  for (const o of J.obj) if (o.tipo === 'alcantarilla' || o.tipo === 'lapida' || o.tipo === 'mierda') OBJETOS[o.tipo].dibuja(o);
  for (const c of J.cucs) dibujaCuc(c);
  for (const o of J.obj) if (!['alcantarilla', 'lapida', 'mierda'].includes(o.tipo)) {
    if (o.ax === undefined || !LANZADOS.has(o.tipo)) { OBJETOS[o.tipo].dibuja(o); continue; }
    const x = o.x, y = o.y; o.x = lerp(o.ax, x, o.acum); o.y = lerp(o.ay, y, o.acum);   // entre el paso anterior y el nuevo
    OBJETOS[o.tipo].dibuja(o); o.x = x; o.y = y;
  }
  // disparos de escopeta
  for (const t of J.trazas) {
    const [a, b] = aPantalla(t.x0, t.y0), [c2, d] = aPantalla(t.x1, t.y1);
    g.strokeStyle = `rgba(255,240,180,${1 - t.t / 10})`; g.lineWidth = 2 * Z(); g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke();
  }
  dibujaParticulas();
  for (const d of J.destellos) { const [x, y] = aPantalla(d.x, d.y); g.fillStyle = `rgba(255,250,220,${0.7 * (1 - d.t / 8)})`; g.beginPath(); g.arc(x, y, d.r * Z() * (0.6 + d.t / 12), 0, 7); g.fill(); }
  dibujaAgua(esc, true);
}
function dibujaPartida() {
  dibujaEscena();
  // punto de mira y fuerza
  const c = J.actual;
  if (c && J.fase === 'turno' && (c.estado === 'suelo' || (c.estado === 'aire' && armaDe(c).id === 'cuerda')) && !J.menuArmas && !J.cursor && apuntable(armaDe(c))) {
    const [hx, hy] = manoDe(c), a = c.angulo * Math.PI / 180, dx = c.dir * Math.cos(a), dy = Math.sin(a);
    const [mx, my] = aPantalla(hx + dx * 70, hy + dy * 70), z = Z();
    g.strokeStyle = c.eq.col; g.lineWidth = Math.max(2, 2 * z);
    g.beginPath(); g.arc(mx, my, 6 * z, 0, 7); g.moveTo(mx - 10 * z, my); g.lineTo(mx - 3 * z, my); g.moveTo(mx + 3 * z, my); g.lineTo(mx + 10 * z, my);
    g.moveTo(mx, my - 10 * z); g.lineTo(mx, my - 3 * z); g.moveTo(mx, my + 3 * z); g.lineTo(mx, my + 10 * z); g.stroke();
    if (J.carga !== null) {
      for (let i = 0; i < 14; i++) {
        if (i / 14 > J.carga) break;
        const [px, py] = aPantalla(hx + dx * (14 + i * 6), hy + dy * (14 + i * 6));
        g.fillStyle = `hsl(${60 - i * 4.5},100%,${60 - i}%)`; g.beginPath(); g.arc(px, py, (1.5 + i * 0.35) * z, 0, 7); g.fill();
      }
    }
  }
  if (J.cursor && c) dibujaCursor(c);
  if (J.diana && c && J.fase === 'turno') { const [tx, ty] = aPantalla(J.diana.x, J.diana.y), z = Z(), q = 10 * z * (1 + 0.15 * Math.sin(J.t / 5));
    g.strokeStyle = 'rgba(120,210,255,.9)'; g.lineWidth = 2; g.beginPath(); g.arc(tx, ty, q, 0, 7); g.moveTo(tx - q * 1.6, ty); g.lineTo(tx + q * 1.6, ty); g.moveTo(tx, ty - q * 1.6); g.lineTo(tx, ty + q * 1.6); g.stroke(); }
  for (const o of J.cucs) dibujaEtiqueta(o);
  for (const r of J.rotulos) {
    const [x, y] = aPantalla(r.x, r.y);
    g.globalAlpha = r.t > r.vida - 15 ? (r.vida - r.t) / 15 : 1;
    txt(r.texto, x, y, { tam: r.tam, col: r.grad || r.col, alinea: 'centro', sombra: true });
    g.globalAlpha = 1;
  }
  dibujaMarcador();
  dibujaEfectosPantalla();
  if (pantallaBandera) pantallaBandera();   // el tapado con la bandera del Amunt solo ve el escudo
  if (J.menuArmas) dibujaMenuArmas();
  if (J.pausa) {
    g.fillStyle = 'rgba(8,6,14,.7)'; g.fillRect(0, 0, PW, PH);
    if (J.confirmar) {
      txt('¿ABANDONAR LA PARTIDA?', PW / 2, PH * 0.4, { tam: 2, col: DEGRADADO.oro, alinea: 'centro' });
      txt({ teclado: 'ESPACIO SALIR · ESC CANCELAR', mando: 'A SALIR · B CANCELAR', tactil: 'DISPARA SALIR · SALTA CANCELAR' }[Entrada.control], PW / 2, PH * 0.55, { alinea: 'centro' });
      return;
    }
    txt('PAUSA', PW / 2, PH * 0.07, { tam: 3, col: DEGRADADO.oro, alinea: 'centro', sombra: true });
    dibujaOpcionesPausa();
    const lista = {
      teclado: ['FLECHAS: ANDAR Y APUNTAR', 'ESPACIO: DISPARAR (MANTENER = MÁS FUERZA)', 'ENTER: SALTAR · DOS VECES: SALTO ALTO', 'TAB: ARMAS', '+ Y -: ZOOM (TAMBIÉN LA RUEDA DEL RATÓN)', 'W A S D: MOVER LA CÁMARA', 'P: PAUSA · M: MÚSICA'],
      mando: ['CRUCETA O STICK: ANDAR Y APUNTAR', 'A: DISPARAR (MANTENER = MÁS FUERZA)', 'B: SALTAR · DOS VECES: SALTO ALTO', 'X: ARMAS', 'LB Y RB: ZOOM', 'STICK DERECHO: MOVER LA CÁMARA', 'START: PAUSA'],
      tactil: ['FLECHAS: ANDAR Y APUNTAR', 'DISPARA: MANTENER = MÁS FUERZA', 'SALTA · DOS VECES: SALTO ALTO', 'ARMAS: CAMBIAR DE ARMA', '+ Y -: ZOOM · TAMBIÉN PELLIZCANDO', 'ARRASTRA LA PANTALLA PARA MIRAR', ''],
    }[Entrada.control];
    // los controles, en dos columnas debajo de las opciones
    lista.filter(Boolean).forEach((l, i) => txt(l, i < 4 ? PW * 0.28 : PW * 0.72, PH * 0.8 + (i % 4) * 8 * U, { tam: 0.75, col: '#9a9aba', alinea: 'centro' }));
  }
}
// Pantallazo azul, alarma y perreo: el tiempo corre en la lógica y aquí solo se dibuja
function pasoEfectos() {
  if (J.azul && J.azul.t > 0) J.azul.t--;
  if (J.alarma > 0) { J.alarma--; if (J.alarma % 20 === 0) tono(J.alarma % 40 ? 650 : 900, J.alarma % 40 ? 900 : 650, 0.32, 'square', 0.06); }
  if (J.perreo > 0) { J.perreo--; if (J.perreo % 15 === 0) tono(J.perreo % 30 ? 110 : 82, 60, 0.12, 'sine', 0.25); if (J.perreo % 30 === 15) chasquido(0.08, 0.15, 2000); }
}
function dibujaEfectosPantalla() {
  if (J.azul && J.azul.t > 0) {
    g.globalAlpha = Math.min(1, J.azul.t / 15, (110 - J.azul.t) / 8) * 0.92;
    g.fillStyle = '#1f5fd6'; g.fillRect(0, 0, PW, PH);
    g.globalAlpha = 1;
    if (J.azul.t > 8 && J.azul.t < 104) {
      { const x = PW * 0.18, y = PH * 0.22, k = 9 * U; g.fillStyle = '#ffffff'; g.fillRect(x, y, k, k); g.fillRect(x, y + 3 * k, k, k); g.strokeStyle = '#ffffff'; g.lineWidth = k * 0.8; g.beginPath(); g.arc(x + 5.5 * k, y + 2.5 * k, 2.6 * k, Math.PI * 0.62, Math.PI * 1.38); g.stroke(); }
      txt(J.azul.texto, PW * 0.18, PH * 0.5, { tam: 2, col: '#ffffff' });
      txt('PIERDEN SU PRÓXIMO TURNO. REINICIANDO...', PW * 0.18, PH * 0.5 + 26 * U, { col: '#d0e0ff' });
    }
  }
  if (J.manchas && J.actual && ['inicio', 'turno', 'retirada'].includes(J.fase)) {
    g.fillStyle = 'rgba(90,170,40,.13)'; g.fillRect(0, 0, PW, PH);   // todo un poco verdoso
    const [cx, cy] = aPantalla(J.actual.x, J.actual.y - ALTO_CUC / 2), rc = Math.max(0.09 * PH, ALTO_CUC * Z() * 0.75);
    for (const m of J.manchas) {
      const x = m.cuc ? cx + m.dx * rc * 2 : m.x * PW, y = m.cuc ? cy + m.dy * rc * 2 : m.y * PH, r = m.cuc ? m.r * rc : m.r * PH;
      g.globalAlpha = m.cuc ? 0.95 : 0.9;
      g.fillStyle = '#3a6a18'; g.beginPath(); for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, rr = r * (0.85 + 0.25 * Math.sin(a * 3 + m.s)); g.lineTo(x + Math.cos(a) * rr * 1.06, y + Math.sin(a) * rr * 1.06); } g.fill();
      g.fillStyle = '#7ac83a'; g.beginPath(); for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, rr = r * (0.85 + 0.25 * Math.sin(a * 3 + m.s)); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill();
      for (let k = 0; k < m.g; k++) { const dx = (k - m.g / 2) * r * 0.5, l = r * (0.6 + 0.5 * Math.sin(m.s + k)) + (J.t % 600) * r * 0.002; g.fillRect(x + dx - r * 0.07, y + r * 0.5, r * 0.14, l); g.beginPath(); g.arc(x + dx, y + r * 0.5 + l, r * 0.1, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(220,255,180,.6)'; g.beginPath(); g.ellipse(x - r * 0.35, y - r * 0.35, r * 0.25, r * 0.14, -0.5, 0, 7); g.fill();
      g.globalAlpha = 1;
    }
  }
  if (J.alarma > 0 && J.alarma % 20 < 10) { g.fillStyle = 'rgba(255,40,30,.18)'; g.fillRect(0, 0, PW, PH); }
}
function dibujaCursor(c) {
  const k = J.cursor, a = armaDe(c), [x, y] = aPantalla(k.x, k.y), z = Z();
  if (a.id === 'pale') {
    const img = imagenPale(), ang = PALE_ANG[k.ang] * Math.PI / 180;
    g.save(); g.translate(x, y); g.rotate(ang); g.globalAlpha = 0.75; g.imageSmoothingEnabled = false;
    g.drawImage(img, -img.width / 2 * z, -img.height / 2 * z, img.width * z, img.height * z); g.restore(); g.globalAlpha = 1;
  } else if (a.id === 'alcantarilla') {
    if (k.presa) { const [px, py] = aPantalla(k.presa.x, k.presa.y - ALTO_CUC / 2); g.strokeStyle = '#9be564'; g.lineWidth = 2 * z; g.setLineDash([5, 5]); g.beginPath(); g.arc(px, py, 30 * z, 0, 7); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); g.setLineDash([]); }
    const ys = sueloAlcantarilla(k.x, k.y), ok = ys !== null;
    const yy = ok ? aPantalla(k.x, ys)[1] : y;
    g.globalAlpha = 0.6; g.fillStyle = ok ? '#9be564' : '#ff5050';
    g.fillRect(x - 8 * z, yy - ALTO_CUC * z, 16 * z, ALTO_CUC * z);
    if (ok) { g.fillStyle = '#3a3a44'; g.fillRect(x - 20 * z, yy - 2 * z, 40 * z, 4 * z); }
    g.globalAlpha = 1;
  } else if (a.id === 'grua' && k.presa) {
    const [px, py] = aPantalla(k.presa.x, k.presa.y - ALTO_CUC / 2);
    g.strokeStyle = sueltaSegura(k.x, k.y) ? '#ffd23f' : '#ff5050'; g.lineWidth = 2 * z; g.setLineDash([5, 5]); g.beginPath(); g.arc(px, py, 40 * z, 0, 7); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); g.setLineDash([]);
    // dónde acabará: línea hasta el suelo y la silueta del personaje allí
    const ok = sueltaSegura(k.x, k.y), ys = Terreno.sueloBajo(k.x, k.y), yy = aPantalla(k.x, Math.min(ys ?? AGUA_Y, AGUA_Y))[1];
    g.strokeStyle = ok ? 'rgba(255,210,63,.8)' : 'rgba(255,80,80,.8)'; g.setLineDash([3, 6]); g.beginPath(); g.moveTo(x, y); g.lineTo(x, yy); g.stroke(); g.setLineDash([]);
    g.globalAlpha = 0.45 + 0.15 * Math.sin(J.t / 5); g.fillStyle = ok ? c.eq.col : '#ff5050';
    g.beginPath(); g.ellipse(x, yy - ALTO_CUC * 0.78 * z, 11 * z, 12 * z, 0, 0, 7); g.fill();
    g.fillRect(x - 9 * z, yy - ALTO_CUC * 0.6 * z, 18 * z, ALTO_CUC * 0.6 * z);
    g.globalAlpha = 0.8; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x, yy, 16 * z, 4 * z, 0, 0, 7); g.fill(); g.globalAlpha = 1;
  } else if (a.id === 'ladrillos') {
    const img = imagenLadrillos();
    g.save(); g.globalAlpha = 0.7; g.imageSmoothingEnabled = false; g.drawImage(img, x - img.width / 2 * z, y - img.height / 2 * z, img.width * z, img.height * z); g.restore();
  } else if (a.id === 'wallapop') {
    const ok = !chocaCuerpo(k.x, k.y) && !Terreno.solido(k.x, k.y - 4);
    g.globalAlpha = 0.6; g.fillStyle = ok ? '#13c1ac' : '#ff5050'; g.fillRect(x - 8 * z, y - ALTO_CUC * z, 16 * z, ALTO_CUC * z); g.globalAlpha = 1;
  } else if (a.id === 'amplificador') {   // hacia dónde irán las ondas
    const an = ANG_AMPLI[k.angI ?? (k.x >= c.x ? 0 : ANG_AMPLI.length - 1)] * Math.PI / 180, L = 90 * z;
    g.strokeStyle = 'rgba(255,224,102,.85)'; g.lineWidth = 2 * z;
    for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(x, y, L * i / 3, an - AMPLI_ABRE, an + AMPLI_ABRE); g.stroke(); }
  } else if (a.id === 'avioneta') {
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y); g.stroke(); g.setLineDash([]);
    // flecha arriba: de dónde viene y hacia dónde va
    const dv = k.dirv ?? c.dir, ya = Math.max(44 * U, y - 60 * U), L = 34 * U, p = 7 * U;
    g.strokeStyle = 'rgba(20,12,24,.9)'; g.lineWidth = 3.5 * U;
    const flecha = () => { g.beginPath(); g.moveTo(x - dv * L, ya); g.lineTo(x + dv * L, ya); g.moveTo(x + dv * (L - p), ya - p); g.lineTo(x + dv * L, ya); g.lineTo(x + dv * (L - p), ya + p); g.stroke(); };
    flecha(); g.strokeStyle = '#ffe070'; g.lineWidth = 2 * U; flecha();
    txt(dv > 0 ? 'VIENE POR LA IZQUIERDA' : 'VIENE POR LA DERECHA', x, ya - 16 * U, { col: '#ffe070', alinea: 'centro' });
    txt({ teclado: 'ENTER: CAMBIA DE LADO', mando: 'B: CAMBIA DE LADO' }[Entrada.control] || 'SALTA: CAMBIA DE LADO', x, ya + 10 * U, { col: '#ffffff', alinea: 'centro' });
  }
  g.strokeStyle = c.eq.col; g.lineWidth = Math.max(2, 2.5 * z);
  const r = 12 * z + Math.sin(J.t / 6) * 2 * z;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.moveTo(x - r * 1.6, y); g.lineTo(x + r * 1.6, y); g.moveTo(x, y - r * 1.6); g.lineTo(x, y + r * 1.6); g.stroke();
}

function caja(x, y, w, h, col = 'rgba(12,8,20,.78)', borde = null) {
  g.fillStyle = col; g.fillRect(x, y, w, h);
  if (borde) { g.fillStyle = borde; g.fillRect(x, y + h - U, w, U); }
}
function dibujaMarcador() {
  const c = J.actual, ctrl = Entrada.control;
  // reloj
  if (c && ['inicio', 'turno', 'retirada', 'control'].includes(J.fase)) {
    const s = Math.max(0, Math.ceil(J.reloj / 60));
    caja(6 * U, 6 * U, 34 * U, 22 * U, J.fase === 'retirada' ? 'rgba(80,20,20,.85)' : 'rgba(12,8,20,.8)', c.eq.col);
    txt(String(J.fase === 'inicio' ? Math.ceil(TIEMPO_TURNO / 60) : s), 23 * U, 11 * U, { tam: 2, col: s <= 5 && J.t % 30 < 15 ? '#ff5050' : '#ffffff', alinea: 'centro' });
  }
  if (J.fase === 'mapa') {
    const sp = Math.round(Terreno.escala * 100);
    const ayuda = { teclado: 'ESPACIO: ¡A JUGAR! · ENTER: OTRO MAPA', mando: 'A: ¡A JUGAR! · B: OTRO MAPA' }[ctrl] || 'DISPARA: ¡A JUGAR! · SALTA: OTRO MAPA';
    const w = Math.max(anchoTxt(ayuda) + 30 * U, 300 * U);
    caja(PW / 2 - w / 2, 8 * U, w, 40 * U, 'rgba(12,8,20,.82)', '#ffd23f');
    const tamaño = sp >= 150 ? 'MUY GRANDE' : sp > 120 ? 'GRANDE' : sp < 80 ? 'PEQUEÑO' : 'MEDIANO';
    const nombre = MAPAS_CON_ALTURAS[Terreno.plantilla]?.nombre || 'MAPA';
    txt(nombre + ' · ' + tamaño, PW / 2, 13 * U, { tam: 1.5, col: DEGRADADO.oro, alinea: 'centro' });
    if (J.enParejas) txt('P1 ROJOS + VERDES  ·  P2 AZULES + AMARILLOS', PW / 2, 53 * U, { col: '#ffffff', alinea: 'centro', sombra: true });
    txt(ayuda, PW / 2, 32 * U, { col: '#ffffff', alinea: 'centro' });
  }
  // nombre del turno
  if (J.fase === 'inicio' && c) {
    const y = PH * 0.2;
    txt(`TURNO DE ${c.p.nombre}`, PW / 2, y, { tam: 3, col: DEGRADADO.oro, alinea: 'centro', sombra: true });
    txt(`LOS ${c.eq.nombre}`, PW / 2, y + 28 * U, { tam: 1.5, col: c.eq.col, alinea: 'centro', sombra: true });
  }
  const bm = document.getElementById('bMecha');
  if (bm) { const d = c && J.fase === 'turno' && CON_MECHA[armaDe(c).id] ? '' : 'none'; if (bm.style.display !== d) bm.style.display = d; }
  // arma
  if (c && (J.fase === 'turno' || J.fase === 'inicio' || J.fase === 'control')) {
    const a = armaDe(c), m = quedan(c, a.id);
    caja(44 * U, 6 * U, 170 * U, 22 * U);
    g.save(); g.translate(56 * U, 17 * U); g.scale(U * 0.7, U * 0.7); dibujoArma(a.id, 0, 'icono'); g.restore();
    txt(a.nombre + (m === Infinity ? '' : ` ×${m}`), 70 * U, 14 * U, { col: '#ffe070' });   // solo el nombre: sin explicaciones
    if (c.enMoto) { caja(44 * U, 30 * U, 60 * U, 6 * U); g.fillStyle = '#ffd23f'; g.fillRect(45 * U, 31 * U, 58 * U * Math.max(0, c.motoT) / 300, 4 * U); }
    if (c.estado === 'vuela') { caja(44 * U, 30 * U, 60 * U, 6 * U); g.fillStyle = '#e83a3a'; g.fillRect(45 * U, 31 * U, 58 * U * c.combustible / 100, 4 * U); }
  }
  // viento
  const vw = 80 * U, vx = PW - vw - 8 * U, vy = PH - 18 * U;
  caja(vx - 2 * U, vy - 12 * U, vw + 4 * U, 18 * U);
  txt('VIENTO', vx + vw / 2, vy - 9 * U, { col: '#b0b0d0', alinea: 'centro' });
  g.fillStyle = '#2a2438'; g.fillRect(vx, vy, vw, 4 * U);
  const wv = J.viento * vw / 2;
  g.fillStyle = J.viento > 0 ? '#4cc9f0' : '#f72585';
  g.fillRect(vx + vw / 2 + Math.min(0, wv), vy, Math.abs(wv), 4 * U);
  g.fillStyle = '#ffffff'; g.fillRect(vx + vw / 2 - U / 2, vy - U, U, 6 * U);
  // equipos
  const eqs = J.equipos, bw = 60 * U, bh = 7 * U, total = eqs.length * (bh + 3 * U);
  let y = PH - total - 4 * U;
  for (const e of eqs) {
    const vida = e.cucs.reduce((s, o) => s + Math.max(0, Math.round(o.vidaVista)), 0);
    const x = PW / 2 - bw / 2;
    txt(J.enParejas ? e.nombre + ' · P' + (e.bando + 1) : e.nombre, x - 4 * U, y + 1 * U, { col: e.col, alinea: 'der' });
    g.fillStyle = 'rgba(10,6,16,.7)'; g.fillRect(x, y, bw, bh);
    // la barra del equipo es la suma de todos, partida en un trozo por personaje
    { let px = x + U; const ancho = bw - 2 * U, maxi = Math.max(VIDA_INICIAL * e.cucs.length, vida);
      e.cucs.forEach((o, i) => {
        const w = ancho * Math.max(0, Math.round(o.vidaVista)) / maxi;
        if (w <= 0) return;
        g.fillStyle = e.col; g.fillRect(px, y + U, w, bh - 2 * U);
        if (i % 2) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(px, y + U, w, bh - 2 * U); }
        if (o === J.actual) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(px, y + U, w, bh - 2 * U); }
        px += w;
        g.fillStyle = 'rgba(10,6,16,.9)'; g.fillRect(px - Math.max(1, U * 0.6), y + U, Math.max(1, U * 0.6), bh - 2 * U);   // la separación
      }); }
    if (J.actual && J.actual.eq === e) { g.fillStyle = '#ffffff'; g.fillRect(x - U, y - U, U, bh + 2 * U); g.fillRect(x + bw, y - U, U, bh + 2 * U); }
    y += bh + 3 * U;
  }
  // título enorme en el centro de la pantalla (Força Universal...)
  if (J.titulo && J.titulo.t < J.titulo.vida) {
    const T = J.titulo; T.t++;
    const entra = Math.min(1, T.t / 12), sale = Math.min(1, (T.vida - T.t) / 15);
    g.globalAlpha = sale;
    const base = Math.min(T.tam, PW * 0.78 / (anchoTexto(T.texto) * U));   // que quepa en la pantalla
    txt(T.texto, PW / 2, PH * 0.28, { tam: base * (1.5 - 0.5 * entra) * (1 + Math.sin(T.t / 4) * 0.03), col: T.col, alinea: 'centro', sombra: true });
    g.globalAlpha = 1;
  }
  if (J.aviso && J.aviso.t > 0) { J.aviso.t--; txt(J.aviso.texto, PW / 2, PH * (J.fase === 'inicio' ? 0.45 : 0.32), { tam: 2, col: '#ffffff', alinea: 'centro', sombra: true }); }
}
// Filas del menú: una por grupo (si un grupo no cabe, sigue en la fila de abajo sin nombre)
const MENU_COLS = 9;
function filasMenu(L) {
  const filas = [], gde = a => typeof grupoDe === 'function' ? grupoDe(a) : '', n = {};
  L.forEach(a => { n[gde(a)] = (n[gde(a)] || 0) + 1; });
  // si un grupo no cabe en una fila, se reparte a partes iguales entre las filas que necesite
  const porFila = gr => Math.ceil(n[gr] / Math.ceil(n[gr] / MENU_COLS));
  L.forEach((a, i) => {
    const gr = gde(a), ult = filas[filas.length - 1];
    if (!ult || ult.grupo !== gr || ult.items.length >= porFila(gr)) filas.push({ grupo: gr, nombre: ult && ult.grupo === gr ? '' : gr, items: [] });
    filas[filas.length - 1].items.push(i);
  });
  return filas;
}
function dibujaMenuArmas() {
  const eq = J.actual.eq, L = J.lista || ARMAS, filas = filasMenu(L), cs = Math.min(22, Math.floor((PH / U - 56) / filas.length)) * U;
  const LW = Math.max(...filas.map(f => anchoTxt(f.nombre))) + 10 * U;
  const w = Math.max(LW + MENU_COLS * cs + 14 * U, Math.max(...L.map(a => anchoTxt(a.nombre + ' (ESPECIAL)') * 1.5)) + 16 * U), h = filas.length * cs + 38 * U;
  const x0 = PW / 2 - w / 2, y0 = Math.max(2 * U, PH / 2 - h / 2), gx = x0 + (w - LW - MENU_COLS * cs) / 2 + LW;
  caja(x0, y0, w, h, 'rgba(12,8,22,.92)', eq.col);
  txt(J.modoJuego === 4 && !J.armaUnica ? 'ELIGE EL ARMA DE LA PARTIDA' : 'ARMAS', PW / 2, y0 + 4 * U, { tam: 2, col: DEGRADADO.oro, alinea: 'centro' });
  filas.forEach((f, fi) => {
    const y = y0 + 21 * U + fi * cs;
    if (f.nombre) {
      txt(f.nombre, gx - 6 * U, y + cs / 2 - 3 * U, { col: f.grupo === 'ESPECIALES' ? '#ffd23f' : '#9a90c0', alinea: 'der' });
      if (fi) { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x0 + 6 * U, y, w - 12 * U, Math.max(1, U / 2)); }
    }
    f.items.forEach((i, k) => {
      const a = L[i], x = gx + k * cs, m = quedan(J.actual, a.id), off = m <= 0 || a.tipo === 'pronto';
      g.fillStyle = i === J.selArma ? eq.col : a.especial ? 'rgba(255,210,63,.22)' : 'rgba(255,255,255,.07)'; g.fillRect(x + U, y + U, cs - 2 * U, cs - 2 * U);
      if (i === J.selArma) { g.fillStyle = 'rgba(12,8,22,.85)'; g.fillRect(x + 2 * U, y + 2 * U, cs - 4 * U, cs - 4 * U); }
      g.save(); g.globalAlpha = off ? 0.3 : 1; g.translate(x + cs / 2, y + cs / 2 - U); g.scale(cs / 29, cs / 29); dibujoArma(a.id, 0, 'icono'); g.restore();
      if (m !== Infinity && a.tipo !== 'pronto') txt(String(Math.max(0, m)), x + cs - 3 * U, y + cs - 9 * U, { col: off ? '#806070' : '#ffffff', alinea: 'der' });
    });
  });
  const a = L[J.selArma] || L[0];
  txt(a.nombre + (a.especial ? ' (ESPECIAL)' : ''), PW / 2, y0 + h - 14 * U, { tam: 1.5, col: '#ffffff', alinea: 'centro' });
  if (J.mechaSel) dibujaMechaSel(eq);
}
function dibujaMechaSel(eq) {
  const v = J.mechaSel.v, h = 92 * U, ayuda = { teclado: 'FLECHAS O 1 A 5 CAMBIAN · ESPACIO O ENTER VALE', mando: 'CRUCETA CAMBIA · A VALE · B ATRÁS', tactil: 'FLECHAS CAMBIA · DISPARA VALE' }[Entrada.control], w = Math.max(240 * U, anchoTxt(ayuda) + 24 * U), x0 = PW / 2 - w / 2, y0 = PH / 2 - h / 2;
  caja(x0, y0, w, h, 'rgba(12,8,22,.97)', eq.col);
  txt(CON_MECHA[J.mechaSel.id] || 'MECHA', PW / 2, y0 + 7 * U, { tam: 1.5, col: DEGRADADO.oro, alinea: 'centro' });
  txt(`${v} ${v === 1 ? 'SEGUNDO' : 'SEGUNDOS'}`, PW / 2, y0 + 26 * U, { tam: 2, col: '#ffffff', alinea: 'centro' });
  // flechas dibujadas (la letra de píxeles no las tiene)
  const fy = y0 + 34 * U, fl = (x, d, on) => { g.fillStyle = on ? '#ffd23f' : 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(x, fy - 8 * U); g.lineTo(x + d * 10 * U, fy); g.lineTo(x, fy + 8 * U); g.fill(); };
  fl(PW / 2 - 85 * U, -1, v > 1); fl(PW / 2 + 85 * U, 1, v < 5);
  for (let k = 1; k <= 5; k++) { g.fillStyle = k <= v ? (k === 5 ? '#ff5050' : '#ffd23f') : 'rgba(255,255,255,.15)'; g.fillRect(PW / 2 + (k - 3) * 22 * U - 8 * U, y0 + 52 * U, 16 * U, 10 * U); }
  txt(ayuda, PW / 2, y0 + h - 14 * U, { col: '#b0b0d0', alinea: 'centro' });
}

// ---------------------------------------------------------------------
//  Menús: título, configuración, elegir equipos, al azar y final
// ---------------------------------------------------------------------
const OPC_MODO = ['AL AZAR', 'ELIGIENDO POR TURNOS'];
const MODOS_JUEGO = ['PROGRESIVO', 'CHETADO', 'A TOPE', 'ARMAGEDÓN', 'UNA SOLA ARMA', 'RANDOM', 'RANDOM TOTAL', 'SIMPLE', 'NORMAL', 'A HOSTIAS'];
const ORDEN_MODOS = [0, MODO_A_HOSTIAS, MODO_SIMPLE, MODO_NORMAL, 1, 2, 3, 4, 5, 6];
const AYUDA_MODO = ['CADA TURNO APARECE UN ARMA NUEVA', 'VAN SALIENDO MÁS ARMAS POR RONDAS', 'TODAS LAS ARMAS Y CADA RONDA UNA SUPERDESTRUCTIVA', 'TODAS LAS ARMAS, INFINITAS', 'BOLA ATÓMICA Y UN ARMA A ELEGIR', 'UNAS POCAS ARMAS AL AZAR PARA TODA LA PARTIDA', 'CADA TURNO, 4 ARMAS AL AZAR Y BOLA ATÓMICA', 'POCAS ARMAS AL EMPEZAR · CAJAS SORPRESA', 'MÁS ARMAS · ESPECIALES EN LA RONDA 7', 'PUÑOS, PATADAS Y ARMAS DEL DRAC CADA 2 MIN'];
const nombreEsc = i => i === ESCENARIOS.length ? 'AL AZAR' : ESCENARIOS[i].nombre;
const equiposPartida = () => J.parejas ? 4 : J.mejorDeTres ? 2 : J.nEquipos;
const FILA_JUGAR = 7;
const limitesCfg = { nEquipos: [2, EQUIPOS.length], modo: [0, 1], modoJuego: [0, MODOS_JUEGO.length - 1], escenario: [0, ESCENARIOS.length] };
function guardaConfig() {
  const cfg = { parejas: J.parejas, mejorDeTres: J.mejorDeTres };
  for (const k in limitesCfg) cfg[k] = J[k];
  try { localStorage.setItem('cucs_config', JSON.stringify(cfg)); } catch {}
}
try {
  const cfg = JSON.parse(localStorage.getItem('cucs_config') || '{}');
  for (const [k, [min, max]] of Object.entries(limitesCfg)) {
    if (Number.isInteger(cfg[k]) && cfg[k] >= min && cfg[k] <= max) J[k] = cfg[k];
  }
  J.parejas = cfg.parejas === true;
  J.mejorDeTres = cfg.mejorDeTres === true;
} catch {}

function pausaAutomatica() {
  teclasAbajo.clear(); teclasToque.clear(); Entrada.tactil.clear(); Entrada.toques.clear();
  if (J.pantalla === 'partida' && !J.menuArmas && !J.pausa) {
    J.pausa = true;
    J.carga = null;
  }
}
addEventListener('blur', pausaAutomatica);
document.addEventListener('visibilitychange', () => { if (document.hidden) pausaAutomatica(); });

// Las caídas, explosiones en cadena y ahogamientos cuentan para el turno que los provoca.
function anotaDaño(c, cantidad) {
  const j = J.jugada, autor = J.actual;
  if (!autor || !j || j.cerrada || j.rendicion || c.vida <= 0 || J.pantalla !== 'partida') return;
  const n = Math.min(c.vida, cantidad);
  j.daño += n;
  if (!aliados(c.eq, autor.eq)) {
    j.rival += n;
    if (autor.ultimoAtacante === c) {
      autor.ultimoAtacante = null;
      muestraCita(['me-quedo-mas-a-gusto', 'toma-ya', 'efectivament'], 4);
    }
    c.ultimoAtacante = autor;
    if (n === c.vida) {
      j.bajas = (j.bajas || 0) + 1;
      if (j.bajas === 3) muestraCita('ponga-tres-canyas', 6, 1);
      else if (J.enParejas) muestraCita(['ole-tu', 'enhorabuena', 'maravilloso-espectacular'], 4);
    }
  } else if (n === c.vida) {
    if (c === autor && j.arma && c.y <= AGUA_Y + 8) muestraCita(['es-lamentable-y-es-lamentable', 'consta', 'casi'], 5);
    else if (c.eq !== autor.eq && J.enParejas) muestraCita(['es-motiu-de-cese', 'que-esteu-fent', 'aixo-es-un-delicte'], 5);
  }
  if (j.daño >= 200 && !j.hasta) j.hasta = J.t + 65;
  puntua(autor, c, n);
}
function puntua(autor, c, n) {
  const p = autor.puntos;
  if (c === autor) p.propio += n;
  else if (aliados(c.eq, autor.eq)) p.amigo += n;
  else {
    p.rival += n;
    if (n === c.vida) p.bajas++;
  }
}

// Se graba una cámara aparte para repetir el contacto sin volver a simularlo.
const RepeticionCercana = {
  clip: null,
  reserva: [],
  reinicia() {
    if (this.clip) this.reserva.push(...this.clip.antes, ...this.clip.despues);
    this.clip = null;
  },
  prepara(tipo, objetivo) {
    if (J.pantalla !== 'partida') return;
    this.reinicia();
    this.clip = { tipo, objetivo, antes: [], despues: [], centro: null, t: 0, lista: null };
  },
  impacto(tipo, x, y) {
    const clip = this.clip;
    if (clip?.tipo === tipo && !clip.centro) clip.centro = { x, y, instante: J.t };
  },
  graba() {
    const clip = this.clip;
    if (!clip || clip.lista) return;
    const { centro, objetivo, tipo } = clip;
    if (!centro && (objetivo.muerto || objetivo.estado === 'muerto')) {
      this.reinicia();
      return;
    }
    const desdeImpacto = centro ? J.t - centro.instante : 0;
    if (centro ? desdeImpacto % 2 !== 0 : J.t % 2 !== 0) return;

    const secuencia = centro ? clip.despues : clip.antes;
    if (!centro && secuencia.length === 8) this.reserva.push(secuencia.shift());
    const f = this.reserva.pop() || document.createElement('canvas');
    const ancho = 480, alto = Math.min(300, Math.max(1, Math.round(ancho * PH / PW)));
    if (f.width !== ancho || f.height !== alto) { f.width = ancho; f.height = alto; }

    const contexto = g, camara = J.cam, temblor = J.temblor;
    const frente = tipo === 'punyo' ? 26 : tipo === 'patada' ? 30 : 0;
    const altura = tipo === 'punyo' ? 46 : tipo === 'patada' ? 30 : 0;
    g = f.getContext('2d');
    g.save();
    g.setTransform(ancho / PW, 0, 0, alto / PH, 0, 0);
    J.cam = { x: centro?.x ?? objetivo.x + (objetivo.dir || 0) * frente, y: (centro?.y ?? objetivo.y - altura) - 5, z: 4.5 };
    J.temblor = 0;
    try {
      dibujaEscena();
    } finally {
      g.restore();
      g = contexto;
      J.cam = camara;
      J.temblor = temblor;
    }
    secuencia.push(f);

    if (centro && desdeImpacto >= 18) {
      // Mantener el fotograma exacto del impacto antes de mostrar la reacción.
      const [contacto, ...reaccion] = clip.despues;
      clip.lista = [...clip.antes, contacto, contacto, contacto, contacto, ...reaccion];
      const cita = { punyo: 'toma-ya', patada: 'tela-eh-tela', moco: 'pero-que-me-estas-container' }[tipo];
      muestraCita(cita, 5, 1);
    }
  },
  avanza() {
    const clip = this.clip;
    if (!clip?.lista) return false;
    clip.t++;
    if (clip.t >= clip.lista.length * 5 || (clip.t > 10 && Entrada.pulsa('fuego'))) this.reinicia();
    return true;
  },
  muestra() {
    const clip = this.clip;
    if (!clip?.lista) return false;
    const cuadro = clip.lista[Math.floor(clip.t / 5)];
    g.drawImage(cuadro, 0, 0, PW, PH);
    const nombre = { punyo: 'PUÑETAZO', patada: 'PATADA', moco: 'MOCO EN LA CARA' }[clip.tipo];
    caja(PW * 0.2, 8 * U, PW * 0.6, 32 * U, 'rgba(12,8,20,.88)', '#ffe066');
    txt('REPETICIÓN · ' + nombre, PW / 2, 12 * U, { alinea: 'centro', col: DEGRADADO.oro });
    txt(PULSA() + ' PARA OMITIR', PW / 2, 25 * U, { alinea: 'centro', col: '#ffffff' });
    return true;
  }
};

// Búfer circular de tres segundos a 12 imágenes por segundo. Nunca se vuelve a simular la jugada.
const Video = {
  cuadros: [], pos: 0, cantidad: 0, ultimo: -Infinity,
  reinicia() { this.pos = this.cantidad = 0; this.ultimo = -Infinity; RepeticionCercana.reinicia(); },
  libera() { this.reinicia(); this.cuadros.length = 0; RepeticionCercana.reserva.length = 0; },
  graba() {
    if (J.t - this.ultimo < 5 || J.t > (J.jugada.hasta ?? Infinity) || J.fase === 'inicio') return;
    this.ultimo = J.t;
    let f = this.cuadros[this.pos];
    if (!f) {
      f = document.createElement('canvas');
      f.width = 480; f.height = Math.min(300, Math.round(480 * PH / PW));
      this.cuadros[this.pos] = f;
    }
    f.getContext('2d').drawImage(cv, 0, 0, f.width, f.height);
    this.pos = (this.pos + 1) % 36;
    this.cantidad = Math.min(36, this.cantidad + 1);
  },
  duracion() { return J.jugada.hasta ? this.cantidad * 6 : 0; },
  muestra() {
    const j = J.jugada, rep = J.faseT < this.duracion();
    if (rep) {
      const i = (this.pos + 36 - this.cantidad + Math.floor(J.faseT / 6)) % 36;
      g.drawImage(this.cuadros[i], 0, 0, PW, PH);
    }
    const y = PH * (rep ? 0.13 : 0.39);
    caja(PW * 0.19, y, PW * 0.62, 44 * U, 'rgba(12,8,20,.91)', J.actual.eq.col);
    txt((rep ? 'REPETICIÓN' : 'DAÑO DEL TURNO') + ' · ' + Math.round(j.daño) + ' PV', PW / 2, y + 6 * U,
      { tam: 1.7, col: DEGRADADO.oro, alinea: 'centro' });
    txt(rep ? PULSA() + ' PARA OMITIR' : j.burla || ('A RIVALES ' + Math.round(j.rival) + ' · AL EQUIPO ' + Math.round(j.daño - j.rival)),
      PW / 2, y + 27 * U, { alinea: 'centro', col: '#ffffff' });
  }
};

function resultados() {
  const e = J.ganador;
  const centro = (texto, y, tam, col) => txt(texto, PW / 2, PH * y, { tam, col, alinea: 'centro', sombra: true });
  caja(PW * 0.11, PH * 0.06, PW * 0.78, PH * 0.85, 'rgba(12,8,20,.94)', e?.col || '#ddd');
  const titulo = !e ? '¡EMPATE!' : J.finSerie ? '¡GANAN LA SERIE!' : J.enParejas ? '¡GANA LA PAREJA ' + (e.bando + 1) + '!' : '¡GANAN LOS ' + e.nombre + '!';
  centro(titulo, 0.1, 2.5, DEGRADADO.oro);
  if (e) centro(J.enParejas ? nombrePareja(e.bando) : J.finSerie ? e.nombre : vivosDe(e).map(c => c.p.nombre).join(' · '), 0.21, 1, e.col);
  J.victorias.forEach((victorias, i) => {
    const n = J.victorias.length, columnas = n > 4 ? 3 : n;
    const fila = Math.floor(i / columnas), enFila = Math.min(columnas, n - fila * columnas);
    const x = PW * (0.13 + 0.74 * (i % columnas + 0.5) / enFila);
    const nombre = J.enParejas ? nombrePareja(i) : EQUIPOS[i].nombre;
    txt(nombre + ' ' + victorias, x, PH * (n > 4 ? 0.275 + fila * 0.055 : 0.3), { alinea: 'centro', col: EQUIPOS[i].col });
  });
  const premios = [['DAÑO RIVAL', 'rival'], ['BAJAS RIVALES', 'bajas'], ['MÁS TORPE · DAÑO PROPIO', 'propio'], ['DAÑO A COMPAÑEROS', 'amigo']];
  premios.forEach(([nombre, k], i) => {
    const c = J.cucs.reduce((a, b) => a.puntos[k] >= b.puntos[k] ? a : b);
    const y = PH * (0.41 + i * 0.085), n = Math.round(c.puntos[k]);
    txt(nombre, PW * 0.18, y, { col: '#c8c8e0' });
    txt(n ? c.p.nombre + ' · ' + n : '-', PW * 0.82, y, { alinea: 'der', col: n ? c.eq.col : '#888' });
  });
  if (J.t > 45) {
    const accion = J.finSerie ? 'NUEVA SERIE' : J.enSerie ? 'SIGUIENTE PARTIDA' : 'REVANCHA';
    centro({ teclado: 'ESPACIO ' + accion + ' · ESC MENÚ', mando: 'A ' + accion + ' · B MENÚ',
      tactil: 'DISPARA ' + accion + ' · SALTA MENÚ' }[Entrada.control], 0.81, 1, '#ffe066');
  }
}

const fondosMenu = {};
function fondoMenu(id) { if (!fondosMenu[id]) { fondosMenu[id] = new Image(); fondosMenu[id].src = `fondos/${id}.jpg`; } return fondosMenu[id]; }
function pintaFondoMenu(id, osc = 0.55) {
  const f = fondoMenu(id);
  g.fillStyle = '#0c0a14'; g.fillRect(0, 0, PW, PH);
  if (f.complete && f.naturalWidth) {
    const s = Math.max(PW / f.naturalWidth, PH / f.naturalHeight), w = f.naturalWidth * s, h = f.naturalHeight * s;
    g.imageSmoothingEnabled = true;
    g.drawImage(f, (PW - w) / 2 - Math.sin(J.frames / 400) * 30, (PH - h) / 2, w + 60, h);
  }
  g.fillStyle = `rgba(10,6,18,${osc})`; g.fillRect(0, 0, PW, PH);
}
const PULSA = () => ({ teclado: 'PULSA ESPACIO', mando: 'PULSA A', tactil: 'TOCA DISPARA' })[Entrada.control];

const LETRAS_GUSANO = [
  { color: ['#ffbd56', '#f37c40', '#903c31'], puntos: [[38,45],[28,49],[15,45],[9,34],[10,21],[18,12],[30,11],[39,17]] },
  { color: ['#c5ed76', '#75ac48', '#3d662e'], puntos: [[10,12],[10,27],[11,41],[21,49],[33,46],[39,34],[39,14]] },
  { color: ['#ffd477', '#ed9654', '#994d31'], puntos: [[38,45],[28,49],[15,45],[9,35],[10,22],[18,12],[31,11],[39,17]] },
  { color: ['#ffb3bb', '#ed657f', '#923452'], puntos: [[10,46],[21,51],[34,47],[39,39],[35,33],[17,28],[10,21],[15,13],[27,10],[39,15]] },
];

function letraGusano({ color: [luz, cuerpo, sombra], puntos }) {
  const lienzo = document.createElement('canvas');
  lienzo.width = 52; lienzo.height = 65;
  const ctx = lienzo.getContext('2d');
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const [cola, ...tramo] = puntos;
  const cabeza = tramo[tramo.length - 1];
  function curva(ancho, color, dy) {
    ctx.strokeStyle = color;
    ctx.lineWidth = ancho;
    ctx.beginPath();
    ctx.moveTo(cola[0], cola[1] + dy);
    for (let i = 0; i < tramo.length - 1; i++) {
      const [x, y] = tramo[i], [nx, ny] = tramo[i + 1];
      ctx.quadraticCurveTo(x, y + dy, (x + nx) / 2, (y + ny) / 2 + dy);
    }
    ctx.lineTo(cabeza[0], cabeza[1] + dy);
    ctx.stroke();
  }
  curva(16, '#100f19', 3);
  curva(15, '#292034', 0);
  curva(12, sombra, 0);
  curva(9, cuerpo, -1.3);
  curva(3, luz, -3.4);
  // Pequeños anillos en el lomo. La cara ocupa la punta de cada letra.
  ctx.strokeStyle = sombra;
  ctx.lineWidth = 1.4;
  for (let i = 0; i < tramo.length - 1; i++) {
    const [x, y] = tramo[i], [nx, ny] = tramo[i + 1];
    const mx = (x + nx) / 2, my = (y + ny) / 2, d = Math.hypot(nx - x, ny - y);
    const dx = (ny - y) / d * 4, dy = (x - nx) / d * 4;
    ctx.beginPath(); ctx.moveTo(mx - dx, my - dy); ctx.lineTo(mx + dx, my + dy); ctx.stroke();
  }
  const [x, y] = cabeza;
  ctx.fillStyle = '#292034'; ctx.beginPath(); ctx.arc(x, y, 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = cuerpo; ctx.beginPath(); ctx.arc(x, y, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff6db';
  ctx.fillRect(x - 4, y - 5, 4, 6); ctx.fillRect(x + 1, y - 5, 4, 6);
  ctx.fillStyle = '#211829';
  ctx.fillRect(x - 2, y - 4, 2, 4); ctx.fillRect(x + 3, y - 4, 2, 4);
  ctx.fillRect(x + 1, y + 3, 3, 1);
  return lienzo;
}

let portada = null, logoPortada = null;
const escalaPortada = () => Math.min(PW / 480, PH / 270);
function botonPortada() {
  const s = escalaPortada();
  return { x: PW / 2 - 62 * s, y: PH * 0.65, w: 124 * s, h: 26 * s };
}
function abreConfig() {
  J.pantalla = 'config'; J.filaCfg = 0; SONIDO.ok();
}
cv.addEventListener('pointerup', e => {
  if (J.pantalla !== 'titulo' || e.button !== 0 || !e.isPrimary) return;
  const rect = cv.getBoundingClientRect(), b = botonPortada();
  const x = (e.clientX - rect.left) / rect.width * PW, y = (e.clientY - rect.top) / rect.height * PH;
  if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) abreConfig();
});
function abreSonido() { J.pantalla = 'sonido'; J.filaSonido = 0; SONIDO.ok(); }
cv.addEventListener('pointerup', e => {
  if (e.button !== 0 || !e.isPrimary) return;
  const rect = cv.getBoundingClientRect(), x = (e.clientX - rect.left) / rect.width * PW, y = (e.clientY - rect.top) / rect.height * PH;
  const dentro = b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  // en el menú de sonido: tocar una fila la elige; tocar a la izquierda o a la derecha de la fila baja o sube
  if (J.pantalla === 'sonido') {
    const i = [0, 1, 2, 3, 4].find(k => dentro({ x: PW * 0.2, y: ySonido(k) - 5 * U, w: PW * 0.6, h: 18 * U }));
    if (i === undefined) return;
    if (i === 4) { cierraSonido(); return; }
    J.filaSonido = i; cambiaOpcionSonido(i, x < PW / 2 ? -1 : 1);
  }
});
function pasoTitulo() {
  if (Entrada.pulsa('aceptar')) abreConfig();
}
// el menú de sonido, desde NUEVA PARTIDA: las mismas cuatro opciones que en la pausa y VOLVER
function cierraSonido() { J.pantalla = 'config'; J.filaCfg = 6; SONIDO.menu(); }
const ySonido = i => PH * 0.3 + i * PH * 0.1 + (i === 4 ? PH * 0.03 : 0);
function pasoSonido() {
  const n = 5;
  if (Entrada.pulsa('arr')) { J.filaSonido = (J.filaSonido + n - 1) % n; SONIDO.menu(); }
  if (Entrada.pulsa('aba')) { J.filaSonido = (J.filaSonido + 1) % n; SONIDO.menu(); }
  const d = Entrada.pulsa('izq') ? -1 : Entrada.pulsa('der') ? 1 : 0;
  if (d && J.filaSonido < 4) cambiaOpcionSonido(J.filaSonido, d);
  if (Entrada.pulsa('volver') || ((Entrada.pulsa('aceptar') || Entrada.pulsa('fuego')) && J.filaSonido === 4)) cierraSonido();
}
function dibujaSonido() {
  pintaFondoMenu('localito', 0.62);
  txt('SONIDO', PW / 2, PH * 0.1, { tam: 3, col: DEGRADADO.oro, alinea: 'centro', sombra: true });
  for (let i = 0; i < 5; i++) {
    const y = ySonido(i), sel = J.filaSonido === i;
    if (sel) { g.fillStyle = 'rgba(255,210,63,.15)'; g.fillRect(PW * 0.27, y - 5 * U, PW * 0.46, 18 * U); }
    if (i === 4) txt('VOLVER', PW / 2, y, { tam: 1.4, col: sel ? '#ffe066' : '#c8c8e0', alinea: 'centro' });
    else dibujaFilaSonido(i, y, sel);
  }
  txt({ teclado: 'ARRIBA Y ABAJO ELEGIR · IZQUIERDA Y DERECHA CAMBIAR · ESC VOLVER', mando: 'CRUCETA ELEGIR Y CAMBIAR · B VOLVER', tactil: 'TOCA A LA IZQUIERDA PARA BAJAR Y A LA DERECHA PARA SUBIR' }[Entrada.control], PW / 2, PH - 16 * U, { col: '#a0a0c8', alinea: 'centro' });
}
function dibujaTitulo() {
  pintaFondoMenu('localito', 0.23);
  const fondo = g.createLinearGradient(0, 0, 0, PH);
  fondo.addColorStop(0, 'rgba(27,20,45,.85)');
  fondo.addColorStop(0.55, 'rgba(67,36,48,.58)');
  fondo.addColorStop(1, '#161e21');
  g.fillStyle = fondo; g.fillRect(0, 0, PW, PH);

  const s = escalaPortada();
  const relieve = [0, -7, -6, -2, 3, 7, 9, 9, 7, 3, -2, -6, -7, 0];
  const suelo = x => PH * 0.92 + relieve[Math.min(relieve.length - 1, Math.floor(x / PW * relieve.length))] * s;
  for (let i = 0; i < relieve.length; i++) {
    const x = PW * i / relieve.length, w = Math.ceil(PW / relieve.length), y = suelo(x + w * 0.25);
    g.fillStyle = '#392b31'; g.fillRect(Math.floor(x), y, w + 1, PH - y);
    g.fillStyle = '#70914d'; g.fillRect(Math.floor(x), y, w + 1, 4 * s);
    g.fillStyle = '#43513a'; g.fillRect(Math.floor(x), y + 4 * s, w + 1, 3 * s);
  }

  if (!portada) portada = baraja(DISPONIBLES).slice(0, 6);
  portada.forEach((p, i) => {
    const img = hoja(p.id), d = SPR.personajes[p.id];
    if (!img.complete || !img.naturalWidth) return;
    const izquierda = i < 3, dir = izquierda ? 1 : -1;
    const x = PW / 2 + (54 + (i % 3) * 45) * s * -dir;
    const z = s * (0.27 + (i % 3) * 0.035);
    const c = { id: p.id, estado: 'suelo', vx: 0, vida: 100, angulo: 0, andando: false };
    g.save();
    g.translate(x, suelo(x) + Math.sin(J.frames / 16 + i) * 1.5 * s);
    g.scale(dir * z, z);
    g.imageSmoothingEnabled = false;
    dibujaGusano(c, img, d, 'quieto' + (Math.floor(J.frames / 11 + i * 2) % 6));
    g.restore();
  });

  if (!logoPortada) logoPortada = LETRAS_GUSANO.map(letraGusano);
  const zoom = 1.53 * s, avance = 53 * zoom, ancho = logoPortada.length * avance;
  g.imageSmoothingEnabled = false;
  logoPortada.forEach((letra, i) => {
    const y = PH * 0.145 + Math.round(Math.sin(J.frames / 30 + i * 0.83) * 2) * s;
    g.drawImage(letra, Math.round((PW - ancho) / 2 + i * avance), Math.round(y), letra.width * zoom, letra.height * zoom);
  });
  const tam = s / U;
  txt('LA GUERRA DEL LOCALITO', PW / 2, PH * 0.553, { tam: 1.3 * tam, col: '#fff2cd', alinea: 'centro', sombra: true });

  const b = botonPortada();
  g.fillStyle = '#251921'; g.fillRect(b.x - 2 * s, b.y - 2 * s, b.w + 4 * s, b.h + 7 * s);
  g.fillStyle = '#ffd36e'; g.fillRect(b.x, b.y, b.w, b.h);
  g.fillStyle = '#ffe4a0'; g.fillRect(b.x, b.y, b.w, 2 * s);
  g.fillStyle = '#cf8740'; g.fillRect(b.x, b.y + b.h - 3 * s, b.w, 3 * s);
  txt('JUGAR', PW / 2, b.y + 6 * s, { tam: 2 * tam, col: '#291d28', borde: null, alinea: 'centro' });
  if (Entrada.control !== 'tactil') {
    txt(PULSA(), PW / 2, b.y + b.h + 10 * s, { tam, col: '#f5dcad', alinea: 'centro', sombra: true });
  }
}

function pasoConfig() {
  const filas = FILA_JUGAR + 1;
  if (Entrada.pulsa('arr')) { J.filaCfg = (J.filaCfg + filas - 1) % filas; SONIDO.menu(); }
  if (Entrada.pulsa('aba')) { J.filaCfg = (J.filaCfg + 1) % filas; SONIDO.menu(); }
  const d = Entrada.pulsa('izq') ? -1 : Entrada.pulsa('der') ? 1 : 0;
  if (d) {
    SONIDO.menu();
    if (J.filaCfg === 0) {
      // La opción siguiente a seis equipos es el enfrentamiento por parejas.
      const formatos = EQUIPOS.length - 1;
      const actual = J.parejas ? formatos : J.mejorDeTres ? 0 : J.nEquipos - 2;
      const formato = J.mejorDeTres ? (J.parejas ? 0 : formatos) : (actual + d + formatos + 1) % (formatos + 1);
      J.parejas = formato === formatos;
      if (!J.parejas && !J.mejorDeTres) J.nEquipos = formato + 2;
    }
    if (J.filaCfg === 1) J.modo = (J.modo + 1) % 2;
    if (J.filaCfg === 2) {
      const i = ORDEN_MODOS.indexOf(J.modoJuego);
      J.modoJuego = ORDEN_MODOS[(i + d + ORDEN_MODOS.length) % ORDEN_MODOS.length];
    }
    if (J.filaCfg === 3) J.escenario = (J.escenario + d + ESCENARIOS.length + 1) % (ESCENARIOS.length + 1);
    if (J.filaCfg === 4) J.mejorDeTres = !J.mejorDeTres;
    if (J.filaCfg === 5) { J.gusano = !J.gusano; try { localStorage.setItem('cucs_gusano', J.gusano ? '1' : ''); } catch (e) {} }
  }
  // SONIDO abre su menú (con aceptar o con las flechas de los lados)
  if (J.filaCfg === 6 && (d || Entrada.pulsa('fuego') || Entrada.pulsa('aceptar'))) { abreSonido(); return; }
  if (J.filaCfg === 3 && Entrada.pulsa('armas')) J.escenario = ESCENARIOS.length;
  if (d || Entrada.pulsa('armas')) guardaConfig();
  if (Entrada.pulsa('volver') && !Entrada.pulsa('aceptar')) { J.pantalla = 'titulo'; SONIDO.menu(); return; }
  if (Entrada.pulsa('fuego') || (Entrada.pulsa('aceptar') && !Entrada.pulsa('salto')) || (Entrada.pulsa('salto') && Entrada.control === 'teclado')) {
    if (J.filaCfg < FILA_JUGAR) { J.filaCfg = FILA_JUGAR; SONIDO.menu(); return; }
    SONIDO.ok();
    if (J.modo === 0) repartir();
    else { J.draft = { equipos: Array.from({ length: equiposPartida() }, () => []), turno: 0, sel: 0, ronda: 0 }; J.pantalla = 'elegir'; }
  }
}
// Equipos al azar. Si no hay personajes para todos, se repiten, pero nunca dos iguales en el mismo equipo
function repartoAlAzar(n) {
  const eqs = Array.from({ length: n }, () => []);
  const bolsa = [];   // varias barajas seguidas: primero salen todos una vez y luego se repiten
  while (bolsa.length < n * CUCS_POR_EQUIPO + DISPONIBLES.length) bolsa.push(...baraja(DISPONIBLES));
  for (let k = 0; k < CUCS_POR_EQUIPO; k++) for (const eq of eqs) eq.push(bolsa.splice(bolsa.findIndex(p => !eq.includes(p)), 1)[0]);
  return eqs;
}
function repartir() {
  J.azar = repartoAlAzar(equiposPartida());
  J.pantalla = 'azar'; J.t = 0;
}
function dibujaConfig() {
  pintaFondoMenu(J.escenario < ESCENARIOS.length ? ESCENARIOS[J.escenario].id : 'penyarronya', 0.62);
  txt('NUEVA PARTIDA', PW / 2, PH * 0.07, { tam: 3, col: DEGRADADO.oro, alinea: 'centro', sombra: true });
  const filas = [['EQUIPOS', J.parejas ? 'POR PAREJAS · 2 CONTRA 2' : `${equiposPartida()} EQUIPOS`], ['EQUIPOS HECHOS', OPC_MODO[J.modo]], ['MODO DE JUEGO', MODOS_JUEGO[J.modoJuego]], ['ESCENARIO', nombreEsc(J.escenario)], ['PUNTUACIÓN', J.mejorDeTres ? 'AL MEJOR DE TRES' : 'CONTINUA'], ['CUERPOS', J.gusano ? 'GUSANOS' : 'PERSONAS'], ['SONIDO', 'AJUSTAR'], ['', '¡A JUGAR!']];
  const ult = filas.length - 1;
  filas.forEach(([a, b], i) => {
    // la partida arriba, los ajustes (cuerpos y sonido) en un bloque aparte y ¡A JUGAR! abajo
    const y = PH * 0.17 + i * PH * 0.066 + (i > 2 ? PH * 0.045 : 0) + (i > 4 ? PH * 0.035 : 0) + (i === ult ? PH * 0.035 : 0), sel = J.filaCfg === i;
    if (i === 5) { g.fillStyle = 'rgba(200,200,224,.25)'; g.fillRect(PW * 0.22, y - PH * 0.028, PW * 0.56, Math.max(1, U / 2)); }
    if (sel) { g.fillStyle = 'rgba(255,210,63,.15)'; g.fillRect(PW * 0.2, y - 5 * U, PW * 0.6, (i === ult ? 26 : 18) * U); }
    if (a) txt(a, PW * 0.22, y, { tam: 1.2, col: sel ? '#ffffff' : '#9a9aba' });
    txt(i < ult ? `◀ ${b} ▶` : b, i < ult ? PW * 0.78 : PW / 2, y, { tam: i < ult ? 1.2 : 2.5, col: sel ? (i < ult ? '#ffe066' : DEGRADADO.fuego) : '#c8c8e0', alinea: i < ult ? 'der' : 'centro', sombra: i === ult });
    if (i === 3 && sel) txt({teclado:'TAB AL AZAR', mando:'X AL AZAR', tactil:'ARMAS AL AZAR'}[Entrada.control], PW * 0.19, y, { alinea: 'der', col: '#ffe066' });
    if (i === 2) txt(AYUDA_MODO[J.modoJuego], PW * 0.78, y + PH * 0.054, { col: '#9a9aba', alinea: 'der' });
  });
  txt({ teclado: 'FLECHAS ELEGIR · ESPACIO ACEPTAR · ESC VOLVER', mando: 'CRUCETA ELEGIR · A ACEPTAR · B VOLVER', tactil: 'FLECHAS ELEGIR · DISPARA ACEPTAR · SALTA VOLVER' }[Entrada.control], PW / 2, PH - 16 * U, { col: '#a0a0c8', alinea: 'centro' });
}

function pasoAzar() {
  J.t++;
  if (Entrada.pulsa('arr') || Entrada.pulsa('aba')) { repartir(); SONIDO.especial(); }
  if (Entrada.pulsa('volver') && !Entrada.pulsa('aceptar')) { J.pantalla = 'config'; return; }
  if ((Entrada.pulsa('fuego') || (Entrada.pulsa('aceptar') && !Entrada.pulsa('salto'))) && J.t > 20) empiezaPartida(J.azar);
}
function dibujaEquipos(equipos, titulo, resaltado = -1) {
  txt(titulo, PW / 2, PH * 0.06, { tam: 3, col: DEGRADADO.oro, alinea: 'centro', sombra: true });
  const n = equipos.length, w = Math.min(110 * U, (PW - 20 * U) / n);
  equipos.forEach((lista, i) => {
    const e = EQUIPOS[i], x = PW / 2 + (i - (n - 1) / 2) * w;
    caja(x - w / 2 + 3 * U, PH * 0.17, w - 6 * U, PH * 0.66, i === resaltado ? 'rgba(40,30,60,.92)' : 'rgba(12,8,20,.8)', e.col);
    txt(J.parejas ? e.nombre + ' · P' + (i % 2 + 1) : e.nombre, x, PH * 0.17 + 6 * U, { tam: 1.5, col: e.col, alinea: 'centro' });
    lista.forEach((p, k) => {
      const cara = caraCanvas(p.id, 'ficha');
      const h = PH * 0.11, s = h / cara.height, y = PH * 0.17 + 24 * U + k * (h + 6 * U);
      g.imageSmoothingEnabled = false;
      g.drawImage(cara, x - w / 2 + 10 * U, y, cara.width * s, h);
      const sitio = w - 22 * U - cara.width * s, tam = anchoTxt(p.nombre) > sitio ? sitio / anchoTxt(p.nombre) : 1;
      txt(p.nombre, x - w / 2 + 14 * U + cara.width * s, y + h / 2 - 4 * U * tam, { col: '#ffffff', tam });
    });
  });
}
function dibujaAzar() {
  pintaFondoMenu('suay', 0.65);
  dibujaEquipos(J.azar, 'EQUIPOS AL AZAR');
  txt({ teclado: 'ESPACIO ¡A JUGAR! · ARRIBA REPARTIR OTRA VEZ · ESC VOLVER', mando: 'A ¡A JUGAR! · ARRIBA REPARTIR OTRA VEZ · B VOLVER', tactil: 'DISPARA ¡A JUGAR! · ARRIBA REPARTIR OTRA VEZ' }[Entrada.control], PW / 2, PH - 16 * U, { col: '#ffe066', alinea: 'centro' });
}

function pasoElegir() {
  const D = J.draft, COLS = 6, n = DISPONIBLES.length;
  // cogido = no se puede elegir: ya está en este equipo, o lo tiene otro y aún quedan libres
  const libres = DISPONIBLES.filter(p => !D.equipos.some(l => l.includes(p))).length;
  const cogido = p => D.equipos[D.turno].includes(p) || (libres > 0 && D.equipos.some(l => l.includes(p)));
  const mueve = d => { let s = D.sel; for (let k = 0; k < n; k++) { s = (s + d + n) % n; if (!cogido(DISPONIBLES[s])) break; } D.sel = s; SONIDO.menu(); };
  if (Entrada.pulsa('izq')) mueve(-1);
  if (Entrada.pulsa('der')) mueve(1);
  if (Entrada.pulsa('arr')) { D.sel = (D.sel - COLS + n * 3) % n; if (cogido(DISPONIBLES[D.sel])) mueve(-1); }
  if (Entrada.pulsa('aba')) { D.sel = (D.sel + COLS) % n; if (cogido(DISPONIBLES[D.sel])) mueve(1); }
  if (Entrada.pulsa('volver') && !Entrada.pulsa('aceptar')) {
    // deshacer la última elección
    const hechas = D.equipos.reduce((s, l) => s + l.length, 0);
    if (!hechas) { J.pantalla = 'config'; return; }
    D.turno = (D.turno - 1 + D.equipos.length) % D.equipos.length; D.equipos[D.turno].pop(); SONIDO.menu(); return;
  }
  if (Entrada.pulsa('fuego') || (Entrada.pulsa('aceptar') && !Entrada.pulsa('salto'))) {
    const p = DISPONIBLES[D.sel];
    if (cogido(p)) return;
    D.equipos[D.turno].push(p); SONIDO.ok();
    D.turno = (D.turno + 1) % D.equipos.length;
    if (D.equipos.every(l => l.length >= CUCS_POR_EQUIPO)) { empiezaPartida(D.equipos); return; }
    const quedan = DISPONIBLES.filter(q => !D.equipos.some(l => l.includes(q))).length;
    const ocupado = q => D.equipos[D.turno].includes(q) || (quedan > 0 && D.equipos.some(l => l.includes(q)));
    if (ocupado(DISPONIBLES[D.sel])) { let s = D.sel; for (let k = 0; k < n; k++) { s = (s + 1) % n; if (!ocupado(DISPONIBLES[s])) break; } D.sel = s; }
  }
}
function dibujaElegir() {
  pintaFondoMenu('jo', 0.68);
  const D = J.draft, e = EQUIPOS[D.turno], COLS = 6, n = DISPONIBLES.length;
  const ronda = Math.min(CUCS_POR_EQUIPO, Math.floor(D.equipos.reduce((s, l) => s + l.length, 0) / D.equipos.length) + 1);
  txt(`ELIGEN LOS ${e.nombre}`, PW / 2, PH * 0.04, { tam: 3, col: e.col, alinea: 'centro', sombra: true });
  txt(`RONDA ${ronda} DE ${CUCS_POR_EQUIPO}`, PW / 2, PH * 0.04 + 30 * U, { col: '#d8d8f0', alinea: 'centro' });
  // rejilla de caras
  const cw = Math.min(46 * U, PW * 0.5 / COLS), chh = cw * 1.3, gx = PW / 2 - COLS * cw / 2, gy = PH * 0.2;
  DISPONIBLES.forEach((p, i) => {
    const x = gx + (i % COLS) * cw, y = gy + Math.floor(i / COLS) * chh, cogido = D.equipos.findIndex(l => l.includes(p));
    g.fillStyle = cogido >= 0 ? EQUIPOS[cogido].osc : 'rgba(30,24,50,.9)'; g.fillRect(x + U, y + U, cw - 2 * U, chh - 2 * U);
    const cara = caraCanvas(p.id, 'retrato'), s = Math.min((cw - 6 * U) / cara.width, (chh - 6 * U) / cara.height);
    g.globalAlpha = cogido >= 0 ? 0.35 : 1; g.imageSmoothingEnabled = false;
    g.drawImage(cara, x + cw / 2 - cara.width * s / 2, y + chh - 3 * U - cara.height * s, cara.width * s, cara.height * s); g.globalAlpha = 1;
    if (i === D.sel) { g.strokeStyle = e.col; g.lineWidth = 2 * U; g.strokeRect(x + U, y + U, cw - 2 * U, chh - 2 * U); }
  });
  const p = DISPONIBLES[D.sel];
  txt(p.nombre, PW / 2, gy + Math.ceil(n / COLS) * chh + 6 * U, { tam: 2, col: '#ffffff', alinea: 'centro', sombra: true });
  txt(p.apodo, PW / 2, gy + Math.ceil(n / COLS) * chh + 26 * U, { col: '#ffe066', alinea: 'centro' });
  // equipos a los lados
  D.equipos.forEach((lista, i) => {
    const izq = i % 2 === 0, x = izq ? 8 * U : PW - 8 * U, y0 = PH * 0.16 + Math.floor(i / 2) * PH * (D.equipos.length > 4 ? 0.25 : 0.36);
    txt(J.parejas ? EQUIPOS[i].nombre + ' · P' + (i % 2 + 1) : EQUIPOS[i].nombre, x, y0, { tam: 1.5, col: EQUIPOS[i].col, alinea: izq ? 'izq' : 'der' });
    lista.forEach((q, k) => {
      const cara = caraCanvas(q.id, 'juego'), h = PH * 0.06, s = h / cara.height;
      const cx = izq ? x + k * (cara.width * s + 3 * U) : x - (k + 1) * (cara.width * s + 3 * U);
      g.drawImage(cara, cx, y0 + 16 * U, cara.width * s, h);
    });
  });
  txt({ teclado: 'FLECHAS ELEGIR · ESPACIO COGER · ESC DESHACER', mando: 'CRUCETA ELEGIR · A COGER · B DESHACER', tactil: 'FLECHAS ELEGIR · DISPARA COGER · SALTA DESHACER' }[Entrada.control], PW / 2, PH - 16 * U, { col: '#a0a0c8', alinea: 'centro' });
}

function pasoFin() {
  J.t++;
  for (const c of J.cucs) fisicaCuc(c);
  pasoParticulas(); pasoCamara();
  if (J.t > 45 && Entrada.pulsa('fuego')) empiezaPartida(J.plantillas, !J.finSerie);
  else if (J.t > 45 && Entrada.pulsa('volver')) { J.pantalla = 'titulo'; Musica.toca('titulo'); }
}
function dibujaFin() {
  dibujaPartida();
  resultados();
}

// ---------------------------------------------------------------------
//  Bucle
// ---------------------------------------------------------------------
function paso() {
  Entrada.actualiza();
  J.frames++;
  if (Entrada.pulsa('musica')) Musica.alterna();
  if (['titulo', 'sonido', 'config', 'elegir', 'azar'].includes(J.pantalla)) Musica.toca('titulo');
  switch (J.pantalla) {
    case 'titulo': pasoTitulo(); break;
    case 'sonido': pasoSonido(); break;
    case 'config': pasoConfig(); break;
    case 'azar': pasoAzar(); break;
    case 'elegir': pasoElegir(); break;
    case 'partida': pasoPartida(); break;
    case 'fin': pasoFin(); break;
  }
  teclasToque.clear();
}
function dibuja() {
  cv.classList.toggle('portada-cucs', J.pantalla === 'titulo');
  g.imageSmoothingEnabled = false;
  switch (J.pantalla) {
    case 'titulo': dibujaTitulo(); break;
    case 'sonido': dibujaSonido(); break;
    case 'config': dibujaConfig(); break;
    case 'azar': dibujaAzar(); break;
    case 'elegir': dibujaElegir(); break;
    case 'partida':
      if (!J.pausa && RepeticionCercana.muestra()) break;
      if (!J.pausa && J.fase === 'resumen') {
        if (J.faseT >= Video.duracion()) dibujaPartida();
        Video.muestra();
        break;
      }
      dibujaPartida();
      if (!J.pausa && J.jugada && !J.menuArmas && !J.jugada.cerrada) Video.graba();
      break;
    case 'fin': dibujaFin(); break;
  }
  dibujaCita();
  if (window.__error) { g.fillStyle = '#000'; g.fillRect(0, 0, PW, 30 * U); txt(window.__error.slice(0, 90), 6 * U, 8 * U, { col: '#ff6060' }); }
}
let ultimo = performance.now(), acumulado = 0;
function bucle(t) {
  acumulado += Math.min(100, t - ultimo); ultimo = t;
  let n = 0;
  while (acumulado >= 1000 / 60 && n < 4) { paso(); acumulado -= 1000 / 60; n++; }
  dibuja();
  requestAnimationFrame(bucle);
}
addEventListener('error', e => { window.__error = String(e.message) + ' ' + (e.lineno || ''); });

if (PARAMS.has('plantilla')) Terreno.plantillaPrueba = PARAMS.get('plantilla');
// las pruebas esperan a que estén cargadas las imágenes (para los objetos gigantes del escenario)
const arranquePrueba = () => {
// Modos de prueba: ?demo=partida&equipos=2 · ?demo=elegir · ?pasos=N (simula N pasos antes de dibujar)
if (PARAMS.has('modo')) J.modoJuego = +PARAMS.get('modo');
if (PARAMS.has('gusano')) J.gusano = PARAMS.get('gusano') !== '0';
if (PARAMS.get('demo') === 'partida') {
  const n = +(PARAMS.get('equipos') || 2); J.nEquipos = n; J.escenario = +(PARAMS.get('fondo') || 0);
  empiezaPartida(repartoAlAzar(n));
} else if (PARAMS.get('demo') === 'elegir') { J.nEquipos = 3; J.draft = { equipos: [[DISPONIBLES[0]], [DISPONIBLES[3]], []], turno: 2, sel: 5 }; J.pantalla = 'elegir'; }
else if (PARAMS.get('demo') === 'config') J.pantalla = 'config';
else if (PARAMS.get('demo') === 'azar') { J.nEquipos = 4; repartir(); }
if (PARAMS.has('zoom') && !PARAMS.has('camx')) J.zoomPrueba = +PARAMS.get('zoom');
if (PARAMS.has('camx')) { J.cam.x = +PARAMS.get('camx'); J.cam.y = +PARAMS.get('camy'); J.cam.z = +(PARAMS.get('zoom') || 1); J.manual = 1e9; }
if (PARAMS.has('pasos')) for (let i = 0; i < +PARAMS.get('pasos'); i++) { paso(); if (PARAMS.get('prueba')) Prueba.paso(i); }
if (PARAMS.has('debug')) {
  const pre = document.createElement('pre'); pre.id = 'debug';
  pre.textContent = JSON.stringify({ error: window.__error || null, extra: J.registro || null, pantalla: J.pantalla, fase: J.fase, faseT: J.faseT, turnos: J.turnos, etapa: J.etapa, especiales: J.especialesListos, porDesbloquear: (J.desbloqueo || []).slice(0, 6), actual: J.actual && J.actual.id,
    cucs: J.cucs.map(c => [c.id, c.estado, Math.round(c.x), Math.round(c.y), c.vida, +c.vx.toFixed(2), +c.vy.toFixed(2)]),
    obj: J.obj.map(o => [o.tipo, !!o.activo, Math.round(o.x), Math.round(o.y), !!o.suelo, +(o.vx || 0).toFixed(2), +(o.vy || 0).toFixed(2)]) });
  document.body.appendChild(pre);
  // los errores al dibujar llegan después: se añaden al final
  setTimeout(() => { if (window.__error) pre.textContent = pre.textContent.replace('"error":null', '"error":' + JSON.stringify(window.__error)); }, 300);
}
};
if (PARAMS.has('demo')) Promise.all(Object.values(IMG_ARMA).map(im => im.complete ? 1 : new Promise(ok => { im.addEventListener('load', ok); im.addEventListener('error', ok); }))).then(() => { try { arranquePrueba(); } catch (e) { const pre = document.createElement('pre'); pre.id = 'debug'; pre.textContent = JSON.stringify({ error: e.message + ' ' + e.stack }); document.body.appendChild(pre); } requestAnimationFrame(bucle); });
else { arranquePrueba(); requestAnimationFrame(bucle); }
