// Field check: how much of a field may get fertiliser once a strip along streams, hedges and woods stays free.
// Areas come from a 1 m grid (data/field.png) laid over the map sheet:
// red = distance to the nearest stream, hedge or wood in quarter metres, green = grassland.
const E0 = 2685000, N1 = 1221600, SIZE = 2000;

// WGS84 to Swiss LV95 with swisstopo's approximate formulas (within a few centimetres here)
export function toLV95([lon, lat]) {
  const p = (lat * 3600 - 169028.66) / 1e4, l = (lon * 3600 - 26782.5) / 1e4;
  return [
    2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l ** 3,
    1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p ** 3,
  ];
}

export async function loadGrid(url) {
  const blob = await (await fetch(url)).blob();
  const img = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  return g.getImageData(0, 0, img.width, img.height).data;
}

// ring: [[lon, lat], ...] without the closing point; width: strip width in metres
export function measure(grid, ring, width) {
  const P = ring.map(toLV95), n = P.length;
  let twice = 0;
  for (let i = 0; i < n; i++) { const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % n]; twice += x1 * y2 - x2 * y1; }
  const ys = P.map((p) => p[1]);
  const r0 = Math.max(0, Math.floor(N1 - Math.max(...ys))), r1 = Math.min(SIZE - 1, Math.ceil(N1 - Math.min(...ys)));
  // a cell is in the strip when its distance is within the width (2 quarter metres matched to the drawn strip)
  const limit = width * 4 - 2;
  let inside = 0, grass = 0, strip = 0;
  for (let r = r0; r <= r1; r++) {
    const y = N1 - r - 0.5, xs = [];
    for (let i = 0; i < n; i++) {
      const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % n];
      if ((y1 <= y) !== (y2 <= y)) xs.push(x1 + (y - y1) / (y2 - y1) * (x2 - x1));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const c0 = Math.max(0, Math.ceil(xs[k] - E0 - 0.5)), c1 = Math.min(SIZE - 1, Math.floor(xs[k + 1] - E0 - 0.5));
      for (let c = c0; c <= c1; c++) {
        const o = (r * SIZE + c) * 4;
        inside++;
        if (grid[o + 1] > 127) { grass++; if (grid[o] <= limit) strip++; }
      }
    }
  }
  return { width, field: Math.abs(twice) / 2e4, inside: inside / 1e4, grass: grass / 1e4, strip: strip / 1e4, ok: (grass - strip) / 1e4, other: (inside - grass) / 1e4 };
}
