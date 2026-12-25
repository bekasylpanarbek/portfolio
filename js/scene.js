// The backend as a city on a motherboard: six middleware gates made of server racks, a scene behind each, and the PostgreSQL core.
// Everything is built from code (three.js primitives and canvas textures), no model or image files.
window.City = (() => {
'use strict';

const GAP = 44;
// each gate shows the line of register-login that does the check
const GATES = [
  ['HELMET', 'app.use(helmet())'], ['CORS', 'cors({ origin: env.CORS_ORIGINS })'], ['BODY LIMIT', 'express.json({ limit: "10kb" })'],
  ['RATE LIMIT', 'rateLimit({ limit: 100 })'], ['ZOD', 'schema.safeParse(req.body)'], ['JWT', 'jwt.verify(token, secret)'], ['POSTGRESQL', 'prisma.user.findUnique()']];
const gateZ = i => i < 6 ? -i * GAP : -6 * GAP - 40;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
let seed = 11;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];

function create(canvas, { calm = false } = {}) {
  const T = window.THREE;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  const scene = new T.Scene();
  scene.fog = new T.FogExp2(0x0a2c26, .0125);
  const camera = new T.PerspectiveCamera(48, 1, .1, 900);

  /* ---------- canvas textures ---------- */
  const tex = (w, h, draw, rx = 1, ry = rx) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
    return t;
  };
  const MONO = '"JetBrains Mono", monospace', HEAD = 'Tektur, "JetBrains Mono", sans-serif';
  const via = (g, x, y, r = 9) => { g.fillStyle = '#d9a24a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#04150f'; g.beginPath(); g.arc(x, y, r * .45, 0, 7); g.fill(); };
  // solder mask with traces that turn at 45 degrees, vias, pads and silkscreen marks
  const boardT = tex(1024, 1024, (g, w) => {
    g.fillStyle = '#0d4a36'; g.fillRect(0, 0, w, w); g.lineCap = 'round'; g.lineJoin = 'round';
    for (let b = 0; b < 15; b++) {
      let x = 60 + rnd() * 700, y = 60 + rnd() * 700, n = 2 + Math.floor(rnd() * 5), flip = rnd() > .5, l1 = 60 + rnd() * 150, l2 = 40 + rnd() * 110, l3 = 40 + rnd() * 120;
      for (let k = 0; k < n; k++) {
        const o = k * 22, pts = [[x + o, y], [x + o, y + l1 - o * .4], [x + o + l2, y + l1 + l2 - o * .4], [x + o + l2, y + l1 + l2 + l3 - o * .4]].map(([a, c]) => flip ? [c, a] : [a, c]).map(([a, c]) => [Math.min(a, w - 30), Math.min(c, w - 30)]);
        g.strokeStyle = '#1c7c58'; g.lineWidth = 8; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); via(g, ...pts[0]); via(g, ...pts[3]);
      }
    }
    for (let k = 0; k < 16; k++) { const x = 40 + rnd() * 900, y = 40 + rnd() * 900; g.strokeStyle = '#dbe9dfaa'; g.lineWidth = 2.5; g.strokeRect(x - 7, y - 7, 66, 32); g.fillStyle = '#d9a24a'; g.fillRect(x, y, 18, 18); g.fillRect(x + 34, y, 18, 18); g.fillStyle = '#dbe9dfcc'; g.font = `600 20px ${MONO}`; g.fillText(pick(['R', 'C', 'L', 'D', 'U']) + Math.floor(1 + rnd() * 98), x, y - 14); }
    g.font = `600 26px ${MONO}`; for (const s of ['GND', '3V3', 'TX', 'RX', 'CLK']) { const x = 60 + rnd() * 860, y = 60 + rnd() * 900; g.fillStyle = '#dbe9dfcc'; g.fillText(s, x, y); via(g, x + 26, y + 26, 13); }
  }, 700 / 26);
  // the road is a data bus: eight copper lanes between two silkscreen borders
  const busT = tex(512, 1024, (g, w, h) => {
    g.fillStyle = '#062a20'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 8; k++) { const x = 60 + k * 56; g.fillStyle = '#6d4a1c'; g.fillRect(x - 8, 0, 16, h); g.fillStyle = '#c98f3e'; g.fillRect(x - 5, 0, 10, h); }
    g.fillStyle = '#e8f2ea'; g.fillRect(12, 0, 7, h); g.fillRect(w - 19, 0, 7, h);
    g.fillStyle = '#062a20'; g.fillRect(80, 780, w - 160, 104); g.fillStyle = '#e8f2ea'; g.font = `800 62px ${HEAD}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DATA BUS', w / 2, 834);
    g.fillStyle = '#062a20'; g.fillRect(196, 240, 120, 150); g.fillStyle = '#e8f2ea'; g.beginPath(); g.moveTo(256, 256); g.lineTo(304, 316); g.lineTo(274, 316); g.lineTo(274, 376); g.lineTo(238, 376); g.lineTo(238, 316); g.lineTo(208, 316); g.fill();
  }, 1, 360 / 12.8);
  // a server rack front: 1U servers, vents, drive bays, screens; the second canvas is what glows
  const RU = 20, rackRows = []; for (let r = 0; r < RU; r++) rackRows.push([pick([0, 0, 1, 2, 3]), rnd(), rnd()]);
  const rack = lit => (g, w, h) => {
    const u = h / RU; g.fillStyle = lit ? '#000' : '#0c1013'; g.fillRect(0, 0, w, h);
    rackRows.forEach(([kind, a, b], r) => {
      const y = r * u; if (!lit) { g.fillStyle = ['#2a343a', '#263036', '#303b42', '#222b30'][kind]; g.fillRect(34, y + 3, w - 68, u - 6); g.fillStyle = '#4a575f'; g.fillRect(34, y + 3, w - 68, 3); g.fillStyle = '#7d8a91'; g.beginPath(); g.arc(46, y + u / 2, 4, 0, 7); g.arc(w - 46, y + u / 2, 4, 0, 7); g.fill(); }
      if (kind === 0 && !lit) for (let k = 0; k < 7; k++) { g.fillStyle = '#10161a'; g.fillRect(66 + k * 42, y + 13, 36, u - 26); g.fillStyle = '#3c484f'; g.fillRect(70 + k * 42, y + 17, 28, 5); }
      if (kind === 1 && !lit) { g.fillStyle = '#0b0f12'; for (let k = 0; k < 24; k++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(70 + k * 12.5 + (j % 2) * 6, y + 18 + j * 13, 4, 0, 7); g.fill(); } }
      if (kind === 2 && !lit) for (let k = 0; k < 12; k++) { g.fillStyle = '#0b0f12'; g.fillRect(66 + k * 25, y + 14, 19, 16); g.fillRect(66 + k * 25, y + 35, 19, 16); }
      if (kind === 3) { g.fillStyle = lit ? '#0f6d4c' : '#0a2f23'; g.fillRect(66, y + 12, 210, u - 24); g.fillStyle = '#52f0a0'; for (let k = 0; k < 18; k++) { const q = 6 + ((k * 37 + r * 11) % 29); g.fillRect(74 + k * 11, y + u - 16 - q, 7, q); } }
      const c = ['#4df79a', '#4df79a', '#ffb53d', '#58bdff'][Math.floor(a * 4)]; g.fillStyle = c; g.fillRect(w - 132, y + u / 2 - 5, 10, 10); g.fillStyle = b > .4 ? '#4df79a' : '#23303a'; g.fillRect(w - 112, y + u / 2 - 5, 10, 10); if (b > .6) { g.fillStyle = '#58bdff'; g.fillRect(w - 92, y + u / 2 - 5, 24, 10); }
    });
    if (!lit) { g.fillStyle = '#39454c'; g.fillRect(0, 0, 24, h); g.fillRect(w - 24, 0, 24, h); g.fillStyle = '#0c1013'; for (let y = 10; y < h; y += 21) { g.fillRect(8, y, 8, 8); g.fillRect(w - 16, y, 8, 8); } }
  };
  const rackT = tex(512, 1280, rack(false)), rackE = tex(512, 1280, rack(true));
  const ramT = tex(1024, 512, (g, w, h) => {
    g.fillStyle = '#0a5a40'; g.fillRect(0, 0, w, h); g.strokeStyle = '#178058'; g.lineWidth = 5; for (let k = 0; k < 24; k++) { g.beginPath(); g.moveTo(20 + k * 42, 380); g.lineTo(20 + k * 42, 330); g.lineTo(50 + k * 42, 300); g.stroke(); }
    for (let k = 0; k < 4; k++) { const x = 40 + k * 250; g.fillStyle = '#12171a'; g.fillRect(x, 70, 196, 220); g.fillStyle = '#2a3338'; g.fillRect(x, 70, 196, 8); g.fillStyle = '#aebbb4'; g.font = `600 24px ${MONO}`; g.fillText('DDR5', x + 22, 130); g.fillText('32 GB', x + 22, 164); g.beginPath(); g.arc(x + 170, 262, 8, 0, 7); g.fill(); }
    g.fillStyle = '#e3ab50'; for (let k = 0; k < 40; k++) if (k !== 17) g.fillRect(8 + k * 25.6, 420, 18, 92);
  });
  const glowT = tex(128, 128, (g, w) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.18, '#ffffffb0'); q.addColorStop(.45, '#ffffff38'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(0, 0, w, w); });
  const bitT = b => tex(64, 64, g => { g.fillStyle = '#fff'; g.font = `600 58px ${MONO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b, 32, 34); }), bits = [bitT('0'), bitT('1')];
  const labelT = (text, w, h, bg, fg, size) => tex(w, h, g => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `800 ${size}px ${HEAD}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    while (g.measureText(text).width > w * .88) { size -= 2; g.font = `800 ${size}px ${HEAD}`; }
    g.fillText(text, w / 2, h / 2 + size * .05);
  });
  // code on a screen: each line is a list of [text, colour]
  const K = '#ff9d5c', S = '#8ff0b4', N0 = '#7cc8ff', P = '#e6f0ea', C = '#6d8a80';
  const code = (g, w, h, lines, size, title) => {
    g.fillStyle = '#081512'; g.fillRect(0, 0, w, h); let y = size * 1.5;
    if (title) { g.fillStyle = '#17302a'; g.fillRect(0, 0, w, size * 1.7); ['#ff6b5e', '#ffb53d', '#4df79a'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(size * (.9 + i * .9), size * .85, size * .26, 0, 7); g.fill(); }); g.fillStyle = '#b9cfc5'; g.font = `600 ${size * .8}px ${MONO}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(title, size * 4, size * .88); y = size * 2.9; }
    g.font = `600 ${size}px ${MONO}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    for (const l of lines) { let x = size * .8; for (const [t, c] of l) { g.fillStyle = c; g.fillText(t, x, y); x += g.measureText(t).width; } y += size * 1.5; }
  };

  /* ---------- materials and helpers ---------- */
  const lin = c => new T.Color(c).convertSRGBToLinear();
  const std = o => { const q = { roughness: .8, metalness: 0, ...o }; if (typeof q.color === 'number') q.color = lin(q.color); if (typeof q.emissive === 'number') q.emissive = lin(q.emissive); return new T.MeshStandardMaterial(q); };
  const plain = (color, o = {}) => new T.MeshBasicMaterial({ color: lin(color), toneMapped: false, ...o });
  const M = {
    steel: std({ color: 0x232c32, roughness: .55 }), dark: std({ color: 0x12181b, roughness: .6 }), alu: std({ color: 0xa9b6bb, roughness: .4 }), silk: std({ color: 0xe8f2ea }),
    gold: std({ color: 0xf0b14c, roughness: .35, metalness: .3 }), mint: plain(0x52f0a0), amber: plain(0xffb53d), blue: plain(0x58bdff), red: plain(0xff5a4d),
    rack: std({ map: rackT, emissive: 0xffffff, emissiveMap: rackE, emissiveIntensity: .9, roughness: .6 }), ram: std({ map: ramT, roughness: .5 }),
    skin: std({ color: 0xd99a6c, roughness: .75 }), white: std({ color: 0xf2f5f1 })
  };
  const add = (p, geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
  const group = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (a, b, h, n = 20) => new T.CylinderGeometry(a, b, h, n), ball = (r, n = 20) => new T.SphereGeometry(r, n, Math.round(n * .7));
  const extrude = (s, d) => new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 14 });
  const rounded = (w, h, r) => { const s = new T.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return s; };
  const screen = (p, w, h, t, x, y, z) => add(p, new T.PlaneGeometry(w, h), plain(0xffffff, { map: t }), x, y, z);
  const glow = (p, color, size, x, y, z, o = .8) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowT, color: lin(color), toneMapped: false, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false })); s.scale.set(size, size, 1); s.position.set(x, y, z); p.add(s); return s; };
  const rod = (p, a, b, r, mat) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), m = add(p, cyl(r, r, d.length(), 8), mat); m.position.copy(A).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m; };
  const cable = (p, pts, r, mat) => add(p, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q))), 40, r, 6), mat);
  const moving = [], beacons = [], leds = [], pins = [];

  /* ---------- sky of ones and zeros, power symbol, skyline of racks: they travel with the camera ---------- */
  const sky = group(scene);
  const skyU = { top: { value: new T.Color() }, mid: { value: new T.Color() }, low: { value: new T.Color() } };
  const dome = add(sky, new T.SphereGeometry(600, 32, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;uniform vec3 top,mid,low;float h(vec2 c){return fract(sin(dot(c,vec2(12.9,78.2)))*43758.5);}void main(){float y=clamp(p.y,0.,1.);vec3 c=mix(low,mid,smoothstep(0.,.2,y));c=mix(c,top,smoothstep(.16,.62,y));gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)/160.,1.);}'
  }));
  dome.renderOrder = -10;
  const stars = bits.map((map, b) => {
    const sp = [], g = new T.BufferGeometry();
    for (let i = 0; i < 420; i++) { const a = Math.round(rnd() * 150) / 150 * 6.283, y = .06 + rnd() * .9, r = Math.sqrt(1 - y * y); sp.push(Math.cos(a) * r * 560, y * 560, Math.sin(a) * r * 560); }
    g.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    const s = new T.Points(g, new T.PointsMaterial({ map, color: b ? 0x8ff0b4 : 0x3f9c78, size: 11, sizeAttenuation: false, transparent: true, opacity: .7, fog: false, depthWrite: false })); sky.add(s); return s;
  });
  const flat = c => plain(c, { fog: false, transparent: true });
  const power = group(sky, -196, 178, -420), powerM = flat(0xb9ffd8);
  add(power, new T.RingGeometry(17, 22, 64, 1, Math.PI / 2 + .55, Math.PI * 2 - 1.1), powerM); add(power, new T.PlaneGeometry(5, 21), powerM, 0, 15, 0);
  power.children.forEach(m => m.renderOrder = 2); const powerGlow = glow(power, 0x3fe09a, 170, 0, 0, -1, .5); powerGlow.material.fog = false;
  const coreGlow = glow(sky, 0x5ab4ff, 460, 0, -30, -430, .9); coreGlow.material.fog = false;
  const skyline = (z, base, amp, color, n) => {
    const s = new T.Shape(), wins = []; s.moveTo(-700, -60);
    for (let x = -700; x < 700;) { const w = 12 + rnd() * 24, h = base + amp * rnd() * rnd(); s.lineTo(x, h); s.lineTo(x + w, h); for (let k = 0; k < n; k++) wins.push(x + 2 + rnd() * (w - 4), rnd() * h * .95, 1); x += w; }
    s.lineTo(700, -60); const m = add(sky, new T.ShapeGeometry(s), new T.MeshBasicMaterial({ color, fog: false }), 0, 0, z); m.renderOrder = -5;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(wins, 3)); const c = []; for (let i = 0; i < wins.length / 3; i++) { const q = lin(pick([0x52f0a0, 0x52f0a0, 0xffb53d, 0x58bdff])); c.push(q.r, q.g, q.b); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    const l = new T.Points(g, new T.PointsMaterial({ vertexColors: true, size: 2.4, sizeAttenuation: false, fog: false, transparent: true, opacity: .75, depthWrite: false })); l.renderOrder = -4; m.add(l); return m;
  };
  const far = skyline(-400, 34, 92, 0, 4), near = skyline(-360, 14, 52, 0, 3);

  /* ---------- light ---------- */
  const hemi = new T.HemisphereLight(0x9fd8cf, 0x0f3a2b, .9); scene.add(hemi);
  const key = new T.DirectionalLight(0xe8f4ff, .9); key.position.set(14, 26, 30); scene.add(key);
  const gateLight = new T.PointLight(0x52f0a0, 0, 26, 2), courtLight = new T.PointLight(0xdff4ff, 0, 30, 2); scene.add(gateLight, courtLight);

  /* ---------- board and data bus ---------- */
  const ground = add(scene, new T.PlaneGeometry(700, 700), std({ map: boardT, roughness: .55 }), 0, -.02, -150); ground.rotation.x = -Math.PI / 2;
  const road = add(scene, new T.PlaneGeometry(6.4, 360), std({ map: busT, roughness: .85 }), 0, .01, -136); road.rotation.x = -Math.PI / 2;
  // packets: requests run forward on the right lanes, responses come back on the left ones
  const PN = 44, packets = new T.InstancedMesh(box(.2, .12, 1), new T.MeshBasicMaterial({ toneMapped: false }), PN), pk = [], m4 = new T.Matrix4();
  for (let i = 0; i < PN; i++) { const lane = i % 8, back = lane < 4; pk.push([-2.45 + lane * .7, rnd() * 90, (back ? 1 : -1) * (7 + rnd() * 6)]); packets.setColorAt(i, lin(back ? 0xffb53d : 0x52f0a0)); }
  packets.frustumCulled = false; scene.add(packets);

  /* ---------- parts of the board: capacitors and chips ---------- */
  const capT = tex(512, 512, (g, w, h) => { g.fillStyle = '#222b4d'; g.fillRect(0, 0, w, h); g.fillStyle = '#b4c0d2'; g.fillRect(150, 0, 60, h); g.fillStyle = '#222b4d'; for (let y = 40; y < h; y += 110) g.fillRect(163, y, 34, 12); g.fillStyle = '#c9d4e6'; g.font = `600 40px ${MONO}`; g.fillText('470uF', 300, 150); g.fillText('25V', 300, 205); });
  const capTop = tex(256, 256, (g, w) => { g.fillStyle = '#b9c5ca'; g.fillRect(0, 0, w, w); g.strokeStyle = '#5b686e'; g.lineWidth = 9; g.beginPath(); g.moveTo(128, 20); g.lineTo(128, 236); g.moveTo(20, 128); g.lineTo(236, 128); g.stroke(); });
  const capG = new T.CylinderGeometry(1, 1, 1, 28), rimG = new T.TorusGeometry(1, .07, 8, 32), capM = [std({ map: capT, roughness: .4 }), std({ map: capTop, roughness: .35 }), M.dark];
  const cap = (p, x, z, r, h, turn = 0) => { const c = group(p, x, 0, z); c.rotation.y = turn; add(c, capG, capM, 0, h / 2 + .3, 0).scale.set(r, h, r); const a = add(c, rimG, M.alu, 0, h + .28, 0); a.rotation.x = Math.PI / 2; a.scale.set(r, r, r); add(c, capG, M.dark, 0, .15, 0).scale.set(r * 1.08, .3, r * 1.08); return c; };
  const chip = (p, x, z, w, d, text, h = .7) => {
    const c = group(p, x, 0, z), t = tex(512, Math.round(512 * d / w), (g, a, b) => { g.fillStyle = '#161c1f'; g.fillRect(0, 0, a, b); g.fillStyle = '#c3d0ca'; g.beginPath(); g.arc(44, b - 44, 14, 0, 7); g.fill(); let s = 92; do { g.font = `800 ${s}px ${HEAD}`; s -= 4; } while (g.measureText(text).width > a * .8); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, a / 2, b / 2); });
    add(c, box(w, h, d), [M.dark, M.dark, std({ map: t, roughness: .5 }), M.dark, M.dark, M.dark], 0, h / 2 + .12, 0);
    const q = new T.Vector3(); c.updateWorldMatrix(true, false); for (let k = -w / 2 + .35; k < w / 2 - .1; k += .5) for (const e of [-1, 1]) { q.set(k, .14, e * (d / 2 + .2)).applyMatrix4(c.matrixWorld); pins.push([q.x, q.y, q.z]); }
    return c;
  };

  /* ---------- gates: racks on both sides, a firewall door, an LED sign ---------- */
  const HW = 3.3, TOP = 9.6, CUT = 1.5;
  const hole = [[-HW, 0], [-HW, TOP - CUT], [-HW + CUT, TOP], [HW - CUT, TOP], [HW, TOP - CUT], [HW, 0]];
  const bodyS = new T.Shape(); bodyS.moveTo(-8, 0); bodyS.lineTo(-8, 13.4); bodyS.lineTo(-6.8, 14.6); bodyS.lineTo(6.8, 14.6); bodyS.lineTo(8, 13.4); bodyS.lineTo(8, 0); [...hole].reverse().forEach(p => bodyS.lineTo(...p)); bodyS.closePath();
  const bodyG = extrude(bodyS, 3), rackG = new T.PlaneGeometry(3.9, 9.75);
  const doorT = tex(1024, 1484, (g, w, h) => {
    g.fillStyle = '#2b363d'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 106) { g.fillStyle = '#1b2328'; g.fillRect(0, y, w, 8); g.fillStyle = '#3c4950'; g.fillRect(0, y + 8, w, 4); }
    g.save(); g.beginPath(); g.rect(w / 2 - 62, 0, 124, h); g.clip(); g.fillStyle = '#ffb53d'; g.fillRect(0, 0, w, h); g.fillStyle = '#14191c'; for (let y = -200; y < h + 200; y += 104) { g.beginPath(); g.moveTo(w / 2 - 62, y); g.lineTo(w / 2, y + 62); g.lineTo(w / 2 + 62, y); g.lineTo(w / 2 + 62, y + 52); g.lineTo(w / 2, y + 114); g.lineTo(w / 2 - 62, y + 52); g.fill(); } g.restore();
  });
  const lockT = tex(1024, 1484, (g, w, h) => { // padlock, drawn white so its colour follows the gate state
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 34; const y = 400; g.beginPath(); g.arc(w / 2, y, 215, 0, 7); g.stroke(); g.fillRect(w / 2 - 98, y - 14, 196, 138); g.lineWidth = 28; g.beginPath(); g.arc(w / 2, y - 20, 62, Math.PI, 0); g.stroke(); g.fillStyle = '#000'; g.beginPath(); g.arc(w / 2, y + 44, 21, 0, 7); g.fill(); g.fillRect(w / 2 - 9, y + 48, 18, 44);
  });
  const leafG = [0, .5].map(o => { const g = new T.PlaneGeometry(HW, TOP), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * .5 + o); return g; });
  const plate = (g, text, sub, ink) => {
    const w = 1024, h = 256; g.fillStyle = '#050a0b'; g.fillRect(0, 0, w, h);
    let s = 128; do { g.font = `800 ${s}px ${HEAD}`; s -= 3; } while (g.measureText(text).width > w - 90);
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, 98); g.font = `600 42px ${MONO}`; g.fillStyle = '#b9d4c8'; g.fillText(sub, w / 2, 206);
    g.fillStyle = '#050a0b66'; for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 1.6, h); for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 1.6);
  };
  // the usual picture of a database: three stacked discs
  const dbM = std({ color: 0x2f6fb4, emissive: 0x1d5fae, emissiveIntensity: .35, roughness: .35 }), lidM = std({ color: 0x5b9be0, emissive: 0x2f7fd6, emissiveIntensity: .35, roughness: .35 }), ringM = plain(0x9fdcff);
  const dbStack = (p, x, z, r, h, n = 3) => { for (let k = 0; k < n; k++) { const y = h / 2 + k * h * 1.13; add(p, new T.CylinderGeometry(r, r, h, 48), [dbM, lidM, lidM], x, y, z); add(p, new T.TorusGeometry(r * 1.005, r * .03, 8, 56), ringM, x, y + h / 2, z).rotation.x = Math.PI / 2; if (k < n - 1) add(p, cyl(r * .9, r * .9, h * .16, 40), M.dark, x, y + h * .56, z); for (const q of [0, 1, 2]) add(p, ball(r * .055, 10), [M.mint, M.mint, M.amber][q], x + (q - 1) * r * .17, y, z + r * .99); } };
  const fins = [];
  const gates = GATES.map(([name, line], i) => {
    const g = group(scene, 0, 0, gateZ(i)), trim = std({ color: 0x0d3a2a, emissive: 0x52f0a0, emissiveIntensity: .8, roughness: .4 });
    add(g, bodyG, M.steel, 0, 0, -1.5);
    for (const d of [-1, 1]) add(g, rackG, M.rack, d * 5.75, 5.1, 1.53);
    for (let k = 0; k < hole.length - 1; k++) rod(g, [...hole[k], 1.6], [...hole[k + 1], 1.6], .13, trim);
    add(g, box(11.2, 2.95, .3), M.dark, 0, 12.05, 1.6); const t = tex(1024, 256, c => plate(c, name, line, '#ffc46b')); screen(g, 10.6, 2.65, t, 0, 12.05, 1.77);
    const face = std({ map: doorT, roughness: .6, emissive: 0x52f0a0, emissiveMap: lockT, emissiveIntensity: 1 }), leaves = [-1, 1].map((d, k) => { const l = group(g, d * HW / 2, 0, .2); add(l, box(HW, TOP, .3), M.steel, 0, TOP / 2, 0); add(l, leafG[k], face, 0, TOP / 2, .16); return l; });
    for (let x = -6.4; x <= 6.5; x += .8) fins.push([x, 15.4, g.position.z]);
    for (const d of [-1, 1]) {
      if (i < 6) cap(g, d * 10.2, 0, 2, 13.5, d > 0 ? -2.4 : -.9); else dbStack(g, d * 11, 0, 2.7, 4.1);
      add(g, cyl(.05, .09, 3.4, 8), M.alu, d * 10.2, 15.4, 0); add(g, ball(.17, 10), M.red, d * 10.2, 17.2, 0); beacons.push(glow(g, 0xff5a4d, 2.4, d * 10.2, 17.2, .3, .9));
      const n = i === 0 ? 5 : 1; for (let k = 0; k < n; k++) { add(g, box(9.6, 6.6, .5), [M.dark, M.dark, M.dark, M.dark, M.ram, M.ram], d * (17.4 + k * 10), 3.3, -.4 - (k % 2) * 1.4); }
      for (let k = 0; k < 26; k++) leds.push([d * (4.35 + rnd() * 2.8), .8 + Math.floor(rnd() * 18) * .5, g.position.z + 1.62]);
    }
    return { g, name, line, t, trim, face, leaves, open: 0, sign: name };
  });
  const finI = new T.InstancedMesh(box(.2, 1.7, 2.7), M.alu, fins.length); fins.forEach((p, i) => finI.setMatrixAt(i, m4.makeTranslation(...p))); finI.frustumCulled = false; scene.add(finI);

  /* ---------- aisles between the gates ---------- */
  const courts = [], wires = [std({ color: 0xff8a3c }), std({ color: 0x2f8fe0 }), std({ color: 0xf2c14e })];
  for (let i = 0; i < 6; i++) {
    const c = group(scene, 0, 0, gateZ(i) - GAP / 2);
    for (const d of [-1, 1]) {
      const L = GAP - 3, w = new T.PlaneGeometry(L, 7.5), u = w.attributes.uv; for (let k = 0; k < u.count; k++) u.setX(k, u.getX(k) * 13);
      const m = add(c, w, M.rack, d * 15, 3.75, 0); m.rotation.y = -d * Math.PI / 2; add(c, box(1.4, .3, L), M.alu, d * 15.4, 7.6, 0);
      wires.forEach((mat, k) => { const pts = []; for (let z = -20; z <= 20; z += 5) pts.push([d * (14.9 + k * .22), 7.95 + (Math.abs(z / 5) % 2 ? -.12 : .3 + k * .12), z]); cable(c, pts, .09, mat); });
      for (let k = 0; k < 150; k++) leds.push([d * 14.95, .4 + Math.floor(rnd() * 19) * .375, c.position.z - 20 + rnd() * 40]);
    }
    courts.push(c);
  }
  // blinking LEDs of all racks in one draw call
  const ledU = { t: { value: 0 }, px: { value: 1 }, dens: { value: .0125 } };
  {
    const g = new T.BufferGeometry(), pos = [], c = [], ph = []; leds.forEach(p => { pos.push(...p); const q = new T.Color(pick([0x52f0a0, 0x52f0a0, 0x52f0a0, 0xffb53d, 0x58bdff])); c.push(q.r, q.g, q.b); ph.push(rnd() * 40, .5 + rnd() * 3); });
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('ph', new T.Float32BufferAttribute(ph, 2));
    const l = new T.Points(g, new T.ShaderMaterial({ uniforms: ledU, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'attribute vec3 color;attribute vec2 ph;uniform float t,px,dens;varying vec4 c;void main(){vec4 v=modelViewMatrix*vec4(position,1.);float on=step(.35,fract(t*ph.y+ph.x));c=vec4(color,(.15+.85*on)*exp(-dens*dens*v.z*v.z));gl_Position=projectionMatrix*v;gl_PointSize=max(1.5,px*.34/-v.z);}',
      fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c.rgb,c.a*smoothstep(.5,.12,d));}' })); l.frustumCulled = false; scene.add(l);
  }
  // small parts along the bus
  [[0, 'BEKASYL'], [1, 'EXPRESS'], [2, 'FIRESTORE'], [3, 'FLUTTER'], [4, 'BCRYPT'], [5, 'PRISMA']].forEach(([i, s]) => { chip(courts[i], -8.6, -8, 4.6, 3.4, s); cap(courts[i], -11.6, -14, .8, 2.6, .6); cap(courts[i], -9.6, -15.5, .6, 1.8, .2); cap(courts[i], 12, 2, .9, 2.8, -2); chip(courts[i], 8.6, 4, 3.4, 2.4, pick(['CPU', 'I/O', 'CACHE'])); });

  /* ---------- 1. about: a developer's desk ---------- */
  {
    const s = group(courts[0], 6.3, 0, -11.8); s.rotation.y = -.2; s.scale.setScalar(1);
    const wood = std({ color: 0xc98d55, roughness: .6 }); add(s, box(6, .18, 2.3), wood, 0, 1.9, 0); for (const x of [-2.8, 2.8]) add(s, box(.16, 1.9, 2), M.dark, x, .95, 0);
    const a = tex(1024, 640, (g, w, h) => code(g, w, h, [[['const ', K], ['dev', N0], [' = {', P]], [['  name: ', P], ["'Bekasyl'", S], [',', P]], [['  city: ', P], ["'Taraz'", S], [',', P]], [['  year: ', P], ['3', N0], [',', P]], [['  role: ', P], ["'backend'", S]], [['};', P]], [['dev', N0], ['.openTo(', P], ["'internship'", S], [');', P]]], 50, 'about.ts'));
    const b = tex(640, 860, (g, w, h) => code(g, w, h, [[['$ ', C], ['npm run dev', P]], [['> tsx src/index.ts', C]], [], [['ready ', '#4df79a'], ['on :3000', P]], [], [['POST ', K], ['/register ', P], ['201', '#4df79a']], [['POST ', K], ['/login ', P], ['200', '#4df79a']], [['GET ', K], ['/profile ', P], ['200', '#4df79a']], [['POST ', K], ['/login ', P], ['401', '#ff8a78']]], 40, 'terminal'));
    const mon = (w, h, t, x, z, r) => { const m = group(s, x, 2, z); m.rotation.y = r; add(m, box(.16, .9, .1), M.dark, 0, .4, -.1); add(m, box(.9, .06, .5), M.dark, 0, .03, -.05); add(m, box(w + .16, h + .16, .12), M.dark, 0, .75 + h / 2, 0); screen(m, w, h, t, 0, .75 + h / 2, .065); glow(m, 0x7fe0c0, w * 2, 0, .75 + h / 2, -.6, .35); };
    mon(3.1, 1.94, a, -1, -.45, .1); mon(1.35, 1.81, b, 1.5, -.3, -.3);
    const keys = tex(512, 180, (g, w, h) => { g.fillStyle = '#1a2125'; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let k = 0; k < 13; k++) { g.fillStyle = (r + k) % 9 ? '#e6efe9' : '#ffb53d'; g.fillRect(12 + k * 38, 10 + r * 41, 32, 34); } });
    add(s, box(1.8, .08, .62), [M.dark, M.dark, std({ map: keys }), M.dark, M.dark, M.dark], -1, 2.03, .65);
    add(s, cyl(.2, .17, .42, 18), M.white, .65, 2.2, .6); const h = add(s, new T.TorusGeometry(.13, .035, 8, 16), M.white, .87, 2.2, .6); h.scale.y = 1.1; add(s, cyl(.17, .17, .02, 18), std({ color: 0x4a2a18 }), .65, 2.4, .6);
    const steam = glow(s, 0xffffff, .7, .65, 2.75, .6, .22); moving.push(t => { steam.position.y = 2.7 + (t * .35 % .6); steam.material.opacity = .26 * (1 - (t * .35 % .6) / .6); });
    const pc = group(s, 2.4, 2, .3); add(pc, box(.9, 1.5, 1.2), M.dark, 0, .75, 0); const fan = [0, 1].map(k => { const f = add(pc, new T.TorusGeometry(.26, .045, 8, 26), k ? M.blue : M.mint, 0, .42 + k * .66, .62); for (let j = 0; j < 3; j++) { const bl = add(f, box(.44, .07, .02), M.alu); bl.rotation.z = j * 1.047; } return f; }); moving.push(t => fan.forEach((f, k) => f.rotation.z = t * (k ? -5 : 6)));
    const ch = group(courts[0], 4.7, 0, -8.8); ch.rotation.y = 2.5; const seat = std({ color: 0xf07a2e }); add(ch, box(1.3, .24, 1.2), M.dark, 0, 1.15, 0); const back = add(ch, box(1.2, 1.9, .24), seat, 0, 2.2, -.58); back.rotation.x = -.12; add(ch, box(.8, .4, .16), M.dark, 0, 2.85, -.52); add(ch, cyl(.08, .08, .9, 8), M.alu, 0, .65, 0); for (let k = 0; k < 5; k++) { const l = group(ch, 0, .2, 0); l.rotation.y = k * 1.257; add(l, box(.1, .1, .75), M.alu, 0, 0, .36); add(l, ball(.1, 8), M.dark, 0, -.09, .72); }
    moving.push(t => { ch.rotation.y = 2.5 + Math.sin(t * .5) * .18; });
  }

  /* ---------- 2. API: request and response terminals, driven by the simulator ---------- */
  const terms = [-1, 1].map(d => {
    const b = group(courts[1], d * 6.1, 0, -12.4); b.rotation.y = -d * .3; add(b, cyl(.16, .16, 2.2, 10), M.alu, 0, 1.1, 0); add(b, cyl(.8, 1, .3, 20), M.dark, 0, .15, 0); add(b, box(4.1, 2.75, .2), M.dark, 0, 3.55, 0);
    const t = tex(880, 580, () => {}); screen(b, 3.9, 2.55, t, 0, 3.55, .11); glow(b, d < 0 ? 0x58bdff : 0x52f0a0, 6.5, 0, 3.5, -.7, .35); return t;
  });
  const showTerms = s => {
    const q = s || { req: 'POST /register', res: '...', ok: true }, st = q.res === '...' ? '#ffc46b' : q.ok ? '#4df79a' : '#ff8a78';
    code(terms[0].image.getContext('2d'), 880, 580, [[[q.req, P]], [], [['content-type:', C]], [['  application/json', S]]], 58, 'request');
    code(terms[1].image.getContext('2d'), 880, 580, [[['HTTP/1.1', C]], [[q.res, st]], [], [[q.res === '...' ? 'waiting' : q.ok ? 'next()' : 'stopped', st]]], 58, 'response');
    terms.forEach(t => t.needsUpdate = true);
  };
  showTerms();

  /* ---------- 3. messenger: two phones, messages fly between them ---------- */
  const phone = (p, x, y, z, r, k, draw) => { const g = group(p, x, y, z); g.rotation.y = r; g.scale.setScalar(k); add(g, extrude(rounded(1.3, 2.6, .3), .24), M.dark, 0, 0, -.12); screen(g, 2.34, 4.9, tex(468, 980, draw), 0, 0, .13); add(g, box(.5, .07, .02), M.dark, 0, 2.33, .14); return g; };
  {
    const chat = (mine, name) => (g, w, h) => { g.fillStyle = '#0b1f1a'; g.fillRect(0, 0, w, h); g.fillStyle = '#17382f'; g.fillRect(0, 0, w, 130); g.fillStyle = mine ? '#ffb53d' : '#58bdff'; g.beginPath(); g.arc(70, 78, 34, 0, 7); g.fill(); g.fillStyle = '#eef6f0'; g.font = '600 34px Onest, sans-serif'; g.fillText(name, 124, 90);
      [[0, 300, 170], [1, 250, 260], [0, 220, 380], [1, 320, 470], [1, 180, 590], [0, 290, 680]].forEach(([m, l, y]) => { const r = mine ? m : 1 - m; g.fillStyle = r ? '#2aa872' : '#24433a'; g.fillRect(r ? w - l - 24 : 24, y, l, 78); g.fillStyle = '#eef6f0'; g.fillRect((r ? w - l - 24 : 24) + 20, y + 22, l - 60, 11); g.fillRect((r ? w - l - 24 : 24) + 20, y + 44, l - 110, 11); }); g.fillStyle = '#17382f'; g.fillRect(24, h - 120, w - 48, 76); };
    const A = phone(courts[2], 4.7, 3.1, -10.4, .3, 1, chat(1, 'online')), B = phone(courts[2], 8.7, 3.1, -12, -.34, 1, chat(0, 'online')); for (const [x, z] of [[4.7, -10.5], [8.7, -12.1]]) add(courts[2], box(2.4, .5, 1.1), M.steel, x, .25, z); glow(courts[2], 0x52f0a0, 9, 7, 3.4, -13, .3); moving.push(t => { A.position.y = 3.15 + Math.sin(t * 1.1) * .06; B.position.y = 3.15 + Math.sin(t * 1.1 + 1.6) * .06; });
    const s = rounded(1.5, .82, .4), tail = new T.Shape(); tail.moveTo(-1.35, -.4); tail.lineTo(-1.3, -1.4); tail.lineTo(-.3, -.75); const bg = extrude(s, .4), tg = extrude(tail, .4), line = plain(0x07241c);
    for (let i = 0; i < 4; i++) {
      const d = i % 2 ? -1 : 1, color = d > 0 ? 0xffb53d : 0x52f0a0, b = group(courts[2]), m = std({ color, emissive: color, emissiveIntensity: .55 }); b.scale.setScalar(.62); add(b, bg, m, 0, 0, -.2); add(b, tg, m, 0, 0, -.2).scale.x = d;
      add(b, box(1.9, .15, .04), line, -.1, .28, .24); add(b, box(1.3, .15, .04), line, -.4, -.1, .24); const c1 = add(b, box(.08, .3, .04), line, .72, -.4, .24), c2 = add(b, box(.08, .52, .04), line, .95, -.34, .24); c1.rotation.z = .7; c2.rotation.z = -.6;
      moving.push(t => { const u = (t * .11 + i * .27) % 1, x = d > 0 ? u : 1 - u; b.position.set(4.7 + x * 4, 6.1 + Math.sin(u * Math.PI) * 2.6 + (d > 0 ? 0 : .9), -10 - x * 2); const k = Math.min(1, u * 7, (1 - u) * 7); b.scale.setScalar(.62 * k + .001); b.rotation.y = Math.sin(t + i) * .14; });
    }
  }

  /* ---------- 4. bank: phone with a QR code, card, coins and the transaction ---------- */
  {
    const s = group(courts[3], 6.3, 0, -11.6); s.rotation.y = -.16; s.scale.setScalar(.92);
    const qr = (g, X, Y, w) => { g.fillStyle = '#f4f8f3'; g.fillRect(X, Y, w, w); const c = w / 25, D = '#07241c', eye = (x, y) => { g.fillStyle = D; g.fillRect(X + x * c, Y + y * c, 7 * c, 7 * c); g.fillStyle = '#f4f8f3'; g.fillRect(X + (x + 1) * c, Y + (y + 1) * c, 5 * c, 5 * c); g.fillStyle = D; g.fillRect(X + (x + 2) * c, Y + (y + 2) * c, 3 * c, 3 * c); }; g.fillStyle = D; for (let x = 2; x < 23; x++) for (let y = 2; y < 23; y++) if (!((x < 10 && y < 10) || (x > 14 && y < 10) || (x < 10 && y > 14)) && rnd() > .5) g.fillRect(X + x * c, Y + y * c, c + .5, c + .5); eye(2, 2); eye(16, 2); eye(2, 16); };
    phone(s, 2.6, 3.1, -.6, -.15, 1, (g, w, h) => { g.fillStyle = '#0c3b2c'; g.fillRect(0, 0, w, h); g.fillStyle = '#eef6f0'; g.textAlign = 'center'; g.font = `800 62px ${HEAD}`; g.fillText('DEMO', w / 2, 170); g.font = `600 46px ${MONO}`; g.fillText('5 000 ₸', w / 2, 250); qr(g, 64, 310, w - 128); g.fillStyle = '#ffb53d'; g.fillRect(64, 760, w - 128, 100); g.fillStyle = '#07241c'; g.font = `800 46px ${HEAD}`; g.fillText('QR', w / 2, 826); }); add(s, box(2.4, .5, 1.1), M.steel, 2.6, .25, -.7);
    const cardT = tex(768, 480, (g, w, h) => { g.fillStyle = '#e8792d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffb066'; g.lineWidth = 7; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(330 + k * 30, h); g.lineTo(330 + k * 30, 330 - k * 12); g.lineTo(470 + k * 30, 190 - k * 12); g.lineTo(w, 190 - k * 12); g.stroke(); } g.fillStyle = '#ffd98a'; g.fillRect(64, 110, 118, 88); g.fillStyle = '#a8741a'; g.fillRect(64, 152, 118, 4); g.fillRect(121, 110, 4, 88); g.fillStyle = '#1d0f05'; g.font = `600 54px ${MONO}`; g.fillText('0000 0000 0000', 64, 410); g.font = `800 48px ${HEAD}`; g.fillText('DEMO', 64, 78); });
    const e = std({ color: 0xffd98a }), card = add(s, box(2.9, 1.8, .08), [e, e, e, e, std({ map: cardT, roughness: .35, emissive: 0xffffff, emissiveMap: cardT, emissiveIntensity: .3 }), e], -.9, 3.2, .4); moving.push(t => { card.rotation.y = .1 + Math.sin(t * .8) * .35; card.position.y = 2.7 + Math.sin(t * 1.3) * .09; });
    const coin = cyl(.4, .4, .12, 24); [[-2.2, 6], [-1.3, 10], [-.4, 4], [.5, 7]].forEach(([x, n]) => { for (let k = 0; k < n; k++) add(s, coin, M.gold, x + (rnd() - .5) * .08, .1 + k * .13, .9 + (rnd() - .5) * .08); });
    const tx = tex(900, 420, (g, w, h) => code(g, w, h, [[['runTransaction', N0], ['(', P]], [['  balance ', P], ['-5000', '#ff8a78']], [['  history ', P], ['+1', '#4df79a']], [[')  ', P], ['commit', '#4df79a']]], 58)); screen(s, 4.3, 2, tx, -.4, 5.6, -1); add(s, box(4.5, 2.2, .1), M.dark, -.4, 5.6, -1.07); for (const x of [-2.3, 1.5]) add(s, box(.1, 4.6, .1), M.alu, x, 2.3, -1.1); glow(s, 0x52f0a0, 7, -.4, 5.4, -1.6, .3);
  }

  /* ---------- 5. StudyDuel: two bots with flashcards ---------- */
  {
    const make = (x, d, text, bg, fg, body, eye) => {
      const s = group(courts[4], x, 0, -11.6), m = std({ color: body, roughness: .45 }); s.rotation.y = -d * .6; s.scale.setScalar(1.12);
      add(s, cyl(.75, .9, .3, 24), M.dark, 0, .25, 0); add(s, cyl(.22, .22, .5, 12), M.alu, 0, .6, 0); add(s, extrude(rounded(.85, .8, .25), 1.1), m, 0, 1.65, -.55); add(s, box(1, .5, .04), M.dark, 0, 1.75, .57); for (let k = 0; k < 3; k++) add(s, ball(.08, 10), [M.mint, M.amber, M.blue][k], -.3 + k * .3, 1.75, .6);
      const hd = group(s, 0, 3.25, 0); add(hd, cyl(.16, .16, .4, 10), M.alu, 0, -.75, 0); add(hd, extrude(rounded(1.05, .72, .22), .8), m, 0, 0, -.45);
      const f = tex(512, 340, (g, w, h) => { g.fillStyle = '#06100d'; g.fillRect(0, 0, w, h); g.strokeStyle = eye; g.lineWidth = 26; g.lineCap = 'round'; for (const q of [-1, 1]) { g.beginPath(); if (d < 0) { g.moveTo(256 + q * 110 - 42, 160); g.lineTo(256 + q * 110, 112); g.lineTo(256 + q * 110 + 42, 160); } else { g.moveTo(256 + q * 110 + q * 38, 100); g.lineTo(256 + q * 110 - q * 38, 136); g.lineTo(256 + q * 110 + q * 38, 172); } g.stroke(); } g.beginPath(); g.moveTo(206, 238); g.lineTo(306, 238); g.stroke(); });
      screen(hd, 1.8, 1.2, f, 0, 0, .36); add(hd, cyl(.03, .03, .55, 6), M.alu, 0, .98, 0); add(hd, ball(.12, 10), d < 0 ? M.mint : M.amber, 0, 1.28, 0); for (const q of [-1, 1]) { add(hd, cyl(.2, .2, .16, 14), M.dark, q * 1.1, 0, -.05).rotation.z = Math.PI / 2; const a = add(s, cyl(.13, .13, 1.1, 10), M.alu, q * 1.02, 1.75, .35); a.rotation.set(-.9, 0, q * .2); add(s, ball(.2, 12), m, q * 1.08, 1.45, .8); }
      const c = group(courts[4], x - d * 1.25, 2.3, -9.4); add(c, box(1.7, 2.4, .1), [M.gold, M.gold, M.gold, M.gold, plain(0xffffff, { map: labelT(text, 256, 360, bg, fg, 230) }), M.dark]); c.scale.setScalar(.7);
      moving.push(t => { hd.rotation.y = Math.sin(t * .8 + d) * .25; s.position.y = Math.sin(t * 1.7 + d) * .05 + .05; c.position.y = 4.9 + Math.sin(t * 1.5 + d) * .16; c.rotation.y = -d * .2 + Math.sin(t * .9 + d) * .22; c.rotation.z = d * .08; });
    };
    make(4.5, -1, '?', '#f2f5f1', '#0f5a41', 0xe9f0ea, '#4df79a'); make(8.7, 1, '✓', '#ffb53d', '#2b1a0e', 0xf07a2e, '#ffb53d');
    const v = tex(256, 256, g => { g.font = `800 150px ${HEAD}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffb53d'; g.fillText('VS', 128, 132); }); const vs = add(courts[4], new T.PlaneGeometry(2.4, 2.4), plain(0xffffff, { map: v, transparent: true }), 6.6, 4.1, -13); moving.push(t => vs.scale.setScalar(1 + Math.sin(t * 2.4) * .06));
  }

  /* ---------- 6. stack: labelled containers and a crane ---------- */
  {
    const s = group(courts[5], 7.1, 0, -14.5); s.rotation.y = -.14; s.scale.setScalar(.86);
    const con = (p, x, y, z, text, bg) => {
      const side = (w, label) => tex(w, 256, (g, a, h) => { g.fillStyle = bg; g.fillRect(0, 0, a, h); for (let k = 0; k < a; k += 32) { g.fillStyle = '#00000030'; g.fillRect(k, 14, 13, h - 28); g.fillStyle = '#ffffff20'; g.fillRect(k + 13, 14, 5, h - 28); } g.fillStyle = '#00000045'; g.fillRect(0, 0, a, 12); g.fillRect(0, h - 12, a, 12); if (label) { let q = 104; do { g.font = `800 ${q}px ${HEAD}`; q -= 4; } while (g.measureText(label).width > a * .84); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(label, a / 2, h / 2 + 6); } });
      const f = std({ map: side(640, text), roughness: .6 }), e = std({ map: side(256), roughness: .6 }); return add(p, box(4.2, 1.68, 1.8), [e, e, e, e, f, f], x, y, z);
    };
    con(s, -2.2, .86, 0, 'PostgreSQL', '#2f6296'); con(s, 2.2, .86, -.2, 'Prisma', '#5a4bb0'); con(s, -1.7, 2.56, 0, 'Node.js', '#2f8a4a'); con(s, 2.6, 2.56, -.1, 'Flutter', '#1f9fd6'); con(s, .3, 4.26, 0, 'TypeScript', '#2f74c8');
    const y = std({ color: 0xffb53d, roughness: .5 }); for (const x of [-4.9, 5.2]) for (const z of [-1.7, 1.7]) add(s, box(.26, 9.6, .26), y, x, 4.8, z); for (const z of [-1.7, 1.7]) add(s, box(10.6, .4, .3), y, .15, 9.5, z); for (const x of [-4.9, 5.2]) add(s, box(.3, .3, 3.6), y, x, 9.5, 0);
    const cr = group(s, 0, 9.4, 0); add(cr, box(1.3, .4, 3), M.dark); for (const x of [-1.6, 1.6]) rod(cr, [x * .3, -.1, 0], [x, -1.5, 0], .03, M.alu); con(cr, 0, -2.3, 0, 'Docker', '#e8792d'); moving.push(t => { cr.position.x = .4 + Math.sin(t * .45) * 1.7; cr.rotation.z = Math.cos(t * .45) * .03; });
  }

  /* ---------- PostgreSQL core ---------- */
  const treasury = group(scene, 0, 0, gateZ(6)), rings = [];
  {
    const inside = plain(0x061b2c); add(treasury, box(9, 9.8, .3), inside, 0, 4.9, -4.4); for (const d of [-1, 1]) add(treasury, box(.3, 9.8, 4), inside, d * 4.2, 4.9, -3); add(treasury, box(9, .3, 4), inside, 0, 9.8, -3);
    screen(treasury, 6.3, 4.6, tex(1024, 748, (g, w, h) => code(g, w, h, [[['select * from ', K], ['users', N0]], [['where ', K], ['id = ', P], ['1', N0], [';', P]], [], [['name  ', C], ['Bekasyl', S]], [['role  ', C], ['backend', S]], [['city  ', C], ['Taraz', S]], [], [['(1 row)', C]]], 58, 'psql')), 0, 6.1, -4.2);
        for (let k = 0; k < 4; k++) { add(treasury, new T.CylinderGeometry(8, 8, 5.1, 64), [dbM, lidM, lidM], 0, 3 + k * 5.9, -15); const r = add(treasury, new T.TorusGeometry(8.05, .16, 8, 72), ringM, 0, 5.75 + k * 5.9, -15); r.rotation.x = Math.PI / 2; rings.push(r); add(treasury, cyl(7.3, 7.3, .8, 48), M.dark, 0, 5.9 + k * 5.9 - (k === 3 ? .6 : 0), -15).visible = k < 3; for (const q of [-1, 0, 1]) add(treasury, ball(.34, 12), q ? M.mint : M.amber, 4.9 + q * .95, 3 + k * 5.9, -15 + Math.sqrt(64 - (4.9 + q * .95) ** 2)); }
    const beam = add(treasury, new T.CylinderGeometry(6, 7, 90, 32, 1, true), new T.MeshBasicMaterial({ color: lin(0x9fdcff), toneMapped: false, transparent: true, opacity: .1, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }), 0, 68, -15); moving.push(t => { beam.material.opacity = .09 + Math.sin(t * 1.4) * .03; });
    for (const d of [-1, 1]) for (let k = 0; k < 4; k++) cap(treasury, d * (15 + k * 4), 8 - k * 5, 1.3, 5.4 + (k % 2) * 1.6, d > 0 ? -2.4 : -.8);
  }
  const pinI = new T.InstancedMesh(box(.22, .12, .5), M.gold, pins.length); pins.forEach((p, i) => pinI.setMatrixAt(i, m4.makeTranslation(...p))); pinI.frustumCulled = false; scene.add(pinI);

  /* ---------- the hero: a young developer in a hoodie, headphones and pixel sunglasses, he carries the request ---------- */
  const hero = group(scene, 1, 0, 17), hs = group(hero); hs.scale.setScalar(1.3);
  const H = {};
  {
    const cloth = std({ color: 0xf07a2e, roughness: .85 }), rib = std({ color: 0xc95a18, roughness: .9 }), hairM = std({ color: 0x1c1512, roughness: .7 }), jeans = std({ color: 0x2b4366, roughness: .9 }), flatK = .74, black = plain(0x07090a);
    const coatT = tex(1024, 512, (g, w, h) => {
      const c = w * .25, b = w * .75; g.fillStyle = '#f07a2e'; g.fillRect(0, 0, w, h); g.fillStyle = '#c95a18'; g.fillRect(0, h - 44, w, 44); g.fillStyle = '#00000014'; for (let x = 0; x < w; x += 16) g.fillRect(x, h - 44, 7, 44);
      g.strokeStyle = '#c95a18'; g.lineWidth = 7; g.beginPath(); g.moveTo(c - 62, h - 172); g.lineTo(c + 62, h - 172); g.lineTo(c + 104, h - 60); g.lineTo(c - 104, h - 60); g.closePath(); g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = `800 60px ${HEAD}`; g.fillText('{ }', c, 224); g.font = `800 118px ${HEAD}`; g.fillText('</>', b, 338);
    });
    H.legs = [-1, 1].map(d => {
      const l = group(hs, d * .25, 1.2, 0); add(l, cyl(.25, .2, 1, 14), jeans, 0, -.46); add(l, cyl(.215, .215, .1, 14), std({ color: 0x5f7fae }), 0, -.94);
      const b = add(l, ball(.2, 14), M.white, 0, -1.06, .1); b.scale.set(.98, .62, 1.62); add(l, box(.34, .06, .6), M.mint, 0, -1.165, .1); add(l, box(.17, .03, .2), cloth, 0, -.955, .25).rotation.x = .5; return l;
    });
    const up = group(hs, 0, .36, 0), body = group(up); body.scale.z = flatK;
    const cm = add(body, new T.LatheGeometry([[.5, .62], [.57, .68], [.575, .95], [.57, 1.25], [.61, 1.55], [.655, 1.76], [.52, 1.94], [.2, 2.05]].map(p => new T.Vector2(...p)), 40), std({ map: coatT, side: T.DoubleSide })); cm.rotation.y = -Math.PI / 2; add(body, cyl(.5, .5, .1, 24), jeans, 0, .64, 0);
    // hood lies on the back, two drawstrings in front
    const hood = add(up, new T.TorusGeometry(.33, .1, 12, 28), cloth, 0, 2.02, -.05); hood.rotation.x = Math.PI / 2 - .32; hood.scale.set(1.08, 1, 1); const hb = add(up, ball(.42, 22), cloth, 0, 1.79, -.36); hb.scale.set(1.02, .82, .42); hb.rotation.x = .22;
    for (const d of [-1, 1]) { rod(up, [d * .13, 1.95, .4], [d * .16, 1.55, .485], .022, M.white); add(up, ball(.036, 8), M.white, d * .16, 1.54, .485); }

    H.head = group(up, 0, 2.06, 0); const hd = H.head; hd.scale.setScalar(.88);
    add(hd, cyl(.21, .23, .26, 14), M.skin, 0, .02); const face = add(hd, ball(.47, 28), M.skin, 0, .47); face.scale.set(.97, .98, .95); const jaw = add(hd, ball(.38, 24), M.skin, 0, .26, .035); jaw.scale.set(1.08, .74, 1); const nose = add(hd, ball(.07, 10), M.skin, 0, .4, .46); nose.scale.set(1, 1.2, 1);
    // short haircut: cropped sides and a combed-up fringe
    const hair = add(hd, new T.SphereGeometry(.49, 28, 18, 0, Math.PI * 2, 0, 1.72), hairM, 0, .52, -.05); hair.rotation.x = -.36; hair.scale.set(1.01, 1.02, 1); const nape = add(hd, ball(.44, 22), hairM, 0, .47, -.09); nape.scale.set(1.02, .9, .96);
    for (let k = 0; k < 6; k++) { const x = -.26 + k * .105, q = add(hd, ball(.19, 14), hairM, x, .93 + k * .018, .2 - Math.abs(x) * .3); q.scale.set(.85, .8, 1.3); q.rotation.set(-.45, 0, -.2); } const top = add(hd, ball(.36, 20), hairM, .02, .84, -.02); top.scale.set(1.12, .72, 1.12);
    for (const d of [-1, 1]) { const brow = add(hd, box(.21, .055, .06), hairM, d * .2, .7, .4); brow.rotation.set(-.1, d * .32, d * .08); add(hd, box(.05, .17, .12), hairM, d * .435, .5, .12); }
    // pixel sunglasses, like on his GitHub avatar
    const px = .056, gl = group(hd, 0, .56, .47); for (let r = 0; r < 4; r++) for (let c = 0; c < 17; c++) { const q = c < 8 ? c : c - 9, inL = c !== 8 && (r === 0 || (r === 1 && q >= 0 && q < 8) || (r === 2 && q > 0 && q < 7) || (r === 3 && q > 1 && q < 6)); if (r === 0 || inL) { const w = (r === 1 && (q === 2 || q === 4)) || (r === 2 && (q === 3 || q === 5)), x = (c - 8) * px; add(gl, box(px * 1.02, px * 1.02, .05), w ? M.white : black, x, -r * px, -Math.abs(x) * Math.abs(x) * .55); } } for (const d of [-1, 1]) { const a = add(gl, box(.04, px, .46), black, d * .475, 0, -.34); a.rotation.y = d * .02; }
    const smile = add(hd, new T.TorusGeometry(.14, .022, 6, 18, 1.7), std({ color: 0x7a2f22 }), .04, .3, .425); smile.rotation.z = Math.PI + .85; smile.rotation.x = .1;
    const bandM = std({ color: 0x1a2125, roughness: .4 }), band = add(hd, new T.TorusGeometry(.56, .055, 10, 36, Math.PI), bandM, 0, .52, -.02); band.scale.y = 1.12; for (const d of [-1, 1]) { const e = add(hd, cyl(.21, .21, .17, 22), bandM, d * .53, .46, -.02); e.rotation.z = Math.PI / 2; const r = add(hd, new T.TorusGeometry(.13, .024, 8, 24), M.mint, d * .625, .46, -.02); r.rotation.y = Math.PI / 2; } cable(hd, [[-.56, .38, .06], [-.5, .2, .3], [-.24, .14, .46]], .016, bandM); add(hd, ball(.04, 10), bandM, -.23, .14, .46);

    const arm = d => { const a = group(up, d * .64, 1.74, 0); add(a, ball(.2, 14), cloth, 0, 0); add(a, cyl(.19, .165, .72, 14), cloth, 0, -.36); add(a, cyl(.165, .15, .12, 14), rib, 0, -.72); const f = add(a, ball(.14, 12), M.skin, 0, -.86); f.scale.set(1, 1.08, .92); return a; };
    H.right = arm(-1); H.left = arm(1); add(H.left, cyl(.16, .16, .09, 14), black, 0, -.79);
    // the request itself: a glowing data packet above the palm
    const face2 = tex(256, 256, g => { g.fillStyle = '#0c3b2a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#8ff0b4'; g.lineWidth = 18; g.strokeRect(9, 9, 238, 238); g.fillStyle = '#d8ffe8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 92px ${HEAD}`; g.fillText('GET', 128, 134); });
    H.cubeM = plain(0xffffff, { map: face2 }); const l = H.lamp = group(H.right, 0, -.9, 0); H.cube = add(l, box(.52, .52, .52), H.cubeM, 0, .56, 0); H.glow = glow(l, 0x52f0a0, 3, 0, .56, 0, .6);
    H.light = new T.PointLight(0x9fffd0, 1.4, 20, 1.8); H.light.position.set(-.5, 1.6, 1); hero.add(H.light);
    const sh = add(hero, new T.CircleGeometry(1.05, 28), new T.MeshBasicMaterial({ color: 0x02100b, transparent: true, opacity: .5, depthWrite: false }), 0, .03); sh.rotation.x = -Math.PI / 2;
  }

  /* ---------- bits in the air ---------- */
  const N = 60, drift = bits.map((map, b) => { const g = new T.BufferGeometry(), p = new Float32Array(N * 3), k = []; for (let i = 0; i < N; i++) k.push([rnd() * 30 - 15, rnd() * 11, rnd() * 50, rnd() * 6]); g.setAttribute('position', new T.BufferAttribute(p, 3)); const s = new T.Points(g, new T.PointsMaterial({ map, color: b ? 0x9ff5c4 : 0xffc46b, size: .26, transparent: true, opacity: .8, depthWrite: false })); s.frustumCulled = false; scene.add(s); return { g, p, k, s }; });

  /* ---------- state ---------- */
  const goal = { z: 31, side: 1 }, cur = { z: 31, side: 1 }, ptr = { x: 0, y: 0 }, pc = { x: 0, y: 0 };
  let W = 1, Hh = 1, stacked = false, sim = null, phase = 0, last = 0, slow = 0, frames = 0, first = true, ratioScale = 1;
  const col = (a, b) => [new T.Color(a), new T.Color(b)], sc = { top: col('#030a0a', '#0a1d3d'), mid: col('#06251f', '#1b5599'), low: col('#0f6048', '#9bd3ff'), far: col('#0a2f27', '#2566a8'), near: col('#06201b', '#123f70'), fog: col('#0a2c26', '#4a8ac8'), hs: col('#a9dcd2', '#d3e8ff'), key: col('#eef6ff', '#fff2de') };
  const lerpC = (out, [a, b], t, linear) => { out.copy(a).lerp(b, t); if (linear) out.convertSRGBToLinear(); };
  const OK = lin(0x52f0a0), BAD = lin(0xff4a3a);

  function size() {
    W = innerWidth; Hh = innerHeight; stacked = W <= 900; const dpr = Math.min(devicePixelRatio || 1, stacked ? 1.4 : 1.6);
    renderer.setPixelRatio(dpr * ratioScale); renderer.setSize(W, Hh, false); camera.aspect = W / Hh; camera.fov = stacked && W < Hh ? 58 : 48;
    ledU.px.value = Hh * dpr * ratioScale / (2 * Math.tan(camera.fov * Math.PI / 360));
  }
  const sign = (g, text, ink) => { if (g.sign === text) return; g.sign = text; plate(g.t.image.getContext('2d'), text, g.line, ink); g.t.needsUpdate = true; };

  function frame(ms) {
    const t = calm ? 0 : ms / 1000, dt = Math.min(.1, last ? (ms - last) / 1000 : .016);
    if (last && ms - last < 700 && ++frames > 30) { slow = slow * .95 + (ms - last) * .05; if (slow > 30 && ratioScale > .55 && frames > 90) { ratioScale *= .8; frames = 31; slow = 20; size(); } }
    last = ms;
    const k = calm || first ? 1 : 1 - Math.exp(-dt * 4.2), pz = cur.z;
    cur.z += (goal.z - cur.z) * k; cur.side += (goal.side - cur.side) * k; pc.x += (ptr.x - pc.x) * k * .6; pc.y += (ptr.y - pc.y) * k * .6;
    const z = cur.z, coverK = smooth((z - 17) / 9), endK = smooth((gateZ(6) + 46 - z) / 9), dawn = smooth((-120 - z) / 135);

    // camera: the scene is pushed right to leave room for text, and centred while passing a gate
    const sx = stacked ? 0 : -W * .18 * cur.side, sy = stacked ? mix(Hh * .04, -Hh * .16, coverK) : 0;
    camera.setViewOffset(W, Hh, sx, sy, W, Hh);
    camera.position.set(pc.x * .7 + Math.sin(z * .07) * .35, mix(3.1, 2.5, coverK) + endK * .5 - pc.y * .35, z + (stacked ? 9 * coverK : 0)); camera.rotation.set(mix(.045, stacked ? .1 : .13, Math.max(coverK, endK)) + pc.y * .015, -pc.x * .03, 0);
    sky.position.set(camera.position.x, 0, z);

    // green night of the board turns into PostgreSQL blue
    lerpC(skyU.top.value, sc.top, dawn); lerpC(skyU.mid.value, sc.mid, dawn); lerpC(skyU.low.value, sc.low, dawn);
    lerpC(far.material.color, sc.far, dawn, 1); lerpC(near.material.color, sc.near, dawn, 1); lerpC(scene.fog.color, sc.fog, dawn, 1); lerpC(hemi.color, sc.hs, dawn, 1); lerpC(key.color, sc.key, dawn, 1);
    hemi.intensity = mix(1.05, 1.3, dawn); key.intensity = mix(1.25, 1.6, dawn); stars.forEach(s => s.material.opacity = .7 - dawn * .45); power.position.x = stacked ? 62 : -196; power.position.y = (stacked ? 226 + coverK * 330 : 178 + coverK * 14) - dawn * 230; power.visible = dawn < .9; coreGlow.position.y = mix(-120, 70, dawn); coreGlow.visible = dawn > .05; ledU.dens.value = scene.fog.density = mix(.0125, .008, dawn);

    // hero
    const lead = mix(mix(11.5, 14, endK), stacked ? 5 : 10.6, coverK), face = Math.max(coverK, endK), hz = z - lead, v = Math.abs(cur.z - pz) / dt;
    phase += Math.abs(cur.z - pz) * 1.5; const walk = clamp(v / 5) * (1 - face * .6), st = Math.sin(phase), idle = Math.sin(t * 1.8);
    hero.position.set(mix(stacked ? 0 : -.7, stacked ? .2 : .5 + endK * 1.1, face), 0, hz); hs.rotation.y = mix(Math.PI, mix(-.22, .2, endK), face) + pc.x * .12 * face;
    hs.position.y = Math.abs(Math.cos(phase)) * .09 * walk + idle * .012; hs.rotation.z = st * .035 * walk;
    H.legs[0].rotation.x = st * .75 * walk; H.legs[1].rotation.x = -st * .75 * walk;
    H.right.rotation.set(mix(-1.1, -.95, face) + st * .1 * walk, 0, mix(-.75, -.5, face)); H.lamp.rotation.set(-H.right.rotation.x, 0, 0); H.lamp.rotation.order = 'ZYX'; H.lamp.rotation.z = -H.right.rotation.z;
    H.cube.rotation.y = t * .9 + .5; H.cube.position.y = .56 + Math.sin(t * 2.1) * .05;
    const wave = face * (1 - walk); H.left.rotation.set(mix(st * .6 * walk, -.1, wave), 0, mix(.14, 2.55 + Math.sin(t * 5) * .22, wave)); H.head.rotation.set(-idle * .02, pc.x * .35 * face, idle * .03);
    H.glow.scale.setScalar(2.5 + Math.sin(t * 3) * .2); H.light.intensity = mix(1.2, .5, dawn); H.light.position.z = face > .5 ? 1.8 : -1;

    // gates open for the request; in the API aisle they follow the simulator
    if (sim && (z > -GAP - 1 || z < -GAP - 21)) { sim = null; showTerms(); }
    const rejected = sim && !sim.ok && sim.res !== '...'; H.cubeM.color.copy(rejected ? BAD : lin(0xffffff)); H.glow.material.color.copy(rejected ? BAD : OK);
    let ahead = 6;
    gates.forEach((g, i) => {
      const d = hz - g.g.position.z, on = i === 2 && sim; let want = smooth(((i === 6 ? 30 : 15) - d) / 9); if (on) want = sim.ok ? 1 : 0;
      g.open += (want - g.open) * (calm || first ? 1 : 1 - Math.exp(-dt * 6)); g.leaves[0].position.x = -HW / 2 - g.open * (HW + .1); g.leaves[1].position.x = HW / 2 + g.open * (HW + .1);
      const bad = on && rejected; g.trim.emissive.copy(bad ? BAD : OK); g.trim.emissiveIntensity = bad ? 1.6 : .65 + g.open * .7; g.face.emissive.copy(bad ? BAD : OK);
      sign(g, on ? sim.text : g.name, on ? (sim.res === '...' ? '#ffc46b' : sim.ok ? '#5ff5aa' : '#ff8a78') : '#ffc46b'); g.g.visible = g.g.position.z < z + 6 && g.g.position.z > z - 190; if (d > -4 && i < ahead) ahead = i;
    });
    const ag = gates[ahead], bad = ahead === 2 && rejected; gateLight.position.set(0, 6.5, ag.g.position.z + 6); gateLight.color.copy(bad ? BAD : OK); gateLight.intensity = (bad ? 2.4 : .35 + ag.open * .8) * smooth((60 - (z - ag.g.position.z)) / 25);
    const ci = clamp(Math.floor(-z / GAP), 0, 5); courtLight.position.set(6, 7, gateZ(ci) - 24); courtLight.intensity = 1.3 * smooth((-z - ci * GAP) / 8) * smooth((ci * GAP + 40 + z) / 8);
    courts.forEach(c => c.visible = c.position.z < z + 26 && c.position.z > z - 120); treasury.visible = z < -130;

    if (!calm || first) { moving.forEach(f => f(t)); beacons.forEach((b, i) => b.material.opacity = .25 + .7 * Math.max(0, Math.sin(t * 2.2 + (i >> 1)))); rings.forEach((r, i) => r.scale.setScalar(1 + Math.sin(t * 2 - i * .8) * .006)); }
    ledU.t.value = t;
    for (let i = 0; i < PN; i++) { const q = pk[i], a = ((q[1] + t * q[2] - z) % 90 + 90) % 90; packets.setMatrixAt(i, m4.makeTranslation(q[0], .1, z + 4 - (90 - a))); } packets.instanceMatrix.needsUpdate = true;
    drift.forEach(({ g, p, k, s }) => { for (let i = 0; i < N; i++) { const q = k[i]; p[i * 3] = q[0] + Math.sin(t * .5 + q[3]) * .5; p[i * 3 + 1] = (q[1] + t * .3 + q[3]) % 11; p[i * 3 + 2] = z - 3 - ((q[2] - z) % 50 + 50) % 50; } g.attributes.position.needsUpdate = true; s.material.opacity = .7 - dawn * .3; });

    renderer.render(scene, camera); first = false;
  }

  size(); addEventListener('resize', () => { size(); if (calm) frame(performance.now()); });
  addEventListener('pointermove', e => { if (calm || e.pointerType === 'touch') return; ptr.x = e.clientX / W * 2 - 1; ptr.y = e.clientY / Hh * 2 - 1; }, { passive: true });
  if (!calm) renderer.setAnimationLoop(frame); else frame(16);
  return {
    move(z, side) { goal.z = z; goal.side = side; if (calm) frame(performance.now()); },
    jump() { cur.z = goal.z; cur.side = goal.side; },
    request(s) { sim = s; showTerms(s); if (calm) frame(performance.now()); }
  };
}
return { create, gateZ, GAP };
})();
