// The map style of the Ägerital sheet, written in the MapLibre / GL style specification.
// Colours come from the valley itself; the relief uses cool shadows and warm light.
const C = {
  grass: '#dbe6ae', outer: '#e9ebd3', wood: '#93b877', row: '#a5c583', orchard: '#cddd8c', town: '#ebe8d2', yard: '#e3e2cd', pitch: '#c3dba0', marsh: '#cfe0bd', garden: '#d9d99a',
  water: '#6fb4d6', waterline: '#3f8fb8', road: '#ffffff', main: '#ffe39a', roadcase: '#b8ab8c', track: '#a08d68',
  roof: '#c9846a', roofline: '#99604a', farm: '#b97a66', church: '#7d3c5c', shadow: '#3a4878', contour: '#a98a55', zone: '#e2601f',
  ink: '#2c382f', field: '#5b6b3a', waterink: '#22678a',
};
const REG = ['PT Sans Regular'], BOLD = ['PT Sans Bold'], NARROW = ['PT Sans Narrow Regular'], ITAL = ['PT Serif Italic'];

// metres on the ground to pixels on screen at this latitude, so symbols grow with the map
const PX = (z) => 2 ** z / (78271.517 * Math.cos(47.13 * Math.PI / 180));
const metres = (expr, k = 1) => ['interpolate', ['exponential', 2], ['zoom'], 11, ['*', expr, PX(11) * k], 21, ['*', expr, PX(21) * k]];
const byZoom = (...s) => ['interpolate', ['exponential', 1.6], ['zoom'], ...s];
const COMMON = {
  terrain: { type: 'raster-dem', url: 'https://api.maptiler.com/tiles/terrain-rgb-v2/tiles.json', tileSize: 256 },
};
const SKY = { 'sky-color': '#a9d2e8', 'horizon-color': '#f3f1dc', 'fog-color': '#eef0da', 'fog-ground-blend': .75, 'sky-horizon-blend': .7 };

export function photoStyle(sheet, state) {
  return {
    version: 8, sky: SKY,
    sources: {
      ...COMMON,
      photo: { type: 'raster', tiles: ['https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg'], tileSize: 256, maxzoom: 20, attribution: '© swisstopo' },
    },
    ...(state.d3 ? { terrain: { source: 'terrain', exaggeration: 1 } } : {}),
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#5d7a4c' } },
      { id: 'photo', type: 'raster', source: 'photo' },
    ],
  };
}

