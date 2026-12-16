'use strict';
// =====================================================================
//  ARMAS NUEVAS (2026-12-06): ratolines, cuquis, Splinter y Ximo Bayo.
//  Al final: grupos del menú y orden de destrucción (para los modos normal y progresivo).
// =====================================================================

const BICHOS = [
  { id: 'ratolines', nombre: 'RATOLINES', tipo: 'usa', municion: 1, desc: 'SUELTA 5 RATONES QUE CORREN COMO LOCOS. CADA MORDISCO QUITA 10.' },
  { id: 'cuquis', nombre: 'CUQUIS', tipo: 'usa', municion: 1, desc: 'SUELTA 10 CUCARACHAS. TODO EL QUE PILLAN PEGA UN BOTE DEL SUSTO.' },
  { id: 'splinter', nombre: 'SPLINTER', tipo: 'objetivo', municion: 1, desc: 'APUNTA A ALGUIEN: UNA RATA SENSEI VA CAVANDO HASTA ÉL Y LE ARREA CON EL PALO.' },
  { id: 'boladrac', nombre: 'BOLA ATÓMICA', tipo: 'carga', municion: Infinity, desc: 'BOLA BRILLANTE CON MECHA: SE LANZA, BOTA, RUEDA Y REVIENTA CUANDO SE ACABA LA MECHA. HASTA 50 PV DE DAÑO DIRECTO.' },
  { id: 'borracho', nombre: 'BORRACHO', tipo: 'carga', municion: 2, desc: 'PETARDO CON MECHA. AL ENCENDERSE DA 4 ARRANCADAS A UN LADO U OTRO ECHANDO FUEGO, QUEMA A TODO EL QUE PILLA Y AL FINAL EXPLOTA.' },
  { id: 'ovni', nombre: 'OVNI', tipo: 'usa', municion: 0, super: true, desc: 'LO PILOTAS CON LAS FLECHAS. DISPARA: SU LUZ ABDUCE A TODOS LOS QUE PILLA. VUELVE A DISPARAR PARA SOLTARLOS, TAMBIÉN EN EL AGUA.' },
  { id: 'ximobayo', nombre: 'BOMBAS, BOMBAS', tipo: 'accion', municion: 0, super: true, desc: 'LUCES, MÚSICA Y PASTILLAS DE COLORES QUE CAEN DEL CIELO. Y EXPLOTAN.' },
];
for (const a of BICHOS) { ARMAS.push(a); ARMA[a.id] = a; SPEC_IMG[a.id] = { t: 26 }; }
SPEC_IMG.boladrac = { t: 18 };
const SPLINTER_HONDO = 54, SPLINTER_TUNEL = 21, SPLINTER_HUECO = 150;   // a qué profundidad cava, radio del túnel, el desnivel más grande que puede salvar cavando (más es un barranco)
LANZADOS.add('boladrac'); LANZADOS.add('borracho');   // a cámara lenta como la traca
SPEC_IMG.borracho = { t: 22 };

// ---------------------------------------------------------------------
//  Música de discoteca para Ximo Bayo (propia, estilo makina, sin archivos)
// ---------------------------------------------------------------------
// La canción de verdad solo si alguien la pone en musica/ (herramientas/ximo_8bit.sh la prepara).
// publicar.sh también la sube a la web si está.
// ?ximo=original usa la grabación sin pasar a 8 bits.
const XimoAudio = {
  inicio: 0, pistas: {},
  carga(n) { const a = new Audio(`musica/${n}.mp3`); a.preload = 'auto'; a.loop = true; a.volume = 0.8; a.addEventListener('error', () => { delete this.pistas[n]; }); this.pistas[n] = a; },
  elige() { const a = this.pistas[PARAMS.get('ximo') === 'original' ? 'ximo' : 'ximo_8bit'] || this.pistas.ximo; return a && a.readyState >= 2 ? a : null; },
  para() { for (const a of Object.values(this.pistas)) a.pause(); },
};
{ const carga = () => { if (XimoAudio.cargado) return; XimoAudio.cargado = true; XimoAudio.carga('ximo_8bit'); XimoAudio.carga('ximo'); };
  for (const ev of ['keydown', 'pointerdown', 'touchstart']) addEventListener(ev, carga, { once: true }); setTimeout(carga, 4000); }
TEMAS.ximoAudio = { lead: '.', bajo: '.', bateria: '.', bpm: 140, silencio: true };
TEMAS.ximo = {
  bpm: 140,
  lead: 'A4 A4 C5 A4 E5 A4 D5 C5  A4 A4 C5 A4 G5 E5 D5 C5  F4 F4 A4 F4 C5 F4 D5 C5  G4 G4 B4 G4 D5 - B4 -  ' +
        'A5 - E5 A5 - E5 G5 E5  F5 - C5 F5 - C5 E5 C5  D5 - A4 D5 - A4 C5 A4  B4 - G#4 B4 E5 - - -',
  bajo: '. A2 . A2 . A2 . A2  . A2 . A2 . A2 . A2  . F2 . F2 . F2 . F2  . G2 . G2 . G2 . G2  ' +
        '. A2 . A2 . A2 . A2  . F2 . F2 . F2 . F2  . D2 . D2 . D2 . D2  . E2 . E2 . E2 . E2',
  bateria: 'k h k h k h k h',
};
for (const t of [TEMAS.ximo, TEMAS.ximoAudio]) { t.leadN = trocea(t.lead); t.bajoN = trocea(t.bajo); t.batN = trocea(t.bateria); t.largo = t.leadN.length; }

const XIMO_FRASES = ['¡BOMBAS! ¡BOMBAS!', '¡HU! ¡HA!', '¡ESTA SÍ! ¡ESTA NO!', '¡ASÍ ME GUSTA A MÍ!'];
const XIMO_DURA = 900, XIMO_PASTILLAS = 72,   // 72 = un 20% más que antes; se reparten por toda la duración
      XIMO_COLORES = ['#ff3a8a', '#3ad0ff', '#ffe066', '#7aff6a', '#c86aff', '#ff9f1c'];

