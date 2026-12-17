'use strict';
// =====================================================================
//  2026-12-17: LA TOMATINA (superdestructiva). El jugador tiene un tomate gordo en la mano, abajo en
//  medio de la pantalla, como si lo tuviera desde fuera. La pantalla se mueve con las flechas y además
//  va dando bandazos sola. Al disparar, el tomate sale hacia lo que haya en el centro de la pantalla y
//  revienta como un masclet. Son 10 tomates.
// =====================================================================
const TOMATES_N = 10, TOMATINA_TIEMPO = 12.5 * 60, TOMATE_VUELO = 20, TOMATE_R = 74, TOMATE_DAÑO = 75,
  TOMATINA_MUEVE = 0.9, TOMATINA_BANDAZO = 0.35, TOMATINA_VMAX = 9, TOMATE_MANO = 0.26, TOMATINA_ZOOM = 1.5, TOMATE_MIRA_ESPERA = 50;
{
  const a = { id: 'tomatina', nombre: 'LA TOMATINA', tipo: 'usa', municion: 0, super: true, desc: 'TIENES 10 TOMATES EN LA MANO. MUEVE LA PANTALLA CON LAS FLECHAS (ELLA TAMBIÉN SE MUEVE SOLA) Y DISPARA: EL TOMATE VA AL CENTRO DE LA PANTALLA Y REVIENTA COMO UN MASCLET.' };
  ARMAS.push(a); ARMA[a.id] = a; SPEC_IMG.tomatina = { t: 30 };
}

Object.assign(ESP, {
  tomatina(c) {
    // la cámara se acerca: si se viera el mapa entero no tendría hacia dónde moverse
    J.cam.z = Math.max(J.cam.z, TOMATINA_ZOOM); J.manual = 0;
    J.obj.push({ tipo: 'tomatina', control: true, camara: true, activo: true, lista: true, x: J.cam.x, y: J.cam.y, vx: 0, vy: 0, quedan: TOMATES_N, espera: 0, t: 0 });
    rotulo('¡LA TOMATINA!', c.x, c.y - ALTO_CUC - 30, { tam: 2, col: '#ff3a2a', vida: 90 });
    SONIDO.especial();
    return 'carro';   // se juega en la fase de control: mientras, el tiempo del turno no corre
  },
});

// el tomate dibujado en la pantalla (sin pasar por el mundo): la imagen del icono, o uno pintado
function pintaTomate(x, y, tam, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot);
  const im = imagenArma('tomatina');
  if (im) { g.imageSmoothingEnabled = false; const h = tam * im.naturalHeight / im.naturalWidth; g.drawImage(im, -tam / 2, -h / 2, tam, h); }
  else { const r = tam / 2; elipse(0, 0, r, r * 0.9, '#1a0f1f'); elipse(0, 0, r * 0.9, r * 0.8, '#e8201a'); elipse(-r * 0.3, -r * 0.3, r * 0.25, r * 0.2, '#ff9a80'); RR(-r * 0.1, -r, r * 0.2, r * 0.3, '#2f8a2a'); }
  g.restore();
}

