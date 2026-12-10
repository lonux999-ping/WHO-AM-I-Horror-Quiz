// ============================================================================
// MAIN: titik masuk. Menyiapkan game dan menampilkan fallback bila WebGL
// tidak tersedia atau inisialisasi gagal.
// ============================================================================

import { Game } from './game.js';

const app = document.getElementById('app');
const fallback = document.getElementById('webgl-fallback');

function showFallback(message) {
  if (fallback) {
    fallback.classList.remove('hidden');
    const detail = document.getElementById('webgl-error');
    if (detail) detail.textContent = message;
  }
}

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch (error) {
    return false;
  }
}

try {
  if (!hasWebGL()) throw new Error('WebGL tidak tersedia di browser ini.');
  const game = new Game(app);
  game.init();
  // Referensi global berguna untuk debugging dan pengujian otomatis.
  window.__WHOAMI_GAME__ = game;
} catch (error) {
  console.error('[WHO AM I?] Gagal memulai game:', error);
  showFallback(error?.message ?? String(error));
}
