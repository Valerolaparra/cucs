'use strict';
// =====================================================================
//  TERRENO: la isla de cada partida. Se genera al azar con ruido, se pinta
//  con la textura del escenario y las explosiones le abren agujeros.
//  mascara[y * MW + x] = 1 si hay tierra.
// =====================================================================

let MW = 2800, MH = 1400;            // tamaño del mundo en unidades (1 unidad = 1 píxel de la isla); cambia en cada partida
const MW_BASE = 2800, MH_BASE = 1400, AGUA_BASE = MH_BASE - 120;   // el mapa se diseña a este tamaño y luego se amplía o se encoge
let AGUA_Y = MH - 120;               // nivel del agua

const ESCENARIOS = [
  // tema: ciudad, parque, desierto o monte (decide el suelo y los objetos que salen)
  { id: 'localito', nombre: 'EL LOCALITO', tema: 'ciudad', cielo: ['#26314f', '#6a7fae'], agua: ['#1d4b63', '#2c7391'],
    capas: { borde: ['#e6e2d6', '#bdb7aa'], cesped: ['#8e8e94', '#76767c', '#a2a2a8'], tierra: ['#6e5a50', '#86705f', '#4e3e38'], piedra: ['#a0583e', '#b8694a'], raya: '#5a4c46' }, losas: true },
  { id: 'suay', nombre: 'EL SUAY', tema: 'ciudad', cielo: ['#3d6fb0', '#a7d0ef'], agua: ['#1b5a6e', '#2f8aa3'],
    capas: { borde: ['#dcd8d0', '#b8b2a8'], cesped: ['#9a9aa0', '#86868c', '#acacb2'], tierra: ['#94503a', '#a85e44', '#7a3e2c'], piedra: ['#b4583c', '#c86a4a'], raya: '#cfc6b8' }, losas: true },
  { id: 'penyarronya', nombre: 'PEÑARRONYA', tema: 'parque', cielo: ['#3a5f9a', '#b9d6ee'], agua: ['#1a4d5e', '#2a7489'],
    capas: { borde: ['#8fbf4a', '#6e9c34'], cesped: ['#3f6e2a', '#335a22', '#4f8434'], tierra: ['#7d756c', '#918980', '#68615a'], piedra: ['#b0a89c', '#cdc6ba'], raya: '#4e4740' } },
  { id: 'jo', nombre: 'JO BAR', tema: 'desierto', cielo: ['#c76b3a', '#f2c27a'], agua: ['#24566a', '#3a8aa0'],
    capas: { borde: ['#f8e6b0', '#eed496'], cesped: ['#ead08c', '#dcbc74', '#f4dca0'], tierra: ['#d49c5c', '#e2ae6c', '#ba844c'], piedra: ['#e8c08a', '#f4d4a0'], raya: '#9a6234' }, estratos: true },
  { id: 'cuerna', nombre: 'CUERNA', tema: 'monte', sinEspejo: true,   // el fondo lleva el cartel de la casa: no se puede voltear
    cielo: ['#5c96d6', '#c4e2f4'], agua: ['#1d5a70', '#2f8aa3'],
    capas: { borde: ['#9be064', '#78c04a'], cesped: ['#4e9a3a', '#3e7e2e', '#62b04a'], tierra: ['#6a6058', '#80766c', '#524a44'], piedra: ['#9a948c', '#b8b2aa'], raya: '#3e3832' } },
];

const MAPAS_CON_ALTURAS = {
  dosniveles: { nombre: 'DOS ALTURAS', filas: [440, 900] },
  tresniveles: { nombre: 'TRES ALTURAS', filas: [260, 570, 900] },
  islasConPuentes: { nombre: 'ISLAS CON PUENTES', filas: [260, 565, 910] },
  recinto: { nombre: 'RECINTO AMURALLADO', filas: [345, 665, 1000] },
  patios: { nombre: 'PATIOS ESCALONADOS', filas: [310, 635, 970] },
};

function relievePorAlturas(tipo, azar) {
  const alturas = MAPAS_CON_ALTURAS[tipo].filas;
  if (tipo === 'recinto' || tipo === 'patios') {
    const espejo = azar() < 0.5;
    const anchos = tipo === 'recinto'
      ? [[[0.05, 0.34], [0.46, 0.95]], [[0.05, 0.55], [0.69, 0.95]], [[0.05, 0.95]]]
      : [[[0.08, 0.33], [0.49, 0.69], [0.82, 0.95]], [[0.06, 0.29], [0.39, 0.74], [0.88, 0.95]], [[0.05, 0.95]]];
    const muros = [0, 1].map(i => {
      const ancho = 115 + azar() * 65, borde = MW_BASE * 0.038;
      const x0 = i ? MW_BASE - borde - ancho : borde;
      return {
        x0, x1: x0 + ancho,
        arriba: alturas[0] - 200 - azar() * 70,
        abajo: AGUA_BASE + 40,
      };
    });
    const bloques = alturas.flatMap((y, nivel) => anchos[nivel].map(([a, b]) => {
      const inferior = nivel === alturas.length - 1;
      const arriba = y + (azar() - 0.5) * 32;
      return {
        x0: (espejo ? 1 - b : a) * MW_BASE,
        x1: (espejo ? 1 - a : b) * MW_BASE,
        arriba,
        abajo: inferior ? AGUA_BASE + 40 : arriba + 46 + azar() * 15,
      };
    }));
    return { plataformas: [], puentes: [], alturas, bloques: [...muros, ...bloques] };
  }
  const islas = tipo === 'islasConPuentes';
  const puentes = [];
  const plataformas = alturas.flatMap((y, nivel) => {
    const inferior = nivel === alturas.length - 1;
    const ancha = !islas && inferior;
    // Las filas se escalonan y las islas varían de posición según la semilla.
    const centros = ancha ? [0.5] : nivel % 2 ? [0.28, 0.72] : [0.2, 0.5, 0.8];
    const fila = centros.map(centro => ({
      x: (centro + (azar() - 0.5) * 0.045) * MW_BASE,
      y: y + (azar() - 0.5) * 26,
      radio: ancha ? MW_BASE * 0.44 : (centros.length === 2 ? 300 : 220) + azar() * 40,
      fondo: ancha ? 470 : 78 + azar() * 35,
    }));
    if (islas) {
      // Queda al menos un hueco abierto. Los extremos de cada puente descansan dentro de la isla.
      const i = fila.length === 3 && azar() > 0.5 ? 1 : 0;
      const a = fila[i], b = fila[i + 1];
      puentes.push({ x0: a.x + a.radio * 0.72, x1: b.x - b.radio * 0.72,
        y0: a.y + 5, y1: b.y + 5, g: 25, arco: 42, tramos: 2 });
    }
    return fila;
  });
  return { plataformas, puentes, alturas };
}

