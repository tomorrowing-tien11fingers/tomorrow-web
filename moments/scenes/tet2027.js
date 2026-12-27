/* TOMORROW Moments - Tet Dinh Mui 2027: "Đảo Xuân Đất Việt" (Grand Living Edition)
 * Expansive ISLAND_R = 52 Stylized Low-Poly 3D Diorama:
 *   - Sequential Christmas-matched editorial intro BEFORE the awakening beam & build
 *   - Razor-sharp mobile DPR (up to 1.75) + antialias on all devices
 *   - 39+ animated Vietnamese people (children playing, couples strolling, Ông Đồ, family at hearth,
 *     drummer & Ông Địa with Lion Dance, market vendors, nón lá oarsmen rowing gliding boats!)
 *   - 6 genuinely distinct Vietnamese architectural archetypes across 18 Old Quarter buildings
 *   - Organized terraced Flower Village (Làng Hoa Sa Đéc) with real raised beds, stalked marigolds,
 *     layered chrysanthemums, potted kumquats, bougainvillea floral sprays, lotus pond & weeping willows
 *   - 6 continuously gliding flower boats with animated wakes & rowers + tasteful "Thanh Tiền" Hero Boat
 *   - Strict r128 compatibility, shared geometries/materials, zero per-frame allocations, full dispose().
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
      function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
      function easeOutBack(t) {
        const c1 = 1.56;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      }

      const ISLAND_R = 52.0;
      const RIVER_HALF_W = 5.4;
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
      const HERO_BOAT_BASE_X = 6.2;

      // Adaptive performance budgets (crisp visuals across Mobile / Tablet / Desktop)
      const MAI_COUNT = isMobile ? 1500 : (isTablet ? 2000 : 2500);
      const DAO_COUNT = isMobile ? 900 : (isTablet ? 1200 : 1550);
      const PETAL_COUNT = isMobile ? 160 : (isTablet ? 250 : 360);
      const LOTUS_COUNT = isMobile ? 30 : (isTablet ? 44 : 60);
      const SKY_LANTERN_COUNT = isMobile ? 12 : (isTablet ? 16 : 22);
      const FW_COUNT = isMobile ? 420 : (isTablet ? 640 : 900);
      const COMET_TRAIL_COUNT = isMobile ? 90 : 150;
      const SKY_STAR_COUNT = isMobile ? 130 : (isTablet ? 190 : 260);
      const STEAM_COUNT = isMobile ? 12 : 18;

      const BUILD_DONE_AT = 12.8;
      const BUILD_SPEED_SCALE = 0.8;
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
      renderer.setPixelRatio(
        isMobile
          ? Math.min(window.devicePixelRatio || 1, 1.75)
          : Math.min(window.devicePixelRatio || 1, 1.5)
      );
      renderer.shadowMap.enabled = !isMobile;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.shadowMap.autoUpdate = true;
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

      // Winding Wide Emerald Spring River (GPU Shader)
      const riverUniforms = { uTime: { value: 0 }, uIsDark: { value: isDarkMode ? 1.0 : 0.0 } };
      function buildRiverMesh() {
        const geo = new THREE.PlaneGeometry(ISLAND_R * 2.04, RIVER_HALF_W * 2.22, 96, 16);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let vx = pos.getX(i);
          let vz = riverZ(vx) + pos.getZ(i);
          const ang = Math.atan2(vz, vx);
          const maxR = islandMaxR(ang) - 0.55;
          const rr = Math.hypot(vx, vz);
          if (rr > maxR) { const sc = maxR / rr; vx *= sc; vz *= sc; pos.setX(i, vx); }
          pos.setZ(i, vz);
        }
        geo.computeVertexNormals();
        const mat = new THREE.ShaderMaterial({
          uniforms: riverUniforms,
          vertexShader: `
            uniform float uTime;
            varying vec2 vUv;
            varying float vRipple;
            void main() {
              vUv = uv;
              vec3 p = position;
              float w = sin(p.x * 0.45 - uTime * 2.1 + p.z * 0.35) * 0.08
                      + cos(p.x * 0.92 + uTime * 1.6 - p.z * 0.72) * 0.05;
              p.y += w;
              vRipple = w;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
            }
          `,
          fragmentShader: `
            uniform float uTime;
            uniform float uIsDark;
            varying vec2 vUv;
            varying float vRipple;
            void main() {
              float edgeFade = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
              float bank = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
              vec3 deepDay = vec3(0.02, 0.43, 0.47);
              vec3 shallowDay = vec3(0.16, 0.79, 0.76);
              vec3 deepNight = vec3(0.02, 0.17, 0.30);
              vec3 shallowNight = vec3(0.09, 0.46, 0.55);
              vec3 deep = mix(deepDay, deepNight, uIsDark);
              vec3 shallow = mix(shallowDay, shallowNight, uIsDark);
              float band = smoothstep(-0.07, 0.09, vRipple);
              vec3 col = mix(deep, shallow, 0.24 + 0.5 * bank + 0.26 * band);
              float glint = pow(max(0.0, sin(vUv.x * 68.0 - uTime * 2.8 + vUv.y * 18.0)), 16.0);
              col += mix(vec3(1.0, 0.97, 0.85), vec3(1.0, 0.84, 0.46), uIsDark) * glint * (0.32 + 0.28 * uIsDark);
              float foam = (1.0 - bank) * 0.42;
              col = mix(col, vec3(0.88, 0.99, 0.97), foam * (1.0 - uIsDark * 0.5));
              gl_FragColor = vec4(col, edgeFade * 0.95);
            }
          `,
          transparent: true, depthWrite: false
        });
        const m = new THREE.Mesh(geo, mat);
        m.position.y = -0.02;
        return m;
      }
      terrainGroup.add(buildRiverMesh());
      registerAsm(terrainGroup, 0.2, 2.2, 'spiralRise', 0.0);

      // Dressed Stone River Embankment Walls (Instanced)
      const embPoints = [];
      for (let x = -43.5; x <= 43.5; x += 2.6) {
        const rz = riverZ(x), rotY = -Math.atan(riverSlope(x));
        [-1, 1].forEach((side) => {
          const z = rz + side * (RIVER_HALF_W + 0.55);
          if (Math.hypot(x, z) < ISLAND_R - 1.6) embPoints.push({ x, z, rotY });
        });
      }
      const embMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2.8, 1.55, 0.95), stdMat(0xb6aa95, 0.88), embPoints.length);
      const embItems = embPoints.map((pt) => ({
        x: pt.x, y: -0.35, z: pt.z, rx: 0, ry: pt.rotY, rz: 0, sx: 1, sy: 1, sz: 1,
        delay: waveDelay(pt.x, pt.z, 1.4, 2.0), dur: 0.95, settled: false
      }));
      embMesh.instanceMatrix.needsUpdate = true;
      islandRoot.add(embMesh);
      registerInstAsm(embMesh, embItems);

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
      registerInstAsm(maiBlossomMesh, maiBlossomItems);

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
      registerInstAsm(daoBlossomMesh, daoBlossomItems);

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

      // Ông Đồ Calligraphy Desk + 5-Fruit Tray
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
      const trayTable = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.6, 0.68, 8), stdMat(0x8b1e1b, 0.62)));
      trayTable.position.set(-4.2, 0.34, -0.5);
      const pomelo = new THREE.Mesh(new THREE.SphereGeometry(0.24, 7, 5), stdMat(0x86c93a, 0.65)); pomelo.position.set(-4.2, 0.82, -0.5);
      const fMelon = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), melonMat); fMelon.position.set(-4.48, 0.78, -0.32);
      deskGroup.add(deskTop, scrollPaper, inkStone, trayTable, pomelo, fMelon);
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

      const vnFlagUniforms = { uTime: { value: 0 }, uTex: { value: createVietnamFlagTexture() }, uBright: { value: isDarkMode ? 0.94 : 1.0 } };
      const flagGeo = new THREE.PlaneGeometry(9.6, 6.4, 22, 10);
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
          uniform float uBright;
          varying vec2 vUv;
          varying float vWave;
          void main() {
            vec4 c = texture2D(uTex, vUv);
            gl_FragColor = vec4(c.rgb * (0.93 + vWave * 0.34) * uBright, c.a);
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
          const spray = new THREE.Mesh(createCrossedFlowerGeo(2.2), new THREE.MeshBasicMaterial({ map: bougBlossomTex, alphaTest: 0.4, side: THREE.DoubleSide, toneMapped: false }));
          spray.position.set(1.2, 9.8, 1.8);
          g.add(b1, perg, roofRailing, roofRailingB, spray);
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
      oldQuarterSpecs.forEach((sp) => {
        const bldg = buildArchetypeHouse(sp);
        islandRoot.add(bldg);
        registerAsm(bldg, waveDelay(sp.x, sp.z, 2.2, 3.0), 1.45, 'rise', 0.12);
      });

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
      islandRoot.add(bridgeGroup);
      registerAsm(bridgeGroup, 3.4, 1.85, 'rise', 0.0);

      // Wooden Landing Piers
      const pierGroup = new THREE.Group();
      [[5.8, -1], [22.0, -1], [-22.5, -1], [-1.5, 1]].forEach(([px, side]) => {
        const rz = riverZ(px);
        for (let k = 0; k < 4; k++) {
          const pl = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.18, 0.76), stdMat(0x8c5a32, 0.84)));
          pl.position.set(px, 0.36, rz + side * (RIVER_HALF_W - 0.15 - k * 0.82));
          pierGroup.add(pl);
        }
      });
      islandRoot.add(pierGroup);
      registerAsm(pierGroup, 3.6, 1.4, 'rise', 0);

      // =========================================================================
      // REALISTIC HANDCRAFTED VIETNAMESE PEOPLE GENERATOR (39+ LIVING CHARACTERS!)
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
        g.scale.setScalar(sc);
        return { group: g, armL, armR, legL, legR };
      }

      const peopleGroup = new THREE.Group();
      const walkers = [];
      const circleRunners = [];
      const stationaryPeople = [];
      const rowers = [];

      // 6 Joyful Children playing & chasing in circles around Mai tree & plaza!
      const kidColors = [0xef4444, 0xf59e0b, 0x06b6d4, 0xec4899, 0x22c55e, 0xa855f7];
      for (let i = 0; i < 6; i++) {
        const p = buildPerson({ child: true, aoDai: i % 2 === 0, color: kidColors[i], balloon: i % 2 === 0 ? [0xff3b30, 0xffd60a, 0x38bdf8][i % 3] : null });
        peopleGroup.add(p.group);
        circleRunners.push({ ...p, cx: i < 4 ? MAI_X : -1.0, cz: i < 4 ? MAI_Z : -9.0, rad: i < 4 ? 5.6 + (i % 2) * 0.9 : 3.2, ang: (i / 4) * Math.PI * 2, spd: i < 4 ? 0.58 + (i % 2) * 0.14 : 0.72, phase: i * 1.4 });
      }

      // 14 Adults & Couples strolling cobblestone boulevards, bridge & flower village!
      const adultColors = [0xb91c1c, 0x0f766e, 0xd97706, 0xbe185d, 0x1d4ed8, 0x15803d, 0xf59e0b, 0x9333ea];
      const walkPaths = [
        { p0: [-19, 10], p1: [16, 13], spd: 0.18 },
        { p0: [16, 13], p1: [-19, 10], spd: 0.16 },
        { p0: [-22, -4], p1: [-14, -20], spd: 0.19 },
        { p0: [24, -14], p1: [24, 6], spd: 0.17 },
        { p0: [-12, -22], p1: [14, -21], spd: 0.16 },
        { p0: [-7.2, 9.2], p1: [-7.2, 29.8], spd: 0.19 }, // walking over Chùa Cầu bridge!
        { p0: [-24, 34], p1: [18, 36], spd: 0.15 }, // Flower Village South promenade!
        { p0: [18, 36], p1: [-24, 34], spd: 0.14 },
        { p0: [-9, 4], p1: [8, 2], spd: 0.2 },
        { p0: [11, -7], p1: [19, -4], spd: 0.17 },
        { p0: [-4, 15], p1: [12, 14], spd: 0.18 },
        { p0: [-34, 32], p1: [-18, 34], spd: 0.15 },
        { p0: [22, 32], p1: [34, 24], spd: 0.16 },
        { p0: [6, -12], p1: [6, -2], spd: 0.19 }
      ];
      walkPaths.forEach((wp, i) => {
        const p = buildPerson({ aoDai: i % 2 === 0, whitePants: i % 3 === 0, nonLa: i % 3 === 1, khanDong: i % 5 === 0, color: adultColors[i % adultColors.length], bag: i % 4 === 0 });
        peopleGroup.add(p.group);
        walkers.push({ ...p, x0: wp.p0[0], z0: wp.p0[1], x1: wp.p1[0], z1: wp.p1[1], t: rand(), dir: rand() > 0.5 ? 1 : -1, spd: wp.spd, phase: i * 1.1 });
      });

      // Ông Đồ (elder scholar writing at calligraphy desk)
      const ongDo = buildPerson({ elder: true, aoDai: true, khanDong: true, turbanHex: 0x1e293b, beard: true, color: 0x1f2937, whitePants: true });
      ongDo.group.position.set(HOUSE_X + 4.2, 0.24, HOUSE_Z + 4.55); ongDo.group.rotation.y = 0.0;
      peopleGroup.add(ongDo.group);
      stationaryPeople.push({ ...ongDo, role: 'ongDo', phase: 0 });

      // Family of 3 warming beside Bánh Chưng pot
      [
        { x: HOUSE_X - 6.0, z: HOUSE_Z + 5.6, ry: 1.35, color: 0x991b1b, aoDai: true },
        { x: HOUSE_X - 3.0, z: HOUSE_Z + 6.9, ry: -0.95, color: 0x0f766e, aoDai: false },
        { x: HOUSE_X - 4.4, z: HOUSE_Z + 7.2, ry: 3.1, color: 0xf59e0b, child: true }
      ].forEach((f, fi) => {
        const p = buildPerson(f); p.group.position.set(f.x, 0.24, f.z); p.group.rotation.y = f.ry;
        peopleGroup.add(p.group); stationaryPeople.push({ ...p, role: 'wave', phase: fi * 1.2 });
      });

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

      // 5 Actively Gliding Merchant Sampans moving continuously across the FULL river!
      const activeBoats = [
        { obj: buildFlowerBoat(false), x: -38, spd: 3.1, dir: 1, zOff: -1.65, sc: 0.86 },
        { obj: buildFlowerBoat(false), x: -16, spd: 2.6, dir: 1, zOff: 1.55, sc: 0.8 },
        { obj: buildFlowerBoat(false), x: 24, spd: 3.4, dir: -1, zOff: -1.9, sc: 0.84 },
        { obj: buildFlowerBoat(false), x: 38, spd: 2.8, dir: -1, zOff: 1.85, sc: 0.78 },
        { obj: buildFlowerBoat(false), x: -2, spd: 2.3, dir: -1, zOff: -2.15, sc: 0.76 }
      ];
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
        bg.add(fr, soil); bedGroup.add(bg);
        const cosR = Math.cos(ry), sinR = Math.sin(ry);
        const cols = Math.max(2, Math.floor((len - 0.8) / 1.7));
        const rows = Math.max(1, Math.floor((wid - 0.6) / 1.55));
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const lx = ((c + 0.5) / cols - 0.5) * (len - 1.0);
          const lz = ((r + 0.5) / rows - 0.5) * (wid - 0.8);
          const wx = cx + lx * cosR + lz * sinR;
          const wz = cz - lx * sinR + lz * cosR;
          const by = gy + 0.56;
          if (flowerKind === 'marigold') marigoldSpots.push({ x: wx, y: by, z: wz, sc: randRange(0.92, 1.24) });
          else mumPotSpots.push({ x: wx, y: by, z: wz, isOrange: flowerKind === 'orange', sc: randRange(0.9, 1.18) });
        }
      }

      // South Peninsula neat Sa Đéc Flower Village terraced beds!
      [
        [-22, 34.5, 9.5, 3.2, -0.18, 'gold'], [-20.5, 39.2, 8.8, 3.2, -0.16, 'marigold'],
        [-10, 35.8, 9.2, 3.2, -0.06, 'orange'], [-9.5, 40.6, 8.4, 3.2, -0.04, 'gold'],
        [2.5, 37.8, 9.5, 3.2, 0.04, 'marigold'], [3.0, 42.6, 8.5, 3.2, 0.06, 'gold'],
        [15.0, 36.2, 9.4, 3.2, 0.16, 'orange'], [14.2, 41.0, 8.6, 3.2, 0.18, 'marigold'],
        [24.8, 37.8, 7.6, 3.0, 0.24, 'gold'], [-30.0, 30.8, 7.6, 3.0, -0.34, 'marigold'],
        // West & East Hillside Flower Terraces
        [-38.2, 4.0, 8.6, 3.2, 1.48, 'gold'], [-38.8, -6.5, 8.6, 3.2, 1.68, 'marigold'],
        [-34.2, -17.5, 8.6, 3.2, 2.02, 'orange'], [-26.2, -28.0, 8.4, 3.2, 2.38, 'gold'],
        [-12.8, -36.8, 9.2, 3.2, 0.34, 'marigold'], [0.0, -39.0, 9.6, 3.2, 0.0, 'gold'],
        [13.0, -36.8, 9.2, 3.2, -0.34, 'orange'], [25.6, -29.0, 8.6, 3.2, -0.68, 'marigold'],
        [37.4, -14.8, 8.8, 3.2, -1.16, 'gold'], [39.6, -3.5, 8.8, 3.2, -1.52, 'orange'],
        [37.8, 7.5, 8.6, 3.2, -1.82, 'marigold']
      ].forEach((b) => addGardenBed(...b));
      islandRoot.add(bedGroup);
      registerAsm(bedGroup, 2.6, 1.75, 'rise', 0);

      // Potted Cúc mâm xôi & Vạn thọ (terracotta pot + leafy skirt + flat textured rosette dome)
      const potBaseGeo = new THREE.CylinderGeometry(0.46, 0.34, 0.42, 7);
      const leafCollarGeo = new THREE.CylinderGeometry(0.68, 0.52, 0.24, 8);
      const mumHeadGeo = new THREE.CylinderGeometry(0.64, 0.72, 0.36, 9);
      const gardenPotMesh = new THREE.InstancedMesh(potBaseGeo, stdMat(0xb2432e, 0.78), mumPotSpots.length);
      const leafMesh = new THREE.InstancedMesh(leafCollarGeo, stdMat(0x2f6b29, 0.82), mumPotSpots.length);
      const mumHeadMesh = new THREE.InstancedMesh(mumHeadGeo, new THREE.MeshStandardMaterial({ map: mumTex, color: 0xffffff, roughness: 0.62, flatShading: true }), mumPotSpots.length);
      const potItems = [], leafItems = [], headItems = [];
      mumPotSpots.forEach((mp, i) => {
        const dly = waveDelay(mp.x, mp.z, 3.0, 2.8);
        potItems.push({ x: mp.x, y: mp.y + 0.21, z: mp.z, rx: 0, ry: rand() * 3, rz: 0, sx: mp.sc, sy: 1, sz: mp.sc, delay: dly, dur: 0.65, settled: false });
        leafItems.push({ x: mp.x, y: mp.y + 0.48, z: mp.z, rx: 0, ry: rand() * 3, rz: 0, sx: mp.sc, sy: 1, sz: mp.sc, delay: dly + 0.08, dur: 0.65, settled: false });
        headItems.push({ x: mp.x, y: mp.y + 0.72, z: mp.z, rx: 0, ry: rand() * 3, rz: 0, sx: mp.sc, sy: 1, sz: mp.sc, delay: dly + 0.16, dur: 0.65, settled: false });
        tmpColor.setHex(mp.isOrange ? 0xe84800 : 0xffd700);
        mumHeadMesh.setColorAt(i, tmpColor);
      });
      if (mumHeadMesh.instanceColor) mumHeadMesh.instanceColor.needsUpdate = true;
      islandRoot.add(gardenPotMesh, leafMesh, mumHeadMesh);
      registerInstAsm(gardenPotMesh, potItems); registerInstAsm(leafMesh, leafItems); registerInstAsm(mumHeadMesh, headItems);

      // REAL Stalked Marigolds / Sunflowers (slender stem + sky-facing crisp rosette flower head!)
      const stemMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.06, 0.95, 5), stdMat(0x3a7d34, 0.8), marigoldSpots.length);
      const mgHeadMesh = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(1.18, 1.18),
        new THREE.MeshBasicMaterial({ map: marigoldTex, alphaTest: 0.4, side: THREE.DoubleSide, toneMapped: false }),
        marigoldSpots.length
      );
      const stemItems = [], mgHeadItems = [];
      marigoldSpots.forEach((mp) => {
        const dly = waveDelay(mp.x, mp.z, 3.2, 2.8);
        stemItems.push({ x: mp.x, y: mp.y + 0.48 * mp.sc, z: mp.z, rx: 0, ry: rand() * 3, rz: 0, sx: 1, sy: mp.sc, sz: 1, delay: dly, dur: 0.65, settled: false });
        mgHeadItems.push({ x: mp.x, y: mp.y + 0.96 * mp.sc + 0.04, z: mp.z, rx: -Math.PI / 2 + randRange(-0.22, 0.22), ry: rand() * 6, rz: 0, sx: mp.sc, sy: mp.sc, sz: 1, delay: dly + 0.14, dur: 0.65, settled: false });
      });
      islandRoot.add(stemMesh, mgHeadMesh);
      registerInstAsm(stemMesh, stemItems); registerInstAsm(mgHeadMesh, mgHeadItems);

      // Potted Cây Quất (ornamental citrus trees lining plaza & outer avenues)
      for (let i = 0; i < 42; i++) {
        const a = (i / 42) * Math.PI * 2;
        const r = i % 2 === 0 ? 15.8 : 42.5;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (Math.abs(z - riverZ(x)) < RIVER_HALF_W + 2.5) continue;
        if (Math.hypot(x - HOUSE_X, z - HOUSE_Z) < 10.2) continue;
        if (Math.hypot(x - FLAG_X, z - FLAG_Z) < 7.6) continue;
        if (Math.hypot(x - GATE_X, z - GATE_Z) < 6.8) continue;
        if (Math.hypot(x - POND_X, z - POND_Z) < 5.0) continue;
        kumquatSpots.push({ x, z, sc: randRange(0.9, 1.28) });
      }
      const kPotMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.36, 0.62, 7), stdMat(0xb2432e, 0.78), kumquatSpots.length);
      const kCrownMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.84, 2.2, 8), stdMat(0x2e6f30, 0.76), kumquatSpots.length);
      const kFruitMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 5, 4), basicMat(0xff8400, { toneMapped: false }), kumquatSpots.length * 5);
      const kPotItems = [], kCrownItems = [], kFruitItems = [];
      kumquatSpots.forEach((kp, i) => {
        const gy = groundY(kp.x, kp.z);
        const dly = waveDelay(kp.x, kp.z, 3.3, 2.8);
        kPotItems.push({ x: kp.x, y: gy + 0.31 * kp.sc, z: kp.z, rx: 0, ry: rand() * 3, rz: 0, sx: kp.sc, sy: kp.sc, sz: kp.sc, delay: dly, dur: 0.72, settled: false });
        kCrownItems.push({ x: kp.x, y: gy + 1.58 * kp.sc, z: kp.z, rx: 0, ry: rand() * 3, rz: 0, sx: kp.sc, sy: kp.sc, sz: kp.sc, delay: dly + 0.1, dur: 0.72, settled: false });
        for (let f = 0; f < 5; f++) {
          const fa = (f / 5) * Math.PI * 2 + i * 0.5, fh = randRange(0.95, 2.0) * kp.sc, fr = lerp(0.68, 0.25, (fh - 0.9 * kp.sc) / (1.35 * kp.sc)) * kp.sc;
          kFruitItems.push({ x: kp.x + Math.cos(fa) * fr, y: gy + fh, z: kp.z + Math.sin(fa) * fr, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1, delay: dly + 0.2, dur: 0.55, settled: false });
        }
      });
      islandRoot.add(kPotMesh, kCrownMesh, kFruitMesh);
      registerInstAsm(kPotMesh, kPotItems); registerInstAsm(kCrownMesh, kCrownItems); registerInstAsm(kFruitMesh, kFruitItems);

      // Graceful Weeping Willows (Liễu rủ) leaning over the riverbanks!
      const willowGroup = new THREE.Group();
      const willowBark = stdMat(0x523726, 0.9);
      const willowLeaf = stdMat(0x4d9e48, 0.76, 0, { double: true });
      [
        [-32, -1], [-18, -1], [29, -1], [39, -1], [-36, 1], [34, 1]
      ].forEach(([wx, side]) => {
        const wz = riverZ(wx) + side * (RIVER_HALF_W + 2.4);
        const wg = new THREE.Group(); wg.position.set(wx, 0.14, wz);
        const tc = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 3.6, -side * 1.1), new THREE.Vector3(0, 6.2, -side * 2.8)]);
        wg.add(enableShadows(new THREE.Mesh(new THREE.TubeGeometry(tc, 10, 0.36, 6, false), willowBark)));
        const crown = new THREE.Mesh(new THREE.SphereGeometry(2.6, 8, 6), willowLeaf);
        crown.scale.set(1.2, 0.65, 1.1); crown.position.set(0, 6.4, -side * 2.8); wg.add(crown);
        for (let fr = 0; fr < 9; fr++) {
          const fa = (fr / 9) * Math.PI * 2;
          const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.04, randRange(2.8, 4.4), 4), willowLeaf);
          drape.position.set(Math.cos(fa) * 2.1, 4.5, -side * 2.8 + Math.sin(fa) * 1.9);
          wg.add(drape);
        }
        willowGroup.add(wg);
      });
      islandRoot.add(willowGroup);
      registerAsm(willowGroup, 4.4, 1.8, 'growY', 0.14);

      // Multi-tier Segmented Bamboo Groves around outer rim
      const bSpots = [];
      for (let i = 0; i < 42; i++) {
        const a = (i / 42) * Math.PI * 2 + 0.08;
        const r = islandMaxR(a) - 3.6;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (Math.abs(z - riverZ(x)) < RIVER_HALF_W + 2.8) continue;
        bSpots.push({ x, z, hSc: randRange(0.85, 1.45) });
      }
      const bCulmMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.16, 7.6, 5), stdMat(0x4c9544, 0.74), bSpots.length * 3);
      const bLeafMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(1.1, 2.8, 5), stdMat(0x3a7d34, 0.78), bSpots.length * 3);
      const bCulmItems = [], bLeafItems = [];
      bSpots.forEach((bp) => {
        const dly = waveDelay(bp.x, bp.z, 3.6, 2.6);
        for (let k = 0; k < 3; k++) {
          const ox = bp.x + randRange(-1.2, 1.2), oz = bp.z + randRange(-1.2, 1.2), hs = bp.hSc * randRange(0.75, 1.22);
          bCulmItems.push({ x: ox, y: 3.6 * hs, z: oz, rx: randRange(-0.07, 0.07), ry: rand() * 3, rz: randRange(-0.07, 0.07), sx: 1, sy: hs, sz: 1, delay: dly, dur: 0.9, settled: false });
          bLeafItems.push({ x: ox, y: 7.2 * hs, z: oz, rx: 0, ry: rand() * 3, rz: 0, sx: 1.0, sy: 0.95, sz: 1.0, delay: dly + 0.12, dur: 0.85, settled: false });
        }
      });
      islandRoot.add(bCulmMesh, bLeafMesh);
      registerInstAsm(bCulmMesh, bCulmItems); registerInstAsm(bLeafMesh, bLeafItems);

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

      // Floating River Lotus Lanterns & Sky Lanterns (Night Mode)
      const lotusGeo = new THREE.ConeGeometry(0.45, 0.3, 7); lotusGeo.rotateX(Math.PI);
      const lotusMesh = new THREE.InstancedMesh(lotusGeo, basicMat(0xffffff, { toneMapped: false }), LOTUS_COUNT);
      lotusMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const lotusItems = Array.from({ length: LOTUS_COUNT }, (_, i) => {
        tmpColor.setHex(i % 3 === 0 ? 0xff7aa2 : (i % 3 === 1 ? 0xffd25c : 0xffb3c6));
        lotusMesh.setColorAt(i, tmpColor);
        return { x: randRange(-44, 44), zOff: randRange(-3.8, 3.8), spd: randRange(0.55, 1.15), phase: rand() * Math.PI * 2, sc: randRange(0.85, 1.35) };
      });
      if (lotusMesh.instanceColor) lotusMesh.instanceColor.needsUpdate = true;
      lotusMesh.visible = false; islandRoot.add(lotusMesh);

      const skyLanternMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.4, 0.28, 0.72, 6), basicMat(0xffbd59, { op: 0.88, toneMapped: false }), SKY_LANTERN_COUNT);
      skyLanternMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const skyLanterns = Array.from({ length: SKY_LANTERN_COUNT }, () => ({ x: randRange(-38, 38), y: randRange(8, 56), z: randRange(-38, 38), spd: randRange(1.0, 2.0), phase: rand() * Math.PI * 2 }));
      skyLanternMesh.visible = false; scene.add(skyLanternMesh);

      // =========================================================================
      // 10. SKY BACKDROP (CRISP WHITE CLOUDS, SUN, MOON, STARS & SWALLOWS)
      // =========================================================================
      const daySkyGroup = new THREE.Group(); skyBackdropGroup.add(daySkyGroup);
      const springSun = new THREE.Group();
      springSun.add(new THREE.Mesh(new THREE.IcosahedronGeometry(12.5, 1), basicMat(0xfff4ad, { toneMapped: false })));
      springSun.add(makeGlowSprite(0xffd86b, 64, 0.65)); springSun.position.set(178, -82, -245);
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
      tetMoon.add(new THREE.Mesh(new THREE.IcosahedronGeometry(11.5, 1), basicMat(0xfff4d4, { toneMapped: false })));
      tetMoon.add(makeGlowSprite(0xffd27a, 56, 0.56)); tetMoon.position.set(-178, -82, -245);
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

      const fwMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.32, 0), basicMat(0xffffff, { toneMapped: false }), FW_COUNT);
      fwMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for (let i = 0; i < FW_COUNT; i++) {
        tmpDummy.scale.set(0.0001, 0.0001, 0.0001); tmpDummy.updateMatrix();
        fwMesh.setMatrixAt(i, tmpDummy.matrix); fwMesh.setColorAt(i, tmpColor.setHex(0xffd700));
      }
      fwMesh.instanceMatrix.needsUpdate = true;
      if (fwMesh.instanceColor) fwMesh.instanceColor.needsUpdate = true;
      scene.add(fwMesh);
      const fwPool = Array.from({ length: FW_COUNT }, () => ({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1.5, size: 1, grav: 3.4, drag: 0.25 }));
      let fwCursor = 0;

      function triggerFlash(op = 0.26, dur = 160) {
        if (!flashLayer) return;
        flashLayer.style.opacity = String(op);
        trackTimeout(() => { if (flashLayer) flashLayer.style.opacity = '0'; }, dur);
      }
      function spawnFireworkBurst(x, y, z, colors, count = 52, style = 'chrys') {
        const isWillow = style === 'willow';
        for (let i = 0; i < count; i++) {
          const p = fwPool[fwCursor];
          const idx = fwCursor;
          fwCursor = (fwCursor + 1) % FW_COUNT;
          const th = rand() * Math.PI * 2, ph = Math.acos(2 * rand() - 1);
          const spd = isWillow ? randRange(8.5, 15.0) : randRange(7.5, 18.0);
          p.active = true; p.x = x; p.y = y; p.z = z;
          p.vx = Math.sin(ph) * Math.cos(th) * spd;
          p.vy = Math.cos(ph) * spd + (isWillow ? 2.0 : 1.0);
          p.vz = Math.sin(ph) * Math.sin(th) * spd;
          p.life = 0; p.maxLife = isWillow ? randRange(1.6, 2.35) : randRange(1.15, 1.75);
          p.size = isWillow ? randRange(1.0, 1.55) : randRange(0.95, 1.65);
          p.grav = isWillow ? 5.8 : 3.6; p.drag = isWillow ? 0.42 : 0.25;
          fwMesh.setColorAt(idx, tmpColor.setHex(colors[i % colors.length]));
        }
        if (fwMesh.instanceColor) fwMesh.instanceColor.needsUpdate = true;
        camShakePower = Math.min(0.65, camShakePower + 0.14);
      }
      const FINALE_PALETTES = [
        [0xffd700, 0xfff3a1, 0xff9f1c], [0xff3b5c, 0xffb3c6, 0xffffff],
        [0x06d6a0, 0x9ef01a, 0xfff3b0], [0xffd24c, 0xef233c, 0xff758f], [0x60a5fa, 0xffe066, 0xffffff]
      ];
      const FINALE_CUES = Array.from({ length: 24 }, (_, i) => ({
        t: i * 0.41,
        x: i === 23 || i === 0 ? 0 : Math.sin(i * 1.9) * 28,
        y: 31 + (i % 4) * 3.8,
        z: -10 + Math.cos(i * 1.4) * 14,
        n: i >= 22 ? 84 : 52,
        s: i % 2 === 0 ? 'chrys' : 'willow'
      }));

      // =========================================================================
      // 12. THEME, CAMERA FRAMING & ORBIT CONTROLS
      // =========================================================================
      function applyTheme(dark) {
        isDarkMode = !!dark;
        riverUniforms.uIsDark.value = isDarkMode ? 1.0 : 0.0;
        vnFlagUniforms.uBright.value = isDarkMode ? 0.94 : 1.0;
        maiFlowerMat.color.setHex(isDarkMode ? 0xdec47c : 0xffffff);
        daoFlowerMat.color.setHex(isDarkMode ? 0xdfb2c2 : 0xffffff);
        for (let i = 0; i < shopWinMats.length; i++) shopWinMats[i].color.setHex(isDarkMode ? 0xffcb6b : 0x3b2a1e);
        for (let i = 0; i < houseGlowMats.length; i++) houseGlowMats[i].color.setHex(isDarkMode ? 0xffc864 : 0x4b3120);
        for (let i = 0; i < lanternHalos.length; i++) lanternHalos[i].visible = isDarkMode && isBuilding && buildTime > 4.2;

        if (isDarkMode) {
          hemiLight.color.setHex(0x6b7fd7); hemiLight.groundColor.setHex(0x1e2038); hemiLight.intensity = 0.72;
          sunLight.color.setHex(0xffe0a3); sunLight.intensity = 0.54;
          plazaLight.intensity = 1.65; hearthLight.intensity = 1.95; riverLight.intensity = 1.5;
          daySkyGroup.visible = false; nightSkyGroup.visible = true;
          lotusMesh.visible = isBuilding && buildTime >= 10.2; skyLanternMesh.visible = isBuilding && buildTime >= 10.5;
          for (let i = 0; i < swallows.length; i++) swallows[i].group.visible = false;
        } else {
          hemiLight.color.setHex(0xdff0ff); hemiLight.groundColor.setHex(0x6f8e56); hemiLight.intensity = 0.96;
          sunLight.color.setHex(0xfff1d2); sunLight.intensity = 1.42;
          plazaLight.intensity = 0; hearthLight.intensity = 0.35; riverLight.intensity = 0;
          daySkyGroup.visible = true; nightSkyGroup.visible = false;
          lotusMesh.visible = false; skyLanternMesh.visible = false;
          for (let i = 0; i < swallows.length; i++) swallows[i].group.visible = true;
        }
        if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
      }

      const targetCenter = new THREE.Vector3(0, 7.6, 2.0);
      function getOptimalCamRadius() {
        const w = Math.max(1, container.clientWidth), h = Math.max(1, container.clientHeight);
        const aspect = w / h;
        const tanV = Math.tan((FOV_DEG * 0.5) * (Math.PI / 180));
        const tanH = tanV * aspect;
        const halfHeight = aspect < 0.85 ? 42.0 : 39.0;
        const halfWidth = aspect < 0.85 ? 56.5 : 57.0;
        return clamp(Math.max(halfHeight / tanV, halfWidth / tanH), 42, 340);
      }
      let camTheta = 0.24, camPhi = 1.12, targetPhi = 1.12;
      let baseFitRadius = getOptimalCamRadius();
      let camRadius = baseFitRadius, targetRadius = baseFitRadius;
      let thetaVel = 0, camShakePower = 0, cinematicActive = false;

      function syncViewportSize() {
        const w = Math.max(1, container.clientWidth), h = Math.max(1, container.clientHeight);
        camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h);
        const newFit = getOptimalCamRadius();
        const zr = targetRadius / Math.max(1, baseFitRadius);
        baseFitRadius = newFit; targetRadius = clamp(baseFitRadius * zr, 42, 340);
      }
      syncViewportSize(); camRadius = targetRadius;
      addTrackedListener(window, 'resize', syncViewportSize);
      addTrackedListener(window, 'orientationchange', () => trackTimeout(syncViewportSize, 120));

      const activePointers = new Map();
      let isDragging = false, lastX = 0, lastY = 0, lastPinchDist = 0, lastTapTime = 0, hintDismissed = false;
      function dismissHint() { if (!hintDismissed) { hintDismissed = true; uiPatch({ dismissHint: true }); } }
      function triggerCelebrationBurst() {
        if (isDarkMode) {
          spawnFireworkBurst(randRange(-20, 20), randRange(28, 42), randRange(-14, 10), FINALE_PALETTES[Math.floor(rand() * FINALE_PALETTES.length)], 60, rand() > 0.4 ? 'chrys' : 'willow');
          triggerFlash(0.18, 120);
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
        dismissHint(); cinematicActive = false;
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
          if (lastPinchDist > 0) targetRadius = clamp(targetRadius - (d - lastPinchDist) * 0.34, 32, 340);
          lastPinchDist = d; return;
        }
        if (!isDragging) return;
        const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY;
        camTheta -= dx * 0.0068; thetaVel = -dx * 0.0011;
        targetPhi = clamp(targetPhi - dy * 0.0054, 0.32, 1.48);
      });
      function onPointerUp(e) {
        if (!activePointers.has(e.pointerId)) return;
        activePointers.delete(e.pointerId);
        if (activePointers.size === 0) {
          isDragging = false; const now = performance.now();
          if (now - lastTapTime < 280 && hasStarted) triggerCelebrationBurst();
          lastTapTime = now;
        }
      }
      addTrackedListener(renderer.domElement, 'pointerup', onPointerUp);
      addTrackedListener(renderer.domElement, 'pointercancel', onPointerUp);
      addTrackedListener(renderer.domElement, 'wheel', (e) => {
        if (!hasStarted) return;
        dismissHint(); cinematicActive = false;
        targetRadius = clamp(targetRadius + e.deltaY * 0.09, 32, 340);
      }, { passive: true });

      // =========================================================================
      // 13. SEQUENTIAL CHRISTMAS-STYLE INTRO -> 6-ACT CINEMATIC BUILD -> ANIMATE
      // =========================================================================
      let hasStarted = false, isBuilding = false, buildTime = 0, allAsmSettled = false, boatSigShown = false;
      let finaleCueIdx = 0, finaleReplayOffset = null, finaleHasPlayedInNight = false, autoFireworkTimer = 0, shadowsFrozen = false;
      let isPageHidden = false;

      addTrackedListener(document, 'visibilitychange', () => {
        isPageHidden = document.hidden;
        if (!isPageHidden && !disposed) { lastTime = performance.now(); if (!rafId) rafId = requestAnimationFrame(animate); }
      });

      function resetSceneForBuild() {
        clearIntroTimers();
        isBuilding = false; buildTime = 0; allAsmSettled = false; boatSigShown = false;
        finaleCueIdx = 0; finaleReplayOffset = null; finaleHasPlayedInNight = false; autoFireworkTimer = 0; shadowsFrozen = false;
        if (renderer.shadowMap.enabled) { renderer.shadowMap.autoUpdate = true; renderer.shadowMap.needsUpdate = true; }
        flagMesh.visible = false; flagMesh.scale.set(0.02, 1, 1); flagMesh.position.y = 14.0;
        if (heroBoatObj.sigWrap) heroBoatObj.sigWrap.visible = false;
        lotusMesh.visible = false; skyLanternMesh.visible = false;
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
        camTheta = -0.68; camPhi = 1.24; targetPhi = 1.24;
        targetRadius = clamp(baseFitRadius * 0.78, 42, 340);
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
        }, 11500));

        introTimers.push(trackTimeout(() => dismissHint(), 19500));
      }

      function triggerStart(withMusic) {
        if (hasStarted) return;
        hasStarted = true;
        if (withMusic) { userMuted = false; startMusic(); } else userMuted = true;
        playIntroAndBuild();
      }

      let lastTime = performance.now(), elapsed = 0;
      function animate(now) {
        if (disposed || isPageHidden) { rafId = 0; return; }
        rafId = requestAnimationFrame(animate);
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
        lastTime = now; elapsed += dt; const time = elapsed;

        if (isBuilding) buildTime += dt * (buildTime < BUILD_DONE_AT ? BUILD_SPEED_SCALE : 1.0);
        riverUniforms.uTime.value = time; vnFlagUniforms.uTime.value = time;

        // Cinematic Camera Crane Sweep
        if (cinematicActive && isBuilding) {
          const p = clamp(buildTime / BUILD_DONE_AT, 0, 1);
          if (p < 0.38) {
            camTheta = lerp(-0.68, 0.14, easeInOutCubic(p / 0.38));
            targetPhi = lerp(1.24, 1.12, p / 0.38);
            targetRadius = clamp(baseFitRadius * lerp(0.78, 0.92, p / 0.38), 42, 340);
          } else if (p < 0.72) {
            const sp = (p - 0.38) / 0.34;
            camTheta = lerp(0.14, 0.52, easeInOutCubic(sp));
            targetPhi = lerp(1.12, 1.04, sp);
            targetRadius = clamp(baseFitRadius * lerp(0.92, 0.85, Math.sin(sp * Math.PI)), 42, 340);
          } else {
            const sp = (p - 0.72) / 0.28;
            camTheta = lerp(0.52, 0.24, easeOutCubic(sp));
            targetPhi = lerp(1.04, 1.08, sp);
            targetRadius = clamp(baseFitRadius * lerp(0.88, 1.0, sp), 42, 340);
          }
          if (p >= 1) cinematicActive = false;
        } else if (!isDragging) {
          camTheta += (hasStarted ? 0.075 : 0.055) * dt + thetaVel;
          thetaVel *= Math.pow(0.04, dt);
        }
        camPhi += (targetPhi - camPhi) * Math.min(1, dt * 5.8);
        camRadius += (targetRadius - camRadius) * Math.min(1, dt * 5.0);
        let sx = 0, sy = 0;
        if (camShakePower > 0.002) { sx = (Math.random() - 0.5) * camShakePower; sy = (Math.random() - 0.5) * camShakePower; camShakePower *= Math.pow(0.03, dt); }
        camera.position.set(
          targetCenter.x + camRadius * Math.sin(camPhi) * Math.sin(camTheta) + sx,
          targetCenter.y + camRadius * Math.cos(camPhi) + sy,
          targetCenter.z + camRadius * Math.sin(camPhi) * Math.cos(camTheta)
        );
        camera.lookAt(targetCenter);
        skyBackdropGroup.position.copy(camera.position);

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

        // Group & Instanced Assembly (frozen once settled!)
        if (isBuilding && !allAsmSettled) {
          let pending = 0;
          for (let i = 0; i < asmGroups.length; i++) {
            const it = asmGroups[i]; if (it.settled) continue;
            const p = (buildTime - it.delay) / it.duration;
            if (p <= 0) { it.obj.visible = false; pending++; continue; }
            it.obj.visible = true;
            if (p >= 1) { it.obj.position.y = it.baseY; it.obj.scale.set(1, 1, 1); it.obj.rotation.y = it.origRy; it.settled = true; continue; }
            pending++; const ep = easeOutCubic(p), eb = easeOutBack(p);
            if (it.mode === 'spiralRise') { it.obj.position.y = it.baseY - (1 - ep) * 32.0; it.obj.rotation.y = it.origRy + (1 - ep) * 0.85; }
            else if (it.mode === 'rise') { it.obj.position.y = it.baseY - (1 - eb) * 9.5; it.obj.scale.setScalar(clamp(0.28 + 0.72 * ep, 0.01, 1.08)); }
            else if (it.mode === 'growY') { it.obj.position.y = it.baseY; it.obj.scale.set(clamp(0.22 + 0.78 * ep, 0.01, 1), clamp(eb, 0.01, 1.06), clamp(0.22 + 0.78 * ep, 0.01, 1)); }
            else { it.obj.position.y = it.baseY; it.obj.scale.setScalar(clamp(eb, 0.01, 1.12)); }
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
              bp++; const eb = clamp(easeOutBack(p), 0.01, 1.16);
              tmpDummy.position.set(it.x, it.y - (1 - easeOutCubic(p)) * 1.4, it.z);
              tmpDummy.rotation.set(it.rx, it.ry, it.rz); tmpDummy.scale.set(it.sx * eb, it.sy * eb, it.sz * eb);
              tmpDummy.updateMatrix(); batch.mesh.setMatrixAt(i, tmpDummy.matrix);
            }
            if (dirty) batch.mesh.instanceMatrix.needsUpdate = true;
            if (bp === 0) batch.allSettled = true; else pending += bp;
          }
          if (pending === 0 && buildTime >= BUILD_DONE_AT) {
            allAsmSettled = true;
            if (!isMobile && !shadowsFrozen && renderer.shadowMap.enabled) {
              renderer.shadowMap.needsUpdate = true; renderer.shadowMap.autoUpdate = false; shadowsFrozen = true;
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

        // Hoi An Lanterns
        if (isBuilding && buildTime > 4.0) {
          for (let i = 0; i < lanternPositions.length; i++) {
            const lp = lanternPositions[i], lpAge = (buildTime - lp.delay) / 0.65; if (lpAge <= 0) continue;
            const sc = clamp(easeOutBack(Math.min(1, lpAge)), 0.01, 1.05), sw = Math.sin(time * 2.1 + lp.phase) * 0.14;
            tmpDummy.position.set(lp.x + sw, lp.y, lp.z); tmpDummy.rotation.set(0, 0, sw * 1.2);
            tmpDummy.scale.set(0.95 * sc, 1.24 * sc, 0.95 * sc); tmpDummy.updateMatrix(); lanternBulbs.setMatrixAt(i, tmpDummy.matrix);
            lanternHalos[i].visible = isDarkMode && lpAge > 0.25; lanternHalos[i].position.set(lp.x + sw, lp.y, lp.z);
          }
          lanternBulbs.instanceMatrix.needsUpdate = true;
        }

        // CONTINUOUSLY GLIDING BOATS + ANIMATED OARSMEN + WAKE PULSES!
        if (isBuilding && buildTime > 5.0) {
          const hx = HERO_BOAT_BASE_X + Math.sin(time * 0.34) * 6.8;
          const hSlope = riverSlope(hx);
          heroBoat.position.set(hx, 0.06 + Math.sin(time * 2.0) * 0.1, riverZ(hx) + Math.cos(time * 0.34) * 0.65);
          heroBoat.rotation.y = -Math.atan(hSlope) * 0.75 + Math.cos(time * 0.34) * 0.14;
          heroBoat.rotation.z = Math.sin(time * 1.4) * 0.028;
          heroBoatObj.wakeL.scale.x = 0.85 + Math.sin(time * 4.5) * 0.2;
          heroBoatObj.wakeR.scale.x = 0.85 + Math.cos(time * 4.5) * 0.2;

          for (let i = 0; i < activeBoats.length; i++) {
            const b = activeBoats[i];
            b.x += b.spd * b.dir * dt;
            if (b.x > 44) b.x = -44;
            if (b.x < -44) b.x = 44;
            const slope = riverSlope(b.x);
            b.obj.group.position.set(b.x, 0.04 + Math.sin(time * 2.1 + i) * 0.07, riverZ(b.x) + b.zOff);
            b.obj.group.rotation.y = (b.dir > 0 ? -Math.atan(slope) : Math.PI - Math.atan(slope));
            b.obj.wakeL.scale.x = 0.82 + Math.sin(time * 5.0 + i) * 0.22;
            b.obj.wakeR.scale.x = 0.82 + Math.cos(time * 5.0 + i) * 0.22;
          }
          for (let i = 0; i < rowers.length; i++) {
            const rw = rowers[i];
            const st = Math.sin(time * 3.8 + rw.phase);
            rw.oar.rotation.y = st * 0.52;
            rw.oar.rotation.x = Math.cos(time * 3.8 + rw.phase) * 0.16;
            rw.person.armL.rotation.x = -0.6 + st * 0.35;
            rw.person.armR.rotation.x = -0.6 + st * 0.35;
          }
        }

        // ANIMATED 39+ VIETNAMESE PEOPLE (Children running, Adults strolling, Ông Đồ, Drummer, Ông Địa!)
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
            wk.t += wk.spd * 0.28 * wk.dir * dt;
            if (wk.t > 1) { wk.t = 1; wk.dir = -1; }
            if (wk.t < 0) { wk.t = 0; wk.dir = 1; }
            const wx = lerp(wk.x0, wk.x1, wk.t), wz = lerp(wk.z0, wk.z1, wk.t);
            let wy = 0.16;
            // Lift cleanly when crossing Chùa Cầu bridge deck!
            if (Math.abs(wx - BRIDGE_X) < 2.2 && Math.abs(wz - BRIDGE_Z) < 6.8) {
              const bf = (wz - (BRIDGE_Z - 6.7)) / 13.4;
              wy = Math.sin(clamp(bf, 0, 1) * Math.PI) * 2.15 + 0.34;
            }
            wk.group.position.set(wx, wy, wz);
            wk.group.rotation.y = Math.atan2((wk.x1 - wk.x0) * wk.dir, (wk.z1 - wk.z0) * wk.dir);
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
            } else {
              sp.armR.rotation.z = -0.28 + Math.sin(time * 2.4 + sp.phase) * 0.18;
            }
          }
        }

        // Hearth, Lion Dance, Drum, Cây Nêu & Firecrackers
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
        }
        for (let i = 0; i < neuCharms.length; i++) neuCharms[i].g.rotation.z = Math.sin(time * 2.0 + neuCharms[i].phase) * 0.18;
        for (let i = 0; i < fcSway.length; i++) fcSway[i].g.rotation.z = Math.sin(time * 2.3 + fcSway[i].phase) * 0.1;

        const stActive = isBuilding && buildTime > 9.8;
        for (let i = 0; i < STEAM_COUNT; i++) {
          const sp = steamPuffs[i], t = (sp.phase + time * 0.34) % 1;
          if (!stActive) tmpDummy.scale.set(0.0001, 0.0001, 0.0001);
          else {
            tmpDummy.position.set(HOUSE_X - 4.4 + sp.xOff + Math.sin(time + i) * 0.28, 1.75 + t * 4.1, HOUSE_Z + 5.8 + sp.zOff);
            tmpDummy.scale.setScalar((0.55 + t * 1.15) * (1 - t * 0.48));
          }
          tmpDummy.updateMatrix(); steamMesh.setMatrixAt(i, tmpDummy.matrix);
        }
        steamMesh.instanceMatrix.needsUpdate = true;

        for (let i = 0; i < miniIslands.length; i++) {
          const mi = miniIslands[i]; mi.ang += mi.spd * dt;
          mi.group.position.set(Math.cos(mi.ang) * mi.r, mi.y + Math.sin(time * 1.2 + i) * 1.2, Math.sin(mi.ang) * mi.r);
          mi.group.rotation.y += 0.1 * dt;
        }

        if (isDarkMode && isBuilding && buildTime > 10.2) {
          lotusMesh.visible = true;
          for (let i = 0; i < LOTUS_COUNT; i++) {
            const lt = lotusItems[i]; lt.x += lt.spd * dt; if (lt.x > 44) lt.x = -44;
            tmpDummy.position.set(lt.x, 0.12 + Math.sin(time * 2.2 + lt.phase) * 0.05, riverZ(lt.x) + lt.zOff);
            tmpDummy.rotation.set(0, time * 0.4 + lt.phase, 0); tmpDummy.scale.setScalar(lt.sc);
            tmpDummy.updateMatrix(); lotusMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          lotusMesh.instanceMatrix.needsUpdate = true;
          skyLanternMesh.visible = true;
          for (let i = 0; i < SKY_LANTERN_COUNT; i++) {
            const sl = skyLanterns[i]; sl.y += sl.spd * dt; if (sl.y > 58) sl.y = 6;
            tmpDummy.position.set(sl.x + Math.sin(time * 0.65 + sl.phase) * 1.8, sl.y, sl.z + Math.cos(time * 0.55 + sl.phase) * 1.4);
            tmpDummy.rotation.set(0, sl.phase, Math.sin(time + sl.phase) * 0.08); tmpDummy.scale.setScalar(0.95);
            tmpDummy.updateMatrix(); skyLanternMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          skyLanternMesh.instanceMatrix.needsUpdate = true;
        } else { lotusMesh.visible = false; skyLanternMesh.visible = false; }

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
            const st = skyStars[i], tw = 0.62 + 0.45 * Math.sin(time * st.speed + st.phase);
            tmpDummy.position.set(st.x, st.y, st.z); tmpDummy.scale.setScalar(st.size * tw);
            tmpDummy.updateMatrix(); skyStarMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          skyStarMesh.instanceMatrix.needsUpdate = true;
        }

        if (petalMode > 0) {
          const whirl = (!isDarkMode && isBuilding && buildTime >= BUILD_DONE_AT && buildTime < BUILD_DONE_AT + FINALE_DURATION) ? 2.3 : 1.0;
          const mult = (petalMode === 2 ? 1.85 : 1.0) * whirl;
          for (let i = 0; i < PETAL_COUNT; i++) {
            const p = petals[i]; p.y -= p.vy * mult * dt;
            p.x += Math.sin(time * 0.9 + p.phase) * p.drift * mult * dt;
            p.z += Math.cos(time * 0.8 + p.phase) * p.drift * 0.85 * mult * dt;
            if (p.y < -3) { p.y = 44 + rand() * 5; p.x = randRange(-52, 52); p.z = randRange(-52, 52); }
            tmpDummy.position.set(p.x, p.y, p.z); tmpDummy.rotation.set(time * 1.6 + p.phase, time * 1.2, p.phase);
            tmpDummy.scale.setScalar(p.sc); tmpDummy.updateMatrix(); petalMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          petalMesh.instanceMatrix.needsUpdate = true;
        }

        // Act 6 Night Giao Thừa Fireworks Symphony
        if (isBuilding && isDarkMode && buildTime >= BUILD_DONE_AT) {
          const origin = finaleReplayOffset !== null ? finaleReplayOffset : BUILD_DONE_AT;
          const ft = buildTime - origin;
          if (finaleCueIdx < FINALE_CUES.length) {
            finaleHasPlayedInNight = true;
            while (finaleCueIdx < FINALE_CUES.length && ft >= FINALE_CUES[finaleCueIdx].t) {
              const cue = FINALE_CUES[finaleCueIdx];
              spawnFireworkBurst(cue.x, cue.y, cue.z, FINALE_PALETTES[finaleCueIdx % FINALE_PALETTES.length], cue.n, cue.s);
              if (finaleCueIdx % 4 === 0) triggerFlash(0.18, 120);
              finaleCueIdx++;
            }
          } else {
            autoFireworkTimer += dt;
            if (autoFireworkTimer > 3.2) {
              autoFireworkTimer = 0;
              spawnFireworkBurst(randRange(-24, 24), randRange(28, 42), randRange(-18, 8), FINALE_PALETTES[Math.floor(rand() * FINALE_PALETTES.length)], 54, rand() > 0.45 ? 'willow' : 'chrys');
            }
          }
        }
        let fwDirty = false;
        for (let i = 0; i < FW_COUNT; i++) {
          const p = fwPool[i]; if (!p.active) continue; p.life += dt;
          if (p.life >= p.maxLife) { p.active = false; tmpDummy.scale.set(0.0001, 0.0001, 0.0001); }
          else {
            const drag = Math.pow(1 - p.drag, dt * 6);
            p.vx *= drag; p.vz *= drag; p.vy = p.vy * drag - p.grav * dt;
            p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
            tmpDummy.position.set(p.x, p.y, p.z); tmpDummy.rotation.set(p.life * 3.0, p.life * 2.2, 0);
            tmpDummy.scale.setScalar(Math.max(0.001, p.size * (1 - p.life / p.maxLife)));
          }
          tmpDummy.updateMatrix(); fwMesh.setMatrixAt(i, tmpDummy.matrix); fwDirty = true;
        }
        if (fwDirty) fwMesh.instanceMatrix.needsUpdate = true;

        renderer.render(scene, camera);
      }

      resetSceneForBuild();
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
          const wasDark = isDarkMode; applyTheme(!!dark);
          if (!wasDark && isDarkMode && isBuilding && buildTime >= BUILD_DONE_AT && !finaleHasPlayedInNight) {
            finaleReplayOffset = buildTime; finaleCueIdx = 0; finaleHasPlayedInNight = true; autoFireworkTimer = 0;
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
          if (disposed || !hasMusic) return;
          if (isMusicPlaying) { userMuted = true; stopMusic(); } else { userMuted = false; startMusic(); }
        },
        dispose() {
          if (disposed) return; disposed = true;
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
