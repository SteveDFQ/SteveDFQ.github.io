// 3D trees: one instanced mesh per kind, every tree at its measured height and crown width.
import * as maplibregl from '../danube/lib/maplibre-gl.mjs';

let forest;
export async function treeLayer(map, origin) {
  const [T, { t }] = forest ? [forest.T, {}] : await Promise.all([import('./lib/three-trees.min.js'), fetch('data/trees3d.json').then((r) => r.json())]);
  if (!forest) {
    const o = maplibregl.MercatorCoordinate.fromLngLat(origin, 0);
    const unit = o.meterInMercatorCoordinateUnits();
    // vertex colours: darker at the foot, lighter at the top
    const tint = (g, hex, k = 0) => {
      const c = new T.Color(hex), p = g.attributes.position, a = new Float32Array(p.count * 3);
      g.computeBoundingBox();
      const { min, max } = g.boundingBox;
      for (let i = 0; i < p.count; i++) { const f = 1 + k * ((p.getY(i) - min.y) / (max.y - min.y || 1) - .6); a.set([c.r * f, c.g * f, c.b * f], i * 3); }
      g.setAttribute('color', new T.Float32BufferAttribute(a, 3));
      g.deleteAttribute('uv');
      return g;
    };
    const flat = (g) => (g.index ? g.toNonIndexed() : g);
    const trunk = (r, h) => tint(flat(new T.CylinderGeometry(r * .7, r, h, 5).translate(0, h / 2, 0)), '#7a5a3e');
    const cone = (r, h, y, hex) => tint(flat(new T.ConeGeometry(r, h, 7).translate(0, y + h / 2, 0)), hex, .5);
    const ball = (r, sy, x, y, z, hex) => tint(flat(new T.IcosahedronGeometry(r, 1).scale(1, sy / r, 1).translate(x, y, z)), hex, .55);
    // unit trees: height 1, crown radius 1
    const shapes = [
      T.mergeGeometries([trunk(.13, .4), ball(.92, .33, 0, .64, 0, '#5f9e4c'), ball(.55, .2, .42, .5, .2, '#569447'), ball(.5, .2, -.4, .54, -.25, '#6aab55')]),
      T.mergeGeometries([trunk(.12, .2), cone(1, .5, .1, '#1f5a45'), cone(.78, .44, .34, '#26694f'), cone(.5, .4, .6, '#2f7a5b')]),
      T.mergeGeometries([trunk(.13, .42), ball(.95, .33, 0, .66, 0, '#a9c65a')]),
    ];
    const scene = new T.Scene();
    scene.add(new T.HemisphereLight(0xffffff, 0x90a070, 2.1));
    const sun = new T.DirectionalLight(0xfff2d0, 2.3);
    sun.position.set(-.8, 1, -.6);                      // north-west, as on the drawn map
    scene.add(sun);
    const mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const sets = shapes.map((g, k) => {
      const rows = t.filter((r) => r[5] === k), mesh = new T.InstancedMesh(g, mat, rows.length);
      mesh.frustumCulled = false;
      scene.add(mesh);
      const items = rows.map((r, i) => {
        const m = maplibregl.MercatorCoordinate.fromLngLat([r[0], r[1]], 0), v = .9 + .2 * ((i * 7919 % 100) / 100);
        mesh.setColorAt(i, new T.Color(v, v, v * .97));
        return { at: { lng: r[0], lat: r[1] }, x: (m.x - o.x) / unit, z: (m.y - o.y) / unit, g: r[2], h: r[3], r: Math.max(r[4], r[3] * .1) * 1.08, a: i * 2.4 };
      });
      return { mesh, items };
    });
    forest = { T, scene, sets, o, unit };
  }
  const { scene, sets, o, unit } = forest;
  const M = new T.Matrix4(), Q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), P = new T.Vector3(), S = new T.Vector3();
  const plant = () => {                                 // stand every tree on the terrain that is on screen now
    for (const { mesh, items } of sets) {
      items.forEach((tree, i) => {
        const y = map.queryTerrainElevation(tree.at) ?? tree.g;
        mesh.setMatrixAt(i, M.compose(P.set(tree.x, y - .3, tree.z), Q.setFromAxisAngle(up, tree.a), S.set(tree.r, tree.h, tree.r)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  const settle = () => { plant(); map.triggerRepaint(); };
  const later = () => map.once('idle', settle);
  let last = 0;
  return {
    id: 'trees-3d', type: 'custom', renderingMode: '3d',
    onAdd(m, gl) {
      this.camera = new T.Camera();
      this.renderer = new T.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true });
      this.renderer.autoClear = false;
      plant(); later(); m.on('moveend', later);
    },
    onRemove(m) { m.off('moveend', later); m.off('idle', settle); this.renderer?.dispose(); },
    render(gl, args) {
      const now = performance.now();
      if (map.isMoving() && now - last > 700) { plant(); last = now; }
      // local metres (x east, y up, z south) to mercator units
      const local = new T.Matrix4().set(unit, 0, 0, o.x, 0, 0, unit, o.y, 0, unit, 0, 0, 0, 0, 0, 1);
      this.camera.projectionMatrix = new T.Matrix4().fromArray(args.defaultProjectionData.mainMatrix).multiply(local);
      this.renderer.resetState();
      this.renderer.render(scene, this.camera);
    },
  };
}