Object.assign(OBJETOS, {
  tomatina: {
    paso(o) {
      o.t++;
      if (o.acabada) { if (!J.obj.some(t => t.tipo === 'tomatazo')) { o.muerto = true; o.control = false; } return; }
      // la pantalla: las flechas la mueven y además da bandazos sola (como un pulso que tiembla)
      const empuje = TOMATINA_MUEVE / Math.sqrt(J.cam.z);
      if (Entrada.tiene('izq')) o.vx -= empuje; if (Entrada.tiene('der')) o.vx += empuje;
      if (Entrada.tiene('arr')) o.vy -= empuje; if (Entrada.tiene('aba')) o.vy += empuje;
      if (o.t % 40 === 1) { o.ax = rnd(-1, 1); o.ay = rnd(-1, 1); }   // cada poco cambia hacia dónde tira
      o.vx += (o.ax || 0) * TOMATINA_BANDAZO + rnd(-0.25, 0.25); o.vy += (o.ay || 0) * TOMATINA_BANDAZO * 0.7 + rnd(-0.2, 0.2);
      o.vx = clamp(o.vx * 0.9, -TOMATINA_VMAX, TOMATINA_VMAX); o.vy = clamp(o.vy * 0.9, -TOMATINA_VMAX, TOMATINA_VMAX);
      o.x = clamp(o.x + o.vx, 0, MW); o.y = clamp(o.y + o.vy, 0, AGUA_Y);
      o.hx = o.x; o.hy = o.y + 40;   // que la cámara se centre justo aquí
      J.manual = 0;   // la cámara sigue a la mira aunque se haya movido a mano
      if (o.espera > 0) o.espera--;
      // la mira: normalmente en el centro de la pantalla. Al tirar se queda clavada donde va el tomate
      // hasta que revienta y se ve el efecto; luego vuelve al centro, y hasta que no llega no se puede tirar
      if (o.mx === undefined) { o.mx = J.cam.x; o.my = J.cam.y; }
      if (o.clavada > 0) o.clavada--;
      else if (!o.lista) {
        o.mx = lerp(o.mx, J.cam.x, 0.25); o.my = lerp(o.my, J.cam.y, 0.25);
        if (Math.hypot(o.mx - J.cam.x, o.my - J.cam.y) * Z() < 7 * U) o.lista = true;
      }
      if (o.lista) { o.mx = J.cam.x; o.my = J.cam.y; }
      // disparar: el tomate va hacia donde está la mira
      if (Entrada.pulsa('fuego') && o.lista && o.espera === 0 && o.quedan > 0 && o.t > 15) {
        o.quedan--; o.espera = TOMATE_VUELO + 8; o.lista = false; o.clavada = TOMATE_VUELO + TOMATE_MIRA_ESPERA;
        J.obj.push({ tipo: 'tomatazo', tx: o.mx, ty: o.my, t: 0, rot: rnd(-0.5, 0.5), activo: true });
        tono(500, 200, 0.15, 'triangle', 0.06); chasquido(0.08, 0.15, 600);
      }
      if (o.quedan === 0 || o.t > TOMATINA_TIEMPO) { o.acabada = true; o.camara = false; }
    },
    dibuja() {},   // se pinta encima de todo, después del marcador (ver abajo)
    encima(o) {
      if (o.acabada) return;
      // la mira va donde apunta (la cámara la sigue, así que casi siempre está en el centro)
      const [cx, cy] = aPantalla(o.mx ?? J.cam.x, o.my ?? J.cam.y), r = 16 * U;
      const mira = () => { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.moveTo(cx - r * 1.6, cy); g.lineTo(cx - r * 0.5, cy); g.moveTo(cx + r * 0.5, cy); g.lineTo(cx + r * 1.6, cy); g.moveTo(cx, cy - r * 1.6); g.lineTo(cx, cy - r * 0.5); g.moveTo(cx, cy + r * 0.5); g.lineTo(cx, cy + r * 1.6); g.stroke(); };
      g.strokeStyle = 'rgba(20,12,24,.7)'; g.lineWidth = 2 * U; mira();
      g.strokeStyle = o.lista ? '#ff3a2a' : '#c8b8b8'; g.lineWidth = U; mira();   // gris: todavía no se puede tirar
      // el tomate en la mano, abajo: al tirarlo baja y vuelve a subir el siguiente
      if (o.quedan > 0) {
        const tam = PH * TOMATE_MANO, baja = o.espera / (TOMATE_VUELO + 8);
        pintaTomate(PW / 2, PH - tam * 0.55 + baja * tam + Math.sin(o.t / 9) * 3 * U, tam, Math.sin(o.t / 23) * 0.08);
      }
      txt('TOMATES: ' + o.quedan, PW - 14 * U, PH - 76 * U, { tam: 1.5, col: '#ff6a50', alinea: 'der', sombra: true });
      txt(String(Math.max(0, Math.ceil((TOMATINA_TIEMPO - o.t) / 60))), PW - 14 * U, PH - 58 * U, { tam: 1.5, col: '#ffffff', alinea: 'der', sombra: true });
    },
  },
  tomatazo: {
    paso(o) {
      o.t++;
      if (o.t < TOMATE_VUELO) return;
      // revienta como un masclet, y lo pinta todo de tomate
      explota(o.tx, o.ty, TOMATE_R, TOMATE_DAÑO, { texto: pick(['¡TOMATAZO!', '¡CHOOOF!', '¡SPLAT!']) });
      for (let i = 0; i < 50; i++) {
        const a = rnd(0, 6.28), v = rnd(1, 7);
        particula({ tipo: 'gota', x: o.tx, y: o.ty, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, g: G, r: rnd(2, 4.5), vida: rnd(50, 90), col: pick(['#e8201a', '#c8100a', '#ff4a30', '#ff7a50', '#f4e0a0']) });
      }
      tono(160, 50, 0.2, 'sawtooth', 0.06);
      o.muerto = true;
    },
    dibuja(o) {
      // de abajo de la pantalla al punto elegido, cada vez más pequeño (se aleja hacia el fondo)
      const p = Math.min(1, o.t / TOMATE_VUELO), e = 1 - (1 - p) * (1 - p);
      const [ex, ey] = aPantalla(o.tx, o.ty), x0 = PW / 2, y0 = PH - PH * TOMATE_MANO * 0.55;
      const x = lerp(x0, ex, e), y = lerp(y0, ey, e) - Math.sin(p * Math.PI) * PH * 0.12;
      pintaTomate(x, y, lerp(PH * TOMATE_MANO, 16 * Z(), e), o.rot + p * 4);
    },
  },
});

// el tomate en la mano y la mira van por encima del marcador: se pintan después de toda la partida
addEventListener('load', () => {
  const antes = dibujaPartida;
  dibujaPartida = function (...a) {
    antes.apply(this, a);
    for (const o of J.obj) if (o.tipo === 'tomatina' && !o.muerto) OBJETOS.tomatina.encima(o);
  };
});

{
  const grupo = n => GRUPOS.find(gr => gr.nombre === n);
  grupo('SUPERDESTRUCTIVAS').ids.push('tomatina');
  Object.assign(DESTRUCCION, { tomatina: 8.3 });
  const orden = a => { const gi = GRUPOS.findIndex(gr => gr.nombre === grupoDe(a)), ii = GRUPOS[gi].ids.indexOf(a.id); return gi * 1000 + (ii < 0 ? 500 + ARMAS.indexOf(a) : (DESTRUCCION[a.id] ?? 5) * 20 + ii); };
  const ord = [...ARMAS].sort((a, b) => orden(a) - orden(b));
  ARMAS.length = 0; ARMAS.push(...ord);
}
