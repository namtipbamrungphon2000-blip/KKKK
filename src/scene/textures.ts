import * as THREE from 'three';

/**
 * Procedural CanvasTexture utilities (zero external image files / zero 404s).
 * All color textures explicitly use THREE.SRGBColorSpace and max anisotropy.
 */

function configureColorTexture(canvas: HTMLCanvasElement, maxAnisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy || 4, 8);
  tex.needsUpdate = true;
  return tex;
}

export function createGateMainSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 280;
  const ctx = canvas.getContext('2d')!;

  // Warm cream background with subtle parchment border
  ctx.fillStyle = '#fffbeb';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);

  // Corner leaf ornaments
  ctx.fillStyle = '#15803d';
  const corners: [number, number][] = [
    [54, 54],
    [canvas.width - 54, 54],
    [54, canvas.height - 54],
    [canvas.width - 54, canvas.height - 54],
  ];
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 62px "Prompt", "Noto Sans Thai", sans-serif';
  ctx.fillText('ชีวถี · ศูนย์การเรียนรู้เศรษฐกิจพอเพียง', canvas.width / 2, 108);

  ctx.fillStyle = '#78350f';
  ctx.font = '600 40px "Noto Sans Thai", sans-serif';
  ctx.fillText('แหล่งเรียนรู้เกษตรอินทรีย์และวิถีพอเพียง', canvas.width / 2, 188);

  return configureColorTexture(canvas, maxAnisotropy);
}

export function createCollegeSubSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 220;
  const ctx = canvas.getContext('2d')!;

  // Rich dark wood plaque
  ctx.fillStyle = '#5c2818';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 46px "Prompt", "Noto Sans Thai", sans-serif';
  ctx.fillText('วิทยาลัยเกษตรและเทคโนโลยีพะเยา', canvas.width / 2, 82);

  ctx.fillStyle = '#fcd34d';
  ctx.font = '600 34px "Noto Sans Thai", sans-serif';
  ctx.fillText('ยินดีต้อนรับสู่พื้นที่เรียนรู้ ชีวถี', canvas.width / 2, 148);

  return configureColorTexture(canvas, maxAnisotropy);
}

export function createRestroomSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f0f9ff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  // Male icon (left)
  ctx.fillStyle = '#0369a1';
  ctx.beginPath();
  ctx.arc(140, 74, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(116, 104, 48, 66);
  ctx.fillRect(120, 170, 16, 46);
  ctx.fillRect(144, 170, 16, 46);

  // Divider
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(253, 36, 6, 184);

  // Female icon (right)
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.arc(372, 74, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(352, 104);
  ctx.lineTo(392, 104);
  ctx.lineTo(410, 174);
  ctx.lineTo(334, 174);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(352, 174, 15, 42);
  ctx.fillRect(377, 174, 15, 42);

  return configureColorTexture(canvas, maxAnisotropy);
}

export function createSmallPlaqueTexture(
  title: string,
  bgHex: string,
  textHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = textHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textHex;
  ctx.font = 'bold 54px "Prompt", "Noto Sans Thai", sans-serif';
  ctx.fillText(title, canvas.width / 2, canvas.height / 2 + 2);

  return configureColorTexture(canvas, maxAnisotropy);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(15, 35, 18, 0.38)');
  grad.addColorStop(0.6, 'rgba(15, 35, 18, 0.14)');
  grad.addColorStop(1, 'rgba(15, 35, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createGrassPatternTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Cheerful bright meadow green matching the reference poster
  ctx.fillStyle = '#a3d977';
  ctx.fillRect(0, 0, 512, 512);

  const patches = [
    'rgba(134, 198, 85, 0.35)',
    'rgba(182, 228, 124, 0.35)',
    'rgba(116, 184, 72, 0.25)',
  ];
  // Deterministic pseudo-random patches so no flicker
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = patches[i % patches.length];
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 10 + rand() * 28;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = configureColorTexture(canvas, maxAnisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  return tex;
}