export function mapStyle(sheet, state) {
  const data = (f) => ({ type: 'geojson', data: new URL(`data/${f}.geojson`, location.href).href });
  const area = { type: 'Polygon', coordinates: [[...sheet.corners, sheet.corners[0]]] };
  const outside = ['!', ['within', area]];
  const on = (v) => ({ visibility: v ? 'visible' : 'none' });
  const road = (id, filter, width, paint = {}, layout = {}) => ({
    id, type: 'line', source: 'roads', filter,
    layout: { 'line-cap': 'round', 'line-join': 'round', ...layout },
    paint: { 'line-width': width, ...paint },
  });
  const isMain = ['in', ['get', 'k'], ['literal', ['primary', 'secondary']]];
  const isMinor = ['==', ['get', 'k'], 'minor'];
  const isTrack = ['==', ['get', 'k'], 'track'];
  const layers = ['woods', 'rows', 'orchards', 'zones', 'buildings', 'water', 'streams', 'roads', 'landuse', 'trees', 'contours', 'names'];
  return {
    version: 8, name: 'Aegerital sheet', sky: SKY,
    glyphs: 'https://api.maptiler.com/fonts/{fontstack}/{range}.pbf',
    light: { anchor: 'map', position: [1.4, 315, 42], color: '#fff6de', intensity: .38 },
    ...(state.d3 ? { terrain: { source: 'terrain', exaggeration: 1 } } : {}),
    sources: {
      ...COMMON,
      shade: { ...COMMON.terrain },
      planet: { type: 'vector', url: 'https://api.maptiler.com/tiles/v4/tiles.json' },
      sheet: { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: area }, attribution: 'Photo, buildings, roads, streams, relief: © swisstopo. Trees: own detection' },
      relief: { type: 'image', url: new URL('data/relief.webp', location.href).href, coordinates: sheet.corners },
      ...Object.fromEntries(layers.map((f) => [f, data(f)])),
      zones: data(`zones-${state.w}`),
      field: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      draw: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    },
    layers: [
      // ---- the surroundings: MapTiler Planet, kept quiet
      { id: 'bg', type: 'background', paint: { 'background-color': C.outer } },
      { id: 'out-wood', type: 'fill', source: 'planet', 'source-layer': 'wood', paint: { 'fill-color': '#c9d8b0' } },
      { id: 'out-water', type: 'fill', source: 'planet', 'source-layer': 'water', paint: { 'fill-color': '#a9d0e2' } },
      { id: 'out-shade', type: 'hillshade', source: 'shade', paint: { 'hillshade-exaggeration': .35, 'hillshade-shadow-color': '#7e8aa8', 'hillshade-highlight-color': '#fff9dc', 'hillshade-accent-color': '#8e9a8e' } },
      { id: 'out-stream', type: 'line', source: 'planet', 'source-layer': 'waterway', paint: { 'line-color': '#a9d0e2', 'line-width': 1 } },
      { id: 'out-road', type: 'line', source: 'planet', 'source-layer': 'road', paint: { 'line-color': '#ffffff', 'line-width': byZoom(12, .8, 16, 4, 19, 16) } },
      { id: 'out-building', type: 'fill', source: 'planet', 'source-layer': 'building', minzoom: 14, paint: { 'fill-color': '#ddcfb8' } },

      // ---- the sheet: ground
      { id: 'sheet', type: 'fill', source: 'sheet', paint: { 'fill-color': C.grass, 'fill-antialias': false } },
      { id: 'landuse', type: 'fill', source: 'landuse', paint: { 'fill-color': ['match', ['get', 'k'], 'residential', C.town, ['parking', 'school'], C.yard, ['pitch', 'sports', 'cemetery'], C.pitch, 'swamp', C.marsh, 'allotments', C.garden, C.town] } },
      { id: 'marsh', type: 'fill', source: 'landuse', minzoom: 14.5, filter: ['==', ['get', 'k'], 'swamp'], paint: { 'fill-pattern': 'marsh', 'fill-opacity': .8 } },
      { id: 'orchard', type: 'fill', source: 'orchards', paint: { 'fill-color': C.orchard } },
      { id: 'orchard-line', type: 'line', source: 'orchards', minzoom: 15, paint: { 'line-color': '#8fa648', 'line-width': 1.2, 'line-dasharray': [1, 2.2] } },
      { id: 'wood', type: 'fill', source: 'woods', paint: { 'fill-color': C.wood } },
      { id: 'row', type: 'fill', source: 'rows', paint: { 'fill-color': C.row } },
      { id: 'relief', type: 'raster', source: 'relief', paint: { 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 13, .95, 17, .62, 19, .4], 'raster-fade-duration': 0 } },
      { id: 'contour', type: 'line', source: 'contours', minzoom: 13.6, layout: { 'line-join': 'round' }, paint: { 'line-color': C.contour, 'line-width': ['case', ['==', ['get', 'i'], 1], 1.1, .55], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 13.6, .35, 15, .55, 18, .3] } },
      { id: 'zone', type: 'fill', source: 'zones', layout: on(state.zone), paint: { 'fill-pattern': 'hatch' } },
      { id: 'zone-line', type: 'line', source: 'zones', layout: on(state.zone), minzoom: 14.5, paint: { 'line-color': C.zone, 'line-width': 1, 'line-opacity': .8 } },
      { id: 'water', type: 'fill', source: 'water', paint: { 'fill-color': C.water, 'fill-outline-color': C.waterline } },
      { id: 'stream', type: 'line', source: 'streams', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.water, 'line-width': byZoom(13, .8, 16, 2, 19, 8) } },

      // ---- roads, buildings, trees
      road('path', ['in', ['get', 'k'], ['literal', ['path', 'footway']]], byZoom(14, .5, 16, 1.3, 19, 4), { 'line-color': C.track, 'line-dasharray': [2, 1.8] }, { 'line-cap': 'butt' }),
      road('track-case', isTrack, byZoom(13, 1, 16, 4, 19, 19), { 'line-color': C.roadcase }),
      road('minor-case', isMinor, byZoom(13, 1.2, 16, 6.4, 19, 34), { 'line-color': C.roadcase }),
      road('main-case', isMain, byZoom(12, 2.4, 16, 10, 19, 50), { 'line-color': '#b08d45' }),
      road('track', isTrack, byZoom(13, .5, 16, 2.6, 19, 15), { 'line-color': '#f6efdc' }),
      road('minor', isMinor, byZoom(13, .7, 16, 4.8, 19, 30), { 'line-color': C.road }),
      road('main', isMain, byZoom(12, 1.5, 16, 8, 19, 45), { 'line-color': C.main }),
      { id: 'building-shadow', type: 'fill', source: 'buildings', minzoom: 14.5, layout: on(!state.d3), paint: { 'fill-color': C.shadow, 'fill-opacity': .35, 'fill-translate': ['interpolate', ['exponential', 2], ['zoom'], 14.5, ['literal', [.5, .5]], 19, ['literal', [9, 9]]], 'fill-translate-anchor': 'map' } },
      { id: 'building', type: 'fill', source: 'buildings', layout: on(!state.d3), paint: { 'fill-color': ['match', ['get', 'k'], 'farm', C.farm, 'church', C.church, C.roof], 'fill-outline-color': C.roofline, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13, .7, 15, 1] } },
      { id: 'tree-ground', type: 'circle', source: 'trees', minzoom: 14, layout: on(state.d3), paint: { 'circle-color': C.shadow, 'circle-opacity': .3, 'circle-blur': .5, 'circle-pitch-alignment': 'map', 'circle-pitch-scale': 'map', 'circle-radius': metres(['get', 'r'], 1.25) } },
      { id: 'trees', type: 'symbol', source: 'trees', minzoom: 13.2,
        layout: { ...on(!state.d3), 'icon-image': ['match', ['get', 'k'], 1, 'conifer', 2, 'fruit', 'broadleaf'], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-pitch-alignment': 'map', 'icon-rotation-alignment': 'map', 'symbol-z-order': 'source', 'icon-size': metres(['max', ['get', 'r'], 1.6], 1 / 20) },
        paint: { 'icon-opacity': ['interpolate', ['linear'], ['zoom'], 13.2, .6, 14.5, 1] } },
      { id: 'building-3d', type: 'fill-extrusion', source: 'buildings', layout: on(state.d3), paint: { 'fill-extrusion-color': ['match', ['get', 'k'], 'farm', '#c28a74', 'church', '#a0617f', '#d99c80'], 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-opacity': 1, 'fill-extrusion-vertical-gradient': true } },
      { id: 'sheet-line', type: 'line', source: 'sheet', paint: { 'line-color': C.ink, 'line-width': 1.4 } },
      // ---- the field being checked, and the one being drawn
      { id: 'field-case', type: 'line', source: 'field', layout: { 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': byZoom(13, 3, 18, 7), 'line-opacity': .9 } },
      { id: 'field-line', type: 'line', source: 'field', layout: { 'line-join': 'round' }, paint: { 'line-color': C.ink, 'line-width': byZoom(13, 1.4, 18, 3) } },
      { id: 'draw-line', type: 'line', source: 'draw', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-join': 'round' }, paint: { 'line-color': C.ink, 'line-width': 2.2, 'line-dasharray': [2, 1.5] } },
      { id: 'draw-point', type: 'circle', source: 'draw', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 5, 'circle-color': '#ffffff', 'circle-stroke-color': C.ink, 'circle-stroke-width': 2 } },

      // ---- names
      { id: 'label-field', type: 'symbol', source: 'names', minzoom: 14.2, filter: ['==', ['get', 'k'], 'field'], layout: { 'text-field': ['get', 'name'], 'text-font': ITAL, 'text-size': byZoom(14, 12, 18, 21), 'text-letter-spacing': .08, 'text-padding': 8 }, paint: { 'text-color': C.field, 'text-halo-color': '#eef3d0', 'text-halo-width': 1.4 } },
      { id: 'label-water', type: 'symbol', source: 'planet', 'source-layer': 'water_label', minzoom: 14, layout: { 'symbol-placement': 'line', 'text-field': ['coalesce', ['get', 'name:de'], ['get', 'name']], 'text-font': ITAL, 'text-size': byZoom(14, 11.5, 18, 17), 'text-letter-spacing': .06, 'text-offset': [0, -.9] }, paint: { 'text-color': C.waterink, 'text-halo-color': '#eef6f2', 'text-halo-width': 1.4 } },
      { id: 'label-road', type: 'symbol', source: 'names', minzoom: 15.4, filter: ['==', ['get', 'k'], 'road'], layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': NARROW, 'text-size': byZoom(15.4, 11.5, 18, 16), 'text-max-angle': 30, 'symbol-spacing': 380 }, paint: { 'text-color': C.ink, 'text-halo-color': '#fff', 'text-halo-width': 1.5 } },
      { id: 'label-hamlet', type: 'symbol', source: 'names', minzoom: 13.8, filter: ['==', ['get', 'k'], 'neighbourhood'], layout: { 'text-field': ['get', 'name'], 'text-font': REG, 'text-size': byZoom(14, 11.5, 18, 17), 'text-padding': 6 }, paint: { 'text-color': C.ink, 'text-halo-color': '#f7f6e4', 'text-halo-width': 1.6 } },
      { id: 'label-poi', type: 'symbol', source: 'names', minzoom: 15.6, filter: ['in', ['get', 'k'], ['literal', ['place_of_worship', 'school', 'bus']]], layout: { 'icon-image': ['match', ['get', 'k'], 'place_of_worship', 'poi-church', 'school', 'poi-school', 'poi-bus'], 'text-field': ['get', 'name'], 'text-font': REG, 'text-size': 12.5, 'text-anchor': 'top', 'text-offset': [0, .9], 'text-optional': true, 'text-max-width': 9 }, paint: { 'text-color': '#4a3b5c', 'text-halo-color': '#fbfaf0', 'text-halo-width': 1.5 } },
      { id: 'label-village', type: 'symbol', source: 'names', maxzoom: 16.5, filter: ['==', ['get', 'k'], 'village'], layout: { 'text-field': ['get', 'name'], 'text-font': BOLD, 'text-size': byZoom(12.6, 16, 16, 27) }, paint: { 'text-color': C.ink, 'text-halo-color': '#fbfaf0', 'text-halo-width': 2 } },
      { id: 'label-out', type: 'symbol', source: 'planet', 'source-layer': 'town_label', filter: outside, layout: { 'text-field': ['coalesce', ['get', 'name:de'], ['get', 'name']], 'text-font': REG, 'text-size': 14 }, paint: { 'text-color': '#6b705f', 'text-halo-color': C.outer, 'text-halo-width': 1.5 } },
    ],
  };
}

// ---- symbols -------------------------------------------------------------------------------------
export const ICONS = { broadleaf: { px: 50 }, conifer: { px: 50 }, fruit: { px: 50 }, hatch: { px: 10 }, marsh: { px: 26, ratio: 3 }, 'poi-church': { px: 20 }, 'poi-school': { px: 20 }, 'poi-bus': { px: 20 } };

// Trees are seen from above: crown radius 20 of 50 px, light from the north-west, shadow to the south-east.
export function drawIcon(name, size) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), px = ICONS[name].px;
  g.scale(size / px, size / px);
  const crown = (x, y, r, lobes, depth, turn = 0) => {
    g.beginPath();
    for (let i = 0; i <= 96; i++) { const a = i / 96 * 2 * Math.PI, q = r * (1 - depth + depth * Math.abs(Math.cos(a * lobes / 2 + turn))); g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); }
    g.closePath();
  };
  const spikes = (x, y, r, n, inner) => {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - .2, q = i % 2 ? r * inner : r; g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); }
    g.closePath();
  };
  const fill = (s, a = 1) => { g.globalAlpha = a; g.fillStyle = s; g.fill(); g.globalAlpha = 1; };
  const line = (...pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  if (name === 'broadleaf') {
    crown(27.5, 28, 20, 8, .13); fill('#3a4878', .32);
    crown(23, 23, 20, 8, .13); fill('#4e8f43');
    crown(21.5, 21.5, 14.5, 7, .16, .5); fill('#6aab55');
    crown(19.5, 19.5, 7.5, 6, .18); fill('#90c873');
  } else if (name === 'conifer') {
    spikes(28, 28.5, 20, 10, .7); fill('#3a4878', .34);
    spikes(23, 23, 20, 10, .68); fill('#1f5a45');
    spikes(22.5, 22.5, 13, 9, .66); fill('#2f7a5b');
    spikes(22, 22, 6, 7, .6); fill('#5aa583');
  } else if (name === 'fruit') {
    crown(27, 27.5, 19, 6, .1); fill('#3a4878', .3);
    crown(23, 23, 19, 6, .1); fill('#8fb044');
    crown(21.5, 21.5, 13, 6, .12, .4); fill('#b0cc62');
    for (const [x, y] of [[14, 17], [25, 12], [31, 22], [19, 27], [28, 32], [13, 28], [22, 20]]) { g.beginPath(); g.arc(x, y, 2.5, 0, 7); fill('#fff6ee'); }
  } else if (name === 'hatch') {
    g.fillStyle = '#e2601f30'; g.fillRect(0, 0, 10, 10); g.strokeStyle = '#e2601f'; g.lineWidth = 1.7;
    for (const o of [-10, 0, 10]) line([o - 1, 11], [o + 11, -1]);
  } else if (name === 'marsh') {
    g.strokeStyle = '#4f93a8'; g.lineWidth = 1.3; g.lineCap = 'round';
    for (const [x, y] of [[6, 9], [19, 21]]) { line([x - 4, y], [x + 4, y]); line([x - 2, y - 1.5], [x - 3, y - 5]); line([x, y - 1.5], [x, y - 6]); line([x + 2, y - 1.5], [x + 3, y - 5]); }
  } else {
    const tone = { 'poi-church': '#7d3c5c', 'poi-school': '#8a6a2f', 'poi-bus': '#2d6a9a' }[name];
    g.beginPath(); g.roundRect(1, 1, 18, 18, 5); fill(tone);
    g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round';
    if (name === 'poi-church') { line([10, 4.8], [10, 15.2]); line([6.5, 8.3], [13.5, 8.3]); }
    if (name === 'poi-school') {
      g.beginPath(); g.moveTo(10, 5); g.lineTo(16, 8.2); g.lineTo(10, 11.4); g.lineTo(4, 8.2); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(6.6, 11); g.lineTo(6.6, 13.6); g.quadraticCurveTo(10, 15.6, 13.4, 13.6); g.lineTo(13.4, 11); g.stroke();
    }
    if (name === 'poi-bus') {
      g.beginPath(); g.roundRect(5, 4.6, 10, 9.6, 2); g.fill();
      g.fillStyle = tone; g.fillRect(6.4, 6.4, 7.2, 3.6);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(7.3, 14.6, 1.4, 0, 7); g.arc(12.7, 14.6, 1.4, 0, 7); g.fill();
    }
  }
  return g.getImageData(0, 0, size, size);
}
