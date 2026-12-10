// ============================================================================
// TEKSTUR PROSEDURAL
// Semua tekstur digambar di <canvas> saat runtime, jadi tidak ada file gambar
// eksternal yang bisa hilang / rusak path-nya di GitHub Pages.
// ============================================================================

import * as THREE from 'three';

function createCanvas(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function makeTexture(size, draw, { repeatX = 1, repeatY = 1, colorSpace = true } = {}) {
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');
  draw(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  if (colorSpace) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function noise(ctx, size, amount, alpha, color = '0,0,0') {
  for (let i = 0; i < amount; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random() * 2.2 + 0.3;
    ctx.fillStyle = `rgba(${color},${Math.random() * alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function stain(ctx, x, y, r, color = 'rgba(20,16,10,0.16)') {
  const gradient = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** Wallpaper tua: garis vertikal kusam, noda lembap, dan cat mengelupas. */
export function makeWallpaperTexture() {
  return makeTexture(512, (ctx, size) => {
    ctx.fillStyle = '#3b3529';
    ctx.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += 24) {
      ctx.fillStyle = x % 48 === 0 ? 'rgba(90,79,55,0.35)' : 'rgba(52,46,34,0.5)';
      ctx.fillRect(x, 0, 12, size);
    }
    for (let i = 0; i < 26; i++) {
      stain(ctx, Math.random() * size, Math.random() * size, 20 + Math.random() * 80, 'rgba(28,24,14,0.22)');
    }
    // Noda lembap kehijauan
    for (let i = 0; i < 8; i++) {
      stain(ctx, Math.random() * size, Math.random() * size, 15 + Math.random() * 40, 'rgba(50,66,40,0.25)');
    }
    // Cat mengelupas
    for (let i = 0; i < 14; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const w = 8 + Math.random() * 34;
      const h = 6 + Math.random() * 26;
      ctx.fillStyle = 'rgba(24,21,17,0.75)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y + Math.random() * 6);
      ctx.lineTo(x + w * 0.7, y + h);
      ctx.lineTo(x + Math.random() * 5, y + h * 0.8);
      ctx.closePath();
      ctx.fill();
    }
    // Retakan
    ctx.strokeStyle = 'rgba(10,9,7,0.4)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      let x = Math.random() * size;
      let y = Math.random() * size;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 7; s++) {
        x += (Math.random() - 0.5) * 28;
        y += Math.random() * 20;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    noise(ctx, size, 1400, 0.16);
  }, { repeatX: 2.2, repeatY: 1.4 });
}

/** Lantai papan kayu tua. */
export function makeWoodFloorTexture() {
  return makeTexture(512, (ctx, size) => {
    ctx.fillStyle = '#2b2119';
    ctx.fillRect(0, 0, size, size);
    const plankH = 64;
    for (let row = 0; row < size / plankH; row++) {
      const y = row * plankH;
      ctx.fillStyle = row % 2 ? '#3a2c20' : '#33261b';
      ctx.fillRect(0, y, size, plankH - 2);
      ctx.fillStyle = 'rgba(12,9,6,0.85)';
      ctx.fillRect(0, y + plankH - 2, size, 2);
      // Sambungan papan
      const offset = (row % 3) * 170 + 40;
      ctx.fillRect(offset, y, 2, plankH);
      // Serat kayu
      for (let i = 0; i < 22; i++) {
        ctx.strokeStyle = `rgba(${20 + Math.random() * 30},${14 + Math.random() * 20},${8 + Math.random() * 12},${0.15 + Math.random() * 0.25})`;
        ctx.lineWidth = 0.6 + Math.random() * 1.4;
        ctx.beginPath();
        const gy = y + Math.random() * plankH;
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(size * 0.3, gy + (Math.random() - 0.5) * 10, size * 0.6, gy + (Math.random() - 0.5) * 10, size, gy + (Math.random() - 0.5) * 4);
        ctx.stroke();
      }
      // Knot
      if (row % 2 === 0) {
        const kx = 100 + Math.random() * 300;
        const ky = y + 20 + Math.random() * 20;
        ctx.fillStyle = 'rgba(18,12,8,0.7)';
        ctx.beginPath();
        ctx.ellipse(kx, ky, 7, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (let i = 0; i < 12; i++) stain(ctx, Math.random() * size, Math.random() * size, 20 + Math.random() * 60, 'rgba(8,6,4,0.28)');
    noise(ctx, size, 1800, 0.2);
  }, { repeatX: 7, repeatY: 5 });
}

/** Plafon plester retak. */
export function makeCeilingTexture() {
  return makeTexture(256, (ctx, size) => {
    ctx.fillStyle = '#26231e';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 10; i++) stain(ctx, Math.random() * size, Math.random() * size, 20 + Math.random() * 50, 'rgba(10,9,7,0.3)');
    ctx.strokeStyle = 'rgba(9,8,6,0.5)';
    for (let i = 0; i < 5; i++) {
      let x = Math.random() * size;
      let y = Math.random() * size;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 6; s++) {
        x += (Math.random() - 0.5) * 40;
        y += Math.random() * 26;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    noise(ctx, size, 900, 0.14);
  }, { repeatX: 6, repeatY: 5 });
}

/** Ubin kamar mandi kotor. */
export function makeTileTexture() {
  return makeTexture(256, (ctx, size) => {
    ctx.fillStyle = '#1d2420';
    ctx.fillRect(0, 0, size, size);
    const t = 64;
    for (let y = 0; y < size; y += t) {
      for (let x = 0; x < size; x += t) {
        const shade = 46 + Math.random() * 18;
        ctx.fillStyle = `rgb(${shade - 8},${shade + 4},${shade - 2})`;
        ctx.fillRect(x + 2, y + 2, t - 4, t - 4);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(x, y, t, 2);
        ctx.fillRect(x, y, 2, t);
      }
    }
    for (let i = 0; i < 14; i++) stain(ctx, Math.random() * size, Math.random() * size, 10 + Math.random() * 50, 'rgba(16,20,10,0.4)');
    noise(ctx, size, 1200, 0.22);
  }, { repeatX: 3, repeatY: 3 });
}

/** Kertas soal tua dengan tanda tanya dan coretan. */
export function makePaperTexture() {
  return makeTexture(256, (ctx, size) => {
    ctx.fillStyle = '#cbbf9f';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 20; i++) stain(ctx, Math.random() * size, Math.random() * size, 10 + Math.random() * 40, 'rgba(92,70,38,0.16)');
    // Tepi terbakar / kotor
    const edge = ctx.createLinearGradient(0, 0, size, size);
    edge.addColorStop(0, 'rgba(70,52,24,0.5)');
    edge.addColorStop(0.2, 'rgba(70,52,24,0)');
    edge.addColorStop(0.8, 'rgba(70,52,24,0)');
    edge.addColorStop(1, 'rgba(70,52,24,0.55)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, size, size);
    // Garis tulisan
    ctx.strokeStyle = 'rgba(52,38,22,0.4)';
    ctx.lineWidth = 2;
    for (let y = 150; y < 236; y += 16) {
      ctx.beginPath();
      ctx.moveTo(32, y);
      ctx.lineTo(32 + 130 + Math.random() * 60, y + (Math.random() - 0.5) * 3);
      ctx.stroke();
    }
    // Tanda tanya besar
    ctx.fillStyle = 'rgba(48,30,20,0.85)';
    ctx.font = 'bold 120px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', size / 2, 86);
    noise(ctx, size, 500, 0.12);
  });
}

/** Kain kafan kotor untuk pocong. */
export function makeClothTexture() {
  return makeTexture(256, (ctx, size) => {
    ctx.fillStyle = '#b8b2a0';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 40; i++) stain(ctx, Math.random() * size, Math.random() * size, 10 + Math.random() * 46, 'rgba(58,52,38,0.2)');
    for (let i = 0; i < 16; i++) stain(ctx, Math.random() * size, Math.random() * size, 6 + Math.random() * 22, 'rgba(70,34,24,0.16)');
    // Lipatan kain
    ctx.strokeStyle = 'rgba(74,68,54,0.35)';
    for (let i = 0; i < 22; i++) {
      ctx.lineWidth = 1 + Math.random() * 2;
      ctx.beginPath();
      const x = Math.random() * size;
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + (Math.random() - 0.5) * 40, size * 0.33, x + (Math.random() - 0.5) * 40, size * 0.66, x + (Math.random() - 0.5) * 20, size);
      ctx.stroke();
    }
    noise(ctx, size, 1400, 0.16);
  }, { repeatX: 2, repeatY: 2 });
}

/** Jendela berdebu dengan cahaya bulan. */
export function makeWindowTexture() {
  return makeTexture(256, (ctx, size) => {
    const grad = ctx.createRadialGradient(size * 0.6, size * 0.35, 5, size * 0.6, size * 0.35, size * 0.8);
    grad.addColorStop(0, '#4a5b63');
    grad.addColorStop(0.4, '#1c2830');
    grad.addColorStop(1, '#070b0d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    // Bulan samar
    ctx.fillStyle = 'rgba(180,190,175,0.5)';
    ctx.beginPath();
    ctx.arc(size * 0.63, size * 0.32, 16, 0, Math.PI * 2);
    ctx.fill();
    // Kaca kotor
    for (let i = 0; i < 24; i++) stain(ctx, Math.random() * size, Math.random() * size, 10 + Math.random() * 50, 'rgba(20,24,20,0.25)');
    // Rangka jendela
    ctx.fillStyle = '#1b1611';
    ctx.fillRect(size / 2 - 5, 0, 10, size);
    ctx.fillRect(0, size / 2 - 5, size, 10);
    ctx.fillRect(0, 0, size, 8);
    ctx.fillRect(0, size - 8, size, 8);
    ctx.fillRect(0, 0, 8, size);
    ctx.fillRect(size - 8, 0, 8, size);
    noise(ctx, size, 700, 0.2);
  });
}

/** Kayu furnitur gelap. */
export function makeFurnitureWoodTexture() {
  return makeTexture(256, (ctx, size) => {
    ctx.fillStyle = '#33241a';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = `rgba(${15 + Math.random() * 30},${10 + Math.random() * 20},${6 + Math.random() * 12},${0.2 + Math.random() * 0.3})`;
      ctx.lineWidth = 0.6 + Math.random() * 2;
      const y = Math.random() * size;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(size * 0.3, y + (Math.random() - 0.5) * 14, size * 0.6, y + (Math.random() - 0.5) * 14, size, y + (Math.random() - 0.5) * 8);
      ctx.stroke();
    }
    for (let i = 0; i < 6; i++) stain(ctx, Math.random() * size, Math.random() * size, 10 + Math.random() * 40, 'rgba(8,5,3,0.35)');
    noise(ctx, size, 800, 0.18);
  }, { repeatX: 1, repeatY: 1 });
}

/** Logam berkarat untuk gembok dan rantai. */
export function makeMetalTexture() {
  return makeTexture(128, (ctx, size) => {
    ctx.fillStyle = '#4a443c';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 60; i++) {
      const r = Math.random() * 3 + 0.5;
      ctx.fillStyle = `rgba(${90 + Math.random() * 40},${50 + Math.random() * 25},${20 + Math.random() * 15},${0.2 + Math.random() * 0.5})`;
      ctx.beginPath();
      ctx.arc(Math.random() * size, Math.random() * size, r, 0, Math.PI * 2);
      ctx.fill();
    }
    noise(ctx, size, 500, 0.25);
  });
}

/** Wajah pocong pucat untuk ditempel di kepala. */
export function makeFaceTexture() {
  return makeTexture(256, (ctx, size) => {
    ctx.fillStyle = '#b9b3a2';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 18; i++) stain(ctx, Math.random() * size, Math.random() * size, 10 + Math.random() * 40, 'rgba(52,48,40,0.22)');
    // Mata cekung
    ctx.fillStyle = '#0a0908';
    ctx.beginPath();
    ctx.ellipse(size * 0.36, size * 0.42, 22, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(size * 0.64, size * 0.42, 22, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    // Titik mata pucat
    ctx.fillStyle = 'rgba(190,180,150,0.7)';
    ctx.beginPath();
    ctx.arc(size * 0.36, size * 0.44, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(size * 0.64, size * 0.44, 4, 0, Math.PI * 2);
    ctx.fill();
    // Mulut terbuka
    ctx.fillStyle = '#140c0a';
    ctx.beginPath();
    ctx.ellipse(size * 0.5, size * 0.7, 20, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    // Jahitan
    ctx.strokeStyle = 'rgba(60,48,38,0.6)';
    ctx.lineWidth = 2;
    for (let x = 30; x < size - 30; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 20);
      ctx.lineTo(x + 8, 30);
      ctx.stroke();
    }
    noise(ctx, size, 600, 0.14);
  });
}
