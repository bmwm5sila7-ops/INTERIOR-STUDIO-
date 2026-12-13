import * as THREE from 'three';
import type { MaterialOption } from '../types/studio';

const textureCache = new Map<string, THREE.CanvasTexture>();

function createSeededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getProceduralTexture(
  material: MaterialOption,
  repeatX = 2,
  repeatY = 2,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const cacheKey = `${material.id}_${repeatX.toFixed(2)}_${repeatY.toFixed(2)}`;
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededRandom(hashString(material.id));

  const primary = material.color;
  const secondary = material.secondaryColor || material.color;

  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, size, size);

  switch (material.pattern) {
    case 'oak_parquet': {
      // Chevron / Herringbone inspired architectural plank layout
      const rows = 8;
      const cols = 4;
      const plankW = size / cols;
      const plankH = size / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * plankW + (r % 2 === 0 ? 0 : plankW * 0.5);
          const y = r * plankH;
          const toneShift = (rand() - 0.5) * 18;
          ctx.fillStyle = adjustHex(primary, toneShift);
          ctx.fillRect(x % size, y, plankW - 2, plankH - 2);
          if ((x + plankW) > size) {
            ctx.fillRect(0, y, (x + plankW) - size - 2, plankH - 2);
          }
          // Subtle wood grain lines
          ctx.strokeStyle = adjustHex(secondary, -8);
          ctx.lineWidth = 1;
          ctx.globalAlpha = 0.25;
          for (let g = 0; g < 6; g++) {
            const gy = y + 6 + rand() * (plankH - 12);
            ctx.beginPath();
            ctx.moveTo(x % size, gy);
            ctx.lineTo(((x % size) + plankW - 4), gy + (rand() - 0.5) * 3);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
      }
      break;
    }

    case 'walnut_plank':
    case 'oak_wood':
    case 'walnut_wood': {
      const planks = material.pattern === 'walnut_plank' ? 6 : 4;
      const plankH = size / planks;
      for (let p = 0; p < planks; p++) {
        const y = p * plankH;
        ctx.fillStyle = adjustHex(primary, (rand() - 0.5) * 14);
        ctx.fillRect(0, y, size, plankH - 2);
        // Wood seams
        ctx.fillStyle = adjustHex(secondary, -16);
        ctx.fillRect(0, y + plankH - 2, size, 2);
        // Organic grain streaks
        ctx.strokeStyle = secondary;
        ctx.globalAlpha = 0.28;
        for (let i = 0; i < 14; i++) {
          const gy = y + rand() * (plankH - 4);
          ctx.lineWidth = 1 + rand() * 1.5;
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(
            size * 0.33,
            gy + (rand() - 0.5) * 8,
            size * 0.66,
            gy + (rand() - 0.5) * 8,
            size,
            gy,
          );
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      break;
    }

    case 'travertine': {
      // Soft limestone tile grid + mineral veining
      const tiles = 2;
      const tileS = size / tiles;
      for (let r = 0; r < tiles; r++) {
        for (let c = 0; c < tiles; c++) {
          ctx.fillStyle = adjustHex(primary, (rand() - 0.5) * 8);
          ctx.fillRect(c * tileS, r * tileS, tileS - 2, tileS - 2);
        }
      }
      ctx.strokeStyle = secondary;
      ctx.globalAlpha = 0.3;
      for (let i = 0; i < 45; i++) {
        const y = rand() * size;
        ctx.lineWidth = 1 + rand() * 2.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y + (rand() - 0.5) * 10);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.2;
      for (let i = 0; i < 140; i++) {
        ctx.fillStyle = rand() > 0.5 ? secondary : '#ffffff';
        ctx.fillRect(rand() * size, rand() * size, 2 + rand() * 6, 1.5);
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'terrazzo': {
      ctx.fillStyle = primary;
      ctx.fillRect(0, 0, size, size);
      const chipColors = ['#9A8F80', '#C9B9A6', '#5A5B56', '#D9CFC1', '#7A6B5C'];
      for (let i = 0; i < 240; i++) {
        const cx = rand() * size;
        const cy = rand() * size;
        const radius = 3 + rand() * 8;
        ctx.fillStyle = chipColors[Math.floor(rand() * chipColors.length)];
        ctx.beginPath();
        const sides = 4 + Math.floor(rand() * 3);
        for (let s = 0; s < sides; s++) {
          const angle = (s / sides) * Math.PI * 2 + rand() * 0.4;
          const r = radius * (0.65 + rand() * 0.5);
          const px = cx + Math.cos(angle) * r;
          const py = cy + Math.sin(angle) * r;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'limewash':
    case 'plaster':
    case 'concrete': {
      // Soft mineral clouding
      for (let i = 0; i < 55; i++) {
        const gx = rand() * size;
        const gy = rand() * size;
        const rad = 35 + rand() * 85;
        const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, rad);
        grad.addColorStop(0, rand() > 0.5 ? secondary : adjustHex(primary, 6));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.14;
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);
      }
      ctx.globalAlpha = 0.08;
      for (let i = 0; i < 600; i++) {
        ctx.fillStyle = rand() > 0.5 ? '#ffffff' : '#000000';
        ctx.fillRect(rand() * size, rand() * size, 2, 2);
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'boucle':
    case 'linen':
    case 'wool_rug': {
      const step = material.pattern === 'boucle' ? 6 : 4;
      ctx.globalAlpha = 0.22;
      for (let y = 0; y < size; y += step) {
        ctx.strokeStyle = y % (step * 2) === 0 ? secondary : adjustHex(primary, 8);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      }
      for (let x = 0; x < size; x += step) {
        ctx.strokeStyle = x % (step * 2) === 0 ? secondary : adjustHex(primary, -6);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, size);
        ctx.stroke();
      }
      if (material.pattern === 'boucle') {
        ctx.globalAlpha = 0.18;
        for (let i = 0; i < 450; i++) {
          ctx.fillStyle = rand() > 0.5 ? '#ffffff' : secondary;
          ctx.beginPath();
          ctx.arc(rand() * size, rand() * size, 1.5 + rand() * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'leather': {
      ctx.globalAlpha = 0.12;
      for (let i = 0; i < 180; i++) {
        const cx = rand() * size;
        const cy = rand() * size;
        ctx.fillStyle = rand() > 0.5 ? secondary : adjustHex(primary, 10);
        ctx.beginPath();
        ctx.arc(cx, cy, 8 + rand() * 20, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'brass':
    case 'matte_steel': {
      ctx.globalAlpha = 0.15;
      for (let y = 0; y < size; y += 2) {
        ctx.fillStyle = rand() > 0.5 ? secondary : adjustHex(primary, 12);
        ctx.fillRect(0, y, size, 1);
      }
      ctx.globalAlpha = 1;
      break;
    }

    default:
      break;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.needsUpdate = true;

  textureCache.set(cacheKey, texture);
  return texture;
}

function adjustHex(hex: string, delta: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + delta));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + delta));
  const b = Math.min(255, Math.max(0, (num & 255) + delta));
  return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
}

export function disposeCachedTextures(): void {
  textureCache.forEach((tex) => tex.dispose());
  textureCache.clear();
}
