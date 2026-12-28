/* TOMORROW Moments - Tet Dinh Mui 2027: "Đảo Xuân Đất Việt" (Studio-Grade Edition)
 * Built directly on the user's ISLAND_R = 52.0 3,535-line base:
 *   - Unified firework show controller (dead FINALE_CUES/autoFireworkTimer removed)
 *   - Separate THREE.Points pools: textSky (numbers & messages), shapeSky (hearts, roses, bursts + trails), tails
 *   - Zero shared-material mutations (dedicatedFadeMats + cloned gpuBloom materials with easeOutQuart)
 *   - Upfront renderer.compile(scene, camera), single post-assembly shadow bake, monotonic easeInOutCubic camera sweep
 *   - 4 sleek bronze flagpole uplights + ceremonial upward spotlight & backlit sheen inside Flag shader (zero cones)
 *   - Everyday Tet props & vignettes (motorbike/bicycle, chiếu cói, fluttering scroll rack, tea tray, Bánh Chưng,
 *     birdcages, seated family + village dog at hearth, giving lì xì under Mai Vàng, pausing Chùa Cầu couple)
 *   - 2-lane collision-free river traffic, moored "Thanh Tiền" Hero Boat with resting oar, 6 articulated Koi + ripples
 *   - Outdoor stereo ConvolverNode Web Audio foley (150-230ms speed-of-sound delay, pink/brown noise, soft saturation)
 *   - Public ~24s Night Opening Show (10->0 + 2 universal messages) + Secret "Thanh Tiền" Zoom Easter Egg
 */
