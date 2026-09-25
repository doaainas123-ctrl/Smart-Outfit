/**
 * imageService — prepares an uploaded clothing photo.
 *
 * Every photo is fitted into one standard frame: 600 x 800 px (portrait 3:4),
 * the item centred on a white background, saved as JPEG. So every item image
 * in the app has the same size and shape, and each photo stays small
 * (~60–120 KB) instead of several MB — important for localStorage and for
 * the PostgreSQL "image" column.
 */

import { PALETTE } from './colourMatchingService.js';

export const IMAGE_WIDTH = 600;
export const IMAGE_HEIGHT = 800;
export const MAX_UPLOAD_MB = 10;

/**
 * Read an image File and return a normalised 600x800 JPEG data URL.
 * @param {File} file
 * @returns {Promise<string>}
 */
export function prepareItemImage(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose an image file (JPG or PNG).'));
      return;
    }
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      reject(new Error('That photo is larger than ' + MAX_UPLOAD_MB + ' MB — please choose a smaller one.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('That file is not a readable image.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = IMAGE_WIDTH;
        canvas.height = IMAGE_HEIGHT;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, IMAGE_WIDTH, IMAGE_HEIGHT);
        // "contain": scale the whole garment into the frame, never crop it.
        const scale = Math.min(IMAGE_WIDTH / img.width, IMAGE_HEIGHT / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (IMAGE_WIDTH - w) / 2, (IMAGE_HEIGHT - h) / 2, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/** '#rrggbb' -> [r, g, b] */
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Detect the garment's main colour from its photo and return the closest
 * palette key ('white', 'navy', 'camel', ...). The generator then scores
 * outfits on the colour of the real item, not only on what the user picked.
 *
 * How: the photo is shrunk to 60x80, the white frame / plain background
 * (near-white pixels) is ignored, the remaining garment pixels are averaged,
 * and the average is matched to the nearest palette colour (RGB distance).
 * If almost everything is near-white, the garment itself is white.
 *
 * @param {string} dataUrl  a photo from prepareItemImage()
 * @returns {Promise<string>} palette key
 */
export function detectColour(dataUrl) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onerror = () => resolve('white');
    image.onload = () => {
      const w = 60;
      const h = 80;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0, w, h);
      const { data } = ctx.getImageData(0, 0, w, h);

      let r = 0, g = 0, b = 0, count = 0;
      for (let i = 0; i < data.length; i += 4) {
        const [pr, pg, pb, alpha] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
        if (alpha < 128) continue;
        if (pr > 232 && pg > 232 && pb > 232) continue;   // background / frame
        r += pr; g += pg; b += pb; count += 1;
      }
      // Fewer than 4% garment pixels: the item is white on a white background.
      if (count < (w * h) * 0.04) { resolve('white'); return; }
      const avg = [r / count, g / count, b / count];

      let best = 'black';
      let bestDistance = Infinity;
      Object.entries(PALETTE).forEach(([key, entry]) => {
        const [cr, cg, cb] = hexToRgb(entry.hex);
        // Weighted RGB distance (human eyes are most sensitive to green).
        const d = 2 * (avg[0] - cr) ** 2 + 4 * (avg[1] - cg) ** 2 + 3 * (avg[2] - cb) ** 2;
        if (d < bestDistance) { bestDistance = d; best = key; }
      });
      resolve(best);
    };
    image.src = dataUrl;
  });
}