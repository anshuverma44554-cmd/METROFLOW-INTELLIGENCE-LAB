/*
 * Offline procedural architectural textures generated on offscreen canvases.
 * Zero remote images, zero external URLs, disposable cleanly via texture.dispose().
 */

import * as THREE from 'three';

function seededRand(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Generates an architectural cast-concrete / terrazzo texture with panel seams.
 */
export function createConcreteTexture(baseHex = '#1e2432', seamHex = '#121620', repeatX = 6, repeatY = 3) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Fine mineral aggregate speckling
  for (let i = 0; i < 3600; i += 1) {
    const x = seededRand(i * 3.1) * size;
    const y = seededRand(i * 7.7) * size;
    const bright = seededRand(i * 11.3) > 0.5;
    ctx.fillStyle = bright ? 'rgba(247, 244, 236, 0.032)' : 'rgba(6, 8, 14, 0.05)';
    ctx.fillRect(x, y, 1.6, 1.6);
  }

  // Subtle cast architectural tile seams
  ctx.strokeStyle = seamHex;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, size - 2, size - 2);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.strokeStyle = 'rgba(233, 216, 180, 0.05)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a fine brushed-metallic aluminum texture for the luxury metro train shell.
 */
export function createBrushedMetalTexture(baseHex = '#e6e1d7') {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // Fine horizontal grain brushing
  for (let y = 0; y < h; y += 1) {
    const alpha = 0.015 + seededRand(y * 19.3) * 0.035;
    ctx.fillStyle = seededRand(y * 5.7) > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(16,21,34,${alpha})`;
    ctx.fillRect(0, y, w, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
