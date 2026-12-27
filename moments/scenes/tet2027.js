/* TOMORROW Moments - Tet Dinh Mui 2027: "Đảo Xuân Đất Việt"
 * Grand 3-Zone Stylized Low-Poly 3D Diorama (ISLAND_R = 36)
 *   Zone A: Central Heritage Plaza (Colossal 5-petal Mai & Đào, Cây Nêu, Nhà 3 gian cổ, Kỳ Đài Flagpole y=32, Lion Dance)
 *   Zone B: Old Quarter & Lantern Streets (16 instanced shophouses, Tam Quan 3-arch gate, 7 Tet market stalls, catenary Hoi An lanterns)
 *   Zone C: Làng Hoa Sa Đéc & Wide Emerald Riverfront (Chùa Cầu covered bridge, stone embankments, Cúc mâm xôi, Vạn thọ, Cây quất,
 *           bougainvillea trellises, bamboo groves, 5 flower boats + Hero Boat with tasteful top-down "Thanh Tiền" rose signature)
 *
 * Strict Three.js r128 compatibility, aggressive InstancedMesh batching (< 80 draw calls),
 * zero per-frame allocations, GPU water/flag shaders, _allSettled matrix freeze, full dispose().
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
      function addTrackedListener(target, type, fn, opts) {
        if (!target || !target.addEventListener) return;
        target.addEventListener(type, fn, opts);
        trackedListeners.push([target, type, fn, opts]);
      }

      // =========================================================================
      // 1. DETERMINISTIC PRNG, EASING, WORLD COORDINATES & DEVICE BUDGETS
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
        const c1 = 1.62;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      }

      const ISLAND_R = 36.0;
      const RIVER_HALF_W = 4.6;
      function riverZ(x) {
        return 18.2 + Math.sin(x * 0.095) * 3.8;
      }
      function islandMaxR(ang) {
        return ISLAND_R + Math.sin(ang * 5.0) * 1.05 + Math.cos(ang * 3.0 + 0.55) * 1.15;
      }

      // Zone A Anchor Coordinates (verified collision-free)
      const MAI_X = -1.2, MAI_Z = -1.2;
      const DAO_X = -12.6, DAO_Z = -5.6;
      const NEU_X = 7.6, NEU_Z = 2.6;
      const HOUSE_X = -0.5, HOUSE_Z = -14.2;
      const FLAG_X = 14.0, FLAG_Z = -9.5;
      const LION_X = 3.2, LION_Z = 4.6;
      const DRUM_X = 0.2, DRUM_Z = 5.4;
      const GATE_X = -5.2, GATE_Z = 9.0;
      const BRIDGE_X = -5.5;
      const BRIDGE_Z = riverZ(BRIDGE_X); // ~16.3
      const HERO_BOAT_X = 5.6;
      const HERO_BOAT_Z = riverZ(HERO_BOAT_X); // ~20.2

      // Device-scaled particle & instancing budgets
      const MAI_COUNT = isMobile ? 1600 : (isTablet ? 2050 : 2500);
      const DAO_COUNT = isMobile ? 900 : (isTablet ? 1200 : 1550);
      const PETAL_COUNT = isMobile ? 160 : (isTablet ? 260 : 380);
      const LOTUS_COUNT = isMobile ? 28 : (isTablet ? 42 : 56);
      const SKY_LANTERN_COUNT = isMobile ? 10 : (isTablet ? 14 : 18);
      const FW_COUNT = isMobile ? 420 : (isTablet ? 640 : 880);
      const COMET_TRAIL_COUNT = isMobile ? 90 : 150;
      const SKY_STAR_COUNT = isMobile ? 120 : (isTablet ? 180 : 240);
      const STEAM_COUNT = isMobile ? 12 : 18;

      // Epic 6-Act Cinematic Timing
      const BUILD_DONE_AT = 12.5;
      const BUILD_SPEED_SCALE = 0.78;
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
      // 3. THREE.JS SCENE, RENDERER, CACHES & LEAN LIGHTING
      // =========================================================================
      let isDarkMode = !!ctx.isDark;
      let currentLang = ctx.lang || 'vi';
      const scene = new THREE.Scene();
      const FOV_DEG = 40;
      const camera = new THREE.PerspectiveCamera(FOV_DEG, 1, 0.5, 1200);

      const renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: true,
        powerPreference: 'high-performance'
      });
      renderer.setPixelRatio(isMobile ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.25));
      renderer.shadowMap.enabled = !isMobile;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.shadowMap.autoUpdate = true;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      container.appendChild(renderer.domElement);

      const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1);

      const skyBackdropGroup = new THREE.Group();
      scene.add(skyBackdropGroup);

      const matCache = new Map();
      const extraTextures = [];
      function registerTex(t) {
        if (t) extraTextures.push(t);
        return t;
      }
      function stdMat(hex, roughness = 0.78, metalness = 0.04, opts = {}) {
        const key = `s_${hex}_${roughness}_${metalness}_${opts.emissive || 0}_${opts.emissiveIntensity ?? 0.6}_${opts.flat === false ? 0 : 1}_${opts.double ? 1 : 0}_${opts.op ?? 1}`;
        if (matCache.has(key)) return matCache.get(key);
        const cfg = {
          color: hex,
          roughness,
          metalness,
          flatShading: opts.flat !== false
        };
        if (opts.emissive !== undefined) {
          cfg.emissive = opts.emissive;
          cfg.emissiveIntensity = opts.emissiveIntensity ?? 0.6;
        }
        if (opts.double) cfg.side = THREE.DoubleSide;
        if (opts.op !== undefined && opts.op < 1) {
          cfg.transparent = true;
          cfg.opacity = opts.op;
        }
        const m = new THREE.MeshStandardMaterial(cfg);
        matCache.set(key, m);
        return m;
      }
      function basicMat(hex, opts = {}) {
        const key = `b_${hex}_${opts.op ?? 1}_${opts.double ? 1 : 0}_${opts.toneMapped === false ? 0 : 1}_${opts.depthWrite === false ? 0 : 1}`;
        if (matCache.has(key)) return matCache.get(key);
        const cfg = { color: hex };
        if (opts.op !== undefined && opts.op < 1) {
          cfg.transparent = true;
          cfg.opacity = opts.op;
        }
        if (opts.double) cfg.side = THREE.DoubleSide;
        if (opts.toneMapped === false) cfg.toneMapped = false;
        if (opts.depthWrite === false) cfg.depthWrite = false;
        const m = new THREE.MeshBasicMaterial(cfg);
        matCache.set(key, m);
        return m;
      }

      // Lean Lighting Budget: 1 HemisphereLight + 1 DirectionalLight + 3 key PointLights
      const hemiLight = new THREE.HemisphereLight(0xdff0ff, 0x6f8e56, 0.92);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(0xfff1d2, 1.38);
      sunLight.position.set(42, 62, 34);
      if (!isMobile) {
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.set(1024, 1024);
        sunLight.shadow.camera.near = 15;
        sunLight.shadow.camera.far = 180;
        const d = 44;
        sunLight.shadow.camera.left = -d;
        sunLight.shadow.camera.right = d;
        sunLight.shadow.camera.top = d;
        sunLight.shadow.camera.bottom = -d;
        sunLight.shadow.bias = -0.0008;
      }
      scene.add(sunLight);

      const hearthLight = new THREE.PointLight(0xff8c2b, 0.0, 22, 1.5);
      hearthLight.position.set(HOUSE_X - 4.4, 2.2, HOUSE_Z + 5.6);
      scene.add(hearthLight);

      const plazaLight = new THREE.PointLight(0xffca68, 0.0, 34, 1.35);
      plazaLight.position.set(MAI_X, 9.5, MAI_Z + 3.0);
      scene.add(plazaLight);

      const riverLight = new THREE.PointLight(0xffa95c, 0.0, 26, 1.4);
      riverLight.position.set(HERO_BOAT_X, 3.8, HERO_BOAT_Z);
      scene.add(riverLight);

      function enableShadows(mesh, cast = true, receive = true) {
        if (!isMobile) {
          mesh.castShadow = cast;
          mesh.receiveShadow = receive;
        }
        return mesh;
      }

      // Pre-allocated scratch objects (ZERO allocations inside animate())
      const tmpDummy = new THREE.Object3D();
      const tmpVecA = new THREE.Vector3();
      const tmpVecB = new THREE.Vector3();
      const tmpColor = new THREE.Color();

      // =========================================================================
      // 4. HIGH-CRAFT PROCEDURAL TEXTURES & CROSS-QUAD FLOWER GEOMETRY
      // =========================================================================
      function makeGlowTexture() {
        const c = document.createElement('canvas');
        c.width = 128; c.height = 128;
        const g = c.getContext('2d');
        const grad = g.createRadialGradient(64, 64, 2, 64, 64, 62);
        grad.addColorStop(0.0, 'rgba(255, 248, 224, 1.0)');
        grad.addColorStop(0.28, 'rgba(255, 214, 128, 0.72)');
        grad.addColorStop(0.62, 'rgba(255, 160, 64, 0.22)');
        grad.addColorStop(1.0, 'rgba(255, 140, 40, 0.0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 128, 128);
        return registerTex(new THREE.CanvasTexture(c));
      }
      const sharedGlowTex = makeGlowTexture();
      function makeGlowSprite(hex, scale, opacity = 0.75) {
        const mat = new THREE.SpriteMaterial({
          map: sharedGlowTex,
          color: hex,
          transparent: true,
          opacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false
        });
        const sp = new THREE.Sprite(mat);
        sp.scale.set(scale, scale, 1);
        return sp;
      }

      // Crisp 5-Petal Blossom Texture (Mai Vàng & Đào Phai — ZERO BLOBS!)
      function createBlossomTexture(kind) {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 512;
        const g = c.getContext('2d');
        g.clearRect(0, 0, 512, 512);
        const cx = 256, cy = 256;

        const isMai = kind === 'mai';
        const petalCount = 5;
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
          } else {
            gr.addColorStop(0.0, '#e11d64');
            gr.addColorStop(0.24, '#ff6b98');
            gr.addColorStop(0.66, '#ffb3c9');
            gr.addColorStop(1.0, '#ffe8f0');
          }
          g.fillStyle = gr;
          g.beginPath();
          g.moveTo(0, -16);
          if (isMai) {
            // Rounded plump apricot petal
            g.bezierCurveTo(-52, -32, -96, -98, -74, -158);
            g.bezierCurveTo(-52, -214, 52, -214, 74, -158);
            g.bezierCurveTo(96, -98, 52, -32, 0, -16);
          } else {
            // Delicate peach petal with gentle tip notch
            g.bezierCurveTo(-48, -34, -92, -104, -68, -164);
            g.quadraticCurveTo(-24, -212, 0, -196);
            g.quadraticCurveTo(24, -212, 68, -164);
            g.bezierCurveTo(92, -104, 48, -34, 0, -16);
          }
          g.closePath();
          g.fill();

          // Subtle edge definition & delicate central veins
          g.strokeStyle = isMai ? 'rgba(217, 119, 6, 0.28)' : 'rgba(190, 24, 93, 0.24)';
          g.lineWidth = 4;
          g.stroke();

          g.strokeStyle = isMai ? 'rgba(255, 250, 210, 0.5)' : 'rgba(255, 245, 250, 0.5)';
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(0, -30);
          g.quadraticCurveTo(-18, -95, -24, -155);
          g.moveTo(0, -30);
          g.lineTo(0, -162);
          g.moveTo(0, -30);
          g.quadraticCurveTo(18, -95, 24, -155);
          g.stroke();
          g.restore();
        }

        // Core shading + delicate radial stamens
        const coreR = g.createRadialGradient(cx, cy, 4, cx, cy, 56);
        if (isMai) {
          coreR.addColorStop(0.0, '#b45309');
          coreR.addColorStop(0.6, '#d97706');
          coreR.addColorStop(1.0, 'rgba(245, 158, 11, 0)');
        } else {
          coreR.addColorStop(0.0, '#9d174d');
          coreR.addColorStop(0.55, '#db2777');
          coreR.addColorStop(1.0, 'rgba(244, 114, 182, 0)');
        }
        g.fillStyle = coreR;
        g.beginPath(); g.arc(cx, cy, 58, 0, Math.PI * 2); g.fill();

        const stamenCount = isMai ? 16 : 14;
        for (let s = 0; s < stamenCount; s++) {
          const sa = (s / stamenCount) * Math.PI * 2 + 0.12;
          const len = 42 + (s % 3) * 14;
          const ex = cx + Math.cos(sa) * len;
          const ey = cy + Math.sin(sa) * len;
          g.strokeStyle = isMai ? '#fef3c7' : '#ffe4e6';
          g.lineWidth = 3.5;
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(ex, ey); g.stroke();
          g.fillStyle = isMai ? '#c2410c' : '#f59e0b';
          g.beginPath(); g.arc(ex, ey, 7.5, 0, Math.PI * 2); g.fill();
        }

        g.fillStyle = isMai ? '#facc15' : '#fde047';
        g.beginPath(); g.arc(cx, cy, 14, 0, Math.PI * 2); g.fill();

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

      // Build volumetric 3-crossed-quad flower geometry (no BufferGeometryUtils needed in r128)
      function createCrossedFlowerGeo(size) {
        const s = size * 0.5;
        const positions = [];
        const normals = [];
        const uvs = [];
        const indices = [];
        let baseIdx = 0;

        function pushPlane(rx, ry, rz, oy) {
          const verts = [
            new THREE.Vector3(-s, -s, 0),
            new THREE.Vector3( s, -s, 0),
            new THREE.Vector3( s,  s, 0),
            new THREE.Vector3(-s,  s, 0)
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
        // 3 intersecting angled quads = lush 5-petal blossom from every orbit angle!
        pushPlane(-0.42, 0.0, 0.0, 0);
        pushPlane(0.38, Math.PI * 0.58, 0.2, 0.03);
        pushPlane(-Math.PI * 0.42, -Math.PI * 0.35, -0.15, -0.02);

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.setIndex(indices);
        return geo;
      }

      // Layered Chrysanthemum / Marigold petal dome texture (for Cúc mâm xôi & Vạn thọ)
      function createChrysanthemumTexture() {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        g.fillStyle = '#c4c4c4';
        g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 160; i++) {
          const x = (i * 53) % 256;
          const y = (i * 97 + Math.floor(i / 8) * 19) % 256;
          const r = 9 + (i % 5) * 1.8;
          g.fillStyle = i % 3 === 0 ? '#9e9e9e' : '#b8b8b8';
          g.beginPath(); g.arc(x, y, r + 1.5, 0, Math.PI * 2); g.fill();
          for (let p = 0; p < 6; p++) {
            const pa = (p / 6) * Math.PI * 2 + i * 0.3;
            g.fillStyle = p % 2 === 0 ? '#ffffff' : '#efefef';
            g.beginPath();
            g.arc(x + Math.cos(pa) * r * 0.52, y + Math.sin(pa) * r * 0.52, r * 0.44, 0, Math.PI * 2);
            g.fill();
          }
          g.fillStyle = '#e0e0e0';
          g.beginPath(); g.arc(x, y, r * 0.25, 0, Math.PI * 2); g.fill();
        }
        const tex = registerTex(new THREE.CanvasTexture(c));
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(2, 1.5);
        tex.anisotropy = maxAniso;
        return tex;
      }

      // Traditional Vietnamese red brick courtyard (gạch tàu)
      function createBrickTexture() {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        g.fillStyle = '#9c3f28';
        g.fillRect(0, 0, 256, 256);
        const s = 64;
        for (let r = 0; r < 4; r++) {
          for (let col = 0; col < 4; col++) {
            const sh = (r + col) % 2 === 0 ? '#b95238' : '#a9462f';
            g.fillStyle = sh;
            g.fillRect(col * s + 3, r * s + 3, s - 6, s - 6);
            g.strokeStyle = 'rgba(255, 224, 196, 0.14)';
            g.lineWidth = 2;
            g.strokeRect(col * s + 5, r * s + 5, s - 10, s - 10);
          }
        }
        const tex = registerTex(new THREE.CanvasTexture(c));
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(3, 3);
        tex.anisotropy = maxAniso;
        return tex;
      }

      // Old Quarter cobblestone street texture
      function createCobbleTexture() {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        g.fillStyle = '#8b8173';
        g.fillRect(0, 0, 256, 256);
        const tones = ['#b5ab9c', '#c2b9a9', '#a69d8f', '#b8ad9b', '#cdc4b4'];
        for (let row = 0; row < 8; row++) {
          const offset = (row % 2) * 20;
          for (let col = -1; col < 8; col++) {
            const x = col * 42 + offset + 3;
            const y = row * 32 + 3;
            g.fillStyle = tones[(row * 5 + col + 10) % tones.length];
            g.fillRect(x, y, 36, 26);
          }
        }
        const tex = registerTex(new THREE.CanvasTexture(c));
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(6, 6);
        tex.anisotropy = maxAniso;
        return tex;
      }

      // Curved yin-yang terracotta tiled roof texture (ngói âm dương)
      function createYinYangRoofTexture() {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        g.fillStyle = '#9c3621';
        g.fillRect(0, 0, 256, 256);
        for (let x = 0; x < 256; x += 24) {
          const gr = g.createLinearGradient(x, 0, x + 24, 0);
          gr.addColorStop(0.0, '#6a2112');
          gr.addColorStop(0.32, '#c85032');
          gr.addColorStop(0.55, '#dc6846');
          gr.addColorStop(0.84, '#9a3620');
          gr.addColorStop(1.0, '#5d1c0f');
          g.fillStyle = gr;
          g.fillRect(x, 0, 24, 256);
        }
        g.strokeStyle = 'rgba(62, 16, 8, 0.45)';
        g.lineWidth = 3;
        for (let y = 0; y < 256; y += 32) {
          g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
        }
        const tex = registerTex(new THREE.CanvasTexture(c));
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(3, 1.5);
        tex.anisotropy = maxAniso;
        return tex;
      }

      // Striped green Tet watermelon rind texture
      function createWatermelonTexture() {
        const c = document.createElement('canvas');
        c.width = 128; c.height = 128;
        const g = c.getContext('2d');
        g.fillStyle = '#2d6a33';
        g.fillRect(0, 0, 128, 128);
        g.fillStyle = '#19401e';
        for (let i = 0; i < 8; i++) {
          const bx = i * 16 + 4;
          g.beginPath();
          g.moveTo(bx, 0);
          for (let y = 0; y <= 128; y += 16) {
            g.lineTo(bx + Math.sin(y * 0.14 + i) * 3.5, y);
          }
          g.lineTo(bx + 7, 128);
          for (let y = 128; y >= 0; y -= 16) {
            g.lineTo(bx + 7 + Math.sin(y * 0.14 + i) * 3.5, y);
          }
          g.closePath();
          g.fill();
        }
        return registerTex(new THREE.CanvasTexture(c));
      }

      // Exact 2:3 Vietnamese National Flag (#DA251D + mathematically centered #FFFF00 5-pointed star)
      function createVietnamFlagTexture() {
        const c = document.createElement('canvas');
        c.width = 600; c.height = 400;
        const g = c.getContext('2d');
        g.fillStyle = '#DA251D';
        g.fillRect(0, 0, 600, 400);
        const cx = 300, cy = 200;
        const outerR = 120;
        const innerR = outerR * Math.sin(Math.PI / 10) / Math.sin((3 * Math.PI) / 10);
        g.fillStyle = '#FFFF00';
        g.beginPath();
        for (let i = 0; i < 10; i++) {
          const ang = -Math.PI / 2 + (i * Math.PI) / 5;
          const rad = i % 2 === 0 ? outerR : innerR;
          const px = cx + Math.cos(ang) * rad;
          const py = cy + Math.sin(ang) * rad;
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath();
        g.fill();
        const tex = registerTex(new THREE.CanvasTexture(c));
        tex.anisotropy = maxAniso;
        return tex;
      }

      // Dong Son Bronze Drum inspired translucent golden celestial ring texture
      function createDongSonRingTexture() {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 512;
        const g = c.getContext('2d');
        g.clearRect(0, 0, 512, 512);
        const cx = 256, cy = 256;

        // Concentric radiant circles
        const radii = [244, 212, 186, 150, 122, 82];
        radii.forEach((r, idx) => {
          g.strokeStyle = idx % 2 === 0 ? 'rgba(255, 216, 92, 0.92)' : 'rgba(255, 190, 50, 0.65)';
          g.lineWidth = idx === 0 ? 7 : 4;
          g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
        });
        // Dong Son sawtooth band
        g.fillStyle = 'rgba(255, 224, 110, 0.72)';
        for (let i = 0; i < 36; i++) {
          const a0 = (i / 36) * Math.PI * 2;
          const a1 = ((i + 0.5) / 36) * Math.PI * 2;
          const a2 = ((i + 1) / 36) * Math.PI * 2;
          g.beginPath();
          g.moveTo(cx + Math.cos(a0) * 186, cy + Math.sin(a0) * 186);
          g.lineTo(cx + Math.cos(a1) * 212, cy + Math.sin(a1) * 212);
          g.lineTo(cx + Math.cos(a2) * 186, cy + Math.sin(a2) * 186);
          g.closePath(); g.fill();
        }
        // Stylized flying Lac bird motifs in mid ring
        g.strokeStyle = 'rgba(255, 240, 160, 0.85)';
        g.lineWidth = 4;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          g.save();
          g.translate(cx, cy);
          g.rotate(a);
          g.beginPath();
          g.moveTo(-24, -156);
          g.quadraticCurveTo(0, -178, 28, -156);
          g.moveTo(-10, -165);
          g.lineTo(-22, -138);
          g.moveTo(10, -165);
          g.lineTo(20, -142);
          g.stroke();
          g.restore();
        }
        // Central 12-point solar star
        g.fillStyle = 'rgba(255, 236, 148, 0.9)';
        g.beginPath();
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          const r = i % 2 === 0 ? 78 : 28;
          if (i === 0) g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          else g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
        g.closePath(); g.fill();
        const tex = registerTex(new THREE.CanvasTexture(c));
        tex.anisotropy = maxAniso;
        return tex;
      }

      // Calligraphy Couplets (Câu đối đỏ)
      function createCoupletTexture(lines, bg = '#9e1917', fg = '#ffe07d') {
        const c = document.createElement('canvas');
        c.width = 160; c.height = 512;
        const g = c.getContext('2d');
        const tex = registerTex(new THREE.CanvasTexture(c));
        tex.anisotropy = maxAniso;
        function draw() {
          if (disposed) return;
          g.fillStyle = bg;
          g.fillRect(0, 0, 160, 512);
          g.strokeStyle = fg;
          g.lineWidth = 7;
          g.strokeRect(10, 10, 140, 492);
          g.lineWidth = 2;
          g.strokeRect(20, 20, 120, 472);
          g.fillStyle = fg;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.font = '700 44px "Playfair Display", Georgia, serif';
          const step = 416 / Math.max(1, lines.length);
          lines.forEach((word, i) => g.fillText(word, 80, 68 + step * i + step * 0.35));
          tex.needsUpdate = true;
        }
        draw();
        fontRedrawCallbacks.push(draw);
        return tex;
      }

      // Horizontal Plaque ("PHÚC LỘC THỌ", "XUÂN ĐINH MÙI", etc.)
      function createPlaqueTexture(title, sub) {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 160;
        const g = c.getContext('2d');
        const tex = registerTex(new THREE.CanvasTexture(c));
        tex.anisotropy = maxAniso;
        function draw() {
          if (disposed) return;
          g.fillStyle = '#8b1514';
          g.fillRect(0, 0, 512, 160);
          g.strokeStyle = '#ffd56a';
          g.lineWidth = 10;
          g.strokeRect(10, 10, 492, 140);
          g.lineWidth = 3;
          g.strokeRect(22, 22, 468, 116);
          g.fillStyle = '#ffe58c';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.font = '700 50px "Playfair Display", Georgia, serif';
          g.fillText(title, 256, sub ? 66 : 82);
          if (sub) {
            g.font = '600 26px "Playfair Display", Georgia, serif';
            g.fillStyle = '#ffd166';
            g.fillText(sub, 256, 114);
          }
          tex.needsUpdate = true;
        }
        draw();
        fontRedrawCallbacks.push(draw);
        return tex;
      }

      // Refined, Tasteful Top-Down Signature Plaque: "Thanh Tiền" + delicate red rose icon
      function createBoatSignatureTexture() {
        const c = document.createElement('canvas');
        c.width = 1024; c.height = 256;
        const g = c.getContext('2d');
        const tex = registerTex(new THREE.CanvasTexture(c));
        tex.anisotropy = maxAniso;
        function draw() {
          if (disposed) return;
          // Warm natural ivory-wood background gradient
          const bg = g.createLinearGradient(0, 0, 0, 256);
          bg.addColorStop(0.0, '#fbf3e2');
          bg.addColorStop(0.5, '#f4e4c7');
          bg.addColorStop(1.0, '#e8cfa6');
          g.fillStyle = bg;
          g.fillRect(0, 0, 1024, 256);

          // Subtle fine wood grain lines
          g.strokeStyle = 'rgba(138, 90, 43, 0.08)';
          g.lineWidth = 3;
          for (let y = 18; y < 256; y += 22) {
            g.beginPath();
            g.moveTo(0, y);
            g.bezierCurveTo(320, y + 6, 700, y - 6, 1024, y);
            g.stroke();
          }

          // Delicate double gold/crimson border with corner flourishes
          g.strokeStyle = '#9c6e29';
          g.lineWidth = 10;
          g.strokeRect(14, 14, 996, 228);
          g.strokeStyle = '#b81d2c';
          g.lineWidth = 3;
          g.strokeRect(28, 28, 968, 200);
          [[38, 38], [986, 38], [38, 218], [986, 218]].forEach(([cx, cy]) => {
            g.fillStyle = '#c59238';
            g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.fill();
          });

          // Refined italic serif calligraphy "Thanh Tiền" in deep crimson #b81d2c
          g.save();
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.font = 'italic 700 122px "Playfair Display", "Times New Roman", Georgia, serif';
          g.shadowColor = 'rgba(92, 16, 24, 0.24)';
          g.shadowBlur = 10;
          g.shadowOffsetX = 0;
          g.shadowOffsetY = 5;
          g.fillStyle = '#b81d2c';
          g.fillText('Thanh Tiền', 452, 134);
          g.restore();

          // Small, tasteful hand-painted red rose icon on the right
          const rx = 858, ry = 126;
          g.save();
          g.translate(rx, ry);
          // Tiny stem & two dark emerald leaves
          g.strokeStyle = '#265c2e';
          g.lineWidth = 7;
          g.lineCap = 'round';
          g.beginPath(); g.moveTo(-8, 28); g.quadraticCurveTo(-22, 62, -32, 76); g.stroke();
          g.fillStyle = '#2e7d32';
          g.beginPath(); g.ellipse(-34, 48, 22, 11, -0.6, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#388e3c';
          g.beginPath(); g.ellipse(26, 40, 20, 10, 0.45, 0, Math.PI * 2); g.fill();
          // Outer rose petals
          for (let i = 0; i < 5; i++) {
            const pa = (i / 5) * Math.PI * 2 - 0.3;
            g.fillStyle = i % 2 === 0 ? '#a61b29' : '#c92334';
            g.beginPath();
            g.ellipse(Math.cos(pa) * 24, Math.sin(pa) * 22, 24, 19, pa, 0, Math.PI * 2);
            g.fill();
          }
          // Mid petals
          for (let i = 0; i < 4; i++) {
            const pa = (i / 4) * Math.PI * 2 + 0.45;
            g.fillStyle = i % 2 === 0 ? '#e11d48' : '#b81d2c';
            g.beginPath();
            g.ellipse(Math.cos(pa) * 12, Math.sin(pa) * 11, 15, 12, pa, 0, Math.PI * 2);
            g.fill();
          }
          // Spiral bud core highlight
          g.fillStyle = '#fb7185';
          g.beginPath(); g.arc(0, -1, 9, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#881337';
          g.beginPath(); g.arc(1, 1, 5, 0, Math.PI * 2); g.fill();
          g.restore();

          tex.needsUpdate = true;
        }
        draw();
        fontRedrawCallbacks.push(draw);
        return tex;
      }

      const roofTileTex = createYinYangRoofTexture();
      const brickTex = createBrickTexture();
      const cobbleTex = createCobbleTexture();
      const melonTex = createWatermelonTexture();
      const mumTex = createChrysanthemumTexture();
      const maiBlossomTex = createBlossomTexture('mai');
      const daoBlossomTex = createBlossomTexture('dao');
      const petalTex = createPetalParticleTexture();
      const dongSonTex = createDongSonRingTexture();

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          if (disposed) return;
          for (let i = 0; i < fontRedrawCallbacks.length; i++) fontRedrawCallbacks[i]();
        });
      }

      // =========================================================================
      // 5. ASSEMBLY REGISTRATION HELPERS (Radial Waves + _allSettled Freeze)
      // =========================================================================
      const asmGroups = [];
      function registerAsm(obj, delay, duration, mode = 'rise', baseY = 0) {
        asmGroups.push({ obj, delay, duration, mode, baseY, settled: false });
      }
      const instAsmBatches = [];
      function registerInstAsm(mesh, items) {
        // items: [{ x, y, z, rx, ry, rz, sx, sy, sz, delay, dur, settled }]
        instAsmBatches.push({ mesh, items, allSettled: false });
      }

      function computeWaveDelay(x, z, baseStart, span, maxR = ISLAND_R) {
        const d = Math.hypot(x, z);
        return baseStart + clamp(d / maxR, 0, 1) * span;
      }

      // Shared world containers
      const islandRoot = new THREE.Group();
      scene.add(islandRoot);

      // =========================================================================
      // 6. MULTI-TIERED FLOATING ISLAND (ISLAND_R = 36), COBBLES, PLAZA & RIVER
      // =========================================================================
      const terrainGroup = new THREE.Group();
      islandRoot.add(terrainGroup);

      function buildTerrainTopMesh() {
        const seg = isMobile ? 48 : 68;
        const size = ISLAND_R * 2.15;
        const geo = new THREE.PlaneGeometry(size, size, seg, seg);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position;
        const cols = new Float32Array(pos.count * 3);
        const c = new THREE.Color();

        for (let i = 0; i < pos.count; i++) {
          let x = pos.getX(i);
          let z = pos.getZ(i);
          const ang = Math.atan2(z, x);
          const maxR = islandMaxR(ang);
          let r = Math.hypot(x, z);
          if (r > maxR) {
            const sc = maxR / r;
            x *= sc; z *= sc; r = maxR;
            pos.setX(i, x); pos.setZ(i, z);
          }

          let y = Math.sin(x * 0.14) * Math.cos(z * 0.14) * 0.14;
          const rz = riverZ(x);
          const dRiv = Math.abs(z - rz);

          // Elevated terrace for Flagpole (Kỳ Đài) & flat plaza for House/Mai
          const dFlag = Math.hypot(x - FLAG_X, z - FLAG_Z);
          const dHouse = Math.hypot(x - HOUSE_X, z - HOUSE_Z);
          const dPlaza = Math.hypot(x, z + 1.0);
          if (dFlag < 6.4) {
            y = lerp(y, 0.48, clamp((6.4 - dFlag) / 2.2, 0, 1));
          } else if (dHouse < 8.5 || dPlaza < 12.2) {
            y = 0.08;
          }

          // Subtle raised garden mounding on outer Flower Village belt (Làng Hoa)
          if (r > 23.8 && r < maxR - 0.8 && dRiv > RIVER_HALF_W + 1.4) {
            y += 0.35 * clamp((r - 23.8) / 4.0, 0, 1);
          }

          // Carve deep wide emerald river basin
          let inRiver = false;
          let onBank = false;
          if (dRiv < RIVER_HALF_W + 1.9 && r < maxR - 0.4) {
            if (dRiv < RIVER_HALF_W + 0.15) {
              y = -2.15;
              inRiver = true;
            } else {
              const t = (dRiv - (RIVER_HALF_W + 0.15)) / 1.75;
              y = lerp(-1.25, y, t * t);
              onBank = true;
            }
          }

          // Soft cliff lip right at outer edge
          if (r > maxR - 0.9 && !inRiver) {
            y -= ((r - (maxR - 0.9)) / 0.9) * 0.65;
          }
          pos.setY(i, y);

          if (inRiver) {
            c.setHex(0x165b59);
          } else if (onBank) {
            c.setHex(0x8e8372);
          } else if (r > maxR - 0.78) {
            c.setHex(0x9b8064);
          } else if (r > 23.0) {
            // Rich terraced soil & lush moss green in Flower Village
            const patch = Math.sin(x * 0.42 + z * 0.35);
            c.setHex(patch > 0.25 ? 0x5c8b43 : (patch < -0.35 ? 0x6f513c : 0x4f7d3a));
          } else if (dPlaza < 12.8) {
            c.setHex(0xc8bba4);
          } else {
            // Warm cobblestone-tinted base under Old Quarter streets
            c.setHex((Math.floor(x * 0.6) + Math.floor(z * 0.6)) % 2 === 0 ? 0xa59a87 : 0x998e7b);
          }
          cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
        geo.computeVertexNormals();
        const mat = new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.92,
          metalness: 0.02,
          flatShading: true
        });
        return enableShadows(new THREE.Mesh(geo, mat), false, true);
      }

      function buildSculptedIslandUnderside() {
        const g = new THREE.Group();
        const segR = 26;
        // Open-ended outer rock skirt so river basin is NEVER capped off!
        const rimGeo = new THREE.CylinderGeometry(ISLAND_R + 0.15, ISLAND_R - 3.8, 4.6, segR, 2, true);
        const rp = rimGeo.attributes.position;
        for (let i = 0; i < rp.count; i++) {
          const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i);
          const ang = Math.atan2(z, x);
          const rMod = (islandMaxR(ang) / ISLAND_R);
          let nx = x * rMod, nz = z * rMod, ny = y;
          if (y > 1.8) {
            // Carve open water spillway notch where river exits both island edges
            const rz = riverZ(nx);
            const dRiv = Math.abs(nz - rz);
            ny -= dRiv < RIVER_HALF_W + 0.5 ? 1.9 : 0.35;
          } else {
            nx += Math.sin(ang * 7 + y) * 0.7;
            nz += Math.cos(ang * 6 - y) * 0.7;
          }
          rp.setXYZ(i, nx, ny, nz);
        }
        rimGeo.computeVertexNormals();
        const rim = new THREE.Mesh(rimGeo, stdMat(0x8a6d56, 0.94, 0.02, { double: true }));
        rim.position.y = -2.25;
        g.add(rim);

        // Multi-tiered dramatic rock underside strata
        const tier1Geo = new THREE.ConeGeometry(ISLAND_R - 2.6, 13.5, 22, 3);
        tier1Geo.rotateX(Math.PI);
        const t1p = tier1Geo.attributes.position;
        for (let i = 0; i < t1p.count; i++) {
          const x = t1p.getX(i), y = t1p.getY(i), z = t1p.getZ(i);
          const ang = Math.atan2(z, x);
          const wobble = 1.0 + Math.sin(ang * 5.0 + y * 0.35) * 0.08 + Math.cos(ang * 8.0) * 0.04;
          t1p.setXYZ(i, x * wobble, y, z * wobble);
        }
        tier1Geo.computeVertexNormals();
        const tier1 = new THREE.Mesh(tier1Geo, stdMat(0x70584a, 0.95));
        tier1.position.y = -11.0;
        g.add(tier1);

        // Lower jagged floating spire tip
        const tipGeo = new THREE.ConeGeometry(16.5, 11.0, 14, 2);
        tipGeo.rotateX(Math.PI);
        const tp = tipGeo.attributes.position;
        for (let i = 0; i < tp.count; i++) {
          const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i);
          const ang = Math.atan2(z, x);
          const w = 1 + Math.sin(ang * 6.0) * 0.14;
          tp.setXYZ(i, x * w, y, z * w);
        }
        tipGeo.computeVertexNormals();
        const tip = new THREE.Mesh(tipGeo, stdMat(0x5a463d, 0.96));
        tip.position.y = -17.8;
        g.add(tip);

        // Hanging rocky stalactite spires flanking underside
        const spireGeo = new THREE.ConeGeometry(3.2, 8.8, 7);
        spireGeo.rotateX(Math.PI);
        const spireMat = stdMat(0x634d42, 0.94);
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2 + 0.3;
          const r = 16 + (i % 3) * 5.2;
          const sp = new THREE.Mesh(spireGeo, spireMat);
          const sc = randRange(0.75, 1.35);
          sp.scale.set(sc, sc * randRange(0.9, 1.3), sc);
          sp.position.set(Math.cos(a) * r, -9.8 - randRange(0, 2.5), Math.sin(a) * r);
          g.add(sp);
        }
        return g;
      }

      terrainGroup.add(buildTerrainTopMesh());
      terrainGroup.add(buildSculptedIslandUnderside());

      // Cobblestone Ring Street & Central Heritage Brick Plaza
      const cobbleStreetMat = new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.9, metalness: 0.02 });
      const streetGeo = new THREE.RingGeometry(11.4, 22.8, 48, 2);
      streetGeo.rotateX(-Math.PI / 2);
      const sPos = streetGeo.attributes.position;
      for (let i = 0; i < sPos.count; i++) {
        const vx = sPos.getX(i);
        let vz = sPos.getZ(i) - 2.2;
        const maxZ = riverZ(vx) - RIVER_HALF_W - 0.85;
        if (vz > maxZ) vz = maxZ;
        sPos.setZ(i, vz);
      }
      streetGeo.computeVertexNormals();
      const streetRing = enableShadows(new THREE.Mesh(streetGeo, cobbleStreetMat), false, true);
      streetRing.position.y = 0.09;
      terrainGroup.add(streetRing);

      // Clean cobblestone plaza disc centered under Zone A (with Dong Son decorative border ring)
      const plazaMat = stdMat(0xd9cdb6, 0.88);
      const plazaDisc = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(11.6, 11.8, 0.16, 36), plazaMat), false, true);
      plazaDisc.position.set(0, 0.07, -1.2);
      terrainGroup.add(plazaDisc);

      // Red brick courtyard (sân gạch tàu) in front of Nhà 3 gian cổ
      const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.86, metalness: 0.03 });
      const courtyard = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.18, 9.6), brickMat), false, true);
      courtyard.position.set(HOUSE_X, 0.12, HOUSE_Z + 4.4);
      terrainGroup.add(courtyard);

      // Approach walkway from Tam Quan Gate straight into Lion Plaza & Mai Tree
      const gateWalk = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.16, 6.2), cobbleStreetMat), false, true);
      gateWalk.position.set(GATE_X, 0.11, GATE_Z - 1.2);
      terrainGroup.add(gateWalk);

      // Subtle inlaid golden-ochre Dong Son medallion ring in the central plaza
      const plazaRune = new THREE.Mesh(
        new THREE.PlaneGeometry(11.2, 11.2),
        new THREE.MeshBasicMaterial({ map: dongSonTex, transparent: true, opacity: 0.24, depthWrite: false, color: 0x9c6e29 })
      );
      plazaRune.rotation.x = -Math.PI / 2;
      plazaRune.position.set(MAI_X, 0.17, MAI_Z);
      terrainGroup.add(plazaRune);

      // Winding Emerald Spring River (GPU Vertex/Fragment Shader)
      const riverUniforms = {
        uTime: { value: 0 },
        uIsDark: { value: isDarkMode ? 1.0 : 0.0 }
      };
      function buildRiverMesh() {
        const segX = 80, segZ = 14;
        const geo = new THREE.PlaneGeometry(ISLAND_R * 2.04, RIVER_HALF_W * 2.24, segX, segZ);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let vx = pos.getX(i);
          let vz = riverZ(vx) + pos.getZ(i);
          const ang = Math.atan2(vz, vx);
          const maxR = islandMaxR(ang) - 0.55;
          const rr = Math.hypot(vx, vz);
          if (rr > maxR) {
            const sc = maxR / rr;
            vx *= sc; vz *= sc;
            pos.setX(i, vx);
          }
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
              float w = sin(p.x * 0.58 - uTime * 2.0 + p.z * 0.42) * 0.075
                      + cos(p.x * 1.15 + uTime * 1.5 - p.z * 0.85) * 0.045;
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
              float edgeFade = smoothstep(0.0, 0.07, vUv.x) * smoothstep(1.0, 0.93, vUv.x);
              float bank = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
              vec3 deepDay = vec3(0.02, 0.45, 0.48);
              vec3 shallowDay = vec3(0.18, 0.82, 0.78);
              vec3 deepNight = vec3(0.02, 0.17, 0.30);
              vec3 shallowNight = vec3(0.10, 0.48, 0.56);
              vec3 deep = mix(deepDay, deepNight, uIsDark);
              vec3 shallow = mix(shallowDay, shallowNight, uIsDark);
              float band = smoothstep(-0.07, 0.09, vRipple);
              vec3 col = mix(deep, shallow, 0.25 + 0.5 * bank + 0.25 * band);
              float glint = pow(max(0.0, sin(vUv.x * 58.0 - uTime * 2.6 + vUv.y * 16.0)), 15.0);
              vec3 glintCol = mix(vec3(1.0, 0.97, 0.85), vec3(1.0, 0.84, 0.46), uIsDark);
              col += glintCol * glint * (0.34 + 0.30 * uIsDark);
              float foam = (1.0 - bank) * 0.46;
              col = mix(col, vec3(0.88, 0.99, 0.97), foam * (1.0 - uIsDark * 0.52));
              gl_FragColor = vec4(col, edgeFade * 0.95);
            }
          `,
          transparent: true,
          depthWrite: false
        });
        const m = new THREE.Mesh(geo, mat);
        m.position.y = -0.02;
        return m;
      }
      const riverMesh = buildRiverMesh();
      terrainGroup.add(riverMesh);
      registerAsm(terrainGroup, 0.25, 2.15, 'spiralRise', 0.0);

      // Dressed Stone Riverfront Embankment Walls (Instanced — 1 draw call!)
      const embPoints = [];
      for (let x = -28.5; x <= 28.5; x += 2.15) {
        const rz = riverZ(x);
        const slope = Math.cos(x * 0.095) * 0.095 * 3.8;
        const rotY = -Math.atan(slope);
        [-1, 1].forEach((side) => {
          const z = rz + side * (RIVER_HALF_W + 0.55);
          if (Math.hypot(x, z) < ISLAND_R - 1.4) {
            embPoints.push({ x, z, rotY });
          }
        });
      }
      const embMesh = new THREE.InstancedMesh(
        new THREE.BoxGeometry(2.35, 1.45, 0.85),
        stdMat(0xb6aa95, 0.88),
        embPoints.length
      );
      const embItems = [];
      embPoints.forEach((pt, i) => {
        embItems.push({
          x: pt.x, y: -0.34, z: pt.z,
          rx: 0, ry: pt.rotY, rz: 0,
          sx: 1, sy: 1, sz: 1,
          delay: computeWaveDelay(pt.x, pt.z, 1.4, 1.8),
          dur: 0.95, settled: false
        });
        tmpDummy.scale.set(0.0001, 0.0001, 0.0001);
        tmpDummy.updateMatrix();
        embMesh.setMatrixAt(i, tmpDummy.matrix);
      });
      embMesh.instanceMatrix.needsUpdate = true;
      islandRoot.add(embMesh);
      registerInstAsm(embMesh, embItems);

      // =========================================================================
      // 7. ZONE A: COLOSSAL 5-PETAL CÂY MAI VÀNG & CÂY ĐÀO PHAI (ZERO BLOBS!)
      // =========================================================================
      function buildGnarledTree(opts) {
        const group = new THREE.Group();
        group.position.set(opts.x, 0.14, opts.z);
        const barkMat = stdMat(opts.barkHex, 0.92, 0.02);
        const tipAnchors = [];

        // Stone curb planter ring + mounded dark soil
        const curb = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(opts.curbR, opts.curbR + 0.25, 0.42, 12), stdMat(0xb8ab95, 0.88)));
        curb.position.y = 0.2;
        const soil = new THREE.Mesh(new THREE.CylinderGeometry(opts.curbR - 0.22, opts.curbR - 0.1, 0.46, 10), stdMat(0x523929, 0.96));
        soil.position.y = 0.22;
        group.add(curb, soil);

        // Exposed gnarled buttress roots
        for (let r = 0; r < 5; r++) {
          const ra = (r / 5) * Math.PI * 2 + opts.seedOff;
          const rCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(Math.cos(ra) * 0.45, 1.6, Math.sin(ra) * 0.45),
            new THREE.Vector3(Math.cos(ra) * opts.rootSpread * 0.65, 0.65, Math.sin(ra) * opts.rootSpread * 0.65),
            new THREE.Vector3(Math.cos(ra) * opts.rootSpread, 0.22, Math.sin(ra) * opts.rootSpread)
          ]);
          const root = new THREE.Mesh(new THREE.TubeGeometry(rCurve, 8, opts.trunkR * 0.34, 6, false), barkMat);
          group.add(root);
        }

        // Tapered main gnarled trunk built from 3 overlapping curved segments
        const h = opts.height;
        const trunkPts = [
          new THREE.Vector3(0, 0.2, 0),
          new THREE.Vector3(opts.leanX * 0.45, h * 0.22, opts.leanZ * 0.35),
          new THREE.Vector3(-opts.leanX * 0.25, h * 0.46, opts.leanZ * 0.65),
          new THREE.Vector3(opts.leanX * 0.35, h * 0.68, -opts.leanZ * 0.25)
        ];
        const mainCurve = new THREE.CatmullRomCurve3(trunkPts);
        for (let seg = 0; seg < 3; seg++) {
          const subPts = [
            mainCurve.getPoint(seg * 0.32),
            mainCurve.getPoint(seg * 0.32 + 0.19),
            mainCurve.getPoint(Math.min(1, seg * 0.32 + 0.38))
          ];
          const sc = new THREE.CatmullRomCurve3(subPts);
          const rad = opts.trunkR * (1 - seg * 0.24);
          group.add(enableShadows(new THREE.Mesh(new THREE.TubeGeometry(sc, 10, rad, 7, false), barkMat)));
        }

        // Dramatic sweeping primary & secondary branches
        for (let b = 0; b < opts.branches; b++) {
          const tFork = 0.42 + (b / opts.branches) * 0.56;
          const start = mainCurve.getPoint(clamp(tFork, 0.4, 0.99));
          const ang = (b / opts.branches) * Math.PI * 2 + opts.seedOff + randRange(-0.22, 0.22);
          const reach = opts.canopyR * randRange(0.72, 1.04) * (1.12 - (tFork - 0.4) * 0.48);
          const endY = start.y + h * randRange(0.18, 0.34);
          const mid = new THREE.Vector3(
            start.x + Math.cos(ang) * reach * 0.54,
            start.y + (endY - start.y) * 0.42 + randRange(0.2, 0.9),
            start.z + Math.sin(ang) * reach * 0.54
          );
          const end = new THREE.Vector3(
            start.x + Math.cos(ang) * reach,
            endY,
            start.z + Math.sin(ang) * reach
          );
          const bCurve = new THREE.CatmullRomCurve3([start, mid, end]);
          const bRad = opts.trunkR * (0.44 - (tFork - 0.4) * 0.24);
          group.add(enableShadows(new THREE.Mesh(new THREE.TubeGeometry(bCurve, 8, Math.max(0.16, bRad), 6, false), barkMat)));
          tipAnchors.push(bCurve.getPoint(0.55), bCurve.getPoint(0.78), end);

          // Secondary forks
          for (let sub = 0; sub < 2; sub++) {
            const sStart = bCurve.getPoint(0.45 + sub * 0.28);
            const sAng = ang + (sub === 0 ? -0.62 : 0.62) + randRange(-0.2, 0.2);
            const sReach = reach * randRange(0.38, 0.56);
            const sEnd = new THREE.Vector3(
              sStart.x + Math.cos(sAng) * sReach,
              sStart.y + randRange(1.2, 3.2),
              sStart.z + Math.sin(sAng) * sReach
            );
            const sMid = new THREE.Vector3(
              lerp(sStart.x, sEnd.x, 0.5),
              lerp(sStart.y, sEnd.y, 0.5) + 0.55,
              lerp(sStart.z, sEnd.z, 0.5)
            );
            const sCurve = new THREE.CatmullRomCurve3([sStart, sMid, sEnd]);
            group.add(new THREE.Mesh(new THREE.TubeGeometry(sCurve, 6, Math.max(0.1, bRad * 0.52), 5, false), barkMat));
            tipAnchors.push(sCurve.getPoint(0.6), sEnd);
          }
        }
        // Crown summit branch
        const topStart = mainCurve.getPoint(0.95);
        const topEnd = new THREE.Vector3(opts.leanX * 0.1, h, opts.leanZ * 0.1);
        const topCurve = new THREE.CatmullRomCurve3([
          topStart,
          new THREE.Vector3(lerp(topStart.x, topEnd.x, 0.5) + 0.7, lerp(topStart.y, topEnd.y, 0.5), lerp(topStart.z, topEnd.z, 0.5)),
          topEnd
        ]);
        group.add(new THREE.Mesh(new THREE.TubeGeometry(topCurve, 7, opts.trunkR * 0.3, 6, false), barkMat));
        tipAnchors.push(topCurve.getPoint(0.5), topEnd);

        return { group, tipAnchors };
      }

      // Colossal Cây Mai Vàng (~19.5 height, canopy radius ~8.5)
      const maiTree = buildGnarledTree({
        x: MAI_X, z: MAI_Z, height: 19.2, canopyR: 8.4,
        trunkR: 1.05, curbR: 3.1, rootSpread: 2.85,
        leanX: 1.2, leanZ: 0.7, branches: 7, barkHex: 0x4b3120, seedOff: 0.25
      });
      islandRoot.add(maiTree.group);
      registerAsm(maiTree.group, 4.5, 2.2, 'growY', 0.14);

      // 5-Petal Golden Mai Blossoms (1,600 - 2,500 instanced crossed-quad flowers!)
      const maiFlowerMat = new THREE.MeshBasicMaterial({
        map: maiBlossomTex,
        color: 0xffffff,
        alphaTest: 0.42,
        side: THREE.DoubleSide,
        toneMapped: false
      });
      const maiFlowerGeo = createCrossedFlowerGeo(0.92);
      const maiBlossomMesh = new THREE.InstancedMesh(maiFlowerGeo, maiFlowerMat, MAI_COUNT);
      const maiBlossomItems = [];
      const maiPalette = [0xffdf2b, 0xffc800, 0xfff29a, 0xffbe0b, 0xffe45e];
      for (let i = 0; i < MAI_COUNT; i++) {
        const anchor = maiTree.tipAnchors[i % maiTree.tipAnchors.length];
        const rad = Math.pow(rand(), 0.58) * 2.55;
        const th = rand() * Math.PI * 2;
        const ph = randRange(-0.85, 0.92);
        const fx = MAI_X + anchor.x + Math.cos(th) * rad;
        const fy = 0.14 + anchor.y + ph * 1.45;
        const fz = MAI_Z + anchor.z + Math.sin(th) * rad;
        const sc = randRange(0.76, 1.38);
        maiBlossomItems.push({
          x: fx, y: fy, z: fz,
          rx: randRange(-0.55, 0.55), ry: rand() * Math.PI * 2, rz: randRange(-0.55, 0.55),
          sx: sc, sy: sc, sz: sc,
          // Tiered bottom-to-crown bloom during Act 3 (5.5s - 9.4s)!
          delay: 5.5 + clamp((fy - 6.0) / 15.0, 0, 1) * 2.7 + rand() * 0.65,
          dur: 0.68, settled: false
        });
        tmpColor.setHex(maiPalette[i % maiPalette.length]);
        maiBlossomMesh.setColorAt(i, tmpColor);
        tmpDummy.scale.set(0.0001, 0.0001, 0.0001);
        tmpDummy.updateMatrix();
        maiBlossomMesh.setMatrixAt(i, tmpDummy.matrix);
      }
      if (maiBlossomMesh.instanceColor) maiBlossomMesh.instanceColor.needsUpdate = true;
      maiBlossomMesh.instanceMatrix.needsUpdate = true;
      islandRoot.add(maiBlossomMesh);
      registerInstAsm(maiBlossomMesh, maiBlossomItems);

      // Fresh Green Shoots (Lộc non) on Mai Tree
      const shootCount = isMobile ? 160 : 260;
      const shootMesh = new THREE.InstancedMesh(
        new THREE.ConeGeometry(0.14, 0.62, 4),
        stdMat(0x65c438, 0.65),
        shootCount
      );
      const shootItems = [];
      for (let i = 0; i < shootCount; i++) {
        const anchor = maiTree.tipAnchors[i % maiTree.tipAnchors.length];
        const a = rand() * Math.PI * 2;
        const rr = randRange(0.5, 2.2);
        const sx = MAI_X + anchor.x + Math.cos(a) * rr;
        const sy = 0.14 + anchor.y + randRange(-0.6, 1.3);
        const sz = MAI_Z + anchor.z + Math.sin(a) * rr;
        shootItems.push({
          x: sx, y: sy, z: sz,
          rx: randRange(-0.5, 0.5), ry: rand() * Math.PI * 2, rz: randRange(-0.7, 0.7),
          sx: 1, sy: randRange(0.8, 1.35), sz: 1,
          delay: 6.4 + rand() * 2.2, dur: 0.65, settled: false
        });
        tmpDummy.scale.set(0.0001, 0.0001, 0.0001);
        tmpDummy.updateMatrix();
        shootMesh.setMatrixAt(i, tmpDummy.matrix);
      }
      shootMesh.instanceMatrix.needsUpdate = true;
      islandRoot.add(shootMesh);
      registerInstAsm(shootMesh, shootItems);

      // Hanging Red Lucky Envelopes (Lì xì) & Golden Tassels on Mai Branches
      const liXiCount = 24;
      const liXiMesh = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.28, 0.48, 0.05),
        basicMat(0xda251d, { toneMapped: false }),
        liXiCount
      );
      const tasselMesh = new THREE.InstancedMesh(
        new THREE.ConeGeometry(0.09, 0.34, 5),
        basicMat(0xffd447, { toneMapped: false }),
        liXiCount
      );
      const liXiItems = [], tasselItems = [];
      for (let i = 0; i < liXiCount; i++) {
        const anchor = maiTree.tipAnchors[(i * 2) % maiTree.tipAnchors.length];
        const a = rand() * Math.PI * 2;
        const r = randRange(0.5, 1.8);
        const lx = MAI_X + anchor.x + Math.cos(a) * r;
        const ly = 0.14 + anchor.y - 0.9 - rand() * 0.55;
        const lz = MAI_Z + anchor.z + Math.sin(a) * r;
        const ry = rand() * Math.PI;
        const dly = 7.6 + rand() * 1.4;
        liXiItems.push({ x: lx, y: ly, z: lz, rx: 0, ry, rz: 0, sx: 1, sy: 1, sz: 1, delay: dly, dur: 0.55, settled: false });
        tasselItems.push({ x: lx, y: ly - 0.42, z: lz, rx: 0, ry, rz: 0, sx: 1, sy: 1, sz: 1, delay: dly + 0.08, dur: 0.55, settled: false });
        tmpDummy.scale.set(0.0001, 0.0001, 0.0001);
        tmpDummy.updateMatrix();
        liXiMesh.setMatrixAt(i, tmpDummy.matrix);
        tasselMesh.setMatrixAt(i, tmpDummy.matrix);
      }
      liXiMesh.instanceMatrix.needsUpdate = true;
      tasselMesh.instanceMatrix.needsUpdate = true;
      islandRoot.add(liXiMesh, tasselMesh);
      registerInstAsm(liXiMesh, liXiItems);
      registerInstAsm(tasselMesh, tasselItems);

      // Majestic Cây Đào Phai (~15.2 height, canopy radius ~6.4)
      const daoTree = buildGnarledTree({
        x: DAO_X, z: DAO_Z, height: 15.2, canopyR: 6.3,
        trunkR: 0.78, curbR: 2.35, rootSpread: 2.15,
        leanX: -0.95, leanZ: 0.85, branches: 6, barkHex: 0x452d26, seedOff: 1.7
      });
      islandRoot.add(daoTree.group);
      registerAsm(daoTree.group, 4.9, 2.1, 'growY', 0.14);

      const daoFlowerMat = new THREE.MeshBasicMaterial({
        map: daoBlossomTex,
        color: 0xffffff,
        alphaTest: 0.42,
        side: THREE.DoubleSide,
        toneMapped: false
      });
      const daoFlowerGeo = createCrossedFlowerGeo(0.84);
      const daoBlossomMesh = new THREE.InstancedMesh(daoFlowerGeo, daoFlowerMat, DAO_COUNT);
      const daoBlossomItems = [];
      const daoPalette = [0xffb3c6, 0xff758f, 0xffe5ec, 0xff99b8, 0xffccd9];
      for (let i = 0; i < DAO_COUNT; i++) {
        const anchor = daoTree.tipAnchors[i % daoTree.tipAnchors.length];
        const rad = Math.pow(rand(), 0.56) * 2.1;
        const th = rand() * Math.PI * 2;
        const ph = randRange(-0.78, 0.88);
        const fx = DAO_X + anchor.x + Math.cos(th) * rad;
        const fy = 0.14 + anchor.y + ph * 1.2;
        const fz = DAO_Z + anchor.z + Math.sin(th) * rad;
        const sc = randRange(0.72, 1.28);
        daoBlossomItems.push({
          x: fx, y: fy, z: fz,
          rx: randRange(-0.55, 0.55), ry: rand() * Math.PI * 2, rz: randRange(-0.55, 0.55),
          sx: sc, sy: sc, sz: sc,
          delay: 5.9 + clamp((fy - 4.5) / 12.0, 0, 1) * 2.4 + rand() * 0.6,
          dur: 0.65, settled: false
        });
        tmpColor.setHex(daoPalette[i % daoPalette.length]);
        daoBlossomMesh.setColorAt(i, tmpColor);
        tmpDummy.scale.set(0.0001, 0.0001, 0.0001);
        tmpDummy.updateMatrix();
        daoBlossomMesh.setMatrixAt(i, tmpDummy.matrix);
      }
      if (daoBlossomMesh.instanceColor) daoBlossomMesh.instanceColor.needsUpdate = true;
      daoBlossomMesh.instanceMatrix.needsUpdate = true;
      islandRoot.add(daoBlossomMesh);
      registerInstAsm(daoBlossomMesh, daoBlossomItems);

      // Tall Bamboo Cây Nêu ngày Tết (height ~22.0)
      const neuGroup = new THREE.Group();
      neuGroup.position.set(NEU_X, 0.14, NEU_Z);
      const neuBase = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 0.55, 8), stdMat(0xb6a992, 0.88)));
      neuBase.position.y = 0.25;
      const neuCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.4, 0),
        new THREE.Vector3(0.2, 8.5, 0.08),
        new THREE.Vector3(0.6, 16.0, -0.1),
        new THREE.Vector3(1.55, 21.8, -0.15)
      ]);
      const neuPole = enableShadows(new THREE.Mesh(new THREE.TubeGeometry(neuCurve, 18, 0.15, 6, false), stdMat(0x6e9d48, 0.72)));
      const neuCrown = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.2, 6), stdMat(0x4f8a36, 0.76));
      neuCrown.position.set(1.55, 21.9, -0.15);
      neuCrown.rotation.z = -0.35;
      const neuCross = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.14), stdMat(0x8c5a32, 0.8));
      neuCross.position.set(1.45, 19.6, -0.12);
      const neuBanner = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.6, 0.06), stdMat(0xda251d, 0.55, 0.1, { emissive: 0x7f1111, emissiveIntensity: 0.25 }));
      neuBanner.position.set(0.65, 17.5, -0.1);
      const neuLantern = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), basicMat(0xff3b30, { toneMapped: false }));
      neuLantern.scale.set(0.95, 1.25, 0.95);
      neuLantern.position.set(2.35, 18.75, -0.12);
      const neuHalo = makeGlowSprite(0xff523b, 3.8, 0.78);
      neuHalo.position.copy(neuLantern.position);
      const neuCharms = [];
      for (let k = 0; k < 3; k++) {
        const ch = new THREE.Group();
        ch.position.set(1.15 + k * 0.42, 19.55, -0.12);
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9 + k * 0.18, 4), basicMat(0xffd24c));
        cord.position.y = -(0.45 + k * 0.09);
        const tag = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.46, 0.04), basicMat(k === 1 ? 0xffd24c : 0xe02826, { toneMapped: false }));
        tag.position.y = -(0.95 + k * 0.18);
        ch.add(cord, tag);
        neuGroup.add(ch);
        neuCharms.push({ g: ch, phase: k * 1.4 });
      }
      neuGroup.add(neuBase, neuPole, neuCrown, neuCross, neuBanner, neuLantern, neuHalo);
      islandRoot.add(neuGroup);
      registerAsm(neuGroup, 5.2, 2.0, 'growY', 0.14);

      // =========================================================================
      // 8. ZONE A: GRAND 3-COMPARTMENT HOUSE (NHÀ 3 GIAN CỔ) & STORYTELLING
      // =========================================================================
      const houseGroup = new THREE.Group();
      houseGroup.position.set(HOUSE_X, 0.18, HOUSE_Z);

      const hPlinth = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.75, 6.8), stdMat(0xa59a86, 0.9)));
      hPlinth.position.y = 0.375;
      const hWalls = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(12.8, 3.6, 5.2), stdMat(0xf0e1c4, 0.85)));
      hWalls.position.set(0, 2.55, -0.35);
      houseGroup.add(hPlinth, hWalls);

      // Dark carved timber veranda columns (8 pillars across front)
      const colMat = stdMat(0x522e19, 0.78);
      const colGeo = new THREE.CylinderGeometry(0.21, 0.24, 3.65, 7);
      [-5.9, -4.1, -1.9, -0.65, 0.65, 1.9, 4.1, 5.9].forEach((cx) => {
        const col = enableShadows(new THREE.Mesh(colGeo, colMat));
        col.position.set(cx, 2.55, 2.65);
        houseGroup.add(col);
      });
      // Main wooden lintel beam
      const lintel = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.36, 0.42), colMat));
      lintel.position.set(0, 4.32, 2.65);
      houseGroup.add(lintel);

      // Glowing lattice doors & windows (warm amber at night)
      const houseGlowMats = [];
      [-4.2, -2.1, 0, 2.1, 4.2].forEach((wx, idx) => {
        const wm = new THREE.MeshBasicMaterial({ color: isDarkMode ? 0xffc864 : 0x4b3120, toneMapped: false });
        houseGlowMats.push(wm);
        const w = idx === 2 ? 2.1 : 1.35;
        const h = idx === 2 ? 2.75 : 1.65;
        const wy = idx === 2 ? 2.15 : 2.55;
        const win = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), wm);
        win.position.set(wx, wy, 2.28);
        houseGroup.add(win);
      });

      // Red calligraphy couplets (câu đối đỏ) flanking central door + gilded plaque
      const cLeftMat = new THREE.MeshBasicMaterial({ map: createCoupletTexture(['TÂN', 'XUÂN', 'VẠN', 'PHÚC']), side: THREE.DoubleSide });
      const cRightMat = new THREE.MeshBasicMaterial({ map: createCoupletTexture(['CÁT', 'TƯỜNG', 'AN', 'KHANG']), side: THREE.DoubleSide });
      const cGeo = new THREE.PlaneGeometry(0.66, 2.35);
      const cL = new THREE.Mesh(cGeo, cLeftMat); cL.position.set(-1.35, 2.4, 2.86);
      const cR = new THREE.Mesh(cGeo, cRightMat); cR.position.set(1.35, 2.4, 2.86);
      const hPlaque = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 0.86),
        new THREE.MeshBasicMaterial({ map: createPlaqueTexture('PHÚC LỘC THỌ', 'XUÂN 2027'), side: THREE.DoubleSide })
      );
      hPlaque.position.set(0, 4.35, 2.92);
      houseGroup.add(cL, cR, hPlaque);

      // Finely sculpted curved yin-yang terracotta tiled roof with upturned dragon eaves
      function makeCurvedHouseRoof(w, d, hPeak, yBase) {
        const rGeo = new THREE.BoxGeometry(w, 0.38, d, 18, 1, 10);
        const rp = rGeo.attributes.position;
        for (let i = 0; i < rp.count; i++) {
          const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i);
          const nz = Math.abs(z) / (d * 0.5);
          const nx = Math.abs(x) / (w * 0.5);
          const slope = (1.0 - Math.pow(nz, 0.84)) * hPeak;
          const eaveLift = Math.pow(nz, 2.2) * Math.pow(nx, 2.1) * 0.88;
          rp.setY(i, y + slope + eaveLift);
        }
        rGeo.computeVertexNormals();
        const rMat = new THREE.MeshStandardMaterial({ map: roofTileTex, roughness: 0.72, metalness: 0.05, flatShading: true });
        const m = enableShadows(new THREE.Mesh(rGeo, rMat));
        m.position.y = yBase;
        return m;
      }
      houseGroup.add(makeCurvedHouseRoof(15.6, 8.6, 2.95, 4.48));
      const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.34, 0.44), stdMat(0xd4a45a, 0.5, 0.25));
      ridgeBeam.position.set(0, 7.55, 0);
      houseGroup.add(ridgeBeam);
      [-6.8, 6.8].forEach((rx) => {
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 5), stdMat(0xe5b95c, 0.45, 0.3));
        fin.position.set(rx, 7.95, 0);
        fin.rotation.z = rx < 0 ? 0.3 : -0.3;
        houseGroup.add(fin);
      });

      // Courtyard Story 1: Boiling Bánh Chưng & Bánh Tét Wood-Fire Hearth
      const hearthGroup = new THREE.Group();
      hearthGroup.position.set(-4.4, 0.08, 5.4);
      const fireCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), basicMat(0xff7b1a, { toneMapped: false }));
      fireCore.position.y = 0.42;
      const fireHalo = makeGlowSprite(0xff8c2b, 3.6, 0.62);
      fireHalo.position.y = 0.65;
      const potMesh = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.85, 0.98, 10), stdMat(0x2d2f33, 0.52, 0.55)));
      potMesh.position.y = 0.92;
      const potLid = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.14, 10), stdMat(0x4a4e54, 0.48, 0.6));
      potLid.position.y = 1.46;
      const bcLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.32, 0.65), stdMat(0x3a7d34, 0.8));
      bcLeaf.position.set(1.45, 0.2, 0.25);
      for (let l = 0; l < 4; l++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.35, 5), stdMat(0x52311d, 0.9));
        log.rotation.z = Math.PI / 2;
        log.rotation.y = (l * Math.PI) / 4;
        log.position.y = 0.16;
        hearthGroup.add(log);
      }
      hearthGroup.add(fireCore, fireHalo, potMesh, potLid, bcLeaf);
      houseGroup.add(hearthGroup);

      // Soft Rising Steam Puffs from Bánh Chưng Pot
      const steamMesh = new THREE.InstancedMesh(
        new THREE.IcosahedronGeometry(0.32, 0),
        basicMat(0xf5f5f5, { op: 0.46, depthWrite: false, toneMapped: false }),
        STEAM_COUNT
      );
      const steamPuffs = [];
      for (let i = 0; i < STEAM_COUNT; i++) {
        steamPuffs.push({ phase: i / STEAM_COUNT, xOff: randRange(-0.28, 0.28), zOff: randRange(-0.28, 0.28) });
      }
      steamMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      islandRoot.add(steamMesh);

      // Courtyard Story 2: Ông Đồ Calligraphy Desk & Red Scrolls
      const deskGroup = new THREE.Group();
      deskGroup.position.set(3.8, 0.08, 5.2);
      const deskTop = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 1.25), stdMat(0x5d351e, 0.78)));
      deskTop.position.y = 0.72;
      const scrollPaper = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.04, 0.72), basicMat(0xda251d, { toneMapped: false }));
      scrollPaper.position.set(-0.15, 0.82, 0);
      const inkStone = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.36), stdMat(0x1f2937, 0.4));
      inkStone.position.set(0.75, 0.84, 0.2);
      [-0.95, 0.95].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.7, 1.05), stdMat(0x4a2a17, 0.8));
        leg.position.set(lx, 0.35, 0);
        deskGroup.add(leg);
      });
      // Five-Fruit Tray (mâm ngũ quả) beside veranda steps
      const trayTable = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.56, 0.65, 8), stdMat(0x8b1e1b, 0.62)));
      trayTable.position.set(-3.8, 0.32, -0.4);
      const pomelo = new THREE.Mesh(new THREE.SphereGeometry(0.22, 7, 5), stdMat(0x86c93a, 0.65));
      pomelo.position.set(-3.8, 0.78, -0.4);
      const mango = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 5), stdMat(0xffc824, 0.6));
      mango.position.set(-3.55, 0.72, -0.2);
      const fMelon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), new THREE.MeshStandardMaterial({ map: melonTex, roughness: 0.55 }));
      fMelon.position.set(-4.05, 0.76, -0.25);
      deskGroup.add(deskTop, scrollPaper, inkStone, trayTable, pomelo, mango, fMelon);
      houseGroup.add(deskGroup);

      islandRoot.add(houseGroup);
      registerAsm(houseGroup, 2.3, 2.2, 'rise', 0.18);

      // =========================================================================
      // 9. ZONE A: MONUMENTAL VIETNAMESE FLAGPOLE (KỲ ĐÀI STYLE, y = 32.0!)
      // =========================================================================
      const flagBaseGroup = new THREE.Group();
      flagBaseGroup.position.set(FLAG_X, 0.42, FLAG_Z);
      const stoneMat = stdMat(0xdcd3c1, 0.86);
      const darkStoneMat = stdMat(0x9a9181, 0.9);
      const tiers = [
        [7.4, 1.15, 0.58],
        [5.7, 1.25, 1.75],
        [4.0, 1.25, 2.95]
      ];
      tiers.forEach(([w, h, y]) => {
        const b = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(w, h, w), stoneMat));
        b.position.y = y;
        flagBaseGroup.add(b);
      });
      // Decorative brick crenellations / corner bollards on tier 2
      [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]].forEach(([bx, bz]) => {
        const bol = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.55), darkStoneMat);
        bol.position.set(bx, 2.65, bz);
        flagBaseGroup.add(bol);
      });
      const lotusPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.25, 0.9, 8), stdMat(0xd4a45a, 0.45, 0.45));
      lotusPedestal.position.y = 3.95;
      flagBaseGroup.add(lotusPedestal);
      islandRoot.add(flagBaseGroup);
      registerAsm(flagBaseGroup, 7.4, 1.65, 'rise', 0.42);

      // Pole reaching y = 32.0 (+ golden lotus finial up to ~33.2)
      const poleHeight = 28.0; // starts at terrace y=4.0 -> reaches y = 32.0!
      const poleGroup = new THREE.Group();
      poleGroup.position.set(FLAG_X, 4.0, FLAG_Z);
      const pole = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, poleHeight, 10), stdMat(0xe5e7eb, 0.34, 0.72)));
      pole.position.y = poleHeight * 0.5;
      poleGroup.add(pole);

      // Two-tier Golden Lotus Finial (đài sen vàng)
      const lotusGoldMat = stdMat(0xffd24c, 0.25, 0.8, { emissive: 0xffb830, emissiveIntensity: 0.32 });
      const lotusInnerMat = stdMat(0xffe680, 0.22, 0.75, { emissive: 0xffc83b, emissiveIntensity: 0.4 });
      const lotusPetalGeo = new THREE.ConeGeometry(0.24, 0.82, 5);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const pOut = new THREE.Mesh(lotusPetalGeo, lotusGoldMat);
        pOut.position.set(Math.cos(a) * 0.38, poleHeight + 0.08, Math.sin(a) * 0.38);
        pOut.rotation.z = -Math.cos(a) * 0.65;
        pOut.rotation.x = Math.sin(a) * 0.65;
        poleGroup.add(pOut);

        const aIn = a + Math.PI / 6;
        const pIn = new THREE.Mesh(lotusPetalGeo, lotusInnerMat);
        pIn.scale.setScalar(0.75);
        pIn.position.set(Math.cos(aIn) * 0.24, poleHeight + 0.28, Math.sin(aIn) * 0.24);
        pIn.rotation.z = -Math.cos(aIn) * 0.38;
        pIn.rotation.x = Math.sin(aIn) * 0.38;
        poleGroup.add(pIn);
      }
      const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), lotusGoldMat);
      finialOrb.position.y = poleHeight + 0.62;
      const finialHalo = makeGlowSprite(0xffde6a, 2.8, 0.65);
      finialHalo.position.y = poleHeight + 0.62;
      poleGroup.add(finialOrb, finialHalo);
      islandRoot.add(poleGroup);
      registerAsm(poleGroup, 7.9, 1.85, 'growY', 4.0);

      // Exact 2:3 Standard Vietnamese Flag with GPU vertex-shader wind ripple (anchored at u = 0)
      const flagTex = createVietnamFlagTexture();
      const vnFlagUniforms = {
        uTime: { value: 0 },
        uTex: { value: flagTex },
        uBright: { value: isDarkMode ? 0.92 : 1.0 }
      };
      const flagGeo = new THREE.PlaneGeometry(8.4, 5.6, 20, 10);
      flagGeo.translate(4.2, 0, 0); // u = 0 stays locked to flagpole!
      const flagMat = new THREE.ShaderMaterial({
        uniforms: vnFlagUniforms,
        vertexShader: `
          uniform float uTime;
          varying vec2 vUv;
          varying float vWave;
          void main() {
            vUv = uv;
            vec3 p = position;
            float env = pow(uv.x, 1.15);
            float w = sin(uv.x * 5.2 - uTime * 3.8 + uv.y * 1.4) * 0.42 * env
                    + cos(uv.x * 9.8 - uTime * 5.1) * 0.14 * env;
            p.z += w;
            p.y += sin(uv.x * 4.0 - uTime * 2.9) * 0.1 * env;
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
            float shade = 0.92 + vWave * 0.34;
            gl_FragColor = vec4(c.rgb * shade * uBright, c.a);
          }
        `,
        side: THREE.DoubleSide
      });
      const flagMesh = new THREE.Mesh(flagGeo, flagMat);
      flagMesh.position.set(FLAG_X + 0.16, 12.0, FLAG_Z);
      flagMesh.rotation.y = -0.22;
      flagMesh.visible = false;
      islandRoot.add(flagMesh);

      // =========================================================================
      // 10. ZONE B: 16 INSTANCED OLD QUARTER SHOPHOUSES, TAM QUAN GATE & 7 STALLS
      // =========================================================================
      const shopSpecs = [
        // West Arcade (5)
        { x: -19.5, z: 4.8, ry: 1.22, w: 4.4, h: 4.6, d: 3.9, wall: 0xe9bc58, awn: 0xc82824 },
        { x: -20.8, z: 0.0, ry: 1.48, w: 4.6, h: 6.2, d: 4.1, wall: 0xf2e3c6, awn: 0x0f766e },
        { x: -20.4, z: -4.9, ry: 1.74, w: 4.5, h: 7.4, d: 4.2, wall: 0xdfb154, awn: 0xb91c1c },
        { x: -18.6, z: -9.6, ry: 2.05, w: 4.4, h: 5.4, d: 3.9, wall: 0xebd7b8, awn: 0xd97706 },
        { x: -15.8, z: -14.0, ry: 2.35, w: 4.2, h: 6.6, d: 3.8, wall: 0xf4c45f, awn: 0xc2410c },
        // North Heritage Row behind Mansion (6)
        { x: -11.4, z: -20.2, ry: 0.38, w: 4.4, h: 5.8, d: 3.9, wall: 0xe6b85c, awn: 0x991b1b },
        { x: -6.8, z: -22.2, ry: 0.16, w: 4.5, h: 7.2, d: 4.1, wall: 0xf3e4c9, awn: 0x15803d },
        { x: -2.0, z: -23.0, ry: 0.02, w: 4.6, h: 6.0, d: 4.0, wall: 0xe8b65a, awn: 0xb91c1c },
        { x: 2.8, z: -22.6, ry: -0.12, w: 4.5, h: 7.6, d: 4.1, wall: 0xecd9bc, awn: 0xca8a04 },
        { x: 7.5, z: -21.2, ry: -0.30, w: 4.4, h: 5.6, d: 3.9, wall: 0xf0c15c, awn: 0xc82824 },
        { x: 12.0, z: -19.2, ry: -0.50, w: 4.4, h: 6.8, d: 4.0, wall: 0xf4e4c7, awn: 0x0f766e },
        // East Arcade (5)
        { x: 20.8, z: -12.6, ry: -1.08, w: 4.4, h: 6.0, d: 3.9, wall: 0xe8b85a, awn: 0xc82824 },
        { x: 22.6, z: -7.8, ry: -1.32, w: 4.5, h: 7.4, d: 4.1, wall: 0xf2dfc2, awn: 0xd97706 },
        { x: 23.0, z: -2.8, ry: -1.54, w: 4.6, h: 5.2, d: 4.0, wall: 0xefc05d, awn: 0xb91c1c },
        { x: 21.8, z: 2.2, ry: -1.78, w: 4.4, h: 6.6, d: 4.0, wall: 0xe7d4b5, awn: 0x0f766e },
        { x: 19.4, z: 7.2, ry: -2.04, w: 4.5, h: 5.0, d: 3.9, wall: 0xebb956, awn: 0xc82824 }
      ];
      const shopCount = shopSpecs.length;
      const shopWallMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), stdMat(0xffffff, 0.86), shopCount);
      enableShadows(shopWallMesh, true, true);

      // Shared curved low-poly shophouse roof geometry
      const sRoofGeo = new THREE.BoxGeometry(1.18, 0.14, 1.24, 6, 1, 6);
      const srp = sRoofGeo.attributes.position;
      for (let i = 0; i < srp.count; i++) {
        const z = srp.getZ(i), x = srp.getX(i), y = srp.getY(i);
        const nz = Math.abs(z) / 0.62, nx = Math.abs(x) / 0.59;
        srp.setY(i, y + (1 - Math.pow(nz, 0.86)) * 0.48 + Math.pow(nz, 2) * Math.pow(nx, 2) * 0.1);
      }
      sRoofGeo.computeVertexNormals();
      const shopRoofMesh = new THREE.InstancedMesh(
        sRoofGeo,
        new THREE.MeshStandardMaterial({ map: roofTileTex, roughness: 0.72, metalness: 0.04, flatShading: true }),
        shopCount
      );
      enableShadows(shopRoofMesh, true, true);

      const shopTrimMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.06, 0.18, 1.18), stdMat(0x5a351e, 0.82), shopCount);
      const shopAwnMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.92, 0.09, 0.42), stdMat(0xffffff, 0.75), shopCount);
      const shopWinMat = new THREE.MeshBasicMaterial({ color: isDarkMode ? 0xffcb6b : 0x3b281a, toneMapped: false });
      const shopWinMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 0.92, 0.12), shopWinMat, shopCount * 4);

      const sWallItems = [], sRoofItems = [], sTrimItems = [], sAwnItems = [], sWinItems = [];
      shopSpecs.forEach((sp, i) => {
        const dly = computeWaveDelay(sp.x, sp.z, 2.3, 2.9);
        const sinR = Math.sin(sp.ry), cosR = Math.cos(sp.ry);
        sWallItems.push({ x: sp.x, y: sp.h * 0.5, z: sp.z, rx: 0, ry: sp.ry, rz: 0, sx: sp.w, sy: sp.h, sz: sp.d, delay: dly, dur: 1.25, settled: false });
        sRoofItems.push({ x: sp.x, y: sp.h + 0.18, z: sp.z, rx: 0, ry: sp.ry, rz: 0, sx: sp.w, sy: 2.35, sz: sp.d, delay: dly + 0.16, dur: 1.15, settled: false });
        sTrimItems.push({ x: sp.x, y: sp.h * 0.55, z: sp.z, rx: 0, ry: sp.ry, rz: 0, sx: sp.w, sy: 1, sz: sp.d, delay: dly + 0.08, dur: 1.1, settled: false });
        sAwnItems.push({
          x: sp.x + sinR * (sp.d * 0.5 + 0.62), y: 2.35, z: sp.z + cosR * (sp.d * 0.5 + 0.62),
          rx: 0.34, ry: sp.ry, rz: 0, sx: sp.w, sy: 1, sz: 2.9, delay: dly + 0.12, dur: 1.1, settled: false
        });
        tmpColor.setHex(sp.wall); shopWallMesh.setColorAt(i, tmpColor);
        tmpColor.setHex(sp.awn); shopAwnMesh.setColorAt(i, tmpColor);

        // 2 ground doors/windows + 2 upper balcony windows on front facade
        const floors = sp.h > 5.7 ? [1.35, sp.h * 0.72] : [1.35, sp.h * 0.68];
        [-0.95, 0.95].forEach((ox) => {
          floors.forEach((wy) => {
            sWinItems.push({
              x: sp.x + cosR * ox + sinR * (sp.d * 0.5 + 0.04),
              y: wy,
              z: sp.z - sinR * ox + cosR * (sp.d * 0.5 + 0.04),
              rx: 0, ry: sp.ry, rz: 0, sx: 1.15, sy: 1.15, sz: 1,
              delay: dly + 0.18, dur: 0.9, settled: false
            });
          });
        });
      });
      if (shopWallMesh.instanceColor) shopWallMesh.instanceColor.needsUpdate = true;
      if (shopAwnMesh.instanceColor) shopAwnMesh.instanceColor.needsUpdate = true;
      [shopWallMesh, shopRoofMesh, shopTrimMesh, shopAwnMesh, shopWinMesh].forEach((m) => {
        for (let i = 0; i < m.count; i++) {
          tmpDummy.scale.set(0.0001, 0.0001, 0.0001);
          tmpDummy.updateMatrix();
          m.setMatrixAt(i, tmpDummy.matrix);
        }
        m.instanceMatrix.needsUpdate = true;
        islandRoot.add(m);
      });
      registerInstAsm(shopWallMesh, sWallItems);
      registerInstAsm(shopRoofMesh, sRoofItems);
      registerInstAsm(shopTrimMesh, sTrimItems);
      registerInstAsm(shopAwnMesh, sAwnItems);
      registerInstAsm(shopWinMesh, sWinItems);

      // Grand 3-Arch Traditional Village Gate (Cổng làng Tam Quan) facing Chùa Cầu!
      const gateGroup = new THREE.Group();
      gateGroup.position.set(GATE_X, 0.12, GATE_Z);
      const pillarXs = [-4.3, -1.65, 1.65, 4.3];
      pillarXs.forEach((px, idx) => {
        const tall = idx === 1 || idx === 2;
        const h = tall ? 5.2 : 3.7;
        const plinth = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.5, 1.24), stdMat(0x9a9285, 0.9)));
        plinth.position.set(px, 0.25, 0);
        const pil = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.92, h, 0.98), stdMat(0xe8d5b3, 0.86)));
        pil.position.set(px, 0.5 + h * 0.5, 0);
        gateGroup.add(plinth, pil);
      });
      // Center arch & 2 side arches
      function addArch(cx, baseH, radX, radY, segs) {
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI;
          const v = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 1.06), stdMat(i === Math.floor(segs / 2) ? 0xb63d2c : 0xc8b288, 0.78));
          v.position.set(cx + Math.cos(a) * radX, baseH + Math.sin(a) * radY, 0);
          v.rotation.z = a - Math.PI / 2;
          gateGroup.add(v);
        }
      }
      addArch(0, 3.2, 1.35, 1.25, 8);
      addArch(-2.98, 2.5, 1.02, 0.9, 6);
      addArch(2.98, 2.5, 1.02, 0.9, 6);

      const centerBeam = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.95, 1.24), stdMat(0xd9c298, 0.84)));
      centerBeam.position.set(0, 5.15, 0);
      const gatePlaque = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 0.78),
        new THREE.MeshBasicMaterial({ map: createPlaqueTexture('TAM QUAN XUÂN', '2027'), side: THREE.DoubleSide })
      );
      gatePlaque.position.set(0, 5.15, 0.65);
      const gatePlaqueBack = gatePlaque.clone();
      gatePlaqueBack.position.z = -0.65;
      gateGroup.add(centerBeam, gatePlaque, gatePlaqueBack);

      function makePagodaRoof(w, d, h, yPos) {
        const g = new THREE.BoxGeometry(w, 0.34, d, 12, 1, 6);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          const nz = Math.abs(z) / (d * 0.5), nx = Math.abs(x) / (w * 0.5);
          p.setY(i, y + (1 - Math.pow(nz, 0.86)) * h + Math.pow(nz, 2.1) * Math.pow(nx, 2.0) * 0.55);
        }
        g.computeVertexNormals();
        const m = enableShadows(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: roofTileTex, roughness: 0.72, flatShading: true })));
        m.position.y = yPos;
        return m;
      }
      gateGroup.add(makePagodaRoof(5.6, 2.55, 0.95, 5.75));
      gateGroup.add(makePagodaRoof(3.8, 1.9, 0.95, 6.68));
      [-2.98, 2.98].forEach((sx) => {
        const r = makePagodaRoof(3.15, 2.15, 0.72, 4.18);
        r.position.x = sx;
        gateGroup.add(r);
      });
      // Red firecracker strings inside main arch
      const fcSway = [];
      [-1.15, 1.15].forEach((fx, fi) => {
        const fg = new THREE.Group();
        fg.position.set(fx, 4.65, 0.58);
        for (let k = 0; k < 6; k++) {
          const fc = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 6), basicMat(k === 0 ? 0xffd24c : 0xda251d, { toneMapped: false }));
          fc.position.set(Math.sin(k * 1.1) * 0.07, -k * 0.21 - 0.12, 0);
          fc.rotation.z = k % 2 === 0 ? 0.55 : -0.55;
          fg.add(fc);
        }
        gateGroup.add(fg);
        fcSway.push({ g: fg, phase: fi * 1.9 });
      });
      islandRoot.add(gateGroup);
      registerAsm(gateGroup, 3.2, 1.65, 'rise', 0.12);

      // 7 Lively Tet Market Stalls (Chợ Tết) along East & West Riverside Quays
      const stallSpecs = [
        { x: 3.4, z: 10.6, ry: -0.05, awn: 0xdc2626, kind: 'melon' },
        { x: 7.4, z: 11.4, ry: -0.18, awn: 0xf59e0b, kind: 'banh' },
        { x: 11.4, z: 11.8, ry: -0.25, awn: 0xc2410c, kind: 'lantern' },
        { x: 15.2, z: 11.4, ry: -0.32, awn: 0x0f766e, kind: 'scroll' },
        { x: -12.6, z: 7.6, ry: 0.35, awn: 0xb91c1c, kind: 'melon' },
        { x: -16.0, z: 9.2, ry: 0.44, awn: 0xd97706, kind: 'mut' },
        { x: -14.2, z: 4.4, ry: 1.05, awn: 0xdc2626, kind: 'lixi' }
      ];
      const stallGroup = new THREE.Group();
      const sPostGeo = new THREE.CylinderGeometry(0.08, 0.09, 2.35, 5);
      const sPostMat = stdMat(0x633b22, 0.85);
      const melonGeo = new THREE.SphereGeometry(0.28, 7, 5);
      const melonMat = new THREE.MeshStandardMaterial({ map: melonTex, roughness: 0.55 });
      stallSpecs.forEach((st) => {
        const sg = new THREE.Group();
        sg.position.set(st.x, 0.12, st.z);
        sg.rotation.y = st.ry;
        const table = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.78, 1.35), stdMat(0x8c5630, 0.85)));
        table.position.y = 0.39;
        const awn = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.14, 1.85), stdMat(st.awn, 0.72)));
        awn.position.set(0, 2.38, 0.05); awn.rotation.x = 0.22;
        [[-1.2, -0.6], [1.2, -0.6], [-1.2, 0.6], [1.2, 0.6]].forEach(([px, pz]) => {
          const p = new THREE.Mesh(sPostGeo, sPostMat); p.position.set(px, 1.18, pz); sg.add(p);
        });
        if (st.kind === 'melon') {
          [[-0.65, 0.96, 0], [0, 0.96, 0], [0.65, 0.96, 0], [-0.32, 1.32, 0], [0.32, 1.32, 0]].forEach(([mx, my, mz]) => {
            const m = new THREE.Mesh(melonGeo, melonMat); m.position.set(mx, my, mz); sg.add(m);
          });
        } else if (st.kind === 'banh') {
          for (let k = 0; k < 4; k++) {
            const b = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.55), stdMat(0x3f8f3b, 0.75));
            b.position.set(-0.7 + k * 0.46, 0.92 + (k % 2) * 0.24, 0); sg.add(b);
          }
        } else if (st.kind === 'lantern') {
          [-0.85, 0, 0.85].forEach((lx, li) => {
            const lt = new THREE.Mesh(new THREE.SphereGeometry(0.26, 7, 5), basicMat(li === 1 ? 0xffd02b : 0xff2f2f, { toneMapped: false }));
            lt.scale.set(0.95, 1.2, 0.95); lt.position.set(lx, 1.85, 0.68); sg.add(lt);
          });
        } else if (st.kind === 'scroll' || st.kind === 'lixi') {
          [-0.75, 0, 0.75].forEach((sx) => {
            const sc = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.88, 0.05), basicMat(0xda251d, { toneMapped: false }));
            sc.position.set(sx, 1.72, 0.58); sg.add(sc);
          });
        } else {
          [-0.65, 0, 0.65].forEach((cx, ci) => {
            const bx = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.48), stdMat([0xdc2626, 0xffc824, 0xf97316][ci], 0.55));
            bx.position.set(cx, 0.95, 0); sg.add(bx);
          });
        }
        sg.add(table, awn);
        stallGroup.add(sg);
      });
      islandRoot.add(stallGroup);
      registerAsm(stallGroup, 3.8, 1.6, 'rise', 0.12);

      // Overhead Catenary Hoi An Silk Lantern Strings (instanced bulbs + glow halos!)
      const lanternStrings = [
        { from: [-19.5, 4.8, 4.8], to: [GATE_X - 4.0, 4.6, GATE_Z], count: 6 },
        { from: [-20.4, 7.0, -4.9], to: [DAO_X + 0.5, 6.2, DAO_Z - 1.5], count: 5 },
        { from: [-15.8, 6.2, -14.0], to: [HOUSE_X - 6.8, 5.2, HOUSE_Z], count: 5 },
        { from: [HOUSE_X + 6.8, 5.2, HOUSE_Z], to: [12.0, 6.2, -19.2], count: 5 },
        { from: [20.8, 5.8, -12.6], to: [FLAG_X + 2.5, 4.6, FLAG_Z - 1.8], count: 5 },
        { from: [21.8, 6.2, 2.2], to: [15.2, 2.6, 11.4], count: 5 },
        { from: [GATE_X + 4.2, 4.4, GATE_Z], to: [3.4, 2.8, 10.6], count: 6 },
        { from: [GATE_X + 0.2, 4.8, GATE_Z + 1.0], to: [BRIDGE_X, 4.2, BRIDGE_Z - 5.2], count: 4 }
      ];
      const lanternPositions = [];
      const lanternCordGroup = new THREE.Group();
      const cordMat = basicMat(0x2a1c14);
      const lPalette = [0xef233c, 0xffba08, 0xff7f11, 0x06d6a0, 0xec4899];
      lanternStrings.forEach((st, si) => {
        const p0 = new THREE.Vector3(...st.from);
        const p1 = new THREE.Vector3(
          (st.from[0] + st.to[0]) * 0.5,
          Math.min(st.from[1], st.to[1]) - 1.05,
          (st.from[2] + st.to[2]) * 0.5
        );
        const p2 = new THREE.Vector3(...st.to);
        const cv = new THREE.CatmullRomCurve3([p0, p1, p2]);
        lanternCordGroup.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 10, 0.032, 4, false), cordMat));
        for (let i = 1; i <= st.count; i++) {
          const pos = cv.getPoint(i / (st.count + 1));
          lanternPositions.push({
            x: pos.x, y: pos.y - 0.36, z: pos.z,
            col: lPalette[(i + si * 2) % lPalette.length],
            phase: rand() * Math.PI * 2,
            // Sequential ignition sweep along street during Act 2!
            delay: 4.1 + si * 0.32 + i * 0.1
          });
        }
      });
      islandRoot.add(lanternCordGroup);
      registerAsm(lanternCordGroup, 3.9, 1.4, 'pop', 0);

      const lanternBulbs = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.31, 7, 5),
        basicMat(0xffffff, { toneMapped: false }),
        lanternPositions.length
      );
      lanternBulbs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const lanternHalos = [];
      lanternPositions.forEach((lp, i) => {
        tmpColor.setHex(lp.col);
        lanternBulbs.setColorAt(i, tmpColor);
        tmpDummy.scale.set(0.0001, 0.0001, 0.0001);
        tmpDummy.updateMatrix();
        lanternBulbs.setMatrixAt(i, tmpDummy.matrix);
        const halo = makeGlowSprite(lp.col, 2.3, 0.55);
        halo.position.set(lp.x, lp.y, lp.z);
        halo.visible = isDarkMode;
        islandRoot.add(halo);
        lanternHalos.push(halo);
      });
      if (lanternBulbs.instanceColor) lanternBulbs.instanceColor.needsUpdate = true;
      lanternBulbs.instanceMatrix.needsUpdate = true;
      islandRoot.add(lanternBulbs);

      // Animated Low-Poly Lion Dance Troupe (Múa Lân) & Red Festival Drum (Trống hội)
      const lionGroup = new THREE.Group();
      lionGroup.position.set(LION_X, 0.2, LION_Z);
      lionGroup.rotation.y = 0.58;
      const lionHead = new THREE.Group();
      lionHead.position.set(0, 1.55, 0.95);
      const lhCore = enableShadows(new THREE.Mesh(new THREE.DodecahedronGeometry(0.76, 0), stdMat(0xda251d, 0.5)));
      lhCore.scale.set(1.08, 0.96, 1.15);
      const lhHorn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.58, 6), stdMat(0xffd24c, 0.28, 0.72));
      lhHorn.position.set(0, 0.82, 0.1); lhHorn.rotation.x = 0.24;
      const lhJaw = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.3, 0.78), stdMat(0xf4f1ea, 0.78));
      lhJaw.position.set(0, -0.48, 0.38);
      const lionEyes = [], lionBrows = [];
      [-0.33, 0.33].forEach((ex) => {
        const ew = new THREE.Group(); ew.position.set(ex, 0.18, 0.65);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.19, 7, 5), basicMat(0xffffff, { toneMapped: false }));
        const pup = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), basicMat(0x111111)); pup.position.z = 0.15;
        ew.add(eye, pup);
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 0.19), stdMat(0xfff5db, 0.8));
        brow.position.set(ex, 0.42, 0.64);
        lionHead.add(ew, brow);
        lionEyes.push(ew); lionBrows.push(brow);
      });
      lionHead.add(lhCore, lhHorn, lhJaw);
      lionGroup.add(lionHead);
      const lionSegments = [];
      for (let s = 0; s < 5; s++) {
        const seg = enableShadows(new THREE.Mesh(
          new THREE.BoxGeometry(1.22 - s * 0.1, 0.94 - s * 0.08, 0.86),
          stdMat(s % 2 === 0 ? 0xda251d : 0xffbe0b, 0.58)
        ));
        seg.position.set(0, 1.02, -s * 0.8);
        lionGroup.add(seg);
        lionSegments.push(seg);
      }
      const lionTail = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.85, 6), stdMat(0xffe066, 0.55));
      lionTail.rotation.x = -Math.PI / 2 - 0.3;
      lionTail.position.set(0, 1.06, -4.1);
      lionGroup.add(lionTail);
      islandRoot.add(lionGroup);
      registerAsm(lionGroup, 9.8, 1.15, 'pop', 0.2);

      const drumGroup = new THREE.Group();
      drumGroup.position.set(DRUM_X, 0.2, DRUM_Z);
      drumGroup.rotation.y = 0.88;
      const drumCore = new THREE.Group();
      drumCore.position.y = 1.12;
      const dBody = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.92, 12), stdMat(0xc81e1e, 0.5)));
      dBody.rotation.x = Math.PI / 2;
      const dSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.98, 12), stdMat(0xf5e6c8, 0.75));
      dSkin.rotation.x = Math.PI / 2;
      drumCore.add(dBody, dSkin);
      const st1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.32, 0.18), stdMat(0x522e1b, 0.8));
      st1.position.set(-0.44, 0.56, 0); st1.rotation.z = -0.35;
      const st2 = st1.clone(); st2.position.x = 0.44; st2.rotation.z = 0.35;
      drumGroup.add(drumCore, st1, st2);
      islandRoot.add(drumGroup);
      registerAsm(drumGroup, 9.9, 1.05, 'pop', 0.2);

      // =========================================================================
      // 11. ZONE C: CHÙA CẦU COVERED BRIDGE, FLOWER VILLAGE & HERO "THANH TIỀN" BOAT
      // =========================================================================
      const bridgeGroup = new THREE.Group();
      bridgeGroup.position.set(BRIDGE_X, 0.0, BRIDGE_Z);
      const deckSteps = 13;
      for (let i = 0; i < deckSteps; i++) {
        const f = i / (deckSteps - 1);
        const zOff = (f - 0.5) * 11.4;
        const yOff = Math.sin(f * Math.PI) * 1.9 + 0.15;
        const plank = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.26, 1.05), stdMat(0x8e3a28, 0.78)));
        plank.position.set(0, yOff, zOff);
        plank.rotation.x = Math.cos(f * Math.PI) * 0.34;
        bridgeGroup.add(plank);
        if (i % 2 === 0 && i > 0 && i < deckSteps - 1) {
          [-1.58, 1.58].forEach((rx) => {
            const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.35, 0.18), stdMat(0x9e1b18, 0.62));
            p.position.set(rx, yOff + 1.18, zOff);
            bridgeGroup.add(p);
          });
        }
      }
      // Iconic Chùa Cầu Curved Terracotta Roof Covering the Bridge
      const brRoofGeo = new THREE.BoxGeometry(4.4, 0.28, 8.2, 8, 1, 12);
      const brp = brRoofGeo.attributes.position;
      for (let i = 0; i < brp.count; i++) {
        const x = brp.getX(i), y = brp.getY(i), z = brp.getZ(i);
        const nx = Math.abs(x) / 2.2, nz = Math.abs(z) / 4.1;
        const arch = Math.cos(nz * Math.PI * 0.48) * 1.05;
        const slope = (1 - Math.pow(nx, 0.85)) * 1.25;
        brp.setY(i, y + arch + slope);
      }
      brRoofGeo.computeVertexNormals();
      const brRoof = enableShadows(new THREE.Mesh(brRoofGeo, new THREE.MeshStandardMaterial({ map: roofTileTex, roughness: 0.72, flatShading: true })));
      brRoof.position.y = 3.65;
      bridgeGroup.add(brRoof);
      // Warm lanterns hanging inside the covered bridge
      [-2.2, 0, 2.2].forEach((lz) => {
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 5), basicMat(0xffd048, { toneMapped: false }));
        l.position.set(0, 3.15 + Math.cos((lz / 4.1) * Math.PI * 0.48) * 0.65, lz);
        bridgeGroup.add(l);
      });
      islandRoot.add(bridgeGroup);
      registerAsm(bridgeGroup, 3.4, 1.85, 'rise', 0.0);

      // Wooden Mooring Pier beside Hero Flower Boat + South Landing Pier
      const pierGroup = new THREE.Group();
      for (let k = 0; k < 5; k++) {
        const pl = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.18, 0.76), stdMat(0x8c5a32, 0.84)));
        pl.position.set(HERO_BOAT_X + 0.4, 0.35, HERO_BOAT_Z - 4.8 + k * 0.82);
        pierGroup.add(pl);
      }
      [HERO_BOAT_X - 1.3, HERO_BOAT_X + 2.1].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 1.8, 6), stdMat(0x52311e, 0.9));
        post.position.set(px, 0.15, HERO_BOAT_Z - 2.0);
        pierGroup.add(post);
      });
      // Small South peninsula pier
      for (let k = 0; k < 3; k++) {
        const pl = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 0.72), stdMat(0x8c5a32, 0.84)));
        pl.position.set(-2.0, 0.32, riverZ(-2.0) + RIVER_HALF_W - 0.15 - k * 0.78);
        pierGroup.add(pl);
      }
      islandRoot.add(pierGroup);
      registerAsm(pierGroup, 3.6, 1.4, 'rise', 0);

      // Flower Boat Builder (Hero 9.0x3.4 boat with tasteful top-down "Thanh Tiền" rose plaque!)
      function buildFlowerBoat(isHero) {
        const bg = new THREE.Group();
        const L = isHero ? 9.0 : 5.4;
        const W = isHero ? 3.4 : 1.95;
        const hullH = isHero ? 1.15 : 0.78;
        const woodMat = stdMat(0x5a351e, 0.78);
        const trimMat = stdMat(0xb82424, 0.56);
        const goldMat = stdMat(0xeab308, 0.42, 0.45);

        const hull = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(L, hullH, W), woodMat));
        hull.position.y = 0.28;
        const gunwale = new THREE.Mesh(new THREE.BoxGeometry(L + 0.16, 0.14, W + 0.16), trimMat);
        gunwale.position.y = hullH * 0.5 + 0.26;
        // Graceful upturned prow & stern
        const prow = enableShadows(new THREE.Mesh(new THREE.ConeGeometry(W * 0.58, L * 0.24, 6), woodMat));
        prow.rotation.z = -Math.PI / 2 - 0.24;
        prow.position.set(L * 0.56, 0.62, 0);
        const stern = enableShadows(new THREE.Mesh(new THREE.ConeGeometry(W * 0.54, L * 0.22, 6), woodMat));
        stern.rotation.z = Math.PI / 2 + 0.24;
        stern.position.set(-L * 0.55, 0.58, 0);
        bg.add(hull, gunwale, prow, stern);

        // Overflowing cargo of textured Cúc mâm xôi, Vạn thọ & striped Watermelons
        const flowerGeo = new THREE.DodecahedronGeometry(isHero ? 0.62 : 0.38, 1);
        const cMatY = new THREE.MeshStandardMaterial({ map: mumTex, color: 0xffd700, roughness: 0.65 });
        const cMatO = new THREE.MeshStandardMaterial({ map: mumTex, color: 0xe84800, roughness: 0.65 });
        const cargoX = isHero ? [-3.1, -2.1, -1.0, 1.0, 2.0, 3.0] : [-1.45, -0.4, 0.75, 1.65];
        cargoX.forEach((cx, ci) => {
          [-1, 1].forEach((sz, si) => {
            if (!isHero && si === 1 && ci % 2 === 0) return;
            const z = isHero ? sz * 0.68 : (si === 0 ? -0.32 : 0.32);
            const fl = new THREE.Mesh(flowerGeo, (ci + si) % 2 === 0 ? cMatY : cMatO);
            fl.scale.set(1.08, 0.72, 1.08);
            fl.position.set(cx, hullH * 0.5 + 0.48, z);
            bg.add(fl);
          });
        });
        if (isHero) {
          // Striped green Tet watermelons heaped at bow
          [[-3.6, 0.98, 0.0], [3.65, 0.96, -0.36], [3.55, 0.96, 0.38]].forEach(([mx, my, mz]) => {
            const wm = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 6), melonMat);
            wm.position.set(mx, my, mz); bg.add(wm);
          });
          // Delicate glowing lantern hanging at prow
          const pPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.1, 5), goldMat);
          pPole.position.set(L * 0.56, 1.65, 0);
          const pLant = new THREE.Mesh(new THREE.SphereGeometry(0.26, 7, 5), basicMat(0xff3b30, { toneMapped: false }));
          pLant.scale.set(0.95, 1.25, 0.95);
          pLant.position.set(L * 0.56, 2.65, 0);
          const pHalo = makeGlowSprite(0xff523b, 2.2, 0.7);
          pHalo.position.copy(pLant.position);
          bg.add(pPole, pLant, pHalo);

          // SLEEK, TASTEFUL, TOP-DOWN VISIBLE "Thanh Tiền" NAMEPLATE (3.2 x 0.78 units)
          const sigWrap = new THREE.Group();
          sigWrap.position.set(0.0, 1.85, 0.15);
          [-1.12, 1.12].forEach((sx) => {
            const stanchion = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.35, 6), goldMat);
            stanchion.position.set(sx, -0.62, -0.05);
            sigWrap.add(stanchion);
          });
          const backing = new THREE.Mesh(
            new THREE.BoxGeometry(3.26, 0.84, 0.09),
            stdMat(0x5c361e, 0.62, 0.1)
          );
          backing.rotation.x = -0.58; // Gently tilted upward for crisp top-down/isometric legibility!
          const sigTex = createBoatSignatureTexture();
          const sigMat = new THREE.MeshBasicMaterial({
            map: sigTex,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
            toneMapped: false
          });
          const sigFace = new THREE.Mesh(new THREE.PlaneGeometry(3.16, 0.76), sigMat);
          sigFace.position.z = 0.052;
          backing.add(sigFace);
          sigWrap.add(backing);
          sigWrap.visible = false; // Appears cleanly only once boat settles (zero assembly distortion!)
          bg.add(sigWrap);
          return { group: bg, sigWrap };
        }
        return { group: bg, sigWrap: null };
      }

      const heroBoatObj = buildFlowerBoat(true);
      const heroBoat = heroBoatObj.group;
      heroBoat.position.set(HERO_BOAT_X, 0.06, HERO_BOAT_Z);
      heroBoat.rotation.y = -0.14;
      islandRoot.add(heroBoat);
      registerAsm(heroBoat, 4.6, 1.65, 'pop', 0.06);

      // 4 Additional Flower Boats along the winding river
      const driftBoats = [];
      [
        { x: -23.5, dir: 1, range: 3.4, spd: 0.22, sc: 0.84 },
        { x: -14.8, dir: -1, range: 2.2, spd: 0.18, sc: 0.78 },
        { x: 19.2, dir: -1, range: 2.0, spd: 0.2, sc: 0.82 },
        { x: 26.2, dir: 1, range: 1.8, spd: 0.17, sc: 0.76 }
      ].forEach((cfg, idx) => {
        const bObj = buildFlowerBoat(false);
        const bg = bObj.group;
        bg.scale.setScalar(cfg.sc);
        bg.position.set(cfg.x, 0.04, riverZ(cfg.x));
        islandRoot.add(bg);
        registerAsm(bg, 4.8 + idx * 0.25, 1.5, 'pop', 0.04);
        driftBoats.push({ group: bg, baseX: cfg.x, range: cfg.range, spd: cfg.spd, phase: idx * 1.6, dir: cfg.dir });
      });

      // Instanced Flower Village (Làng Hoa Sa Đéc) — Zero empty green grass!
      const mumSpots = [];
      const kumquatSpots = [];
      const bambooSpots = [];

      // Carefully scatter terraced mounds across outer North/West/East belt & South peninsula
      for (let i = 0; i < 650; i++) {
        const a = rand() * Math.PI * 2;
        const maxR = islandMaxR(a);
        const r = Math.sqrt(randRange(0.45, 0.94)) * maxR;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        const rz = riverZ(x);
        const dRiv = Math.abs(z - rz);

        // Strictly avoid river, embankments, central plaza, house, flagpole, shophouses, gate, bridge & stalls
        if (dRiv < RIVER_HALF_W + 1.5) continue;
        if (Math.hypot(x, z + 1.2) < 12.6) continue; // plaza
        if (Math.abs(x - HOUSE_X) < 8.4 && Math.abs(z - HOUSE_Z) < 6.8) continue;
        if (Math.hypot(x - FLAG_X, z - FLAG_Z) < 6.8) continue;
        if (Math.hypot(x - GATE_X, z - GATE_Z) < 6.6) continue;
        if (Math.abs(x - BRIDGE_X) < 3.6 && Math.abs(z - BRIDGE_Z) < 8.0) continue;

        let blocked = false;
        for (let s = 0; s < shopSpecs.length; s++) {
          if (Math.hypot(x - shopSpecs[s].x, z - shopSpecs[s].z) < 4.2) { blocked = true; break; }
        }
        if (blocked) continue;
        for (let s = 0; s < stallSpecs.length; s++) {
          if (Math.hypot(x - stallSpecs[s].x, z - stallSpecs[s].z) < 3.0) { blocked = true; break; }
        }
        if (blocked) continue;

        if (r > maxR - 4.2 && bambooSpots.length < 44 && rand() < 0.28) {
          bambooSpots.push({ x, z, hSc: randRange(0.85, 1.45) });
        } else if (kumquatSpots.length < 62 && rand() < 0.16) {
          kumquatSpots.push({ x, z, sc: randRange(0.82, 1.25) });
        } else if (mumSpots.length < 420) {
          // Dense golden Cúc mâm xôi & deep orange Vạn thọ mounds
          mumSpots.push({
            x, z,
            isOrange: (Math.abs(Math.floor(x * 0.35 + z * 0.25)) % 2 === 0) ? (rand() < 0.72) : (rand() < 0.28),
            sc: randRange(0.82, 1.38)
          });
        }
      }

      // Guarantee lush foreground rows on the South Flower Village peninsula!
      for (let x = -22; x <= 22; x += 2.65) {
        const zStart = riverZ(x) + RIVER_HALF_W + 2.3;
        for (let row = 0; row < 4; row++) {
          const z = zStart + row * 2.15;
          if (Math.hypot(x, z) > islandMaxR(Math.atan2(z, x)) - 2.2) continue;
          if (Math.abs(x - BRIDGE_X) < 3.2 && row < 2) continue;
          mumSpots.push({ x: x + randRange(-0.35, 0.35), z: z + randRange(-0.3, 0.3), isOrange: row % 2 === 1, sc: randRange(0.95, 1.28) });
        }
      }

      // 1. Cúc mâm xôi & Vạn thọ (Leafy green base + textured petal dome cap — 2 draw calls!)
      const mumBaseMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.56, 0.42, 0.34, 7), stdMat(0x2f6b29, 0.85), mumSpots.length);
      const mumCapMesh = new THREE.InstancedMesh(
        new THREE.DodecahedronGeometry(0.68, 1),
        new THREE.MeshStandardMaterial({ map: mumTex, color: 0xffffff, roughness: 0.62, flatShading: true }),
        mumSpots.length
      );
      const mumBaseItems = [], mumCapItems = [];
      mumSpots.forEach((mp, i) => {
        const dly = computeWaveDelay(mp.x, mp.z, 2.8, 3.2);
        mumBaseItems.push({ x: mp.x, y: 0.28, z: mp.z, rx: 0, ry: rand() * 3, rz: 0, sx: mp.sc, sy: 1, sz: mp.sc, delay: dly, dur: 0.72, settled: false });
        mumCapItems.push({ x: mp.x, y: 0.62, z: mp.z, rx: 0, ry: rand() * 3, rz: 0, sx: mp.sc * 1.06, sy: mp.sc * 0.72, sz: mp.sc * 1.06, delay: dly + 0.1, dur: 0.72, settled: false });
        tmpColor.setHex(mp.isOrange ? 0xe84800 : 0xffd700);
        mumCapMesh.setColorAt(i, tmpColor);
        tmpDummy.scale.set(0.0001, 0.0001, 0.0001); tmpDummy.updateMatrix();
        mumBaseMesh.setMatrixAt(i, tmpDummy.matrix); mumCapMesh.setMatrixAt(i, tmpDummy.matrix);
      });
      if (mumCapMesh.instanceColor) mumCapMesh.instanceColor.needsUpdate = true;
      mumBaseMesh.instanceMatrix.needsUpdate = true; mumCapMesh.instanceMatrix.needsUpdate = true;
      islandRoot.add(mumBaseMesh, mumCapMesh);
      registerInstAsm(mumBaseMesh, mumBaseItems);
      registerInstAsm(mumCapMesh, mumCapItems);

      // 2. Potted Cây Quất (terracotta pot + green foliage + bright orange kumquat fruits — 3 draw calls!)
      const kPotMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 0.34, 0.56, 7), stdMat(0xb2432e, 0.78), kumquatSpots.length);
      const kCrownMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.75, 2.0, 7), stdMat(0x2e6f30, 0.76), kumquatSpots.length);
      const kFruitCount = kumquatSpots.length * 5;
      const kFruitMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 5, 4), basicMat(0xff8400, { toneMapped: false }), kFruitCount);
      const kPotItems = [], kCrownItems = [], kFruitItems = [];
      kumquatSpots.forEach((kp, i) => {
        const dly = computeWaveDelay(kp.x, kp.z, 3.0, 2.9);
        kPotItems.push({ x: kp.x, y: 0.34, z: kp.z, rx: 0, ry: rand() * 3, rz: 0, sx: kp.sc, sy: kp.sc, sz: kp.sc, delay: dly, dur: 0.78, settled: false });
        kCrownItems.push({ x: kp.x, y: 1.55 * kp.sc, z: kp.z, rx: 0, ry: rand() * 3, rz: 0, sx: kp.sc, sy: kp.sc, sz: kp.sc, delay: dly + 0.1, dur: 0.78, settled: false });
        for (let f = 0; f < 5; f++) {
          const fa = (f / 5) * Math.PI * 2 + i * 0.5;
          const fh = randRange(0.95, 1.95) * kp.sc;
          const fr = lerp(0.62, 0.25, (fh - 0.9 * kp.sc) / (1.3 * kp.sc)) * kp.sc;
          kFruitItems.push({
            x: kp.x + Math.cos(fa) * fr, y: fh, z: kp.z + Math.sin(fa) * fr,
            rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1, delay: dly + 0.22, dur: 0.55, settled: false
          });
        }
      });
      [kPotMesh, kCrownMesh, kFruitMesh].forEach((m) => {
        for (let i = 0; i < m.count; i++) { tmpDummy.scale.set(0.0001, 0.0001, 0.0001); tmpDummy.updateMatrix(); m.setMatrixAt(i, tmpDummy.matrix); }
        m.instanceMatrix.needsUpdate = true; islandRoot.add(m);
      });
      registerInstAsm(kPotMesh, kPotItems);
      registerInstAsm(kCrownMesh, kCrownItems);
      registerInstAsm(kFruitMesh, kFruitItems);

      // 3. Bamboo Groves framing the outer rim (Lũy tre làng — 2 draw calls!)
      const bTotal = bambooSpots.length * 3;
      const bCulmMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.15, 6.4, 5), stdMat(0x4c9544, 0.74), bTotal);
      const bLeafMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.95, 2.35, 5), stdMat(0x3a7d34, 0.78), bTotal);
      const bCulmItems = [], bLeafItems = [];
      bambooSpots.forEach((bp) => {
        const dly = computeWaveDelay(bp.x, bp.z, 3.3, 2.6);
        for (let k = 0; k < 3; k++) {
          const ox = bp.x + randRange(-1.05, 1.05);
          const oz = bp.z + randRange(-1.05, 1.05);
          const hs = bp.hSc * randRange(0.75, 1.25);
          bCulmItems.push({ x: ox, y: 3.1 * hs, z: oz, rx: randRange(-0.07, 0.07), ry: rand() * 3, rz: randRange(-0.07, 0.07), sx: 1, sy: hs, sz: 1, delay: dly, dur: 0.9, settled: false });
          bLeafItems.push({ x: ox, y: 6.2 * hs, z: oz, rx: 0, ry: rand() * 3, rz: 0, sx: 0.92, sy: 0.9, sz: 0.92, delay: dly + 0.12, dur: 0.85, settled: false });
        }
      });
      [bCulmMesh, bLeafMesh].forEach((m) => {
        for (let i = 0; i < m.count; i++) { tmpDummy.scale.set(0.0001, 0.0001, 0.0001); tmpDummy.updateMatrix(); m.setMatrixAt(i, tmpDummy.matrix); }
        m.instanceMatrix.needsUpdate = true; islandRoot.add(m);
      });
      registerInstAsm(bCulmMesh, bCulmItems);
      registerInstAsm(bLeafMesh, bLeafItems);

      // 4. Pink Bougainvillea Trellises (Giàn hoa giấy) on South Flower Promenade
      const trellisGroup = new THREE.Group();
      [[-14.5, 22.8], [0.5, 27.2], [11.5, 28.4]].forEach(([tx, tz], ti) => {
        const tg = new THREE.Group();
        tg.position.set(tx, 0.18, tz);
        tg.rotation.y = (ti - 1) * 0.25;
        [-1.9, 1.9].forEach((px) => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.2, 0.16), stdMat(0x5a361e, 0.85));
          post.position.set(px, 1.6, 0); tg.add(post);
        });
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 0.9), stdMat(0x6d4224, 0.82));
        topBar.position.y = 3.2; tg.add(topBar);
        for (let f = 0; f < 14; f++) {
          const fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), basicMat(f % 2 === 0 ? 0xf43f5e : 0xfb7185, { toneMapped: false }));
          fl.position.set(randRange(-2.0, 2.0), randRange(2.9, 3.55), randRange(-0.45, 0.45));
          tg.add(fl);
        }
        trellisGroup.add(tg);
      });
      islandRoot.add(trellisGroup);
      registerAsm(trellisGroup, 5.1, 1.4, 'pop', 0);

      // 3 Floating Mini Spring Islands orbiting outside R = 44..49
      const miniIslands = [];
      [
        { r: 45.5, y: 13.8, ang: 0.65, spd: 0.042, col: 0xffb3c6 },
        { r: 48.0, y: 9.2, ang: 2.85, spd: 0.036, col: 0xffd12a },
        { r: 46.5, y: 15.6, ang: 4.95, spd: 0.048, col: 0xff758f }
      ].forEach((sp) => {
        const g = new THREE.Group();
        const top = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 1.85, 0.8, 7), stdMat(0x5c8b43, 0.86));
        const rock = new THREE.Mesh(new THREE.ConeGeometry(1.85, 3.2, 7), stdMat(0x6e5a4f, 0.94));
        rock.rotation.x = Math.PI; rock.position.y = -1.95;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.25, 5), stdMat(0x523422, 0.88));
        trunk.position.y = 0.85;
        const fl = new THREE.Mesh(createCrossedFlowerGeo(2.4), new THREE.MeshBasicMaterial({ map: sp.col === 0xffd12a ? maiBlossomTex : daoBlossomTex, alphaTest: 0.4, side: THREE.DoubleSide, toneMapped: false }));
        fl.position.y = 1.9;
        g.add(top, rock, trunk, fl);
        scene.add(g);
        miniIslands.push({ group: g, ...sp });
      });

      // Floating River Lotus Lanterns (đèn hoa đăng - Night Mode)
      const lotusGeo = new THREE.ConeGeometry(0.42, 0.28, 7);
      lotusGeo.rotateX(Math.PI);
      const lotusMesh = new THREE.InstancedMesh(lotusGeo, basicMat(0xffffff, { toneMapped: false }), LOTUS_COUNT);
      lotusMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const lotusItems = [];
      for (let i = 0; i < LOTUS_COUNT; i++) {
        lotusItems.push({
          x: randRange(-31, 31),
          zOff: randRange(-3.1, 3.1),
          spd: randRange(0.45, 0.95),
          phase: rand() * Math.PI * 2,
          sc: randRange(0.85, 1.32)
        });
        tmpColor.setHex(i % 3 === 0 ? 0xff7aa2 : (i % 3 === 1 ? 0xffd25c : 0xffb3c6));
        lotusMesh.setColorAt(i, tmpColor);
      }
      if (lotusMesh.instanceColor) lotusMesh.instanceColor.needsUpdate = true;
      lotusMesh.visible = false;
      islandRoot.add(lotusMesh);

      // Floating Sky Lanterns (đèn trời - Night Mode)
      const skyLanternMesh = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.36, 0.26, 0.65, 6),
        basicMat(0xffbd59, { op: 0.88, toneMapped: false }),
        SKY_LANTERN_COUNT
      );
      skyLanternMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const skyLanterns = [];
      for (let i = 0; i < SKY_LANTERN_COUNT; i++) {
        skyLanterns.push({
          x: randRange(-26, 26),
          y: randRange(6, 46),
          z: randRange(-26, 26),
          spd: randRange(0.9, 1.85),
          phase: rand() * Math.PI * 2
        });
      }
      skyLanternMesh.visible = false;
      scene.add(skyLanternMesh);

      // =========================================================================
      // 12. SKY BACKDROP (WHITE UNCLIPPED CLOUDS, SUN, MOON, STARS & SWALLOWS)
      // =========================================================================
      const daySkyGroup = new THREE.Group();
      skyBackdropGroup.add(daySkyGroup);

      const springSun = new THREE.Group();
      springSun.add(new THREE.Mesh(new THREE.IcosahedronGeometry(12.5, 1), basicMat(0xfff4ad, { toneMapped: false })));
      springSun.add(makeGlowSprite(0xffd86b, 64, 0.65));
      springSun.position.set(178, -82, -245);
      daySkyGroup.add(springSun);

      const springClouds = [];
      function createLowPolyCloud(ang, rad, y, sc, spd) {
        const g = new THREE.Group();
        const cm = basicMat(0xffffff, { op: 0.86, toneMapped: false, depthWrite: false });
        [[0, 0, 0, 2.6], [-2.1, -0.4, 0.2, 1.75], [2.2, -0.35, -0.1, 1.9], [0.6, 1.1, 0, 1.6]].forEach(([cx, cy, cz, cr]) => {
          const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(cr, 1), cm);
          puff.scale.set(1.25, 0.72, 0.9);
          puff.position.set(cx, cy, cz);
          g.add(puff);
        });
        g.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
        g.scale.setScalar(sc);
        g.lookAt(0, y, 0);
        daySkyGroup.add(g);
        springClouds.push({ group: g, ang, rad, spd, baseY: y, phase: rand() * Math.PI * 2 });
      }
      createLowPolyCloud(-2.4, 315, -90, 3.6, 0.011);
      createLowPolyCloud(-1.2, 340, -82, 4.1, 0.008);
      createLowPolyCloud(-0.2, 305, -104, 3.3, 0.013);
      createLowPolyCloud(1.3, 330, -86, 3.8, 0.01);
      createLowPolyCloud(2.7, 350, -80, 4.3, 0.007);

      const nightSkyGroup = new THREE.Group();
      skyBackdropGroup.add(nightSkyGroup);

      const tetMoon = new THREE.Group();
      tetMoon.add(new THREE.Mesh(new THREE.IcosahedronGeometry(11.5, 1), basicMat(0xfff4d4, { toneMapped: false })));
      tetMoon.add(makeGlowSprite(0xffd27a, 56, 0.56));
      tetMoon.position.set(-178, -82, -245);
      nightSkyGroup.add(tetMoon);

      const skyStarMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), basicMat(0xffffff, { toneMapped: false }), SKY_STAR_COUNT);
      const skyStars = [];
      for (let i = 0; i < SKY_STAR_COUNT; i++) {
        const th = rand() * Math.PI * 2;
        const ph = randRange(0.2, Math.PI * 0.72);
        const r = randRange(335, 430);
        const sz = randRange(0.65, 1.45);
        skyStars.push({
          x: r * Math.sin(ph) * Math.cos(th), y: r * Math.cos(ph), z: r * Math.sin(ph) * Math.sin(th),
          size: sz, phase: rand() * Math.PI * 2, speed: randRange(1.2, 3.1)
        });
        tmpColor.setHex(rand() > 0.65 ? 0xffe8a3 : 0xdbeafe);
        skyStarMesh.setColorAt(i, tmpColor);
      }
      if (skyStarMesh.instanceColor) skyStarMesh.instanceColor.needsUpdate = true;
      nightSkyGroup.add(skyStarMesh);

      // Animated Flock of Spring Swallows (Đàn chim én - Day Mode)
      const swallows = [];
      for (let i = 0; i < 12; i++) {
        const sg = new THREE.Group();
        const body = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.96, 5), basicMat(0x1b263b));
        body.rotation.x = Math.PI / 2;
        const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.05, 0.36), basicMat(0x1b263b));
        wingL.geometry.translate(-0.5, 0, 0);
        const wingR = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.05, 0.36), basicMat(0x1b263b));
        wingR.geometry.translate(0.5, 0, 0);
        sg.add(body, wingL, wingR);
        scene.add(sg);
        swallows.push({
          group: sg, wingL, wingR,
          ang: rand() * Math.PI * 2, rad: randRange(18, 38),
          baseY: randRange(16, 30), spd: randRange(0.28, 0.52),
          phase: rand() * Math.PI * 2, boost: 0
        });
      }

      // Falling 5-Petal Golden Mai & Pink Đào Blossom Petals
      let petalMode = 1;
      const petalMesh = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(0.42, 0.42),
        new THREE.MeshBasicMaterial({ map: petalTex, color: 0xffffff, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false }),
        PETAL_COUNT
      );
      petalMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const petals = [];
      for (let i = 0; i < PETAL_COUNT; i++) {
        petals.push({
          x: randRange(-38, 38), y: randRange(-2, 40), z: randRange(-38, 38),
          vy: randRange(1.25, 2.75), drift: randRange(0.6, 1.5),
          phase: rand() * Math.PI * 2, sc: randRange(0.68, 1.45)
        });
        tmpColor.setHex(i % 2 === 0 ? 0xffdf4d : (i % 3 === 0 ? 0xffb3c6 : 0xffe56b));
        petalMesh.setColorAt(i, tmpColor);
      }
      if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;
      scene.add(petalMesh);

      // =========================================================================
      // 13. PRE-START LOTUS CORE, DONG SON RINGS, SKY BEAM, COMETS & FIREWORKS
      // =========================================================================
      const coreGroup = new THREE.Group();
      coreGroup.position.set(0, 11.5, 0);
      const lotusCore = new THREE.Mesh(new THREE.OctahedronGeometry(1.7, 0), basicMat(0xffe066, { toneMapped: false }));
      const coreHalo = makeGlowSprite(0xffbe0b, 14, 0.78);
      const dsRingMat1 = new THREE.MeshBasicMaterial({ map: dongSonTex, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      const dsRingMat2 = new THREE.MeshBasicMaterial({ map: dongSonTex, transparent: true, opacity: 0.56, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      const coreRing1 = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 10.5), dsRingMat1);
      coreRing1.rotation.x = Math.PI / 2;
      const coreRing2 = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 14.5), dsRingMat2);
      coreRing2.rotation.set(Math.PI / 3, 0, 0.4);
      coreGroup.add(lotusCore, coreHalo, coreRing1, coreRing2);
      scene.add(coreGroup);

      // Celestial Golden Sky Beam (Act 1 awakening)
      const beamMat = new THREE.MeshBasicMaterial({ color: 0xffdf7a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
      const skyBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 4.2, 85, 12, 1, true), beamMat);
      skyBeam.position.set(0, 38, 0);
      skyBeam.visible = false;
      scene.add(skyBeam);

      // Ground Expanding Dong Son Rune Rings (Act 1)
      const gRuneMat1 = new THREE.MeshBasicMaterial({ map: dongSonTex, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      const gRuneMat2 = new THREE.MeshBasicMaterial({ color: 0xffb3c6, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      const groundRune1 = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), gRuneMat1);
      groundRune1.rotation.x = -Math.PI / 2; groundRune1.position.y = 0.38;
      const groundRune2 = new THREE.Mesh(new THREE.RingGeometry(4.0, 5.2, 36), gRuneMat2);
      groundRune2.rotation.x = -Math.PI / 2; groundRune2.position.y = 0.32;
      scene.add(groundRune1, groundRune2);

      // 3 Luminous Spring Comets (Act 3 blooming Mai & Đào)
      const comets = [
        { col: 0xffd700, phase: 0.0, mesh: null },
        { col: 0xff758f, phase: 2.1, mesh: null },
        { col: 0x34d399, phase: 4.2, mesh: null }
      ].map((c) => {
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), basicMat(c.col, { toneMapped: false })));
        g.add(makeGlowSprite(c.col, 6.2, 0.92));
        g.visible = false;
        scene.add(g);
        return { ...c, group: g };
      });
      const cometTrailMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.24, 0), basicMat(0xffffff, { toneMapped: false }), COMET_TRAIL_COUNT);
      cometTrailMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const cometTrails = Array.from({ length: COMET_TRAIL_COUNT }, () => ({ active: false, x: 0, y: 0, z: 0, life: 0, maxLife: 0.75 }));
      for (let i = 0; i < COMET_TRAIL_COUNT; i++) {
        tmpDummy.scale.set(0.0001, 0.0001, 0.0001); tmpDummy.updateMatrix(); cometTrailMesh.setMatrixAt(i, tmpDummy.matrix);
        cometTrailMesh.setColorAt(i, tmpColor.setHex(0xffd700));
      }
      scene.add(cometTrailMesh);

      // Grand Giao Thừa Fireworks Engine (880 instanced sparks on desktop!)
      const fwMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.28, 0), basicMat(0xffffff, { toneMapped: false }), FW_COUNT);
      fwMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for (let i = 0; i < FW_COUNT; i++) {
        tmpDummy.scale.set(0.0001, 0.0001, 0.0001);
        tmpDummy.updateMatrix();
        fwMesh.setMatrixAt(i, tmpDummy.matrix);
        fwMesh.setColorAt(i, tmpColor.setHex(0xffd700));
      }
      fwMesh.instanceMatrix.needsUpdate = true;
      if (fwMesh.instanceColor) fwMesh.instanceColor.needsUpdate = true;
      scene.add(fwMesh);
      const fwPool = Array.from({ length: FW_COUNT }, () => ({
        active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1.5, size: 1, grav: 3.4, drag: 0.25
      }));
      let fwCursor = 0;

      function triggerFlash(op = 0.26, dur = 160) {
        if (!flashLayer) return;
        flashLayer.style.opacity = String(op);
        trackTimeout(() => { if (flashLayer) flashLayer.style.opacity = '0'; }, dur);
      }

      function spawnFireworkBurst(x, y, z, colors, count = 48, style = 'chrys') {
        const isWillow = style === 'willow';
        for (let i = 0; i < count; i++) {
          const p = fwPool[fwCursor];
          fwCursor = (fwCursor + 1) % FW_COUNT;
          const th = rand() * Math.PI * 2;
          const ph = Math.acos(2 * rand() - 1);
          const spd = isWillow ? randRange(7.5, 13.5) : randRange(6.5, 16.5);
          p.active = true;
          p.x = x; p.y = y; p.z = z;
          p.vx = Math.sin(ph) * Math.cos(th) * spd;
          p.vy = Math.cos(ph) * spd + (isWillow ? 1.8 : 0.9);
          p.vz = Math.sin(ph) * Math.sin(th) * spd;
          p.life = 0;
          p.maxLife = isWillow ? randRange(1.6, 2.35) : randRange(1.15, 1.75);
          p.size = isWillow ? randRange(0.95, 1.45) : randRange(0.9, 1.6);
          p.grav = isWillow ? 5.8 : 3.6;
          p.drag = isWillow ? 0.42 : 0.25;
          tmpColor.setHex(colors[i % colors.length]);
          fwMesh.setColorAt(fwCursor === 0 ? FW_COUNT - 1 : fwCursor - 1, tmpColor);
        }
        if (fwMesh.instanceColor) fwMesh.instanceColor.needsUpdate = true;
        camShakePower = Math.min(0.65, camShakePower + 0.14);
      }

      const FINALE_PALETTES = [
        [0xffd700, 0xfff3a1, 0xff9f1c],
        [0xff3b5c, 0xffb3c6, 0xffffff],
        [0x06d6a0, 0x9ef01a, 0xfff3b0],
        [0xffd24c, 0xef233c, 0xff758f],
        [0x60a5fa, 0xffe066, 0xffffff]
      ];
      // 24 Choreographed 10s Giao Thừa Symphony Bursts (12.5s - 22.5s)!
      const FINALE_CUES = [
        { t: 0.0, x: 0, y: 31, z: -8, n: 64, s: 'chrys' },
        { t: 0.45, x: -16, y: 27, z: -12, n: 48, s: 'willow' },
        { t: 0.9, x: 16, y: 28, z: -10, n: 48, s: 'chrys' },
        { t: 1.4, x: -8, y: 34, z: -14, n: 56, s: 'willow' },
        { t: 1.85, x: 10, y: 33, z: -12, n: 52, s: 'chrys' },
        { t: 2.35, x: 0, y: 37, z: -6, n: 68, s: 'willow' },
        { t: 2.85, x: -20, y: 25, z: -6, n: 44, s: 'chrys' },
        { t: 3.3, x: 20, y: 26, z: -5, n: 44, s: 'chrys' },
        { t: 3.75, x: -11, y: 31, z: 4, n: 48, s: 'willow' },
        { t: 4.2, x: 11, y: 30, z: 5, n: 48, s: 'chrys' },
        { t: 4.65, x: 0, y: 29, z: -16, n: 56, s: 'chrys' },
        { t: 5.15, x: -15, y: 35, z: -10, n: 52, s: 'willow' },
        { t: 5.6, x: 15, y: 35, z: -8, n: 52, s: 'willow' },
        { t: 6.05, x: -5, y: 38, z: -4, n: 60, s: 'chrys' },
        { t: 6.5, x: 6, y: 36, z: -12, n: 56, s: 'chrys' },
        { t: 6.95, x: -22, y: 28, z: -14, n: 48, s: 'willow' },
        { t: 7.4, x: 22, y: 29, z: -14, n: 48, s: 'willow' },
        { t: 7.85, x: 0, y: 32, z: -2, n: 64, s: 'chrys' },
        { t: 8.25, x: -12, y: 34, z: -8, n: 54, s: 'chrys' },
        { t: 8.6, x: 12, y: 34, z: -8, n: 54, s: 'chrys' },
        { t: 8.95, x: -18, y: 30, z: -4, n: 52, s: 'willow' },
        { t: 9.25, x: 18, y: 30, z: -4, n: 52, s: 'willow' },
        { t: 9.55, x: 0, y: 40, z: -10, n: 80, s: 'willow' },
        { t: 9.85, x: 0, y: 33, z: -4, n: 84, s: 'chrys' }
      ];

      // =========================================================================
      // 14. THEME, CAMERA FRAMING (75%-85% FILL) & CONTROLS
      // =========================================================================
      function applyTheme(dark) {
        isDarkMode = !!dark;
        riverUniforms.uIsDark.value = isDarkMode ? 1.0 : 0.0;
        vnFlagUniforms.uBright.value = isDarkMode ? 0.92 : 1.0;

        maiFlowerMat.color.setHex(isDarkMode ? 0xdec47c : 0xffffff);
        daoFlowerMat.color.setHex(isDarkMode ? 0xdfb2c2 : 0xffffff);
        shopWinMat.color.setHex(isDarkMode ? 0xffcb6b : 0x3b281a);
        for (let i = 0; i < houseGlowMats.length; i++) {
          houseGlowMats[i].color.setHex(isDarkMode ? 0xffc864 : 0x4b3120);
        }
        for (let i = 0; i < lanternHalos.length; i++) lanternHalos[i].visible = isDarkMode;

        if (isDarkMode) {
          hemiLight.color.setHex(0x6b7fd7);
          hemiLight.groundColor.setHex(0x1e2038);
          hemiLight.intensity = 0.72;
          sunLight.color.setHex(0xffe0a3);
          sunLight.intensity = 0.52;
          plazaLight.intensity = 1.6;
          hearthLight.intensity = 1.9;
          riverLight.intensity = 1.45;
          daySkyGroup.visible = false;
          nightSkyGroup.visible = true;
          lotusMesh.visible = isBuilding && buildTime >= 10.2;
          skyLanternMesh.visible = isBuilding && buildTime >= 10.5;
          for (let i = 0; i < swallows.length; i++) swallows[i].group.visible = false;
        } else {
          hemiLight.color.setHex(0xdff0ff);
          hemiLight.groundColor.setHex(0x6f8e56);
          hemiLight.intensity = 0.96;
          sunLight.color.setHex(0xfff1d2);
          sunLight.intensity = 1.42;
          plazaLight.intensity = 0;
          hearthLight.intensity = 0.35;
          riverLight.intensity = 0;
          daySkyGroup.visible = true;
          nightSkyGroup.visible = false;
          lotusMesh.visible = false;
          skyLanternMesh.visible = false;
          for (let i = 0; i < swallows.length; i++) swallows[i].group.visible = true;
        }
        if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
      }

      // Resting target balances the y=32 flagpole finial with the Hero Boat & South Flower Village
      const targetCenter = new THREE.Vector3(0, 9.2, 1.5);
      function getOptimalCamRadius() {
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        const aspect = w / h;
        const vFovHalf = (FOV_DEG * 0.5) * (Math.PI / 180);
        const tanV = Math.tan(vFovHalf);
        const tanH = tanV * aspect;
        // Sized so diameter 72 island & y=32 flagpole fill ~75%-84% cleanly without clipping
        const halfHeight = aspect < 0.85 ? 29.0 : 30.2;
        const halfWidth = aspect < 0.85 ? 40.0 : 41.0;
        return clamp(Math.max(halfHeight / tanV, halfWidth / tanH), 30, 265);
      }

      let camTheta = 0.28;
      let camPhi = 1.15;
      let targetPhi = 1.15;
      let baseFitRadius = getOptimalCamRadius();
      let camRadius = baseFitRadius;
      let targetRadius = baseFitRadius;
      let thetaVel = 0;
      let camShakePower = 0;
      let cinematicActive = false;

      function syncViewportSize() {
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        const newFit = getOptimalCamRadius();
        const zoomRatio = targetRadius / Math.max(1, baseFitRadius);
        baseFitRadius = newFit;
        targetRadius = clamp(baseFitRadius * zoomRatio, 30, 265);
      }
      syncViewportSize();
      camRadius = targetRadius;
      addTrackedListener(window, 'resize', syncViewportSize);
      addTrackedListener(window, 'orientationchange', () => trackTimeout(syncViewportSize, 120));

      // Orbit & Pinch-Zoom Controls (interrupts cinematic crane immediately)
      const activePointers = new Map();
      let isDragging = false, lastX = 0, lastY = 0, lastPinchDist = 0, lastTapTime = 0;
      let hintDismissed = false;
      function dismissHint() {
        if (!hintDismissed) {
          hintDismissed = true;
          uiPatch({ dismissHint: true });
        }
      }
      function triggerCelebrationBurst() {
        if (isDarkMode) {
          spawnFireworkBurst(randRange(-14, 14), randRange(25, 36), randRange(-12, 8), FINALE_PALETTES[Math.floor(rand() * FINALE_PALETTES.length)], 58, rand() > 0.4 ? 'chrys' : 'willow');
          triggerFlash(0.18, 120);
        } else {
          for (let i = 0; i < Math.min(48, PETAL_COUNT); i++) {
            const p = petals[Math.floor(rand() * PETAL_COUNT)];
            p.x = randRange(-14, 14); p.y = randRange(12, 26); p.z = randRange(-10, 12);
          }
          for (let i = 0; i < swallows.length; i++) swallows[i].boost = 1.0;
        }
      }

      addTrackedListener(renderer.domElement, 'pointerdown', (e) => {
        if (!hasStarted) return;
        dismissHint();
        cinematicActive = false;
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activePointers.size === 1) {
          isDragging = true; lastX = e.clientX; lastY = e.clientY;
        } else if (activePointers.size === 2) {
          isDragging = false;
          const pts = Array.from(activePointers.values());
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
          if (lastPinchDist > 0) targetRadius = clamp(targetRadius - (d - lastPinchDist) * 0.24, 24, 245);
          lastPinchDist = d;
          return;
        }
        if (!isDragging) return;
        const dx = e.clientX - lastX, dy = e.clientY - lastY;
        lastX = e.clientX; lastY = e.clientY;
        camTheta -= dx * 0.0068;
        thetaVel = -dx * 0.0011;
        targetPhi = clamp(targetPhi - dy * 0.0054, 0.34, 1.48);
      });
      function onPointerUp(e) {
        if (!activePointers.has(e.pointerId)) return;
        activePointers.delete(e.pointerId);
        if (activePointers.size === 0) {
          isDragging = false;
          const now = performance.now();
          if (now - lastTapTime < 280 && hasStarted) triggerCelebrationBurst();
          lastTapTime = now;
        }
      }
      addTrackedListener(renderer.domElement, 'pointerup', onPointerUp);
      addTrackedListener(renderer.domElement, 'pointercancel', onPointerUp);
      addTrackedListener(renderer.domElement, 'wheel', (e) => {
        if (!hasStarted) return;
        dismissHint(); cinematicActive = false;
        targetRadius = clamp(targetRadius + e.deltaY * 0.068, 24, 245);
      }, { passive: true });

      // =========================================================================
      // 15. 6-ACT CINEMATIC STATE MACHINE & RENDER LOOP (ZERO PER-FRAME ALLOCS)
      // =========================================================================
      let hasStarted = false;
      let isBuilding = false;
      let buildTime = 0;
      let allAsmSettled = false;
      let boatSigShown = false;
      let finaleCueIdx = 0;
      let finaleReplayOffset = null;
      let finaleHasPlayedInNight = false;
      let autoFireworkTimer = 0;
      let shadowsFrozen = false;
      let cometCursor = 0;

      let isPageHidden = false;
      addTrackedListener(document, 'visibilitychange', () => {
        isPageHidden = document.hidden;
        if (!isPageHidden && !disposed) {
          lastTime = performance.now();
          if (!rafId) rafId = requestAnimationFrame(animate);
        }
      });

      function resetSceneForBuild() {
        isBuilding = false;
        buildTime = 0;
        allAsmSettled = false;
        boatSigShown = false;
        finaleCueIdx = 0;
        finaleReplayOffset = null;
        finaleHasPlayedInNight = false;
        autoFireworkTimer = 0;
        shadowsFrozen = false;
        if (renderer.shadowMap.enabled) {
          renderer.shadowMap.autoUpdate = true;
          renderer.shadowMap.needsUpdate = true;
        }
        flagMesh.visible = false;
        flagMesh.scale.set(0.02, 1, 1);
        flagMesh.position.y = 12.0;
        if (heroBoatObj.sigWrap) heroBoatObj.sigWrap.visible = false;
        lotusMesh.visible = false;
        skyLanternMesh.visible = false;
        coreGroup.visible = true;
        coreGroup.scale.setScalar(1);
        skyBeam.visible = false;
        beamMat.opacity = 0;
        groundRune1.visible = false; groundRune2.visible = false;
        gRuneMat1.opacity = 0; gRuneMat2.opacity = 0;
        for (let i = 0; i < comets.length; i++) comets[i].group.visible = false;
        for (let i = 0; i < cometTrails.length; i++) cometTrails[i].active = false;
        cometTrailMesh.visible = false;

        for (let i = 0; i < asmGroups.length; i++) {
          const item = asmGroups[i];
          item.settled = false;
          item.obj.visible = false;
          item.obj.scale.set(1, 1, 1);
          item.obj.rotation.y = item.origRy ?? item.obj.rotation.y;
          if (item.origRy === undefined) item.origRy = item.obj.rotation.y;
        }
        for (let b = 0; b < instAsmBatches.length; b++) {
          const batch = instAsmBatches[b];
          batch.allSettled = false;
          for (let i = 0; i < batch.items.length; i++) {
            batch.items[i].settled = false;
            tmpDummy.scale.set(0.0001, 0.0001, 0.0001);
            tmpDummy.updateMatrix();
            batch.mesh.setMatrixAt(i, tmpDummy.matrix);
          }
          batch.mesh.instanceMatrix.needsUpdate = true;
        }
        for (let i = 0; i < lanternPositions.length; i++) {
          tmpDummy.scale.set(0.0001, 0.0001, 0.0001);
          tmpDummy.updateMatrix();
          lanternBulbs.setMatrixAt(i, tmpDummy.matrix);
          lanternHalos[i].visible = false;
        }
        lanternBulbs.instanceMatrix.needsUpdate = true;
        applyTheme(isDarkMode);
      }

      function playIntroAndBuild() {
        resetSceneForBuild();
        isBuilding = true;
        buildTime = 0;
        cinematicActive = true;
        camTheta = -0.68;
        camPhi = 1.24;
        targetPhi = 1.24;
        targetRadius = clamp(baseFitRadius * 0.72, 32, 220);
        triggerFlash(0.32, 220);

        uiPatch({ showBrand: false, showCountdown: false, showHint: false, introState: 'show' });
        trackTimeout(() => uiPatch({ introState: 'exit' }), 2600);
        trackTimeout(() => {
          uiPatch({ showBrand: true, showCountdown: true, showHint: true });
        }, 3600);
      }

      function triggerStart(withMusic) {
        if (hasStarted) return;
        hasStarted = true;
        if (withMusic) { userMuted = false; startMusic(); }
        else userMuted = true;
        playIntroAndBuild();
      }

      let lastTime = performance.now();
      let elapsed = 0;
      function animate(now) {
        if (disposed || isPageHidden) { rafId = 0; return; }
        rafId = requestAnimationFrame(animate);

        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
        lastTime = now;
        elapsed += dt;
        const time = elapsed;

        if (isBuilding) buildTime += dt * (buildTime < BUILD_DONE_AT ? BUILD_SPEED_SCALE : 1.0);
        riverUniforms.uTime.value = time;
        vnFlagUniforms.uTime.value = time;

        // Cinematic 6-Act Camera Crane Sweep -> tight 75%-85% panoramic orbit
        if (cinematicActive && isBuilding) {
          const p = clamp(buildTime / BUILD_DONE_AT, 0, 1);
          const ep = easeInOutCubic(p);
          if (p < 0.38) {
            // Act 1-2: sweeping closer around south riverfront & village gate
            camTheta = lerp(-0.68, 0.14, easeInOutCubic(p / 0.38));
            targetPhi = lerp(1.24, 1.12, p / 0.38);
            targetRadius = clamp(baseFitRadius * lerp(0.72, 0.88, p / 0.38), 32, 265);
          } else if (p < 0.72) {
            // Act 3-4: glides past "Thanh Tiền" Hero Flower Boat & Mai bloom toward towering Flagpole
            const sp = (p - 0.38) / 0.34;
            camTheta = lerp(0.14, 0.56, easeInOutCubic(sp));
            targetPhi = lerp(1.12, 1.05, sp);
            targetRadius = clamp(baseFitRadius * lerp(0.88, 0.82, Math.sin(sp * Math.PI)), 30, 265);
          } else {
            // Act 5: pulls smoothly into resting commanding panoramic frame
            const sp = (p - 0.72) / 0.28;
            camTheta = lerp(0.56, 0.28, easeOutCubic(sp));
            targetPhi = lerp(1.05, 1.08, sp);
            targetRadius = clamp(baseFitRadius * lerp(0.86, 1.0, sp), 30, 265);
          }
          if (p >= 1) cinematicActive = false;
        } else if (!isDragging) {
          camTheta += (hasStarted ? 0.085 : 0.06) * dt + thetaVel;
          thetaVel *= Math.pow(0.04, dt);
        }
        camPhi += (targetPhi - camPhi) * Math.min(1, dt * 5.8);
        camRadius += (targetRadius - camRadius) * Math.min(1, dt * 5.0);

        let sx = 0, sy = 0;
        if (camShakePower > 0.002) {
          sx = (Math.random() - 0.5) * camShakePower;
          sy = (Math.random() - 0.5) * camShakePower;
          camShakePower *= Math.pow(0.03, dt);
        }
        camera.position.set(
          targetCenter.x + camRadius * Math.sin(camPhi) * Math.sin(camTheta) + sx,
          targetCenter.y + camRadius * Math.cos(camPhi) + sy,
          targetCenter.z + camRadius * Math.sin(camPhi) * Math.cos(camTheta)
        );
        camera.lookAt(targetCenter);
        skyBackdropGroup.position.copy(camera.position);

        // Pre-Start Hovering Lotus Core & Act 1 Dong Son Rings / Sky Beam
        if (!isBuilding) {
          coreGroup.visible = true;
          coreGroup.position.y = 11.5 + Math.sin(time * 2.1) * 0.9;
          lotusCore.rotation.y += 1.2 * dt;
          coreRing1.rotation.z += 0.48 * dt;
          coreRing2.rotation.z -= 0.36 * dt;
        } else {
          if (buildTime < 1.2) {
            const p = buildTime / 1.2;
            coreGroup.visible = true;
            coreGroup.scale.setScalar(1 + p * 0.9);
            coreGroup.position.y = lerp(11.5, 0.8, easeInOutCubic(p));
            coreRing1.rotation.z += 2.6 * dt;
          } else {
            coreGroup.visible = false;
          }
          // Sky Beam (0.2s - 3.0s)
          if (buildTime < 3.0) {
            skyBeam.visible = true;
            beamMat.opacity = Math.sin(clamp(buildTime / 3.0, 0, 1) * Math.PI) * 0.62;
            skyBeam.rotation.y += 1.8 * dt;
          } else {
            skyBeam.visible = false;
          }
          // Expanding Ground Dong Son Rune Rings (0.3s - 4.2s)
          if (buildTime > 0.25 && buildTime < 4.5) {
            const rp = (buildTime - 0.25) / 4.25;
            groundRune1.visible = true; groundRune2.visible = true;
            groundRune1.scale.setScalar(0.8 + rp * 6.4);
            groundRune1.rotation.z += 0.55 * dt;
            gRuneMat1.opacity = (1 - rp) * 0.72;
            groundRune2.scale.setScalar(0.6 + rp * 7.8);
            gRuneMat2.opacity = (1 - rp) * 0.45;
          } else {
            groundRune1.visible = false; groundRune2.visible = false;
          }
        }

        // Act 1 - 5 Group & Instanced Assembly (strictly frozen once settled!)
        if (isBuilding && !allAsmSettled) {
          let pending = 0;
          for (let i = 0; i < asmGroups.length; i++) {
            const it = asmGroups[i];
            if (it.settled) continue;
            const p = (buildTime - it.delay) / it.duration;
            if (p <= 0) { it.obj.visible = false; pending++; continue; }
            it.obj.visible = true;
            if (p >= 1) {
              it.obj.position.y = it.baseY;
              it.obj.scale.set(1, 1, 1);
              it.obj.rotation.y = it.origRy;
              it.settled = true;
              continue;
            }
            pending++;
            const ep = easeOutCubic(p);
            const eb = easeOutBack(p);
            if (it.mode === 'spiralRise') {
              it.obj.position.y = it.baseY - (1 - ep) * 26.0;
              it.obj.rotation.y = it.origRy + (1 - ep) * 0.95;
            } else if (it.mode === 'rise') {
              it.obj.position.y = it.baseY - (1 - eb) * 8.5;
              it.obj.scale.setScalar(clamp(0.28 + 0.72 * ep, 0.01, 1.08));
            } else if (it.mode === 'growY') {
              it.obj.position.y = it.baseY;
              it.obj.scale.set(clamp(0.22 + 0.78 * ep, 0.01, 1), clamp(eb, 0.01, 1.06), clamp(0.22 + 0.78 * ep, 0.01, 1));
            } else {
              it.obj.position.y = it.baseY;
              it.obj.scale.setScalar(clamp(eb, 0.01, 1.12));
            }
          }

          for (let b = 0; b < instAsmBatches.length; b++) {
            const batch = instAsmBatches[b];
            if (batch.allSettled) continue;
            let bPending = 0;
            let dirty = false;
            const items = batch.items;
            for (let i = 0; i < items.length; i++) {
              const it = items[i];
              if (it.settled) continue;
              const p = (buildTime - it.delay) / it.dur;
              if (p <= 0) { bPending++; continue; }
              dirty = true;
              if (p >= 1) {
                tmpDummy.position.set(it.x, it.y, it.z);
                tmpDummy.rotation.set(it.rx, it.ry, it.rz);
                tmpDummy.scale.set(it.sx, it.sy, it.sz);
                tmpDummy.updateMatrix();
                batch.mesh.setMatrixAt(i, tmpDummy.matrix);
                it.settled = true;
                continue;
              }
              bPending++;
              const eb = clamp(easeOutBack(p), 0.01, 1.18);
              tmpDummy.position.set(it.x, it.y - (1 - easeOutCubic(p)) * 1.4, it.z);
              tmpDummy.rotation.set(it.rx, it.ry, it.rz);
              tmpDummy.scale.set(it.sx * eb, it.sy * eb, it.sz * eb);
              tmpDummy.updateMatrix();
              batch.mesh.setMatrixAt(i, tmpDummy.matrix);
            }
            if (dirty) batch.mesh.instanceMatrix.needsUpdate = true;
            if (bPending === 0) batch.allSettled = true;
            else pending += bPending;
          }

          if (pending === 0 && buildTime >= BUILD_DONE_AT) {
            allAsmSettled = true;
            if (!isMobile && !shadowsFrozen && renderer.shadowMap.enabled) {
              renderer.shadowMap.needsUpdate = true;
              renderer.shadowMap.autoUpdate = false;
              shadowsFrozen = true;
            }
          }
        }

        // Act 3: 3 Luminous Spring Comets spiraling upward around Mai & Đào!
        if (isBuilding && buildTime > 4.4 && buildTime < 9.8) {
          cometTrailMesh.visible = true;
          const cp = (buildTime - 4.4) / 5.4;
          for (let c = 0; c < comets.length; c++) {
            const cm = comets[c];
            cm.group.visible = true;
            const ang = cp * Math.PI * 5.2 + cm.phase;
            const rad = lerp(16.5, 4.2, Math.sin(cp * Math.PI * 0.85));
            const cy = lerp(1.5, 22.5, easeInOutCubic(cp));
            const cx = Math.cos(ang) * rad - 2.2;
            const cz = Math.sin(ang) * rad - 2.0;
            cm.group.position.set(cx, cy, cz);

            const tr = cometTrails[cometCursor];
            cometCursor = (cometCursor + 1) % COMET_TRAIL_COUNT;
            tr.active = true; tr.x = cx; tr.y = cy; tr.z = cz; tr.life = 0;
            tmpColor.setHex(cm.col);
            cometTrailMesh.setColorAt(cometCursor === 0 ? COMET_TRAIL_COUNT - 1 : cometCursor - 1, tmpColor);
          }
          if (cometTrailMesh.instanceColor) cometTrailMesh.instanceColor.needsUpdate = true;
        } else {
          for (let c = 0; c < comets.length; c++) comets[c].group.visible = false;
        }
        let trDirty = false;
        for (let i = 0; i < COMET_TRAIL_COUNT; i++) {
          const tr = cometTrails[i];
          if (!tr.active) continue;
          tr.life += dt; trDirty = true;
          if (tr.life >= tr.maxLife) {
            tr.active = false;
            tmpDummy.scale.set(0.0001, 0.0001, 0.0001);
          } else {
            const f = 1 - tr.life / tr.maxLife;
            tmpDummy.position.set(tr.x, tr.y, tr.z);
            tmpDummy.scale.setScalar(f * 1.15);
          }
          tmpDummy.updateMatrix();
          cometTrailMesh.setMatrixAt(i, tmpDummy.matrix);
        }
        if (trDirty) cometTrailMesh.instanceMatrix.needsUpdate = true;

        // Act 4: Hoisting the Standard Flag of Vietnam to y = 32!
        if (isBuilding && buildTime >= 8.3) {
          flagMesh.visible = true;
          const hp = clamp((buildTime - 8.3) / 2.2, 0, 1);
          const eh = easeOutCubic(hp);
          flagMesh.position.y = lerp(12.0, 28.2, eh);
          flagMesh.scale.set(clamp(0.18 + eh * 0.82, 0.1, 1), 1, 1);
        }

        // Reveal sleek "Thanh Tiền" boat nameplate cleanly AFTER boat settles (no distortion!)
        if (!boatSigShown && isBuilding && buildTime >= 6.4 && heroBoatObj.sigWrap) {
          heroBoatObj.sigWrap.visible = true;
          boatSigShown = true;
        }

        // Act 2 -> Forever: Hoi An Lantern Strings Ignite Sequentially & Gently Sway
        if (isBuilding && buildTime > 4.0) {
          for (let i = 0; i < lanternPositions.length; i++) {
            const lp = lanternPositions[i];
            const lpAge = (buildTime - lp.delay) / 0.65;
            if (lpAge <= 0) continue;
            const sc = clamp(easeOutBack(Math.min(1, lpAge)), 0.01, 1.05);
            const sway = Math.sin(time * 2.1 + lp.phase) * 0.12;
            tmpDummy.position.set(lp.x + sway, lp.y, lp.z);
            tmpDummy.rotation.set(0, 0, sway * 1.2);
            tmpDummy.scale.set(0.95 * sc, 1.24 * sc, 0.95 * sc);
            tmpDummy.updateMatrix();
            lanternBulbs.setMatrixAt(i, tmpDummy.matrix);
            lanternHalos[i].visible = isDarkMode && lpAge > 0.25;
            lanternHalos[i].position.set(lp.x + sway, lp.y, lp.z);
          }
          lanternBulbs.instanceMatrix.needsUpdate = true;
        }

        // Act 5 Life Animations: Boats, Steam, Lion Dance, Drum, Cây Nêu Charms & Firecrackers
        if (isBuilding && buildTime > 5.0) {
          heroBoat.position.y = 0.06 + Math.sin(time * 1.9) * 0.09;
          heroBoat.rotation.z = Math.sin(time * 1.35) * 0.025;
          for (let i = 0; i < driftBoats.length; i++) {
            const db = driftBoats[i];
            const bx = db.baseX + Math.sin(time * db.spd + db.phase) * db.range * db.dir;
            db.group.position.set(bx, 0.04 + Math.sin(time * 2.1 + db.phase) * 0.06, riverZ(bx));
            db.group.rotation.y = Math.cos(time * db.spd + db.phase) > 0 ? 0.06 : Math.PI - 0.06;
          }
        }

        if (isBuilding && buildTime > 9.8) {
          // Hearth flicker
          const fl = 0.8 + Math.sin(time * 16.0) * 0.2;
          fireCore.scale.set(fl, 0.9 + Math.cos(time * 19.0) * 0.26, fl);
          hearthLight.intensity = isDarkMode ? (1.85 + Math.sin(time * 13.0) * 0.45) : 0.35;

          // Lion Dance rhythmic bobbing, blinking eyes, bouncing brows & swaying tail
          const hop = Math.abs(Math.sin(time * 4.4)) * 0.34;
          lionHead.position.y = 1.55 + hop;
          lionHead.rotation.y = Math.sin(time * 2.2) * 0.38;
          lionHead.rotation.x = Math.cos(time * 4.4) * 0.14;
          const blink = (time % 3.6) > 3.44 ? 0.12 : 1.0;
          for (let e = 0; e < 2; e++) {
            lionEyes[e].scale.y = blink;
            lionBrows[e].position.y = 0.42 + Math.abs(Math.sin(time * 4.4)) * 0.08;
          }
          for (let s = 0; s < lionSegments.length; s++) {
            lionSegments[s].position.y = 1.02 + Math.sin(time * 4.4 - s * 0.6) * 0.2;
            lionSegments[s].position.x = Math.sin(time * 2.2 - s * 0.5) * 0.2;
          }
          lionTail.rotation.z = Math.sin(time * 4.4) * 0.45;
          drumCore.scale.setScalar(1 + Math.abs(Math.sin(time * 8.8)) * 0.06);
        }

        for (let i = 0; i < neuCharms.length; i++) {
          neuCharms[i].g.rotation.z = Math.sin(time * 2.0 + neuCharms[i].phase) * 0.18;
        }
        for (let i = 0; i < fcSway.length; i++) {
          fcSway[i].g.rotation.z = Math.sin(time * 2.3 + fcSway[i].phase) * 0.1;
        }

        // Steam puffs rising from Bánh Chưng hearth pot
        const stActive = isBuilding && buildTime > 9.8;
        for (let i = 0; i < STEAM_COUNT; i++) {
          const sp = steamPuffs[i];
          const t = (sp.phase + time * 0.34) % 1;
          if (!stActive) {
            tmpDummy.scale.set(0.0001, 0.0001, 0.0001);
          } else {
            tmpDummy.position.set(
              HOUSE_X - 4.4 + sp.xOff + Math.sin(time + i) * 0.28,
              1.65 + t * 3.8,
              HOUSE_Z + 5.4 + sp.zOff
            );
            tmpDummy.scale.setScalar((0.55 + t * 1.15) * (1 - t * 0.48));
          }
          tmpDummy.updateMatrix();
          steamMesh.setMatrixAt(i, tmpDummy.matrix);
        }
        steamMesh.instanceMatrix.needsUpdate = true;

        // Floating Mini Spring Islands
        for (let i = 0; i < miniIslands.length; i++) {
          const mi = miniIslands[i];
          mi.ang += mi.spd * dt;
          mi.group.position.set(Math.cos(mi.ang) * mi.r, mi.y + Math.sin(time * 1.2 + i) * 1.1, Math.sin(mi.ang) * mi.r);
          mi.group.rotation.y += 0.1 * dt;
        }

        // Night Mode: River Lotus Lanterns & Floating Sky Lanterns
        if (isDarkMode && isBuilding && buildTime > 10.2) {
          lotusMesh.visible = true;
          for (let i = 0; i < LOTUS_COUNT; i++) {
            const lt = lotusItems[i];
            lt.x += lt.spd * dt;
            if (lt.x > 31) lt.x = -31;
            tmpDummy.position.set(lt.x, 0.12 + Math.sin(time * 2.2 + lt.phase) * 0.05, riverZ(lt.x) + lt.zOff);
            tmpDummy.rotation.set(0, time * 0.4 + lt.phase, 0);
            tmpDummy.scale.setScalar(lt.sc);
            tmpDummy.updateMatrix();
            lotusMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          lotusMesh.instanceMatrix.needsUpdate = true;

          skyLanternMesh.visible = true;
          for (let i = 0; i < SKY_LANTERN_COUNT; i++) {
            const sl = skyLanterns[i];
            sl.y += sl.spd * dt;
            if (sl.y > 48) sl.y = 4;
            tmpDummy.position.set(sl.x + Math.sin(time * 0.65 + sl.phase) * 1.6, sl.y, sl.z + Math.cos(time * 0.55 + sl.phase) * 1.2);
            tmpDummy.rotation.set(0, sl.phase, Math.sin(time + sl.phase) * 0.08);
            tmpDummy.scale.setScalar(0.95);
            tmpDummy.updateMatrix();
            skyLanternMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          skyLanternMesh.instanceMatrix.needsUpdate = true;
        } else {
          lotusMesh.visible = false;
          skyLanternMesh.visible = false;
        }

        // Sky Props & Swallows (Day) / Twinkling Stars (Night)
        if (!isDarkMode) {
          springSun.rotation.y += 0.04 * dt;
          for (let i = 0; i < springClouds.length; i++) {
            const cl = springClouds[i];
            cl.ang += cl.spd * dt;
            const cy = cl.baseY + Math.sin(time * 0.3 + cl.phase) * 1.8;
            cl.group.position.set(Math.cos(cl.ang) * cl.rad, cy, Math.sin(cl.ang) * cl.rad);
            cl.group.lookAt(0, cy, 0);
          }
          for (let i = 0; i < swallows.length; i++) {
            const sw = swallows[i];
            sw.ang += sw.spd * (1 + sw.boost * 1.4) * dt;
            sw.boost = Math.max(0, sw.boost - dt * 0.7);
            sw.group.position.set(Math.cos(sw.ang) * sw.rad, sw.baseY + Math.sin(time * 1.6 + sw.phase) * 2.1, Math.sin(sw.ang) * sw.rad);
            sw.group.rotation.y = -sw.ang + Math.PI / 2;
            const flap = Math.sin(time * (12 + sw.boost * 8) + sw.phase) * 0.62;
            sw.wingL.rotation.z = flap;
            sw.wingR.rotation.z = -flap;
          }
        } else {
          for (let i = 0; i < SKY_STAR_COUNT; i++) {
            const st = skyStars[i];
            const tw = 0.62 + 0.45 * Math.sin(time * st.speed + st.phase);
            tmpDummy.position.set(st.x, st.y, st.z);
            tmpDummy.scale.setScalar(st.size * tw);
            tmpDummy.updateMatrix();
            skyStarMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          skyStarMesh.instanceMatrix.needsUpdate = true;
        }

        // Falling 5-Petal Blossoms (extra swirling whirlwind during Day Act 6 finale!)
        if (petalMode > 0) {
          const whirl = (!isDarkMode && isBuilding && buildTime >= BUILD_DONE_AT && buildTime < BUILD_DONE_AT + FINALE_DURATION) ? 2.4 : 1.0;
          const mult = (petalMode === 2 ? 1.85 : 1.0) * whirl;
          for (let i = 0; i < PETAL_COUNT; i++) {
            const p = petals[i];
            p.y -= p.vy * mult * dt;
            p.x += Math.sin(time * 0.9 + p.phase) * p.drift * mult * dt;
            p.z += Math.cos(time * 0.8 + p.phase) * p.drift * 0.85 * mult * dt;
            if (p.y < -3) { p.y = 38 + rand() * 5; p.x = randRange(-38, 38); p.z = randRange(-38, 38); }
            tmpDummy.position.set(p.x, p.y, p.z);
            tmpDummy.rotation.set(time * 1.6 + p.phase, time * 1.2, p.phase);
            tmpDummy.scale.setScalar(p.sc);
            tmpDummy.updateMatrix();
            petalMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          petalMesh.instanceMatrix.needsUpdate = true;
        }

        // Act 6: 10s Grand Giao Thừa Fireworks Symphony (Night) + Periodic Ambient Bursts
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
              spawnFireworkBurst(randRange(-18, 18), randRange(26, 38), randRange(-14, 6), FINALE_PALETTES[Math.floor(rand() * FINALE_PALETTES.length)], 52, rand() > 0.45 ? 'willow' : 'chrys');
            }
          }
        }

        // Update Fireworks Particle Pool
        let fwDirty = false;
        for (let i = 0; i < FW_COUNT; i++) {
          const p = fwPool[i];
          if (!p.active) continue;
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.active = false;
            tmpDummy.scale.set(0.0001, 0.0001, 0.0001);
          } else {
            const drag = Math.pow(1 - p.drag, dt * 6);
            p.vx *= drag; p.vz *= drag;
            p.vy = p.vy * drag - p.grav * dt;
            p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
            const f = 1 - p.life / p.maxLife;
            tmpDummy.position.set(p.x, p.y, p.z);
            tmpDummy.rotation.set(p.life * 3.0, p.life * 2.2, 0);
            tmpDummy.scale.setScalar(Math.max(0.001, p.size * f));
          }
          tmpDummy.updateMatrix();
          fwMesh.setMatrixAt(i, tmpDummy.matrix);
          fwDirty = true;
        }
        if (fwDirty) fwMesh.instanceMatrix.needsUpdate = true;

        renderer.render(scene, camera);
      }

      // Initialize Pre-Start Lotus Core state & start loop
      resetSceneForBuild();
      lastTime = performance.now();
      rafId = requestAnimationFrame(animate);

      // =========================================================================
      // 16. PUBLIC MOMENTS HUB LIFECYCLE API + STRICT MEMORY CLEANUP
      // =========================================================================
      return {
        start(withMusic) {
          if (!disposed) triggerStart(!!withMusic);
        },
        replay() {
          if (disposed) return;
          if (!hasStarted) { hasStarted = true; userMuted = true; }
          playIntroAndBuild();
        },
        setTheme(dark) {
          if (disposed) return;
          const wasDark = isDarkMode;
          applyTheme(!!dark);
          if (!wasDark && isDarkMode && isBuilding && buildTime >= BUILD_DONE_AT && !finaleHasPlayedInNight) {
            finaleReplayOffset = buildTime;
            finaleCueIdx = 0;
            finaleHasPlayedInNight = true;
            autoFireworkTimer = 0;
          }
        },
        setLang(lang) {
          if (!disposed) currentLang = lang || 'vi';
        },
        triggerCelebration() {
          if (disposed) return;
          triggerCelebrationBurst();
          trackTimeout(triggerCelebrationBurst, 260);
          if (isDarkMode) trackTimeout(triggerCelebrationBurst, 520);
        },
        cycleParticle() {
          if (disposed) return;
          petalMode = (petalMode + 1) % 3;
          petalMesh.visible = petalMode > 0;
          uiPatch({ particleMode: petalMode });
        },
        toggleAudio() {
          if (disposed || !hasMusic) return;
          if (isMusicPlaying) { userMuted = true; stopMusic(); }
          else { userMuted = false; startMusic(); }
        },
        dispose() {
          if (disposed) return;
          disposed = true;
          if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
          activeTimeouts.forEach((id) => clearTimeout(id));
          activeTimeouts.clear();
          activeIntervals.forEach((id) => clearInterval(id));
          activeIntervals.clear();
          if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
          trackedListeners.forEach(([t, type, fn, opts]) => {
            try { t.removeEventListener(type, fn, opts); } catch (_) {}
          });
          trackedListeners.length = 0;
          try { isMusicPlaying = false; musicPlayToken++; bgMusic.pause(); } catch (_) {}

          const geos = new Set();
          const mats = new Set();
          const texs = new Set();
          const disposeMat = (m) => {
            if (!m || mats.has(m)) return;
            mats.add(m);
            ['map', 'alphaMap', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'normalMap', 'bumpMap'].forEach((k) => {
              const t = m[k];
              if (t && !texs.has(t) && typeof t.dispose === 'function') { texs.add(t); t.dispose(); }
            });
            if (m.uniforms) {
              Object.keys(m.uniforms).forEach((uk) => {
                const uv = m.uniforms[uk] && m.uniforms[uk].value;
                if (uv && uv.isTexture && !texs.has(uv) && typeof uv.dispose === 'function') { texs.add(uv); uv.dispose(); }
              });
            }
            if (typeof m.dispose === 'function') m.dispose();
          };
          scene.traverse((obj) => {
            if (obj.geometry && !geos.has(obj.geometry) && typeof obj.geometry.dispose === 'function') {
              geos.add(obj.geometry); obj.geometry.dispose();
            }
            if (Array.isArray(obj.material)) obj.material.forEach(disposeMat);
            else if (obj.material) disposeMat(obj.material);
          });
          matCache.forEach(disposeMat);
          matCache.clear();
          extraTextures.forEach((t) => {
            if (t && !texs.has(t) && typeof t.dispose === 'function') { texs.add(t); t.dispose(); }
          });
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