Object.assign(ESP, {
  boladrac(c, f, hx, hy, dx, dy) {
    const v = 3 + f * 13;
    J.obj.push({ tipo: 'boladrac', col: pick(['roja', 'verde', 'azul']), x: hx, y: hy, vx: dx * v, vy: dy * v, r: 8, t: 0, rot: 0, dueño: c, activo: true, camara: true,
      mecha: Math.round(mechaDe(c.eq, 'boladrac') * 60 * LENTO) });
    { const b = J.obj[J.obj.length - 1]; for (let k = 0; k < 20 && Terreno.chocaCirculo(b.x, b.y, b.r); k++) b.y -= 2; }
    SONIDO.aire();
    return 'proyectil';
  },
  borracho(c, f, hx, hy, dx, dy) {
    const v = 3 + f * 13;
    J.obj.push({ tipo: 'borracho', x: hx, y: hy, vx: dx * v, vy: dy * v, r: 4, t: 0, rot: 0, giro: c.dir * 0.3, dueño: c, activo: true, camara: true, quemados: new Map(),
      mecha: Math.round(mechaDe(c.eq, 'borracho') * 60 * LENTO) });
    SONIDO.aire();
    return 'proyectil';
  },
  ovni(c) {
    J.obj.push({ tipo: 'ovni', cuc: c, x: c.x, y: c.y - ALTO_CUC - OVNI_ALTO + 60, vx: 0, vy: 0, presas: [], presa: true, t: 0, activo: true, camara: true });
    tono(200, 900, 0.6, 'sine', 0.05); titulo('¡OVNI!', '#7aff6a', 3, 45);
    return 'carro';   // como el dron: se pilota en la fase de control
  },
  cuquis(c) {
    for (let k = 0; k < 10; k++) J.obj.push({ tipo: 'raton', cuqui: true, sustos: new Set(), x: c.x + c.dir * 14, y: c.y - 6, vx: rnd(-2.5, 2.5), vy: rnd(-4.5, -2), r: 3, dir: Math.random() < 0.5 ? -1 : 1, t: -k * 4, cambia: 20 + rnd(0, 50), dueño: c, activo: true, camara: k === 0 });
    rotulo('¡CUQUIS!', c.x, c.y - ALTO_CUC - 24, { tam: 1.5, col: '#c08040', vida: 60 });
    c.accion = { pose: 'punyo0', t: 14 };
    for (let k = 0; k < 6; k++) chasquido(0.03, 0.05, 5000, AC ? AC.currentTime + k * 0.05 : null);
    return 'retirada';
  },
  ratolines(c) {
    for (let k = 0; k < 5; k++) J.obj.push({ tipo: 'raton', x: c.x + c.dir * 14, y: c.y - 6, vx: rnd(-2, 2), vy: rnd(-4, -2), r: 4, dir: Math.random() < 0.5 ? -1 : 1, t: -k * 6, cambia: 30 + rnd(0, 60), dueño: c, activo: true, camara: k === 0 });
    rotulo('¡RATOLINES!', c.x, c.y - ALTO_CUC - 24, { tam: 1.5, col: '#d0d0e0', vida: 60 });
    c.accion = { pose: 'punyo0', t: 14 };
    for (let k = 0; k < 5; k++) tono(1800 + k * 150, 2400, 0.05, 'square', 0.03, AC ? AC.currentTime + k * 0.06 : null);
    return 'retirada';
  },
  splinter(c, k) {   // ver SPLINTER_*
    // va a por el personaje más cercano a la diana (si no hay nadie cerca, al sitio marcado)
    let obj = null, mejor = 140;
    for (const o of J.cucs) if (o !== c && vivo(o)) { const d = Math.hypot(o.x - k.x, o.y - ALTO_CUC / 2 - k.y); if (d < mejor) { mejor = d; obj = o; } }
    // tiene que poder llegar cavando: va por debajo del suelo siguiéndolo, así que no puede haber agua ni un barranco en medio
    const tx = obj ? obj.x : k.x, ty = obj ? obj.y : Terreno.sueloBajo(k.x, k.y - 20);
    const x0 = c.x + c.dir * 16;
    let puede = ty < AGUA_Y - 4, sup = c.y; const perfil = [];   // el suelo de antes de cavar, cada 4 píxeles
    for (let x = x0, d = Math.sign(tx - x0) || 1; puede && (tx - x) * d > -4; x += d * 4) {
      const s2 = Terreno.sueloBajo(x, Math.max(0, sup - 120));
      if (s2 >= AGUA_Y || Math.abs(s2 - sup) > SPLINTER_HUECO) puede = false;
      perfil.push(sup = s2);
    }
    if (!puede) { aviso('SPLINTER NO PUEDE LLEGAR CAVANDO'); return null; }
    J.obj.push({ tipo: 'rata', fija: true, esperaEntera: true, x: x0, y: c.y, vx: 0, vy: 0, r: 7, dir: Math.sign(tx - x0) || c.dir, t: 0, obj, tx, ty, x0, perfil, dueño: c, activo: true, camara: true });
    rotulo(obj ? `¡A POR ${obj.p.nombre}!` : '¡A POR ÉL!', c.x, c.y - ALTO_CUC - 24, { tam: 1.5, col: '#e8b0b8', vida: 70 });
    return 'retirada';
  },
  ximobayo(c) {
    // si en la carpeta musica/ está la canción (no se publica), suena esa y el efecto dura lo que ella; si no, el tema propio
    const au = XimoAudio.elige(), conAudio = !!(au && Musica.activa && isFinite(au.duration));
    const dura = conAudio ? Math.round((au.duration - XimoAudio.inicio) * 60) : XIMO_DURA;
    J.obj.push({ tipo: 'ximo', x: J.cam.x, y: J.cam.y, t: 0, dura, sigPastilla: 0, musica: Musica.actual, frase: 0, activo: true });
    if (conAudio) { Musica.toca('ximoAudio'); au.currentTime = XimoAudio.inicio; au.play().catch(() => Musica.toca('ximo')); }
    else Musica.toca('ximo');
    titulo('¡XIMO BAYO!', XIMO_COLORES[0]);
    return 'retirada';
  },
});