const Terreno = {
  mascara: new Uint8Array(MW * MH),
  lienzo: null, g: null, esc: null, fondo: null,

  solido(x, y) {
    x |= 0; y |= 0;
    if (x < 0 || x >= MW || y < 0) return false;
    if (y >= MH) return true;
    return this.mascara[y * MW + x] === 1;
  },
  // ¿hay tierra en algún punto del círculo?
  chocaCirculo(x, y, r) {
    for (let a = 0; a < 8; a++) if (this.solido(x + Math.cos(a * Math.PI / 4) * r, y + Math.sin(a * Math.PI / 4) * r)) return true;
    return this.solido(x, y);
  },
  // dirección hacia fuera de la tierra en (x, y): para los rebotes
  normal(x, y, r = 6) {
    let nx = 0, ny = 0;
    for (let a = 0; a < 16; a++) {
      const c = Math.cos(a * Math.PI / 8), s = Math.sin(a * Math.PI / 8);
      if (this.solido(x + c * r, y + s * r)) { nx -= c; ny -= s; }
    }
    const l = Math.hypot(nx, ny) || 1;
    return [nx / l, ny / l];
  },

  // tamaño del mapa: 1 es el de siempre, 0.5 la mitad y 1.5 vez y media
  tamaño(s) {
    this.escala = s;
    MW = Math.round(MW_BASE * s / 4) * 4; MH = Math.round(MH_BASE * s / 4) * 4; AGUA_Y = MH - 120;
    if (this.mascara.length !== MW * MH) this.mascara = new Uint8Array(MW * MH);
  },

  genera(esc, semilla, { evitar = null, reserva = false } = {}) {
    this.esc = esc;
    const R = semillaAzar(semilla);
    // se diseña a tamaño base y al final se escala: guardo el tamaño de verdad y pongo el base mientras tanto
    const escala = this.escala || 1, MWr = MW, MHr = MH, AGr = AGUA_Y;
    MW = MW_BASE; MH = MH_BASE; AGUA_Y = AGUA_BASE;
    const tabla = new Float32Array(512 * 512).map(() => R());
    const ruido = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const v = (i, j) => tabla[((j & 511) << 9) | (i & 511)];
      return lerp(lerp(v(xi, yi), v(xi + 1, yi), sx), lerp(v(xi, yi + 1), v(xi + 1, yi + 1), sx), sy);
    };
    const fbm = (x, y, oct = 4) => { let s = 0, a = 0.5, f = 1; for (let o = 0; o < oct; o++) { s += a * ruido(x * f, y * f); a *= 0.5; f *= 2.03; } return s; };
    // cada partida tiene una forma distinta
    // ('gigante' sigue existiendo para probar con ?plantilla=gigante, pero no sale: se ve demasiado pixelado)
    // las orgánicas (masas con salientes, huecos y brazos, como en los juegos de artillería clásicos) son las que más salen
    const ORGANICAS = ['continente', 'dosislas', 'cueva', 'archipielago'];
    const PLANTILLAS = [...ORGANICAS, ...ORGANICAS, ...ORGANICAS, 'islas', 'montaña', 'valle', 'torres', 'flotante', 'caverna', 'letras', 'arcos', 'setas', 'queso', 'terrazas', 'cordillera', ...Object.keys(MAPAS_CON_ALTURAS), ...Object.keys(MAPAS_CON_ALTURAS)];
    const disponibles = PLANTILLAS.filter(p => p !== evitar);
    const plantilla = reserva ? 'llanura' : this.plantillaPrueba || disponibles[Math.floor(R() * disponibles.length)];
    this.plantilla = plantilla;
    const relieve = Object.hasOwn(MAPAS_CON_ALTURAS, plantilla) ? relievePorAlturas(plantilla, R) : null;
    this.alturas = relieve ? relieve.alturas.map(y => (y - AGUA_BASE) * escala + AGr) : [];
    const campana = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
    const huecos = [], formas = [], tuneles = [];
    if (plantilla === 'islas') {
      const nh = 1 + Math.floor(R() * 2);
      for (let i = 0; i < nh; i++) huecos.push({ x: MW * (0.3 + 0.4 * R() + (i - (nh - 1) / 2) * 0.25), w: 60 + R() * 90 });
    }
    if (plantilla === 'montaña') {
      for (let i = 0; i < 3; i++) tuneles.push({ y: MH * (0.42 + i * 0.12) + R() * 40, x0: MW * (0.2 + R() * 0.15), x1: MW * (0.65 + R() * 0.15), f: R() * 6, a: 20 + R() * 30, r: 42 + R() * 8 });   // anchos para que pase un cuc
    }
    if (plantilla === 'torres') {
      const n = 5 + Math.floor(R() * 3);
      let prev = null;
      for (let i = 0; i < n; i++) {
        const x = MW * (0.1 + 0.8 * (i + 0.5) / n) + (R() - 0.5) * 60, w = 90 + R() * 80, top = MH * (0.28 + R() * 0.3);
        formas.push({ tipo: 'torre', x, w, top });
        if (prev && R() < 0.75) formas.push({ tipo: 'puente', x0: prev.x, x1: x, y0: prev.top + 30 + R() * 40, y1: top + 30 + R() * 40, g: 16 + R() * 8 });
        prev = { x, top };
      }
    }
    if (plantilla === 'flotante') {
      const n = 9 + Math.floor(R() * 4);
      for (let i = 0; i < n; i++) formas.push({ tipo: 'isla', x: MW * (0.07 + 0.86 * (i + R() * 0.8) / n), y: MH * (0.25 + R() * 0.5), rx: 90 + R() * 110, ry: 35 + R() * 35 });
    }
    if (plantilla === 'caverna') {
      for (let i = 0; i < 3; i++) formas.push({ tipo: 'columna', x: MW * (0.25 + i * 0.25) + (R() - 0.5) * 200, w: 50 + R() * 50 });
    }
    // malla gruesa donde se calcula la densidad (se interpola después)
    const P = 4, GW = MW / P + 1, GH = MH / P + 1;
    // dibuja algo en un lienzo del tamaño del mundo y devuelve su opacidad (0..1) en la malla
    const lienzo = fn => {
      const cv = document.createElement('canvas'); cv.width = GW; cv.height = GH;
      const cg = cv.getContext('2d'); cg.scale(1 / P, 1 / P); fn(cg);
      const px = cg.getImageData(0, 0, GW, GH).data, a = new Float32Array(GW * GH);
      for (let k = 0; k < a.length; k++) a[k] = px[k * 4 + 3] / 255;
      return a;
    };
    let silueta = null;
    const hayImg = id => typeof imagenArma === 'function' && imagenArma(id);
    this.enormes = [];
    if (plantilla === 'gigante') {
      // uno o dos objetos enormes hechos de tierra: un cerdo, una moto, una hamburguesa...
      const delTema = { ciudad: ['d_semaforo', 'd_stop', 'd_contenedor', 'd_boca_riego', 'd_buzon', 'd_cono', 'patrulla', 'farola'], parque: ['d_tobogan', 'd_columpio', 'd_muelle', 'd_arbol', 'd_balancin'],
        desierto: ['d_cactus', 'd_calavera', 'd_palmera', 'd_roca_desierto', 'd_cartel_madera'], monte: ['d_pino', 'd_cabana', 'd_seta', 'd_roca', 'd_tocon', 'd_abeto'] }[esc.tema] || [];
      const otros = ['cerdo', 'moto', 'hamburguesa', 'pollo', 'ascensor', 'radio', 'lata', 'bomba', 'carro', 'cerveza', 'monitor', 'alarma'];
      const ids = [...delTema, ...delTema, ...otros].filter(hayImg);   // sobre todo cosas del escenario
      if (ids.length) {
        const dos = R() < 0.55, elegidos = [];
        while (elegidos.length < (dos ? 2 : 1)) { const id = ids[Math.floor(R() * ids.length)]; if (!elegidos.includes(id)) elegidos.push(id); }
        // se pegan con sus colores después de pintar el terreno, como pixel art gigante
        this.enormes = elegidos.map((id, i) => {
          const im = imagenArma(id), ancho = dos ? MW * (0.36 + R() * 0.08) : MW * (0.55 + R() * 0.12);
          let sc = ancho / im.naturalWidth; if (im.naturalHeight * sc > MH * 0.72) sc = MH * 0.72 / im.naturalHeight;
          const w = Math.round(im.naturalWidth * sc), h = Math.round(im.naturalHeight * sc);
          return { im, w, h, x: dos ? MW * (i ? 0.73 : 0.27) : MW * 0.5, y: AGUA_Y + 30 - h / 2, ang: (R() - 0.5) * 0.3, espejo: R() < 0.5 };
        });
        for (let i = 0; i < 3; i++) formas.push({ tipo: 'isla', x: MW * (0.12 + i * 0.38) + (R() - 0.5) * 120, y: MH * (0.2 + R() * 0.15), rx: 70 + R() * 50, ry: 25 + R() * 15 });
      }
    }
    if (plantilla === 'letras') {
      // una palabra gigante: se puede andar por encima de las letras y meterse en sus huecos
      const palabra = ['CUCS', 'BOOM', 'PUM!', 'OLÉ', 'HIP!', 'MOCO', 'PEDO', 'RUSCO', 'ZZZ', 'CUC', 'PAM!'][Math.floor(R() * 11)];
      silueta = lienzo(cg => {
        let tam = 760; const fuente = t => `900 ${t}px "Arial Black", "Helvetica Neue", Arial, sans-serif`;
        cg.font = fuente(tam);
        const sep = 40, anchoDe = () => [...palabra].reduce((a, l) => a + cg.measureText(l).width + sep, -sep);
        while (anchoDe() > MW * 0.82) { tam -= 20; cg.font = fuente(tam); }
        let x = (MW - anchoDe()) / 2;
        cg.fillStyle = '#000'; cg.textBaseline = 'alphabetic';
        for (const l of palabra) {
          const w = cg.measureText(l).width;
          cg.save(); cg.translate(x + w / 2, AGUA_Y + 10 - R() * 140); cg.rotate((R() - 0.5) * 0.4); cg.fillText(l, -w / 2, 0); cg.restore();
          x += w + sep;
        }
      });
    }
    if (plantilla === 'arcos') {
      const n = 2 + Math.floor(R() * 2);
      for (let i = 0; i < n; i++) formas.push({ tipo: 'arco', x: MW * (0.2 + 0.6 * i / Math.max(1, n - 1)) + (R() - 0.5) * 100, y: MH * (0.55 + R() * 0.12), R: 140 + R() * 120, g: 44 + R() * 26 });
      for (let i = 0; i < 3; i++) formas.push({ tipo: 'anillo', x: MW * (0.12 + R() * 0.76), y: MH * (0.18 + R() * 0.16), R: 60 + R() * 50, g: 26 + R() * 12 });
    }
    if (plantilla === 'setas') {
      const n = 5 + Math.floor(R() * 3);
      for (let i = 0; i < n; i++) formas.push({ tipo: 'seta', x: MW * (0.1 + 0.8 * (i + 0.2 + R() * 0.6) / n), top: MH * (0.25 + R() * 0.4), R: 110 + R() * 90, w: 36 + R() * 30 });
    }
    // masas orgánicas: ruido con las coordenadas retorcidas (salen salientes y brazos) más un sesgo que decide dónde hay masa
    const organica = ORGANICAS.includes(plantilla);
    const bolas = [];
    if (plantilla === 'archipielago') {
      const n = 5 + Math.floor(R() * 3);
      for (let i = 0; i < n; i++) bolas.push({ x: MW * (0.1 + 0.8 * (i + 0.15 + R() * 0.7) / n), y: MH * (0.3 + R() * 0.42), rx: 190 + R() * 160, ry: 120 + R() * 110 });
    }
    const hueco2 = MW * (0.38 + R() * 0.24), techoBase = MH * (0.16 + R() * 0.08), cumbre = MH * (0.3 + R() * 0.14);
    const sesgo = (x, y) => {
      const orilla = Math.max(0, 1 - Math.min(x, MW - x) / 380);   // hacia los bordes del mapa la tierra se hunde en el agua
      if (plantilla === 'continente') {
        const alto = AGUA_Y - (AGUA_Y - cumbre) * (0.55 + 0.45 * campana(x, MW / 2, MW * 0.33)) - (fbm(x / 500, 4.2, 2) - 0.5) * 300;
        return (y - alto) / 260 - orilla * 2.5;
      }
      if (plantilla === 'dosislas') {
        const alto = AGUA_Y - (AGUA_Y - cumbre) * (0.6 + 0.4 * Math.max(campana(x, MW * 0.25, MW * 0.15), campana(x, MW * 0.75, MW * 0.15))) - (fbm(x / 500, 6.1, 2) - 0.5) * 260;
        return (y - alto) / 260 - orilla * 2.5 - campana(x, hueco2, 150) * 3.2;
      }
      if (plantilla === 'cueva') {
        const suelo = MH * 0.66 + (fbm(x / 400, 2.7, 3) - 0.5) * 380, techo = techoBase + (fbm(x / 300, 8.3, 3) - 0.5) * 260;
        return Math.max((y - suelo) / 240, (techo - y) / 200) - orilla * 1.2;
      }
      let b = -1.6;   // archipiélago: islas sueltas en el aire
      for (const o of bolas) { const dx = (x - o.x) / o.rx, dy = (y - o.y) / o.ry; b = Math.max(b, (1 - Math.sqrt(dx * dx + dy * dy)) * 2.2); }
      return Math.max(b, (y - (AGUA_Y - 40)) / 120);
    };
    const agujerosQueso = [];
    if (plantilla === 'queso') for (let i = 0; i < 26; i++) agujerosQueso.push({ x: MW * (0.12 + R() * 0.76), y: MH * (0.4 + R() * 0.45), r: 28 + R() * 70 });
    const relieveNuevo = ['terrazas', 'cordillera'].includes(plantilla);
    const faseRelieve = relieveNuevo ? R() * Math.PI * 2 : 0;
    const sup = x => {
      const ruidoSup = (fbm(x / 420, 3.3, 3) - 0.5) * 520 + (fbm(x / 120, 7.1, 2) - 0.5) * 120;
      let y;
      if (plantilla === 'montaña') y = MH * 0.82 - campana(x, MW * 0.5, MW * 0.26) * 700 + ruidoSup * 0.5;
      else if (plantilla === 'llanura') return MH * 0.58 + 28 * Math.sin(x / 300);
      else if (plantilla === 'terrazas') {
        const altura = Math.sin(x / 420 + faseRelieve);
        y = MH * 0.54 + 220 * Math.tanh(3.2 * altura) + ruidoSup * 0.12;
      } else if (plantilla === 'cordillera') {
        const picos = Math.max(campana(x, MW * 0.21, 220), campana(x, MW * 0.49, 310), campana(x, MW * 0.78, 250));
        y = MH * 0.76 - picos * (550 + 95 * Math.sin(x / 500 + faseRelieve)) + ruidoSup * 0.45;
      }
      else if (plantilla === 'valle') y = MH * 0.38 + ruidoSup * 0.3 + campana(x, MW * 0.5, MW * 0.16) * 720;
      else if (plantilla === 'torres') y = MH * 0.8 + ruidoSup * 0.2;
      else if (plantilla === 'flotante') y = AGUA_Y + 200;
      else if (plantilla === 'caverna') y = MH * 0.66 + ruidoSup * 0.45;
      else if (plantilla === 'gigante' || plantilla === 'letras') y = AGUA_Y + 10 + ruidoSup * 0.1;
      else if (plantilla === 'arcos') y = MH * 0.72 + ruidoSup * 0.25;
      else if (plantilla === 'setas') y = MH * 0.84 + ruidoSup * 0.15;
      else if (plantilla === 'queso') y = MH * 0.36 + ruidoSup * 0.2;
      else y = MH * 0.5 + ruidoSup;
      const borde = Math.min(x, MW - x);
      if (borde < 260) y += (260 - borde) ** 2 / 90;              // las orillas bajan al agua
      for (const h of huecos) { const d = Math.abs(x - h.x); if (d < h.w * 2.2) y += Math.max(0, 1 - d / (h.w * 2.2)) ** 1.5 * 650; }
      return y;
    };
    // densidad en una rejilla gruesa y luego interpolada: formas suaves y rápido
    const den = new Float32Array(GW * GH);
    const superficie = Array.from({ length: GW }, (_, i) => sup(i * P));
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const x = i * P, y = j * P, s0 = superficie[i];
      if (reserva) { den[j * GW + i] = (y - s0) / 70; continue; }
      if (relieve) {
        let d = -1;
        for (const p of relieve.plataformas) {
          const u = Math.abs(x - p.x) / p.radio;
          if (u > 1 || y < p.y - 20 || y > p.y + p.fondo + 20) continue;
          const techo = p.y + (ruido(x / 65, p.y) - 0.5) * 8 + Math.max(0, u - 0.86) * 100;
          const base = p.y + p.fondo * (1 - u ** 4) + (ruido(x / 48, p.y + 1) - 0.5) * 38;
          d = Math.max(d, Math.min(y - techo, base - y) / 15);
        }
        den[j * GW + i] = d;
        continue;
      }
      const rr = (fbm(x / 160, y / 160) - 0.5) * 2.4;
      let d = (y - s0) / 70 + rr * (relieveNuevo ? 0.28 : 1);
      if (organica) {
        // coordenadas retorcidas: así la tierra hace salientes, cuevas abiertas y brazos que cuelgan
        const wx = x + (fbm(x / 380 + 3, y / 380 + 11, 3) - 0.5) * 760, wy = y + (fbm(x / 380 + 21, y / 380 + 5, 3) - 0.5) * 640;
        d = (fbm(wx / 210, wy / 210, 5) - 0.5) * 12 + sesgo(x, y) * 2.4;
        const ag = fbm(x / 70 + 61, y / 70 + 13, 3);   // agujeros redondos sueltos por dentro
        if (ag > 0.68) d -= (ag - 0.68) * 60;
      }
      // cuevas y agujeros por dentro
      const cueva = fbm(x / 110 + 40, y / 90 + 17, 3);
      if (cueva > 0.62 && y > s0 + (relieveNuevo ? 105 : 50) && !silueta && !organica) d -= (cueva - 0.62) * 40;
      // alguna isla flotante
      const nube = fbm(x / 140 + 90, y / 70 + 50, 3);
      if (!relieveNuevo && !['caverna', 'gigante', 'letras', 'arcos', 'cueva', 'archipielago'].includes(plantilla) && y < MH * 0.45 && y > 180 && nube > 0.7) d = Math.max(d, (nube - 0.7) * 30);
      if (silueta) d = Math.max(d, (silueta[j * GW + i] - 0.5) * 8 + rr * 0.35);
      for (const h of agujerosQueso) { const dd = Math.hypot(x - h.x, y - h.y); if (dd < h.r + 30) d = Math.min(d, (dd - h.r) / 6 + rr * 0.3); }
      for (const f of formas) {
        if (f.tipo === 'arco' || f.tipo === 'anillo') {
          const dd = Math.hypot(x - f.x, y - f.y);
          if (f.tipo === 'anillo' || y < f.y) d = Math.max(d, (f.g / 2 - Math.abs(dd - f.R)) / 6 + rr * 0.4);
          else d = Math.max(d, (f.g / 2 - Math.abs(Math.abs(x - f.x) - f.R)) / 6 + rr * 0.4);   // las patas bajan al suelo
        } else if (f.tipo === 'seta') {
          const dx = (x - f.x) / f.R, dy = (y - f.top) / (y < f.top ? f.R * 0.5 : f.R * 0.16);
          d = Math.max(d, (1 - dx * dx - dy * dy) * 4 + rr * 0.5);                        // el sombrero
          if (y > f.top) d = Math.max(d, (f.w / 2 * (1 + (y - f.top) / 900) - Math.abs(x - f.x + Math.sin(y / 90 + f.x) * 12)) / 10 + rr * 0.4);   // el pie
        } else if (f.tipo === 'torre') {
          const bordeT = (f.w / 2 - Math.abs(x - f.x)) / 18 + rr * 0.6;
          if (y > f.top) d = Math.max(d, Math.min(bordeT, (y - f.top) / 18 + rr * 0.5));
          else d = Math.max(d, Math.min(bordeT, (y - f.top) / 18 + rr * 0.5 + (1 - Math.abs(x - f.x) / (f.w / 2)) * 1.2));
        } else if (f.tipo === 'puente') {
          if (x > Math.min(f.x0, f.x1) && x < Math.max(f.x0, f.x1)) {
            const t = (x - f.x0) / (f.x1 - f.x0), yc = lerp(f.y0, f.y1, t) + Math.sin(t * Math.PI) * 35;
            d = Math.max(d, (f.g / 2 - Math.abs(y - yc)) / 6);
          }
        } else if (f.tipo === 'isla') {
          const dx = (x - f.x) / f.rx, dy = (y - f.y) / (y > f.y ? f.ry * 2.2 : f.ry);
          d = Math.max(d, (1 - dx * dx - dy * dy) * 3 + rr * 0.8);
        } else if (f.tipo === 'columna') {
          const w = f.w * (0.7 + 0.3 * Math.abs(Math.sin(y / 60 + f.x)));
          d = Math.max(d, (w / 2 - Math.abs(x - f.x)) / 14 + rr * 0.5);
        }
      }
      if (plantilla === 'caverna') {
        // el techo, con estalactitas
        const techo = 150 + (fbm(x / 200, 9.1, 3) - 0.5) * 160 + Math.max(0, Math.sin(x / 37) * Math.sin(x / 91)) * 140 * fbm(x / 60, 2.2, 2);
        if (Math.min(x, MW - x) > 300) d = Math.max(d, (techo - y) / 30 + rr * 0.5);
      }
      for (const t of tuneles) if (x > t.x0 && x < t.x1) { const yc = t.y + Math.sin(x / 140 + t.f) * t.a; if (Math.abs(y - yc) < t.r) d = Math.min(d, (Math.abs(y - yc) - t.r) / 6); }
      if (y > AGUA_Y + 40) d = Math.max(d, 1);
      den[j * GW + i] = d;
    }
    // la parte de arriba del suelo en cada columna de la malla (null si solo hay aire hasta el agua)
    const arriba = i => { for (let j = 0; j < GH; j++) if (den[j * GW + i] > 0) return j * P < AGUA_Y - 60 ? j * P : null; return null; };
    // TÚNELES: galerías que serpentean por dentro de la tierra hacia los dos lados, anchas para que pase un cuc
    const solidoEn = (x, y) => { const i = Math.round(x / P), j = Math.round(y / P); return i >= 0 && i < GW && j >= 0 && j < GH && den[j * GW + i] > 0; };
    const nTuneles = reserva || relieve || ['flotante', 'letras'].includes(plantilla) ? 0 : organica ? 2 + Math.floor(R() * 3) : 1 + Math.floor(R() * 2);
    for (let n = 0, intento = 0; n < nTuneles && intento < 200; intento++) {
      const x0 = MW * (0.08 + R() * 0.84), y0 = AGUA_Y * (0.35 + R() * 0.5);
      // tiene que empezar bien metido en la tierra
      if (![[0, 0], [70, 0], [-70, 0], [0, 60], [0, -60]].every(([dx, dy]) => solidoEn(x0 + dx, y0 + dy))) continue;
      n++;
      const r = 36 + R() * 10, ang0 = (R() - 0.5) * 0.6;
      for (const dir of [-1, 1]) {
        let x = x0, y = y0, ang = ang0, fuera = 0;
        const largo = 450 + R() * 700;
        for (let l = 0; l < largo; l += 8) {
          x += Math.cos(ang) * 8 * dir; y += Math.sin(ang) * 8;
          ang = clamp(ang + (R() - 0.5) * 0.35 + (y > AGUA_Y * 0.8 ? -0.05 : 0), -0.7, 0.7);
          if (x < 60 || x > MW - 60 || y > AGUA_Y - 50 || y < 40) break;
          if (!solidoEn(x, y) && ++fuera > 12) break;   // ya ha salido al aire: hasta aquí
          const ia = Math.max(0, Math.floor((x - r - 8) / P)), ib = Math.min(GW - 1, Math.ceil((x + r + 8) / P));
          const ja = Math.max(0, Math.floor((y - r - 8) / P)), jb = Math.min(GH - 1, Math.ceil((y + r + 8) / P));
          for (let jj = ja; jj <= jb; jj++) for (let ii = ia; ii <= ib; ii++) {
            const dd = Math.hypot(ii * P - x, jj * P - y), k = jj * GW + ii;
            if (dd < r + 8) den[k] = Math.min(den[k], (dd - r) / 6);
          }
        }
      }
    }
    // PUENTES DE LADRILLO entre dos sitios altos con un barranco o agua en medio, con arcos por debajo
    const puentes = relieve?.puentes || [], nPuentes = reserva || relieve || plantilla === 'letras' ? 0 : (R() < 0.85 ? 1 : 0) + (R() < 0.45 ? 1 : 0);
    for (let intento = 0; intento < 80 && puentes.length < nPuentes; intento++) {
      const i0 = Math.floor(GW * (0.06 + R() * 0.75)), i1 = i0 + Math.floor((260 + R() * 560) / P);
      if (i1 >= GW - 10) continue;
      const y0 = arriba(i0), y1 = arriba(i1);
      if (y0 === null || y1 === null || Math.abs(y0 - y1) > 150) continue;
      if (!solidoEn(i0 * P, y0 + 50) || !solidoEn(i1 * P, y1 + 50)) continue;   // los dos extremos apoyados en tierra gruesa
      const alto = Math.max(y0, y1);
      let hondo = 0;
      for (let i = i0 + 1; i < i1; i++) { const y = arriba(i); if (y === null || y > alto + 110) hondo++; }
      if (hondo < (i1 - i0) * 0.45) continue;
      const x0 = i0 * P - 24, x1 = i1 * P + 24;
      if (puentes.some(b => x0 < b.x1 + 80 && x1 > b.x0 - 80)) continue;
      const tramos = Math.max(1, Math.round((x1 - x0) / 240));
      puentes.push({ x0, x1, y0: y0 + 2, y1: y1 + 2, g: 18 + R() * 6, arco: 70 + R() * 50, tramos });
    }
    // de vuelta al tamaño de verdad: la tierra se escala y se queda con el agua en su sitio
    MW = MWr; MH = MHr; AGUA_Y = AGr;
    const m = this.mascara, lad = this.ladrillo = new Uint8Array(MW * MH);
    for (let y = 0; y < MH; y++) {
      const yb = (y - AGUA_Y) / escala + AGUA_BASE;
      const j = Math.floor(yb / P), fy = yb / P - j;
      for (let x = 0; x < MW; x++) {
        const xb = x / escala;
        let d;
        if (j < 0) d = -1;
        else if (j >= GH - 1) d = 1;
        else { const i = Math.min(GW - 2, Math.floor(xb / P)), fx = xb / P - i, k = j * GW + i; d = lerp(lerp(den[k], den[k + 1], fx), lerp(den[k + GW], den[k + GW + 1], fx), fy); }
        for (const b of puentes) {
          if (xb < b.x0 || xb > b.x1) continue;
          const t = (xb - b.x0) / (b.x1 - b.x0), arribaB = lerp(b.y0, b.y1, t), abajoB = arribaB + b.g;
          if (yb < arribaB || yb > abajoB + b.arco) continue;
          // por debajo del tablero, la pared con un arco por tramo (más gruesa junto a los pilares)
          const tl = (t * b.tramos) % 1, u = 2 * tl - 1, pared = b.arco * (1 - Math.sqrt(Math.max(0, 1 - u * u)) * 0.92);
          if (yb <= abajoB || yb - abajoB < pared) { d = 1; lad[y * MW + x] = 1; }
        }
        m[y * MW + x] = d > 0 ? 1 : 0;
      }
    }
    // La fábrica de ladrillo usa la misma máscara destructible que el resto del mapa.
    for (const b of relieve?.bloques || []) {
      const x0 = Math.ceil(b.x0 * escala), x1 = Math.min(MW, Math.ceil(b.x1 * escala));
      const y0 = Math.max(0, Math.ceil((b.arriba - AGUA_BASE) * escala + AGUA_Y));
      const y1 = Math.min(MH, Math.ceil((b.abajo - AGUA_BASE) * escala + AGUA_Y));
      for (let y = y0; y < y1; y++) {
        m.fill(1, y * MW + x0, y * MW + x1);
        lad.fill(1, y * MW + x0, y * MW + x1);
      }
    }
    this.puentes = puentes.length;
    this.quitaMigas();
    this.pinta(fbm, ruido);
    for (const e of this.enormes) {
      e.w = Math.round(e.w * escala); e.h = Math.round(e.h * escala); [e.x, e.y] = [e.x * escala, (e.y - AGUA_BASE) * escala + AGUA_Y];
      const cv = document.createElement('canvas'); cv.width = e.w; cv.height = e.h;
      const cg = cv.getContext('2d'); cg.imageSmoothingEnabled = false;
      if (e.espejo) { cg.translate(e.w, 0); cg.scale(-1, 1); }
      cg.drawImage(e.im, 0, 0, e.w, e.h);
      this.pega(cv, e.x, e.y, e.ang);
    }
    if (!reserva) this.gigantes(R);
  },

  // Objetos gigantes del tema del escenario, clavados en el suelo o flotando como plataformas
  gigantes(R) {
    const temas = {
      ciudad: ['d_stop', 'd_peligro', 'd_direccion', 'd_semaforo', 'd_cono', 'd_contenedor', 'd_boca_riego', 'd_banco', 'd_buzon', 'd_papelera', 'd_bici', 'd_valla_obra', 'd_iglu', 'd_parada', 'farola', 'patrulla', 'lata', 'carro'],
      parque: ['d_tobogan', 'd_columpio', 'd_balancin', 'd_arbol', 'd_fuente', 'd_muelle', 'd_arenero', 'd_banco', 'd_papelera', 'd_arbol', 'd_tobogan', 'd_columpio', 'd_mesa_picnic', 'd_flores', 'd_casita_pajaros', 'd_bici', 'balon'],
      desierto: ['d_cactus', 'd_cactus2', 'd_cactus3', 'd_calavera', 'd_roca_desierto', 'd_rodadora', 'd_cartel_madera', 'd_palmera', 'd_barril', 'd_pozo', 'd_carreta', 'cerveza'],
      monte: ['d_pino', 'd_abeto', 'd_roca', 'd_tronco', 'd_seta', 'd_tocon', 'd_arbusto', 'd_cabana', 'd_pino', 'd_abeto', 'd_tienda', 'd_hoguera', 'd_piedras'],
    };
    const porPisos = this.alturas.length > 0;
    const lista = (temas[this.esc.tema] || temas.ciudad).filter(id =>
      (!porPisos || id.startsWith('d_')) && typeof imagenArma === 'function' && imagenArma(id));
    this.decorados = [];
    if (!lista.length) return;
    const n = porPisos ? this.alturas.length * (3 + Math.floor(R() * 2)) : 9 + Math.floor(R() * 5);
    for (let k = 0; k < n; k++) {
      const id = lista[Math.floor(R() * lista.length)], im = imagenArma(id), deco = id.startsWith('d_');
      // los decorados guardan su tamaño entre ellos (un cono es más pequeño que un pino)
      const lado = deco ? Math.max(im.naturalWidth, im.naturalHeight) * (1.0 + R() * 0.4) : 100 + R() * 80;
      const s = (porPisos ? Math.min(lado, 82) : lado) / Math.max(im.naturalWidth, im.naturalHeight);
      const w = Math.round(im.naturalWidth * s), h = Math.round(im.naturalHeight * s);
      // en grande con píxeles nítidos
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const cg = c.getContext('2d'); cg.imageSmoothingEnabled = false; cg.drawImage(im, 0, 0, w, h);
      let x = 0, y = 0, apoyo = 0, ok = false, ang = 0;
      for (let intento = 0; intento < 40 && !ok; intento++) {
        x = 200 + R() * (MW - 400);
        const altura = porPisos ? this.alturas[k % this.alturas.length] : 0;
        const suelo = this.sueloBajo(x, porPisos ? altura - 45 * this.escala : this.cielo(x));
        if (this.decorados.some(o => Math.abs(o.x - x) < 150 && (!porPisos || Math.abs(o.suelo - suelo) < 90))) continue;
        if (porPisos && (Math.abs(suelo - altura) > 40 * this.escala ||
            [-w / 3, 0, w / 3].some(dx => !this.solido(x + dx, suelo + 5) ||
              this.solido(x + dx, suelo - 6) || this.solido(x + dx, suelo - h - 12)))) continue;
        if (deco && suelo >= AGUA_Y - 20) continue;   // los decorados siempre de pie en el suelo
        if (deco && this.techado() && (!this.bajoTecho(x) || [-w / 3, 0, w / 3].some(dx => this.solido(x + dx, suelo - h - 8)))) continue;   // y que quepan bajo el techo
        if (deco) { apoyo = suelo; y = suelo - h / 2 + h * 0.06 + 4; ok = true; continue; }   // de pie, con la base un poco hundida
        // lo demás, medio enterrado en cualquier borde (arriba, en una pared o colgando de un saliente) y torcido
        const techo = this.cielo(x), y0 = Math.max(150 + R() * (AGUA_Y - 260), techo);
        let yy = y0; while (yy < AGUA_Y - 40 && !this.solido(x, yy)) yy++;
        if (yy >= AGUA_Y - 40) continue;
        if (this.solido(x, y0)) { yy = y0; while (yy > 20 && this.solido(x, yy)) yy--; if (yy <= Math.max(20, techo)) continue; }   // empezó dentro: busca el borde hacia arriba
        const [nx, ny] = this.normal(x, yy, 10), hunde = Math.max(w, h) * (0.18 + R() * 0.14);
        // la normal apunta hacia fuera de la tierra: el centro va un poco hacia dentro, y el objeto sale hacia fuera, torcido
        x -= nx * (Math.max(w, h) / 2 - hunde); y = yy - ny * (Math.max(w, h) / 2 - hunde);
        ang = Math.atan2(ny, nx) + Math.PI / 2 + (R() - 0.5) * 0.9;
        ok = true;
      }
      if (!ok) continue;
      this.decorados.push({ x, suelo: apoyo });
      this.pega(c, x, y, deco ? (R() - 0.5) * 0.16 : ang);
    }
  },

  // quita trocitos sueltos muy pequeños (quedan raros flotando)
  quitaMigas() {
    const m = this.mascara, vis = new Uint8Array(MW * MH), pila = new Int32Array(MW * MH);
    for (let s = 0; s < MW * MH; s++) {
      if (!m[s] || vis[s]) continue;
      let n = 0, top = 0; pila[top++] = s; vis[s] = 1; const comp = [];
      while (top) {
        const p = pila[--top]; n++;
        if (n < 1500) comp.push(p);
        const x = p % MW;
        if (x > 0 && m[p - 1] && !vis[p - 1]) { vis[p - 1] = 1; pila[top++] = p - 1; }
        if (x < MW - 1 && m[p + 1] && !vis[p + 1]) { vis[p + 1] = 1; pila[top++] = p + 1; }
        if (p >= MW && m[p - MW] && !vis[p - MW]) { vis[p - MW] = 1; pila[top++] = p - MW; }
        if (p < MW * (MH - 1) && m[p + MW] && !vis[p + MW]) { vis[p + MW] = 1; pila[top++] = p + MW; }
      }
      if (n < 1500) for (const p of comp) m[p] = 0;
    }
  },

  // Textura de 256x256 que se repite (se dibuja una vez por partida)
  textura() {
    const T = 256, c = document.createElement('canvas'); c.width = c.height = T;
    const x = c.getContext('2d'), C = this.esc.capas, R = semillaAzar(99);
    const r = (a, b) => a + R() * (b - a);
    // ruido suave que se repite cada T píxeles
    const P = 16, tabla = Array.from({ length: P * P }, () => R());
    const ruido = (u, v, per = P) => {
      const xi = Math.floor(u), yi = Math.floor(v), fx = u - xi, fy = v - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const t = (i, j) => tabla[((j % per + per) % per) * P + ((i % per + per) % per)];
      return lerp(lerp(t(xi, yi), t(xi + 1, yi), sx), lerp(t(xi, yi + 1), t(xi + 1, yi + 1), sx), sy);
    };
    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const base = hex(C.tierra[0]), claro = hex(C.tierra[1]), osc = hex(C.tierra[2]);
    const img = x.createImageData(T, T), d = img.data;
    for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
      let n = ruido(i / 16, j / 16) * 0.6 + ruido(i / 8, j / 8) * 0.3 + R() * 0.1;
      if (this.esc.estratos) n = n * 0.5 + 0.5 * (0.5 + 0.5 * Math.sin((j + ruido(i / 32, j / 32, 8) * 40) / 7));
      const col = n < 0.5 ? base.map((v, k) => lerp(osc[k], v, n * 2)) : base.map((v, k) => lerp(v, claro[k], (n - 0.5) * 2));
      const k = (j * T + i) * 4; d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    const envuelve = f => { for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) { x.save(); x.translate(dx, dy); f(); x.restore(); } };
    if (this.esc.losas) {
      // ladrillos de obra
      const bw = 26, bh = 11, mortero = C.raya;
      for (let fila = 0; fila < T / bh; fila++) for (let k = -1; k < T / bw + 1; k++) {
        const bx = k * bw + (fila % 2 ? bw / 2 : 0), by = fila * bh;
        const t = R(), col = t < 0.15 ? C.piedra[0] : t < 0.3 ? C.tierra[2] : t < 0.85 ? C.piedra[1] : C.tierra[1];
        envuelve(() => {
          x.fillStyle = mortero; x.fillRect(bx, by, bw, bh);
          x.fillStyle = col; x.globalAlpha = 0.85; x.fillRect(bx + 1, by + 1, bw - 2, bh - 2); x.globalAlpha = 1;
          x.fillStyle = 'rgba(255,255,255,.13)'; x.fillRect(bx + 1, by + 1, bw - 2, 2);
          x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(bx + 1, by + bh - 3, bw - 2, 2);
          if (R() < 0.25) { x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(bx + r(3, bw - 6), by + 2, 1, bh - 4); }
        });
      }
    } else {
      // piedras con luz arriba a la izquierda y sombra abajo
      const n = this.esc.id === 'suay' ? 70 : this.esc.id === 'jo' ? 26 : this.esc.id === 'cuerna' ? 64 : 55;
      for (let k = 0; k < n; k++) {
        const px = r(0, T), py = r(0, T), w = r(2, this.esc.id === 'penyarronya' ? 11 : this.esc.id === 'cuerna' ? 14 : 7), h = w * r(0.55, 0.9), a = r(-0.5, 0.5);
        const col = R() < 0.5 ? C.piedra[0] : C.piedra[1];
        envuelve(() => {
          x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(px + 1, py + 1.2, w + 1, h + 1, a, 0, 7); x.fill();
          x.fillStyle = col; x.beginPath(); x.ellipse(px, py, w, h, a, 0, 7); x.fill();
          x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.ellipse(px - w * 0.3, py - h * 0.35, w * 0.45, h * 0.3, a, 0, 7); x.fill();
        });
      }
      if (this.esc.id === 'penyarronya' || this.esc.id === 'cuerna') {
        // grietas o raíces
        x.strokeStyle = this.esc.id === 'suay' ? 'rgba(60,36,20,.6)' : 'rgba(40,36,32,.55)'; x.lineWidth = 1;
        for (let k = 0; k < 14; k++) {
          let px = r(0, T), py = r(0, T); const pts = [[px, py]];
          for (let s = 0; s < 8; s++) { px += r(-7, 7); py += r(1, 7); pts.push([px, py]); }
          envuelve(() => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); });
        }
      }
    }
    return x.getImageData(0, 0, T, T).data;
  },

  pinta(fbm, ruido) {
    const C = this.esc.capas, hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const borde = C.borde.map(hex), cesped = C.cesped.map(hex), tex = this.textura(), T = 256;
    this.lienzo = document.createElement('canvas'); this.lienzo.width = MW; this.lienzo.height = MH;
    this.g = this.lienzo.getContext('2d');
    const img = this.g.createImageData(MW, MH), d = img.data, m = this.mascara, lad = this.ladrillo && this.ladrillo.length === MW * MH ? this.ladrillo : null;
    // distancia (aproximada) al aire más cercano en cualquier dirección, hasta 30: para el contorno y el relieve
    const dist = new Uint8Array(MW * MH);
    for (let k = 0; k < MW * MH; k++) dist[k] = m[k] ? 30 : 0;
    for (let y = 1; y < MH; y++) for (let x = 1; x < MW - 1; x++) { const k = y * MW + x; if (!dist[k]) continue; const v = Math.min(dist[k - 1], dist[k - MW], dist[k - MW - 1], dist[k - MW + 1]) + 1; if (v < dist[k]) dist[k] = v; }
    for (let y = MH - 2; y >= 0; y--) for (let x = MW - 2; x >= 1; x--) { const k = y * MW + x; if (!dist[k]) continue; const v = Math.min(dist[k + 1], dist[k + MW], dist[k + MW + 1], dist[k + MW - 1]) + 1; if (v < dist[k]) dist[k] = v; }
    // cuánta tierra queda por debajo hasta el aire (para sombrear la parte de abajo de los salientes)
    const abajo = new Uint8Array(MW * MH);
    for (let x = 0; x < MW; x++) { let n = 0; for (let y = MH - 1; y >= 0; y--) { const k = y * MW + x; n = m[k] ? Math.min(255, n + 1) : 0; abajo[k] = n; } }
    const prof = new Uint16Array(MW);   // cuánta tierra hay encima, columna a columna
    for (let y = 0; y < MH; y++) {
      for (let x = 0; x < MW; x++) {
        const k = y * MW + x;
        if (!m[k]) { prof[x] = 0; continue; }
        const p = ++prof[x];
        let c;
        if (lad && lad[k]) {   // ladrillos: hileras de 8 con juntas claras, cada ladrillo con su tono
          const fila = Math.floor(y / 8), col = Math.floor((x + (fila % 2) * 9) / 18), junta = y % 8 === 0 || (x + (fila % 2) * 9) % 18 === 0;
          const tono = 0.82 + ((fila * 7 + col * 13) % 5) * 0.06, dd = dist[k];
          c = junta ? [196, 182, 160] : [158 * tono, 72 * tono, 48 * tono];
          if (dd <= 1) c = c.map(v => v * 0.4); else if (dd <= 3) c = c.map(v => v * 0.8);
          const i = k * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
          continue;
        }
        const capa = 13 + ruido(x / 14 + 7, 3.3) * 8;
        if (p <= 3) c = borde[p <= 1 ? 0 : 1];
        else if (p <= capa) {
          const n = ruido(x / 2.5, y / 2.5);
          c = cesped[n > 0.68 ? 2 : n < 0.3 ? 1 : 0];
          if (p > capa - 2) c = c.map(v => v * 0.7);          // la línea donde empieza la tierra
          if (this.esc.losas && (x % 22 === 0 || p === 9)) c = c.map(v => v * 0.75);
        } else {
          const t = ((y % T) * T + (x % T)) * 4, dd = dist[k];
          const os = clamp(1 - (y - 600) / 1600, 0.68, 1);   // más oscuro cuanto más abajo (sin bandas bajo las cuevas)
          // relieve: más oscuro junto al borde y aún más en la cara de abajo de los salientes
          let sh = os * (1 - 0.38 * Math.max(0, 1 - (dd - 2) / 14));
          if (abajo[k] <= 16 && y < AGUA_Y) sh *= 0.62 + 0.38 * (abajo[k] / 16);
          c = [tex[t] * sh, tex[t + 1] * sh, tex[t + 2] * sh];
          if (dd <= 3 && p > capa) {   // contorno en todos los bordes: raya oscura por fuera y una línea clara del color del borde
            if (dd === 1) c = c.map(v => v * 0.35);
            else { const b = borde[1], f = abajo[k] <= 3 ? 0.35 : 0.7; c = c.map((v, i) => lerp(v, b[i] * (abajo[k] <= 3 ? 0.7 : 1), f)); }
          }
        }
        const i = k * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
      }
    }
    this.g.putImageData(img, 0, 0);
    // matas, piedras y detalles encima de la hierba
    this.adornos();
  },

  adornos() {
    const g = this.g, C = this.esc.capas;
    for (let x = 8; x < MW - 8; x += 3 + Math.floor(Math.random() * 6)) {
      for (let y = 1; y < AGUA_Y; y++) {
        if (this.solido(x, y) && !this.solido(x, y - 1)) {
          const tema = this.esc.tema;
          if (tema === 'ciudad') {
            // bolardos y alguna raya de paso de cebra en la acera
            if (Math.random() < 0.04) { g.fillStyle = '#5a5a60'; g.fillRect(x, y - 10, 2, 10); g.fillStyle = '#e0c060'; g.fillRect(x - 2, y - 12, 6, 3); }
            else if (Math.random() < 0.05) { g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x, y + 1, 7, 2); }
          } else if (tema === 'desierto') {
            // matojos secos y piedrecitas
            if (Math.random() < 0.18) { g.strokeStyle = Math.random() < 0.5 ? '#a8844c' : '#8a6a3a'; g.lineWidth = 1; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x, y + 1); g.lineTo(x + rnd(-4, 4), y - rnd(2, 5)); g.stroke(); } }
            else if (Math.random() < 0.12) { g.fillStyle = '#c49a64'; g.fillRect(x, y - 2, 3, 2); }
          } else {
            if (tema === 'monte' && Math.random() < 0.1) { g.fillStyle = pick(['#ffffff', '#ffe066', '#ff7aa8', '#b48aff']); g.fillRect(x - 1, y - 7, 3, 3); g.fillStyle = '#3e7e2e'; g.fillRect(x, y - 4, 1, 4); }
            const h = 3 + Math.random() * (this.esc.id === 'jo' ? 5 : 9);
            g.strokeStyle = Math.random() < 0.5 ? C.borde[0] : C.cesped[2]; g.lineWidth = 1.5;
            g.beginPath(); g.moveTo(x, y + 1); g.quadraticCurveTo(x + rnd(-2, 2), y - h / 2, x + rnd(-3, 3), y - h); g.stroke();
          }
          y += 40;   // también en las islas de debajo
        }
      }
    }
  },

  // Agujero de explosión con el borde chamuscado
  agujero(x, y, r, quemado = true) {
    const g = this.g;
    if (quemado) {
      g.save(); g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(30,18,14,0.85)'; g.beginPath(); g.arc(x, y, r + 5, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    g.save(); g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.restore();
    const r2 = r * r, m = this.mascara;
    for (let yy = Math.max(0, Math.floor(y - r)); yy <= Math.min(MH - 1, y + r); yy++) {
      const dy = yy - y, w = Math.sqrt(Math.max(0, r2 - dy * dy));
      const x0 = Math.max(0, Math.ceil(x - w)), x1 = Math.min(MW - 1, Math.floor(x + w));
      m.fill(0, yy * MW + x0, yy * MW + x1 + 1);
    }
    this.quitaMiguitas(x - r - 4, y - r - 4, x + r + 4, y + r + 4);
  },

  // Tras un agujero: los trocitos sueltos que quedan en el borde (menos de MIGA píxeles) desaparecen,
  // que si no se quedan flotando y no dejan pasar
  quitaMiguitas(xa, ya, xb, yb) {
    const MIGA = 260, m = this.mascara, N = MW * MH;
    if (!this._marca || this._marca.length !== N) { this._marca = new Int32Array(N); this._gen = 0; this._pila = new Int32Array(4 * MIGA + 16); }
    const marca = this._marca, pila = this._pila, trozo = [], GRANDE = ++this._gen;
    xa = Math.max(0, Math.floor(xa)); ya = Math.max(0, Math.floor(ya)); xb = Math.min(MW - 1, Math.ceil(xb)); yb = Math.min(MH - 1, Math.ceil(yb));
    for (let yy = ya; yy <= yb; yy++) for (let xx = xa; xx <= xb; xx++) {
      const s = yy * MW + xx;
      if (!m[s] || marca[s] === GRANDE) continue;
      const id = ++this._gen; let top = 0, grande = false; trozo.length = 0;
      pila[top++] = s; marca[s] = id;
      while (top && !grande) {
        const p = pila[--top]; trozo.push(p);
        if (trozo.length > MIGA) { grande = true; break; }
        const x = p % MW;
        for (const q of [x > 0 ? p - 1 : -1, x < MW - 1 ? p + 1 : -1, p - MW, p < N - MW ? p + MW : -1]) {
          if (q < 0 || !m[q] || marca[q] === id) continue;
          if (marca[q] === GRANDE) { grande = true; break; }
          marca[q] = id; pila[top++] = q;
        }
      }
      if (grande) { for (const p of trozo) marca[p] = GRANDE; while (top) marca[pila[--top]] = GRANDE; continue; }
      for (const p of trozo) { m[p] = 0; this.g.clearRect(p % MW, (p - p % MW) / MW, 1, 1); }
    }
  },


  // Quita un rectángulo de tierra (la apisonadora)
  quitaRect(x, y, w, h) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const g = this.g; g.save(); g.globalCompositeOperation = 'destination-out'; g.fillRect(x, y, w, h); g.restore();
    const m = this.mascara, x0 = Math.max(0, x), x1 = Math.min(MW, x + w);
    if (x1 <= x0) return;
    for (let yy = Math.max(0, y); yy < Math.min(MH, y + h); yy++) m.fill(0, yy * MW + x0, yy * MW + x1);
    this.quitaMiguitas(x - 4, y - 4, x + w + 4, y + h + 4);
  },

  // Pone tierra nueva (palés): dibujo + máscara a partir del canal alfa
  pega(img, x, y, ang) {
    const w = img.width, h = img.height;
    const c = document.createElement('canvas'); c.width = c.height = Math.ceil(Math.hypot(w, h)) + 2;
    const cg = c.getContext('2d');
    cg.imageSmoothingEnabled = false; cg.translate(c.width / 2, c.height / 2); cg.rotate(ang); cg.drawImage(img, -w / 2, -h / 2);
    const x0 = Math.round(x - c.width / 2), y0 = Math.round(y - c.height / 2);
    // bordes nítidos: fuera lo medio transparente, y el rosa que queda del fondo de las miniaturas se vuelve contorno oscuro
    const datos = cg.getImageData(0, 0, c.width, c.height), a = datos.data;
    for (let k = 0; k < a.length; k += 4) {
      const al = a[k + 3];
      if (al < 150) { a[k + 3] = 0; continue; }
      const rosa = a[k] > a[k + 1] + 50 && a[k + 2] > a[k + 1] + 50;
      if ((al < 255 && rosa) || (a[k] > 200 && a[k + 2] > 190 && a[k + 1] < 90)) { a[k] = 40; a[k + 1] = 22; a[k + 2] = 14; }
      a[k + 3] = 255;
    }
    cg.setTransform(1, 0, 0, 1, 0, 0); cg.putImageData(datos, 0, 0);
    this.g.drawImage(c, x0, y0);
    for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) {
      if (a[(j * c.width + i) * 4 + 3] > 100) {
        const X = x0 + i, Y = y0 + j;
        if (X >= 0 && X < MW && Y >= 0 && Y < MH) this.mascara[Y * MW + X] = 1;
      }
    }
  },

  // Altura del suelo debajo de (x, y): primer punto sólido hacia abajo
  sueloBajo(x, y) {
    for (let yy = Math.max(0, y | 0); yy < MH; yy++) if (this.solido(x, yy)) return yy;
    return MH;
  },

  // En los mapas cerrados por arriba, lo que cae del cielo empieza debajo del techo (si no, se queda encima)
  cielo(x) {
    if (!this.techado()) return 0;
    // desde la altura de la cueva hacia arriba, hasta tocar el techo (así no cuentan los huecos dentro de la roca del techo)
    let yy = MH * 0.45 | 0;
    if (this.solido(x, yy)) return 0;   // una columna de roca
    while (yy > 0 && !this.solido(x, yy)) yy--;
    return yy > 0 ? yy + 1 : 0;
  },
  techado() { return ['cueva', 'caverna'].includes(this.plantilla); },
  // sitio bueno para soltar algo desde arriba: en los mapas con techo, solo donde hay techo (no por los agujeros)
  bajoTecho(x) { return !this.techado() || this.cielo(x) > 0; },
  // el suelo donde cae algo que viene del cielo
  sueloCielo(x) { return this.sueloBajo(x, this.cielo(x)); },
};