(function () {
  'use strict';
  window.TOMORROW_MOMENTS_SCENES = window.TOMORROW_MOMENTS_SCENES || {};

  window.TOMORROW_MOMENTS_SCENES['tet-2027'] = {
    mount(ctx) {
      const container = ctx.container;
      const flashLayer = ctx.flashLayer;
      const bgMusic = ctx.bgMusic;
      const isMobile = !!ctx.isMobile;
      const isTablet = !!ctx.isTablet;
      const hasMusic = !!(ctx.musicUrl && String(ctx.musicUrl).trim());

      let disposed = false;
      let rafId = 0;
      const activeTimeouts = new Set();
      const activeIntervals = new Set();
      const introTimers = [];
      const trackedListeners = [];
      const fontRedrawCallbacks = [];

      function uiPatch(patch) {
        if (!disposed && ctx && typeof ctx.onUI === 'function') ctx.onUI(patch);
      }
      function trackTimeout(fn, ms) {
        const id = window.setTimeout(() => {
          activeTimeouts.delete(id);
          if (!disposed) fn();
        }, ms);
        activeTimeouts.add(id);
        return id;
      }
      function trackInterval(fn, ms) {
        const id = window.setInterval(() => {
          if (!disposed) fn();
        }, ms);
        activeIntervals.add(id);
        return id;
      }
      function clearIntroTimers() {
        while (introTimers.length) {
          const id = introTimers.pop();
          clearTimeout(id);
          activeTimeouts.delete(id);
        }
      }
      function addTrackedListener(target, type, fn, opts) {
        if (!target || !target.addEventListener) return;
        target.addEventListener(type, fn, opts);
        trackedListeners.push([target, type, fn, opts]);
      }

      // =========================================================================
      // 1. PRNG, EASING, SPACIOUS WORLD MAP (ISLAND_R = 52) & BUDGETS
      // =========================================================================
      let seed = 20270206;
      function rand() {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      }
      function randRange(a, b) { return a + (b - a) * rand(); }
      function clamp(v, min, max) { return v < min ? min : v > max ? max : v; }
      function lerp(a, b, t) { return a + (b - a) * t; }
      function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
      function easeOutQuart(t) { return 1 - Math.pow(1 - t, 4); }
      function easeOutQuint(t) { return 1 - Math.pow(1 - t, 5); }
      function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
      function smootherstep(t) { const x = clamp(t, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); }
      function easeOutBack(t) {
        const c1 = 1.56;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      }

      const ISLAND_R = 52.0;
      const RIVER_HALF_W = 6.0;
      function riverZ(x) {
        return 24.0 + Math.sin(x * 0.068) * 5.0;
      }
      function riverSlope(x) {
        return Math.cos(x * 0.068) * 0.068 * 5.0;
      }
      function islandMaxR(ang) {
        return ISLAND_R + Math.sin(ang * 5.0) * 1.45 + Math.cos(ang * 3.0 + 0.55) * 1.7;
      }

      // Spacious Zone A Heritage Landmarks
      const MAI_X = -1.2, MAI_Z = -0.8;
      const DAO_X = -17.2, DAO_Z = -6.8;
      const NEU_X = 11.4, NEU_Z = 3.6;
      const HOUSE_X = -1.0, HOUSE_Z = -17.6;
      const POND_X = 9.8, POND_Z = -13.2;
      const FLAG_X = 20.4, FLAG_Z = -11.4;
      const LION_X = 3.8, LION_Z = 7.6;
      const DRUM_X = 0.2, DRUM_Z = 8.4;
      const GATE_X = -7.2, GATE_Z = 13.6;
      const BRIDGE_X = -7.2;
      const BRIDGE_Z = riverZ(BRIDGE_X);
      const HERO_BOAT_BASE_X = 7.5;

      // Adaptive performance budgets (crisp visuals across Mobile / Tablet / Desktop)
      const MAI_COUNT = isMobile ? 1500 : (isTablet ? 2000 : 2500);
      const DAO_COUNT = isMobile ? 900 : (isTablet ? 1200 : 1550);
      const PETAL_COUNT = isMobile ? 160 : (isTablet ? 250 : 360);
      const LOTUS_COUNT = isMobile ? 28 : (isTablet ? 40 : 52);
      const SKY_LANTERN_COUNT = isMobile ? 12 : (isTablet ? 16 : 22);
      const COMET_TRAIL_COUNT = isMobile ? 90 : 150;
      const SKY_STAR_COUNT = isMobile ? 160 : (isTablet ? 220 : 300);
      const STEAM_COUNT = isMobile ? 12 : 18;
      const EMBER_COUNT = isMobile ? 14 : 22;
      // Dedicated pools for cinema-grade fireworks (never overwrite text!)
      const TEXT_SKY_N = isMobile ? 2600 : (isTablet ? 3400 : 4400);
      const SHAPE_SKY_N = isMobile ? 1800 : (isTablet ? 2400 : 3200);
      const SHELL_MAX = isMobile ? 900 : (isTablet ? 1300 : 1800);
      const TRAIL_SEGS = 6;

      const BUILD_DONE_AT = 13.6;
      const BUILD_SPEED_SCALE = 0.86;
      const FINALE_DURATION = 10.0;

      // =========================================================================
      // 2. OPTIONAL AUDIO HOOK (Hidden cleanly when TET_MUSIC_URL is empty)
      // =========================================================================
      let isMusicPlaying = false;
      let userMuted = false;
      let fadeTimer = null;
      let musicPlayToken = 0;

      function fadeVolume(toVol, durationMs, onDone) {
        if (fadeTimer) { clearInterval(fadeTimer); activeIntervals.delete(fadeTimer); fadeTimer = null; }
        const startVol = bgMusic.volume;
        const steps = Math.max(1, Math.round(durationMs / 40));
        let step = 0;
        fadeTimer = trackInterval(() => {
          step++;
          bgMusic.volume = clamp(startVol + (toVol - startVol) * (step / steps), 0, 1);
          if (step >= steps) {
            clearInterval(fadeTimer);
            activeIntervals.delete(fadeTimer);
            fadeTimer = null;
            if (onDone) onDone();
          }
        }, 40);
      }
      function startMusic() {
        if (!hasMusic || isMusicPlaying || userMuted || disposed) return;
        const tok = ++musicPlayToken;
        bgMusic.volume = 0.01;
        const p = bgMusic.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (disposed || tok !== musicPlayToken) { try { bgMusic.pause(); } catch (_) {} return; }
            isMusicPlaying = true;
            uiPatch({ audioPlaying: true });
            fadeVolume(0.75, 1100);
          }).catch(() => {});
        }
      }
      function stopMusic() {
        if (!hasMusic) return;
        musicPlayToken++;
        if (!isMusicPlaying) return;
        fadeVolume(0, 420, () => {
          try { bgMusic.pause(); } catch (_) {}
          isMusicPlaying = false;
          uiPatch({ audioPlaying: false });
        });
      }

      // =========================================================================
      // 3. THREE.JS SCENE, CRISP MOBILE RENDERER, SHARED CACHES & LIGHTING
      // =========================================================================
      let isDarkMode = !!ctx.isDark;
      let currentLang = ctx.lang || 'vi';
      const scene = new THREE.Scene();
      const FOV_DEG = 40;
      const camera = new THREE.PerspectiveCamera(FOV_DEG, 1, 0.5, 1400);

      // Sharp rendering on mobile & desktop (no blurry DPR=1 upscaling!)
      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.35 : 1.5));
      renderer.shadowMap.enabled = !isMobile;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.shadowMap.autoUpdate = false;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.09;
      container.appendChild(renderer.domElement);

      const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1);

      const skyBackdropGroup = new THREE.Group();
      scene.add(skyBackdropGroup);

      const matCache = new Map();
      const extraTextures = [];
      function registerTex(t) { if (t) extraTextures.push(t); return t; }

      function stdMat(hex, roughness = 0.78, metalness = 0.04, opts = {}) {
        const key = `s_${hex}_${roughness}_${metalness}_${opts.emissive || 0}_${opts.emissiveIntensity ?? 0.6}_${opts.flat === false ? 0 : 1}_${opts.double ? 1 : 0}_${opts.op ?? 1}`;
        if (matCache.has(key)) return matCache.get(key);
        const cfg = { color: hex, roughness, metalness, flatShading: opts.flat !== false };
        if (opts.emissive !== undefined) { cfg.emissive = opts.emissive; cfg.emissiveIntensity = opts.emissiveIntensity ?? 0.6; }
        if (opts.double) cfg.side = THREE.DoubleSide;
        if (opts.op !== undefined && opts.op < 1) { cfg.transparent = true; cfg.opacity = opts.op; }
        const m = new THREE.MeshStandardMaterial(cfg);
        matCache.set(key, m);
        return m;
      }
      function basicMat(hex, opts = {}) {
        const key = `b_${hex}_${opts.op ?? 1}_${opts.double ? 1 : 0}_${opts.toneMapped === false ? 0 : 1}_${opts.depthWrite === false ? 0 : 1}`;
        if (matCache.has(key)) return matCache.get(key);
        const cfg = { color: hex };
        if (opts.op !== undefined && opts.op < 1) { cfg.transparent = true; cfg.opacity = opts.op; }
        if (opts.double) cfg.side = THREE.DoubleSide;
        if (opts.toneMapped === false) cfg.toneMapped = false;
        if (opts.depthWrite === false) cfg.depthWrite = false;
        const m = new THREE.MeshBasicMaterial(cfg);
        matCache.set(key, m);
        return m;
      }
      function enableShadows(mesh, cast = true, receive = true) {
        if (!isMobile) { mesh.castShadow = cast; mesh.receiveShadow = receive; }
        return mesh;
      }

      // Lean Lights: 1 HemisphereLight + 1 DirectionalLight + 3 key PointLights
      const hemiLight = new THREE.HemisphereLight(0xdff0ff, 0x6f8e56, 0.96);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(0xfff1d2, 1.42);
      sunLight.position.set(58, 78, 48);
      if (!isMobile) {
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.set(1024, 1024);
        sunLight.shadow.camera.near = 18;
        sunLight.shadow.camera.far = 230;
        const d = 62;
        sunLight.shadow.camera.left = -d; sunLight.shadow.camera.right = d;
        sunLight.shadow.camera.top = d; sunLight.shadow.camera.bottom = -d;
        sunLight.shadow.bias = -0.0008;
      }
      scene.add(sunLight);

      const hearthLight = new THREE.PointLight(0xff8c2b, 0.0, 24, 1.5);
      hearthLight.position.set(HOUSE_X - 4.4, 2.4, HOUSE_Z + 5.8);
      scene.add(hearthLight);

      const plazaLight = new THREE.PointLight(0xffca68, 0.0, 42, 1.3);
      plazaLight.position.set(MAI_X, 11.0, MAI_Z + 4.0);
      scene.add(plazaLight);

      const riverLight = new THREE.PointLight(0xffa95c, 0.0, 32, 1.35);
      riverLight.position.set(HERO_BOAT_BASE_X, 4.2, riverZ(HERO_BOAT_BASE_X));
      scene.add(riverLight);

      // Scratch objects (zero allocations inside animate())
      const tmpDummy = new THREE.Object3D();
      const tmpColor = new THREE.Color();

      // =========================================================================
      // 4. HIGH-CRAFT PROCEDURAL TEXTURES & FLORAL GEOMETRIES
      // =========================================================================
      function makeGlowTexture() {
        const c = document.createElement('canvas');
        c.width = 128; c.height = 128;
        const g = c.getContext('2d');
        const grad = g.createRadialGradient(64, 64, 2, 64, 64, 62);
        grad.addColorStop(0.0, 'rgba(255, 248, 224, 1.0)');
        grad.addColorStop(0.28, 'rgba(255, 214, 128, 0.65)');
        grad.addColorStop(0.62, 'rgba(255, 160, 64, 0.18)');
        grad.addColorStop(1.0, 'rgba(255, 140, 40, 0.0)');
        g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
        return registerTex(new THREE.CanvasTexture(c));
      }
      const sharedGlowTex = makeGlowTexture();
      function makeGlowSprite(hex, scale, opacity = 0.72) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({
          map: sharedGlowTex, color: hex, transparent: true, opacity,
          blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
        }));
        sp.scale.set(scale, scale, 1);
        return sp;
      }

      // Crisp 5-Petal Blossom Texture (Mai, Đào, Bougainvillea & Marigold)
      function createBlossomTexture(kind) {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 512;
        const g = c.getContext('2d');
        g.clearRect(0, 0, 512, 512);
        const cx = 256, cy = 256;

        if (kind === 'marigold') {
          // Layered radial rosette for real Vạn thọ / Hướng dương heads
          for (let ring = 2; ring >= 0; ring--) {
            const cnt = 14 - ring * 2;
            const len = 185 - ring * 44;
            for (let i = 0; i < cnt; i++) {
              const a = (i / cnt) * Math.PI * 2 + ring * 0.25;
              g.save();
              g.translate(cx, cy);
              g.rotate(a);
              g.fillStyle = ring === 2 ? '#c2410c' : (ring === 1 ? '#ea580c' : '#fb923c');
              g.beginPath();
              g.ellipse(0, -len * 0.56, 36 - ring * 5, len * 0.48, 0, 0, Math.PI * 2);
              g.fill();
              g.strokeStyle = 'rgba(255, 237, 213, 0.35)';
              g.lineWidth = 3;
              g.stroke();
              g.restore();
            }
          }
          g.fillStyle = '#7c2d12';
          g.beginPath(); g.arc(cx, cy, 38, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#facc15';
          g.beginPath(); g.arc(cx, cy, 20, 0, Math.PI * 2); g.fill();
          const t = registerTex(new THREE.CanvasTexture(c));
          t.anisotropy = maxAniso;
          return t;
        }

        const isMai = kind === 'mai';
        const isBoug = kind === 'boug';
        const petalCount = isBoug ? 3 : 5;
        for (let i = 0; i < petalCount; i++) {
          const ang = (i * Math.PI * 2) / petalCount - Math.PI / 2;
          g.save();
          g.translate(cx, cy);
          g.rotate(ang);
          const gr = g.createRadialGradient(0, -56, 12, 0, -112, 118);
          if (isMai) {
            gr.addColorStop(0.0, '#f59e0b');
            gr.addColorStop(0.28, '#ffd400');
            gr.addColorStop(0.75, '#ffe75c');
            gr.addColorStop(1.0, '#fff4b8');
          } else if (isBoug) {
            gr.addColorStop(0.0, '#be123c');
            gr.addColorStop(0.45, '#e11d48');
            gr.addColorStop(1.0, '#fb7185');
          } else {
            gr.addColorStop(0.0, '#e11d64');
            gr.addColorStop(0.24, '#ff6b98');
            gr.addColorStop(0.66, '#ffb3c9');
            gr.addColorStop(1.0, '#ffe8f0');
          }
          g.fillStyle = gr;
          g.beginPath();
          g.moveTo(0, -16);
          if (isMai || isBoug) {
            g.bezierCurveTo(-56, -32, -104, -98, -78, -162);
            g.bezierCurveTo(-52, -214, 52, -214, 78, -162);
            g.bezierCurveTo(104, -98, 56, -32, 0, -16);
          } else {
            g.bezierCurveTo(-48, -34, -92, -104, -68, -164);
            g.quadraticCurveTo(-24, -212, 0, -196);
            g.quadraticCurveTo(24, -212, 68, -164);
            g.bezierCurveTo(92, -104, 48, -34, 0, -16);
          }
          g.closePath();
          g.fill();
          g.strokeStyle = isMai ? 'rgba(217, 119, 6, 0.28)' : 'rgba(190, 24, 93, 0.24)';
          g.lineWidth = 4; g.stroke();
          g.restore();
        }
        const coreR = g.createRadialGradient(cx, cy, 4, cx, cy, 56);
        if (isMai) { coreR.addColorStop(0.0, '#b45309'); coreR.addColorStop(0.6, '#d97706'); coreR.addColorStop(1.0, 'rgba(245,158,11,0)'); }
        else if (isBoug) { coreR.addColorStop(0.0, '#fef9c3'); coreR.addColorStop(0.6, '#fde047'); coreR.addColorStop(1.0, 'rgba(250,204,21,0)'); }
        else { coreR.addColorStop(0.0, '#9d174d'); coreR.addColorStop(0.55, '#db2777'); coreR.addColorStop(1.0, 'rgba(244,114,182,0)'); }
        g.fillStyle = coreR;
        g.beginPath(); g.arc(cx, cy, 56, 0, Math.PI * 2); g.fill();
        if (!isBoug) {
          for (let s = 0; s < 14; s++) {
            const sa = (s / 14) * Math.PI * 2 + 0.12;
            const len = 42 + (s % 3) * 14;
            g.strokeStyle = isMai ? '#fef3c7' : '#ffe4e6';
            g.lineWidth = 3.5;
            g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(sa) * len, cy + Math.sin(sa) * len); g.stroke();
            g.fillStyle = isMai ? '#c2410c' : '#f59e0b';
            g.beginPath(); g.arc(cx + Math.cos(sa) * len, cy + Math.sin(sa) * len, 7.5, 0, Math.PI * 2); g.fill();
          }
        }
        g.fillStyle = isBoug ? '#fef08a' : '#facc15';
        g.beginPath(); g.arc(cx, cy, 13, 0, Math.PI * 2); g.fill();
        const tex = registerTex(new THREE.CanvasTexture(c));
        tex.anisotropy = maxAniso;
        return tex;
      }

      // Single crisp petal texture for falling blossom petals
      function createPetalParticleTexture() {
        const c = document.createElement('canvas');
        c.width = 64; c.height = 64;
        const g = c.getContext('2d');
        g.clearRect(0, 0, 64, 64);
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.moveTo(32, 56);
        g.bezierCurveTo(10, 44, 6, 18, 22, 10);
        g.quadraticCurveTo(32, 6, 42, 10);
        g.bezierCurveTo(58, 18, 54, 44, 32, 56);
        g.fill();
        return registerTex(new THREE.CanvasTexture(c));
      }

      // Neutral grayscale rosette chrysanthemum texture (so golden/orange tints stay vivid)
      function createChrysanthemumTexture() {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        g.fillStyle = '#c4c4c4';
        g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 150; i++) {
          const x = (i * 53) % 256;
          const y = (i * 97 + Math.floor(i / 8) * 19) % 256;
          const r = 10 + (i % 5) * 1.9;
          g.fillStyle = i % 3 === 0 ? '#969696' : '#b2b2b2';
          g.beginPath(); g.arc(x, y, r + 1.5, 0, Math.PI * 2); g.fill();
          for (let p = 0; p < 7; p++) {
            const pa = (p / 7) * Math.PI * 2 + i * 0.3;
            g.fillStyle = p % 2 === 0 ? '#ffffff' : '#efefef';
            g.beginPath();
            g.arc(x + Math.cos(pa) * r * 0.52, y + Math.sin(pa) * r * 0.52, r * 0.42, 0, Math.PI * 2);
            g.fill();
          }
          g.fillStyle = '#d9d9d9';
          g.beginPath(); g.arc(x, y, r * 0.25, 0, Math.PI * 2); g.fill();
        }
        const tex = registerTex(new THREE.CanvasTexture(c));
        tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(2, 1.5); tex.anisotropy = maxAniso;
        return tex;
      }

      function createCrossedFlowerGeo(size) {
        const s = size * 0.5;
        const positions = [], normals = [], uvs = [], indices = [];
        let baseIdx = 0;
        function pushPlane(rx, ry, rz, oy) {
          const verts = [
            new THREE.Vector3(-s, -s, 0), new THREE.Vector3(s, -s, 0),
            new THREE.Vector3(s, s, 0), new THREE.Vector3(-s, s, 0)
          ];
          const n = new THREE.Vector3(0, 0, 1);
          const e = new THREE.Euler(rx, ry, rz, 'YXZ');
          const uvList = [[0, 0], [1, 0], [1, 1], [0, 1]];
          n.applyEuler(e).normalize();
          verts.forEach((v, idx) => {
            v.applyEuler(e);
            positions.push(v.x, v.y + oy, v.z);
            normals.push(n.x, n.y, n.z);
            uvs.push(uvList[idx][0], uvList[idx][1]);
          });
          indices.push(baseIdx, baseIdx + 1, baseIdx + 2, baseIdx, baseIdx + 2, baseIdx + 3);
          baseIdx += 4;
        }
        pushPlane(-0.42, 0, 0, 0);
        pushPlane(0.38, Math.PI * 0.58, 0.2, 0.03);
        pushPlane(-Math.PI * 0.42, -Math.PI * 0.35, -0.15, -0.02);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.setIndex(indices);
        return geo;
      }

      function createBrickTexture() {
        const c = document.createElement('canvas'); c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        g.fillStyle = '#9c3f28'; g.fillRect(0, 0, 256, 256);
        const s = 64;
        for (let r = 0; r < 4; r++) for (let col = 0; col < 4; col++) {
          g.fillStyle = (r + col) % 2 === 0 ? '#b95238' : '#a9462f';
          g.fillRect(col * s + 3, r * s + 3, s - 6, s - 6);
          g.strokeStyle = 'rgba(255,224,196,0.14)'; g.lineWidth = 2;
          g.strokeRect(col * s + 5, r * s + 5, s - 10, s - 10);
        }
        const tex = registerTex(new THREE.CanvasTexture(c));
        tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(3, 3); tex.anisotropy = maxAniso;
        return tex;
      }

      function createCobbleTexture() {
        const c = document.createElement('canvas'); c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        g.fillStyle = '#8b8173'; g.fillRect(0, 0, 256, 256);
        const tones = ['#b5ab9c', '#c2b9a9', '#a69d8f', '#b8ad9b', '#cdc4b4'];
        for (let row = 0; row < 8; row++) {
          const offset = (row % 2) * 20;
          for (let col = -1; col < 8; col++) {
            g.fillStyle = tones[(row * 5 + col + 10) % tones.length];
            g.fillRect(col * 42 + offset + 3, row * 32 + 3, 36, 26);
          }
        }
        const tex = registerTex(new THREE.CanvasTexture(c));
        tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(8, 8); tex.anisotropy = maxAniso;
        return tex;
      }

      function createYinYangRoofTexture(tint = 'terracotta') {
        const c = document.createElement('canvas'); c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        const cols = tint === 'slate'
          ? ['#374151', '#4b5563', '#6b7280', '#3f4a5a', '#1f2937']
          : (tint === 'jade' ? ['#0f4c45', '#157166', '#1c8c7e', '#115a52', '#0a3631']
            : ['#6a2112', '#c85032', '#dc6846', '#9a3620', '#5d1c0f']);
        g.fillStyle = cols[3]; g.fillRect(0, 0, 256, 256);
        for (let x = 0; x < 256; x += 24) {
          const gr = g.createLinearGradient(x, 0, x + 24, 0);
          gr.addColorStop(0.0, cols[0]); gr.addColorStop(0.32, cols[1]);
          gr.addColorStop(0.55, cols[2]); gr.addColorStop(0.84, cols[3]); gr.addColorStop(1.0, cols[4]);
          g.fillStyle = gr; g.fillRect(x, 0, 24, 256);
        }
        g.strokeStyle = 'rgba(25, 16, 12, 0.38)'; g.lineWidth = 3;
        for (let y = 0; y < 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
        const tex = registerTex(new THREE.CanvasTexture(c));
        tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(3, 1.5); tex.anisotropy = maxAniso;
        return tex;
      }

      function createWatermelonTexture() {
        const c = document.createElement('canvas'); c.width = 128; c.height = 128;
        const g = c.getContext('2d');
        g.fillStyle = '#2d6a33'; g.fillRect(0, 0, 128, 128);
        g.fillStyle = '#19401e';
        for (let i = 0; i < 8; i++) {
          const bx = i * 16 + 4;
          g.beginPath(); g.moveTo(bx, 0);
          for (let y = 0; y <= 128; y += 16) g.lineTo(bx + Math.sin(y * 0.14 + i) * 3.5, y);
          g.lineTo(bx + 7, 128);
          for (let y = 128; y >= 0; y -= 16) g.lineTo(bx + 7 + Math.sin(y * 0.14 + i) * 3.5, y);
          g.closePath(); g.fill();
        }
        return registerTex(new THREE.CanvasTexture(c));
      }

      function createVietnamFlagTexture() {
        const c = document.createElement('canvas'); c.width = 600; c.height = 400;
        const g = c.getContext('2d');
        g.fillStyle = '#DA251D'; g.fillRect(0, 0, 600, 400);
        const cx = 300, cy = 200, outerR = 120;
        const innerR = outerR * Math.sin(Math.PI / 10) / Math.sin((3 * Math.PI) / 10);
        g.fillStyle = '#FFFF00'; g.beginPath();
        for (let i = 0; i < 10; i++) {
          const ang = -Math.PI / 2 + (i * Math.PI) / 5;
          const rad = i % 2 === 0 ? outerR : innerR;
          if (i === 0) g.moveTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
          else g.lineTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
        }
        g.closePath(); g.fill();
        const tex = registerTex(new THREE.CanvasTexture(c));
        tex.anisotropy = maxAniso;
        return tex;
      }

      function createDongSonRingTexture() {
        const c = document.createElement('canvas'); c.width = 512; c.height = 512;
        const g = c.getContext('2d'); g.clearRect(0, 0, 512, 512);
        const cx = 256, cy = 256;
        [244, 212, 186, 150, 122, 82].forEach((r, idx) => {
          g.strokeStyle = idx % 2 === 0 ? 'rgba(255,216,92,0.92)' : 'rgba(255,190,50,0.65)';
          g.lineWidth = idx === 0 ? 7 : 4;
          g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
        });
        g.fillStyle = 'rgba(255,224,110,0.72)';
        for (let i = 0; i < 36; i++) {
          const a0 = (i / 36) * Math.PI * 2, a1 = ((i + 0.5) / 36) * Math.PI * 2, a2 = ((i + 1) / 36) * Math.PI * 2;
          g.beginPath();
          g.moveTo(cx + Math.cos(a0) * 186, cy + Math.sin(a0) * 186);
          g.lineTo(cx + Math.cos(a1) * 212, cy + Math.sin(a1) * 212);
          g.lineTo(cx + Math.cos(a2) * 186, cy + Math.sin(a2) * 186);
          g.closePath(); g.fill();
        }
        g.strokeStyle = 'rgba(255,240,160,0.85)'; g.lineWidth = 4;
        for (let i = 0; i < 12; i++) {
          g.save(); g.translate(cx, cy); g.rotate((i / 12) * Math.PI * 2);
          g.beginPath(); g.moveTo(-24, -156); g.quadraticCurveTo(0, -178, 28, -156);
          g.moveTo(-10, -165); g.lineTo(-22, -138); g.moveTo(10, -165); g.lineTo(20, -142); g.stroke();
          g.restore();
        }
        g.fillStyle = 'rgba(255,236,148,0.9)'; g.beginPath();
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2, r = i % 2 === 0 ? 78 : 28;
          if (i === 0) g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          else g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
        g.closePath(); g.fill();
        const tex = registerTex(new THREE.CanvasTexture(c));
        tex.anisotropy = maxAniso;
        return tex;
      }

      function createCoupletTexture(lines, bg = '#9e1917', fg = '#ffe07d') {
        const c = document.createElement('canvas'); c.width = 160; c.height = 512;
        const g = c.getContext('2d');
        const tex = registerTex(new THREE.CanvasTexture(c)); tex.anisotropy = maxAniso;
        function draw() {
          if (disposed) return;
          g.fillStyle = bg; g.fillRect(0, 0, 160, 512);
          g.strokeStyle = fg; g.lineWidth = 7; g.strokeRect(10, 10, 140, 492);
          g.lineWidth = 2; g.strokeRect(20, 20, 120, 472);
          g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = '700 44px "Playfair Display", Georgia, serif';
          const step = 416 / Math.max(1, lines.length);
          lines.forEach((word, i) => g.fillText(word, 80, 68 + step * i + step * 0.35));
          tex.needsUpdate = true;
        }
        draw(); fontRedrawCallbacks.push(draw);
        return tex;
      }

      function createPlaqueTexture(title, sub, bg = '#8b1514', fg = '#ffe58c') {
        const c = document.createElement('canvas'); c.width = 512; c.height = 160;
        const g = c.getContext('2d');
        const tex = registerTex(new THREE.CanvasTexture(c)); tex.anisotropy = maxAniso;
        function draw() {
          if (disposed) return;
          g.fillStyle = bg; g.fillRect(0, 0, 512, 160);
          g.strokeStyle = '#ffd56a'; g.lineWidth = 10; g.strokeRect(10, 10, 492, 140);
          g.lineWidth = 3; g.strokeRect(22, 22, 468, 116);
          g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = '700 50px "Playfair Display", Georgia, serif';
          g.fillText(title, 256, sub ? 66 : 82);
          if (sub) {
            g.font = '600 26px "Playfair Display", Georgia, serif';
            g.fillStyle = '#ffd166';
            g.fillText(sub, 256, 114);
          }
          tex.needsUpdate = true;
        }
        draw(); fontRedrawCallbacks.push(draw);
        return tex;
      }

      function createBoatSignatureTexture() {
        const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
        const g = c.getContext('2d');
        const tex = registerTex(new THREE.CanvasTexture(c)); tex.anisotropy = maxAniso;
        function draw() {
          if (disposed) return;
          const bg = g.createLinearGradient(0, 0, 0, 256);
          bg.addColorStop(0.0, '#fbf3e2'); bg.addColorStop(0.5, '#f4e4c7'); bg.addColorStop(1.0, '#e8cfa6');
          g.fillStyle = bg; g.fillRect(0, 0, 1024, 256);
          g.strokeStyle = 'rgba(138, 90, 43, 0.08)'; g.lineWidth = 3;
          for (let y = 18; y < 256; y += 22) {
            g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(320, y + 6, 700, y - 6, 1024, y); g.stroke();
          }
          g.strokeStyle = '#9c6e29'; g.lineWidth = 10; g.strokeRect(14, 14, 996, 228);
          g.strokeStyle = '#b81d2c'; g.lineWidth = 3; g.strokeRect(28, 28, 968, 200);
          [[38, 38], [986, 38], [38, 218], [986, 218]].forEach(([cx, cy]) => {
            g.fillStyle = '#c59238'; g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.fill();
          });
          g.save();
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = 'italic 700 122px "Playfair Display", "Times New Roman", Georgia, serif';
          g.shadowColor = 'rgba(92, 16, 24, 0.24)'; g.shadowBlur = 10; g.shadowOffsetY = 5;
          g.fillStyle = '#b81d2c'; g.fillText('Thanh Tiền', 452, 134);
          g.restore();
          // Delicate red rose icon
          g.save(); g.translate(858, 126);
          g.strokeStyle = '#265c2e'; g.lineWidth = 7; g.lineCap = 'round';
          g.beginPath(); g.moveTo(-8, 28); g.quadraticCurveTo(-22, 62, -32, 76); g.stroke();
          g.fillStyle = '#2e7d32'; g.beginPath(); g.ellipse(-34, 48, 22, 11, -0.6, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#388e3c'; g.beginPath(); g.ellipse(26, 40, 20, 10, 0.45, 0, Math.PI * 2); g.fill();
          for (let i = 0; i < 5; i++) {
            const pa = (i / 5) * Math.PI * 2 - 0.3;
            g.fillStyle = i % 2 === 0 ? '#a61b29' : '#c92334';
            g.beginPath(); g.ellipse(Math.cos(pa) * 24, Math.sin(pa) * 22, 24, 19, pa, 0, Math.PI * 2); g.fill();
          }
          for (let i = 0; i < 4; i++) {
            const pa = (i / 4) * Math.PI * 2 + 0.45;
            g.fillStyle = i % 2 === 0 ? '#e11d48' : '#b81d2c';
            g.beginPath(); g.ellipse(Math.cos(pa) * 12, Math.sin(pa) * 11, 15, 12, pa, 0, Math.PI * 2); g.fill();
          }
          g.fillStyle = '#fb7185'; g.beginPath(); g.arc(0, -1, 9, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#881337'; g.beginPath(); g.arc(1, 1, 5, 0, Math.PI * 2); g.fill();
          g.restore();
          tex.needsUpdate = true;
        }
        draw(); fontRedrawCallbacks.push(draw);
        return tex;
      }

      const roofTerracottaTex = createYinYangRoofTexture('terracotta');
      const roofSlateTex = createYinYangRoofTexture('slate');
      const roofJadeTex = createYinYangRoofTexture('jade');
      const roofTerracottaMat = new THREE.MeshStandardMaterial({ map: roofTerracottaTex, roughness: 0.72, metalness: 0.04, flatShading: true });
      const roofSlateMat = new THREE.MeshStandardMaterial({ map: roofSlateTex, roughness: 0.74, metalness: 0.06, flatShading: true });
      const roofJadeMat = new THREE.MeshStandardMaterial({ map: roofJadeTex, roughness: 0.56, metalness: 0.1, flatShading: true });

      function createBambooLeafTexture() {
        const c = document.createElement('canvas'); c.width = 256; c.height = 256;
        const g = c.getContext('2d'); g.clearRect(0, 0, 256, 256);
        const blades = [
          [-0.95, 118, 18, '#2d6a32'], [-0.62, 145, 17, '#3f8a3d'], [-0.28, 162, 16, '#4fa347'],
          [0.06, 170, 17, '#387d39'], [0.42, 154, 16, '#4d9d45'], [0.78, 132, 17, '#326f34'],
          [-1.22, 92, 14, '#459142'], [1.12, 98, 15, '#2f6d34']
        ];
        blades.forEach(([ang, len, wid, col]) => {
          g.save(); g.translate(128, 224); g.rotate(ang);
          g.fillStyle = col; g.beginPath(); g.moveTo(0, 0);
          g.quadraticCurveTo(-wid, -len * 0.45, 0, -len);
          g.quadraticCurveTo(wid, -len * 0.45, 0, 0); g.fill();
          g.strokeStyle = 'rgba(180,235,140,0.28)'; g.lineWidth = 2;
          g.beginPath(); g.moveTo(0, -6); g.lineTo(0, -len * 0.85); g.stroke();
          g.restore();
        });
        const t = registerTex(new THREE.CanvasTexture(c)); t.anisotropy = maxAniso; return t;
      }

      function createWillowCurtainTexture() {
        const c = document.createElement('canvas'); c.width = 128; c.height = 256;
        const g = c.getContext('2d'); g.clearRect(0, 0, 128, 256);
        for (let s = 0; s < 5; s++) {
          const sx = 18 + s * 22;
          g.strokeStyle = s % 2 === 0 ? '#4d8b3e' : '#3a7230'; g.lineWidth = 2.5;
          g.beginPath(); g.moveTo(sx, 0);
          const len = 165 + (s * 37) % 85;
          g.quadraticCurveTo(sx + (s % 2 === 0 ? 7 : -7), len * 0.5, sx, len); g.stroke();
          for (let y = 12; y < len; y += 16) {
            const side = ((y / 16) | 0) % 2 === 0 ? 1 : -1;
            g.fillStyle = y > len * 0.7 ? '#7ec857' : (s % 2 === 0 ? '#57a446' : '#428738');
            g.beginPath(); g.ellipse(sx + side * 6, y, 8, 3.2, side * 0.72, 0, Math.PI * 2); g.fill();
          }
        }
        const t = registerTex(new THREE.CanvasTexture(c)); t.anisotropy = maxAniso; return t;
      }

      function createPearlMoonTexture() {
        const c = document.createElement('canvas'); c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        const gr = g.createRadialGradient(112, 108, 12, 128, 128, 128);
        gr.addColorStop(0.0, '#fffdf5'); gr.addColorStop(0.65, '#f4e6c8'); gr.addColorStop(1.0, '#d8c39b');
        g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
        [[92, 98, 28, 0.08], [154, 120, 34, 0.06], [116, 166, 24, 0.07], [148, 72, 18, 0.05], [76, 148, 19, 0.05]].forEach(([x, y, r, a]) => {
          g.fillStyle = `rgba(140, 118, 86, ${a})`;
          g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        });
        return registerTex(new THREE.CanvasTexture(c));
      }

      const brickTex = createBrickTexture();
      const cobbleTex = createCobbleTexture();
      const melonTex = createWatermelonTexture();
      const melonMat = new THREE.MeshStandardMaterial({ map: melonTex, roughness: 0.52 });
      const mumTex = createChrysanthemumTexture();
      const maiBlossomTex = createBlossomTexture('mai');
      const daoBlossomTex = createBlossomTexture('dao');
      const bougBlossomTex = createBlossomTexture('boug');
      const marigoldTex = createBlossomTexture('marigold');
      const petalTex = createPetalParticleTexture();
      const dongSonTex = createDongSonRingTexture();
      const bambooLeafTex = createBambooLeafTexture();
      const willowCurtainTex = createWillowCurtainTexture();
      const pearlMoonTex = createPearlMoonTexture();

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          if (disposed) return;
          for (let i = 0; i < fontRedrawCallbacks.length; i++) fontRedrawCallbacks[i]();
        });
      }

      // =========================================================================
      // 5. ASSEMBLY REGISTRATION (Radial Wave + Matrix Freeze)
      // =========================================================================
      const asmGroups = [];
      function registerAsm(obj, delay, duration, mode = 'rise', baseY = 0) {
        asmGroups.push({ obj, delay, duration, mode, baseY, settled: false, origRy: obj.rotation.y });
      }
      const instAsmBatches = [];
      function registerInstAsm(mesh, items) {
        instAsmBatches.push({ mesh, items, allSettled: false });
      }
      const bloomUni = { value: 0 };
      let bloomMatId = 0;
      function gpuBloom(mesh, items) {
        const d = new THREE.Object3D(), a = new Float32Array(items.length * 2);
        items.forEach((it, i) => {
          d.position.set(it.x, it.y, it.z); d.rotation.set(it.rx, it.ry, it.rz); d.scale.set(it.sx, it.sy, it.sz);
          d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); a[i * 2] = it.delay; a[i * 2 + 1] = it.dur;
        });
        mesh.instanceMatrix.needsUpdate = true; mesh.frustumCulled = false;
        mesh.geometry = mesh.geometry.clone();
        mesh.geometry.setAttribute('aBloom', new THREE.InstancedBufferAttribute(a, 2));
        // Clone material so shared matCache materials are NEVER mutated!
        mesh.material = mesh.material.clone();
        const cid = 'tet_bloom_' + (bloomMatId++);
        mesh.material.customProgramCacheKey = () => cid;
        mesh.material.onBeforeCompile = (sh) => {
          sh.uniforms.uBuildTime = bloomUni;
          sh.vertexShader = 'attribute vec2 aBloom;\nuniform float uBuildTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\nfloat bq=clamp((uBuildTime-aBloom.x)/max(aBloom.y,.001),0.,1.);float be=bq*bq*bq*(bq*(bq*6.-15.)+10.);transformed*=be;');
        };
        mesh.material.needsUpdate = true;
      }
      function waveDelay(x, z, start, span) {
        return start + clamp(Math.hypot(x, z) / ISLAND_R, 0, 1) * span;
      }

      const islandRoot = new THREE.Group();
      scene.add(islandRoot);

      // =========================================================================
      // 6. EXPANSIVE ORGANIC ISLAND (ISLAND_R = 52), RIVER & EMBANKMENTS
      // =========================================================================
      const terrainGroup = new THREE.Group();
      islandRoot.add(terrainGroup);

      function buildTerrainTopMesh() {
        const seg = isMobile ? 54 : 76;
        const size = ISLAND_R * 2.15;
        const geo = new THREE.PlaneGeometry(size, size, seg, seg);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position;
        const cols = new Float32Array(pos.count * 3);
        const c = new THREE.Color();

        for (let i = 0; i < pos.count; i++) {
          let x = pos.getX(i), z = pos.getZ(i);
          const ang = Math.atan2(z, x);
          const maxR = islandMaxR(ang);
          let r = Math.hypot(x, z);
          if (r > maxR) {
            const sc = maxR / r; x *= sc; z *= sc; r = maxR;
            pos.setX(i, x); pos.setZ(i, z);
          }

          let y = Math.sin(x * 0.08) * Math.cos(z * 0.09) * 0.22;
          const rz = riverZ(x);
          const dRiv = Math.abs(z - rz);
          const dFlag = Math.hypot(x - FLAG_X, z - FLAG_Z);
          const dHouse = Math.hypot(x - HOUSE_X, z - HOUSE_Z);
          const dPlaza = Math.hypot(x, z);
          const dPond = Math.hypot(x - POND_X, z - POND_Z);

          if (dFlag < 8.4) y = lerp(y, 0.56, clamp((8.4 - dFlag) / 2.6, 0, 1));
          else if (dHouse < 11.5 || dPlaza < 15.8) y = 0.08;

          // Gently raised terraced hillsides in the Flower Village belt
          if (r > 32.5 && r < maxR - 1.2 && dRiv > RIVER_HALF_W + 2.0) {
            y += 0.72 * clamp((r - 32.5) / 8.0, 0, 1);
          }

          // Carve tranquil Lotus Pond basin
          let inPond = false;
          if (dPond < 4.4) {
            y = -0.65; inPond = true;
          }

          // Carve wide winding river basin
          let inRiver = false, onBank = false;
          if (dRiv < RIVER_HALF_W + 2.2 && r < maxR - 0.5) {
            if (dRiv < RIVER_HALF_W + 0.15) {
              y = -2.45; inRiver = true;
            } else {
              const t = (dRiv - (RIVER_HALF_W + 0.15)) / 2.05;
              y = lerp(-1.35, y, t * t); onBank = true;
            }
          }

          if (r > maxR - 1.2 && !inRiver) {
            y -= ((r - (maxR - 1.2)) / 1.2) * 0.85;
          }
          pos.setY(i, y);

          // Smooth organic spring grass & soil (NO harsh zebra stripes!)
          if (inRiver || inPond) {
            c.setHex(0x14524e);
          } else if (onBank) {
            c.setHex(0x9b907d);
          } else if (r > maxR - 1.05) {
            c.setHex(0x8d745a);
          } else if (dPlaza < 16.5) {
            c.setHex(0xcabfa8);
          } else if (r < 31.5) {
            c.setHex(0xa89d8a);
          } else {
            // Soft natural multi-tone meadow variation
            const n = (Math.sin(x * 0.17 + z * 0.13) + Math.cos(x * 0.09 - z * 0.21)) * 0.25 + 0.5;
            c.setRGB(
              lerp(0.28, 0.39, n),
              lerp(0.49, 0.62, n),
              lerp(0.21, 0.29, n)
            );
          }
          cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
        geo.computeVertexNormals();
        return enableShadows(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
          vertexColors: true, roughness: 0.92, metalness: 0.02, flatShading: true
        })), false, true);
      }

      function buildSculptedIslandUnderside() {
        const g = new THREE.Group();
        const segR = 32;
        const rimGeo = new THREE.CylinderGeometry(ISLAND_R + 0.2, ISLAND_R - 4.8, 6.2, segR, 2, true);
        const rp = rimGeo.attributes.position;
        for (let i = 0; i < rp.count; i++) {
          const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i);
          const ang = Math.atan2(z, x);
          const rMod = islandMaxR(ang) / ISLAND_R;
          let nx = x * rMod, nz = z * rMod, ny = y;
          if (y > 2.4) {
            const dRiv = Math.abs(nz - riverZ(nx));
            ny -= dRiv < RIVER_HALF_W + 0.6 ? 2.4 : 0.45;
          } else {
            nx += Math.sin(ang * 7 + y) * 1.05;
            nz += Math.cos(ang * 6 - y) * 1.05;
          }
          rp.setXYZ(i, nx, ny, nz);
        }
        rimGeo.computeVertexNormals();
        const rim = new THREE.Mesh(rimGeo, stdMat(0x886c55, 0.94, 0.02, { double: true }));
        rim.position.y = -3.0;
        g.add(rim);

        const tier1Geo = new THREE.ConeGeometry(ISLAND_R - 3.8, 17.5, 26, 3);
        tier1Geo.rotateX(Math.PI);
        const t1p = tier1Geo.attributes.position;
        for (let i = 0; i < t1p.count; i++) {
          const x = t1p.getX(i), y = t1p.getY(i), z = t1p.getZ(i);
          const ang = Math.atan2(z, x);
          const w = 1 + Math.sin(ang * 5.0 + y * 0.28) * 0.08 + Math.cos(ang * 9.0) * 0.04;
          t1p.setXYZ(i, x * w, y, z * w);
        }
        tier1Geo.computeVertexNormals();
        const tier1 = new THREE.Mesh(tier1Geo, stdMat(0x6e5648, 0.95));
        tier1.position.y = -14.2;
        g.add(tier1);

        const tipGeo = new THREE.ConeGeometry(22.0, 14.5, 16, 2);
        tipGeo.rotateX(Math.PI);
        const tip = new THREE.Mesh(tipGeo, stdMat(0x57433a, 0.96));
        tip.position.y = -23.0;
        g.add(tip);

        const spireGeo = new THREE.ConeGeometry(4.2, 11.5, 7);
        spireGeo.rotateX(Math.PI);
        const spireMat = stdMat(0x614b40, 0.94);
        for (let i = 0; i < 11; i++) {
          const a = (i / 11) * Math.PI * 2 + 0.25;
          const r = 24 + (i % 3) * 7.2;
          const sp = new THREE.Mesh(spireGeo, spireMat);
          const sc = randRange(0.75, 1.38);
          sp.scale.set(sc, sc * randRange(0.85, 1.28), sc);
          sp.position.set(Math.cos(a) * r, -12.6 - randRange(0, 3.0), Math.sin(a) * r);
          g.add(sp);
        }
        return g;
      }

      terrainGroup.add(buildTerrainTopMesh());
      terrainGroup.add(buildSculptedIslandUnderside());

      // Wide Cobblestone Old Quarter Boulevard (strictly clipped north of river)
      const cobbleMat = new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.9, metalness: 0.02 });
      const streetGeo = new THREE.RingGeometry(15.2, 32.0, 60, 2);
      streetGeo.rotateX(-Math.PI / 2);
      const sPos = streetGeo.attributes.position;
      for (let i = 0; i < sPos.count; i++) {
        const vx = sPos.getX(i);
        let vz = sPos.getZ(i) - 3.0;
        const maxZ = riverZ(vx) - RIVER_HALF_W - 0.9;
        if (vz > maxZ) vz = maxZ;
        sPos.setZ(i, vz);
      }
      streetGeo.computeVertexNormals();
      const streetMesh = enableShadows(new THREE.Mesh(streetGeo, cobbleMat), false, true);
      streetMesh.position.y = 0.09;
      terrainGroup.add(streetMesh);

      // Spacious Central Heritage Plaza Disc + Dong Son inlaid medallion
      const plazaDisc = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(15.6, 15.9, 0.16, 44), stdMat(0xdcd0ba, 0.88)), false, true);
      plazaDisc.position.set(0, 0.07, -0.5);
      terrainGroup.add(plazaDisc);

      const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.86, metalness: 0.03 });
      const courtyard = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.18, 10.6), brickMat), false, true);
      courtyard.position.set(HOUSE_X, 0.12, HOUSE_Z + 4.8);
      terrainGroup.add(courtyard);

      const gateWalk = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.16, 8.8), cobbleMat), false, true);
      gateWalk.position.set(GATE_X, 0.11, GATE_Z - 1.4);
      terrainGroup.add(gateWalk);

      const plazaRune = new THREE.Mesh(
        new THREE.PlaneGeometry(14.5, 14.5),
        new THREE.MeshBasicMaterial({ map: dongSonTex, transparent: true, opacity: 0.22, depthWrite: false, color: 0x9c6e29 })
      );
      plazaRune.rotation.x = -Math.PI / 2;
      plazaRune.position.set(MAI_X, 0.17, MAI_Z);
      terrainGroup.add(plazaRune);

      // Exact river-rim intersection solver so river & waterfalls connect seamlessly with ZERO gaps!
      function findSpillwayX(side, zOff) {
        let lo = 18.0, hi = 58.0;
        for (let iter = 0; iter < 18; iter++) {
          const mid = (lo + hi) * 0.5;
          const rx = side * mid;
          const rz = riverZ(rx) + zOff;
          const maxR = islandMaxR(Math.atan2(rz, rx)) + 0.25;
          if (Math.hypot(rx, rz) < maxR) lo = mid; else hi = mid;
        }
        return side * ((lo + hi) * 0.5);
      }

      // Winding Wide Emerald Spring River (seamless right over both spillway lips!)
      const riverUniforms = {
        uTime: { value: 0 },
        uIsDark: { value: isDarkMode ? 1.0 : 0.0 },
        uFlashCol: { value: new THREE.Color(0xffd27a) },
        uFlashAmt: { value: 0.0 },
        uBridgeX: { value: BRIDGE_X },
        uHeroX: { value: HERO_BOAT_BASE_X }
      };
      function buildRiverMesh() {
        const segX = isMobile ? 68 : 96;
        const segZ = 16;
        const positions = [];
        const uvs = [];
        const indices = [];
        for (let iz = 0; iz <= segZ; iz++) {
          const v = iz / segZ;
          const zOff = (v - 0.5) * RIVER_HALF_W * 2.08;
          const xL = findSpillwayX(-1, zOff);
          const xR = findSpillwayX(1, zOff);
          for (let ix = 0; ix <= segX; ix++) {
            const u = ix / segX;
            const vx = lerp(xL, xR, u);
            const vz = riverZ(vx) + zOff;
            positions.push(vx, 0, vz);
            uvs.push(u, v);
          }
        }
        for (let iz = 0; iz < segZ; iz++) {
          for (let ix = 0; ix < segX; ix++) {
            const a = iz * (segX + 1) + ix;
            const b = a + 1;
            const c = a + (segX + 1);
            const d = c + 1;
            indices.push(a, c, b, b, c, d);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        const mat = new THREE.ShaderMaterial({
          uniforms: riverUniforms,
          vertexShader: `
            uniform float uTime;
            varying vec2 vUv;
            varying vec3 vWorld;
            varying float vRipple;
            void main() {
              vUv = uv;
              vec3 p = position;
              float endDrop = smoothstep(0.955, 1.0, abs(uv.x * 2.0 - 1.0));
              float w = sin(p.x * 0.36 - uTime * 1.9 + p.z * 0.28) * 0.055
                      + cos(p.x * 0.74 + uTime * 1.35 - p.z * 0.62) * 0.035;
              p.y += w * (1.0 - endDrop * 0.7) - endDrop * 0.16;
              vRipple = w;
              vWorld = p;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
            }
          `,
          fragmentShader: `
            uniform float uTime;
            uniform float uIsDark;
            uniform vec3 uFlashCol;
            uniform float uFlashAmt;
            uniform float uBridgeX;
            uniform float uHeroX;
            varying vec2 vUv;
            varying vec3 vWorld;
            varying float vRipple;
            float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float noise(vec2 p) {
              vec2 i = floor(p), f = fract(p);
              f = f * f * (3.0 - 2.0 * f);
              return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
            }
            void main() {
              float bank = smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
              float endMask = abs(vUv.x * 2.0 - 1.0);
              float lipFoam = smoothstep(0.91, 0.995, endMask);
              float n1 = noise(vec2(vWorld.x * 0.18 - uTime * 0.55, vWorld.z * 0.34));
              float n2 = noise(vec2(vWorld.x * 0.38 - uTime * 0.92, vWorld.z * 0.58 + 3.1));
              float flow = n1 * 0.62 + n2 * 0.38;
              vec3 deepDay = vec3(0.025, 0.34, 0.42);
              vec3 shallowDay = vec3(0.11, 0.66, 0.68);
              vec3 deepNight = vec3(0.018, 0.09, 0.21);
              vec3 shallowNight = vec3(0.055, 0.26, 0.38);
              vec3 deep = mix(deepDay, deepNight, uIsDark);
              vec3 shallow = mix(shallowDay, shallowNight, uIsDark);
              vec3 col = mix(deep, shallow, clamp(0.18 + 0.42 * bank + 0.32 * flow, 0.0, 1.0));

              // Soft natural specular sparkles (NO artificial diagonal neon stripes!)
              float spk = pow(max(0.0, noise(vec2(vWorld.x * 0.72 - uTime * 1.1, vWorld.z * 1.15)) - 0.18), 5.0);
              col += mix(vec3(0.95, 0.98, 1.0), vec3(0.98, 0.86, 0.58), uIsDark) * spk * (0.42 + 0.32 * uIsDark);

              // Warm painterly reflections under Chùa Cầu & moored "Thanh Tiền" Hero Boat at night
              float brGlow = exp(-pow((vWorld.x - uBridgeX) / 5.2, 2.0)) * (0.55 + 0.45 * sin(vWorld.z * 2.4 + uTime * 2.2));
              float hrGlow = exp(-pow((vWorld.x - uHeroX) / 6.0, 2.0)) * (0.55 + 0.45 * cos(vWorld.z * 2.2 - uTime * 1.9));
              col += vec3(1.0, 0.62, 0.24) * uIsDark * (brGlow * 0.22 + hrGlow * 0.18) * (0.65 + 0.35 * n2);

              // Soft moonlight / sky firework reflection shimmer across rippling surface
              float fwWave = 0.45 + 0.55 * n2;
              col += uFlashCol * uFlashAmt * uIsDark * (0.32 * bank + 0.28 * fwWave);

              // Subtle shoreline froth & boiling spillway lip foam
              float edgeFroth = (1.0 - bank) * (0.3 + 0.38 * n2);
              float boilFoam = lipFoam * (0.58 + 0.42 * n2);
              vec3 foamCol = mix(vec3(0.88, 0.97, 0.98), vec3(0.62, 0.78, 0.88), uIsDark * 0.75);
              col = mix(col, foamCol, clamp(edgeFroth + boilFoam, 0.0, 0.92));

              gl_FragColor = vec4(col, 0.94);
            }
          `,
          transparent: true, depthWrite: false
        });
        const m = new THREE.Mesh(geo, mat);
        m.position.y = -0.02;
        return m;
      }
      terrainGroup.add(buildRiverMesh());
      registerAsm(terrainGroup, 0.2, 2.25, 'spiralRise', 0.0);

      // Dressed Stone River Embankment Walls extended cleanly to the cliff edge + granite cheek boulders!
      const embPoints = [];
      for (let x = -51.0; x <= 51.0; x += 2.35) {
        const rz = riverZ(x), rotY = -Math.atan(riverSlope(x));
        [-1, 1].forEach((side) => {
          const z = rz + side * (RIVER_HALF_W + 0.52);
          const maxR = islandMaxR(Math.atan2(z, x));
          if (Math.hypot(x, z) < maxR - 0.35) embPoints.push({ x, z, rotY });
        });
      }
      const embMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 1.85, 1.05), stdMat(0xb2a692, 0.9), embPoints.length);
      const embItems = embPoints.map((pt) => ({
        x: pt.x, y: -0.45, z: pt.z, rx: 0, ry: pt.rotY, rz: 0, sx: 1, sy: 1, sz: 1,
        delay: waveDelay(pt.x, pt.z, 1.3, 1.8), dur: 0.95, settled: false
      }));
      embMesh.instanceMatrix.needsUpdate = true;
      terrainGroup.add(embMesh);
      registerInstAsm(embMesh, embItems);

      // Sculpted Mossy Granite Boulders framing both waterfall spillways so water pours over real cliffs!
      const rockMat = stdMat(0x71685d, 0.94);
      const mossRockMat = stdMat(0x526b4a, 0.92);
      const boulderGeo = new THREE.DodecahedronGeometry(1.4, 0);
      [-1, 1].forEach((side) => {
        [-1, 1].forEach((bank) => {
          const bx = findSpillwayX(side, bank * (RIVER_HALF_W + 0.35));
          const bz = riverZ(bx) + bank * (RIVER_HALF_W + 0.35);
          for (let r = 0; r < 3; r++) {
            const rk = enableShadows(new THREE.Mesh(boulderGeo, r === 1 ? mossRockMat : rockMat));
            const sc = r === 0 ? 1.18 : (r === 1 ? 0.88 : 0.72);
            rk.scale.set(sc * 1.1, sc * 0.72, sc * 1.0);
            rk.position.set(bx - side * r * 1.15, r === 2 ? -0.35 : 0.28 - r * 0.22, bz + bank * (r * 0.45));
            rk.rotation.set(r * 0.8, r * 1.3, r * 0.4);
            terrainGroup.add(rk);
          }
        });
      });

      // =========================================================================
      // 7. ZONE A: COLOSSAL 5-PETAL MAI & ĐÀO, CÂY NÊU, NHÀ 3 GIAN, HỒ SEN, KỲ ĐÀI
      // =========================================================================
      function buildGnarledTree(opts) {
        const group = new THREE.Group();
        group.position.set(opts.x, 0.14, opts.z);
        const barkMat = stdMat(opts.barkHex, 0.92, 0.02);
        const tipAnchors = [];
        const curb = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(opts.curbR, opts.curbR + 0.28, 0.45, 14), stdMat(0xb8ab95, 0.88)));
        curb.position.y = 0.22;
        const soil = new THREE.Mesh(new THREE.CylinderGeometry(opts.curbR - 0.24, opts.curbR - 0.12, 0.48, 12), stdMat(0x523929, 0.96));
        soil.position.y = 0.24;
        group.add(curb, soil);

        for (let r = 0; r < 5; r++) {
          const ra = (r / 5) * Math.PI * 2 + opts.seedOff;
          const rc = new THREE.CatmullRomCurve3([
            new THREE.Vector3(Math.cos(ra) * 0.48, 1.7, Math.sin(ra) * 0.48),
            new THREE.Vector3(Math.cos(ra) * opts.rootSpread * 0.65, 0.68, Math.sin(ra) * opts.rootSpread * 0.65),
            new THREE.Vector3(Math.cos(ra) * opts.rootSpread, 0.22, Math.sin(ra) * opts.rootSpread)
          ]);
          group.add(new THREE.Mesh(new THREE.TubeGeometry(rc, 8, opts.trunkR * 0.34, 6, false), barkMat));
        }

        const h = opts.height;
        const mainCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.2, 0),
          new THREE.Vector3(opts.leanX * 0.45, h * 0.22, opts.leanZ * 0.35),
          new THREE.Vector3(-opts.leanX * 0.25, h * 0.46, opts.leanZ * 0.65),
          new THREE.Vector3(opts.leanX * 0.35, h * 0.68, -opts.leanZ * 0.25)
        ]);
        for (let seg = 0; seg < 3; seg++) {
          const sc = new THREE.CatmullRomCurve3([
            mainCurve.getPoint(seg * 0.32),
            mainCurve.getPoint(seg * 0.32 + 0.19),
            mainCurve.getPoint(Math.min(1, seg * 0.32 + 0.38))
          ]);
          group.add(enableShadows(new THREE.Mesh(new THREE.TubeGeometry(sc, 10, opts.trunkR * (1 - seg * 0.24), 7, false), barkMat)));
        }
        for (let b = 0; b < opts.branches; b++) {
          const tFork = 0.42 + (b / opts.branches) * 0.56;
          const start = mainCurve.getPoint(clamp(tFork, 0.4, 0.99));
          const ang = (b / opts.branches) * Math.PI * 2 + opts.seedOff + randRange(-0.2, 0.2);
          const reach = opts.canopyR * randRange(0.74, 1.05) * (1.12 - (tFork - 0.4) * 0.46);
          const endY = start.y + h * randRange(0.18, 0.34);
          const end = new THREE.Vector3(start.x + Math.cos(ang) * reach, endY, start.z + Math.sin(ang) * reach);
          const mid = new THREE.Vector3(start.x + Math.cos(ang) * reach * 0.54, lerp(start.y, endY, 0.42) + randRange(0.2, 0.9), start.z + Math.sin(ang) * reach * 0.54);
          const bCurve = new THREE.CatmullRomCurve3([start, mid, end]);
          const bRad = opts.trunkR * (0.44 - (tFork - 0.4) * 0.24);
          group.add(enableShadows(new THREE.Mesh(new THREE.TubeGeometry(bCurve, 8, Math.max(0.16, bRad), 6, false), barkMat)));
          tipAnchors.push(bCurve.getPoint(0.55), bCurve.getPoint(0.78), end);
          for (let sub = 0; sub < 2; sub++) {
            const sStart = bCurve.getPoint(0.45 + sub * 0.28);
            const sAng = ang + (sub === 0 ? -0.62 : 0.62) + randRange(-0.2, 0.2);
            const sReach = reach * randRange(0.38, 0.58);
            const sEnd = new THREE.Vector3(sStart.x + Math.cos(sAng) * sReach, sStart.y + randRange(1.3, 3.2), sStart.z + Math.sin(sAng) * sReach);
            const sCurve = new THREE.CatmullRomCurve3([sStart, new THREE.Vector3(lerp(sStart.x, sEnd.x, 0.5), lerp(sStart.y, sEnd.y, 0.5) + 0.55, lerp(sStart.z, sEnd.z, 0.5)), sEnd]);
            group.add(new THREE.Mesh(new THREE.TubeGeometry(sCurve, 6, Math.max(0.1, bRad * 0.52), 5, false), barkMat));
            tipAnchors.push(sCurve.getPoint(0.6), sEnd);
          }
        }
        const topStart = mainCurve.getPoint(0.95);
        const topEnd = new THREE.Vector3(opts.leanX * 0.1, h, opts.leanZ * 0.1);
        const topCurve = new THREE.CatmullRomCurve3([topStart, new THREE.Vector3(lerp(topStart.x, topEnd.x, 0.5) + 0.7, lerp(topStart.y, topEnd.y, 0.5), lerp(topStart.z, topEnd.z, 0.5)), topEnd]);
        group.add(new THREE.Mesh(new THREE.TubeGeometry(topCurve, 7, opts.trunkR * 0.3, 6, false), barkMat));
        tipAnchors.push(topCurve.getPoint(0.5), topEnd);
        return { group, tipAnchors };
      }

      const maiTree = buildGnarledTree({
        x: MAI_X, z: MAI_Z, height: 20.6, canopyR: 9.2, trunkR: 1.12, curbR: 3.4, rootSpread: 3.1,
        leanX: 1.25, leanZ: 0.7, branches: 7, barkHex: 0x4b3120, seedOff: 0.25
      });
      islandRoot.add(maiTree.group);
      registerAsm(maiTree.group, 4.4, 2.2, 'growY', 0.14);

      const maiFlowerMat = new THREE.MeshBasicMaterial({ map: maiBlossomTex, color: 0xffffff, alphaTest: 0.42, side: THREE.DoubleSide, toneMapped: false });
      const maiBlossomMesh = new THREE.InstancedMesh(createCrossedFlowerGeo(0.98), maiFlowerMat, MAI_COUNT);
      const maiPalette = [0xffdf2b, 0xffc800, 0xfff29a, 0xffbe0b, 0xffe45e];
      const maiBlossomItems = [];
      for (let i = 0; i < MAI_COUNT; i++) {
        const anchor = maiTree.tipAnchors[i % maiTree.tipAnchors.length];
        const rad = Math.pow(rand(), 0.56) * 2.75, th = rand() * Math.PI * 2, ph = randRange(-0.85, 0.92);
        const fx = MAI_X + anchor.x + Math.cos(th) * rad;
        const fy = 0.14 + anchor.y + ph * 1.55;
        const fz = MAI_Z + anchor.z + Math.sin(th) * rad;
        const sc = randRange(0.78, 1.4);
        maiBlossomItems.push({ x: fx, y: fy, z: fz, rx: randRange(-0.55, 0.55), ry: rand() * Math.PI * 2, rz: randRange(-0.55, 0.55), sx: sc, sy: sc, sz: sc, delay: 5.5 + clamp((fy - 6.0) / 16.0, 0, 1) * 2.9 + rand() * 0.65, dur: 0.68, settled: false });
        tmpColor.setHex(maiPalette[i % maiPalette.length]);
        maiBlossomMesh.setColorAt(i, tmpColor);
      }
      if (maiBlossomMesh.instanceColor) maiBlossomMesh.instanceColor.needsUpdate = true;
      islandRoot.add(maiBlossomMesh);
      gpuBloom(maiBlossomMesh, maiBlossomItems);

      // Fresh green shoots & hanging red lì xì on Mai
      const shootCount = isMobile ? 140 : 240;
      const shootMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.14, 0.62, 4), stdMat(0x65c438, 0.65), shootCount);
      const shootItems = [];
      for (let i = 0; i < shootCount; i++) {
        const anchor = maiTree.tipAnchors[i % maiTree.tipAnchors.length];
        const a = rand() * Math.PI * 2, rr = randRange(0.5, 2.3);
        shootItems.push({ x: MAI_X + anchor.x + Math.cos(a) * rr, y: 0.14 + anchor.y + randRange(-0.5, 1.3), z: MAI_Z + anchor.z + Math.sin(a) * rr, rx: randRange(-0.5, 0.5), ry: rand() * 6, rz: randRange(-0.7, 0.7), sx: 1, sy: randRange(0.8, 1.3), sz: 1, delay: 6.5 + rand() * 2.2, dur: 0.65, settled: false });
      }
      islandRoot.add(shootMesh);
      registerInstAsm(shootMesh, shootItems);

      const liXiCount = 26;
      const liXiMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.52, 0.05), basicMat(0xda251d, { toneMapped: false }), liXiCount);
      const tasselMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.09, 0.36, 5), basicMat(0xffd447, { toneMapped: false }), liXiCount);
      const liXiItems = [], tasselItems = [];
      for (let i = 0; i < liXiCount; i++) {
        const anchor = maiTree.tipAnchors[(i * 2) % maiTree.tipAnchors.length];
        const a = rand() * Math.PI * 2, r = randRange(0.5, 1.85);
        const lx = MAI_X + anchor.x + Math.cos(a) * r, ly = 0.14 + anchor.y - 0.95 - rand() * 0.5, lz = MAI_Z + anchor.z + Math.sin(a) * r;
        const ry = rand() * Math.PI, dly = 7.7 + rand() * 1.4;
        liXiItems.push({ x: lx, y: ly, z: lz, rx: 0, ry, rz: 0, sx: 1, sy: 1, sz: 1, delay: dly, dur: 0.55, settled: false });
        tasselItems.push({ x: lx, y: ly - 0.44, z: lz, rx: 0, ry, rz: 0, sx: 1, sy: 1, sz: 1, delay: dly + 0.08, dur: 0.55, settled: false });
      }
      islandRoot.add(liXiMesh, tasselMesh);
      registerInstAsm(liXiMesh, liXiItems);
      registerInstAsm(tasselMesh, tasselItems);

      // Majestic Cây Đào Phai
      const daoTree = buildGnarledTree({
        x: DAO_X, z: DAO_Z, height: 16.4, canopyR: 6.8, trunkR: 0.85, curbR: 2.55, rootSpread: 2.35,
        leanX: -0.95, leanZ: 0.85, branches: 6, barkHex: 0x452d26, seedOff: 1.7
      });
      islandRoot.add(daoTree.group);
      registerAsm(daoTree.group, 4.8, 2.1, 'growY', 0.14);

      const daoFlowerMat = new THREE.MeshBasicMaterial({ map: daoBlossomTex, color: 0xffffff, alphaTest: 0.42, side: THREE.DoubleSide, toneMapped: false });
      const daoBlossomMesh = new THREE.InstancedMesh(createCrossedFlowerGeo(0.9), daoFlowerMat, DAO_COUNT);
      const daoPalette = [0xffb3c6, 0xff758f, 0xffe5ec, 0xff99b8, 0xffccd9];
      const daoBlossomItems = [];
      for (let i = 0; i < DAO_COUNT; i++) {
        const anchor = daoTree.tipAnchors[i % daoTree.tipAnchors.length];
        const rad = Math.pow(rand(), 0.56) * 2.25, th = rand() * Math.PI * 2, ph = randRange(-0.78, 0.88);
        const fx = DAO_X + anchor.x + Math.cos(th) * rad, fy = 0.14 + anchor.y + ph * 1.25, fz = DAO_Z + anchor.z + Math.sin(th) * rad;
        const sc = randRange(0.75, 1.32);
        daoBlossomItems.push({ x: fx, y: fy, z: fz, rx: randRange(-0.55, 0.55), ry: rand() * Math.PI * 2, rz: randRange(-0.55, 0.55), sx: sc, sy: sc, sz: sc, delay: 5.9 + clamp((fy - 4.5) / 13.0, 0, 1) * 2.6 + rand() * 0.6, dur: 0.65, settled: false });
        tmpColor.setHex(daoPalette[i % daoPalette.length]);
        daoBlossomMesh.setColorAt(i, tmpColor);
      }
      if (daoBlossomMesh.instanceColor) daoBlossomMesh.instanceColor.needsUpdate = true;
      islandRoot.add(daoBlossomMesh);
      gpuBloom(daoBlossomMesh, daoBlossomItems);

      // Warm Twinkling Fairy Lights woven through Mai Vàng & Đào Phai canopies (Night Mode sparkle!)
      const FAIRY_COUNT = isMobile ? 48 : 84;
      const fairyMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 5, 4), basicMat(0xffffff, { toneMapped: false }), FAIRY_COUNT);
      fairyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const fairyData = [];
      for (let i = 0; i < FAIRY_COUNT; i++) {
        const isMai = i < Math.floor(FAIRY_COUNT * 0.62);
        const tree = isMai ? maiTree : daoTree;
        const tx = isMai ? MAI_X : DAO_X, tz = isMai ? MAI_Z : DAO_Z;
        const anchor = tree.tipAnchors[(i * 3) % tree.tipAnchors.length];
        const rad = randRange(0.4, isMai ? 2.4 : 1.95), th = rand() * Math.PI * 2;
        const fx = tx + anchor.x + Math.cos(th) * rad;
        const fy = 0.14 + anchor.y + randRange(-0.9, 1.15);
        const fz = tz + anchor.z + Math.sin(th) * rad;
        fairyData.push({ x: fx, y: fy, z: fz, phase: rand() * Math.PI * 2, spd: randRange(2.1, 4.4) });
        tmpColor.setHex(i % 3 === 0 ? 0xfff5cc : (isMai ? 0xffd24c : 0xffb3c8));
        fairyMesh.setColorAt(i, tmpColor);
      }
      if (fairyMesh.instanceColor) fairyMesh.instanceColor.needsUpdate = true;
      fairyMesh.visible = false;
      islandRoot.add(fairyMesh);

      // Tall Bamboo Cây Nêu (height ~23.5)
      const neuGroup = new THREE.Group();
      neuGroup.position.set(NEU_X, 0.14, NEU_Z);
      const neuBase = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.6, 8), stdMat(0xb6a992, 0.88)));
      neuBase.position.y = 0.28;
      const neuCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.4, 0), new THREE.Vector3(0.22, 9.0, 0.08), new THREE.Vector3(0.65, 17.5, -0.1), new THREE.Vector3(1.65, 23.4, -0.15)]);
      neuGroup.add(neuBase, enableShadows(new THREE.Mesh(new THREE.TubeGeometry(neuCurve, 18, 0.16, 6, false), stdMat(0x6e9d48, 0.72))));
      const neuCrown = new THREE.Mesh(new THREE.ConeGeometry(0.92, 2.4, 6), stdMat(0x4f8a36, 0.76));
      neuCrown.position.set(1.65, 23.5, -0.15); neuCrown.rotation.z = -0.35;
      const neuCross = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.15, 0.15), stdMat(0x8c5a32, 0.8));
      neuCross.position.set(1.55, 21.0, -0.12);
      const neuBanner = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.8, 0.06), stdMat(0xda251d, 0.55, 0.1, { emissive: 0x7f1111, emissiveIntensity: 0.25 }));
      neuBanner.position.set(0.7, 18.8, -0.1);
      const neuLantern = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), basicMat(0xff3b30, { toneMapped: false }));
      neuLantern.scale.set(0.95, 1.25, 0.95); neuLantern.position.set(2.55, 20.1, -0.12);
      const neuHalo = makeGlowSprite(0xff523b, 4.2, 0.76); neuHalo.position.copy(neuLantern.position);
      const neuCharms = [];
      for (let k = 0; k < 3; k++) {
        const ch = new THREE.Group(); ch.position.set(1.2 + k * 0.44, 20.95, -0.12);
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.0 + k * 0.2, 4), basicMat(0xffd24c));
        cord.position.y = -(0.5 + k * 0.1);
        const tag = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.5, 0.04), basicMat(k === 1 ? 0xffd24c : 0xe02826, { toneMapped: false }));
        tag.position.y = -(1.0 + k * 0.2);
        ch.add(cord, tag); neuGroup.add(ch);
        neuCharms.push({ g: ch, phase: k * 1.4 });
      }
      neuGroup.add(neuCrown, neuCross, neuBanner, neuLantern, neuHalo);
      islandRoot.add(neuGroup);
      registerAsm(neuGroup, 5.2, 2.0, 'growY', 0.14);

      // Shared helper for curved tiled roofs
      function makeCurvedRoof(w, d, hPeak, mat, segX = 12, segZ = 6, lift = 0.55) {
        const rGeo = new THREE.BoxGeometry(w, 0.34, d, segX, 1, segZ);
        const rp = rGeo.attributes.position;
        for (let i = 0; i < rp.count; i++) {
          const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i);
          const nz = Math.abs(z) / (d * 0.5), nx = Math.abs(x) / (w * 0.5);
          rp.setY(i, y + (1 - Math.pow(nz, 0.85)) * hPeak + Math.pow(nz, 2.2) * Math.pow(nx, 2.0) * lift);
        }
        rGeo.computeVertexNormals();
        return enableShadows(new THREE.Mesh(rGeo, mat));
      }

      // Grand 3-Compartment Ancient House (Nhà 3 gian cổ)
      const houseGroup = new THREE.Group();
      houseGroup.position.set(HOUSE_X, 0.18, HOUSE_Z);
      const hPlinth = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.85, 7.6), stdMat(0xa59a86, 0.9)));
      hPlinth.position.y = 0.425;
      const hWalls = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(14.2, 4.0, 5.8), stdMat(0xf2e2c6, 0.85)));
      hWalls.position.set(0, 2.85, -0.35);
      houseGroup.add(hPlinth, hWalls);
      const colMat = stdMat(0x522e19, 0.78);
      const colGeo = new THREE.CylinderGeometry(0.22, 0.25, 4.05, 7);
      [-6.5, -4.5, -2.1, -0.75, 0.75, 2.1, 4.5, 6.5].forEach((cx) => {
        const col = enableShadows(new THREE.Mesh(colGeo, colMat)); col.position.set(cx, 2.85, 2.95); houseGroup.add(col);
      });
      const lintel = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.38, 0.44), colMat));
      lintel.position.set(0, 4.82, 2.95); houseGroup.add(lintel);

      const houseGlowMats = [];
      [-4.6, -2.3, 0, 2.3, 4.6].forEach((wx, idx) => {
        const wm = new THREE.MeshBasicMaterial({ color: isDarkMode ? 0xffc864 : 0x4b3120, toneMapped: false });
        houseGlowMats.push(wm);
        const win = new THREE.Mesh(new THREE.BoxGeometry(idx === 2 ? 2.3 : 1.5, idx === 2 ? 3.0 : 1.85, 0.14), wm);
        win.position.set(wx, idx === 2 ? 2.35 : 2.8, 2.58);
        houseGroup.add(win);
      });
      const cGeo = new THREE.PlaneGeometry(0.72, 2.55);
      const cL = new THREE.Mesh(cGeo, new THREE.MeshBasicMaterial({ map: createCoupletTexture(['TÂN', 'XUÂN', 'VẠN', 'PHÚC']), side: THREE.DoubleSide }));
      cL.position.set(-1.45, 2.65, 3.16);
      const cR = new THREE.Mesh(cGeo, new THREE.MeshBasicMaterial({ map: createCoupletTexture(['CÁT', 'TƯỜNG', 'AN', 'KHANG']), side: THREE.DoubleSide }));
      cR.position.set(1.45, 2.65, 3.16);
      const hPlaque = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 0.92), new THREE.MeshBasicMaterial({ map: createPlaqueTexture('PHÚC LỘC THỌ', 'XUÂN 2027'), side: THREE.DoubleSide }));
      hPlaque.position.set(0, 4.85, 3.22);
      const hRoof = makeCurvedRoof(17.2, 9.6, 3.25, roofTerracottaMat, 18, 10, 0.95);
      hRoof.position.y = 4.98;
      const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.36, 0.48), stdMat(0xd4a45a, 0.5, 0.25));
      ridgeBeam.position.set(0, 8.35, 0);
      [-7.5, 7.5].forEach((rx) => {
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.05, 5), stdMat(0xe5b95c, 0.45, 0.3));
        fin.position.set(rx, 8.8, 0); fin.rotation.z = rx < 0 ? 0.3 : -0.3; houseGroup.add(fin);
      });
      houseGroup.add(cL, cR, hPlaque, hRoof, ridgeBeam);

      // Bánh Chưng Hearth + Rising Steam
      const hearthGroup = new THREE.Group();
      hearthGroup.position.set(-4.4, 0.08, 5.8);
      const fireCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), basicMat(0xff7b1a, { toneMapped: false }));
      fireCore.position.y = 0.44;
      const fireHalo = makeGlowSprite(0xff8c2b, 3.8, 0.62); fireHalo.position.y = 0.72;
      const potMesh = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.92, 1.05, 10), stdMat(0x2d2f33, 0.5, 0.58)));
      potMesh.position.y = 0.96;
      const potLid = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.14, 10), stdMat(0x4a4e54, 0.48, 0.6));
      potLid.position.y = 1.54;
      for (let l = 0; l < 4; l++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.45, 5), stdMat(0x52311d, 0.9));
        log.rotation.z = Math.PI / 2; log.rotation.y = (l * Math.PI) / 4; log.position.y = 0.16; hearthGroup.add(log);
      }
      hearthGroup.add(fireCore, fireHalo, potMesh, potLid);
      houseGroup.add(hearthGroup);

      const steamMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.35, 0), basicMat(0xf5f5f5, { op: 0.46, depthWrite: false, toneMapped: false }), STEAM_COUNT);
      const steamPuffs = Array.from({ length: STEAM_COUNT }, (_, i) => ({ phase: i / STEAM_COUNT, xOff: randRange(-0.28, 0.28), zOff: randRange(-0.28, 0.28) }));
      steamMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      islandRoot.add(steamMesh);

      const emberMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.08, 0), basicMat(0xff9b26, { toneMapped: false }), EMBER_COUNT);
      const emberItems = Array.from({ length: EMBER_COUNT }, (_, i) => ({ phase: i / EMBER_COUNT }));
      emberMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      islandRoot.add(emberMesh);

      // Ông Đồ Calligraphy Desk + Woven Sedge Mat + Bamboo Drying Rack + Tea Tray + 5-Fruit Tray + Stacked Bánh Chưng
      const deskGroup = new THREE.Group();
      deskGroup.position.set(4.2, 0.08, 5.6);
      const deskTop = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.16, 1.35), stdMat(0x5d351e, 0.78)));
      deskTop.position.y = 0.74;
      const scrollPaper = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.04, 0.78), basicMat(0xda251d, { toneMapped: false }));
      scrollPaper.position.set(-0.15, 0.84, 0);
      const inkStone = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.36), stdMat(0x1f2937, 0.4));
      inkStone.position.set(0.82, 0.86, 0.2);
      [-1.05, 1.05].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 1.1), stdMat(0x4a2a17, 0.8));
        leg.position.set(lx, 0.36, 0); deskGroup.add(leg);
      });
      // Woven sedge mat (chiếu cói) beside Ông Đồ
      const matMesh = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.04, 1.65), stdMat(0xd9b87a, 0.92));
      matMesh.position.set(0, 0.02, -0.95);
      deskGroup.add(matMesh);
      // Bamboo drying rack with fluttering red calligraphy scrolls (PHÚC, LỘC, THỌ, AN)
      const dryingScrolls = [];
      const rackMat = stdMat(0x8c7344, 0.8);
      [-1.55, 1.55].forEach((rx) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.35, 5), rackMat);
        pole.position.set(2.4 + rx * 0.42, 1.18, -1.65); deskGroup.add(pole);
      });
      const rBar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 5), rackMat);
      rBar.rotation.z = Math.PI / 2; rBar.position.set(2.4, 2.25, -1.65); deskGroup.add(rBar);
      ['PHÚC', 'LỘC', 'THỌ', 'AN'].forEach((ch, ci) => {
        const scPivot = new THREE.Group();
        scPivot.position.set(1.74 + ci * 0.44, 2.22, -1.65);
        const scTex = createCoupletTexture([ch], '#b91c1c', '#ffe58c');
        const scMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 1.05), new THREE.MeshBasicMaterial({ map: scTex, side: THREE.DoubleSide }));
        scMesh.position.y = -0.56; scPivot.add(scMesh);
        deskGroup.add(scPivot); dryingScrolls.push(scPivot);
      });
      // Lacquered tea tray with ceramic teapot & tiny cups + 5-fruit tray on veranda
      const trayTable = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.6, 0.68, 8), stdMat(0x8b1e1b, 0.62)));
      trayTable.position.set(-4.2, 0.34, -0.5);
      const pomelo = new THREE.Mesh(new THREE.SphereGeometry(0.24, 7, 5), stdMat(0x86c93a, 0.65)); pomelo.position.set(-4.2, 0.82, -0.5);
      const fMelon = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), melonMat); fMelon.position.set(-4.48, 0.78, -0.32);
      const teaTray = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.78), stdMat(0x6e1414, 0.42, 0.15));
      teaTray.position.set(-4.2, 0.08, -2.55);
      const teaPot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 5), stdMat(0xf3f4f6, 0.32, 0.08));
      teaPot.position.set(-4.4, 0.24, -2.55);
      [-3.95, -3.76, -3.95].forEach((cx, ci) => {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.08, 6), stdMat(0xe5e7eb, 0.3));
        cup.position.set(cx, 0.15, ci === 2 ? -2.38 : -2.62); deskGroup.add(cup);
      });
      // Stacked green dong-leaf Bánh Chưng beside the hearth
      const banhMat = stdMat(0x3a7d34, 0.76);
      [[0, 0], [0.46, 0], [0.22, 0.28]].forEach(([bx, by], bi) => {
        const bc = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.42), banhMat);
        bc.position.set(-7.1 + bx, 0.12 + by, -0.95); bc.rotation.y = bi * 0.25; deskGroup.add(bc);
      });
      deskGroup.add(deskTop, scrollPaper, inkStone, trayTable, pomelo, fMelon, teaTray, teaPot);
      houseGroup.add(deskGroup);
      islandRoot.add(houseGroup);
      registerAsm(houseGroup, 2.2, 2.2, 'rise', 0.18);

      // Tranquil Lotus Pond (Hồ Sen) beside Mansion
      const pondGroup = new THREE.Group();
      pondGroup.position.set(POND_X, 0.14, POND_Z);
      const pondWater = new THREE.Mesh(new THREE.CircleGeometry(4.2, 22), basicMat(0x1b7c7c, { op: 0.9 }));
      pondWater.rotation.x = -Math.PI / 2; pondWater.position.y = 0.02;
      pondGroup.add(pondWater);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + 0.15;
        const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(randRange(0.45, 0.72), 0), stdMat(0x8c857a, 0.92));
        stone.scale.set(1.2, 0.6, 1.0);
        stone.position.set(Math.cos(a) * 4.25, 0.18, Math.sin(a) * 4.25);
        pondGroup.add(stone);
      }
      const padGeo = new THREE.CircleGeometry(0.65, 9, 0.25, Math.PI * 1.85);
      padGeo.rotateX(-Math.PI / 2);
      const padMat = stdMat(0x2f7c34, 0.72, 0.02, { double: true });
      const lotPetalMat = basicMat(0xff99bb, { toneMapped: false });
      for (let i = 0; i < 10; i++) {
        const r = randRange(0.5, 3.2), a = rand() * Math.PI * 2;
        const pad = new THREE.Mesh(padGeo, padMat);
        pad.scale.setScalar(randRange(0.75, 1.35));
        pad.position.set(Math.cos(a) * r, 0.08, Math.sin(a) * r);
        pad.rotation.y = rand() * Math.PI * 2;
        pondGroup.add(pad);
        if (i % 2 === 0) {
          const bloom = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.34, 6), lotPetalMat);
          bloom.rotation.x = Math.PI;
          bloom.position.set(Math.cos(a) * r + 0.18, 0.24, Math.sin(a) * r);
          pondGroup.add(bloom);
        }
      }
      islandRoot.add(pondGroup);
      registerAsm(pondGroup, 2.8, 1.4, 'pop', 0.04);

      // Monumental Kỳ Đài / Cột cờ Tổ quốc (towering to y = 35.0!)
      const flagBaseGroup = new THREE.Group();
      flagBaseGroup.position.set(FLAG_X, 0.45, FLAG_Z);
      const stoneMat = stdMat(0xdcd3c1, 0.86);
      const darkStoneMat = stdMat(0x9a9181, 0.9);
      [[9.2, 1.25, 0.62], [7.0, 1.35, 1.9], [4.8, 1.35, 3.22]].forEach(([w, h, y]) => {
        const b = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(w, h, w), stoneMat));
        b.position.y = y; flagBaseGroup.add(b);
      });
      [[-3.2, -3.2], [3.2, -3.2], [-3.2, 3.2], [3.2, 3.2]].forEach(([bx, bz]) => {
        const bol = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.78, 0.65), darkStoneMat);
        bol.position.set(bx, 2.9, bz); flagBaseGroup.add(bol);
      });
      // Ceremonial brick front staircase facing plaza
      for (let st = 0; st < 5; st++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.38, 0.72), brickMat);
        step.position.set(-2.4 - st * 0.45, 1.9 - st * 0.36, 2.6 + st * 0.45);
        step.rotation.y = -0.78;
        flagBaseGroup.add(step);
      }
      const lotusPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.4, 1.0, 8), stdMat(0xd4a45a, 0.45, 0.45));
      lotusPedestal.position.y = 4.35;
      flagBaseGroup.add(lotusPedestal);
      islandRoot.add(flagBaseGroup);
      registerAsm(flagBaseGroup, 7.2, 1.75, 'rise', 0.45);

      const poleHeight = 30.2; // terrace 4.8 + 30.2 = 35.0!
      const poleGroup = new THREE.Group();
      poleGroup.position.set(FLAG_X, 4.8, FLAG_Z);
      const pole = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.38, poleHeight, 10), stdMat(0xe5e7eb, 0.32, 0.74)));
      pole.position.y = poleHeight * 0.5;
      poleGroup.add(pole);
      const lotusGoldMat = stdMat(0xffd24c, 0.25, 0.8, { emissive: 0xffb830, emissiveIntensity: 0.32 });
      const lotusInnerMat = stdMat(0xffe680, 0.22, 0.75, { emissive: 0xffc83b, emissiveIntensity: 0.4 });
      const lotusPetalGeo = new THREE.ConeGeometry(0.28, 0.92, 5);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const pOut = new THREE.Mesh(lotusPetalGeo, lotusGoldMat);
        pOut.position.set(Math.cos(a) * 0.42, poleHeight + 0.1, Math.sin(a) * 0.42);
        pOut.rotation.z = -Math.cos(a) * 0.65; pOut.rotation.x = Math.sin(a) * 0.65;
        poleGroup.add(pOut);
        const aIn = a + Math.PI / 6;
        const pIn = new THREE.Mesh(lotusPetalGeo, lotusInnerMat); pIn.scale.setScalar(0.76);
        pIn.position.set(Math.cos(aIn) * 0.26, poleHeight + 0.32, Math.sin(aIn) * 0.26);
        pIn.rotation.z = -Math.cos(aIn) * 0.38; pIn.rotation.x = Math.sin(aIn) * 0.38;
        poleGroup.add(pIn);
      }
      const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), lotusGoldMat);
      finialOrb.position.y = poleHeight + 0.72;
      const finialHalo = makeGlowSprite(0xffde6a, 3.2, 0.68); finialHalo.position.y = poleHeight + 0.72;
      poleGroup.add(finialOrb, finialHalo);
      islandRoot.add(poleGroup);
      registerAsm(poleGroup, 7.8, 1.9, 'growY', 4.8);

      const vnFlagUniforms = { uTime: { value: 0 }, uTex: { value: createVietnamFlagTexture() }, uIsDark: { value: isDarkMode ? 1.0 : 0.0 } };
      const flagGeo = new THREE.PlaneGeometry(9.6, 6.4, 24, 12);
      flagGeo.translate(4.8, 0, 0);
      const flagMesh = new THREE.Mesh(flagGeo, new THREE.ShaderMaterial({
        uniforms: vnFlagUniforms,
        vertexShader: `
          uniform float uTime;
          varying vec2 vUv;
          varying float vWave;
          void main() {
            vUv = uv;
            vec3 p = position;
            float env = pow(uv.x, 1.15);
            float w = sin(uv.x * 5.0 - uTime * 3.8 + uv.y * 1.4) * 0.48 * env
                    + cos(uv.x * 9.4 - uTime * 5.1) * 0.16 * env;
            p.z += w;
            p.y += sin(uv.x * 4.0 - uTime * 2.9) * 0.11 * env;
            vWave = w;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D uTex;
          uniform float uIsDark;
          varying vec2 vUv;
          varying float vWave;
          void main() {
            vec4 c = texture2D(uTex, vUv);
            float waveShade = 0.92 + vWave * 0.34;
            float upSpot = mix(0.68, 1.26, smoothstep(0.96, 0.04, vUv.y)) * (0.86 + 0.18 * (1.0 - abs(vUv.x - 0.35)));
            float sheen = max(0.0, vWave) * 0.36;
            vec3 dayCol = c.rgb * waveShade;
            vec3 nightTint = mix(vec3(0.76, 0.68, 0.72), vec3(1.12, 1.02, 0.88), upSpot);
            vec3 nightCol = c.rgb * waveShade * nightTint + vec3(0.24, 0.12, 0.05) * sheen;
            gl_FragColor = vec4(mix(dayCol, nightCol, uIsDark), c.a);
          }
        `,
        side: THREE.DoubleSide
      }));
      flagMesh.position.set(FLAG_X + 0.18, 14.0, FLAG_Z);
      flagMesh.rotation.y = -0.22;
      flagMesh.visible = false;
      islandRoot.add(flagMesh);

      // =========================================================================
      // 8. ZONE B: 18 GENUINELY DIVERSE OLD QUARTER BUILDINGS (6 ARCHETYPES!)
      // =========================================================================
      const shopWinMats = [];
      function makeWinMat() {
        const m = new THREE.MeshBasicMaterial({ color: isDarkMode ? 0xffc864 : 0x3b2a1e, toneMapped: false });
        shopWinMats.push(m);
        return m;
      }
      const sharedTimberMat = stdMat(0x56321c, 0.82);
      const sharedIronMat = stdMat(0x2d3748, 0.55, 0.55);
      const sharedGreenShutter = stdMat(0x2c6e49, 0.72);
      const sharedCreamMat = stdMat(0xf4ead5, 0.86);

      function buildArchetypeHouse(spec) {
        const g = new THREE.Group();
        g.position.set(spec.x, 0.12, spec.z);
        g.rotation.y = spec.ry;
        const wm = makeWinMat();
        const wallMat = stdMat(spec.wall, 0.86);
        const awnMat = stdMat(spec.awn, 0.72);

        if (spec.kind === 'hoian') {
          // 1. Hội An 2-story Merchant Tube House with recessed wooden balcony
          const b1 = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 4.6), wallMat));
          b1.position.y = 1.6;
          const b2 = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(5.0, 3.0, 3.8), wallMat));
          b2.position.set(0, 4.7, -0.35);
          const balconyFloor = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 1.35), sharedTimberMat);
          balconyFloor.position.set(0, 3.2, 1.9);
          const rail = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.65, 0.12), sharedTimberMat);
          rail.position.set(0, 3.65, 2.5);
          const door = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.15, 0.14), wm);
          door.position.set(0, 1.1, 2.3);
          const w2L = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.3, 0.14), wm); w2L.position.set(-1.3, 4.7, 1.56);
          const w2R = w2L.clone(); w2R.position.x = 1.3;
          const awn = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.14, 1.4), awnMat);
          awn.position.set(0, 2.55, 2.8); awn.rotation.x = 0.28;
          const roof = makeCurvedRoof(6.1, 5.4, 1.85, roofTerracottaMat, 8, 5, 0.42);
          roof.position.set(0, 6.25, -0.35);
          const sign = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.58, 0.12), basicMat(0x8b1514));
          sign.position.set(0, 3.05, 2.36);
          g.add(b1, b2, balconyFloor, rail, door, w2L, w2R, awn, roof, sign);

        } else if (spec.kind === 'indochine') {
          // 2. French-Indochine Corner Villa with arched colonnade & louvered shutters
          const body = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(6.2, 5.8, 5.2), sharedCreamMat));
          body.position.y = 2.9;
          const cornice = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.35, 5.5), stdMat(0xd4c2a1, 0.85));
          cornice.position.y = 5.8;
          const trim = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.24, 5.4), stdMat(0xdfd0b2, 0.85));
          trim.position.y = 3.0;
          // 3 recessed colonnade piers & green shuttered doors
          [-2.6, -0.9, 0.9, 2.6].forEach((px) => {
            const p = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.9, 0.55), stdMat(0xe5d6bc, 0.86));
            p.position.set(px, 1.45, 2.65); g.add(p);
          });
          [-1.75, 0, 1.75].forEach((wx) => {
            const w1 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.9, 0.14), wm); w1.position.set(wx, 1.25, 2.6);
            const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.45, 0.14), wm); w2.position.set(wx, 4.35, 2.62);
            const shL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.48, 0.16), sharedGreenShutter); shL.position.set(wx - 0.6, 4.35, 2.66);
            const shR = shL.clone(); shR.position.x = wx + 0.6;
            g.add(w1, w2, shL, shR);
          });
          const ironBalc = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.55, 0.1), sharedIronMat);
          ironBalc.position.set(0, 3.38, 2.86);
          const hipRoof = enableShadows(new THREE.Mesh(new THREE.ConeGeometry(4.9, 2.35, 4), roofSlateMat));
          hipRoof.rotation.y = Math.PI / 4; hipRoof.scale.set(1.08, 1.0, 0.9); hipRoof.position.y = 7.08;
          g.add(body, cornice, trim, ironBalc, hipRoof);

        } else if (spec.kind === 'pavilion') {
          // 3. Open-sided Traditional Tea House Pavilion (Quán Trà / Thủy Tạ)
          const deck = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.55, 5.2), stdMat(0xb8ab95, 0.88)));
          deck.position.y = 0.275;
          [[-2.4, -2.1], [2.4, -2.1], [-2.4, 2.1], [2.4, 2.1], [0, -2.1]].forEach(([px, pz]) => {
            const p = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 3.6, 7), stdMat(0x9e1b18, 0.6)));
            p.position.set(px, 2.25, pz); g.add(p);
          });
          const r1 = makeCurvedRoof(7.0, 6.2, 1.5, roofJadeMat, 10, 6, 0.68); r1.position.y = 4.1;
          const r2 = makeCurvedRoof(4.3, 3.7, 1.35, roofJadeMat, 8, 5, 0.58); r2.position.y = 5.45;
          const finial = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 5), stdMat(0xffd24c, 0.35, 0.6));
          finial.position.y = 6.95;
          // Tea tables inside
          [-1.1, 1.1].forEach((tx) => {
            const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.55, 0.62, 7), sharedTimberMat);
            tbl.position.set(tx, 0.85, 0);
            const pot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), basicMat(0xe5e7eb));
            pot.position.set(tx, 1.24, 0);
            g.add(tbl, pot);
          });
          const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.32, 7, 5), basicMat(0xff3b30, { toneMapped: false }));
          lantern.position.set(0, 3.6, 0);
          g.add(deck, r1, r2, finial, lantern);

        } else if (spec.kind === 'gable') {
          // 4. Pottery & Silk House with Stepped Crow-Step Gable Walls (Mái đầu hồi bậc)
          const body = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.6, 4.8), wallMat));
          body.position.y = 2.3;
          [-2.85, 2.85].forEach((gx) => {
            for (let st = 0; st < 3; st++) {
              const step = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.9, 4.9 - st * 1.4), stdMat(0xe8d5b5, 0.88));
              step.position.set(gx, 4.6 + st * 0.72, 0); g.add(step);
            }
          });
          const door = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 0.14), wm); door.position.set(0, 1.2, 2.4);
          const roof = makeCurvedRoof(5.6, 5.4, 2.0, roofTerracottaMat, 8, 5, 0.25); roof.position.y = 4.65;
          // Glazed ceramic jars & silk rolls outside front facade
          [-1.9, -1.35, 1.5, 2.0].forEach((jx, ji) => {
            const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.72 + (ji % 2) * 0.24, 7), stdMat(ji < 2 ? 0x2a6f97 : 0x9c4221, 0.38, 0.1));
            jar.position.set(jx, 0.4, 2.85); g.add(jar);
          });
          const awn = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 1.25), awnMat);
          awn.position.set(0, 2.65, 2.85); awn.rotation.x = 0.25;
          g.add(body, door, roof, awn);

        } else if (spec.kind === 'lantern') {
          // 5. Lantern Workshop with hanging racks of varied silk lanterns
          const body = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(4.8, 5.4, 4.4), stdMat(0xebb854, 0.86)));
          body.position.y = 2.7;
          const beam = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 0.18), sharedTimberMat);
          beam.position.set(0, 3.2, 2.7);
          const rackCols = [0xef233c, 0xffba08, 0x06d6a0, 0xec4899, 0xff7f11];
          for (let i = 0; i < 5; i++) {
            const lt = new THREE.Mesh(new THREE.SphereGeometry(0.32, 7, 5), basicMat(rackCols[i], { toneMapped: false }));
            lt.scale.set(i % 2 === 0 ? 0.9 : 1.15, i % 2 === 0 ? 1.3 : 0.85, 0.9);
            lt.position.set(-2.0 + i * 1.0, 2.65 - (i % 2) * 0.25, 2.7);
            g.add(lt);
          }
          const door = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.1, 0.14), wm); door.position.set(0, 1.05, 2.2);
          const wTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 0.14), wm); wTop.position.set(0, 4.25, 2.2);
          const roof = makeCurvedRoof(5.6, 5.2, 1.7, roofTerracottaMat, 8, 5, 0.48); roof.position.y = 5.45;
          g.add(body, beam, door, wTop, roof);

        } else {
          // 6. 3-Story Heritage Rooftop Café Tower with pergola & climbing bougainvillea
          const b1 = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(4.4, 7.6, 4.4), wallMat));
          b1.position.y = 3.8;
          [1.2, 3.9, 6.2].forEach((wy) => {
            const wF = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 0.14), wm);
            wF.position.set(0, wy, 2.22);
            const wB = wF.clone(); wB.position.z = -2.22;
            const trim = new THREE.Mesh(new THREE.BoxGeometry(4.62, 0.18, 4.62), sharedTimberMat);
            trim.position.y = wy + 1.05;
            g.add(wF, wB, trim);
          });
          // Rooftop pergola & potted floral spray
          [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]].forEach(([px, pz]) => {
            const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.1, 0.18), sharedTimberMat);
            p.position.set(px, 8.65, pz); g.add(p);
          });
          const perg = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.18, 4.5), sharedTimberMat);
          perg.position.y = 9.75;
          const roofRailing = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.55, 0.12), sharedIronMat);
          roofRailing.position.set(0, 7.9, 2.12);
          const roofRailingB = roofRailing.clone(); roofRailingB.position.z = -2.12;
          const louverL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.32, 1.8), sharedTimberMat); louverL.position.set(-2.22, 3.9, 0);
          const louverR = louverL.clone(); louverR.position.x = 2.22;
          [-1.35, 0, 1.35].forEach((lx) => {
            const pLt = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 5), basicMat(lx === 0 ? 0xffd02b : 0xff3b30, { toneMapped: false }));
            pLt.position.set(lx, 9.28, 1.85); g.add(pLt);
          });
          const spray = new THREE.Mesh(createCrossedFlowerGeo(2.2), new THREE.MeshBasicMaterial({ map: bougBlossomTex, alphaTest: 0.4, side: THREE.DoubleSide, toneMapped: false }));
          spray.position.set(1.2, 9.8, 1.8);
          g.add(b1, perg, roofRailing, roofRailingB, louverL, louverR, spray);
        }
        return g;
      }

      const oldQuarterSpecs = [
        // West Boulevard (6 genuinely diverse buildings)
        { x: -25.2, z: 7.4, ry: 1.18, kind: 'lantern', wall: 0xebb854, awn: 0xc82824 },
        { x: -27.4, z: 0.6, ry: 1.48, kind: 'indochine', wall: 0xf4ead5, awn: 0x15803d },
        { x: -27.2, z: -6.8, ry: 1.72, kind: 'gable', wall: 0xf0d6a8, awn: 0xb91c1c },
        { x: -24.8, z: -13.6, ry: 2.02, kind: 'hoian', wall: 0xdfb154, awn: 0x0f766e },
        { x: -20.8, z: -19.8, ry: 2.34, kind: 'tower', wall: 0xf2e2c6, awn: 0xc2410c },
        { x: -15.4, z: -24.6, ry: 0.62, kind: 'pavilion', wall: 0xebd7b8, awn: 0x991b1b },
        // North Heritage Boulevard behind Mansion (6 diverse)
        { x: -9.8, z: -27.2, ry: 0.34, kind: 'hoian', wall: 0xe6b85c, awn: 0x991b1b },
        { x: -3.6, z: -28.4, ry: 0.12, kind: 'indochine', wall: 0xf3e4c9, awn: 0x15803d },
        { x: 2.8, z: -28.2, ry: -0.08, kind: 'gable', wall: 0xf1d9b4, awn: 0xb91c1c },
        { x: 9.2, z: -26.8, ry: -0.28, kind: 'lantern', wall: 0xf0c15c, awn: 0xc82824 },
        { x: 15.2, z: -24.4, ry: -0.52, kind: 'tower', wall: 0xe7d4b5, awn: 0x0f766e },
        { x: 21.0, z: -20.4, ry: -0.78, kind: 'hoian', wall: 0xebb956, awn: 0xc2410c },
        // East Boulevard (6 diverse)
        { x: 27.6, z: -15.0, ry: -1.06, kind: 'pavilion', wall: 0xe8b85a, awn: 0xc82824 },
        { x: 30.2, z: -8.6, ry: -1.32, kind: 'indochine', wall: 0xf2dfc2, awn: 0xd97706 },
        { x: 30.8, z: -1.8, ry: -1.55, kind: 'gable', wall: 0xefc05d, awn: 0xb91c1c },
        { x: 29.2, z: 5.0, ry: -1.80, kind: 'hoian', wall: 0xe7d4b5, awn: 0x0f766e },
        { x: 25.8, z: 11.2, ry: -2.06, kind: 'lantern', wall: 0xebb956, awn: 0xc82824 },
        { x: 20.4, z: 14.2, ry: -2.35, kind: 'tower', wall: 0xf4e4c7, awn: 0xb91c1c }
      ];
      const birdCages = [];
      oldQuarterSpecs.forEach((sp, bi) => {
        const bldg = buildArchetypeHouse(sp);
        if (sp.kind === 'hoian' || sp.kind === 'pavilion' || bi % 5 === 0) {
          const cg = new THREE.Group();
          cg.position.set(1.55, sp.kind === 'pavilion' ? 3.55 : 2.9, 2.75);
          const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 4), sharedIronMat);
          const cageBody = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.48, 8, 1, true), stdMat(0xc4954a, 0.72, 0.05, { double: true }));
          cageBody.position.y = -0.44;
          const cageTop = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.22, 8), stdMat(0xa47434, 0.76));
          cageTop.position.y = -0.14;
          const cageBot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.08, 8), stdMat(0x8c5a2b, 0.8));
          cageBot.position.y = -0.68;
          cg.add(hook, cageBody, cageTop, cageBot);
          bldg.add(cg);
          birdCages.push(cg);
        }
        islandRoot.add(bldg);
        registerAsm(bldg, waveDelay(sp.x, sp.z, 2.2, 3.0), 1.45, 'rise', 0.12);
      });

      // Vintage Parked Motorbike with Yellow Chrysanthemum Pot & Classic Bicycle with Apricot Branch near Market
      const vehicleGroup = new THREE.Group();
      // Vintage Motorbike (Super Cub inspired cream & crimson)
      const moto = new THREE.Group();
      moto.position.set(12.8, 0.14, 13.6); moto.rotation.y = -0.52;
      const motoRed = stdMat(0xb91c1c, 0.42, 0.25), motoCream = stdMat(0xf5ebd4, 0.52), tireMat = stdMat(0x1f242b, 0.88);
      const wheelGeo = new THREE.TorusGeometry(0.32, 0.09, 6, 12);
      const wF = new THREE.Mesh(wheelGeo, tireMat); wF.position.set(0.68, 0.36, 0);
      const wB = new THREE.Mesh(wheelGeo, tireMat); wB.position.set(-0.68, 0.36, 0);
      const mBody = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.42, 0.36), motoRed)); mBody.position.set(-0.08, 0.62, 0);
      const mShield = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.72, 0.56), motoCream); mShield.position.set(0.46, 0.72, 0);
      const mHandle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.68), sharedIronMat); mHandle.position.set(0.56, 1.16, 0);
      const mSeat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.34), stdMat(0x5c3420, 0.82)); mSeat.position.set(-0.18, 0.9, 0);
      const mPot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.3, 7), stdMat(0xb2432e, 0.8)); mPot.position.set(-0.68, 1.0, 0);
      const mMum = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.28, 8), new THREE.MeshStandardMaterial({ map: mumTex, color: 0xffd700, roughness: 0.62, flatShading: true })); mMum.position.set(-0.68, 1.24, 0);
      moto.add(wF, wB, mBody, mShield, mHandle, mSeat, mPot, mMum);
      // Classic Bicycle carrying tied golden apricot branch
      const bike = new THREE.Group();
      bike.position.set(-12.6, 0.14, 14.0); bike.rotation.y = 0.44;
      const bwF = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 5, 12), tireMat); bwF.position.set(0.62, 0.36, 0);
      const bwB = bwF.clone(); bwB.position.x = -0.62;
      const bFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.1, 0.08), stdMat(0x0f766e, 0.48, 0.4)); bFrame.position.set(0, 0.68, 0);
      const bHandle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.52), sharedIronMat); bHandle.position.set(0.56, 1.05, 0);
      const bStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.15, 5), stdMat(0x52311d, 0.88)); bStem.position.set(-0.56, 1.1, 0); bStem.rotation.z = 0.36;
      const bBloom = new THREE.Mesh(createCrossedFlowerGeo(0.95), maiFlowerMat); bBloom.position.set(-0.78, 1.56, 0);
      bike.add(bwF, bwB, bFrame, bHandle, bStem, bBloom);
      // Classic Vietnamese Cyclo (xích lô) carrying potted kumquat & peach blossom branch near West Plaza
      const cyclo = new THREE.Group();
      cyclo.position.set(-11.6, 0.14, 7.8); cyclo.rotation.y = 0.85;
      const cwFL = new THREE.Mesh(wheelGeo, tireMat); cwFL.position.set(0.55, 0.36, 0.48);
      const cwFR = new THREE.Mesh(wheelGeo, tireMat); cwFR.position.set(0.55, 0.36, -0.48);
      const cwB = new THREE.Mesh(wheelGeo, tireMat); cwB.position.set(-0.72, 0.36, 0);
      const cCar = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 0.88), stdMat(0x0f766e, 0.55, 0.18))); cCar.position.set(0.45, 0.6, 0);
      const cBench = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.42, 0.78), stdMat(0x7c2d12, 0.8)); cBench.position.set(0.18, 0.82, 0);
      const cFrame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 0.12), sharedIronMat); cFrame.position.set(-0.28, 0.62, 0);
      const cSeat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.24), stdMat(0x4a2a17, 0.8)); cSeat.position.set(-0.56, 0.98, 0);
      const cHandle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.62), sharedIronMat); cHandle.position.set(-0.2, 1.12, 0);
      const cPot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.34, 7), stdMat(0xb2432e, 0.78)); cPot.position.set(0.56, 1.0, 0.12);
      const cKum = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.82, 7), stdMat(0x2e6f30, 0.76)); cKum.position.set(0.56, 1.48, 0.12);
      const cFr1 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 5, 4), basicMat(0xff8400, { toneMapped: false })); cFr1.position.set(0.76, 1.38, 0.26);
      const cFr2 = cFr1.clone(); cFr2.position.set(0.38, 1.56, 0.22);
      const cFr3 = cFr1.clone(); cFr3.position.set(0.62, 1.66, -0.08);
      const cStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.25, 5), stdMat(0x52311d, 0.88)); cStem.position.set(0.46, 1.42, -0.22); cStem.rotation.z = -0.28;
      const cDao = new THREE.Mesh(createCrossedFlowerGeo(0.95), daoFlowerMat); cDao.position.set(0.65, 1.98, -0.22);
      cyclo.add(cwFL, cwFR, cwB, cCar, cBench, cFrame, cSeat, cHandle, cPot, cKum, cFr1, cFr2, cFr3, cStem, cDao);
      // Bamboo market baskets overflowing with striped watermelons & green pomelos
      const basketMat = stdMat(0xc4954a, 0.86);
      [[0.2, 15.6, 'melon'], [4.4, 16.0, 'pomelo'], [-13.1, 11.4, 'melon']].forEach(([bx, bz, kind]) => {
        const bk = new THREE.Group(); bk.position.set(bx, 0.14, bz);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.42, 0.44, 9), basketMat); rim.position.y = 0.22;
        bk.add(rim);
        const fm = kind === 'melon' ? melonMat : stdMat(0x86c93a, 0.62);
        [[-0.22, 0.48, 0.1], [0.22, 0.48, -0.08], [0, 0.48, -0.22], [0.02, 0.72, 0.04]].forEach(([fx, fy, fz]) => {
          const fr = new THREE.Mesh(new THREE.SphereGeometry(kind === 'melon' ? 0.23 : 0.19, 7, 5), fm);
          fr.position.set(fx, fy, fz); bk.add(fr);
        });
        vehicleGroup.add(bk);
      });
      // Tall Fluttering Red Silk Festival Banners (cờ phướn) flanking Gate, Flag Tower & South Bridge
      const festivalBanners = [];
      const bannerTex = createCoupletTexture(['XUÂN', '2027'], '#c81e1e', '#ffd86b');
      const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide });
      [
        [-10.8, 12.6, 0], [-3.6, 12.6, 0],
        [15.2, -14.8, -0.35], [25.4, -14.8, 0.35],
        [-10.8, 29.8, 0], [-3.6, 29.8, 0]
      ].forEach(([fx, fz, ry], fi) => {
        const fg = new THREE.Group(); fg.position.set(fx, 0.12, fz); fg.rotation.y = ry;
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.3, 7), stdMat(0x9a9285, 0.88)); base.position.y = 0.15;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 6.2, 6), stdMat(0x6e4226, 0.82)); pole.position.y = 3.1;
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 5), stdMat(0xb8860b, 0.55)); arm.rotation.z = Math.PI / 2; arm.position.set(0.45, 5.9, 0);
        const flagPivot = new THREE.Group(); flagPivot.position.set(0.5, 5.88, 0);
        const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 3.2), bannerMat); cloth.position.y = -1.65;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.25, 5), basicMat(0xffd24c, { toneMapped: false })); tip.position.y = -3.32;
        flagPivot.add(cloth, tip);
        fg.add(base, pole, arm, flagPivot);
        vehicleGroup.add(fg);
        festivalBanners.push({ p: flagPivot, phase: fi * 1.15 });
      });
      vehicleGroup.add(moto, bike, cyclo);
      islandRoot.add(vehicleGroup);
      registerAsm(vehicleGroup, 4.3, 1.35, 'rise', 0);

      // Grand 3-Arch Tam Quan Village Gate
      const gateGroup = new THREE.Group();
      gateGroup.position.set(GATE_X, 0.12, GATE_Z);
      [-4.6, -1.75, 1.75, 4.6].forEach((px, idx) => {
        const tall = idx === 1 || idx === 2;
        const h = tall ? 5.6 : 3.9;
        const pl = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.55, 1.32), stdMat(0x9a9285, 0.9))); pl.position.set(px, 0.275, 0);
        const pil = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.98, h, 1.04), stdMat(0xe8d5b3, 0.86))); pil.position.set(px, 0.55 + h * 0.5, 0);
        gateGroup.add(pl, pil);
      });
      function addArch(cx, baseH, rx, ry, segs) {
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI;
          const v = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.46, 1.12), stdMat(i === Math.floor(segs / 2) ? 0xb63d2c : 0xc8b288, 0.78));
          v.position.set(cx + Math.cos(a) * rx, baseH + Math.sin(a) * ry, 0); v.rotation.z = a - Math.PI / 2;
          gateGroup.add(v);
        }
      }
      addArch(0, 3.45, 1.45, 1.3, 8); addArch(-3.18, 2.6, 1.08, 0.95, 6); addArch(3.18, 2.6, 1.08, 0.95, 6);
      const centerBeam = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(4.9, 1.0, 1.3), stdMat(0xd9c298, 0.84)));
      centerBeam.position.set(0, 5.55, 0);
      const gPlq = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.82), new THREE.MeshBasicMaterial({ map: createPlaqueTexture('TAM QUAN XUÂN', '2027'), side: THREE.DoubleSide }));
      gPlq.position.set(0, 5.55, 0.68);
      const gPlqBack = gPlq.clone(); gPlqBack.position.z = -0.68;
      const gr1 = makeCurvedRoof(6.0, 2.75, 1.0, roofTerracottaMat, 12, 6, 0.58); gr1.position.y = 6.18;
      const gr2 = makeCurvedRoof(4.1, 2.0, 0.98, roofTerracottaMat, 10, 5, 0.52); gr2.position.y = 7.15;
      [-3.18, 3.18].forEach((sx) => { const r = makeCurvedRoof(3.4, 2.25, 0.76, roofTerracottaMat, 8, 5, 0.48); r.position.set(sx, 4.42, 0); gateGroup.add(r); });
      const fcSway = [];
      [-1.25, 1.25].forEach((fx, fi) => {
        const fg = new THREE.Group(); fg.position.set(fx, 5.05, 0.62);
        for (let k = 0; k < 6; k++) {
          const fc = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 6), basicMat(k === 0 ? 0xffd24c : 0xda251d, { toneMapped: false }));
          fc.position.set(Math.sin(k * 1.1) * 0.07, -k * 0.21 - 0.12, 0); fc.rotation.z = k % 2 === 0 ? 0.55 : -0.55; fg.add(fc);
        }
        gateGroup.add(fg); fcSway.push({ g: fg, phase: fi * 1.9 });
      });
      gateGroup.add(centerBeam, gPlq, gPlqBack, gr1, gr2);
      islandRoot.add(gateGroup);
      registerAsm(gateGroup, 3.2, 1.65, 'rise', 0.12);

      // 8 Lively Tet Market Stalls along riverside promenade
      const stallSpecs = [
        { x: 2.2, z: 14.8, ry: -0.05, awn: 0xdc2626, kind: 'melon' },
        { x: 6.4, z: 15.8, ry: -0.14, awn: 0xf59e0b, kind: 'banh' },
        { x: 10.6, z: 16.4, ry: -0.22, awn: 0xc2410c, kind: 'lantern' },
        { x: 14.8, z: 16.4, ry: -0.28, awn: 0x0f766e, kind: 'scroll' },
        { x: -14.8, z: 12.2, ry: 0.28, awn: 0xb91c1c, kind: 'melon' },
        { x: -19.2, z: 11.4, ry: 0.36, awn: 0xd97706, kind: 'mut' },
        { x: -14.6, z: 6.8, ry: 0.92, awn: 0xdc2626, kind: 'lixi' },
        { x: 15.8, z: 11.0, ry: -0.68, awn: 0x15803d, kind: 'vase' }
      ];
      const stallGroup = new THREE.Group();
      const sPostGeo = new THREE.CylinderGeometry(0.08, 0.09, 2.45, 5);
      const melonGeo = new THREE.SphereGeometry(0.29, 7, 5);
      stallSpecs.forEach((st) => {
        const sg = new THREE.Group(); sg.position.set(st.x, 0.12, st.z); sg.rotation.y = st.ry;
        const tbl = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.82, 1.4), stdMat(0x8c5630, 0.85))); tbl.position.y = 0.41;
        const awn = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.14, 1.95), stdMat(st.awn, 0.72))); awn.position.set(0, 2.45, 0.05); awn.rotation.x = 0.22;
        [[-1.25, -0.62], [1.25, -0.62], [-1.25, 0.62], [1.25, 0.62]].forEach(([px, pz]) => {
          const p = new THREE.Mesh(sPostGeo, sharedTimberMat); p.position.set(px, 1.22, pz); sg.add(p);
        });
        if (st.kind === 'melon') {
          [[-0.7, 1.0, 0], [0, 1.0, 0], [0.7, 1.0, 0], [-0.35, 1.38, 0], [0.35, 1.38, 0]].forEach(([mx, my, mz]) => {
            const m = new THREE.Mesh(melonGeo, melonMat); m.position.set(mx, my, mz); sg.add(m);
          });
        } else if (st.kind === 'banh') {
          for (let k = 0; k < 4; k++) {
            const b = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.3, 0.58), stdMat(0x3f8f3b, 0.75));
            b.position.set(-0.75 + k * 0.5, 0.96 + (k % 2) * 0.26, 0); sg.add(b);
          }
        } else if (st.kind === 'lantern') {
          [-0.9, 0, 0.9].forEach((lx, li) => {
            const lt = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 5), basicMat(li === 1 ? 0xffd02b : 0xff2f2f, { toneMapped: false }));
            lt.scale.set(0.95, 1.2, 0.95); lt.position.set(lx, 1.9, 0.7); sg.add(lt);
          });
        } else if (st.kind === 'vase') {
          [-0.7, 0, 0.7].forEach((vx, vi) => {
            const v = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.65, 7), stdMat(vi === 1 ? 0x1d4ed8 : 0xe5e7eb, 0.35, 0.1));
            v.position.set(vx, 1.15, 0); sg.add(v);
          });
        } else {
          [-0.75, 0, 0.75].forEach((sx) => {
            const sc = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.92, 0.05), basicMat(0xda251d, { toneMapped: false }));
            sc.position.set(sx, 1.75, 0.6); sg.add(sc);
          });
        }
        sg.add(tbl, awn); stallGroup.add(sg);
      });
      islandRoot.add(stallGroup);
      registerAsm(stallGroup, 3.8, 1.6, 'rise', 0.12);

      // Overhead Catenary Hoi An Silk Lantern Strings
      const lanternStrings = [
        { from: [-25.2, 5.2, 7.4], to: [GATE_X - 4.4, 4.8, GATE_Z], count: 6 },
        { from: [-27.2, 5.2, -6.8], to: [DAO_X + 0.4, 6.4, DAO_Z - 1.2], count: 6 },
        { from: [-20.8, 7.6, -19.8], to: [HOUSE_X - 7.5, 5.4, HOUSE_Z], count: 5 },
        { from: [HOUSE_X + 7.5, 5.4, HOUSE_Z], to: [15.2, 7.6, -24.4], count: 5 },
        { from: [27.6, 5.4, -15.0], to: [FLAG_X + 3.2, 4.8, FLAG_Z - 2.0], count: 5 },
        { from: [25.8, 5.2, 11.2], to: [14.8, 2.8, 16.4], count: 6 },
        { from: [GATE_X + 4.4, 4.6, GATE_Z], to: [2.2, 2.9, 14.8], count: 6 },
        { from: [GATE_X, 5.0, GATE_Z + 1.0], to: [BRIDGE_X, 4.5, BRIDGE_Z - 6.0], count: 4 }
      ];
      const lanternPositions = [];
      const lanternCordGroup = new THREE.Group();
      const cordMat = basicMat(0x2a1c14);
      const lPalette = [0xef233c, 0xffba08, 0xff7f11, 0x06d6a0, 0xec4899];
      lanternStrings.forEach((st, si) => {
        const p0 = new THREE.Vector3(...st.from);
        const p1 = new THREE.Vector3((st.from[0] + st.to[0]) * 0.5, Math.min(st.from[1], st.to[1]) - 1.15, (st.from[2] + st.to[2]) * 0.5);
        const p2 = new THREE.Vector3(...st.to);
        const cv = new THREE.CatmullRomCurve3([p0, p1, p2]);
        lanternCordGroup.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 10, 0.035, 4, false), cordMat));
        for (let i = 1; i <= st.count; i++) {
          const pos = cv.getPoint(i / (st.count + 1));
          lanternPositions.push({ x: pos.x, y: pos.y - 0.38, z: pos.z, col: lPalette[(i + si * 2) % lPalette.length], phase: rand() * Math.PI * 2, delay: 4.1 + si * 0.3 + i * 0.09 });
        }
      });
      islandRoot.add(lanternCordGroup);
      registerAsm(lanternCordGroup, 3.9, 1.4, 'pop', 0);
      const lanternBulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.34, 7, 5), basicMat(0xffffff, { toneMapped: false }), lanternPositions.length);
      lanternBulbs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const lanternHalos = lanternPositions.map((lp, i) => {
        tmpColor.setHex(lp.col); lanternBulbs.setColorAt(i, tmpColor);
        const h = makeGlowSprite(lp.col, 2.5, 0.56); h.position.set(lp.x, lp.y, lp.z); h.visible = isDarkMode;
        islandRoot.add(h); return h;
      });
      if (lanternBulbs.instanceColor) lanternBulbs.instanceColor.needsUpdate = true;
      islandRoot.add(lanternBulbs);

      // =========================================================================
      // 9. ZONE C: CHÙA CẦU, ORGANIZED FLOWER VILLAGE (LÀNG HOA), WILLOWS & 6 BOATS
      // =========================================================================
      const bridgeGroup = new THREE.Group();
      bridgeGroup.position.set(BRIDGE_X, 0.0, BRIDGE_Z);
      const deckSteps = 15;
      for (let i = 0; i < deckSteps; i++) {
        const f = i / (deckSteps - 1);
        const zOff = (f - 0.5) * 13.4;
        const yOff = Math.sin(f * Math.PI) * 2.15 + 0.16;
        const plank = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.28, 1.05), stdMat(0x8e3a28, 0.78)));
        plank.position.set(0, yOff, zOff); plank.rotation.x = Math.cos(f * Math.PI) * 0.3;
        bridgeGroup.add(plank);
        if (i % 2 === 0 && i > 0 && i < deckSteps - 1) {
          [-1.68, 1.68].forEach((rx) => {
            const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 0.18), stdMat(0x9e1b18, 0.62));
            p.position.set(rx, yOff + 1.25, zOff); bridgeGroup.add(p);
          });
        }
      }
      const brRoofGeo = new THREE.BoxGeometry(4.7, 0.28, 9.6, 8, 1, 12);
      const brp = brRoofGeo.attributes.position;
      for (let i = 0; i < brp.count; i++) {
        const x = brp.getX(i), y = brp.getY(i), z = brp.getZ(i);
        brp.setY(i, y + Math.cos((Math.abs(x) / 2.35) * 0) * Math.cos((Math.abs(z) / 4.8) * Math.PI * 0.48) * 1.15 + (1 - Math.pow(Math.abs(x) / 2.35, 0.85)) * 1.35);
      }
      brRoofGeo.computeVertexNormals();
      const brRoof = enableShadows(new THREE.Mesh(brRoofGeo, roofTerracottaMat)); brRoof.position.y = 3.95;
      bridgeGroup.add(brRoof);
      [-2.8, 0, 2.8].forEach((lz) => {
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.26, 6, 5), basicMat(0xffd048, { toneMapped: false }));
        l.position.set(0, 3.45 + Math.cos((lz / 4.8) * Math.PI * 0.48) * 0.72, lz); bridgeGroup.add(l);
      });
      [-4.9, 4.9].forEach((ez) => {
        [-1.6, 1.6].forEach((ex) => {
          const el = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 5), basicMat(0xff3b30, { toneMapped: false }));
          el.position.set(ex, 2.95, ez); bridgeGroup.add(el);
        });
      });
      // Raise the arch (peak 3.7) for headroom over both boat lanes
      bridgeGroup.children.forEach((c) => { c.position.y += 1.4 * Math.max(0, Math.cos((c.position.z / 13.4) * Math.PI)); });
      islandRoot.add(bridgeGroup);
      registerAsm(bridgeGroup, 3.4, 1.85, 'rise', 0.0);

      // Wooden Landing Piers (attached inside terrainGroup so island, embankments & piers rise together!)
      const pierGroup = new THREE.Group();
      [[5.8, -1], [22.0, -1], [-22.5, -1], [-1.5, 1]].forEach(([px, side]) => {
        const rz = riverZ(px);
        for (let k = 0; k < 2; k++) {
          const pl = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.18, 0.76), stdMat(0x8c5a32, 0.84)));
          pl.position.set(px, 0.36, rz + side * (RIVER_HALF_W - 0.15 - k * 0.82));
          pierGroup.add(pl);
        }
      });
      terrainGroup.add(pierGroup);

      // =========================================================================
      // REALISTIC HANDCRAFTED VIETNAMESE PEOPLE GENERATOR (45+ LIVING CHARACTERS!)
      // =========================================================================
      const headGeo = new THREE.SphereGeometry(0.24, 7, 6);
      const bodyGeo = new THREE.CylinderGeometry(0.18, 0.28, 0.78, 7);
      const aoDaiSkirtGeo = new THREE.ConeGeometry(0.32, 0.78, 7);
      const armGeo = new THREE.CylinderGeometry(0.06, 0.055, 0.56, 5);
      const legGeo = new THREE.CylinderGeometry(0.075, 0.065, 0.56, 5);
      const nonLaGeo = new THREE.ConeGeometry(0.46, 0.28, 10);
      const skinMat = stdMat(0xf2c6a0, 0.76);
      const hairMat = stdMat(0x1f1916, 0.88);
      const whiteHairMat = stdMat(0xe5e7eb, 0.86);
      const nonLaMat = stdMat(0xe6c88a, 0.82, 0.0, { double: true });
      const pantMat = stdMat(0x1f2937, 0.85);
      const whitePantMat = stdMat(0xf3f4f6, 0.82);

      function buildPerson(opts = {}) {
        const g = new THREE.Group();
        const sc = opts.child ? 0.68 : 1.0;
        const shirtMat = stdMat(opts.color || 0xda251d, 0.68);
        const legM = opts.whitePants ? whitePantMat : pantMat;

        const legL = new THREE.Mesh(legGeo, legM); legL.position.set(-0.1, 0.28, 0);
        const legR = new THREE.Mesh(legGeo, legM); legR.position.set(0.1, 0.28, 0);
        const torso = enableShadows(new THREE.Mesh(bodyGeo, shirtMat)); torso.position.y = 0.92;
        if (opts.aoDai) {
          const skirt = new THREE.Mesh(aoDaiSkirtGeo, shirtMat); skirt.position.y = 0.62; g.add(skirt);
        }
        const armL = new THREE.Mesh(armGeo, shirtMat); armL.position.set(-0.26, 0.95, 0); armL.rotation.z = 0.22;
        const armR = new THREE.Mesh(armGeo, shirtMat); armR.position.set(0.26, 0.95, 0); armR.rotation.z = -0.22;
        const head = new THREE.Mesh(headGeo, skinMat); head.position.y = 1.54;
        const hair = new THREE.Mesh(new THREE.SphereGeometry(0.245, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.58), opts.elder ? whiteHairMat : hairMat);
        hair.position.set(0, 1.58, -0.02);
        g.add(legL, legR, torso, armL, armR, head, hair);

        if (opts.nonLa) {
          const hat = new THREE.Mesh(nonLaGeo, nonLaMat); hat.position.y = 1.84; g.add(hat);
        } else if (opts.khanDong) {
          const turban = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.075, 5, 10), stdMat(opts.turbanHex || 0x1e293b, 0.8));
          turban.rotation.x = Math.PI / 2; turban.position.y = 1.72; g.add(turban);
        }
        if (opts.beard) {
          const bd = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 5), whiteHairMat);
          bd.rotation.x = Math.PI; bd.position.set(0, 1.28, 0.19); g.add(bd);
        }
        if (opts.fan) {
          const fan = new THREE.Mesh(new THREE.CircleGeometry(0.32, 7), stdMat(0xfcd34d, 0.72, 0, { double: true }));
          fan.position.set(0.45, 1.05, 0.22); fan.rotation.y = 0.4; g.add(fan);
        }
        if (opts.balloon) {
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.26, 7, 5), basicMat(opts.balloon, { toneMapped: false }));
          b.position.set(0.34, 2.35, 0);
          const str = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.15, 3), basicMat(0xcccccc));
          str.position.set(0.32, 1.65, 0);
          g.add(b, str);
        }
        if (opts.bag) {
          const bag = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.14), basicMat(0xda251d, { toneMapped: false }));
          bag.position.set(-0.32, 0.62, 0.06); g.add(bag);
        }
        if (opts.liXi) {
          const env = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.04), basicMat(0xda251d, { toneMapped: false }));
          env.position.set(0.28, 0.88, 0.42); g.add(env);
        }
        g.scale.setScalar(sc);
        return { group: g, armL, armR, legL, legR };
      }

      const peopleGroup = new THREE.Group();
      const walkers = [];
      const circleRunners = [];
      const stationaryPeople = [];
      const rowers = [];

      // 6 Joyful Children playing & chasing in circles around Mai tree & plaza (3 holding night sparklers!)
      const kidColors = [0xef4444, 0xf59e0b, 0x06b6d4, 0xec4899, 0x22c55e, 0xa855f7];
      const childSparklers = [];
      for (let i = 0; i < 6; i++) {
        const p = buildPerson({ child: true, aoDai: i % 2 === 0, color: kidColors[i], balloon: i % 2 === 0 ? [0xff3b30, 0xffd60a, 0x38bdf8][i % 3] : null });
        if (i % 2 === 1) {
          const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.52, 4), sharedIronMat);
          stick.position.set(0, -0.34, 0.14); stick.rotation.x = 0.7;
          const spGlow = makeGlowSprite(0xffe08a, 1.45, 0.92); spGlow.position.set(0, -0.52, 0.34); spGlow.visible = false;
          const spCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), basicMat(0xfffbe6, { toneMapped: false }));
          spCore.position.set(0, -0.52, 0.34); spCore.visible = false;
          p.armR.add(stick, spGlow, spCore);
          childSparklers.push({ glow: spGlow, core: spCore, phase: i * 1.9 });
        }
        peopleGroup.add(p.group);
        circleRunners.push({ ...p, cx: MAI_X, cz: MAI_Z, rad: 5.4 + (i % 3) * 0.45, ang: (i / 6) * Math.PI * 2, spd: 0.6, phase: i * 1.4 });
      }

      // 14 Adults & Couples strolling cobblestone boulevards, bridge & flower village!
      const adultColors = [0xb91c1c, 0x0f766e, 0xd97706, 0xbe185d, 0x1d4ed8, 0x15803d, 0xf59e0b, 0x9333ea];
      // Closed walking loops: north boulevard, plaza ring, bridge + south village
      const loop = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
      const loops = [
        loop([[-19, 9], [-4, 10], [16, 12], [16, 14.5], [-4, 14], [-19, 10.5]]),
        loop(Array.from({ length: 10 }, (_, k) => [MAI_X + Math.cos(k * Math.PI / 5) * 7.2, MAI_Z + Math.sin(k * Math.PI / 5) * 7.2])),
        loop([[-7.9, 12.5], [-7.9, 15], [-7.9, 21.6], [-7.9, 28.4], [-8.5, 31.5], [-12, 33], [-15, 34.5], [-9, 35.5], [-6.5, 31.5], [-6.5, 28.4], [-6.5, 21.6], [-6.5, 15], [-6.5, 12.5], [-7.2, 11.5]])
      ];
      function getWalkableY(x, z) {
        const dz = z - BRIDGE_Z;
        if (Math.abs(x - BRIDGE_X) < 1.9 && Math.abs(dz) < 6.7) return Math.sin((dz / 13.4 + 0.5) * Math.PI) * 3.55 + 0.34;
        return groundY(x, z) + 0.16;
      }
      for (let i = 0; i < 14; i++) {
        const p = buildPerson({ aoDai: i % 2 === 0, whitePants: i % 3 === 0, nonLa: i % 3 === 1, khanDong: i % 5 === 0, color: adultColors[i % adultColors.length], bag: i % 4 === 0 });
        peopleGroup.add(p.group);
        const li = i < 5 ? 0 : i < 10 ? 1 : 2;
        const curve = loops[li];
        const pauseBridge = (i === 10 || i === 11);
        walkers.push({ ...p, curve, len: curve.getLength(), t: li < 2 ? (i % 5) / 5 : (i - 10) / 4, pos: new THREE.Vector3(), phase: i * 1.1, pauseBridge });
      }

      // Ông Đồ (elder scholar writing at calligraphy desk)
      const ongDo = buildPerson({ elder: true, aoDai: true, khanDong: true, turbanHex: 0x1e293b, beard: true, color: 0x1f2937, whitePants: true });
      ongDo.group.position.set(HOUSE_X + 4.2, 0.24, HOUSE_Z + 4.55); ongDo.group.rotation.y = 0.0;
      peopleGroup.add(ongDo.group);
      stationaryPeople.push({ ...ongDo, role: 'ongDo', phase: 0 });

      // Cozy Seated Family on low wooden stools (ghế đẩu) warming hands at Bánh Chưng Hearth + curled village dog!
      const stoolGeo = new THREE.BoxGeometry(0.56, 0.34, 0.42);
      const stoolMat = stdMat(0x7c4f2d, 0.85);
      [
        { x: HOUSE_X - 6.05, z: HOUSE_Z + 5.7, ry: 1.48, color: 0x991b1b, aoDai: true, elder: true, khanDong: true },
        { x: HOUSE_X - 5.2, z: HOUSE_Z + 7.25, ry: 2.55, color: 0x7c2d12, aoDai: true, elder: true },
        { x: HOUSE_X - 3.1, z: HOUSE_Z + 6.95, ry: -0.92, color: 0x0f766e, aoDai: false },
        { x: HOUSE_X - 4.3, z: HOUSE_Z + 7.45, ry: 3.1, color: 0xf59e0b, child: true }
      ].forEach((f, fi) => {
        const stool = new THREE.Mesh(stoolGeo, stoolMat);
        stool.position.set(f.x, 0.36, f.z); stool.rotation.y = f.ry;
        peopleGroup.add(stool);
        const p = buildPerson(f);
        const sc = f.child ? 0.68 : 1.0;
        p.group.position.set(f.x, 0.14 - 0.16 * sc, f.z);
        p.group.rotation.y = f.ry;
        p.legL.rotation.x = -1.15; p.legR.rotation.x = -1.15;
        p.legL.position.z = 0.22; p.legR.position.z = 0.22;
        p.armL.rotation.x = -0.92; p.armR.rotation.x = -0.92;
        peopleGroup.add(p.group);
        stationaryPeople.push({ ...p, role: 'seatedWarm', phase: fi * 1.1 });
      });
      // Cute curled-up Vietnamese village dog (cún vàng) wagging its tail beside the hearth
      const dogGroup = new THREE.Group();
      dogGroup.position.set(HOUSE_X - 2.35, 0.28, HOUSE_Z + 5.75);
      dogGroup.rotation.y = -2.1;
      const dogMat = stdMat(0xd49a4a, 0.85);
      const dogBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.72), dogMat); dogBody.position.y = 0.18;
      const dogHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.34), dogMat); dogHead.position.set(0, 0.32, 0.42);
      const dogEarL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 4), stdMat(0xa66f28, 0.85)); dogEarL.position.set(-0.11, 0.5, 0.38);
      const dogEarR = dogEarL.clone(); dogEarR.position.x = 0.11;
      const dogTail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.34, 5), dogMat);
      dogTail.position.set(0, 0.32, -0.38); dogTail.rotation.x = -0.55;
      dogGroup.add(dogBody, dogHead, dogEarL, dogEarR, dogTail);
      peopleGroup.add(dogGroup);

      // Heartwarming Giving Lì Xì vignette under the Mai Vàng tree!
      const lixiElder = buildPerson({ elder: true, aoDai: true, khanDong: true, turbanHex: 0xb91c1c, color: 0x991b1b, whitePants: true, liXi: true });
      lixiElder.group.position.set(MAI_X + 3.85, 0.2, MAI_Z + 2.3);
      lixiElder.group.rotation.y = -0.75;
      peopleGroup.add(lixiElder.group);
      stationaryPeople.push({ ...lixiElder, role: 'giveLixi', phase: 0 });
      const lixiChild = buildPerson({ child: true, aoDai: true, color: 0xf59e0b, whitePants: true });
      lixiChild.group.position.set(MAI_X + 3.05, 0.2, MAI_Z + 3.05);
      lixiChild.group.rotation.y = 2.38;
      peopleGroup.add(lixiChild.group);
      stationaryPeople.push({ ...lixiChild, role: 'receiveLixi', phase: 0.4 });

      // 8 Market Stall Vendors behind their stalls
      stallSpecs.forEach((st, si) => {
        const v = buildPerson({ nonLa: si % 2 === 0, aoDai: si % 3 === 0, color: adultColors[(si + 2) % adultColors.length] });
        const sinR = Math.sin(st.ry), cosR = Math.cos(st.ry);
        v.group.position.set(st.x - sinR * 1.15, 0.14, st.z - cosR * 1.15);
        v.group.rotation.y = st.ry;
        peopleGroup.add(v.group);
        stationaryPeople.push({ ...v, role: 'wave', phase: si * 0.9 });
      });

      // Drummer at Festival Drum + Leaping Ông Địa with palm fan beside Lion Dance!
      const drummer = buildPerson({ color: 0xda251d, khanDong: true, turbanHex: 0xffd24c, whitePants: true });
      drummer.group.position.set(DRUM_X - 1.15, 0.22, DRUM_Z + 0.1); drummer.group.rotation.y = 1.45;
      peopleGroup.add(drummer.group);
      stationaryPeople.push({ ...drummer, role: 'drum', phase: 0 });

      const ongDia = buildPerson({ color: 0xca8a04, fan: true, khanDong: true, turbanHex: 0xda251d, whitePants: true });
      ongDia.group.position.set(LION_X + 1.85, 0.22, LION_Z + 1.45); ongDia.group.rotation.y = -0.9;
      peopleGroup.add(ongDia.group);
      stationaryPeople.push({ ...ongDia, role: 'ongDia', phase: 0.6 });

      islandRoot.add(peopleGroup);
      registerAsm(peopleGroup, 9.4, 1.3, 'pop', 0);

      // Animated Low-Poly Lion Dance Troupe + Red Festival Drum (unobstructed!)
      const lionGroup = new THREE.Group();
      lionGroup.position.set(LION_X, 0.2, LION_Z); lionGroup.rotation.y = 0.52;
      const lionHead = new THREE.Group(); lionHead.position.set(0, 1.65, 1.0);
      const lhCore = enableShadows(new THREE.Mesh(new THREE.DodecahedronGeometry(0.84, 0), stdMat(0xda251d, 0.5)));
      lhCore.scale.set(1.08, 0.96, 1.15);
      const lhHorn = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.62, 6), stdMat(0xffd24c, 0.28, 0.72));
      lhHorn.position.set(0, 0.9, 0.1); lhHorn.rotation.x = 0.24;
      const lhJaw = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.32, 0.84), stdMat(0xf4f1ea, 0.78));
      lhJaw.position.set(0, -0.52, 0.42);
      const lionEyes = [], lionBrows = [];
      [-0.36, 0.36].forEach((ex) => {
        const ew = new THREE.Group(); ew.position.set(ex, 0.2, 0.72);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.2, 7, 5), basicMat(0xffffff, { toneMapped: false }));
        const pup = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), basicMat(0x111111)); pup.position.z = 0.16;
        ew.add(eye, pup);
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.2), stdMat(0xfff5db, 0.8));
        brow.position.set(ex, 0.46, 0.7);
        lionHead.add(ew, brow); lionEyes.push(ew); lionBrows.push(brow);
      });
      lionHead.add(lhCore, lhHorn, lhJaw); lionGroup.add(lionHead);
      const lionSegments = [];
      for (let s = 0; s < 5; s++) {
        const seg = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(1.28 - s * 0.1, 1.0 - s * 0.08, 0.9), stdMat(s % 2 === 0 ? 0xda251d : 0xffbe0b, 0.58)));
        seg.position.set(0, 1.08, -s * 0.84); lionGroup.add(seg); lionSegments.push(seg);
      }
      const lionTail = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.9, 6), stdMat(0xffe066, 0.55));
      lionTail.rotation.x = -Math.PI / 2 - 0.3; lionTail.position.set(0, 1.12, -4.3);
      lionGroup.add(lionTail);
      islandRoot.add(lionGroup);
      registerAsm(lionGroup, 9.6, 1.15, 'pop', 0.2);

      const drumGroup = new THREE.Group();
      drumGroup.position.set(DRUM_X, 0.2, DRUM_Z); drumGroup.rotation.y = 0.88;
      const drumCore = new THREE.Group(); drumCore.position.y = 1.18;
      const dBody = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.98, 12), stdMat(0xc81e1e, 0.5)));
      dBody.rotation.x = Math.PI / 2;
      const dSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.04, 12), stdMat(0xf5e6c8, 0.75));
      dSkin.rotation.x = Math.PI / 2;
      drumCore.add(dBody, dSkin);
      const st1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.4, 0.18), sharedTimberMat); st1.position.set(-0.46, 0.6, 0); st1.rotation.z = -0.35;
      const st2 = st1.clone(); st2.position.x = 0.46; st2.rotation.z = 0.35;
      drumGroup.add(drumCore, st1, st2);
      islandRoot.add(drumGroup);
      registerAsm(drumGroup, 9.7, 1.05, 'pop', 0.2);

      // ACTIVE FLOWER BOATS (Hero Boat + 5 Continuously Gliding Sampans with Wakes & Oarsmen!)
      const cMatMumY = new THREE.MeshStandardMaterial({ map: mumTex, color: 0xffd700, roughness: 0.62 });
      const cMatMumO = new THREE.MeshStandardMaterial({ map: mumTex, color: 0xe84800, roughness: 0.62 });
      const wakeMat = basicMat(0xe8fffd, { op: 0.56, depthWrite: false, toneMapped: false });

      function buildFlowerBoat(isHero) {
        const bg = new THREE.Group();
        const L = isHero ? 9.8 : 5.8, W = isHero ? 3.6 : 2.1, hullH = isHero ? 1.18 : 0.82;
        const woodMat = stdMat(0x5a351e, 0.78), trimMat = stdMat(0xb82424, 0.56), goldMat = stdMat(0xeab308, 0.42, 0.45);
        const hull = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(L, hullH, W), woodMat)); hull.position.y = 0.28;
        const gunwale = new THREE.Mesh(new THREE.BoxGeometry(L + 0.18, 0.15, W + 0.18), trimMat); gunwale.position.y = hullH * 0.5 + 0.26;
        const prow = enableShadows(new THREE.Mesh(new THREE.ConeGeometry(W * 0.58, L * 0.24, 6), woodMat));
        prow.rotation.z = -Math.PI / 2 - 0.24; prow.position.set(L * 0.56, 0.64, 0);
        const stern = enableShadows(new THREE.Mesh(new THREE.ConeGeometry(W * 0.54, L * 0.22, 6), woodMat));
        stern.rotation.z = Math.PI / 2 + 0.24; stern.position.set(-L * 0.55, 0.6, 0);
        bg.add(hull, gunwale, prow, stern);

        // Trailing animated white V-wake behind boat
        const wakeL = new THREE.Mesh(new THREE.PlaneGeometry(isHero ? 5.6 : 3.8, 0.36), wakeMat);
        wakeL.rotation.x = -Math.PI / 2; wakeL.rotation.z = 0.22; wakeL.position.set(-L * 0.72, 0.08, -W * 0.45);
        const wakeR = new THREE.Mesh(new THREE.PlaneGeometry(isHero ? 5.6 : 3.8, 0.36), wakeMat);
        wakeR.rotation.x = -Math.PI / 2; wakeR.rotation.z = -0.22; wakeR.position.set(-L * 0.72, 0.08, W * 0.45);
        bg.add(wakeL, wakeR);

        // Seated Boat Rower wearing Nón Lá with animated wooden oar!
        const rwr = buildPerson({ nonLa: true, color: isHero ? 0xb91c1c : adultColors[Math.floor(rand() * adultColors.length)], whitePants: true });
        rwr.group.scale.setScalar(isHero ? 0.96 : 0.84);
        rwr.group.position.set(-L * 0.34, 0.48, 0); rwr.group.rotation.y = Math.PI / 2;
        const oar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, isHero ? 3.2 : 2.3), stdMat(0x8c5a32, 0.8));
        oar.position.set(-L * 0.34, 0.85, W * 0.55);
        bg.add(rwr.group, oar);
        rowers.push({ person: rwr, oar, phase: rand() * Math.PI * 2 });

        // Flower cargo
        const flowerGeo = new THREE.CylinderGeometry(isHero ? 0.65 : 0.42, isHero ? 0.45 : 0.32, 0.56, 8);
        const cargoX = isHero ? [-1.6, -0.5, 0.6, 1.7, 2.8, 3.8] : [-0.4, 0.65, 1.7];
        cargoX.forEach((cx, ci) => {
          [-1, 1].forEach((sz, si) => {
            const z = isHero ? sz * 0.78 : sz * 0.38;
            const fl = new THREE.Mesh(flowerGeo, (ci + si) % 2 === 0 ? cMatMumY : cMatMumO);
            fl.position.set(cx, hullH * 0.5 + 0.5, z); bg.add(fl);
          });
        });

        if (isHero) {
          [[4.2, 1.0, -0.35], [4.1, 1.0, 0.4], [-2.5, 1.02, 0.5]].forEach(([mx, my, mz]) => {
            const wm = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 6), melonMat); wm.position.set(mx, my, mz); bg.add(wm);
          });
          const pPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.2, 5), goldMat); pPole.position.set(L * 0.56, 1.7, 0);
          const pLant = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 5), basicMat(0xff3b30, { toneMapped: false }));
          pLant.scale.set(0.95, 1.25, 0.95); pLant.position.set(L * 0.56, 2.75, 0);
          const pHalo = makeGlowSprite(0xff523b, 2.4, 0.7); pHalo.position.copy(pLant.position);
          bg.add(pPole, pLant, pHalo);

          // Refined, tasteful top-down visible "Thanh Tiền" nameplate (3.3 x 0.8)
          const sigWrap = new THREE.Group();
          sigWrap.position.set(0.6, 1.95, 0.15);
          [-1.15, 1.15].forEach((sx) => {
            const st = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.38, 6), goldMat);
            st.position.set(sx, -0.62, -0.05); sigWrap.add(st);
          });
          const backing = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.88, 0.09), stdMat(0x5c361e, 0.62, 0.1));
          backing.rotation.x = -0.62;
          const sigFace = new THREE.Mesh(new THREE.PlaneGeometry(3.26, 0.78), new THREE.MeshBasicMaterial({
            map: createBoatSignatureTexture(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false
          }));
          sigFace.position.z = 0.052; backing.add(sigFace); sigWrap.add(backing);
          sigWrap.visible = false; bg.add(sigWrap);
          return { group: bg, sigWrap, wakeL, wakeR };
        }
        return { group: bg, sigWrap: null, wakeL, wakeR };
      }

      const heroBoatObj = buildFlowerBoat(true);
      const heroBoat = heroBoatObj.group;
      heroBoat.position.set(HERO_BOAT_BASE_X, 0.06, riverZ(HERO_BOAT_BASE_X));
      islandRoot.add(heroBoat);
      registerAsm(heroBoat, 4.6, 1.65, 'pop', 0.06);

      // 2-lane collision-free merchant sampans (Hero Boat occupies zOff [-5.25, -1.65] at x=7.5)
      const activeBoats = [[-30, 1, -0.35, 0.84], [14, 1, -0.35, 0.8], [-8, -1, 2.85, 0.82], [36, -1, 2.85, 0.78]]
        .map(([x, dir, zOff, sc]) => ({ obj: buildFlowerBoat(false), x, dir, zOff, sc, spd: 2.35 }));
      activeBoats.forEach((b, idx) => {
        b.obj.group.scale.setScalar(b.sc);
        b.obj.group.position.set(b.x, 0.04, riverZ(b.x) + b.zOff);
        islandRoot.add(b.obj.group);
        registerAsm(b.obj.group, 4.8 + idx * 0.2, 1.45, 'pop', 0.04);
      });

      // =========================================================================
      // ORGANIZED, REALISTIC FLOWER VILLAGE (LÀNG HOA SA ĐÉC — NO RANDOM BLOBS!)
      // =========================================================================
      // Build raised wooden garden bed frames in neat rows on the South Peninsula & outer East/West hills
      const bedGroup = new THREE.Group();
      const bedFrameMat = stdMat(0x7c5333, 0.86);
      const bedSoilMat = stdMat(0x523929, 0.96);
      const mumPotSpots = [];
      const marigoldSpots = [];
      const kumquatSpots = [];

      function groundY(x, z) {
        const ang = Math.atan2(z, x);
        const maxR = islandMaxR(ang);
        const r = Math.hypot(x, z);
        let y = Math.sin(x * 0.08) * Math.cos(z * 0.09) * 0.22;
        if (r > 32.5 && r < maxR - 1.2 && Math.abs(z - riverZ(x)) > RIVER_HALF_W + 2.0) {
          y += 0.72 * clamp((r - 32.5) / 8.0, 0, 1);
        }
        return y;
      }

      function addGardenBed(cx, cz, len, wid, ry, flowerKind) {
        const gy = groundY(cx, cz);
        const bg = new THREE.Group(); bg.position.set(cx, gy, cz); bg.rotation.y = ry;
        const fr = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(len, 0.56, wid), bedFrameMat)); fr.position.y = 0.26;
        const soil = new THREE.Mesh(new THREE.BoxGeometry(len - 0.34, 0.6, wid - 0.34), bedSoilMat); soil.position.y = 0.27;
        // Split-bamboo edging posts along bed corners & midpoint for authentic Sa Đéc craft
        const bRailMat = stdMat(0xb08a4a, 0.84);
        const rFront = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, len + 0.12, 5), bRailMat);
        rFront.rotation.z = Math.PI / 2; rFront.position.set(0, 0.62, wid * 0.5);
        const rBack = rFront.clone(); rBack.position.z = -wid * 0.5;
        bg.add(fr, soil, rFront, rBack); bedGroup.add(bg);
        const cosR = Math.cos(ry), sinR = Math.sin(ry);
        // Much denser blanket of blooms so zero bare soil patches show through!
        const cols = Math.max(4, Math.floor((len - 0.5) / 1.24));
        const rows = Math.max(2, Math.floor((wid - 0.4) / 1.18));
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const lx = ((c + 0.5) / cols - 0.5) * (len - 0.72) + randRange(-0.1, 0.1);
          const lz = ((r + 0.5) / rows - 0.5) * (wid - 0.62) + randRange(-0.08, 0.08);
          const wx = cx + lx * cosR + lz * sinR;
          const wz = cz - lx * sinR + lz * cosR;
          const by = gy + 0.56;
          if (flowerKind === 'marigold') marigoldSpots.push({ x: wx, y: by, z: wz, sc: randRange(1.0, 1.32) });
          else mumPotSpots.push({ x: wx, y: by, z: wz, kind: flowerKind, sc: randRange(0.95, 1.22) });
        }
      }

      // South Peninsula lush Sa Đéc Flower Village terraced beds + ruby cockscomb (hoa mào gà)!
      [
        [-22, 34.5, 9.8, 3.3, -0.18, 'gold'], [-20.5, 39.2, 9.2, 3.3, -0.16, 'marigold'],
        [-10, 35.8, 9.4, 3.3, -0.06, 'orange'], [-9.5, 40.6, 8.8, 3.3, -0.04, 'cockscomb'],
        [2.5, 37.8, 9.8, 3.3, 0.04, 'marigold'], [3.0, 42.6, 8.8, 3.3, 0.06, 'gold'],
        [15.0, 36.2, 9.6, 3.3, 0.16, 'cockscomb'], [14.2, 41.0, 8.8, 3.3, 0.18, 'marigold'],
        [24.8, 37.8, 8.2, 3.2, 0.24, 'gold'], [-30.0, 30.8, 8.2, 3.2, -0.34, 'orange'],
        // West, North & East Hillside Flower Terraces
        [-38.2, 4.0, 9.2, 3.3, 1.48, 'gold'], [-38.8, -6.5, 9.2, 3.3, 1.68, 'cockscomb'],
        [-34.2, -17.5, 9.2, 3.3, 2.02, 'orange'], [-26.2, -28.0, 9.0, 3.3, 2.38, 'gold'],
        [-12.8, -36.8, 9.6, 3.3, 0.34, 'marigold'], [0.0, -39.0, 10.0, 3.4, 0.0, 'cockscomb'],
        [13.0, -36.8, 9.6, 3.3, -0.34, 'orange'], [25.6, -29.0, 9.0, 3.3, -0.68, 'marigold'],
        [37.4, -14.8, 9.2, 3.3, -1.16, 'gold'], [39.6, -3.5, 9.2, 3.3, -1.52, 'orange'],
        [37.8, 7.5, 9.0, 3.3, -1.82, 'cockscomb']
      ].forEach((b) => addGardenBed(...b));
      // Stepping-stone garden path curving through the South Flower Village
      const paverMat = stdMat(0xc4b8a1, 0.9);
      for (let i = 0; i < 16; i++) {
        const px = -26 + i * 3.35, pz = 32.8 + Math.sin(i * 0.45) * 1.1;
        if (Math.abs(pz - riverZ(px)) < RIVER_HALF_W + 1.5) continue;
        const pv = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.12, 7), paverMat);
        pv.position.set(px, groundY(px, pz) + 0.06, pz); bedGroup.add(pv);
      }
      // 2 Festive Bamboo Welcome Arches framing the Flower Village lanes
      const archBambooMat = stdMat(0x7c9a45, 0.78);
      [[-7.2, 31.4, 0], [20.2, 38.6, 0.22]].forEach(([ax, az, ry]) => {
        const ag = new THREE.Group(); ag.position.set(ax, groundY(ax, az), az); ag.rotation.y = ry;
        const ac = new THREE.CatmullRomCurve3([new THREE.Vector3(-2.6, 0, 0), new THREE.Vector3(-2.2, 3.8, 0), new THREE.Vector3(0, 4.7, 0), new THREE.Vector3(2.2, 3.8, 0), new THREE.Vector3(2.6, 0, 0)]);
        ag.add(enableShadows(new THREE.Mesh(new THREE.TubeGeometry(ac, 14, 0.14, 6, false), archBambooMat)));
        [-1.3, 0, 1.3].forEach((lx, li) => {
          const al = new THREE.Mesh(new THREE.SphereGeometry(0.26, 6, 5), basicMat(li === 1 ? 0xffd02b : 0xff2f2f, { toneMapped: false }));
          al.position.set(lx, li === 1 ? 4.25 : 3.9, 0); ag.add(al);
        });
        for (let b = 0; b < 10; b++) {
          const pt = ac.getPoint(0.15 + (b / 9) * 0.7);
          const fl = new THREE.Mesh(createCrossedFlowerGeo(0.75), b % 2 === 0 ? maiFlowerMat : daoFlowerMat);
          fl.position.set(pt.x, pt.y + 0.22, randRange(-0.22, 0.22)); ag.add(fl);
        }
        bedGroup.add(ag);
      });
      // Stacked terracotta flower pots & rustic watering cans
      const wCanMat = stdMat(0x5b7c8f, 0.45, 0.55), tPotMat = stdMat(0xb2432e, 0.78);
      [[-15.2, 35.2], [8.8, 39.2], [-33.5, 2.0]].forEach(([px, pz]) => {
        const pg = new THREE.Group(); pg.position.set(px, groundY(px, pz) + 0.04, pz);
        for (let s = 0; s < 3; s++) {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.34, 7), tPotMat);
          p.position.set(s === 2 ? 0.18 : s * 0.48, s === 2 ? 0.5 : 0.17, 0); pg.add(p);
        }
        const can = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.36, 7), wCanMat);
        can.position.set(-0.52, 0.18, 0.28);
        const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.38, 5), wCanMat);
        spout.position.set(-0.28, 0.24, 0.36); spout.rotation.z = -1.0;
        pg.add(can, spout); bedGroup.add(pg);
      });
      islandRoot.add(bedGroup);
      registerAsm(bedGroup, 2.6, 1.75, 'rise', 0);

      // Lush Outer-Lawn Ornamental Flowering Shrubs filling North/West/East green belt!
      const shrubSpots = [];
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        const r = i % 2 === 0 ? randRange(31.5, 36.2) : randRange(41.5, 46.8);
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (Math.abs(z - riverZ(x)) < RIVER_HALF_W + 2.8) continue;
        if (Math.hypot(x - 33.5, z - (-24.5)) < 5.5) continue;
        if (Math.hypot(x - 32.8, z - 15.8) < 5.5) continue;
        if (Math.hypot(x - FLAG_X, z - FLAG_Z) < 6.8) continue;
        shrubSpots.push({ x, z, y: groundY(x, z), sc: randRange(0.75, 1.35), kind: i % 3 });
      }
      const shrubFoliage = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.95, 1), stdMat(0xffffff, 0.84), shrubSpots.length);
      const shrubBlossom = new THREE.InstancedMesh(createCrossedFlowerGeo(0.85), maiFlowerMat, shrubSpots.length);
      const shrubFItems = [], shrubBItems = [];
      shrubSpots.forEach((sp, i) => {
        const dly = waveDelay(sp.x, sp.z, 3.1, 2.4);
        shrubFItems.push({ x: sp.x, y: sp.y + 0.42 * sp.sc, z: sp.z, rx: 0, ry: rand() * 3, rz: 0, sx: sp.sc * 1.18, sy: sp.sc * 0.62, sz: sp.sc * 1.18, delay: dly, dur: 0.72 });
        shrubBItems.push({ x: sp.x, y: sp.y + 0.86 * sp.sc, z: sp.z, rx: randRange(-0.3, 0.3), ry: rand() * 6, rz: 0, sx: sp.sc * 0.85, sy: sp.sc * 0.85, sz: sp.sc * 0.85, delay: dly + 0.12, dur: 0.65 });
        tmpColor.setHex(sp.kind === 0 ? 0x3b7d34 : (sp.kind === 1 ? 0x4b8f3b : 0x2e6c2b));
        shrubFoliage.setColorAt(i, tmpColor);
      });
      if (shrubFoliage.instanceColor) shrubFoliage.instanceColor.needsUpdate = true;
      islandRoot.add(shrubFoliage, shrubBlossom);
      gpuBloom(shrubFoliage, shrubFItems); gpuBloom(shrubBlossom, shrubBItems);

      // 3 Sa Đéc Flower Village Farmers (áo bà ba & nón lá) tending/watering beds!
      [[-15.8, 36.2, -15.2, 35.0, 0x5c3d2e], [8.5, 38.0, 10.5, 37.5, 0x1e3a5f], [-35.5, -1.5, -38.2, -3.0, 0x15803d]].forEach(([fx, fz, tx, tz, col], fi) => {
        const fm = buildPerson({ nonLa: true, color: col });
        fm.group.position.set(fx, groundY(fx, fz) + 0.12, fz);
        fm.group.rotation.y = Math.atan2(tx - fx, tz - fz);
        const can = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.24, 6), wCanMat);
        can.position.set(0.0, -0.34, 0.16); fm.armR.add(can);
        peopleGroup.add(fm.group);
        stationaryPeople.push({ ...fm, role: 'water', phase: fi * 1.4 });
      });

      // Mini Riverside Ancestral Shrine (Miếu Cổ) on NE grassy hill with curling incense smoke!
      const shrineGroup = new THREE.Group();
      shrineGroup.position.set(33.5, groundY(33.5, -24.5), -24.5);
      shrineGroup.rotation.y = -0.68;
      const shBase = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.68, 4.2), stdMat(0xa89f8e, 0.9))); shBase.position.y = 0.34;
      const shStep = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.36, 0.9), stdMat(0xb8afa0, 0.9)); shStep.position.set(0, 0.18, 2.35);
      const shBody = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.55, 2.9), stdMat(0xe8c36e, 0.84))); shBody.position.set(0, 1.92, -0.2);
      const shDoor = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.75, 0.14), stdMat(0x8b1e1b, 0.68)); shDoor.position.set(0, 1.54, 1.28);
      const shGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.15), basicMat(0xffbe55, { toneMapped: false })); shGlow.position.set(0, 1.62, 1.36);
      [[-1.6, 1.5], [1.6, 1.5]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.6, 7), stdMat(0xb91c1c, 0.66)); p.position.set(px, 1.95, pz); shrineGroup.add(p);
      });
      const shRoof = makeCurvedRoof(4.8, 4.2, 1.55, roofJadeMat, 10, 6, 0.56); shRoof.position.set(0, 3.65, 0);
      const shUrn = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.42, 8), stdMat(0x7c5a2e, 0.48, 0.6)); shUrn.position.set(0, 0.88, 1.72);
      const incenseSmoke = makeGlowSprite(0xebe8df, 1.9, 0.35); incenseSmoke.position.set(0, 1.9, 1.72);
      incenseSmoke.material.blending = THREE.NormalBlending;
      shrineGroup.add(shBase, shStep, shBody, shDoor, shGlow, shRoof, shUrn, incenseSmoke);
      islandRoot.add(shrineGroup);
      registerAsm(shrineGroup, 3.7, 1.7, 'rise', 0);

      // East Promenade Tea & Bánh Chưng Gathering Spot overlooking the river & flower boats!
      const teaSpot = new THREE.Group();
      teaSpot.position.set(32.8, groundY(32.8, 15.8), 15.8);
      teaSpot.rotation.y = -0.35;
      const deck = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 4.6), stdMat(0x8c5a32, 0.86))); deck.position.y = 0.11;
      [[-2.5, -2.0], [2.5, -2.0], [-2.5, 2.0], [2.5, 2.0]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.2, 6), sharedTimberMat); post.position.set(px, 1.68, pz); teaSpot.add(post);
      });
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.14, 4.8), stdMat(0xd4b483, 0.88)); canopy.position.y = 3.28;
      [-1.4, 0, 1.4].forEach((lx) => {
        const lt = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 5), basicMat(lx === 0 ? 0xffd02b : 0xff3b30, { toneMapped: false }));
        lt.position.set(lx, 2.86, 1.9); teaSpot.add(lt);
      });
      const tTbl = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.62, 1.25), stdMat(0x6e4226, 0.8))); tTbl.position.y = 0.52;
      const tPot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 5), stdMat(0xf3f4f6, 0.32, 0.1)); tPot.position.set(-0.2, 0.96, 0);
      const tBanh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.45), stdMat(0x3f8f3b, 0.78)); tBanh.position.set(0.45, 0.9, 0.12);
      teaSpot.add(deck, canopy, tTbl, tPot, tBanh);
      islandRoot.add(teaSpot);
      registerAsm(teaSpot, 4.1, 1.5, 'rise', 0);
      // 3 seated villagers enjoying spring tea & chatting overlooking the river!
      [[-1.25, 0, 1.55, 0xbe185d], [1.25, 0, -1.55, 0x0f766e], [0, -1.15, 0, 0xd97706]].forEach(([ox, oz, ry, col], ti) => {
        const wx = 32.8 + ox * Math.cos(-0.35) + oz * Math.sin(-0.35);
        const wz = 15.8 - ox * Math.sin(-0.35) + oz * Math.cos(-0.35);
        const st = new THREE.Mesh(stoolGeo, stoolMat); st.position.set(wx, groundY(wx, wz) + 0.36, wz); st.rotation.y = ry - 0.35; peopleGroup.add(st);
        const pv = buildPerson({ aoDai: ti === 0, elder: ti === 2, color: col });
        pv.group.position.set(wx, groundY(wx, wz) + 0.08, wz); pv.group.rotation.y = ry - 0.35;
        pv.legL.rotation.x = -1.15; pv.legR.rotation.x = -1.15; pv.legL.position.z = 0.22; pv.legR.position.z = 0.22;
        pv.armL.rotation.x = -0.82; pv.armR.rotation.x = -0.82;
        peopleGroup.add(pv.group);
        stationaryPeople.push({ ...pv, role: 'seatedWarm', phase: ti * 1.5 });
      });

      // Potted Cúc mâm xôi (Gold, Orange & Ruby Cockscomb) & Vạn thọ (GPU-bloomed for silky 60 FPS assembly!)
      const potBaseGeo = new THREE.CylinderGeometry(0.46, 0.34, 0.42, 7);
      const leafCollarGeo = new THREE.CylinderGeometry(0.72, 0.56, 0.26, 8);
      const mumHeadGeo = new THREE.CylinderGeometry(0.68, 0.78, 0.38, 9);
      const gardenPotMesh = new THREE.InstancedMesh(potBaseGeo, stdMat(0xb2432e, 0.78), mumPotSpots.length);
      const leafMesh = new THREE.InstancedMesh(leafCollarGeo, stdMat(0x2f6b29, 0.82), mumPotSpots.length);
      const mumHeadMesh = new THREE.InstancedMesh(mumHeadGeo, new THREE.MeshStandardMaterial({ map: mumTex, color: 0xffffff, roughness: 0.62, flatShading: true }), mumPotSpots.length);
      const potItems = [], leafItems = [], headItems = [];
      mumPotSpots.forEach((mp, i) => {
        const dly = waveDelay(mp.x, mp.z, 3.0, 2.8);
        potItems.push({ x: mp.x, y: mp.y + 0.21, z: mp.z, rx: 0, ry: rand() * 3, rz: 0, sx: mp.sc, sy: 1, sz: mp.sc, delay: dly, dur: 0.72 });
        leafItems.push({ x: mp.x, y: mp.y + 0.48, z: mp.z, rx: 0, ry: rand() * 3, rz: 0, sx: mp.sc, sy: 1, sz: mp.sc, delay: dly + 0.08, dur: 0.72 });
        headItems.push({ x: mp.x, y: mp.y + 0.72, z: mp.z, rx: 0, ry: rand() * 3, rz: 0, sx: mp.sc, sy: 1, sz: mp.sc, delay: dly + 0.16, dur: 0.72 });
        tmpColor.setHex(mp.kind === 'orange' ? 0xe84800 : (mp.kind === 'cockscomb' ? 0xe11d6b : 0xffd700));
        mumHeadMesh.setColorAt(i, tmpColor);
      });
      if (mumHeadMesh.instanceColor) mumHeadMesh.instanceColor.needsUpdate = true;
      islandRoot.add(gardenPotMesh, leafMesh, mumHeadMesh);
      gpuBloom(gardenPotMesh, potItems); gpuBloom(leafMesh, leafItems); gpuBloom(mumHeadMesh, headItems);

      // REAL Stalked Marigolds / Sunflowers (GPU-bloomed!)
      const stemMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.06, 0.95, 5), stdMat(0x3a7d34, 0.8), marigoldSpots.length);
      const mgHeadMesh = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(1.28, 1.28),
        new THREE.MeshBasicMaterial({ map: marigoldTex, alphaTest: 0.4, side: THREE.DoubleSide, toneMapped: false }),
        marigoldSpots.length
      );
      const stemItems = [], mgHeadItems = [];
      marigoldSpots.forEach((mp) => {
        const dly = waveDelay(mp.x, mp.z, 3.2, 2.8);
        stemItems.push({ x: mp.x, y: mp.y + 0.48 * mp.sc, z: mp.z, rx: 0, ry: rand() * 3, rz: 0, sx: 1, sy: mp.sc, sz: 1, delay: dly, dur: 0.72 });
        mgHeadItems.push({ x: mp.x, y: mp.y + 0.96 * mp.sc + 0.04, z: mp.z, rx: -Math.PI / 2 + randRange(-0.22, 0.22), ry: rand() * 6, rz: 0, sx: mp.sc, sy: mp.sc, sz: 1, delay: dly + 0.14, dur: 0.72 });
      });
      islandRoot.add(stemMesh, mgHeadMesh);
      gpuBloom(stemMesh, stemItems); gpuBloom(mgHeadMesh, mgHeadItems);

      // Potted Cây Quất (GPU-bloomed!)
      for (let i = 0; i < 42; i++) {
        const a = (i / 42) * Math.PI * 2;
        const r = i % 2 === 0 ? 15.8 : 42.5;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (Math.abs(z - riverZ(x)) < RIVER_HALF_W + 2.5) continue;
        if (Math.hypot(x - HOUSE_X, z - HOUSE_Z) < 10.2) continue;
        if (Math.hypot(x - FLAG_X, z - FLAG_Z) < 7.6) continue;
        if (Math.hypot(x - GATE_X, z - GATE_Z) < 6.8) continue;
        if (Math.hypot(x - POND_X, z - POND_Z) < 5.0) continue;
        if (Math.hypot(x - 33.5, z - (-24.5)) < 5.5) continue;
        kumquatSpots.push({ x, z, sc: randRange(0.9, 1.28) });
      }
      const kPotMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.36, 0.62, 7), stdMat(0xb2432e, 0.78), kumquatSpots.length);
      const kCrownMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.84, 2.2, 8), stdMat(0x2e6f30, 0.76), kumquatSpots.length);
      const kFruitMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 5, 4), basicMat(0xff8400, { toneMapped: false }), kumquatSpots.length * 5);
      const kPotItems = [], kCrownItems = [], kFruitItems = [];
      kumquatSpots.forEach((kp, i) => {
        const gy = groundY(kp.x, kp.z);
        const dly = waveDelay(kp.x, kp.z, 3.3, 2.8);
        kPotItems.push({ x: kp.x, y: gy + 0.31 * kp.sc, z: kp.z, rx: 0, ry: rand() * 3, rz: 0, sx: kp.sc, sy: kp.sc, sz: kp.sc, delay: dly, dur: 0.78 });
        kCrownItems.push({ x: kp.x, y: gy + 1.58 * kp.sc, z: kp.z, rx: 0, ry: rand() * 3, rz: 0, sx: kp.sc, sy: kp.sc, sz: kp.sc, delay: dly + 0.1, dur: 0.78 });
        for (let f = 0; f < 5; f++) {
          const fa = (f / 5) * Math.PI * 2 + i * 0.5, fh = randRange(0.95, 2.0) * kp.sc, fr = lerp(0.68, 0.25, (fh - 0.9 * kp.sc) / (1.35 * kp.sc)) * kp.sc;
          kFruitItems.push({ x: kp.x + Math.cos(fa) * fr, y: gy + fh, z: kp.z + Math.sin(fa) * fr, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1, delay: dly + 0.2, dur: 0.62 });
        }
      });
      islandRoot.add(kPotMesh, kCrownMesh, kFruitMesh);
      gpuBloom(kPotMesh, kPotItems); gpuBloom(kCrownMesh, kCrownItems); gpuBloom(kFruitMesh, kFruitItems);

      // Graceful Multi-Stem Weeping Willows (Liễu rủ) with swaying alpha-cutout leaf curtains!
      const willowGroup = new THREE.Group();
      const willowDrapes = [];
      const willowBark = stdMat(0x523726, 0.9);
      const willowCurtainMat = new THREE.MeshBasicMaterial({ map: willowCurtainTex, alphaTest: 0.28, side: THREE.DoubleSide });
      const willowPlaneGeo = new THREE.PlaneGeometry(2.7, 5.2);
      willowPlaneGeo.translate(0, -2.6, 0);
      [
        [-32, -1], [-18, -1], [29, -1], [39, -1], [-36, 1], [34, 1]
      ].forEach(([wx, side], wi) => {
        const wz = riverZ(wx) + side * (RIVER_HALF_W + 2.8);
        const wg = new THREE.Group(); wg.position.set(wx, Math.max(0.08, groundY(wx, wz)), wz);
        const tc = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 3.8, -side * 1.1), new THREE.Vector3(0, 6.4, -side * 2.9)]);
        wg.add(enableShadows(new THREE.Mesh(new THREE.TubeGeometry(tc, 10, 0.34, 6, false), willowBark)));
        // 3 graceful arching secondary limbs splitting over the riverbank
        for (let b = 0; b < 3; b++) {
          const ba = (b - 1) * 0.92;
          const tip = new THREE.Vector3(Math.sin(ba) * 2.6, 6.1 + (b === 1 ? 0.8 : 0), -side * (2.9 + Math.cos(ba) * 1.9));
          const bc = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 4.9, -side * 1.9), new THREE.Vector3(Math.sin(ba) * 1.4, 6.7, -side * 2.8), tip]);
          wg.add(new THREE.Mesh(new THREE.TubeGeometry(bc, 7, 0.14, 5, false), willowBark));
          // Crossed alpha-cutout hanging willow leaf curtains swaying from each limb
          for (let c = 0; c < 2; c++) {
            const p = bc.getPoint(0.6 + c * 0.36);
            const pivot = new THREE.Group(); pivot.position.copy(p);
            const c1 = new THREE.Mesh(willowPlaneGeo, willowCurtainMat);
            const c2 = new THREE.Mesh(willowPlaneGeo, willowCurtainMat); c2.rotation.y = Math.PI * 0.5;
            pivot.add(c1, c2);
            const sc = randRange(0.78, 1.08); pivot.scale.set(sc, sc * randRange(0.92, 1.18), sc);
            wg.add(pivot);
            willowDrapes.push({ p: pivot, phase: wi * 1.4 + b * 0.9 + c * 0.6 });
          }
        }
        willowGroup.add(wg);
      });
      islandRoot.add(willowGroup);
      registerAsm(willowGroup, 4.4, 1.8, 'growY', 0.0);

      // Feathery Curved Bamboo Groves (crossed alpha-cutout bambooLeafTex sprays — ZERO solid cones!)
      const bSpots = [];
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2 + 0.08;
        const r = islandMaxR(a) - 3.6;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (Math.abs(z - riverZ(x)) < RIVER_HALF_W + 2.8) continue;
        bSpots.push({ x, z, hSc: randRange(0.82, 1.38) });
      }
      function createBambooSprayGeo(size) {
        const g = new THREE.BufferGeometry();
        const hs = size * 0.5;
        const pos = [], uvs = [], idx = [];
        [0, Math.PI / 3, (2 * Math.PI) / 3].forEach((ry, k) => {
          const c = Math.cos(ry), s = Math.sin(ry), o = k * 4;
          pos.push(-hs * c, 0, -hs * s, hs * c, 0, hs * s, -hs * c, size, -hs * s, hs * c, size, hs * s);
          uvs.push(0, 0, 1, 0, 0, 1, 1, 1);
          idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
        });
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        g.setIndex(idx); g.computeVertexNormals(); return g;
      }
      const bCulmGeo = new THREE.CylinderGeometry(0.08, 0.14, 7.6, 5);
      const bCulmMesh = new THREE.InstancedMesh(bCulmGeo, stdMat(0x5a9e48, 0.7), bSpots.length * 4);
      const bLeafMat = new THREE.MeshBasicMaterial({ map: bambooLeafTex, alphaTest: 0.34, side: THREE.DoubleSide });
      const bLeafMesh = new THREE.InstancedMesh(createBambooSprayGeo(3.6), bLeafMat, bSpots.length * 8);
      const bCulmItems = [], bLeafItems = [];
      bSpots.forEach((bp) => {
        const dly = waveDelay(bp.x, bp.z, 3.6, 2.6);
        for (let k = 0; k < 4; k++) {
          const ox = bp.x + randRange(-1.45, 1.45), oz = bp.z + randRange(-1.45, 1.45), hs = bp.hSc * randRange(0.72, 1.24);
          const rx = randRange(-0.14, 0.14), rz = randRange(-0.14, 0.14);
          const topX = ox + Math.sin(rz) * 6.8 * hs, topZ = oz - Math.sin(rx) * 6.8 * hs;
          bCulmItems.push({ x: ox, y: 3.55 * hs, z: oz, rx, ry: rand() * 3, rz, sx: 1, sy: hs, sz: 1, delay: dly, dur: 0.95 });
          bLeafItems.push({ x: topX, y: 5.1 * hs, z: topZ, rx: randRange(-0.25, 0.25), ry: rand() * 6, rz: randRange(-0.25, 0.25), sx: 0.85, sy: 0.82, sz: 0.85, delay: dly + 0.1, dur: 0.88 });
          bLeafItems.push({ x: topX, y: 6.45 * hs, z: topZ, rx: randRange(-0.2, 0.2), ry: rand() * 6, rz: randRange(-0.2, 0.2), sx: 1.05, sy: 1.0, sz: 1.05, delay: dly + 0.16, dur: 0.88 });
        }
      });
      islandRoot.add(bCulmMesh, bLeafMesh);
      gpuBloom(bCulmMesh, bCulmItems); gpuBloom(bLeafMesh, bLeafItems);

      // Bougainvillea Floral Pergolas (real alphaTest crossed blossom sprays!)
      const trellisGroup = new THREE.Group();
      const bougMat = new THREE.MeshBasicMaterial({ map: bougBlossomTex, alphaTest: 0.4, side: THREE.DoubleSide, toneMapped: false });
      const bougGeo = createCrossedFlowerGeo(1.15);
      [[-14.5, 33.4, -0.15], [-3.2, 34.4, 0.02], [9.5, 34.6, 0.12], [20.8, 37.0, 0.22]].forEach(([tx, tz, ry]) => {
        const tg = new THREE.Group(); tg.position.set(tx, 0.18, tz); tg.rotation.y = ry;
        [-2.2, 2.2].forEach((px) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.4, 0.18), sharedTimberMat); p.position.set(px, 1.7, 0); tg.add(p); });
        const top = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.18, 1.05), sharedTimberMat); top.position.y = 3.4; tg.add(top);
        for (let f = 0; f < 16; f++) {
          const fl = new THREE.Mesh(bougGeo, bougMat);
          fl.position.set(randRange(-2.3, 2.3), randRange(3.15, 3.9), randRange(-0.55, 0.55));
          fl.rotation.set(randRange(-0.5, 0.5), rand() * 3, randRange(-0.5, 0.5));
          tg.add(fl);
        }
        trellisGroup.add(tg);
      });
      islandRoot.add(trellisGroup);
      registerAsm(trellisGroup, 5.2, 1.4, 'pop', 0);

      // 3 Floating Mini Spring Islands orbiting outside R = 64..70
      const miniIslands = [
        { r: 65.5, y: 16.5, ang: 0.65, spd: 0.036, kind: 'dao' },
        { r: 68.5, y: 11.2, ang: 2.85, spd: 0.032, kind: 'mai' },
        { r: 66.5, y: 18.0, ang: 4.95, spd: 0.04, kind: 'dao' }
      ].map((sp) => {
        const g = new THREE.Group();
        const top = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.1, 0.85, 7), stdMat(0x5c8b43, 0.86));
        const rock = new THREE.Mesh(new THREE.ConeGeometry(2.1, 3.6, 7), stdMat(0x6e5a4f, 0.94));
        rock.rotation.x = Math.PI; rock.position.y = -2.2;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.4, 5), stdMat(0x523422, 0.88)); trunk.position.y = 0.9;
        const fl = new THREE.Mesh(createCrossedFlowerGeo(2.8), sp.kind === 'mai' ? maiFlowerMat : daoFlowerMat); fl.position.y = 2.1;
        g.add(top, rock, trunk, fl); scene.add(g);
        return { group: g, ...sp };
      });

      // Floating River Lotus Lanterns (sculpted multi-petal star bowls + warm glowing candle flames!) & Sky Lanterns (Night Mode)
      function createLotusBowlGeo() {
        const g = new THREE.BufferGeometry();
        const pos = [], idx = [];
        const rings = [8, 6];
        rings.forEach((n, ri) => {
          const rIn = ri === 0 ? 0.14 : 0.08, rOut = ri === 0 ? 0.62 : 0.42;
          const hMid = ri === 0 ? 0.08 : 0.24, hTip = ri === 0 ? 0.22 : 0.36;
          const wAng = (Math.PI / n) * 0.78;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2 + (ri === 1 ? Math.PI / n : 0);
            const o = pos.length / 3;
            pos.push(
              Math.cos(a) * rIn, 0.0, Math.sin(a) * rIn,
              Math.cos(a - wAng) * (rOut * 0.68), hMid, Math.sin(a - wAng) * (rOut * 0.68),
              Math.cos(a + wAng) * (rOut * 0.68), hMid, Math.sin(a + wAng) * (rOut * 0.68),
              Math.cos(a) * rOut, hTip, Math.sin(a) * rOut
            );
            idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
          }
        });
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(idx); g.computeVertexNormals(); return g;
      }
      const lotusMesh = new THREE.InstancedMesh(createLotusBowlGeo(), basicMat(0xffffff, { double: true, toneMapped: false }), LOTUS_COUNT);
      const lotusFlameMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.14, 0), basicMat(0xfff0a0, { toneMapped: false }), LOTUS_COUNT);
      lotusMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      lotusFlameMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const lotusItems = Array.from({ length: LOTUS_COUNT }, (_, i) => {
        tmpColor.setHex(i % 3 === 0 ? 0xff7aa2 : (i % 3 === 1 ? 0xffd25c : 0xffb3c6));
        lotusMesh.setColorAt(i, tmpColor);
        return { x: randRange(-44, 44), zOff: randRange(-3.8, 3.8), spd: randRange(0.55, 1.15), phase: rand() * Math.PI * 2, sc: randRange(0.9, 1.38) };
      });
      if (lotusMesh.instanceColor) lotusMesh.instanceColor.needsUpdate = true;
      lotusMesh.visible = false; lotusFlameMesh.visible = false; islandRoot.add(lotusMesh, lotusFlameMesh);

      const skyLanternMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.4, 0.28, 0.72, 6), basicMat(0xffbd59, { op: 0.88, toneMapped: false }), SKY_LANTERN_COUNT);
      skyLanternMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const skyLanterns = Array.from({ length: SKY_LANTERN_COUNT }, () => ({ x: randRange(-38, 38), y: randRange(8, 56), z: randRange(-38, 38), spd: randRange(1.0, 2.0), phase: rand() * Math.PI * 2 }));
      skyLanternMesh.visible = false; scene.add(skyLanternMesh);

      // =========================================================================
      // 10. SKY BACKDROP (CRISP WHITE CLOUDS, SUN, PEARL MOON, STARS & SWALLOWS)
      // =========================================================================
      const daySkyGroup = new THREE.Group(); skyBackdropGroup.add(daySkyGroup);
      const springSun = new THREE.Group();
      springSun.add(new THREE.Mesh(new THREE.SphereGeometry(8.2, 20, 16), basicMat(0xfff5be, { toneMapped: false })));
      springSun.add(makeGlowSprite(0xffde80, 42, 0.42));
      // Positioned gracefully upper-right corner (ndc ~ +0.74, +0.72 on 16:9) clear of sky text & island
      springSun.position.set(74, -64, -366);
      daySkyGroup.add(springSun);

      const springClouds = [];
      function createCloud(ang, rad, y, sc, spd) {
        const g = new THREE.Group();
        const cm = basicMat(0xffffff, { op: 0.86, toneMapped: false, depthWrite: false });
        [[0, 0, 0, 2.6], [-2.1, -0.4, 0.2, 1.75], [2.2, -0.35, -0.1, 1.9], [0.6, 1.1, 0, 1.6]].forEach(([cx, cy, cz, cr]) => {
          const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(cr, 1), cm);
          puff.scale.set(1.25, 0.72, 0.9); puff.position.set(cx, cy, cz); g.add(puff);
        });
        g.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad); g.scale.setScalar(sc); g.lookAt(0, y, 0);
        daySkyGroup.add(g);
        springClouds.push({ group: g, ang, rad, spd, baseY: y, phase: rand() * Math.PI * 2 });
      }
      createCloud(-2.4, 325, -92, 3.6, 0.011); createCloud(-1.2, 350, -84, 4.1, 0.008);
      createCloud(-0.2, 315, -106, 3.3, 0.013); createCloud(1.3, 340, -88, 3.8, 0.01); createCloud(2.7, 360, -82, 4.3, 0.007);

      const nightSkyGroup = new THREE.Group(); skyBackdropGroup.add(nightSkyGroup);
      const tetMoon = new THREE.Group();
      const tetMoonMesh = new THREE.Mesh(new THREE.SphereGeometry(7.0, 20, 16), new THREE.MeshBasicMaterial({ map: pearlMoonTex, toneMapped: false }));
      const tetMoonHalo = makeGlowSprite(0xffdfb0, 28, 0.26);
      tetMoon.add(tetMoonMesh, tetMoonHalo);
      // Tucked high upper-right (ndc ~ +0.74, +0.72 on 16:9) so moon NEVER overlaps sky text!
      tetMoon.position.set(74, -66, -367);
      nightSkyGroup.add(tetMoon);

      const skyStarMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), basicMat(0xffffff, { toneMapped: false }), SKY_STAR_COUNT);
      const skyStars = Array.from({ length: SKY_STAR_COUNT }, () => {
        const th = rand() * Math.PI * 2, ph = randRange(0.2, Math.PI * 0.72), r = randRange(350, 460);
        return { x: r * Math.sin(ph) * Math.cos(th), y: r * Math.cos(ph), z: r * Math.sin(ph) * Math.sin(th), size: randRange(0.65, 1.45), phase: rand() * Math.PI * 2, speed: randRange(1.2, 3.1) };
      });
      for (let i = 0; i < SKY_STAR_COUNT; i++) skyStarMesh.setColorAt(i, tmpColor.setHex(rand() > 0.65 ? 0xffe8a3 : 0xdbeafe));
      if (skyStarMesh.instanceColor) skyStarMesh.instanceColor.needsUpdate = true;
      nightSkyGroup.add(skyStarMesh);

      const swallows = Array.from({ length: 14 }, () => {
        const sg = new THREE.Group();
        const body = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.96, 5), basicMat(0x1b263b)); body.rotation.x = Math.PI / 2;
        const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.05, 0.36), basicMat(0x1b263b)); wingL.geometry.translate(-0.5, 0, 0);
        const wingR = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.05, 0.36), basicMat(0x1b263b)); wingR.geometry.translate(0.5, 0, 0);
        sg.add(body, wingL, wingR); scene.add(sg);
        return { group: sg, wingL, wingR, ang: rand() * Math.PI * 2, rad: randRange(24, 54), baseY: randRange(18, 34), spd: randRange(0.26, 0.48), phase: rand() * Math.PI * 2, boost: 0 };
      });

      let petalMode = 1;
      const petalMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.46, 0.46), new THREE.MeshBasicMaterial({ map: petalTex, color: 0xffffff, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false }), PETAL_COUNT);
      petalMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const petals = Array.from({ length: PETAL_COUNT }, (_, i) => {
        tmpColor.setHex(i % 2 === 0 ? 0xffdf4d : (i % 3 === 0 ? 0xffb3c6 : 0xffe56b));
        petalMesh.setColorAt(i, tmpColor);
        return { x: randRange(-52, 52), y: randRange(-2, 46), z: randRange(-52, 52), vy: randRange(1.25, 2.75), drift: randRange(0.6, 1.5), phase: rand() * Math.PI * 2, sc: randRange(0.7, 1.45) };
      });
      if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;
      scene.add(petalMesh);

      // =========================================================================
      // 11. PRE-START LOTUS CORE, SOFT LAYERED SKY BEAM, COMETS & FIREWORKS
      // =========================================================================
      const coreGroup = new THREE.Group(); coreGroup.position.set(0, 14.0, 0);
      const lotusCore = new THREE.Mesh(new THREE.OctahedronGeometry(1.9, 0), basicMat(0xffe066, { toneMapped: false }));
      const coreHalo = makeGlowSprite(0xffbe0b, 16, 0.78);
      const coreRing1 = new THREE.Mesh(new THREE.PlaneGeometry(13.0, 13.0), new THREE.MeshBasicMaterial({ map: dongSonTex, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      coreRing1.rotation.x = Math.PI / 2;
      const coreRing2 = new THREE.Mesh(new THREE.PlaneGeometry(17.5, 17.5), new THREE.MeshBasicMaterial({ map: dongSonTex, transparent: true, opacity: 0.54, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      coreRing2.rotation.set(Math.PI / 3, 0, 0.4);
      coreGroup.add(lotusCore, coreHalo, coreRing1, coreRing2);
      scene.add(coreGroup);

      // Soft ethereal translucent sky beam (fades in ONLY after intro text exits!)
      const beamMat = new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
      const skyBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 3.8, 92, 16, 1, true), beamMat);
      skyBeam.position.set(0, 42, 0); skyBeam.visible = false;
      scene.add(skyBeam);

      const gRuneMat1 = new THREE.MeshBasicMaterial({ map: dongSonTex, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      const gRuneMat2 = new THREE.MeshBasicMaterial({ color: 0xffb3c6, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      const groundRune1 = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), gRuneMat1); groundRune1.rotation.x = -Math.PI / 2; groundRune1.position.y = 0.38;
      const groundRune2 = new THREE.Mesh(new THREE.RingGeometry(4.5, 6.0, 40), gRuneMat2); groundRune2.rotation.x = -Math.PI / 2; groundRune2.position.y = 0.32;
      scene.add(groundRune1, groundRune2);

      const comets = [0xffd700, 0xff758f, 0x34d399].map((col, idx) => {
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), basicMat(col, { toneMapped: false })));
        g.add(makeGlowSprite(col, 6.8, 0.9)); g.visible = false; scene.add(g);
        return { col, phase: idx * 2.1, group: g };
      });
      const cometTrailMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.28, 0), basicMat(0xffffff, { toneMapped: false }), COMET_TRAIL_COUNT);
      cometTrailMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const cometTrails = Array.from({ length: COMET_TRAIL_COUNT }, () => ({ active: false, x: 0, y: 0, z: 0, life: 0, maxLife: 0.78 }));
      let cometCursor = 0;
      for (let i = 0; i < COMET_TRAIL_COUNT; i++) {
        tmpDummy.scale.set(0.0001, 0.0001, 0.0001); tmpDummy.updateMatrix();
        cometTrailMesh.setMatrixAt(i, tmpDummy.matrix); cometTrailMesh.setColorAt(i, tmpColor.setHex(0xffd700));
      }
      scene.add(cometTrailMesh);

      function triggerFlash(op = 0.26, dur = 160) {
        if (!flashLayer) return;
        flashLayer.style.opacity = String(op);
        trackTimeout(() => { if (flashLayer) flashLayer.style.opacity = '0'; }, dur);
      }
      const FINALE_PALETTES = [
        [0xffd700, 0xfff3a1, 0xff9f1c], [0xff3b5c, 0xffb3c6, 0xffffff],
        [0x06d6a0, 0x9ef01a, 0xfff3b0], [0xffd24c, 0xef233c, 0xff758f], [0x60a5fa, 0xffe066, 0xffffff]
      ];

      // =========================================================================
      // 12. THEME, CAMERA FRAMING & ORBIT CONTROLS
      // =========================================================================
      function applyTheme(dark) {
        isDarkMode = !!dark;
        riverUniforms.uIsDark.value = isDarkMode ? 1.0 : 0.0;
        vnFlagUniforms.uIsDark.value = isDarkMode ? 1.0 : 0.0;
        maiFlowerMat.color.setHex(isDarkMode ? 0xf5e2a4 : 0xffffff);
        daoFlowerMat.color.setHex(isDarkMode ? 0xf8cfdc : 0xffffff);
        if (maiBlossomMesh && maiBlossomMesh.material) maiBlossomMesh.material.color.setHex(isDarkMode ? 0xf5e2a4 : 0xffffff);
        if (daoBlossomMesh && daoBlossomMesh.material) daoBlossomMesh.material.color.setHex(isDarkMode ? 0xf8cfdc : 0xffffff);
        willowCurtainMat.color.setHex(isDarkMode ? 0x6b946e : 0xcce6c2);
        bLeafMat.color.setHex(isDarkMode ? 0x6e9870 : 0xd0e6c7);
        for (let i = 0; i < shopWinMats.length; i++) shopWinMats[i].color.setHex(isDarkMode ? 0xffcb6b : 0x3b2a1e);
        for (let i = 0; i < houseGlowMats.length; i++) houseGlowMats[i].color.setHex(isDarkMode ? 0xffc864 : 0x4b3120);
        for (let i = 0; i < lanternHalos.length; i++) lanternHalos[i].visible = isDarkMode && isBuilding && buildTime > 4.2;

        if (isDarkMode) {
          hemiLight.color.setHex(0x6b7fd7); hemiLight.groundColor.setHex(0x1e2038); hemiLight.intensity = 0.78;
          sunLight.color.setHex(0xffe0a3); sunLight.intensity = 0.58;
          plazaLight.intensity = 1.75; hearthLight.intensity = 1.95; riverLight.intensity = 1.55;
          daySkyGroup.visible = false; nightSkyGroup.visible = true;
          lotusMesh.visible = lotusFlameMesh.visible = isBuilding && buildTime >= 10.2;
          fairyMesh.visible = isBuilding && buildTime >= 8.0;
          skyLanternMesh.visible = isBuilding && buildTime >= 10.5;
          for (let i = 0; i < swallows.length; i++) swallows[i].group.visible = false;
        } else {
          hemiLight.color.setHex(0xdff0ff); hemiLight.groundColor.setHex(0x6f8e56); hemiLight.intensity = 0.96;
          sunLight.color.setHex(0xfff1d2); sunLight.intensity = 1.42;
          plazaLight.intensity = 0; hearthLight.intensity = 0.35; riverLight.intensity = 0;
          daySkyGroup.visible = true; nightSkyGroup.visible = false;
          lotusMesh.visible = lotusFlameMesh.visible = false;
          fairyMesh.visible = false;
          skyLanternMesh.visible = false;
          for (let i = 0; i < childSparklers.length; i++) { childSparklers[i].glow.visible = childSparklers[i].core.visible = false; }
          for (let i = 0; i < swallows.length; i++) swallows[i].group.visible = true;
          if (!tributeShow.active) {
            openingShow.active = false;
            textSky.clear(); shapeSky.clear(); clearShellPool();
            skyFlashPool.forEach((f) => { f.age = 9; f.sp.visible = false; });
            rockets.forEach((r) => { r.done = null; r.t = 1; r.s.visible = false; });
            mortars.forEach((m) => { m.age = 9; m.flash.visible = m.smoke.visible = false; });
          }
        }
        if (renderer.shadowMap.enabled && allAsmSettled) renderer.shadowMap.needsUpdate = true;
      }

      const targetCenter = new THREE.Vector3(0, 14.2, 1.5);
      function getOptimalCamRadius() {
        const w = Math.max(1, container.clientWidth), h = Math.max(1, container.clientHeight);
        const aspect = w / h;
        const tanV = Math.tan((FOV_DEG * 0.5) * (Math.PI / 180));
        const tanH = tanV * aspect;
        const halfHeight = aspect < 0.85 ? 64.0 : 58.0;
        const halfWidth = aspect < 0.85 ? 86.0 : 86.0;
        return clamp(Math.max(halfHeight / tanV, halfWidth / tanH), 42, 460);
      }
      let camTheta = 0.24, camPhi = 1.12, targetPhi = 1.12;
      let baseFitRadius = getOptimalCamRadius();
      let camRadius = baseFitRadius, targetRadius = baseFitRadius;
      let thetaVel = 0, camShakePower = 0, cinematicActive = false;

      const pyroPixelScaleUni = { value: Math.max(420, (container.clientHeight || 720) * (renderer.getPixelRatio ? renderer.getPixelRatio() : 1) * 1.24) };
      function syncPyroScale() {
        pyroPixelScaleUni.value = Math.max(420, (container.clientHeight || 720) * (renderer.getPixelRatio ? renderer.getPixelRatio() : 1) * 1.24);
      }

      function syncViewportSize() {
        const w = Math.max(1, container.clientWidth), h = Math.max(1, container.clientHeight);
        camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h);
        const newFit = getOptimalCamRadius();
        const zr = targetRadius / Math.max(1, baseFitRadius);
        baseFitRadius = newFit; targetRadius = clamp(baseFitRadius * zr, 42, 460);
        syncPyroScale();
      }
      syncViewportSize(); camRadius = targetRadius;
      addTrackedListener(window, 'resize', syncViewportSize);
      addTrackedListener(window, 'orientationchange', () => trackTimeout(syncViewportSize, 120));

      const activePointers = new Map();
      let isDragging = false, lastX = 0, lastY = 0, lastPinchDist = 0, lastTapTime = 0, hintDismissed = false;
      function dismissHint() { if (!hintDismissed) { hintDismissed = true; uiPatch({ dismissHint: true }); } }
      function triggerCelebrationBurst() {
        if (isDarkMode) {
          const st = ['chrys', 'willow', 'palm', 'peony', 'ring'][Math.floor(rand() * 5)];
          spawnFireworkBurst(randRange(-22, 22), randRange(30, 44), randRange(-14, 10), FINALE_PALETTES[Math.floor(rand() * FINALE_PALETTES.length)], 60, st);
          triggerFlash(0.16, 120);
        } else {
          for (let i = 0; i < Math.min(55, PETAL_COUNT); i++) {
            const p = petals[Math.floor(rand() * PETAL_COUNT)];
            p.x = randRange(-20, 20); p.y = randRange(14, 30); p.z = randRange(-14, 14);
          }
          for (let i = 0; i < swallows.length; i++) swallows[i].boost = 1.0;
        }
      }
      addTrackedListener(renderer.domElement, 'pointerdown', (e) => {
        if (!hasStarted) return;
        dismissHint(); cinematicActive = false; tributeShow.camOwning = false;
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activePointers.size === 1) { isDragging = true; lastX = e.clientX; lastY = e.clientY; }
        else if (activePointers.size === 2) {
          isDragging = false; const pts = Array.from(activePointers.values());
          lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        }
        try { renderer.domElement.setPointerCapture(e.pointerId); } catch (_) {}
      });
      addTrackedListener(renderer.domElement, 'pointermove', (e) => {
        if (!activePointers.has(e.pointerId)) return;
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activePointers.size === 2) {
          const pts = Array.from(activePointers.values());
          const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (lastPinchDist > 0) targetRadius = clamp(targetRadius - (d - lastPinchDist) * 0.34, 32, 460);
          lastPinchDist = d; return;
        }
        if (!isDragging) return;
        const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY;
        camTheta -= dx * 0.0068; thetaVel = -dx * 0.0011;
        targetPhi = clamp(targetPhi - dy * 0.0054, 0.32, 1.48);
      });
      // ===== Extras: waterfalls, koi, spring insects, bronze flag uplights, rockets, taps =====
      const extra = new THREE.Group(); islandRoot.add(extra);
      const put = (o, x, y, z) => { o.position.set(x, y, z); extra.add(o); return o; };
      const dedicatedFadeMats = [];
      function trackFadeMat(m, baseOp) {
        if (!m || m.isShaderMaterial) return m;
        m.transparent = true;
        dedicatedFadeMats.push([m, baseOp !== undefined ? baseOp : m.opacity]);
        return m;
      }
      const glowBasic = (color, opacity) => trackFadeMat(new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), opacity);
      function makeTrackedGlowSprite(hex, scale, opacity = 0.72) {
        const sp = makeGlowSprite(hex, scale, opacity);
        trackFadeMat(sp.material, opacity);
        return sp;
      }

      // Seamless 3-Layer Parabolic Cliffside Waterfalls matching EXACT curved river rim!
      const fallUni = { uTime: { value: 0 }, uFade: { value: 0 }, uNight: { value: 0 } };
      const fallMat = (layer) => new THREE.ShaderMaterial({
        uniforms: Object.assign({ uLayer: { value: layer } }, fallUni),
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: `
          varying vec2 v;
          varying float vDepth;
          void main() {
            v = uv;
            vDepth = 1.0 - uv.y;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime, uFade, uNight, uLayer;
          varying vec2 v;
          varying float vDepth;
          float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float n(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y);
          }
          float fbm(vec2 p) {
            return n(p) * 0.55 + n(p * 2.1 + vec2(1.7, 9.2)) * 0.30 + n(p * 4.3 + vec2(8.3, 2.8)) * 0.15;
          }
          void main() {
            float speed = mix(2.2, 3.1, uLayer * 0.5);
            float tFlow = uTime * speed;
            float s1 = fbm(vec2(v.x * 9.5 + uLayer * 2.3, vDepth * 2.4 - tFlow * 0.65));
            float s2 = fbm(vec2(v.x * 19.0 - uLayer * 1.4, vDepth * 5.2 - tFlow * 1.05));
            float streaks = smoothstep(0.28, 0.86, s1 * 0.58 + s2 * 0.42);
            float crest = smoothstep(0.16, 0.0, vDepth) * (0.65 + 0.35 * s2);
            float bottomBreak = smoothstep(0.0, 0.42, v.y);
            float sideFeather = smoothstep(0.0, 0.14, v.x) * smoothstep(1.0, 0.86, v.x);
            // Deeper breakup at outer whitewater layers
            float alphaMask = sideFeather * bottomBreak;
            vec3 dayCore = mix(vec3(0.04, 0.44, 0.56), vec3(0.42, 0.88, 0.90), streaks * 0.72 + crest * 0.28);
            vec3 dayFoam = mix(vec3(0.76, 0.95, 0.98), vec3(1.0, 1.0, 1.0), clamp(streaks * 0.8 + crest * 0.6, 0.0, 1.0));
            vec3 nightCore = mix(vec3(0.03, 0.17, 0.30), vec3(0.22, 0.50, 0.64), streaks * 0.65 + crest * 0.35);
            vec3 nightFoam = mix(vec3(0.36, 0.56, 0.70), vec3(0.78, 0.90, 0.98), clamp(streaks * 0.7 + crest * 0.6, 0.0, 1.0));
            vec3 col = mix(dayCore, dayFoam, clamp(crest * 0.95 + (uLayer > 0.5 ? streaks * 0.85 : streaks * 0.42), 0.0, 1.0));
            vec3 nCol = mix(nightCore, nightFoam, clamp(crest * 0.9 + (uLayer > 0.5 ? streaks * 0.75 : streaks * 0.35), 0.0, 1.0));
            col = mix(col, nCol, uNight);
            float aBase = (uLayer < 0.5)
              ? mix(0.84, 0.95, crest) * (0.78 + 0.22 * streaks)
              : (uLayer < 1.5 ? smoothstep(0.34, 0.86, streaks) * 0.72 + crest * 0.52 : smoothstep(0.45, 0.92, s1) * 0.36 * (0.45 + 0.55 * vDepth));
            // Keep top lip lush & seamless right where river pours over
            float lipBlend = smoothstep(0.0, 0.02, vDepth);
            gl_FragColor = vec4(col, aBase * alphaMask * mix(0.72, 1.0, lipBlend) * uFade);
          }
        `
      });
      const waterfallMistMats = [];
      const edges = [-1, 1].map((d) => {
        const samples = [];
        for (let iz = 0; iz <= 18; iz++) {
          const u = iz / 18;
          const zOff = (u - 0.5) * RIVER_HALF_W * 2.06;
          const ex = findSpillwayX(d, zOff);
          const ez = riverZ(ex) + zOff;
          const sl = riverSlope(ex);
          const invL = 1 / Math.hypot(1, sl);
          samples.push({ x: ex, z: ez, tx: d * invL, tz: d * sl * invL, zOff });
        }
        [0, 1, 2].forEach((layer) => {
          const segU = 18, segV = 22;
          const pos = [], uvs = [], idx = [];
          const outDist = layer === 0 ? 4.4 : (layer === 1 ? 5.25 : 6.4);
          const dropH = layer === 0 ? 22.0 : (layer === 1 ? 24.5 : 26.5);
          for (let iv = 0; iv <= segV; iv++) {
            const k = iv / segV; // 0 at lip, 1 at bottom plunge
            const yDrop = -0.14 - k * k * dropH;
            const fwd = Math.pow(k, 0.68) * outDist + layer * 0.24;
            const waveOut = layer === 2 ? Math.sin(k * 9.0) * 0.25 : 0;
            for (let iu = 0; iu <= segU; iu++) {
              const s = samples[iu];
              const u = iu / segU;
              // Fan slightly outward as water breaks apart in freefall
              const fan = (u - 0.5) * (k * (1.1 + layer * 0.85));
              const bulge = Math.sin(u * Math.PI) * (0.28 + layer * 0.22) * (0.2 + k * 0.8);
              const px = s.x + s.tx * (fwd + bulge + waveOut) - s.tz * fan;
              const pz = s.z + s.tz * (fwd + bulge + waveOut) + s.tx * fan;
              pos.push(px, yDrop, pz);
              uvs.push(u, 1.0 - k);
            }
          }
          for (let iv = 0; iv < segV; iv++) {
            for (let iu = 0; iu < segU; iu++) {
              const a = iv * (segU + 1) + iu, b = a + 1, c = a + (segU + 1), e = c + 1;
              idx.push(a, c, b, b, c, e);
            }
          }
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
          g.setIndex(idx);
          g.computeVertexNormals();
          extra.add(new THREE.Mesh(g, fallMat(layer)));
        });
        // Billowing whitewater crest rollers & cool-tinted plunge mist cloud bank (NO orange bleed!)
        const mid = samples[9];
        const crestSprites = [];
        for (let j = -3; j <= 3; j++) {
          const sj = samples[9 + j * 2];
          const sp = makeTrackedGlowSprite(0xf0fbff, 3.2 + (j % 2) * 0.6, 0.34);
          sp.material.blending = THREE.NormalBlending;
          put(sp, sj.x + sj.tx * 0.75, 0.15, sj.z + sj.tz * 0.75);
          waterfallMistMats.push(sp.material);
          crestSprites.push(sp);
        }
        for (let j = -2; j <= 2; j++) {
          const sj = samples[9 + j * 3];
          const sp = makeTrackedGlowSprite(0xe4f5ff, 11.0 + Math.abs(j) * 1.4, 0.24);
          sp.material.blending = THREE.NormalBlending;
          put(sp, sj.x + sj.tx * 5.2, -19.5 - Math.abs(j) * 1.6, sj.z + sj.tz * 5.2);
          waterfallMistMats.push(sp.material);
        }
        return { d, samples, mid };
      });
      const dropCount = isMobile ? 220 : 340;
      const dropPos = new Float32Array(dropCount * 3), dropGeo = new THREE.BufferGeometry();
      dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
      const dropTex = makeGlowTexture();
      const dropMat = trackFadeMat(new THREE.PointsMaterial({
        color: 0xeafcff, map: dropTex, size: 0.72, transparent: true, opacity: 0.68, depthWrite: false
      }), 0.68);
      const drops = new THREE.Points(dropGeo, dropMat);
      drops.frustumCulled = false; extra.add(drops);

      // 6 Articulated Koi fish in Hồ Sen (body + wagging tail) + delicate expanding ripple rings
      const koi = Array.from({ length: 6 }, (_, i) => {
        const fg = new THREE.Group();
        const fCol = i % 3 === 0 ? 0xe8431f : (i % 3 === 1 ? 0xfff1c1 : 0xf97316);
        const fMat = stdMat(fCol, 0.42, 0.05);
        const body = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 6).rotateX(Math.PI / 2), fMat);
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 4).rotateX(-Math.PI / 2), fMat);
        tail.position.z = -0.42;
        fg.add(body, tail);
        put(fg, POND_X, 0.3, POND_Z);
        return { g: fg, tail, speed: 0.48 + (i % 3) * 0.07 };
      });
      const pondRippleMats = [0, 1, 2].map(() => trackFadeMat(new THREE.MeshBasicMaterial({ color: 0xdffefe, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false }), 0.36));
      const pondRipples = pondRippleMats.map((m, i) => ({
        mesh: put(new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 24).rotateX(-Math.PI / 2), m), POND_X, 0.22, POND_Z),
        mat: m, t: i * 1.15, dur: 3.1
      }));
      const bugs = Array.from({ length: 14 }, () => put(makeTrackedGlowSprite(0xffffff, 0.62, 0.88), 0, 3, 0));

      // 4 Sleek Low-Profile Architectural Bronze Uplight Fixtures at Kỳ Đài Terrace Corners (ZERO rigid cones!)
      const bronzeMat = stdMat(0x4a3b2a, 0.38, 0.78);
      const uplightLensMats = [];
      const uplightHalos = [];
      [[-3.15, -3.15], [3.15, -3.15], [-3.15, 3.15], [3.15, 3.15]].forEach(([ax, az]) => {
        const fx = new THREE.Group();
        fx.position.set(FLAG_X + ax, 2.58, FLAG_Z + az);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.14, 8), bronzeMat);
        const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.34, 8), bronzeMat);
        housing.position.y = 0.22;
        housing.lookAt(FLAG_X - ax * 0.4, 24.0, FLAG_Z - az * 0.4);
        housing.rotateX(Math.PI / 2);
        const lMat = new THREE.MeshBasicMaterial({ color: isDarkMode ? 0xffe4a1 : 0x6b6052, toneMapped: false });
        uplightLensMats.push(lMat);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.15, 8), lMat);
        lens.position.set(0, 0.18, 0);
        housing.add(lens);
        const halo = makeGlowSprite(0xffd27a, 1.9, 0.52);
        halo.position.set(0, 0.46, 0);
        halo.visible = isDarkMode;
        uplightHalos.push(halo);
        fx.add(base, housing, halo);
        extra.add(fx);
      });

      const sparkPos = new Float32Array(240), sparkVel = new Float32Array(240);
      const sparkGeo = new THREE.BufferGeometry(); sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
      const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ size: 0.45, transparent: true, depthWrite: false, toneMapped: false }));
      sparks.frustumCulled = false; sparks.visible = false; extra.add(sparks);
      const ring = put(new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 48).rotateX(-Math.PI / 2), glowBasic(0xffd060, 0)), 0, 0.4, 0);
      let fxAge = 9;

      const WISHES = {
        vi: ['Năm mới an khang, bếp nhà luôn ấm.', 'Xuân sang đắc lộc, việc gì cũng hanh thông.', 'Con về là Tết, nhà đủ là xuân.', 'Một cành mai nhỏ, gửi ngàn điều may.', 'Chúc bạn chân cứng đá mềm, lòng luôn nhẹ nhõm.', 'Xuân về đủ đầy, nhà mình sum vầy.', 'Lộc đầu năm gõ cửa, bình an ở lại lâu.', 'Đi đâu cũng nhớ đường về, Tết nào cũng đủ người.', 'Chúc cha mẹ mạnh khỏe, con cháu thảo hiền.', 'Mai vàng nở ngõ, may mắn đầy nhà.'],
        en: ['May your hearth stay warm all year.', 'May every plan bloom this spring.', 'Home is where the new year begins.', 'One small blossom, a thousand good wishes.', 'May your road be smooth and your heart light.', 'May spring bring everyone home.', 'May luck knock early and peace stay long.', 'Wherever you roam, may Tet find you together.', 'Good health to your elders, joy to the little ones.', 'May your doorstep bloom with fortune.'],
        'zh-CN': ['炉火常暖，四季安康。', '春风得意，万事顺遂。', '回家就是过年。', '一枝春花，万千祝福。', '前路顺遂，心中常乐。', '春回大地，阖家团圆。', '新春纳福，岁岁平安。', '无论身在何处，都能回家过年。', '长辈安康，儿孙喜乐。', '花开富贵，福满门庭。']
      };
      const toast = document.createElement('div');
      toast.style.cssText = 'position:absolute;left:50%;top:18%;transform:translateX(-50%);max-width:82%;padding:10px 20px;border-radius:999px;background:rgba(120,20,20,.58);backdrop-filter:blur(10px);color:#ffe9a8;text-align:center;pointer-events:none;opacity:0;transition:opacity .5s;z-index:20;font-family:"Plus Jakarta Sans",sans-serif;font-size:14px;border:1px solid rgba(255,214,120,.32)';
      container.appendChild(toast);

      const spots = [['tree', MAI_X, 8, MAI_Z, 5], ['tree', DAO_X, 6, DAO_Z, 4], ['boat', HERO_BOAT_BASE_X, 2, riverZ(HERO_BOAT_BASE_X) - 3.45, 3.8], ['lion', LION_X, 2, LION_Z, 2.8], ['pond', POND_X, 0.5, POND_Z, 3.8], ['hearth', HOUSE_X - 4.5, 1, HOUSE_Z + 6, 2.4]]
        .map(([kind, x, y, z, r]) => ({ kind, s: new THREE.Sphere(new THREE.Vector3(x, y, z), r) }));
      const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
      function pick(e) {
        if (!hasStarted || buildTime < 9.4) return null;
        const b = renderer.domElement.getBoundingClientRect();
        ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
        ray.setFromCamera(ndc, camera);
        let best = null, near = Infinity;
        for (const sp of spots) if (ray.ray.intersectSphere(sp.s, hit)) { const d = hit.distanceTo(ray.ray.origin); if (d < near) { near = d; best = sp; } }
        return best;
      }
      let wishTimer = 0, tapTimer = 0, downX = 0, downY = 0, downAt = 0;
      let pondBoost = 0;
      function touch(sp) {
        const c = sp.s.center;
        if (sp.kind === 'boat' && buildTime >= BUILD_DONE_AT && camRadius < baseFitRadius * 0.56 && tributeShow.cooldown <= 0 && !tributeShow.active) {
          startSecretTribute();
          return;
        }
        sparks.material.color.setHex({ tree: 0xffe14d, boat: 0xffd180, lion: 0xffc400, pond: 0x9fe8ff, hearth: 0xff7a1a }[sp.kind]);
        for (let i = 0; i < 240; i += 3) {
          sparkPos[i] = c.x; sparkPos[i + 1] = c.y; sparkPos[i + 2] = c.z;
          sparkVel[i] = randRange(-4, 4); sparkVel[i + 1] = randRange(1, 7); sparkVel[i + 2] = randRange(-4, 4);
        }
        ring.position.set(c.x, 0.4, c.z); fxAge = 0; sparks.visible = true;
        if (sp.kind === 'boat') lampAge = 0;
        if (sp.kind === 'lion') { leap = 0.92; if (sfxOn) sfx('drum', c.x, c.y, c.z); }
        if (sp.kind === 'pond') pondBoost = 1.0;
        if (sp.kind !== 'tree') return;
        const list = WISHES[currentLang] || WISHES.vi;
        toast.textContent = list[Math.floor(rand() * list.length)];
        toast.style.opacity = '1';
        clearTimeout(wishTimer); wishTimer = trackTimeout(() => { toast.style.opacity = '0'; }, 3800);
      }
      addTrackedListener(renderer.domElement, 'pointerdown', (e) => { downX = e.clientX; downY = e.clientY; downAt = performance.now(); });
      function onTap(e) {
        clearTimeout(tapTimer);
        if (performance.now() - downAt > 300 || Math.hypot(e.clientX - downX, e.clientY - downY) > 8) return;
        const sp = pick(e);
        if (sp) tapTimer = trackTimeout(() => touch(sp), 260);
      }
      addTrackedListener(renderer.domElement, 'pointermove', (e) => { if (e.pointerType === 'mouse' && !e.buttons) renderer.domElement.style.cursor = pick(e) ? 'pointer' : ''; });

      let lastFade = -1;
      function extrasUpdate(time, dt) {
        const fade = isBuilding ? clamp((buildTime - 9.2) / 1.4, 0, 1) : 0;
        extra.visible = fade > 0;
        fallUni.uTime.value = time; fallUni.uFade.value = fade; fallUni.uNight.value = isDarkMode ? 1 : 0;
        if (Math.abs(fade - lastFade) > 0.001) {
          for (let i = 0; i < dedicatedFadeMats.length; i++) dedicatedFadeMats[i][0].opacity = dedicatedFadeMats[i][1] * fade;
          lastFade = fade;
        }
        for (let i = 0; i < uplightHalos.length; i++) {
          uplightHalos[i].visible = isDarkMode && fade > 0.1;
          uplightLensMats[i].color.setHex(isDarkMode ? 0xffe4a1 : 0x6b6052);
        }
        for (let i = 0; i < dropCount; i++) {
          const w = edges[i % 2];
          const si = (i * 7) % w.samples.length;
          const s = w.samples[si];
          const k = (time * (0.48 + (i % 5) * 0.04) + i * 0.137) % 1;
          const fwd = Math.pow(k, 0.68) * (4.6 + (i % 3) * 0.85) + 0.35;
          const spread = ((i % 11) - 5) * 0.22 * k;
          dropPos[i * 3] = s.x + s.tx * fwd - s.tz * spread;
          dropPos[i * 3 + 1] = -0.1 - k * k * 25.0 + (i % 4 === 0 ? Math.sin(k * Math.PI) * 0.55 : 0);
          dropPos[i * 3 + 2] = s.z + s.tz * fwd + s.tx * spread;
        }
        dropGeo.attributes.position.needsUpdate = true;
        pondBoost = Math.max(0, pondBoost - dt * 0.7);
        for (let i = 0; i < koi.length; i++) {
          const k = koi[i], a = time * (k.speed + pondBoost * 0.65) + i * 1.05;
          k.g.position.set(POND_X + Math.sin(a) * 2.25, 0.3, POND_Z + Math.sin(a * 2) * 1.15);
          k.g.rotation.y = Math.atan2(Math.cos(a) * 2.25, Math.cos(a * 2) * 2.3);
          k.tail.rotation.y = Math.sin(time * (10 + pondBoost * 7) + i) * 0.42;
        }
        for (let i = 0; i < pondRipples.length; i++) {
          const rp = pondRipples[i]; rp.t = (rp.t + dt) % rp.dur;
          const u = rp.t / rp.dur;
          rp.mesh.scale.setScalar(0.5 + u * (3.2 + pondBoost * 1.4));
          rp.mat.opacity = (1 - u) * 0.32 * fade;
        }
        for (let i = 0; i < bugs.length; i++) {
          const b = bugs[i], cx = isDarkMode ? POND_X : MAI_X, cz = isDarkMode ? POND_Z : MAI_Z, a = time * 0.32 + i * 0.46;
          b.position.set(cx + Math.cos(a) * (4 + i % 4), 2 + i % 3 + Math.sin(time * 2 + i) * 0.6, cz + Math.sin(a * 1.3) * (3 + i % 3));
          b.material.color.setHex(isDarkMode ? 0xb8ff6a : 0xffe45c);
          b.scale.set(isDarkMode ? 0.5 : 0.25 + Math.abs(Math.sin(time * 11 + i)) * 0.55, 0.5, 1);
        }
        showUpdate(time, dt);
        if (fxAge < 1.8) {
          fxAge += dt;
          for (let i = 0; i < 240; i += 3) {
            sparkVel[i + 1] -= 6 * dt;
            for (let k = 0; k < 3; k++) sparkPos[i + k] += sparkVel[i + k] * dt;
          }
          sparkGeo.attributes.position.needsUpdate = true;
          sparks.material.opacity = ring.material.opacity = Math.max(0, 1 - fxAge / 1.8);
          ring.scale.setScalar(1 + fxAge * 6);
        } else sparks.visible = false;
      }

      // ----- Vignettes, wind, fog, cool cliff mist (NO artificial river shine strips!) -----
      const folkList = [];
      function folk(x, z, tx, tz, color, kind, opts) {
        const p = buildPerson(Object.assign({ color, aoDai: true }, opts));
        p.group.position.set(x, getWalkableY(x, z) + 0.06, z);
        p.group.rotation.y = Math.atan2(tx - x, tz - z);
        peopleGroup.add(p.group);
        folkList.push({ p, kind, y: p.group.position.y, phase: folkList.length * 1.3 });
      }
      // Admiring visitors at Ông Đồ & cheering villagers at Lion Dance & riverside onlookers
      folk(HOUSE_X + 3.4, HOUSE_Z + 6.75, HOUSE_X + 4.2, HOUSE_Z + 4.5, 0xbe185d, 'admire');
      folk(HOUSE_X + 5.05, HOUSE_Z + 6.75, HOUSE_X + 4.2, HOUSE_Z + 4.5, 0x1d4ed8, 'admire');
      [0xdc2626, 0x0f766e, 0xd97706, 0x9333ea, 0x15803d].forEach((c, i) => {
        const a = -0.5 + i * 0.33;
        folk(LION_X + Math.cos(a) * 3.4, LION_Z + Math.sin(a) * 3.4, LION_X, LION_Z, c, 'clap', { child: i === 2 });
      });
      folk(1.4, 16.3, 2.2, 14.8, 0x0f766e, 'admire');
      folk(6.8, 17.2, 6.4, 15.8, 0xbe185d, 'admire', { nonLa: true });
      folk(-3.6, 15.2, HERO_BOAT_BASE_X, 23, 0xb91c1c, 'admire');
      folk(-2.8, 15.3, HERO_BOAT_BASE_X, 23, 0x0f766e, 'admire', { nonLa: true });

      scene.fog = new THREE.FogExp2(0xcfe0ee, 0.0014);
      const noFog = (o) => { if (o.material) { o.material.fog = false; o.material.needsUpdate = true; } };
      daySkyGroup.traverse(noFog); nightSkyGroup.traverse(noFog);
      scene.updateMatrixWorld();
      const farPos = new THREE.Vector3();
      scene.traverse((o) => { if (o.getWorldPosition(farPos).length() > 58) noFog(o); });

      const mist = Array.from({ length: 14 }, (_, i) => {
        const sp = makeTrackedGlowSprite(0xe8f4ff, 18, 0.14);
        sp.material.blending = THREE.NormalBlending;
        return put(sp, Math.cos(i * 0.45) * (18 + i % 3 * 9), -18 - i % 4 * 3, Math.sin(i * 0.45) * (18 + i % 3 * 9));
      });
      const lamps = [0, 1].map((i) => put(makeTrackedGlowSprite(i ? 0xffd36b : 0xff8fc0, 1.35, 0.92), 0, -50, 0));
      let lampAge = 99, leap = 0;

      function lateFx(time, dt) {
        const wind = 0.6 + 0.4 * Math.sin(time * 0.7) * Math.sin(time * 0.23);
        neuGroup.rotation.z = -wind * 0.018;
        scene.fog.color.setHex(isDarkMode ? 0x101531 : 0xcfe0ee);

        const mHex = isDarkMode ? 0x263959 : 0xeaf6ff;
        for (let i = 0; i < waterfallMistMats.length; i++) waterfallMistMats[i].color.setHex(mHex);
        for (let i = 0; i < mist.length; i++) {
          mist[i].position.x += Math.sin(time * 0.2 + i) * wind * dt * 0.8;
          mist[i].material.color.setHex(isDarkMode ? 0x1d2b48 : 0xe8f4ff);
        }
        for (let i = 0; i < folkList.length; i++) {
          const q = folkList[i], s = Math.sin(time * (q.kind === 'clap' ? 8 : 2) + q.phase);
          if (q.kind === 'clap') {
            q.p.armL.rotation.x = q.p.armR.rotation.x = -1.25;
            q.p.armL.rotation.z = s * 0.3; q.p.armR.rotation.z = -s * 0.3;
            q.p.group.position.y = q.y + Math.abs(s) * 0.07;
          } else {
            q.p.group.rotation.x = Math.sin(time * 1.4 + q.phase) * 0.04;
            q.p.group.rotation.z = s * 0.022;
          }
        }
        lampAge += dt;
        for (let i = 0; i < 2; i++) {
          const x = HERO_BOAT_BASE_X + 3.5 + Math.min(lampAge, 9) * (0.6 + i * 0.25);
          lamps[i].visible = lampAge < 9;
          lamps[i].position.set(x, 0.35, riverZ(x) - 3.2 + i * 0.8);
        }
        if (leap > 0) {
          leap = Math.max(0, leap - dt);
          lionGroup.position.y = 0.2 + Math.sin((leap / 0.92) * Math.PI) * 2.1;
        }
      }

      // ===== Realistic Outdoor Night-Sky Web Audio API Foley Engine =====
      let ac = null, masterGain = null, compNode = null, reverbNode = null, wetGain = null;
      let pinkBuf = null, brownBuf = null, softCurve = null, sfxOn = false, twTick = -1;

      function makeSoftClipCurve() {
        const samples = 1024, curve = new Float32Array(samples);
        for (let i = 0; i < samples; i++) {
          const x = (i * 2) / samples - 1;
          curve[i] = Math.tanh(x * 1.85);
        }
        return curve;
      }
      function makeOutdoorReverbIR(ctxAudio) {
        const dur = 2.4, len = Math.floor(ctxAudio.sampleRate * dur);
        const ir = ctxAudio.createBuffer(2, len, ctxAudio.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
          const d = ir.getChannelData(ch);
          let lp = 0;
          for (let i = 0; i < len; i++) {
            const t = i / len;
            const env = Math.pow(1 - t, 3.1) * (1 - Math.exp(-t * 90));
            const raw = (Math.random() * 2 - 1) * env;
            lp = lp * 0.72 + raw * 0.28;
            d[i] = lp * 0.85;
          }
        }
        return ir;
      }
      function unlockAudio() {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C || disposed) return;
        if (!ac) {
          try {
            ac = new C();
            compNode = ac.createDynamicsCompressor();
            compNode.threshold.value = -14; compNode.knee.value = 18; compNode.ratio.value = 4;
            masterGain = ac.createGain(); masterGain.gain.value = 0.82;
            reverbNode = ac.createConvolver(); reverbNode.buffer = makeOutdoorReverbIR(ac);
            wetGain = ac.createGain(); wetGain.gain.value = 0.42;
            masterGain.connect(compNode);
            masterGain.connect(reverbNode); reverbNode.connect(wetGain); wetGain.connect(compNode);
            compNode.connect(ac.destination);
            softCurve = makeSoftClipCurve();

            const nLen = ac.sampleRate * 2;
            pinkBuf = ac.createBuffer(1, nLen, ac.sampleRate);
            const pd = pinkBuf.getChannelData(0);
            let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
            for (let i = 0; i < nLen; i++) {
              const w = Math.random() * 2 - 1;
              b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
              b2 = 0.96900 * b2 + w * 0.1538520; b3 = 0.86650 * b3 + w * 0.3104856;
              b4 = 0.55000 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.0168980;
              pd[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
              b6 = w * 0.115926;
            }
            brownBuf = ac.createBuffer(1, nLen, ac.sampleRate);
            const bd = brownBuf.getChannelData(0);
            let last = 0;
            for (let i = 0; i < nLen; i++) {
              const w = Math.random() * 2 - 1;
              last = (last + 0.032 * w) / 1.032;
              bd[i] = clamp(last * 3.4, -1, 1);
            }
          } catch (_) { ac = null; return; }
        }
        if (ac.state === 'suspended') ac.resume().catch(() => {});
      }
      function routeNode(node, pan, vol, at, dur, src, sendRev = true) {
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), at + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        node.connect(g);
        const target = sendRev ? masterGain : compNode;
        if (ac.createStereoPanner) {
          const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(target);
        } else g.connect(target);
        src.start(at); src.stop(at + dur + 0.06);
      }
      const proj = new THREE.Vector3();
      function sfx(kind, x, y, z, power = 1.0) {
        if (!sfxOn || !ac || ac.state !== 'running' || isPageHidden) return;
        const pan = clamp(proj.set(x, y, z).project(camera).x, -0.88, 0.88);
        const now = ac.currentTime;
        if (kind === 'launch') {
          // Deep woody mortar thump + subtle airy ascent whoosh (NO cartoon whistle!)
          const osc = ac.createOscillator(), flt = ac.createBiquadFilter();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(90, now); osc.frequency.exponentialRampToValueAtTime(34, now + 0.19);
          flt.type = 'lowpass'; flt.frequency.value = 180;
          osc.connect(flt); routeNode(flt, pan, 0.24 * power, now, 0.22, osc, false);
          const air = ac.createBufferSource(), af = ac.createBiquadFilter();
          air.buffer = brownBuf; af.type = 'bandpass'; af.Q.value = 0.8;
          af.frequency.setValueAtTime(320, now); af.frequency.exponentialRampToValueAtTime(760, now + 0.58);
          air.connect(af); routeNode(af, pan, 0.038 * power, now + 0.03, 0.65, air, true);
          return;
        }
        if (kind === 'drum') {
          const osc = ac.createOscillator();
          osc.frequency.setValueAtTime(118, now); osc.frequency.exponentialRampToValueAtTime(52, now + 0.24);
          routeNode(osc, pan, 0.26, now, 0.28, osc, true);
          return;
        }
        // Speed-of-sound delay: 150ms - 230ms AFTER visual detonation!
        const at = now + randRange(0.15, 0.23);
        // Sub-bass pressure wave through soft saturation
        const sub = ac.createOscillator(), ws = ac.createWaveShaper();
        sub.type = 'sine'; ws.curve = softCurve;
        sub.frequency.setValueAtTime(82, at); sub.frequency.exponentialRampToValueAtTime(24, at + 0.62);
        sub.connect(ws); routeNode(ws, pan, 0.36 * power, at, 0.72, sub, true);
        // Crisp mid-high crack transient (filtered pink noise)
        const crack = ac.createBufferSource(), cf = ac.createBiquadFilter();
        crack.buffer = pinkBuf; cf.type = 'bandpass'; cf.Q.value = 0.9;
        cf.frequency.setValueAtTime(1650, at); cf.frequency.exponentialRampToValueAtTime(360, at + 0.19);
        crack.connect(cf); routeNode(cf, pan, 0.26 * power, at, 0.24, crack, true);
        // Deep rolling thunder tail (filtered brown noise into stereo ConvolverNode)
        const tail = ac.createBufferSource(), tf = ac.createBiquadFilter();
        tail.buffer = brownBuf; tf.type = 'lowpass';
        tf.frequency.setValueAtTime(540, at + 0.02); tf.frequency.exponentialRampToValueAtTime(88, at + 1.45);
        tail.connect(tf); routeNode(tf, pan, 0.3 * power, at + 0.02, 1.55, tail, true);
        // Delicate staggered crackle micro-pops (0.22s - 1.15s post-burst)
        const pops = 4 + Math.floor(rand() * 4);
        for (let i = 0; i < pops; i++) {
          const ps = ac.createBufferSource(), pf = ac.createBiquadFilter();
          ps.buffer = pinkBuf; pf.type = 'highpass'; pf.frequency.value = randRange(2400, 4800);
          ps.connect(pf);
          routeNode(pf, clamp(pan + randRange(-0.22, 0.22), -0.9, 0.9), randRange(0.035, 0.07) * power, at + randRange(0.22, 1.15), randRange(0.03, 0.065), ps, true);
        }
      }

      // ===== Cinema-Grade Pyrotechnic Engine (Custom GLSL Core+Halo + Continuous LineSegments Streaks!) =====
      function makePyroPointsMat(isText = false) {
        return new THREE.ShaderMaterial({
          uniforms: { uPixelScale: pyroPixelScaleUni },
          vertexShader: `
            attribute vec3 aColor;
            attribute float aSize;
            attribute float aAlpha;
            uniform float uPixelScale;
            varying vec3 vColor;
            varying float vAlpha;
            void main() {
              vColor = aColor;
              vAlpha = aAlpha;
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              gl_PointSize = clamp(aSize * uPixelScale * ${isText ? '0.68' : '1.0'} / max(18.0, -mv.z), ${isText ? '1.8' : '2.0'}, ${isText ? '14.0' : '44.0'});
              gl_Position = projectionMatrix * mv;
            }
          `,
          fragmentShader: `
            varying vec3 vColor;
            varying float vAlpha;
            void main() {
              if (vAlpha <= 0.005) discard;
              vec2 c = gl_PointCoord - vec2(0.5);
              float d2 = dot(c, c) * 4.0;
              if (d2 > 1.0) discard;
              float core = exp(-d2 * ${isText ? '24.0' : '18.0'});
              float halo = exp(-d2 * ${isText ? '7.5' : '3.6'}) * ${isText ? '0.32' : '0.78'};
              vec3 col = mix(vColor, vec3(1.0, 0.99, 0.95), core * ${isText ? '0.52' : '0.85'});
              float a = clamp((core * ${isText ? '1.05' : '1.25'} + halo) * vAlpha, 0.0, 1.0);
              gl_FragColor = vec4(col, a);
            }
          `,
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false
        });
      }

      // Dedicated static/twinkling pool for Sky Text & Sculpted Shapes (NEVER overwrites text!)
      function makeSkyLayer(n, isText = false) {
        const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
        const siz = new Float32Array(n), alp = new Float32Array(n);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
        geo.setAttribute('aSize', new THREE.BufferAttribute(siz, 1));
        geo.setAttribute('aAlpha', new THREE.BufferAttribute(alp, 1));
        const pts = new THREE.Points(geo, makePyroPointsMat(isText));
        pts.frustumCulled = false; scene.add(pts);
        const list = Array.from({ length: n }, () => ({
          on: false, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0,
          r: 1, g: 1, b: 1, sz: 1, hold: 1, life: 2, age: 0, driftY: 0, seed: 0
        }));
        const tc = new THREE.Color();
        let cur = 0;
        return {
          emit(x, y, z, dx, dy, dz, hex, sz, hold, life, driftY = 0.55) {
            tc.setHex(hex);
            const p = list[cur++]; cur %= n;
            p.on = true; p.x = x; p.y = y; p.z = z; p.dx = dx; p.dy = dy; p.dz = dz;
            p.r = tc.r; p.g = tc.g; p.b = tc.b; p.sz = sz; p.hold = hold; p.life = life;
            p.age = 0; p.driftY = driftY; p.seed = rand() * 100.0;
          },
          update(dt) {
            let dirty = false;
            for (let i = 0; i < n; i++) {
              const p = list[i]; if (!p.on) continue;
              dirty = true; p.age += dt;
              if (p.age >= p.life) { p.on = false; alp[i] = 0; continue; }
              const e = easeOutQuart(Math.min(1, p.age / 0.52));
              const fall = Math.max(0, p.age - p.hold);
              const fadeSpan = Math.max(0.12, p.life - p.hold);
              const fU = clamp(fall / fadeSpan, 0, 1);
              let a = Math.pow(1 - fU, 1.35);
              // Gentle organic twinkle during hold + sparkling fade
              const tw = 0.84 + 0.16 * Math.sin(p.age * 16.0 + p.seed);
              if (fU > 0.1) a *= (0.72 + 0.28 * Math.sin(p.age * 28.0 + p.seed * 1.7));
              const hot = Math.max(0, 1 - p.age / 0.18);
              pos[i * 3] = p.x + p.dx * e;
              pos[i * 3 + 1] = p.y + p.dy * e - fall * fall * p.driftY * 0.22 - fall * p.driftY * 0.16;
              pos[i * 3 + 2] = p.z + p.dz * e;
              col[i * 3] = lerp(p.r, 1.0, hot * 0.72);
              col[i * 3 + 1] = lerp(p.g, 0.97, hot * 0.72);
              col[i * 3 + 2] = lerp(p.b, 0.90, hot * 0.72);
              siz[i] = p.sz * (1.0 + hot * 0.85) * (1.0 - fU * 0.35);
              alp[i] = a * tw;
            }
            if (dirty) {
              geo.attributes.position.needsUpdate = true;
              geo.attributes.aColor.needsUpdate = true;
              geo.attributes.aSize.needsUpdate = true;
              geo.attributes.aAlpha.needsUpdate = true;
            }
          },
          clear() {
            for (let i = 0; i < n; i++) list[i].on = false;
            alp.fill(0);
            geo.attributes.aAlpha.needsUpdate = true;
          }
        };
      }
      const textSky = makeSkyLayer(TEXT_SKY_N, true);
      const shapeSky = makeSkyLayer(SHAPE_SKY_N, false);

      // Continuous Glowing Streak-Trail Shell Engine (Incandescent Heads + LineSegments Ribbons!)
      const shPos = new Float32Array(SHELL_MAX * 3), shCol = new Float32Array(SHELL_MAX * 3);
      const shSiz = new Float32Array(SHELL_MAX), shAlp = new Float32Array(SHELL_MAX);
      const shGeo = new THREE.BufferGeometry();
      shGeo.setAttribute('position', new THREE.BufferAttribute(shPos, 3));
      shGeo.setAttribute('aColor', new THREE.BufferAttribute(shCol, 3));
      shGeo.setAttribute('aSize', new THREE.BufferAttribute(shSiz, 1));
      shGeo.setAttribute('aAlpha', new THREE.BufferAttribute(shAlp, 1));
      const shPts = new THREE.Points(shGeo, makePyroPointsMat(false));
      shPts.frustumCulled = false; scene.add(shPts);

      const trVertCount = SHELL_MAX * TRAIL_SEGS * 2;
      const trPos = new Float32Array(trVertCount * 3), trCol = new Float32Array(trVertCount * 3);
      const trGeo = new THREE.BufferGeometry();
      trGeo.setAttribute('position', new THREE.BufferAttribute(trPos, 3));
      trGeo.setAttribute('color', new THREE.BufferAttribute(trCol, 3));
      const trLines = new THREE.LineSegments(trGeo, new THREE.ShaderMaterial({
        vertexShader: `
          attribute vec3 color;
          varying vec3 vColor;
          void main() {
            vColor = color;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec3 vColor;
          void main() {
            float lum = max(vColor.r, max(vColor.g, vColor.b));
            if (lum < 0.025) discard;
            gl_FragColor = vec4(vColor / max(0.001, lum), clamp(lum * 0.92, 0.0, 1.0));
          }
        `,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false
      }));
      trLines.frustumCulled = false; scene.add(trLines);

      const shellPool = Array.from({ length: SHELL_MAX }, () => ({
        on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
        r: 1, g: 1, b: 1, sz: 2.2, life: 1.8, age: 0, grav: 4.5, drag: 0.34,
        strobe: false, willow: false, splitAt: -1, splitCol: 0xffd700,
        histX: new Float32Array(TRAIL_SEGS + 1),
        histY: new Float32Array(TRAIL_SEGS + 1),
        histZ: new Float32Array(TRAIL_SEGS + 1),
        histTimer: 0
      }));
      let shCur = 0;
      const shColor = new THREE.Color();
      function emitPyroStar(x, y, z, vx, vy, vz, hex, sz, life, grav, drag, strobe = false, willow = false, splitAt = -1, splitCol = 0xffd700) {
        shColor.setHex(hex);
        const s = shellPool[shCur++]; shCur %= SHELL_MAX;
        s.on = true; s.x = x; s.y = y; s.z = z; s.vx = vx; s.vy = vy; s.vz = vz;
        s.r = shColor.r; s.g = shColor.g; s.b = shColor.b; s.sz = sz;
        s.life = life; s.age = 0; s.grav = grav; s.drag = drag;
        s.strobe = strobe; s.willow = willow; s.splitAt = splitAt; s.splitCol = splitCol; s.histTimer = 0;
        for (let k = 0; k <= TRAIL_SEGS; k++) { s.histX[k] = x; s.histY[k] = y; s.histZ[k] = z; }
      }
      function updateShellPool(dt) {
        let dirty = false;
        for (let i = 0; i < SHELL_MAX; i++) {
          const s = shellPool[i];
          const base = i * TRAIL_SEGS * 6;
          if (!s.on) continue;
          dirty = true;
          s.age += dt;
          if (s.age >= s.life) {
            s.on = false; shAlp[i] = 0;
            for (let k = 0; k < TRAIL_SEGS * 6; k++) trCol[base + k] = 0;
            continue;
          }
          const u = s.age / s.life;
          const dg = Math.pow(1 - s.drag, dt * 6);
          s.vx *= dg; s.vz *= dg; s.vy = s.vy * dg - s.grav * dt;
          s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;

          // True mid-air Crossette sub-burst split!
          if (s.splitAt > 0 && s.age >= s.splitAt) {
            const sx = s.x, sy = s.y, sz = s.z, sc = s.splitCol;
            s.splitAt = -1;
            for (let j = 0; j < 4; j++) {
              const a = (j / 4) * Math.PI * 2 + rand() * 0.4;
              emitPyroStar(sx, sy, sz, Math.cos(a) * 6.5, randRange(1.2, 4.5), Math.sin(a) * 6.5, sc, 2.0, randRange(0.75, 1.05), 4.6, 0.35, true, false);
            }
          }

          s.histTimer += dt;
          if (s.histTimer >= 0.022) {
            s.histTimer = 0;
            for (let k = TRAIL_SEGS; k > 0; k--) {
              s.histX[k] = s.histX[k - 1]; s.histY[k] = s.histY[k - 1]; s.histZ[k] = s.histZ[k - 1];
            }
          }
          s.histX[0] = s.x; s.histY[0] = s.y; s.histZ[0] = s.z;

          const hot = Math.max(0, 1 - s.age / 0.14);
          const cool = clamp((u - (s.willow ? 0.35 : 0.52)) / 0.5, 0, 1);
          let a = Math.pow(1 - u, s.willow ? 1.05 : 1.32);
          if (s.strobe && u > 0.58) a *= (Math.sin(s.age * 52.0 + i * 2.7) > 0.1 ? 1.25 : 0.22);
          const rr = lerp(lerp(s.r, 1.0, hot * 0.85), 1.0, cool * 0.35);
          const gg = lerp(lerp(s.g, 0.96, hot * 0.85), s.willow ? 0.62 : 0.52, cool * 0.55);
          const bb = lerp(lerp(s.b, 0.88, hot * 0.85), s.willow ? 0.14 : 0.16, cool * 0.68);

          shPos[i * 3] = s.x; shPos[i * 3 + 1] = s.y; shPos[i * 3 + 2] = s.z;
          shCol[i * 3] = rr; shCol[i * 3 + 1] = gg; shCol[i * 3 + 2] = bb;
          shSiz[i] = s.sz * (1.0 + hot * 0.95) * (1.0 - u * 0.38);
          shAlp[i] = a;

          for (let k = 0; k < TRAIL_SEGS; k++) {
            const vo = base + k * 6;
            trPos[vo] = s.histX[k]; trPos[vo + 1] = s.histY[k]; trPos[vo + 2] = s.histZ[k];
            trPos[vo + 3] = s.histX[k + 1]; trPos[vo + 4] = s.histY[k + 1]; trPos[vo + 5] = s.histZ[k + 1];
            const f0 = Math.pow(1 - k / TRAIL_SEGS, 1.35) * a * (s.willow ? 0.92 : 0.78);
            const f1 = Math.pow(1 - (k + 1) / TRAIL_SEGS, 1.35) * a * (s.willow ? 0.92 : 0.78);
            trCol[vo] = rr * f0; trCol[vo + 1] = gg * f0; trCol[vo + 2] = bb * f0;
            trCol[vo + 3] = rr * f1; trCol[vo + 4] = gg * f1; trCol[vo + 5] = bb * f1;
          }
        }
        if (dirty) {
          shGeo.attributes.position.needsUpdate = true;
          shGeo.attributes.aColor.needsUpdate = true;
          shGeo.attributes.aSize.needsUpdate = true;
          shGeo.attributes.aAlpha.needsUpdate = true;
          trGeo.attributes.position.needsUpdate = true;
          trGeo.attributes.color.needsUpdate = true;
        }
      }
      function clearShellPool() {
        for (let i = 0; i < SHELL_MAX; i++) shellPool[i].on = false;
        shAlp.fill(0); trCol.fill(0);
        shGeo.attributes.aAlpha.needsUpdate = true;
        trGeo.attributes.color.needsUpdate = true;
      }

      // Dynamic Sky-Bloom Flash Sprites behind major bursts (real atmospheric illumination!)
      const skyFlashPool = Array.from({ length: 10 }, () => {
        const sp = makeGlowSprite(0xffd27a, 46, 0.0);
        sp.material.fog = false; sp.visible = false; scene.add(sp);
        return { sp, age: 9, dur: 0.55, baseOp: 0.42, baseSc: 44 };
      });
      let sfCur = 0;
      function triggerSkyBloom(x, y, z, hex, sc = 44, op = 0.42, dur = 0.55) {
        const f = skyFlashPool[sfCur++ % skyFlashPool.length];
        f.sp.position.set(x, y, z); f.sp.material.color.setHex(hex);
        f.sp.visible = true; f.age = 0; f.dur = dur; f.baseOp = op; f.baseSc = sc;
      }

      const timber = stdMat(0x6b4428, 0.9), steel = stdMat(0x2a2f38, 0.45, 0.6), band = stdMat(0xc8202a, 0.6), goldBand = stdMat(0xf2b928, 0.4, 0.4);
      const beamGeo = new THREE.BoxGeometry(3, 0.35, 0.4), tubeGeo = new THREE.CylinderGeometry(0.27, 0.3, 2, 10), ringGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.18, 10);
      const mortars = [[-40, -10], [40, -10], [-24, -34], [24, -34], [-38, 8], [38, 10]].map(([x, z]) => {
        const g = new THREE.Group(), y = groundY(x, z);
        g.position.set(x, y, z);
        [-0.5, 0.5].forEach((bz) => { const b = new THREE.Mesh(beamGeo, timber); b.position.set(0, 0.3, bz); g.add(b); });
        [-1, 0, 1].forEach((k) => {
          const t = new THREE.Group(); t.position.set(k * 0.9, 0.3, 0); t.rotation.z = -k * 0.22;
          [[tubeGeo, steel, 1], [ringGeo, band, 0.7], [ringGeo, goldBand, 1.9]].forEach(([geo, m, h]) => { const o = new THREE.Mesh(geo, m); o.position.y = h; t.add(o); });
          g.add(t);
        });
        islandRoot.add(g);
        registerAsm(g, 3.6, 1.4, 'rise', y);
        const flash = makeGlowSprite(0xffc966, 3.8, 0.95), smoke = makeGlowSprite(0x9aa0aa, 2.5, 0.34);
        flash.position.set(x, y + 2.6, z); smoke.position.copy(flash.position); flash.visible = smoke.visible = false;
        scene.add(flash, smoke);
        return { x, y: y + 2.4, z, flash, smoke, age: 9 };
      });

      const rockets = Array.from({ length: 48 }, () => ({ s: makeGlowSprite(0xffe099, 1.85, 1), t: 1, dur: 1.05, done: null }));
      rockets.forEach((r) => { r.s.visible = false; scene.add(r.s); });
      let rocketCur = 0, mortarCur = 0;
      function launch(x, y, z, done, dur = 1.05) {
        const r = rockets[rocketCur++ % rockets.length], m = mortars[mortarCur++ % mortars.length];
        Object.assign(r, { m, x, y, z, t: 0, dur, done });
        m.age = 0; sfx('launch', m.x, m.y, m.z, 0.88);
      }

      function pulseRiverFlash(hex, amt = 0.45) {
        if (!isDarkMode) return;
        riverUniforms.uFlashCol.value.setHex(hex);
        riverUniforms.uFlashAmt.value = Math.min(0.92, Math.max(riverUniforms.uFlashAmt.value, amt));
      }

      // Golden-Angle Fibonacci Sphere for photorealistic symmetric firework shells!
      const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
      function burstShell(x, y, z, colors, style = 'chrys') {
        const c0 = colors[0] || 0xffd700;
        const c1 = colors[1 % colors.length] || 0xffffff;
        pulseRiverFlash(c0, style === 'willow' ? 0.62 : 0.44);
        triggerSkyBloom(x, y, z, c0, style === 'willow' ? 58 : 44, isDarkMode ? 0.44 : 0.08, 0.62);
        camShakePower = Math.min(0.42, camShakePower + 0.09);
        sfx('boom', x, y, z, style === 'willow' ? 1.12 : 0.96);

        if (style === 'ring') {
          // Saturn Double Concentric Ring + incandescent pearl core
          for (let ringIdx = 0; ringIdx < 2; ringIdx++) {
            const cnt = ringIdx === 0 ? 44 : 28, spd = ringIdx === 0 ? 17.5 : 10.5;
            const tilt = ringIdx === 0 ? 0.48 : -0.72;
            const col = colors[ringIdx % colors.length];
            for (let i = 0; i < cnt; i++) {
              const a = (i / cnt) * Math.PI * 2;
              emitPyroStar(x, y, z, Math.cos(a) * spd, Math.sin(a) * spd * Math.cos(tilt), Math.sin(a) * spd * Math.sin(tilt), col, 2.5, 1.85, 3.0, 0.30, ringIdx === 0 && i % 3 === 0, false);
            }
          }
          for (let i = 0; i < 18; i++) {
            const yN = 1 - (i / 17) * 2, rad = Math.sqrt(Math.max(0, 1 - yN * yN)), th = GOLDEN_ANGLE * i;
            emitPyroStar(x, y, z, Math.cos(th) * rad * 6.5, yN * 6.5, Math.sin(th) * rad * 6.5, 0xfff5d6, 2.6, 1.25, 2.8, 0.32, true, false);
          }
          return;
        }
        if (style === 'crossette') {
          const cnt = 14;
          for (let i = 0; i < cnt; i++) {
            const yN = 1 - (i / (cnt - 1)) * 2, rad = Math.sqrt(Math.max(0, 1 - yN * yN)), th = GOLDEN_ANGLE * i;
            emitPyroStar(x, y, z, Math.cos(th) * rad * 15.5, yN * 15.5 + 1.8, Math.sin(th) * rad * 15.5, c0, 2.9, 1.65, 3.8, 0.32, false, false, 0.52 + rand() * 0.16, c1);
          }
          return;
        }
        if (style === 'palm') {
          for (let arm = 0; arm < 10; arm++) {
            const a = (arm / 10) * Math.PI * 2, el = randRange(0.28, 0.78);
            const spd = randRange(15.0, 19.5);
            for (let k = 0; k < 6; k++) {
              const f = 0.48 + k * 0.11;
              emitPyroStar(x, y, z, Math.cos(a) * Math.cos(el) * spd * f, Math.sin(el) * spd * f + 3.0, Math.sin(a) * Math.cos(el) * spd * f, k === 5 ? c1 : 0xffd166, 2.6, 2.35, 5.4, 0.38, k >= 4, true);
            }
          }
          return;
        }
        const isWillow = style === 'willow';
        const isPeony = style === 'peony';
        const cnt = isWillow ? 68 : (isPeony ? 80 : 68);
        for (let i = 0; i < cnt; i++) {
          const yN = 1 - (i / (cnt - 1)) * 2, rad = Math.sqrt(Math.max(0, 1 - yN * yN)), th = GOLDEN_ANGLE * i;
          const jitter = randRange(0.92, 1.08);
          const spd = (isWillow ? randRange(11.5, 16.5) : (isPeony ? (i < 30 ? 9.2 : 16.8) : 16.2)) * jitter;
          const col = isPeony ? (i < 30 ? c1 : c0) : (isWillow ? (i % 3 === 0 ? 0xfff0b3 : 0xffc84d) : colors[i % colors.length]);
          emitPyroStar(
            x, y, z,
            Math.cos(th) * rad * spd,
            yN * spd + (isWillow ? 3.2 : 1.4),
            Math.sin(th) * rad * spd,
            col,
            isWillow ? 2.5 : 2.6,
            isWillow ? randRange(2.4, 3.35) : randRange(1.45, 2.05),
            isWillow ? 5.2 : 3.5,
            isWillow ? 0.42 : 0.28,
            i % 4 === 0,
            isWillow
          );
        }
      }
      function spawnFireworkBurst(x, y, z, colors, _count, style = 'chrys') {
        launch(x, y, z, () => burstShell(x, y, z, colors, style), 1.0);
      }

      // Higher-resolution crisp Sky Text canvas (1280x360) with bold Vietnamese diacritics!
      const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 360;
      const g2 = cv.getContext('2d');
      function textShape(text) {
        const words = text.split(' ');
        let lines = [text];
        if (text.length > 26) {
          let best = Infinity;
          for (let i = 1; i < words.length; i++) {
            const two = [words.slice(0, i).join(' '), words.slice(i).join(' ')], m = Math.max(two[0].length, two[1].length);
            if (m < best) { best = m; lines = two; }
          }
        }
        let size = text.length < 3 ? 290 : 138;
        const font = () => { g2.font = '800 ' + size + 'px "Plus Jakarta Sans","Playfair Display",sans-serif'; };
        for (font(); lines.some((l) => g2.measureText(l).width > 1210); font()) size -= 4;
        g2.clearRect(0, 0, 1280, 360); g2.fillStyle = '#fff'; g2.strokeStyle = '#fff'; g2.lineWidth = text.length < 3 ? 8 : 3.5;
        g2.textAlign = 'center'; g2.textBaseline = 'middle';
        lines.forEach((l, i) => {
          const ly = 180 + (i - (lines.length - 1) / 2) * size * 1.32;
          g2.strokeText(l, 640, ly); g2.fillText(l, 640, ly);
        });
        const d = g2.getImageData(0, 0, 1280, 360).data, k = text.length < 3 ? 0.088 : 0.068, max = TEXT_SKY_N * 0.88;
        let pts, step = 4;
        do {
          pts = [];
          for (let y = 0; y < 360; y += step) for (let x = 0; x < 1280; x += step) if (d[(y * 1280 + x) * 4 + 3] > 140) pts.push([(x - 640) * k, (180 - y) * k]);
          step++;
        } while (pts.length > max);
        return pts;
      }
      const right = new THREE.Vector3();
      function paintLayer(layer, pts, sx, y, colors, ptSize, hold, life, driftY, flash, clearFirst = false) {
        if (clearFirst) layer.clear();
        right.setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
        const cx = right.x * sx, cz = right.z * sx;
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          layer.emit(cx, y, cz, right.x * p[0], p[1], right.z * p[0], p[2] || colors[i % colors.length], p[3] || ptSize, hold, life, driftY);
        }
        if (flash) {
          pulseRiverFlash(colors[0] || 0xffd27a, 0.48);
          triggerSkyBloom(cx, y, cz, colors[0] || 0xffd27a, 62, isDarkMode ? 0.28 : 0.05, 0.85);
        }
        sfx('boom', cx, y, cz, 0.94);
      }
      function textShot(pts, sx, y, colors, hold, life, dur = 1.05) {
        right.setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
        launch(right.x * sx, y, right.z * sx, () => paintLayer(textSky, pts, sx, y, colors, pts.length < 400 ? 4.4 : 3.45, hold, life, 0.42, true, true), dur);
      }
      function shapeShot(pts, sx, y, colors, hold, life, dur = 1.15) {
        right.setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
        launch(right.x * sx, y, right.z * sx, () => paintLayer(shapeSky, pts, sx, y, colors, 3.3, hold, life, 0.65, true, false), dur);
      }
      function heart(dayContrast = false, scale = 1.48) {
        const out = [];
        // Crisp double luminous ribbon contour
        for (let r = 0; r < 2; r++) {
          const cnt = r === 0 ? 120 : 84;
          const sc = (r === 0 ? 0.42 : 0.34) * scale;
          for (let i = 0; i < cnt; i++) {
            const t = (i / cnt) * Math.PI * 2;
            const col = dayContrast
              ? (r === 0 ? 0x9e0b2b : 0xd90429)
              : (r === 0 ? (i % 2 ? 0xff2e63 : 0xff7aa2) : 0xffe0eb);
            out.push([16 * Math.pow(Math.sin(t), 3) * sc, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * sc, col, r === 0 ? 3.5 : 2.6]);
          }
        }
        // Soft golden twinkling dust heart core
        for (let i = 0; i < 64; i++) {
          const t = rand() * Math.PI * 2, sc = randRange(0.06, 0.28) * scale;
          out.push([16 * Math.pow(Math.sin(t), 3) * sc, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * sc, dayContrast ? 0xb8860b : 0xffd67a, 2.3]);
        }
        return out;
      }
      function rose(dayContrast = false, scale = 1.48) {
        const p = [];
        for (let L = 1; L <= 4; L++) for (let i = 0; i < L * 28; i++) {
          const a = (i / (L * 28)) * Math.PI * 2, r = L * 1.42 * scale * (0.76 + 0.24 * Math.abs(Math.cos(2.5 * a + L * 0.9)));
          const col = dayContrast
            ? (L < 2 ? 0xd90429 : L % 2 ? 0x800f2f : 0xa4133c)
            : (L < 2 ? 0xff9ec2 : L % 2 ? 0xd90438 : 0xff3b6b);
          p.push([Math.cos(a) * r, Math.sin(a) * r * 0.88, col, L === 4 ? 3.2 : 2.7]);
        }
        for (let i = 0; i < 36; i++) p.push([Math.cos(i * 0.45) * i * 0.032 * scale, Math.sin(i * 0.45) * i * 0.028 * scale, dayContrast ? 0xd4a017 : 0xffe0ec, 2.9]);
        // Graceful curving emerald stem & 2 sculpted leaves
        for (let k = 0; k < 20; k++) {
          const f = k / 19;
          p.push([Math.sin(f * Math.PI * 0.6) * 0.85 * scale, (-5.6 - f * 4.2) * scale, 0x22c55e, 2.6]);
        }
        for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 28; i++) {
          const a = (i / 28) * Math.PI * 2;
          p.push([s * (3.1 + Math.cos(a) * 2.1) * scale, (-5.6 + Math.sin(a) * 0.95 - Math.cos(a) * 0.75) * scale, 0x1fbf6a, 2.6]);
        }
        return p;
      }

      // ===== Unified Public 26s Night Opening Show (ZERO personal Thanh Tiền message!) =====
      const hues = [0xffd23f, 0xff3b6b, 0x2ee6ff, 0x3ef095, 0xff85c0, 0xffa31a, 0xb87cff];
      const openingEvents = [];
      const addOpen = (t, fn) => openingEvents.push({ t: Math.max(0, t - 1.0), fn });
      const openFlank = (t, style) => addOpen(t, () => [-1, 1].forEach((s) => spawnFireworkBurst(s * 38, 36 + randRange(-2, 4), -10, FINALE_PALETTES[Math.floor(rand() * FINALE_PALETTES.length)], 68, style)));
      for (let n = 10; n >= 0; n--) {
        const t = 11.2 - n;
        addOpen(t, () => textShot(textShape(String(n)), 0, 50, [hues[n % 7], hues[n % 7], 0xfff5d4], 0.56, 1.05, 0.95));
        if (n % 2 === 0 || n === 1) openFlank(t, n % 3 === 0 ? 'palm' : (n === 10 || n === 0 ? 'crossette' : 'willow'));
      }
      addOpen(12.6, () => textShot(textShape('Happy Lunar New Year 2027'), 0, 51, hues, 3.8, 5.5, 1.05));
      openFlank(13.2, 'ring');
      openFlank(15.2, 'willow');
      openFlank(17.0, 'crossette');
      addOpen(18.6, () => textShot(textShape('Chúc bạn một năm gặt hái được nhiều thành công trong cuộc sống!'), 0, 51, [0xffdc73, 0xffc845, 0xfff4cc], 5.6, 7.6, 1.05));
      [19.2, 21.4, 23.6, 25.4].forEach((t, i) => openFlank(t, ['chrys', 'willow', 'ring', 'palm'][i % 4]));
      openingEvents.sort((a, b) => a.t - b.t);

      const openingShow = { active: false, done: false, t: 0, idx: 0, ambientTimer: 0 };
      function startOpeningShow() {
        openingShow.active = true; openingShow.done = false; openingShow.t = 0; openingShow.idx = 0; openingShow.ambientTimer = 0;
      }

      // ===== Secret "Thanh Tiền" Zoom Easter Egg (Silky 4.6s Glide-Out + Poetic 19.5s Tribute!) =====
      const tributeShow = {
        active: false, t: 0, idx: 0, events: [],
        cooldown: 0, holdZoomTimer: 0,
        camOwning: false, startRadius: 0, startPhi: 1.12, startTheta: 0.22, startTargetY: 14.2, endTheta: 0.22
      };
      function startSecretTribute() {
        // Clear any lingering opening text immediately so ZERO ghosting overlaps behind Tiền's message!
        textSky.clear(); shapeSky.clear(); clearShellPool();
        openingShow.active = false; openingShow.done = true; openingShow.ambientTimer = 0;

        tributeShow.active = true; tributeShow.t = 0; tributeShow.idx = 0;
        tributeShow.cooldown = 28.0; tributeShow.holdZoomTimer = 0;
        tributeShow.camOwning = true;
        tributeShow.startRadius = camRadius; tributeShow.startPhi = camPhi;
        tributeShow.startTheta = camTheta; tributeShow.startTargetY = targetCenter.y;
        // Shortest angular wrap so camera NEVER spins wildly around 360°!
        let dTheta = 0.22 - (camTheta % (Math.PI * 2));
        if (dTheta > Math.PI) dTheta -= Math.PI * 2;
        if (dTheta < -Math.PI) dTheta += Math.PI * 2;
        tributeShow.endTheta = camTheta + dTheta;

        const dayContrast = !isDarkMode;
        const msgCols = dayContrast ? [0x9e0b2b, 0xb8860b, 0x7f1111] : [0xffc2d1, 0xff4d73, 0xfff4f0];
        const ev = [];
        const addTrib = (t, fn) => ev.push({ t, fn });

        // Act I (1.4s-3.6s): Soft golden brocade prelude while camera glides smoothly away from the boat
        addTrib(1.4, () => {
          spawnFireworkBurst(-34, 38, -10, [0xffd76a, 0xfff0b8, 0xffb347], 68, 'willow');
          spawnFireworkBurst(34, 38, -10, [0xffd76a, 0xfff0b8, 0xffb347], 68, 'willow');
        });
        // Act II (3.4s-4.8s): Lush giant symmetrical Heart & Rose framing the open sky
        addTrib(3.2, () => {
          shapeShot(heart(dayContrast, 1.48), -38, 42, msgCols, 2.2, 4.2, 1.25);
          shapeShot(rose(dayContrast, 1.48), 38, 43, msgCols, 2.2, 4.2, 1.25);
        });
        // Act III (4.6s -> bursts right as 4.6s camera glide settles into majestic panorama!):
        // Crystal-clear rose-gold message lingering gracefully for 9.5 seconds!
        addTrib(4.5, () => textShot(textShape('Chúc cho cô gái tên Tiền có một năm mới thật bình an!'), 0, 52, msgCols, 9.2, 13.0, 1.15));

        // Act IV (7.2s-16.2s): Unhurried poetic waves of sculpted Roses, Hearts & Kamuro golden willows
        [7.2, 10.0, 12.8, 15.6].forEach((tt, i) => {
          addTrib(tt, () => {
            const leftIsRose = i % 2 === 0;
            shapeShot(leftIsRose ? rose(dayContrast, 1.38) : heart(dayContrast, 1.42), -42 - (i % 2) * 5, 38 + (i % 2) * 7, msgCols, 2.4, 4.6, 1.2);
            shapeShot(leftIsRose ? heart(dayContrast, 1.42) : rose(dayContrast, 1.38), 42 + (i % 2) * 5, 39 + ((i + 1) % 2) * 7, msgCols, 2.4, 4.6, 1.2);
            if (i === 1 || i === 3) {
              spawnFireworkBurst(i === 1 ? -26 : 26, 30, -14, [0xffd76a, 0xff9ec2, 0xffffff], 68, 'willow');
            }
          });
        });

        ev.sort((a, b) => a.t - b.t);
        tributeShow.events = ev;
        if (dayContrast) {
          for (let i = 0; i < Math.min(80, PETAL_COUNT); i++) {
            const p = petals[Math.floor(rand() * PETAL_COUNT)];
            p.x = randRange(-26, 26); p.y = randRange(14, 38); p.z = randRange(-18, 18);
          }
        }
      }

      function showUpdate(time, dt) {
        // Moored Hero Boat wakes stay hidden permanently
        heroBoatObj.wakeL.visible = heroBoatObj.wakeR.visible = false;

        if (isDarkMode && isBuilding && buildTime >= BUILD_DONE_AT && !tributeShow.active) {
          if (!openingShow.active && !openingShow.done) startOpeningShow();
          if (openingShow.active) {
            openingShow.t += dt;
            while (openingShow.idx < openingEvents.length && openingEvents[openingShow.idx].t <= openingShow.t) {
              openingEvents[openingShow.idx++].fn();
            }
            if (openingShow.t >= 27.5 && openingShow.idx >= openingEvents.length) {
              openingShow.active = false; openingShow.done = true; openingShow.ambientTimer = 0;
            }
          } else if (openingShow.done) {
            openingShow.ambientTimer += dt;
            if (openingShow.ambientTimer > 4.2) {
              openingShow.ambientTimer = 0;
              const style = ['chrys', 'willow', 'palm', 'peony', 'ring', 'crossette'][Math.floor(rand() * 6)];
              spawnFireworkBurst(randRange(-34, 34), randRange(34, 48), randRange(-18, 10), FINALE_PALETTES[Math.floor(rand() * FINALE_PALETTES.length)], 68, style);
            }
          }
        }

        if (tributeShow.active) {
          tributeShow.t += dt;
          while (tributeShow.idx < tributeShow.events.length && tributeShow.events[tributeShow.idx].t <= tributeShow.t) {
            tributeShow.events[tributeShow.idx++].fn();
          }
          if (tributeShow.t >= 19.6 && tributeShow.idx >= tributeShow.events.length) {
            tributeShow.active = false; tributeShow.camOwning = false;
          }
        }

        for (let i = 0; i < rockets.length; i++) {
          const r = rockets[i];
          r.s.visible = !!r.done;
          if (!r.done) continue;
          r.t += dt / (r.dur || 1.05);
          const u = Math.min(1, r.t), e = easeOutCubic(u);
          const px = lerp(r.m.x, r.x, u), py = lerp(r.m.y, r.y, e) + Math.sin(u * Math.PI) * 3.8, pz = lerp(r.m.z, r.z, u);
          r.s.position.set(px, py, pz);
          emitPyroStar(px, py, pz, randRange(-0.8, 0.8), randRange(-1.8, -0.3), randRange(-0.8, 0.8), 0xffcb6b, 1.5, 0.32, 1.4, 0.2, false, true);
          if (u >= 1) { const f = r.done; r.done = null; r.s.visible = false; f(); }
        }
        for (let i = 0; i < mortars.length; i++) {
          const m = mortars[i];
          m.age += dt;
          m.flash.visible = m.age < 0.14; m.smoke.visible = m.age < 1.1;
          m.smoke.position.y = m.y + 0.2 + m.age * 2.2; m.smoke.scale.setScalar(1 + m.age * 2.8);
          m.smoke.material.opacity = 0.34 * Math.max(0, 1 - m.age);
        }
        for (let i = 0; i < skyFlashPool.length; i++) {
          const f = skyFlashPool[i]; if (f.age >= f.dur) { f.sp.visible = false; continue; }
          f.age += dt; const u = f.age / f.dur;
          f.sp.scale.setScalar(f.baseSc * (0.7 + u * 0.55));
          f.sp.material.opacity = f.baseOp * Math.pow(1 - u, 2.2);
        }
        textSky.update(dt); shapeSky.update(dt); updateShellPool(dt);
      }
      function resetShow(resetCooldown = false) {
        openingShow.active = false; openingShow.done = false; openingShow.t = 0; openingShow.idx = 0; openingShow.ambientTimer = 0;
        tributeShow.active = false; tributeShow.t = 0; tributeShow.idx = 0; tributeShow.camOwning = false; tributeShow.holdZoomTimer = 0;
        if (resetCooldown) tributeShow.cooldown = 0;
        textSky.clear(); shapeSky.clear(); clearShellPool();
        skyFlashPool.forEach((f) => { f.age = 9; f.sp.visible = false; });
        rockets.forEach((r) => { r.done = null; r.t = 1; r.s.visible = false; });
        mortars.forEach((m) => { m.age = 9; m.flash.visible = m.smoke.visible = false; });
        fxAge = 9; lampAge = 99; leap = 0; pondBoost = 0;
        sparks.visible = false; ring.material.opacity = 0; toast.style.opacity = '0'; clearTimeout(tapTimer);
      }

      function onPointerUp(e) {
        if (!activePointers.has(e.pointerId)) return;
        activePointers.delete(e.pointerId);
        if (activePointers.size === 0) {
          isDragging = false; const now = performance.now();
          const dbl = now - lastTapTime < 280;
          if (dbl && hasStarted) triggerCelebrationBurst();
          lastTapTime = now;
          if (sfxOn) unlockAudio();
          if (e.type === 'pointerup') { if (dbl) clearTimeout(tapTimer); else onTap(e); }
        }
      }
      addTrackedListener(renderer.domElement, 'pointerup', onPointerUp);
      addTrackedListener(renderer.domElement, 'pointercancel', onPointerUp);
      addTrackedListener(renderer.domElement, 'wheel', (e) => {
        if (!hasStarted) return;
        dismissHint(); cinematicActive = false; tributeShow.camOwning = false;
        targetRadius = clamp(targetRadius + e.deltaY * 0.09, 32, 460);
      }, { passive: true });

      // =========================================================================
      // 13. SEQUENTIAL CHRISTMAS-STYLE INTRO -> 6-ACT CINEMATIC BUILD -> ANIMATE
      // =========================================================================
      let hasStarted = false, isBuilding = false, buildTime = 0, allAsmSettled = false, boatSigShown = false;
      let shadowsFrozen = false;
      let isPageHidden = false;

      addTrackedListener(document, 'visibilitychange', () => {
        isPageHidden = document.hidden;
        if (!isPageHidden && !disposed) { lastTime = performance.now(); if (!rafId) rafId = requestAnimationFrame(animate); }
      });

      function resetSceneForBuild() {
        resetShow(true);
        clearIntroTimers();
        isBuilding = false; buildTime = 0; allAsmSettled = false; boatSigShown = false;
        shadowsFrozen = false;
        bloomUni.value = 0;
        if (renderer.shadowMap.enabled) { renderer.shadowMap.autoUpdate = false; }
        flagMesh.visible = false; flagMesh.scale.set(0.02, 1, 1); flagMesh.position.y = 14.0;
        if (heroBoatObj.sigWrap) heroBoatObj.sigWrap.visible = false;
        lotusMesh.visible = lotusFlameMesh.visible = false; fairyMesh.visible = false; skyLanternMesh.visible = false;
        for (let i = 0; i < childSparklers.length; i++) { childSparklers[i].glow.visible = childSparklers[i].core.visible = false; }
        coreGroup.visible = true; coreGroup.scale.setScalar(1); coreGroup.position.y = 14.0;
        skyBeam.visible = false; beamMat.opacity = 0;
        groundRune1.visible = false; groundRune2.visible = false; gRuneMat1.opacity = 0; gRuneMat2.opacity = 0;
        for (let i = 0; i < comets.length; i++) comets[i].group.visible = false;
        for (let i = 0; i < cometTrails.length; i++) cometTrails[i].active = false;
        cometTrailMesh.visible = false;
        for (let i = 0; i < asmGroups.length; i++) {
          const it = asmGroups[i]; it.settled = false; it.obj.visible = false; it.obj.scale.set(1, 1, 1); it.obj.rotation.y = it.origRy;
        }
        for (let b = 0; b < instAsmBatches.length; b++) {
          const batch = instAsmBatches[b]; batch.allSettled = false;
          for (let i = 0; i < batch.items.length; i++) {
            batch.items[i].settled = false; tmpDummy.scale.set(0.0001, 0.0001, 0.0001); tmpDummy.updateMatrix(); batch.mesh.setMatrixAt(i, tmpDummy.matrix);
          }
          batch.mesh.instanceMatrix.needsUpdate = true;
        }
        for (let i = 0; i < lanternPositions.length; i++) {
          tmpDummy.scale.set(0.0001, 0.0001, 0.0001); tmpDummy.updateMatrix(); lanternBulbs.setMatrixAt(i, tmpDummy.matrix); lanternHalos[i].visible = false;
        }
        lanternBulbs.instanceMatrix.needsUpdate = true;
        applyTheme(isDarkMode);
      }

      // STRICT SEQUENTIAL INTRO (IDENTICAL TO CHRISTMAS!):
      // Text plays in calm sky FIRST -> exits completely -> ONLY THEN does beam & 6-act build begin!
      function playIntroAndBuild() {
        resetSceneForBuild();
        cinematicActive = true;
        targetCenter.set(0, 14.2, 1.5);
        camTheta = -0.58; camPhi = 1.24; targetPhi = 1.24;
        camRadius = clamp(baseFitRadius * 0.62, 42, 460);
        targetRadius = camRadius;
        hintDismissed = false;
        uiPatch({ showBrand: false, showCountdown: false, showHint: false, introState: 'reset' });

        introTimers.push(trackTimeout(() => {
          uiPatch({ introState: 'show' });
        }, 80));

        introTimers.push(trackTimeout(() => {
          uiPatch({ introState: 'exit' });
        }, 2250));

        // Wait until the 0.85s CSS exit transition finishes completely BEFORE firing sky beam & build!
        introTimers.push(trackTimeout(() => {
          isBuilding = true;
          triggerFlash(isDarkMode ? 0.34 : 0.2, 200);
        }, 3250));

        introTimers.push(trackTimeout(() => {
          uiPatch({ showBrand: true, showCountdown: true });
        }, 3850));

        introTimers.push(trackTimeout(() => {
          if (!hintDismissed) uiPatch({ showHint: true });
        }, 12200));

        introTimers.push(trackTimeout(() => dismissHint(), 20200));
      }

      function triggerStart(withMusic) {
        sfxOn = !!withMusic; if (sfxOn) unlockAudio();
        if (hasStarted) return;
        hasStarted = true;
        if (withMusic) { userMuted = false; startMusic(); } else userMuted = true;
        playIntroAndBuild();
      }

      let lastTime = performance.now(), elapsed = 0;
      const boatNdc = new THREE.Vector3();
      function animate(now) {
        if (disposed || isPageHidden) { rafId = 0; return; }
        rafId = requestAnimationFrame(animate);
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
        lastTime = now; elapsed += dt; const time = elapsed;

        if (isBuilding) buildTime += dt * (buildTime < BUILD_DONE_AT ? BUILD_SPEED_SCALE : 1.0);
        if (tributeShow.cooldown > 0) tributeShow.cooldown = Math.max(0, tributeShow.cooldown - dt);
        riverUniforms.uTime.value = time;
        riverUniforms.uFlashAmt.value = Math.max(0, riverUniforms.uFlashAmt.value - dt * 0.72);
        vnFlagUniforms.uTime.value = time + Math.sin(time * 0.7) * 0.45;
        bloomUni.value = buildTime;

        // SILKY C2 SMOOTHERSTEP CAMERA CURVES (ZERO secondary lag fighting moving targets!)
        if (tributeShow.camOwning && tributeShow.active) {
          const gp = clamp(tributeShow.t / 4.6, 0, 1);
          const eg = smootherstep(gp);
          camRadius = lerp(tributeShow.startRadius, clamp(baseFitRadius * 1.03, 42, 460), eg);
          targetRadius = camRadius;
          camPhi = lerp(tributeShow.startPhi, 1.12, eg);
          targetPhi = camPhi;
          camTheta = lerp(tributeShow.startTheta, tributeShow.endTheta, eg);
          targetCenter.y = lerp(tributeShow.startTargetY, 15.8, eg);
          if (gp >= 1) tributeShow.camOwning = false;
        } else if (cinematicActive && isBuilding) {
          const p = clamp(buildTime / BUILD_DONE_AT, 0, 1), e = smootherstep(p);
          camTheta = lerp(-0.58, 0.24, e);
          camPhi = lerp(1.24, 1.12, e); targetPhi = camPhi;
          camRadius = clamp(baseFitRadius * lerp(0.62, 1.0, e), 42, 460); targetRadius = camRadius;
          targetCenter.y = lerp(10.5, 14.2, e);
          if (p >= 1) cinematicActive = false;
        } else if (!isDragging) {
          camTheta += (hasStarted ? 0.068 : 0.05) * dt + thetaVel;
          thetaVel *= Math.pow(0.04, dt);
          camPhi += (targetPhi - camPhi) * Math.min(1, dt * 5.8);
          camRadius += (targetRadius - camRadius) * Math.min(1, dt * 5.0);
          if (!tributeShow.active) targetCenter.y += (14.2 - targetCenter.y) * Math.min(1, dt * 1.4);
        } else {
          camPhi += (targetPhi - camPhi) * Math.min(1, dt * 8.0);
          camRadius += (targetRadius - camRadius) * Math.min(1, dt * 7.0);
        }

        let sx = 0, sy = 0;
        if (camShakePower > 0.002) { sx = (Math.random() - 0.5) * camShakePower; sy = (Math.random() - 0.5) * camShakePower; camShakePower *= Math.pow(0.03, dt); }
        camera.position.set(
          targetCenter.x + camRadius * Math.sin(camPhi) * Math.sin(camTheta) + sx,
          targetCenter.y + camRadius * Math.cos(camPhi) + sy,
          targetCenter.z + camRadius * Math.sin(camPhi) * Math.cos(camTheta)
        );
        camera.lookAt(targetCenter);
        skyBackdropGroup.position.copy(camera.position);

        // Secret Easter Egg Detector: deliberate zoom-in on "Thanh Tiền" Hero Boat (~0.60s hold)
        if (isBuilding && buildTime >= BUILD_DONE_AT && !tributeShow.active && tributeShow.cooldown <= 0 && !isDragging) {
          if (camRadius < baseFitRadius * 0.56) {
            boatNdc.set(HERO_BOAT_BASE_X, 1.5, riverZ(HERO_BOAT_BASE_X) - 3.45).project(camera);
            if (Math.abs(boatNdc.x) < 0.50 && Math.abs(boatNdc.y) < 0.50) {
              tributeShow.holdZoomTimer += dt;
              if (tributeShow.holdZoomTimer >= 0.60) startSecretTribute();
            } else {
              tributeShow.holdZoomTimer = Math.max(0, tributeShow.holdZoomTimer - dt);
            }
          } else {
            tributeShow.holdZoomTimer = 0;
          }
        }

        extrasUpdate(time, dt);

        // Pre-Start Calm Hovering Core & Act 1 Awakening (ONLY after text exits!)
        if (!isBuilding) {
          coreGroup.visible = true;
          coreGroup.position.y = 14.0 + Math.sin(time * 2.0) * 1.0;
          lotusCore.rotation.y += 1.1 * dt;
          coreRing1.rotation.z += 0.45 * dt;
          coreRing2.rotation.z -= 0.34 * dt;
        } else {
          if (buildTime < 1.15) {
            const p = buildTime / 1.15;
            coreGroup.visible = true; coreGroup.scale.setScalar(1 + p * 0.9);
            coreGroup.position.y = lerp(14.0, 0.8, easeInOutCubic(p));
            coreRing1.rotation.z += 2.6 * dt;
          } else coreGroup.visible = false;

          if (buildTime < 2.1) {
            skyBeam.visible = true;
            beamMat.opacity = Math.sin(clamp(buildTime / 2.1, 0, 1) * Math.PI) * 0.36;
            skyBeam.rotation.y += 1.8 * dt;
          } else skyBeam.visible = false;

          if (buildTime > 0.25 && buildTime < 4.5) {
            const rp = (buildTime - 0.25) / 4.25;
            groundRune1.visible = true; groundRune2.visible = true;
            groundRune1.scale.setScalar(1.0 + rp * 7.8); groundRune1.rotation.z += 0.55 * dt; gRuneMat1.opacity = (1 - rp) * 0.62;
            groundRune2.scale.setScalar(0.8 + rp * 9.2); gRuneMat2.opacity = (1 - rp) * 0.38;
          } else { groundRune1.visible = false; groundRune2.visible = false; }
        }

        // Smooth Damped Group & Instanced Assembly (single shadow bake on finish!)
        if (isBuilding && !allAsmSettled) {
          let pending = 0;
          for (let i = 0; i < asmGroups.length; i++) {
            const it = asmGroups[i]; if (it.settled) continue;
            const p = (buildTime - it.delay) / it.duration;
            if (p <= 0) { it.obj.visible = false; pending++; continue; }
            it.obj.visible = true;
            if (p >= 1) { it.obj.position.y = it.baseY; it.obj.scale.set(1, 1, 1); it.obj.rotation.y = it.origRy; it.settled = true; continue; }
            pending++; const eq = easeOutQuart(p), eq5 = easeOutQuint(p);
            if (it.mode === 'spiralRise') { it.obj.position.y = it.baseY - (1 - eq5) * 30.0; it.obj.rotation.y = it.origRy + (1 - eq5) * 0.68; }
            else if (it.mode === 'rise') { it.obj.position.y = it.baseY - (1 - eq) * 8.5; it.obj.scale.setScalar(clamp(0.32 + 0.68 * eq, 0.01, 1)); }
            else if (it.mode === 'growY') { it.obj.position.y = it.baseY; it.obj.scale.set(clamp(0.28 + 0.72 * eq, 0.01, 1), clamp(eq, 0.01, 1), clamp(0.28 + 0.72 * eq, 0.01, 1)); }
            else { it.obj.position.y = it.baseY; it.obj.scale.setScalar(clamp(eq, 0.01, 1)); }
          }
          for (let b = 0; b < instAsmBatches.length; b++) {
            const batch = instAsmBatches[b]; if (batch.allSettled) continue;
            let bp = 0, dirty = false; const items = batch.items;
            for (let i = 0; i < items.length; i++) {
              const it = items[i]; if (it.settled) continue;
              const p = (buildTime - it.delay) / it.dur;
              if (p <= 0) { bp++; continue; }
              dirty = true;
              if (p >= 1) {
                tmpDummy.position.set(it.x, it.y, it.z); tmpDummy.rotation.set(it.rx, it.ry, it.rz); tmpDummy.scale.set(it.sx, it.sy, it.sz);
                tmpDummy.updateMatrix(); batch.mesh.setMatrixAt(i, tmpDummy.matrix); it.settled = true; continue;
              }
              bp++; const eq = clamp(easeOutQuart(p), 0.01, 1);
              tmpDummy.position.set(it.x, it.y - (1 - eq) * 1.15, it.z);
              tmpDummy.rotation.set(it.rx, it.ry, it.rz); tmpDummy.scale.set(it.sx * eq, it.sy * eq, it.sz * eq);
              tmpDummy.updateMatrix(); batch.mesh.setMatrixAt(i, tmpDummy.matrix);
            }
            if (dirty) batch.mesh.instanceMatrix.needsUpdate = true;
            if (bp === 0) batch.allSettled = true; else pending += bp;
          }
          if (pending === 0 && buildTime >= BUILD_DONE_AT) {
            allAsmSettled = true;
            if (!shadowsFrozen && renderer.shadowMap.enabled) {
              renderer.shadowMap.needsUpdate = true; shadowsFrozen = true;
            }
          }
        }

        // Act 3 Comets
        if (isBuilding && buildTime > 4.4 && buildTime < 9.8) {
          cometTrailMesh.visible = true;
          const cp = (buildTime - 4.4) / 5.4;
          for (let c = 0; c < comets.length; c++) {
            const cm = comets[c]; cm.group.visible = true;
            const ang = cp * Math.PI * 5.2 + cm.phase, rad = lerp(22.0, 5.2, Math.sin(cp * Math.PI * 0.85));
            const cx = Math.cos(ang) * rad - 3.0, cy = lerp(1.5, 24.5, easeInOutCubic(cp)), cz = Math.sin(ang) * rad - 2.0;
            cm.group.position.set(cx, cy, cz);
            const tr = cometTrails[cometCursor], ti = cometCursor; cometCursor = (cometCursor + 1) % COMET_TRAIL_COUNT;
            tr.active = true; tr.x = cx; tr.y = cy; tr.z = cz; tr.life = 0; cometTrailMesh.setColorAt(ti, tmpColor.setHex(cm.col));
          }
          if (cometTrailMesh.instanceColor) cometTrailMesh.instanceColor.needsUpdate = true;
        } else for (let c = 0; c < comets.length; c++) comets[c].group.visible = false;
        let trDirty = false;
        for (let i = 0; i < COMET_TRAIL_COUNT; i++) {
          const tr = cometTrails[i]; if (!tr.active) continue;
          tr.life += dt; trDirty = true;
          if (tr.life >= tr.maxLife) { tr.active = false; tmpDummy.scale.set(0.0001, 0.0001, 0.0001); }
          else { tmpDummy.position.set(tr.x, tr.y, tr.z); tmpDummy.scale.setScalar((1 - tr.life / tr.maxLife) * 1.2); }
          tmpDummy.updateMatrix(); cometTrailMesh.setMatrixAt(i, tmpDummy.matrix);
        }
        if (trDirty) cometTrailMesh.instanceMatrix.needsUpdate = true;

        // Act 4 Hoisting Vietnamese Flag to y = 35!
        if (isBuilding && buildTime >= 8.2) {
          flagMesh.visible = true;
          const eh = easeOutCubic(clamp((buildTime - 8.2) / 2.2, 0, 1));
          flagMesh.position.y = lerp(14.0, 31.2, eh);
          flagMesh.scale.set(clamp(0.18 + eh * 0.82, 0.1, 1), 1, 1);
        }
        if (!boatSigShown && isBuilding && buildTime >= 6.4 && heroBoatObj.sigWrap) {
          heroBoatObj.sigWrap.visible = true; boatSigShown = true;
        }

        // Hoi An Lanterns (smooth damped easeOutQuart)
        if (isBuilding && buildTime > 4.0) {
          for (let i = 0; i < lanternPositions.length; i++) {
            const lp = lanternPositions[i], lpAge = (buildTime - lp.delay) / 0.65; if (lpAge <= 0) continue;
            const sc = clamp(easeOutQuart(Math.min(1, lpAge)), 0.01, 1.0), sw = Math.sin(time * 2.1 + lp.phase) * 0.14;
            tmpDummy.position.set(lp.x + sw, lp.y, lp.z); tmpDummy.rotation.set(0, 0, sw * 1.2);
            tmpDummy.scale.set(0.95 * sc, 1.24 * sc, 0.95 * sc); tmpDummy.updateMatrix(); lanternBulbs.setMatrixAt(i, tmpDummy.matrix);
            lanternHalos[i].visible = isDarkMode && lpAge > 0.25; lanternHalos[i].position.set(lp.x + sw, lp.y, lp.z);
          }
          lanternBulbs.instanceMatrix.needsUpdate = true;
        }

        // Calm moored Hero Boat + 2-lane collision-free merchant sampans
        if (isBuilding && buildTime > 5.0) {
          heroBoat.position.set(HERO_BOAT_BASE_X, 0.06 + Math.sin(time * 1.5) * 0.065, riverZ(HERO_BOAT_BASE_X) - 3.45);
          heroBoat.rotation.set(Math.sin(time * 1.2) * 0.016, -Math.atan(riverSlope(HERO_BOAT_BASE_X)), Math.sin(time * 1.0) * 0.01);

          for (let i = 0; i < activeBoats.length; i++) {
            const b = activeBoats[i];
            b.x += b.spd * b.dir * dt;
            if (b.x > 44) b.x -= 88;
            if (b.x < -44) b.x += 88;
            if (buildTime > 7.0) b.obj.group.scale.setScalar(b.sc * clamp((44 - Math.abs(b.x)) / 5.5, 0.001, 1));
            const slope = riverSlope(b.x);
            b.obj.group.position.set(b.x, 0.04 + Math.sin(time * 2.1 + i) * 0.07, riverZ(b.x) + b.zOff);
            b.obj.group.rotation.y = (b.dir > 0 ? -Math.atan(slope) : Math.PI - Math.atan(slope));
            b.obj.wakeL.scale.x = 0.82 + Math.sin(time * 5.0 + i) * 0.22;
            b.obj.wakeR.scale.x = 0.82 + Math.cos(time * 5.0 + i) * 0.22;
          }
          // Index 0 is the moored Hero Boat oarsman — rests oar naturally across lap/gunwale!
          if (rowers[0]) {
            rowers[0].oar.rotation.set(0.08, 0.14, 0.0);
            rowers[0].person.armL.rotation.x = -0.38;
            rowers[0].person.armR.rotation.x = -0.38;
          }
          for (let i = 1; i < rowers.length; i++) {
            const rw = rowers[i];
            const st = Math.sin(time * 3.8 + rw.phase);
            rw.oar.rotation.y = st * 0.52;
            rw.oar.rotation.x = Math.cos(time * 3.8 + rw.phase) * 0.16;
            rw.person.armL.rotation.x = -0.6 + st * 0.35;
            rw.person.armR.rotation.x = -0.6 + st * 0.35;
          }
        }

        // ANIMATED VIETNAMESE PEOPLE (Children, Closed-Loop Walkers, Ông Đồ, Seated Family, Lì Xì, Bridge Couple, Lion Dance!)
        if (isBuilding && buildTime > 9.4) {
          for (let i = 0; i < circleRunners.length; i++) {
            const cr = circleRunners[i];
            cr.ang += cr.spd * dt;
            const px = cr.cx + Math.cos(cr.ang) * cr.rad, pz = cr.cz + Math.sin(cr.ang) * cr.rad;
            const hop = Math.abs(Math.sin(time * 7.2 + cr.phase)) * 0.22;
            cr.group.position.set(px, 0.16 + hop, pz);
            cr.group.rotation.y = -cr.ang;
            const sw = Math.sin(time * 8.5 + cr.phase) * 0.65;
            cr.legL.rotation.x = sw; cr.legR.rotation.x = -sw;
            cr.armL.rotation.x = -sw * 0.8; cr.armR.rotation.x = sw * 0.8;
          }
          for (let i = 0; i < walkers.length; i++) {
            const wk = walkers[i];
            // Bridge couple briefly pauses near Chùa Cầu crest looking east toward river & Hero Boat
            if (wk.pauseBridge) {
              const cycle = (time * 0.08 + wk.phase) % 1;
              if (cycle < 0.72) {
                wk.t = (wk.t + (1.05 / wk.len) * dt) % 1;
                const px0 = wk.group.position.x, pz0 = wk.group.position.z;
                wk.curve.getPointAt(wk.t, wk.pos);
                const wx = wk.pos.x, wz = wk.pos.z;
                wk.group.position.set(wx, getWalkableY(wx, wz) + Math.abs(Math.sin(time * 4.4 + wk.phase)) * 0.04, wz);
                if (dt > 0) wk.group.rotation.y = Math.atan2(wx - px0, wz - pz0);
                const sw = Math.sin(time * 4.4 + wk.phase) * 0.36;
                wk.legL.rotation.x = sw; wk.legR.rotation.x = -sw;
                wk.armL.rotation.x = -sw * 0.5; wk.armR.rotation.x = sw * 0.5;
              } else {
                const wx = wk.group.position.x, wz = wk.group.position.z;
                wk.group.rotation.y = lerp(wk.group.rotation.y, Math.atan2(HERO_BOAT_BASE_X - wx, (riverZ(HERO_BOAT_BASE_X) - 3.45) - wz), Math.min(1, dt * 3));
                wk.legL.rotation.x *= 0.9; wk.legR.rotation.x *= 0.9;
                wk.armL.rotation.x *= 0.9; wk.armR.rotation.x *= 0.9;
              }
              continue;
            }
            wk.t = (wk.t + (1.2 / wk.len) * dt) % 1;
            const px0 = wk.group.position.x, pz0 = wk.group.position.z;
            wk.curve.getPointAt(wk.t, wk.pos);
            const wx = wk.pos.x, wz = wk.pos.z;
            wk.group.position.set(wx, getWalkableY(wx, wz) + Math.abs(Math.sin(time * 4.8 + wk.phase)) * 0.05, wz);
            if (dt > 0) wk.group.rotation.y = Math.atan2(wx - px0, wz - pz0);
            const sw = Math.sin(time * 4.8 + wk.phase) * 0.42;
            wk.legL.rotation.x = sw; wk.legR.rotation.x = -sw;
            wk.armL.rotation.x = -sw * 0.55; wk.armR.rotation.x = sw * 0.55;
          }
          for (let i = 0; i < stationaryPeople.length; i++) {
            const sp = stationaryPeople[i];
            if (sp.role === 'drum') {
              sp.armL.rotation.x = -1.1 + Math.sin(time * 9.0) * 0.55;
              sp.armR.rotation.x = -1.1 - Math.sin(time * 9.0) * 0.55;
            } else if (sp.role === 'ongDia') {
              sp.group.position.y = 0.22 + Math.abs(Math.sin(time * 4.4)) * 0.26;
              sp.armR.rotation.x = -0.8 + Math.sin(time * 6.5) * 0.45;
              sp.group.rotation.y = -0.9 + Math.sin(time * 2.2) * 0.4;
            } else if (sp.role === 'ongDo') {
              sp.armR.rotation.x = -0.75 + Math.sin(time * 2.8) * 0.18;
              sp.armR.rotation.z = -0.22 + Math.cos(time * 2.1) * 0.15;
            } else if (sp.role === 'seatedWarm') {
              const s = Math.sin(time * 2.2 + sp.phase);
              sp.armL.rotation.x = -0.92 + s * 0.14;
              sp.armR.rotation.x = -0.92 - s * 0.14;
            } else if (sp.role === 'giveLixi') {
              const s = Math.sin(time * 1.9);
              sp.group.rotation.x = 0.14 + s * 0.05;
              sp.armR.rotation.x = -0.95 + s * 0.12;
            } else if (sp.role === 'receiveLixi') {
              const s = Math.sin(time * 2.4 + 0.4);
              sp.armL.rotation.x = -0.85 + s * 0.12;
              sp.armR.rotation.x = -0.85 + s * 0.12;
            } else if (sp.role === 'water') {
              const s = Math.sin(time * 1.9 + sp.phase);
              sp.armR.rotation.x = -0.95 + s * 0.22;
              sp.group.rotation.x = 0.08 + s * 0.04;
            } else {
              sp.armR.rotation.z = -0.28 + Math.sin(time * 2.4 + sp.phase) * 0.18;
            }
          }
        }

        // Hearth, Lion Dance, Drum, Cây Nêu, Firecrackers & Village Dog Tail
        if (isBuilding && buildTime > 9.6) {
          const fl = 0.8 + Math.sin(time * 16.0) * 0.2;
          fireCore.scale.set(fl, 0.9 + Math.cos(time * 19.0) * 0.26, fl);
          hearthLight.intensity = isDarkMode ? (1.9 + Math.sin(time * 13.0) * 0.45) : 0.35;
          const hop = Math.abs(Math.sin(time * 4.4)) * 0.36;
          lionHead.position.y = 1.65 + hop;
          lionHead.rotation.y = Math.sin(time * 2.2) * 0.4;
          lionHead.rotation.x = Math.cos(time * 4.4) * 0.14;
          const blink = (time % 3.6) > 3.44 ? 0.12 : 1.0;
          for (let e = 0; e < 2; e++) { lionEyes[e].scale.y = blink; lionBrows[e].position.y = 0.46 + Math.abs(Math.sin(time * 4.4)) * 0.08; }
          for (let s = 0; s < lionSegments.length; s++) {
            lionSegments[s].position.y = 1.08 + Math.sin(time * 4.4 - s * 0.6) * 0.22;
            lionSegments[s].position.x = Math.sin(time * 2.2 - s * 0.5) * 0.22;
          }
          lionTail.rotation.z = Math.sin(time * 4.4) * 0.48;
          drumCore.scale.setScalar(1 + Math.abs(Math.sin(time * 9.0)) * 0.065);
          if (dogTail) dogTail.rotation.z = Math.sin(time * 10.5) * 0.58;
        }
        const windSway = 0.6 + 0.4 * Math.sin(time * 0.7) * Math.sin(time * 0.23);
        for (let i = 0; i < neuCharms.length; i++) neuCharms[i].g.rotation.z = Math.sin(time * 2.0 + neuCharms[i].phase) * 0.18 * (0.7 + windSway * 0.5);
        for (let i = 0; i < fcSway.length; i++) fcSway[i].g.rotation.z = Math.sin(time * 2.3 + fcSway[i].phase) * 0.1 * (0.7 + windSway * 0.5);
        for (let i = 0; i < dryingScrolls.length; i++) dryingScrolls[i].rotation.x = Math.sin(time * 2.2 + i * 0.9) * 0.14 * (0.65 + windSway * 0.6);
        for (let i = 0; i < birdCages.length; i++) birdCages[i].rotation.z = Math.sin(time * 1.6 + i * 1.3) * 0.09 * (0.65 + windSway * 0.6);
        for (let i = 0; i < willowDrapes.length; i++) willowDrapes[i].p.rotation.z = Math.sin(time * 1.15 + willowDrapes[i].phase) * 0.11 * (0.55 + windSway * 0.75);
        for (let i = 0; i < festivalBanners.length; i++) festivalBanners[i].p.rotation.x = Math.sin(time * 2.4 + festivalBanners[i].phase) * 0.18 * (0.65 + windSway * 0.65);
        // Incense smoke gentle curl at Miếu Cổ
        if (incenseSmoke) {
          const it = (time * 0.35) % 1;
          incenseSmoke.position.set(Math.sin(time * 1.3) * 0.22 + it * windSway * 0.6, 1.55 + it * 1.85, 1.72);
          incenseSmoke.scale.setScalar(1.3 + it * 1.4);
          incenseSmoke.material.opacity = (1 - it) * 0.34;
        }
        // Children's crackling golden sparklers & Mai/Đào canopy fairy lights (Night Mode!)
        const spNight = isDarkMode && isBuilding && buildTime > 9.8;
        for (let i = 0; i < childSparklers.length; i++) {
          const cs = childSparklers[i];
          cs.glow.visible = cs.core.visible = spNight;
          if (spNight) {
            const flick = 0.75 + 0.5 * Math.abs(Math.sin(time * 24.0 + cs.phase));
            cs.glow.scale.setScalar(1.35 * flick); cs.core.scale.setScalar(0.85 * flick);
          }
        }
        if (isDarkMode && isBuilding && buildTime >= 8.0) {
          fairyMesh.visible = true;
          for (let i = 0; i < FAIRY_COUNT; i++) {
            const fd = fairyData[i];
            const tw = 0.65 + 0.55 * Math.sin(time * fd.spd + fd.phase);
            tmpDummy.position.set(fd.x, fd.y, fd.z); tmpDummy.rotation.set(0, 0, 0); tmpDummy.scale.setScalar(tw);
            tmpDummy.updateMatrix(); fairyMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          fairyMesh.instanceMatrix.needsUpdate = true;
        } else fairyMesh.visible = false;

        const stActive = isBuilding && buildTime > 9.8;
        for (let i = 0; i < STEAM_COUNT; i++) {
          const sp = steamPuffs[i], t = (sp.phase + time * 0.34) % 1;
          if (!stActive) tmpDummy.scale.set(0.0001, 0.0001, 0.0001);
          else {
            tmpDummy.position.set(HOUSE_X - 4.4 + sp.xOff + Math.sin(time + i) * 0.28 + t * windSway * 0.7, 1.75 + t * 4.1, HOUSE_Z + 5.8 + sp.zOff);
            tmpDummy.scale.setScalar((0.55 + t * 1.15) * (1 - t * 0.48));
          }
          tmpDummy.updateMatrix(); steamMesh.setMatrixAt(i, tmpDummy.matrix);
        }
        steamMesh.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < EMBER_COUNT; i++) {
          const em = emberItems[i], t = (em.phase + time * 0.55) % 1;
          if (!stActive) tmpDummy.scale.set(0.0001, 0.0001, 0.0001);
          else {
            tmpDummy.position.set(HOUSE_X - 4.4 + Math.sin(time * 3.1 + i * 1.7) * 0.5 + t * windSway * 0.55, 0.65 + t * 3.8, HOUSE_Z + 5.8 + Math.cos(time * 2.6 + i) * 0.5);
            tmpDummy.scale.setScalar((1 - t) * 0.95);
          }
          tmpDummy.updateMatrix(); emberMesh.setMatrixAt(i, tmpDummy.matrix);
        }
        emberMesh.instanceMatrix.needsUpdate = true;

        for (let i = 0; i < miniIslands.length; i++) {
          const mi = miniIslands[i]; mi.ang += mi.spd * dt;
          mi.group.position.set(Math.cos(mi.ang) * mi.r, mi.y + Math.sin(time * 1.2 + i) * 1.2, Math.sin(mi.ang) * mi.r);
          mi.group.rotation.y += 0.1 * dt;
        }

        if (isDarkMode && isBuilding && buildTime > 10.2) {
          lotusMesh.visible = lotusFlameMesh.visible = true;
          for (let i = 0; i < LOTUS_COUNT; i++) {
            const lt = lotusItems[i]; lt.x += lt.spd * dt; if (lt.x > 44) lt.x = -44;
            const ly = 0.08 + Math.sin(time * 2.2 + lt.phase) * 0.05, lz = riverZ(lt.x) + lt.zOff;
            tmpDummy.position.set(lt.x, ly, lz);
            tmpDummy.rotation.set(0, time * 0.35 + lt.phase, 0); tmpDummy.scale.setScalar(lt.sc);
            tmpDummy.updateMatrix(); lotusMesh.setMatrixAt(i, tmpDummy.matrix);
            const flk = 0.85 + Math.sin(time * 11.0 + lt.phase * 2.0) * 0.25;
            tmpDummy.position.set(lt.x, ly + 0.22 * lt.sc, lz);
            tmpDummy.rotation.set(0, time * 0.6, 0); tmpDummy.scale.set(lt.sc * 0.9, lt.sc * flk * 1.2, lt.sc * 0.9);
            tmpDummy.updateMatrix(); lotusFlameMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          lotusMesh.instanceMatrix.needsUpdate = true; lotusFlameMesh.instanceMatrix.needsUpdate = true;
          skyLanternMesh.visible = true;
          for (let i = 0; i < SKY_LANTERN_COUNT; i++) {
            const sl = skyLanterns[i]; sl.y += sl.spd * dt; if (sl.y > 58) sl.y = 6;
            tmpDummy.position.set(sl.x + Math.sin(time * 0.65 + sl.phase) * 1.8, sl.y, sl.z + Math.cos(time * 0.55 + sl.phase) * 1.4);
            tmpDummy.rotation.set(0, sl.phase, Math.sin(time + sl.phase) * 0.08); tmpDummy.scale.setScalar(0.95);
            tmpDummy.updateMatrix(); skyLanternMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          skyLanternMesh.instanceMatrix.needsUpdate = true;
        } else { lotusMesh.visible = lotusFlameMesh.visible = false; skyLanternMesh.visible = false; }
        // Gently soften moon halo when sky text shows so fireworks & letters pop cleanly
        if (tetMoonHalo) tetMoonHalo.material.opacity += (((openingShow.active || tributeShow.active) ? 0.14 : 0.26) - tetMoonHalo.material.opacity) * Math.min(1, dt * 2.0);

        if (!isDarkMode) {
          springSun.rotation.y += 0.04 * dt;
          for (let i = 0; i < springClouds.length; i++) {
            const cl = springClouds[i]; cl.ang += cl.spd * dt; const cy = cl.baseY + Math.sin(time * 0.3 + cl.phase) * 1.8;
            cl.group.position.set(Math.cos(cl.ang) * cl.rad, cy, Math.sin(cl.ang) * cl.rad); cl.group.lookAt(0, cy, 0);
          }
          for (let i = 0; i < swallows.length; i++) {
            const sw = swallows[i]; sw.ang += sw.spd * (1 + sw.boost * 1.4) * dt; sw.boost = Math.max(0, sw.boost - dt * 0.7);
            sw.group.position.set(Math.cos(sw.ang) * sw.rad, sw.baseY + Math.sin(time * 1.6 + sw.phase) * 2.2, Math.sin(sw.ang) * sw.rad);
            sw.group.rotation.y = -sw.ang + Math.PI / 2;
            const flap = Math.sin(time * (12 + sw.boost * 8) + sw.phase) * 0.62;
            sw.wingL.rotation.z = flap; sw.wingR.rotation.z = -flap;
          }
        } else {
          for (let i = 0; i < SKY_STAR_COUNT; i++) {
            if (Math.floor(time * 15) === twTick) break;
            const st = skyStars[i], tw = 0.62 + 0.45 * Math.sin(time * st.speed + st.phase);
            tmpDummy.position.set(st.x, st.y, st.z); tmpDummy.scale.setScalar(st.size * tw);
            tmpDummy.updateMatrix(); skyStarMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          if (Math.floor(time * 15) !== twTick) { twTick = Math.floor(time * 15); skyStarMesh.instanceMatrix.needsUpdate = true; }
        }

        if (petalMode > 0) {
          const whirl = (!isDarkMode && isBuilding && buildTime >= BUILD_DONE_AT && buildTime < BUILD_DONE_AT + FINALE_DURATION) ? 2.3 : (tributeShow.active && !isDarkMode ? 2.0 : 1.0);
          const mult = (petalMode === 2 ? 1.85 : 1.0) * whirl;
          for (let i = 0; i < PETAL_COUNT; i++) {
            const p = petals[i]; p.y -= p.vy * mult * dt;
            p.x += (Math.sin(time * 0.9 + p.phase) * p.drift + windSway * 0.45) * mult * dt;
            p.z += Math.cos(time * 0.8 + p.phase) * p.drift * 0.85 * mult * dt;
            if (p.y < -3) { p.y = 44 + rand() * 5; p.x = randRange(-52, 52); p.z = randRange(-52, 52); }
            tmpDummy.position.set(p.x, p.y, p.z); tmpDummy.rotation.set(time * 1.6 + p.phase, time * 1.2, p.phase);
            tmpDummy.scale.setScalar(p.sc); tmpDummy.updateMatrix(); petalMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          petalMesh.instanceMatrix.needsUpdate = true;
        }

        lateFx(time, dt);
        renderer.render(scene, camera);
      }

      resetSceneForBuild();
      // Pre-compile all WebGL shaders UPFRONT before user clicks Start (zero mid-animation stutter!)
      try { renderer.compile(scene, camera); } catch (_) {}
      lastTime = performance.now();
      rafId = requestAnimationFrame(animate);

      // =========================================================================
      // 14. PUBLIC MOMENTS HUB API + STRICT CLEANUP
      // =========================================================================
      return {
        start(withMusic) { if (!disposed) triggerStart(!!withMusic); },
        replay() {
          if (disposed) return;
          if (!hasStarted) { hasStarted = true; userMuted = true; }
          playIntroAndBuild();
        },
        setTheme(dark) {
          if (disposed) return;
          applyTheme(!!dark);
          if (isDarkMode && isBuilding && buildTime >= BUILD_DONE_AT && !openingShow.done && !openingShow.active && !tributeShow.active) {
            startOpeningShow();
          }
        },
        setLang(lang) { if (!disposed) currentLang = lang || 'vi'; },
        triggerCelebration() {
          if (disposed) return;
          triggerCelebrationBurst();
          trackTimeout(triggerCelebrationBurst, 260);
          if (isDarkMode) trackTimeout(triggerCelebrationBurst, 520);
        },
        cycleParticle() {
          if (disposed) return;
          petalMode = (petalMode + 1) % 3; petalMesh.visible = petalMode > 0; uiPatch({ particleMode: petalMode });
        },
        toggleAudio() {
          if (disposed) return;
          sfxOn = hasMusic ? !isMusicPlaying : !sfxOn; if (sfxOn) unlockAudio();
          if (!hasMusic) return;
          if (isMusicPlaying) { userMuted = true; stopMusic(); } else { userMuted = false; startMusic(); }
        },
        dispose() {
          if (disposed) return; disposed = true;
          try { toast.remove(); } catch (_) {}
          if (ac) { try { ac.close(); } catch (_) {} ac = null; }
          clearIntroTimers();
          if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
          activeTimeouts.forEach((id) => clearTimeout(id)); activeTimeouts.clear();
          activeIntervals.forEach((id) => clearInterval(id)); activeIntervals.clear();
          if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
          trackedListeners.forEach(([t, type, fn, opts]) => { try { t.removeEventListener(type, fn, opts); } catch (_) {} });
          trackedListeners.length = 0;
          try { isMusicPlaying = false; musicPlayToken++; bgMusic.pause(); } catch (_) {}
          const geos = new Set(), mats = new Set(), texs = new Set();
          const disposeMat = (m) => {
            if (!m || mats.has(m)) return; mats.add(m);
            ['map', 'alphaMap', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'normalMap', 'bumpMap'].forEach((k) => {
              const t = m[k]; if (t && !texs.has(t) && typeof t.dispose === 'function') { texs.add(t); t.dispose(); }
            });
            if (m.uniforms) Object.keys(m.uniforms).forEach((uk) => {
              const uv = m.uniforms[uk] && m.uniforms[uk].value;
              if (uv && uv.isTexture && !texs.has(uv) && typeof uv.dispose === 'function') { texs.add(uv); uv.dispose(); }
            });
            if (typeof m.dispose === 'function') m.dispose();
          };
          scene.traverse((obj) => {
            if (obj.geometry && !geos.has(obj.geometry) && typeof obj.geometry.dispose === 'function') { geos.add(obj.geometry); obj.geometry.dispose(); }
            if (Array.isArray(obj.material)) obj.material.forEach(disposeMat);
            else if (obj.material) disposeMat(obj.material);
          });
          matCache.forEach(disposeMat); matCache.clear();
          extraTextures.forEach((t) => { if (t && !texs.has(t) && typeof t.dispose === 'function') { texs.add(t); t.dispose(); } });
          try {
            if (renderer.renderLists && typeof renderer.renderLists.dispose === 'function') renderer.renderLists.dispose();
            renderer.dispose();
            if (typeof renderer.forceContextLoss === 'function') renderer.forceContextLoss();
            if (renderer.domElement && renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
          } catch (_) {}
        }
      };
    }
  };
})();