// Dibujo de los bichos con las imágenes hechas con IA (si no han cargado, el dibujo a mano de antes)
function pintaBicho(id, ancho, alto) {
  const im = imagenArma(id); if (!im) return false;
  const k = ancho ? ancho / im.naturalWidth : alto / im.naturalHeight, w = im.naturalWidth * k, h = im.naturalHeight * k;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, -w / 2, -h, w, h);
  return true;
}
function dibujoCuqui(o, pata) {
  if (imagenArma('cuqui_spr')) { enMundo(o.x, o.y + 1, () => { g.rotate(Math.sin(o.t * 0.9) * 0.06); pintaBicho('cuqui_spr', 26); }, 0, o.dir); return; }
  enMundo(o.x, o.y, () => {
    g.scale(1.5, 1.5);
    g.strokeStyle = '#2a1608'; g.lineWidth = 0.9; g.beginPath();
    for (const [lx, s] of [[-3, 1], [0, -1], [3, 1]]) { g.moveTo(lx, -2.5); g.lineTo(lx - 1.5 + s * pata, 0.5); }
    g.moveTo(5, -4); g.quadraticCurveTo(9, -9, 12, -7 + pata * 0.5); g.moveTo(5, -4); g.quadraticCurveTo(8, -8, 11, -9); g.stroke();
    elipse(0, -3.5, 5.6, 3, '#2a1608'); elipse(0, -3.6, 4.8, 2.3, '#7a3f14'); elipse(-1, -4.4, 2.8, 0.8, '#b0682c');
    elipse(5, -3.6, 1.8, 1.6, '#3a1e0a');
  }, 0, o.dir);
}
// El ovni: la luz es un cono que se abre hacia abajo desde el platillo
const OVNI_ALTO = 260, OVNI_TIEMPO = 20 * 60;
function anchoLuz(dy) { return 26 + dy * 0.28; }
function ovniPillados(x, y) {
  const y0 = y - OVNI_ALTO;
  return J.cucs.filter(o => vivo(o) && !o.invisible && (() => { const dy = o.y - ALTO_CUC / 2 - y0; return dy > 0 && dy < OVNI_ALTO + 140 && Math.abs(o.x - x) < anchoLuz(dy); })());
}
function dibujaLuzOvni(x, y, largo, alfa = 1) {
  const [sx, sy] = aPantalla(x, y), z = Z(), a0 = 18 * z, a1 = anchoLuz(largo) * z, h = largo * z;
  const gr = g.createLinearGradient(0, sy, 0, sy + h);
  gr.addColorStop(0, `rgba(190,255,200,${0.55 * alfa})`); gr.addColorStop(1, 'rgba(190,255,200,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(sx - a0, sy); g.lineTo(sx + a0, sy); g.lineTo(sx + a1, sy + h); g.lineTo(sx - a1, sy + h); g.fill();
}
function dibujoOvni(o) {
  const im = imagenArma('ovni'), bote = Math.sin(o.t / 9) * 3;
  enMundo(o.x, o.y + bote, () => {
    if (im) { const w = 110, h = im.naturalHeight * w / im.naturalWidth; g.imageSmoothingEnabled = true; g.drawImage(im, -w / 2, -h * 0.6, w, h); }
    else { elipse(0, 0, 50, 12, '#9aa0b0'); elipse(0, -10, 18, 14, 'rgba(160,220,255,.8)'); }
  });
}
const BOLA_COLOR = { roja: ['#ff4040', '#ffd0c0'], verde: ['#40e060', '#d0ffd0'], azul: ['#4090ff', '#d0e8ff'] };
Object.assign(OBJETOS, {
  petardazo: {   // un petardo de la bola atómica: explota cuando le toca
    paso(o) { if (++o.t >= 0) { explota(o.x, o.y, o.r, o.dano, { texto: o.texto, empuje: 0.5, dañoCompartido: o.dañoCompartido }); o.muerto = true; } },
    dibuja() {},
  },
  borracho: {   // con mecha como la traca; al encenderse da tumbos en direcciones al azar (cada medio segundo una nueva)
    paso(o) {
      o.t++;
      if (o.y > AGUA_Y) { chapuzon(o.x, 8); o.muerto = true; return; }
      if (o.x < -300 || o.x > MW + 300) { o.muerto = true; return; }
      if (!o.loco) {
        const ch = fisicaObjeto(o, 0.45, 0.8);
        if (ch && ch.choque > 1.5) chasquido(0.05, 0.08, 1800, null, null, 'bandpass');
        if (!o.suelo) o.rot += o.giro; else o.giro *= 0.9;
        if (o.t % 2 === 0) particula({ tipo: 'chispa', x: o.x + Math.cos(o.rot) * 9, y: o.y + Math.sin(o.rot) * 9, vx: rnd(-0.8, 0.8), vy: rnd(-1.5, -0.3), r: 1, vida: rnd(6, 12), g: 0.05 });
        if (o.t >= o.mecha) { o.loco = 1; o.dirT = 0; o.suelo = false; rotulo('¡BORRACHO!', o.x, o.y - 30, { tam: 1.5, col: '#ffb060', vida: 50 }); o.salida = 0; tono(300, 1200, 0.3, 'sawtooth', 0.06); }
        return;
      }
      // 4 salidas de medio segundo: cada una elige un lado, sale disparado hacia allí echando fuego por detrás
      o.loco++;
      if (--o.dirT <= 0) {
        if (o.salida >= 4) { explota(o.x, o.y, o.radio ?? 28, o.dano ?? 40, { texto: '¡PAM!' }); o.muerto = true; return; }   // el doble que antes (20); los de la cordà más
        o.salida = (o.salida || 0) + 1;
        o.lado = Math.random() < 0.5 ? -1 : 1; o.sube = rnd(-0.45, 0.15);   // sobre todo de lado, a veces algo hacia arriba
        o.dirT = Math.round(60 * LENTO);   // cada salida dura un segundo
        tono(300, 900, 0.15, 'sawtooth', 0.05); chasquido(0.08, 0.15, 1500);
      }
      const vel = 4.2;
      o.vx += (o.lado * vel - o.vx) * 0.25; o.vy += (o.sube * vel - o.vy) * 0.08 + G * 0.5;
      const nx = o.x + o.vx, ny = o.y + o.vy;
      if (Terreno.chocaCirculo(nx, ny, o.r)) {
        const [ax, ay] = Terreno.normal(nx, ny, o.r + 2), vn = o.vx * ax + o.vy * ay;
        o.vx -= 2 * vn * ax; o.vy -= 2 * vn * ay * 0.6;
        if (Math.abs(ax) > 0.7) o.lado = Math.sign(ax);   // contra una pared: sigue hacia el otro lado
        for (let k = 0; k < 6 && Terreno.chocaCirculo(o.x, o.y, o.r); k++) { o.x += ax; o.y += ay; }
        chasquido(0.03, 0.06, 2500);
      } else { o.x = nx; o.y = ny; }
      // apunta hacia donde va, con un temblor, y echa un buen chorro de fuego por detrás
      o.rot = Math.atan2(o.vy, o.vx) + Math.sin(o.loco * 0.9) * 0.15;
      const bx = o.x - Math.cos(o.rot) * 12, by = o.y - Math.sin(o.rot) * 12;
      for (let i = 0; i < 5; i++) { const v = rnd(2, 4.5); particula({ tipo: 'chispa', x: bx, y: by, vx: -Math.cos(o.rot) * v + rnd(-0.8, 0.8), vy: -Math.sin(o.rot) * v + rnd(-0.8, 0.8), r: rnd(1.2, 2.8), vida: rnd(8, 18), g: 0.02, col: pick(['#fff0a0', '#ffd23f', '#ff8a2a', '#ff4a2a']) }); }
      if (o.loco % 3 === 0) particula({ tipo: 'humo', x: bx, y: by, vx: -Math.cos(o.rot), vy: -0.5, r: rnd(2, 4), vida: 30, col: 'rgba(120,110,100,.6)' });
      if (o.loco % 3 === 0) tono(rnd(500, 900), rnd(300, 600), 0.05, 'sawtooth', 0.03);
      // quema a quien toque (a cada uno, como mucho una vez por salida)
      for (const c of J.cucs) {
        if (!vivo(c) || c.invisible || Math.abs(c.x - o.x) > 14 || o.y < c.y - ALTO_CUC || o.y > c.y + 4) continue;
        if (o.quemados.get(c) === o.salida) continue;
        o.quemados.set(c, o.salida); daña(c, 12); empuja(c, o.lado * 2.5, -3.5);
        rotulo(pick(['¡QUEMA!', '¡AY, AY, AY!', '¡FUEGO!']), c.x, c.y - ALTO_CUC - 24, { tam: 1.5, col: '#ff8a2a', vida: 50 });
      }
    },
    dibuja(o) {
      const im = imagenArma('borracho');
      enMundo(o.x, o.y, () => {
        if (im) { g.rotate(0.78); const k = 30 / Math.max(im.naturalWidth, im.naturalHeight); g.imageSmoothingEnabled = true; g.drawImage(im, -im.naturalWidth * k / 2, -im.naturalHeight * k / 2, im.naturalWidth * k, im.naturalHeight * k); }
        else { RR(-10, -3, 20, 6, '#3a2410'); RR(-9, -2, 18, 4, '#c89a64'); }
      }, o.rot);
      if (!o.loco) { const s = Math.ceil((o.mecha - o.t) / (60 * LENTO)), [x, y] = aPantalla(o.x, o.y - 24); txt(String(s), x, y, { tam: 1.2, col: s <= 1 ? '#ff5050' : '#ffffff', alinea: 'centro' }); }
    },
  },
  ovni: {   // se pilota con las flechas; disparar enciende la luz y abduce, volver a disparar los suelta
    paso(o) {
      o.t++;
      const n = o.presas.length;
      if (!o.vuelve) {
        const a = 0.2;
        if (Entrada.tiene('izq')) o.vx -= a; if (Entrada.tiene('der')) o.vx += a;
        if (Entrada.tiene('arr') || Entrada.tiene('salto')) o.vy -= a; if (Entrada.tiene('aba')) o.vy += a;
        o.vx = clamp(o.vx * 0.95, -3.6, 3.6); o.vy = clamp(o.vy * 0.95, -3, 3);
        o.x = clamp(o.x + o.vx, 20, MW - 20); o.y = clamp(o.y + o.vy, -300, AGUA_Y - 150);
        if (Entrada.pulsa('fuego') && o.t > 10) {
          if (!n) {
            o.presas = ovniPillados(o.x, o.y + OVNI_ALTO).filter(p => p !== o.cuc);   // el piloto no se abduce a sí mismo
            if (!o.presas.length) aviso('LA LUZ NO PILLA A NADIE');
            else {
              tono(150, 1500, 1.2, 'sine', 0.06);
              for (const p of o.presas) { p.congelado = true; p.vx = p.vy = 0; p.estado = 'suelo'; p.accion = { pose: 'cuelga0', t: 9999 }; habla(p, pick(['¡SOCORRO!', '¡QUE ME LLEVAN!', '¡BÁJAME, MARCIANO!'])); }
            }
          } else suelta(o);
        }
        J.reloj = Math.max(0, OVNI_TIEMPO - o.t);   // el reloj de arriba cuenta lo que le queda
        if (o.t > OVNI_TIEMPO) suelta(o);   // a los 20 segundos se acaba: suelta a los que lleve y se va
      } else {
        o.vuelve++; o.x += 5; o.y -= 5;
        if (o.vuelve > 20) o.camara = false;
        if (o.vuelve > 160) o.muerto = true;
      }
      // los abducidos suben poco a poco hasta colgar debajo del platillo
      o.presas.forEach((p, i) => { const tx = o.x + (i - (o.presas.length - 1) / 2) * 24, ty = o.y + 80 + (i % 2) * 14 + ALTO_CUC; p.x += (tx - p.x) * 0.06; p.y += (ty - p.y) * 0.05; });
      if (o.t % 16 === 0 && !o.vuelve) tono(420, 380, 0.12, 'sine', 0.025);
      function suelta(o) {
        for (const p of o.presas) { p.congelado = false; p.accion = null; p.estado = 'aire'; p.vx = rnd(-0.8, 0.8); p.vy = 0; p.cima = p.y; }
        if (o.presas.length) { chasquido(0.1, 0.2, 2000); rotulo(o.presas.length > 1 ? '¡SUELTA LA CARGA!' : '¡SUELTA!', o.x, o.y + 40, { tam: 1.5, col: '#7aff6a', vida: 50 }); }
        o.presas = []; o.vuelve = 1;
      }
    },
    dibuja(o) {
      if (!o.vuelve) {
        dibujaLuzOvni(o.x, o.y + 6, OVNI_ALTO + 120, o.presas.length ? 0.8 + 0.2 * Math.sin(o.t / 4) : 0.3);
        // mientras no lleva a nadie, marca a quién pillaría
        if (!o.presas.length) for (const c of ovniPillados(o.x, o.y + OVNI_ALTO).filter(p => p !== o.cuc)) { const [px, py] = aPantalla(c.x, c.y - ALTO_CUC / 2); g.strokeStyle = '#7aff6a'; g.lineWidth = 2 * Z(); g.beginPath(); g.arc(px, py, 26 * Z(), 0, 7); g.stroke(); }
      }
      dibujoOvni(o);
      if (!o.vuelve) { const s = Math.ceil((OVNI_TIEMPO - o.t) / 60), [x, y] = aPantalla(o.x, o.y - 70); txt(String(s), x, y, { tam: 2, col: s <= 3 && J.t % 30 < 15 ? '#ff5050' : '#7aff6a', alinea: 'centro' }); }
    },
  },

  boladrac: {   // bota como una granada y, en el suelo, rueda cuesta abajo hasta que revienta
    paso(o) {
      o.t++;
      if (o.y > AGUA_Y) { chapuzon(o.x, 10); o.muerto = true; return; }
      if (!o.rueda) {
        const ch = fisicaObjeto(o, 0.5, 0.95);
        if (ch && ch.choque > 1.5) tono(700, 500, 0.05, 'triangle', 0.04);
        o.rot += o.vx / o.r;
        if (o.suelo || (ch && ch.ay < -0.5 && Math.abs(o.vy) < 1.6)) { o.suelo = false; o.rueda = true; o.vy = 0; }
      } else {
        // rodando: la cuesta la acelera, el roce la va frenando
        const [ax, ay] = Terreno.normal(o.x, o.y + 2, o.r + 3);
        o.vx = (o.vx + ax * G * 1.6) * 0.985;
        const nx = o.x + o.vx; let ny = o.y, sube = 0;
        while (Terreno.chocaCirculo(nx, ny, o.r) && sube < 7) { ny -= 1; sube++; }
        if (sube >= 7) { o.vx = -o.vx * 0.4; }   // contra una pared: rebota
        else {
          let baja = 0; while (!Terreno.chocaCirculo(nx, ny + 1, o.r) && baja < 7) { ny += 1; baja++; }
          o.x = nx; o.y = ny; o.rot += o.vx / o.r;
          if (baja >= 7) { o.rueda = false; o.vy = 0.5; }   // se acaba el suelo: cae
        }
      }
      const a = o.rot - Math.PI / 2, fx = o.x + Math.cos(a) * (o.r + 3), fy = o.y + Math.sin(a) * (o.r + 3);
      if (o.t % 2 === 0) particula({ tipo: 'chispa', x: fx, y: fy, vx: rnd(-0.8, 0.8), vy: rnd(-1.5, -0.3), r: 1, vida: rnd(6, 12), g: 0.05 });
      if (o.t % 20 === 0) chasquido(0.05, 0.05, 5000, null, null, 'highpass');
      if (o.t >= o.mecha) {
        // revienta como muchos petardos juntos; parada van muy concentrados, en el aire se reparten más
        const quieta = o.rueda || Math.hypot(o.vx, o.vy) < 1, abre = quieta ? 45 : 80;   // antes 22 y 48: ahora llega más lejos
        const dañoCompartido = { maximo: 50, porCuc: new Map() };
        for (let k = 0; k < 9; k++) {
          const a = rnd(0, Math.PI * 2), d = k === 0 ? 0 : rnd(0.3, 1) * abre;
          J.obj.push({ tipo: 'petardazo', x: o.x + Math.cos(a) * d, y: o.y + Math.sin(a) * d * 0.8, t: -k * 2 - Math.round(rnd(0, 2)), r: k === 0 ? 48 : 40, dano: k === 0 ? 62 : 16, dañoCompartido,
            texto: k === 0 ? '¡PA-PA-PA-PAM!' : false, activo: true });
        }
        const [c1, c2] = BOLA_COLOR[o.col];
        for (let i = 0; i < 26; i++) particula({ tipo: 'chispa', x: o.x, y: o.y, vx: rnd(-5, 5), vy: rnd(-6, 2), r: rnd(1.5, 3), vida: rnd(20, 40), g: 0.08, col: i % 2 ? c1 : c2 });
        o.muerto = true; return;
      }
      if (o.x < -400 || o.x > MW + 400) o.muerto = true;
    },
    dibuja(o) {
      const id = 'boladrac_' + o.col;
      if (imagenArma(id)) enMundo(o.x, o.y, () => { const im = imagenArma(id), k = 24 / im.naturalHeight; g.imageSmoothingEnabled = true; g.drawImage(im, -im.naturalWidth * k / 2, -im.naturalHeight * k + o.r + 1, im.naturalWidth * k, im.naturalHeight * k); }, o.rot);
      else { const [c1, c2] = BOLA_COLOR[o.col]; enMundo(o.x, o.y, () => { elipse(0, 0, o.r + 1, o.r + 1, '#1a0f1f'); elipse(0, 0, o.r, o.r, c1); elipse(-2.5, -2.5, 2.5, 2, c2); RR(-1, -o.r - 4, 2, 4, '#2a2a30'); }, o.rot); }
      const s = Math.ceil((o.mecha - o.t) / (60 * LENTO)), [x, y] = aPantalla(o.x, o.y - 26);
      txt(String(s), x, y, { tam: 1.2, col: s <= 1 ? '#ff5050' : '#ffffff', alinea: 'centro' });
    },
  },
  raton: {
    paso(o) {
      o.t++;
      if (o.t < 0) return;
      if (o.y > AGUA_Y) { chapuzon(o.x, 4); o.muerto = true; return; }
      if (o.t > 720) { rotulo('SE HA ESCONDIDO', o.x, o.y - 14, { col: '#c0c0d0', vida: 40 }); o.muerto = true; return; }
      const v = J.cucs.find(c => vivo(c) && !c.invisible && (o.t > 150 || c !== o.dueño) && Math.abs(c.x - o.x) < 11 && o.y > c.y - ALTO_CUC && o.y < c.y + 6);
      if (v && o.cuqui) {   // la cucaracha no muerde: asusta, y sigue corriendo a por el siguiente
        if (!o.sustos.has(v)) {
          o.sustos.add(v); daña(v, 5); empuja(v, rnd(-3, 3), rnd(-8, -6));
          rotulo(pick(['¡UNA CUCARACHA!', '¡AAAH!', '¡QUÉ ASCO!', '¡SOCORRO!']), v.x, v.y - ALTO_CUC - 30, { tam: 1.5, col: '#ff7050', vida: 60 });
          tono(650, 900, 0.25, 'square', 0.05); J.alarma = Math.max(J.alarma || 0, 20);
        }
      } else if (v) {
        daña(v, 10); habla(v, pick(['¡AY, QUE ME MUERDE!', '¡UNA RATA!', '¡QUÍTAMELO!']));
        rotulo('¡ÑAM!', o.x, o.y - 20, { tam: 1.5, col: '#ffffff', vida: 50 });
        tono(2200, 1200, 0.08, 'square', 0.05); o.muerto = true; return;
      }
      if (o.suelo) {
        // corre como loco y cambia de dirección cuando le da la gana
        if (--o.cambia <= 0) { o.dir = Math.random() < 0.5 ? -1 : 1; o.cambia = 25 + rnd(0, 80); }
        if (!andaObjeto(o, o.cuqui ? 3 : 2.4, 8)) { if (Math.random() < 0.6) { o.vy = -3.2; o.vx = o.dir * 1.5; o.suelo = false; o.y -= 2; } else o.dir *= -1; }
        if (o.t % 9 === 0) tono(3000, 3400, 0.02, 'square', 0.012);
      } else fisicaObjeto(o, 0.15, 0.8);
      if (o.x < -100 || o.x > MW + 100) o.muerto = true;
    },
    dibuja(o) {
      if (o.t < 0) return;
      const pata = o.suelo ? Math.sin(o.t * 0.9) * 1.5 : 0;
      if (o.cuqui) { dibujoCuqui(o, pata); return; }
      if (imagenArma('raton_spr')) { enMundo(o.x, o.y + 1 - (o.suelo ? Math.abs(Math.sin(o.t * 0.45)) * 1.5 : 0), () => { g.rotate(o.suelo ? 0 : -0.3); pintaBicho('raton_spr', 34); }, 0, o.dir); return; }
      enMundo(o.x, o.y, () => {
        g.scale(1.7, 1.7);
        g.strokeStyle = '#e8a0a8'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-6, -3); g.quadraticCurveTo(-11, -9 + pata, -14, -4); g.stroke();
        elipse(0, -4, 7, 4, '#3a3440'); elipse(0, -4, 6, 3.2, '#9a96a8');
        elipse(6, -5, 3.5, 2.6, '#9a96a8'); elipse(9.2, -4.6, 1, 1, '#e8a0a8');
        elipse(4, -8, 2, 2, '#e8a0a8'); RR(6.5, -6.5, 1.2, 1.2, '#14101a');
        RR(-4 + pata, -1, 1.5, 2, '#e8a0a8'); RR(3 - pata, -1, 1.5, 2, '#e8a0a8');
      }, 0, o.dir);
    },
  },
  rata: {   // Splinter: rata sensei con bata granate y palo
    paso(o) {
      o.t++;
      if (o.y > AGUA_Y) { chapuzon(o.x, 10); rotulo('¡SPLINTER SE HA PERDIDO!', o.x, AGUA_Y - 50, { tam: 1.5, col: '#e8b0b8', vida: 80 }); o.muerto = true; return; }
      if (o.pega) {   // el golpe con el palo
        o.pega++;
        if (o.pega === 14 && o.obj) {
          const v = o.obj; daña(v, 30); empuja(v, o.dir * 3.2, -3.5);
          rotulo('¡ZAS!', v.x, v.y - ALTO_CUC - 20, { tam: 2, col: '#ffffff', vida: 60 }); habla(v, pick(['¡ESO DUELE, MAESTRO!', '¡QUÉ PALO!', '¡AU!']));
          chasquido(0.15, 0.3, 900); J.temblor = Math.max(J.temblor, 4);
        }
        if (o.pega > 50) { for (let k = 0; k < 14; k++) particula({ tipo: 'humo', x: o.x + rnd(-8, 8), y: o.y - rnd(0, 24), vx: rnd(-1, 1), vy: rnd(-1, 0), r: 3, vida: 30, col: '#d8d0e0' }); o.muerto = true; }
        return;
      }
      if (o.t > 2400) { rotulo('SE HA CANSADO', o.x, o.y - 30, { col: '#e8b0b8', vida: 50 }); o.muerto = true; return; }
      // va cavando un túnel que se ve, todo el camino: baja, va en línea recta por debajo y sube debajo de él
      const cava = (x, y) => { if (o.t % 2 === 0) { Terreno.agujero(x, y, SPLINTER_TUNEL, false); if (o.t % 4 === 0) particula({ tipo: 'tierra', x, y: y - 6, vx: rnd(-2, 2), vy: rnd(-2.5, -0.5), g: G, r: 1.5, col: Terreno.esc.capas.tierra[0], vida: 30 }); } if (o.t % 8 === 0) tono(140, 120, 0.05, 'sawtooth', 0.03); };
      o.modo = o.modo || 'baja';
      const hacia = (x, y, v) => { const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy); if (d <= v) { o.x = x; o.y = y; return true; } o.x += dx / d * v; o.y += dy / d * v; if (Math.abs(dx) > 1) o.dir = Math.sign(dx); return false; };
      if (o.modo === 'baja') { o.y += 1.2; o.hondo = (o.hondo || 0) + 1.2; cava(o.x, o.y - 14); if (o.hondo >= SPLINTER_HONDO) o.modo = 'tunel'; return; }
      if (o.modo === 'tunel') {   // avanza bajo tierra siguiendo el suelo, abriendo una zanja que se ve
        if (Math.abs(o.tx - o.x) < 3) { o.modo = 'sube'; return; }
        o.x += Math.sign(o.tx - o.x) * Math.min(2, Math.abs(o.tx - o.x));
        const sup = o.perfil[clamp(Math.round(Math.abs(o.x - o.x0) / 4), 0, o.perfil.length - 1)];
        o.y += clamp(sup + SPLINTER_HONDO - o.y, -2.5, 2.5);
        cava(o.x + o.dir * 6, o.y - 14);
        return;
      }
      if (o.modo === 'sube') {   // sale debajo de él (si se ha movido un poco, a donde esté)
        const v = o.obj && vivo(o.obj) && Math.abs(o.obj.x - o.x) < 60 ? o.obj : null;
        if (v) o.x += clamp(v.x - o.x, -1, 1);
        o.y -= 1.4; cava(o.x, o.y - 18);
        if (o.y <= (v ? v.y : o.ty) || !Terreno.chocaCirculo(o.x, o.y - 4, 5)) {
          o.y = Math.min(o.y, v ? v.y : o.ty); o.pega = 1; o.obj = v; o.dir = v ? (v.x >= o.x ? 1 : -1) : o.dir; tono(400, 200, 0.1, 'square', 0.05);
          if (!v) rotulo('¿DÓNDE ESTÁ?', o.x, o.y - 40, { col: '#e8b0b8', vida: 50 });
        }
      }
    },
    dibuja(o) {
      const bote = o.suelo && !o.pega ? Math.abs(Math.sin(o.t * 0.25)) * 1.5 : 0, palo = o.pega ? Math.min(1, o.pega / 14) : 0;
      if (imagenArma('splinter_anda')) {
        const pega = o.pega && o.pega < 40 && imagenArma('splinter_pega');
        // andando se balancea un poco; al pegar se echa hacia delante con el golpe
        enMundo(o.x, o.y + 2, () => { g.rotate(pega ? (palo - 0.5) * 0.25 : Math.sin(o.t * 0.25) * 0.05); pintaBicho(pega ? 'splinter_pega' : 'splinter_anda', 0, 64); }, 0, o.dir);
        return;
      }
      enMundo(o.x, o.y - bote, () => {
        g.scale(1.35, 1.35);
        // cola
        g.strokeStyle = '#d89098'; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, -6); g.quadraticCurveTo(-18, -4, -20, -14); g.stroke();
        // bata granate con cinturón
        RR(-8, -28, 16, 27, '#2a0a10'); RR(-7, -27, 14, 25, '#7a1f2b'); RR(-7, -27, 4, 25, '#9a3040'); RR(-7, -14, 14, 3, '#5a3a20');
        RR(-6, -2, 4, 3, '#8a7a6a'); RR(2, -2, 4, 3, '#8a7a6a');
        // cabeza de rata
        elipse(1, -34, 7, 6.5, '#2a2018'); elipse(1, -34, 6, 5.5, '#8a7a6a');
        elipse(8, -32, 5, 3.5, '#8a7a6a'); elipse(12.5, -32.5, 1.4, 1.3, '#d89098');
        elipse(-3, -40, 3, 3.4, '#d89098'); elipse(-3, -40, 3.6, 4, 'rgba(40,30,20,.35)');
        RR(4, -36, 1.6, 1.6, '#14101a'); RR(3, -30, 6, 1, '#e8e0d0');
        // bigotes y barbita blanca
        g.strokeStyle = '#f0e8e0'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(10, -31); g.lineTo(16, -33); g.moveTo(10, -30); g.lineTo(16, -29); g.stroke();
        elipse(6, -27, 2.5, 2, '#f0e8e0');
        // el palo, que gira al pegar
        g.save(); g.translate(6, -18); g.rotate(-1.3 + palo * 2.3); RR(-1, -22, 2.2, 36, '#2a1a10'); RR(-0.5, -21.5, 1.2, 35, '#c8965a'); g.restore();
      }, 0, o.dir);
    },
  },
  ximo: {   // luces de discoteca, la música y la lluvia de pastillas
    paso(o) {
      o.t++;
      const z = Z(), anchoVista = PW / z;
      if (o.t >= o.sigPastilla && o.t < o.dura - 120) {
        o.sigPastilla += (o.dura - 120) / XIMO_PASTILLAS;
        const x = Math.random() < 0.7 ? J.cam.x + rnd(-0.5, 0.5) * anchoVista : rnd(80, MW - 80);
        J.obj.push({ tipo: 'pastilla', x: clamp(x, 20, MW - 20), y: J.cam.y - PH / z / 2 - 40, vx: rnd(-0.4, 0.4), vy: rnd(1, 2.5), rot: rnd(0, 6), giro: rnd(-0.15, 0.15), cols: [pick(XIMO_COLORES), pick(XIMO_COLORES)], t: 0, activo: true });
      }
      if (o.t % 150 === 0 && o.t < o.dura - 60) { titulo(XIMO_FRASES[o.frase % XIMO_FRASES.length], XIMO_COLORES[(o.frase + 1) % XIMO_COLORES.length], 4, 100); o.frase++; }
      if (!Musica.activa) XimoAudio.para();   // la tecla M también la calla
      if (o.t >= o.dura) { XimoAudio.para(); Musica.toca(o.musica && !String(o.musica).startsWith('ximo') ? o.musica : pick(PELEAS)); o.muerto = true; }
    },
    dibuja(o) {
      // en pantalla: focos que giran desde una bola de espejos, y el color del fondo late con el bombo
      const fade = Math.min(1, o.t / 30, (o.dura - o.t) / 30), beat = Math.floor(o.t / (3600 / 140 / 1));
      const bx = PW / 2, by = PH * 0.07, R = Math.max(PW, PH) * 1.3;
      g.save(); g.globalAlpha = fade;
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = XIMO_COLORES[beat % XIMO_COLORES.length]; g.globalAlpha = fade * (0.1 + 0.06 * Math.max(0, 1 - (o.t % 26) / 10)); g.fillRect(0, 0, PW, PH);
      for (let k = 0; k < 8; k++) {
        const a = o.t * 0.02 * (k % 2 ? 1 : -1.3) + k * Math.PI / 4, ab = 0.09;
        g.globalAlpha = fade * 0.2; g.fillStyle = XIMO_COLORES[(k + beat) % XIMO_COLORES.length];
        g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(a - ab) * R, by + Math.sin(a - ab) * R); g.lineTo(bx + Math.cos(a + ab) * R, by + Math.sin(a + ab) * R); g.closePath(); g.fill();
      }
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = fade;
      // bola de espejos: grande, se balancea y gira; por toda la pantalla pasan los puntitos de luz que refleja
      const rb = 30 * U, bxx = bx + Math.sin(o.t / 50) * 6 * U, im = imagenArma('discoball');
      for (let i = 0; i < 46; i++) {
        const a = i * 2.39996 + o.t * 0.006 * (i % 3 ? 1 : -1), r = (0.15 + ((i * 37) % 100) / 100 * 0.9) * Math.max(PW, PH) * 0.6;
        const px = bxx + Math.cos(a) * r * 1.3, py = by + rb + Math.abs(Math.sin(a)) * r;
        g.globalAlpha = fade * (0.35 + 0.35 * Math.sin(o.t / 7 + i)); g.fillStyle = XIMO_COLORES[(i + beat) % XIMO_COLORES.length];
        g.fillRect(px - 2 * U, py - 2 * U, 4 * U, 4 * U);
      }
      g.globalAlpha = fade;
      g.strokeStyle = '#20202a'; g.lineWidth = 2 * U; g.beginPath(); g.moveTo(bx, 0); g.lineTo(bxx, by - rb); g.stroke();
      if (im) {
        g.save(); g.translate(bxx, by); g.rotate(Math.sin(o.t / 50) * 0.08);
        const w = rb * 2.3, h = im.naturalHeight * w / im.naturalWidth; g.imageSmoothingEnabled = true; g.drawImage(im, -w / 2, -h / 2, w, h);
        g.restore();
      } else {
        g.fillStyle = '#9aa0b0'; g.beginPath(); g.arc(bxx, by, rb, 0, 7); g.fill();
        for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
          if (i * i + j * j > 10) continue;
          const brilla = (i * 7 + j * 3 + Math.floor(o.t / 4)) % 5 === 0;
          g.fillStyle = brilla ? '#ffffff' : (i + j) % 2 ? '#c8d0e0' : '#6a7080'; g.fillRect(bxx + i * rb / 3.5 - rb / 8, by + j * rb / 3.5 - rb / 8, rb / 4.4, rb / 4.4);
        }
      }
      // destellos que van saltando por la bola
      for (let k = 0; k < 3; k++) {
        const f = (o.t + k * 9) % 27 / 27, a = Math.floor((o.t + k * 9) / 27) * 2.1 + k * 2, dx = Math.cos(a) * rb * 0.6, dy = Math.sin(a) * rb * 0.6, q = Math.sin(f * Math.PI) * 7 * U;
        g.globalAlpha = fade * Math.sin(f * Math.PI); g.fillStyle = '#ffffff';
        g.fillRect(bxx + dx - q, by + dy - U * 0.6, 2 * q, U * 1.2); g.fillRect(bxx + dx - U * 0.6, by + dy - q, U * 1.2, 2 * q);
      }
      g.restore();
    },
  },
  pastilla: {
    paso(o) {
      o.t++; o.vy = Math.min(o.vy + G * 0.5, 7); o.rot += o.giro;
      const pasos = Math.ceil(Math.hypot(o.vx, o.vy) / 2);
      for (let i = 0; i < pasos; i++) {
        o.x += o.vx / pasos; o.y += o.vy / pasos;
        if (o.y > AGUA_Y) { chapuzon(o.x, 8); o.muerto = true; return; }
        if (o.y > 0 && (Terreno.solido(o.x, o.y) || cucEn(o.x, o.y, 2))) { explota(o.x, o.y, 46, 22); o.muerto = true; return; }
      }
      if (o.t > 600) o.muerto = true;
    },
    dibuja(o) {
      enMundo(o.x, o.y, () => {
        RR(-7, -3.5, 14, 7, '#14101a');
        RR(-6, -2.5, 6, 5, o.cols[0]); RR(0, -2.5, 6, 5, o.cols[1]); RR(-5, -2, 3, 1, 'rgba(255,255,255,.7)');
      }, o.rot);
    },
  },
});

// ---------------------------------------------------------------------
//  Grupos del menú y orden de destrucción
// ---------------------------------------------------------------------
{
  const quita = id => { for (const gr of GRUPOS) { const i = gr.ids.indexOf(id); if (i >= 0) gr.ids.splice(i, 1); } };
  const grupo = n => GRUPOS.find(gr => gr.nombre === n);
  ['carro', 'nitdelfoc', 'petardobomba'].forEach(quita);
  grupo('LANZAR').ids.push('carro', 'ratolines', 'cuquis', 'splinter');
  grupo('EXPLOSIVOS').ids.splice(1, 0, 'boladrac', 'borracho');   // en dos filas (filasMenu las reparte)
  grupo('SUPERDESTRUCTIVAS').ids = ['nitdelfoc', 'petardobomba', 'caloret', 'ovni', 'ximobayo', 'dana'];
  ARMA.nitdelfoc.super = true; ARMA.petardobomba.super = true;   // ahora también son superdestructivas
}
// Cuánto destroza cada arma (para el orden del progresivo) y cuáles son las más bestias de su grupo.
// Las herramientas tienen números bajos para que vayan saliendo mezcladas con las armas flojas.
const DESTRUCCION = {
  punyo: 1, patada: 1.5, escopeta: 2, coet: 3, trodebac: 3, pasar: 0, toalla: 0,
  paraguas: 1, escalera: 1, pale: 1.5, muelle: 2, ladrillos: 2, patinete: 3, martillo: 3, extintor: 3.5, cuerda: 3.5, alcantarilla: 4, taladro: 4, wallapop: 4.5,
  rusco: 2, hidromiel: 2, moco: 2, cazalla: 2.5, jagger: 2.5, sushi: 3, mierda: 3, humareda: 3.5,
  traca: 4, carro: 4, avioneta: 4.5, ratolines: 5, cuquis: 4.5, boladrac: 3,   /* básica: desde el principio */ borracho: 5, masclet: 5, dron: 5, toxico: 5.5, apisonadora: 6, bombona: 6,
  splinter: 6, castillo: 6.5, mascleta: 7, crema: 7,
  ovni: 7.5, nitdelfoc: 8, petardobomba: 8.5, caloret: 9, ximobayo: 9.5, dana: 10,
};
// las más destructivas de cada grupo: no salen al principio
const FUERTES = new Set(['toxico', 'mascleta', 'crema', 'splinter', 'castillo', 'humareda', 'hidromiel']);
const nivelDe = a => a.especial ? 'especial' : a.super ? 'super' : FUERTES.has(a.id) ? 'fuerte' : 'normal';
{
  // por grupos y, dentro de cada grupo, de menos a más destructiva
  const orden = a => { const gi = GRUPOS.findIndex(gr => gr.nombre === grupoDe(a)), ii = GRUPOS[gi].ids.indexOf(a.id); return gi * 1000 + (ii < 0 ? 500 + ARMAS.indexOf(a) : (DESTRUCCION[a.id] ?? 5) * 20 + ii); };
  const ord = [...ARMAS].sort((a, b) => orden(a) - orden(b));
  ARMAS.length = 0; ARMAS.push(...ord);
}
