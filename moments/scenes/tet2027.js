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

      const ISLAND_R = 66.0;
      const RIVER_HALF_W = 6.0;
      function riverZ(x) {
        return 24.0 + Math.sin(x * 0.068) * 5.0;
      }
      function riverSlope(x) {
        return Math.cos(x * 0.068) * 0.068 * 5.0;
      }
      function islandMaxR(ang) {
        return ISLAND_R + Math.sin(ang * 5.0) * 1.85 + Math.cos(ang * 3.0 + 0.55) * 2.15;
      }

      // Spacious Zone A Heritage Landmarks (untouched core inside R=44)
      const MAI_X = -1.2, MAI_Z = -0.8;
      const DAO_X = -17.2, DAO_Z = -6.8;
      const NEU_X = 11.4, NEU_Z = 3.6;
      const HOUSE_X = -1.0, HOUSE_Z = -17.6;
      const POND_X = 9.8, POND_Z = -13.2;
      const FLAG_X = 20.4, FLAG_Z = -11.4;
      const GOAT_X = 8.4, GOAT_Z = -4.2;
      const LION_X = 3.8, LION_Z = 7.6;
      const DRUM_X = 0.2, DRUM_Z = 8.4;
      const GATE_X = -7.2, GATE_Z = 13.6;
      const BRIDGE_X = -7.2;
      const BRIDGE_Z = riverZ(BRIDGE_X);
      const HERO_BOAT_BASE_X = 7.5;

      // Zone D Grand Countryside & Heritage Expansion (Outer Ring R=44..63)
      const PAGODA_X = -38.0, PAGODA_Z = -41.0;
      const BELL_X = -29.0, BELL_Z = -44.0;
      const DINH_X = 35.0, DINH_Z = -41.0;
      const SWING_X = 47.0, SWING_Z = -32.5;
      const TUG_X = 48.0, TUG_Z = -21.5;
      const SAP_X = 23.0, SAP_Z = -46.0;
      const LAGOON_X = 0.0, LAGOON_Z = -51.5;
      const RICE_X = -49.5, RICE_Z = -2.0;
      const WHEEL_X = -45.5;
      const KITCHEN_X = 49.5, KITCHEN_Z = -5.5;
      const LANTERN_PAV_X = 47.5, LANTERN_PAV_Z = 6.5;
      const BAMBOO_BRIDGE_X = 36.0;
      const BAMBOO_BRIDGE_Z = riverZ(BAMBOO_BRIDGE_X);
      const BANYAN_X = -22.5, BANYAN_Z = 47.0;
      const WELL_X = -7.2, WELL_Z = 49.5;
      const TEA_SOUTH_X = -11.8, TEA_SOUTH_Z = 54.0;
      const WELCOME_SOUTH_X = -7.2, WELCOME_SOUTH_Z = 44.5;

      // Expanded Full-Scale Twin-World Modern Saigon/Tokyo Metropolis (Exact R=66 parity with Countryside!)
      const CITY_X = 148.0, CITY_Z = 0.0;
      const CITY_RX = 66.0, CITY_RZ = 66.0;
      const BRIDGE_CITY_Z = -13.5;

      // Third Full-Scale Island: Vietnamese Highlands / Mountain World (Exact R=66 parity - Triangular Archipelago!)
      const MTN_X = 74.0, MTN_Z = -134.0;
      const MTN_R = 66.0;

      // Fourth Region (Foreground Sea Strait): Biển Đông - Quần Đảo Hoàng Sa & Trường Sa!
      const EAST_SEA_X = 74.0, EAST_SEA_Z = 68.0;
      const HS_X = 62.5, HS_Z = 64.5;
      const TS_X = 86.5, TS_Z = 71.0;

      const WORLD_CX = 74.0, WORLD_CZ = -28.0;

      // Adaptive performance budgets (crisp visuals across Mobile / Tablet / Desktop)
      const MAI_COUNT = isMobile ? 1500 : (isTablet ? 2000 : 2500);
      const DAO_COUNT = isMobile ? 900 : (isTablet ? 1200 : 1550);
      const PETAL_COUNT = isMobile ? 200 : (isTablet ? 300 : 440);
      const LOTUS_COUNT = isMobile ? 36 : (isTablet ? 52 : 68);
      const SKY_LANTERN_COUNT = isMobile ? 22 : (isTablet ? 30 : 42);
      const COMET_TRAIL_COUNT = isMobile ? 90 : 150;
      const SKY_STAR_COUNT = isMobile ? 180 : (isTablet ? 240 : 340);
      const STEAM_COUNT = isMobile ? 12 : 18;
      const EMBER_COUNT = isMobile ? 14 : 22;
      // Dedicated pools for cinema-grade 3-world fireworks (never overwrite text!)
      const TEXT_SKY_N = isMobile ? 2800 : (isTablet ? 3600 : 4800);
      const SHAPE_SKY_N = isMobile ? 2400 : (isTablet ? 3200 : 4400);
      const SHELL_MAX = isMobile ? 4200 : (isTablet ? 6400 : 9600);
      const TRAIL_SEGS = isMobile ? 6 : 10;

      const BUILD_DONE_AT = 24.0;
      const BUILD_SPEED_SCALE = 1.0;
      const FINALE_DURATION = 10.0;
      const COSMIC_DUST_N = isMobile ? 10000 : (isTablet ? 16000 : 26000);

      // =========================================================================
      // 2. SMART AUDIO ENGINE (Fade-In/Out + Slider + Grand-Show Ducking + iOS GainNode)
      // =========================================================================
      let isMusicPlaying = false;
      let isMusicFadingOut = false;
      let userMuted = false;
      let musicPlayToken = 0;
      let userVol = (typeof ctx.initialVolume === 'number' && Number.isFinite(ctx.initialVolume)) ? clamp(ctx.initialVolume, 0, 1) : 0.75;
      let musicFade = 0.0;
      let targetMusicFade = 0.0;
      let duckFactor = 1.0;

      function applyMusicGain() {
        const eff = clamp(userVol * duckFactor * musicFade, 0, 1);
        try {
          if (bgMusic && bgMusic.__tmBridge && bgMusic.__tmBridge.mg) {
            bgMusic.volume = 1.0;
            bgMusic.__tmBridge.mg.gain.value = eff;
          } else if (bgMusic) {
            bgMusic.volume = eff;
          }
        } catch (_) {}
      }
      function updateMusicEnvelope(dt) {
        if (!hasMusic) return;
        const isMidnight = typeof midnightShow !== 'undefined' && midnightShow.active;
        const isGrandBarrage = isMidnight || (openingShow.active && isDarkMode) || tributeShow.active || megaChainTimer > 0;
        const targetDuck = isMidnight ? 0.22 : (isGrandBarrage ? 0.26 : 1.0);
        const duckRate = targetDuck < duckFactor ? 1.85 : 0.72;
        duckFactor += (targetDuck - duckFactor) * Math.min(1, dt * duckRate);

        if (isMusicPlaying) {
          const fadeRate = targetMusicFade > musicFade ? 0.72 : 1.48;
          musicFade += (targetMusicFade - musicFade) * Math.min(1, dt * fadeRate);
          if (isMusicFadingOut && musicFade <= 0.015) {
            musicFade = 0;
            targetMusicFade = 0;
            isMusicFadingOut = false;
            isMusicPlaying = false;
            applyMusicGain();
            try { bgMusic.pause(); } catch (_) {}
            uiPatch({ audioPlaying: false });
            return;
          }
          if (!isMusicFadingOut && Math.abs(targetMusicFade - musicFade) < 0.005) musicFade = targetMusicFade;
          applyMusicGain();
        }
      }
      function startMusic() {
        if (!hasMusic || userMuted || disposed) return;
        if (ac && ac.state === 'suspended') { try { ac.resume().catch(() => {}); } catch (_) {} }
        if (isMusicPlaying) {
          isMusicFadingOut = false;
          targetMusicFade = 1.0;
          uiPatch({ audioPlaying: true });
          return;
        }
        const tok = ++musicPlayToken;
        musicFade = 0.0;
        targetMusicFade = 1.0;
        isMusicFadingOut = false;
        applyMusicGain();
        const p = bgMusic.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (disposed || tok !== musicPlayToken || userMuted) {
              try { bgMusic.pause(); } catch (_) {}
              return;
            }
            isMusicPlaying = true;
            isMusicFadingOut = false;
            targetMusicFade = 1.0;
            uiPatch({ audioPlaying: true });
            applyMusicGain();
          }).catch(() => {});
        }
      }
      function stopMusic() {
        if (!hasMusic) return;
        musicPlayToken++;
        if (!isMusicPlaying) {
          isMusicFadingOut = false;
          targetMusicFade = 0;
          musicFade = 0;
          uiPatch({ audioPlaying: false });
          return;
        }
        isMusicFadingOut = true;
        targetMusicFade = 0.0;
        uiPatch({ audioPlaying: false });
      }

      // =========================================================================
      // 3. THREE.JS SCENE, CRISP MOBILE RENDERER, SHARED CACHES & LIGHTING
      // =========================================================================
      let isDarkMode = !!ctx.isDark;
      let currentLang = ctx.lang || 'vi';
      const scene = new THREE.Scene();
      const FOV_DEG = 40;
      const camera = new THREE.PerspectiveCamera(FOV_DEG, 1, 0.5, 3200);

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
        sunLight.shadow.camera.far = 270;
        const d = 78;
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

      // === Grand Countryside Procedural CanvasTextures ===
      function createBananaLeafTexture() {
        const c = document.createElement('canvas'); c.width = 128; c.height = 256;
        const g = c.getContext('2d'); g.clearRect(0, 0, 128, 256);
        const gr = g.createLinearGradient(0, 0, 128, 0);
        gr.addColorStop(0.0, '#2c6b27'); gr.addColorStop(0.46, '#489838');
        gr.addColorStop(0.5, '#76bc56'); gr.addColorStop(0.54, '#438d34'); gr.addColorStop(1.0, '#296324');
        g.fillStyle = gr;
        g.beginPath(); g.moveTo(64, 252);
        g.bezierCurveTo(10, 200, 6, 60, 64, 6);
        g.bezierCurveTo(122, 60, 118, 200, 64, 252); g.fill();
        g.strokeStyle = 'rgba(200,240,165,0.45)'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(64, 250); g.lineTo(64, 14); g.stroke();
        g.strokeStyle = 'rgba(24,62,20,0.28)'; g.lineWidth = 1.6;
        for (let y = 32; y < 228; y += 16) {
          g.beginPath(); g.moveTo(64, y); g.lineTo(14, y - 10); g.moveTo(64, y); g.lineTo(114, y - 10); g.stroke();
        }
        // Subtle tropical leaf notches
        g.globalCompositeOperation = 'destination-out';
        [[18, 92], [110, 134], [20, 168]].forEach(([x, y]) => {
          g.beginPath(); g.moveTo(x < 64 ? 0 : 128, y); g.lineTo(x < 64 ? 32 : 96, y + 6); g.lineTo(x < 64 ? 0 : 128, y + 11); g.fill();
        });
        g.globalCompositeOperation = 'source-over';
        const t = registerTex(new THREE.CanvasTexture(c)); t.anisotropy = maxAniso; return t;
      }

      function createSunflowerTexture() {
        const c = document.createElement('canvas'); c.width = 128; c.height = 128;
        const g = c.getContext('2d'); g.clearRect(0, 0, 128, 128);
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          g.save(); g.translate(64, 64); g.rotate(a);
          g.fillStyle = i % 2 === 0 ? '#ffd020' : '#ffae00';
          g.beginPath(); g.ellipse(0, -38, 10, 22, 0, 0, Math.PI * 2); g.fill();
          g.restore();
        }
        const core = g.createRadialGradient(60, 60, 3, 64, 64, 24);
        core.addColorStop(0.0, '#6a3b14'); core.addColorStop(0.7, '#3d1e09'); core.addColorStop(1.0, '#2a1204');
        g.fillStyle = core; g.beginPath(); g.arc(64, 64, 23, 0, Math.PI * 2); g.fill();
        const t = registerTex(new THREE.CanvasTexture(c)); t.anisotropy = maxAniso; return t;
      }

      function createDaisyTexture() {
        const c = document.createElement('canvas'); c.width = 128; c.height = 128;
        const g = c.getContext('2d'); g.clearRect(0, 0, 128, 128);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          g.save(); g.translate(64, 64); g.rotate(a);
          g.fillStyle = i % 2 === 0 ? '#ffffff' : '#f1f5f9';
          g.beginPath(); g.ellipse(0, -35, 9, 21, 0, 0, Math.PI * 2); g.fill();
          g.restore();
        }
        g.fillStyle = '#f5b800'; g.beginPath(); g.arc(64, 64, 15, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#e08e00'; g.beginPath(); g.arc(64, 64, 9, 0, Math.PI * 2); g.fill();
        const t = registerTex(new THREE.CanvasTexture(c)); t.anisotropy = maxAniso; return t;
      }

      function createDenKeoQuanTexture() {
        const c = document.createElement('canvas'); c.width = 512; c.height = 256;
        const g = c.getContext('2d');
        const bg = g.createLinearGradient(0, 0, 0, 256);
        bg.addColorStop(0.0, '#ffe89c'); bg.addColorStop(0.5, '#ffbb48'); bg.addColorStop(1.0, '#f58c28');
        g.fillStyle = bg; g.fillRect(0, 0, 512, 256);
        // Ornamental border bands
        g.fillStyle = '#991b1b'; g.fillRect(0, 0, 512, 20); g.fillRect(0, 236, 512, 20);
        g.strokeStyle = '#ffd86b'; g.lineWidth = 3;
        g.strokeRect(0, 24, 512, 208);
        // Traditional dark shadow silhouettes: swallows, apricot branch, lantern & horse/goat motif for Đinh Mùi 2027!
        g.fillStyle = '#3b150e';
        [68, 196, 324, 448].forEach((cx, idx) => {
          g.save(); g.translate(cx, 128);
          if (idx % 2 === 0) {
            // Silhouette blossom sprig + swallow
            g.beginPath(); g.moveTo(-42, 42); g.quadraticCurveTo(-8, -12, 34, -36); g.lineWidth = 6; g.strokeStyle = '#3b150e'; g.stroke();
            [[-18, 12], [6, -12], [28, -32], [-6, -24]].forEach(([px, py]) => {
              g.beginPath(); g.arc(px, py, 9, 0, Math.PI * 2); g.fill();
            });
            g.beginPath(); g.moveTo(-16, -50); g.quadraticCurveTo(0, -68, 20, -48); g.quadraticCurveTo(0, -56, -16, -50); g.fill();
          } else {
            // Silhouette auspicious cloud & leaping spring goat (Đinh Mùi 2027!)
            g.beginPath(); g.ellipse(0, 8, 26, 16, -0.1, 0, Math.PI * 2); g.fill();
            g.beginPath(); g.ellipse(24, -10, 12, 9, 0.3, 0, Math.PI * 2); g.fill();
            g.beginPath(); g.moveTo(18, -18); g.quadraticCurveTo(4, -36, -6, -26); g.lineWidth = 4; g.strokeStyle = '#3b150e'; g.stroke();
            g.fillRect(-18, 18, 6, 22); g.fillRect(10, 18, 6, 22);
          }
          g.restore();
        });
        const t = registerTex(new THREE.CanvasTexture(c)); t.wrapS = THREE.RepeatWrapping; return t;
      }

      function createCarvedMelonTexture(label) {
        const c = document.createElement('canvas'); c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        g.fillStyle = '#14532d'; g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 12; i++) {
          g.fillStyle = '#2e7d32';
          g.fillRect(i * 22, 0, 8, 256);
        }
        g.save();
        g.fillStyle = '#ffd54f'; g.strokeStyle = '#991b1b'; g.lineWidth = 4;
        g.font = 'bold 58px "Playfair Display", Georgia, serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.strokeText(label, 128, 128); g.fillText(label, 128, 128);
        g.restore();
        const t = registerTex(new THREE.CanvasTexture(c));
        fontRedrawCallbacks.push(() => {
          g.fillStyle = '#14532d'; g.fillRect(0, 0, 256, 256);
          for (let i = 0; i < 12; i++) { g.fillStyle = '#2e7d32'; g.fillRect(i * 22, 0, 8, 256); }
          g.fillStyle = '#ffd54f'; g.strokeStyle = '#991b1b'; g.lineWidth = 4;
          g.font = 'bold 58px "Playfair Display", Georgia, serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.strokeText(label, 128, 128); g.fillText(label, 128, 128);
          t.needsUpdate = true;
        });
        return t;
      }

      function createWelcomeArchTexture(topTxt, subTxt) {
        const c = document.createElement('canvas'); c.width = 1024; c.height = 192;
        const g = c.getContext('2d');
        const draw = () => {
          const bg = g.createLinearGradient(0, 0, 1024, 0);
          bg.addColorStop(0.0, '#7f1111'); bg.addColorStop(0.5, '#c81e1e'); bg.addColorStop(1.0, '#7f1111');
          g.fillStyle = bg; g.fillRect(0, 0, 1024, 192);
          g.strokeStyle = '#ffd86b'; g.lineWidth = 8; g.strokeRect(10, 10, 1004, 172);
          g.strokeStyle = 'rgba(255,216,107,0.45)'; g.lineWidth = 3; g.strokeRect(22, 22, 980, 148);
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillStyle = '#ffe999';
          g.font = '700 54px "Playfair Display", Georgia, serif';
          g.fillText(topTxt, 512, 80);
          g.fillStyle = '#ffd24c';
          g.font = '600 32px "Plus Jakarta Sans", sans-serif';
          g.fillText(subTxt, 512, 136);
          if (tex) tex.needsUpdate = true;
        };
        const tex = registerTex(new THREE.CanvasTexture(c));
        tex.anisotropy = maxAniso;
        draw(); fontRedrawCallbacks.push(draw);
        return tex;
      }

      function createPagodaSignTexture() {
        const c = document.createElement('canvas'); c.width = 512; c.height = 128;
        const g = c.getContext('2d');
        const draw = () => {
          g.fillStyle = '#3f1512'; g.fillRect(0, 0, 512, 128);
          g.strokeStyle = '#e5b95c'; g.lineWidth = 7; g.strokeRect(8, 8, 496, 112);
          g.fillStyle = '#ffe082'; g.font = '700 44px "Playfair Display", Georgia, serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('CHÙA XUÂN AN', 256, 66);
          if (tex) tex.needsUpdate = true;
        };
        const tex = registerTex(new THREE.CanvasTexture(c)); tex.anisotropy = maxAniso;
        draw(); fontRedrawCallbacks.push(draw); return tex;
      }

      function createDinhSignTexture() {
        const c = document.createElement('canvas'); c.width = 512; c.height = 128;
        const g = c.getContext('2d');
        const draw = () => {
          g.fillStyle = '#5c1414'; g.fillRect(0, 0, 512, 128);
          g.strokeStyle = '#ffd24c'; g.lineWidth = 7; g.strokeRect(8, 8, 496, 112);
          g.fillStyle = '#ffe699'; g.font = '700 44px "Playfair Display", Georgia, serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('ĐÌNH LÀNG XUÂN', 256, 66);
          if (tex) tex.needsUpdate = true;
        };
        const tex = registerTex(new THREE.CanvasTexture(c)); tex.anisotropy = maxAniso;
        draw(); fontRedrawCallbacks.push(draw); return tex;
      }

      function createFoodStallSignTexture(txt, bgHex, fgHex) {
        const c = document.createElement('canvas'); c.width = 384; c.height = 96;
        const g = c.getContext('2d');
        const draw = () => {
          g.fillStyle = bgHex; g.fillRect(0, 0, 384, 96);
          g.strokeStyle = fgHex; g.lineWidth = 5; g.strokeRect(6, 6, 372, 84);
          g.fillStyle = fgHex; g.font = '700 34px "Plus Jakarta Sans", sans-serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(txt, 192, 50);
          if (tex) tex.needsUpdate = true;
        };
        const tex = registerTex(new THREE.CanvasTexture(c)); tex.anisotropy = maxAniso;
        draw(); fontRedrawCallbacks.push(draw); return tex;
      }

      const bananaLeafTex = createBananaLeafTexture();
      const sunflowerTex = createSunflowerTexture();
      const daisyTex = createDaisyTexture();
      const denKeoQuanTex = createDenKeoQuanTexture();
      const phucMelonTex = createCarvedMelonTexture('PHÚC');
      const locMelonTex = createCarvedMelonTexture('LỘC');
      const welcomeArchTex = createWelcomeArchTexture('CHÚC MỪNG NĂM MỚI 2027', 'XUÂN ĐINH MÙI · VỀ QUÊ ĂN TẾT');
      const pagodaSignTex = createPagodaSignTexture();
      const dinhSignTex = createDinhSignTexture();
      const phoSignTex = createFoodStallSignTexture('PHỞ NÓNG ĐÊM', '#991b1b', '#ffe082');
      const mutSignTex = createFoodStallSignTexture('MỨT TẾT QUÊ', '#b45309', '#fff7d6');
      const toHeSignTex = createFoodStallSignTexture('TÒ HE DÂN GIAN', '#0f766e', '#fef08a');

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
        const seg = isMobile ? 64 : 88;
        const size = ISLAND_R * 2.16;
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
          const dLagoon = Math.hypot((x - LAGOON_X) * 0.72, z - LAGOON_Z);
          const dPagoda = Math.hypot(x - PAGODA_X, z - PAGODA_Z);
          const dDinh = Math.hypot(x - DINH_X, z - DINH_Z);

          if (dFlag < 8.4) y = lerp(y, 0.56, clamp((8.4 - dFlag) / 2.6, 0, 1));
          else if (dHouse < 11.5 || dPlaza < 15.8) y = 0.08;

          // Gently raised terraced hillsides in the Flower Village belt
          if (r > 32.5 && r < maxR - 1.2 && dRiv > RIVER_HALF_W + 2.0) {
            y += 0.72 * clamp((r - 32.5) / 8.0, 0, 1);
          }
          // Elevated Pagoda sacred hill (NW) & Đình Làng ridge (NE)
          if (dPagoda < 14.5) y = lerp(y, 1.85, smootherstep(clamp((14.5 - dPagoda) / 6.2, 0, 1)));
          if (dDinh < 13.5) y = lerp(y, 1.15, smootherstep(clamp((13.5 - dDinh) / 5.5, 0, 1)));

          // Carve tranquil central Lotus Pond & northern Suburban Lotus Lagoon basins
          let inPond = false;
          if (dPond < 4.4) { y = -0.65; inPond = true; }
          if (dLagoon < 6.8) { y = -0.78; inPond = true; }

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

          if (r > maxR - 1.3 && !inRiver) {
            y -= ((r - (maxR - 1.3)) / 1.3) * 0.95;
          }
          pos.setY(i, y);

          if (inRiver || inPond) {
            c.setHex(0x14524e);
          } else if (onBank) {
            c.setHex(0x9b907d);
          } else if (r > maxR - 1.2) {
            c.setHex(0x8d745a);
          } else if (dPlaza < 16.5) {
            c.setHex(0xcabfa8);
          } else if (dPagoda < 10.5 || dDinh < 10.0) {
            c.setHex(0xbcb29d);
          } else if (r < 31.5) {
            c.setHex(0xa89d8a);
          } else {
            const n = (Math.sin(x * 0.15 + z * 0.12) + Math.cos(x * 0.08 - z * 0.19)) * 0.25 + 0.5;
            c.setRGB(
              lerp(0.27, 0.39, n),
              lerp(0.49, 0.63, n),
              lerp(0.20, 0.29, n)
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
        const segR = 38;
        const rimGeo = new THREE.CylinderGeometry(ISLAND_R + 0.25, ISLAND_R - 5.6, 7.2, segR, 2, true);
        const rp = rimGeo.attributes.position;
        for (let i = 0; i < rp.count; i++) {
          const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i);
          const ang = Math.atan2(z, x);
          const rMod = islandMaxR(ang) / ISLAND_R;
          let nx = x * rMod, nz = z * rMod, ny = y;
          if (y > 2.8) {
            const dRiv = Math.abs(nz - riverZ(nx));
            ny -= dRiv < RIVER_HALF_W + 0.6 ? 2.6 : 0.45;
          } else {
            nx += Math.sin(ang * 7 + y) * 1.28;
            nz += Math.cos(ang * 6 - y) * 1.28;
          }
          rp.setXYZ(i, nx, ny, nz);
        }
        rimGeo.computeVertexNormals();
        const rim = new THREE.Mesh(rimGeo, stdMat(0x886c55, 0.94, 0.02, { double: true }));
        rim.position.y = -3.4;
        g.add(rim);

        const tier1Geo = new THREE.ConeGeometry(ISLAND_R - 4.4, 21.0, 30, 3);
        tier1Geo.rotateX(Math.PI);
        const t1p = tier1Geo.attributes.position;
        for (let i = 0; i < t1p.count; i++) {
          const x = t1p.getX(i), y = t1p.getY(i), z = t1p.getZ(i);
          const ang = Math.atan2(z, x);
          const w = 1 + Math.sin(ang * 5.0 + y * 0.26) * 0.085 + Math.cos(ang * 9.0) * 0.045;
          t1p.setXYZ(i, x * w, y, z * w);
        }
        tier1Geo.computeVertexNormals();
        const tier1 = new THREE.Mesh(tier1Geo, stdMat(0x6e5648, 0.95));
        tier1.position.y = -17.0;
        g.add(tier1);

        const tipGeo = new THREE.ConeGeometry(28.0, 17.5, 18, 2);
        tipGeo.rotateX(Math.PI);
        const tip = new THREE.Mesh(tipGeo, stdMat(0x57433a, 0.96));
        tip.position.y = -27.5;
        g.add(tip);

        const spireGeo = new THREE.ConeGeometry(5.2, 9.2, 7);
        spireGeo.rotateX(Math.PI);
        const spireMat = stdMat(0x614b40, 0.94);
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2 + 0.22;
          const r = 20 + (i % 3) * 6.5;
          const sp = new THREE.Mesh(spireGeo, spireMat);
          const sc = randRange(0.75, 1.15);
          sp.scale.set(sc * 1.15, sc * randRange(0.62, 0.92), sc * 1.15);
          sp.position.set(Math.cos(a) * r, -15.8 - randRange(0, 2.2), Math.sin(a) * r);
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
        let lo = 28.0, hi = 72.0;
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
        uFlashX: { value: 0.0 },
        uFlashCol2: { value: new THREE.Color(0xff7aa2) },
        uFlashAmt2: { value: 0.0 },
        uFlashX2: { value: 14.0 },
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
            uniform float uFlashX;
            uniform vec3 uFlashCol2;
            uniform float uFlashAmt2;
            uniform float uFlashX2;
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
              vec3 deepNight = vec3(0.014, 0.07, 0.18);
              vec3 shallowNight = vec3(0.045, 0.22, 0.34);
              vec3 deep = mix(deepDay, deepNight, uIsDark);
              vec3 shallow = mix(shallowDay, shallowNight, uIsDark);
              vec3 col = mix(deep, shallow, clamp(0.18 + 0.42 * bank + 0.32 * flow, 0.0, 1.0));

              // Soft natural specular sparkles
              float spk = pow(max(0.0, noise(vec2(vWorld.x * 0.72 - uTime * 1.1, vWorld.z * 1.15)) - 0.18), 5.0);
              col += mix(vec3(0.95, 0.98, 1.0), vec3(0.98, 0.86, 0.58), uIsDark) * spk * (0.42 + 0.32 * uIsDark);

              // Warm painterly reflections under Chùa Cầu & moored "Thanh Tiền" Hero Boat at night
              float brGlow = exp(-pow((vWorld.x - uBridgeX) / 5.2, 2.0)) * (0.55 + 0.45 * sin(vWorld.z * 2.4 + uTime * 2.2));
              float hrGlow = exp(-pow((vWorld.x - uHeroX) / 6.0, 2.0)) * (0.55 + 0.45 * cos(vWorld.z * 2.2 - uTime * 1.9));
              col += vec3(1.0, 0.62, 0.24) * uIsDark * (brGlow * 0.22 + hrGlow * 0.18) * (0.65 + 0.35 * n2);

              // Dual-band Hanabi mirror-glitter reflections shimmering on dark ripples!
              float glitterA = pow(max(0.0, noise(vec2(vWorld.x * 0.62 + uTime * 0.45, vWorld.z * 3.8 - uTime * 2.6)) - 0.22), 2.4);
              float glitterB = pow(max(0.0, noise(vec2(vWorld.x * 0.78 - uTime * 0.62, vWorld.z * 4.4 + uTime * 2.1)) - 0.20), 2.6);
              float band1 = exp(-pow((vWorld.x - uFlashX) / 30.0, 2.0));
              float band2 = exp(-pow((vWorld.x - uFlashX2) / 30.0, 2.0));
              col += uFlashCol * uFlashAmt * uIsDark * (0.28 * bank + 0.62 * band1 * (0.35 + glitterA * 1.9));
              col += uFlashCol2 * uFlashAmt2 * uIsDark * (0.22 * bank + 0.58 * band2 * (0.35 + glitterB * 1.9));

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
      for (let x = -65.0; x <= 65.0; x += 2.35) {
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
      gpuBloom(embMesh, embItems);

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
      gpuBloom(shootMesh, shootItems);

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
      gpuBloom(liXiMesh, liXiItems);
      gpuBloom(tasselMesh, tasselItems);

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
        const bdz = z - BAMBOO_BRIDGE_Z;
        if (Math.abs(x - BAMBOO_BRIDGE_X) < 1.65 && Math.abs(bdz) < 6.9) return Math.sin((bdz / 13.8 + 0.5) * Math.PI) * 3.8 + 0.28;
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

      // 2-lane collision-free merchant sampans (Hero Boat moored at x=7.5, zOff [-5.25, -1.65]; 8 moving sampans!)
      const activeBoats = [
        [-48, 1, -0.35, 0.84], [-19, 1, -0.35, 0.8], [10, 1, -0.35, 0.78], [39, 1, -0.35, 0.82],
        [-36, -1, 2.85, 0.82], [-7, -1, 2.85, 0.78], [22, -1, 2.85, 0.84], [51, -1, 2.85, 0.8]
      ].map(([x, dir, zOff, sc]) => ({ obj: buildFlowerBoat(false), x, dir, zOff, sc, spd: 2.35 }));
      activeBoats.forEach((b, idx) => {
        b.obj.group.scale.setScalar(b.sc);
        b.obj.group.position.set(b.x, 0.04, riverZ(b.x) + b.zOff);
        islandRoot.add(b.obj.group);
        registerAsm(b.obj.group, 4.8 + idx * 0.16, 1.45, 'pop', 0.04);
      });

      // =========================================================================
      // ORGANIZED, REALISTIC FLOWER VILLAGE (LÀNG HOA SA ĐÉC - NO RANDOM BLOBS!)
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
        const dPagoda = Math.hypot(x - PAGODA_X, z - PAGODA_Z);
        const dDinh = Math.hypot(x - DINH_X, z - DINH_Z);
        if (dPagoda < 14.5) y = lerp(y, 1.85, smootherstep(clamp((14.5 - dPagoda) / 6.2, 0, 1)));
        if (dDinh < 13.5) y = lerp(y, 1.15, smootherstep(clamp((13.5 - dDinh) / 5.5, 0, 1)));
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
      for (let i = 0; i < 96; i++) {
        const a = (i / 96) * Math.PI * 2;
        const r = i % 2 === 0 ? randRange(44.2, 50.0) : randRange(56.5, 62.2);
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (Math.abs(z - riverZ(x)) < RIVER_HALF_W + 3.0) continue;
        if (Math.hypot(x - 33.5, z + 24.5) < 6.0 || Math.hypot(x - 32.8, z - 15.8) < 6.0) continue;
        if (Math.hypot(x - PAGODA_X, z - PAGODA_Z) < 15.0 || Math.hypot(x - BELL_X, z - BELL_Z) < 7.0) continue;
        if (Math.hypot(x - DINH_X, z - DINH_Z) < 14.0 || Math.hypot(x - SWING_X, z - SWING_Z) < 6.5) continue;
        if (Math.hypot(x - TUG_X, z - TUG_Z) < 7.5 || Math.hypot(x - SAP_X, z - SAP_Z) < 6.0) continue;
        if (Math.hypot((x - LAGOON_X) * 0.72, z - LAGOON_Z) < 9.5) continue;
        if (x < -38 && x > -62 && z > -15 && z < 14) continue;
        if (x > 40 && x < 62 && z > -14 && z < 15) continue;
        if (Math.hypot(x - BANYAN_X, z - BANYAN_Z) < 8.5 || Math.hypot(x - WELL_X, z - WELL_Z) < 6.5) continue;
        if (x > 24 && z > 35) continue;
        if (x < -24 && z > 35) continue;
        shrubSpots.push({ x, z, y: groundY(x, z), sc: randRange(0.75, 1.38), kind: i % 3 });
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

      // Feathery Curved Bamboo Groves (crossed alpha-cutout bambooLeafTex sprays - ZERO solid cones!)
      const bSpots = [];
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2 + 0.08;
        const r = islandMaxR(a) - 3.6;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (Math.abs(z - riverZ(x)) < RIVER_HALF_W + 2.8) continue;
        if (x < -38 && z > -16 && z < 15) continue;
        if (Math.hypot(x - PAGODA_X, z - PAGODA_Z) < 13.5) continue;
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

      // 4 Floating Mini Spring Islands orbiting cleanly outside the 3-World Triangular Archipelago!
      const miniIslands = [
        { r: 152.0, y: 28.0, ang: 0.62, spd: 0.022, kind: 'dao' },
        { r: 162.0, y: 24.0, ang: 2.30, spd: 0.019, kind: 'mai' },
        { r: 156.0, y: 34.5, ang: 3.92, spd: 0.024, kind: 'dao' },
        { r: 164.0, y: 26.5, ang: 5.38, spd: 0.018, kind: 'mai' }
      ].map((sp) => {
        const g = new THREE.Group();
        const top = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 2.6, 1.0, 7), stdMat(0x5c8b43, 0.86));
        const rock = new THREE.Mesh(new THREE.ConeGeometry(2.6, 4.6, 7), stdMat(0x6e5a4f, 0.94));
        rock.rotation.x = Math.PI; rock.position.y = -2.7;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.8, 5), stdMat(0x523422, 0.88)); trunk.position.y = 1.1;
        const fl = new THREE.Mesh(createCrossedFlowerGeo(3.6), sp.kind === 'mai' ? maiFlowerMat : daoFlowerMat); fl.position.y = 2.55;
        g.add(top, rock, trunk, fl); g.visible = false; scene.add(g);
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

      const skyLanternGeo = new THREE.LatheGeometry([
        new THREE.Vector2(0.18, -0.38),
        new THREE.Vector2(0.32, -0.22),
        new THREE.Vector2(0.42, 0.08),
        new THREE.Vector2(0.36, 0.34),
        new THREE.Vector2(0.16, 0.44)
      ], 7);
      const skyLanternMesh = new THREE.InstancedMesh(skyLanternGeo, basicMat(0xffffff, { op: 0.84, double: true, toneMapped: false }), SKY_LANTERN_COUNT);
      const skyLanternFlameMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16, 0), basicMat(0xfff4bd, { toneMapped: false }), SKY_LANTERN_COUNT);
      skyLanternMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      skyLanternFlameMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const skyLanternColors = [0xffbd59, 0xff9e5e, 0xffd27a, 0xff7b89];
      const skyLanterns = Array.from({ length: SKY_LANTERN_COUNT }, (_, i) => {
        tmpColor.setHex(skyLanternColors[i % skyLanternColors.length]);
        skyLanternMesh.setColorAt(i, tmpColor);
        return { x: randRange(-42, 42), y: randRange(8, 60), z: randRange(-42, 42), spd: randRange(0.95, 1.95), sc: randRange(0.92, 1.38), boost: 0, phase: rand() * Math.PI * 2 };
      });
      if (skyLanternMesh.instanceColor) skyLanternMesh.instanceColor.needsUpdate = true;
      skyLanternMesh.visible = skyLanternFlameMesh.visible = false;
      scene.add(skyLanternMesh, skyLanternFlameMesh);

      // =========================================================================
      // 10. SKY BACKDROP (SOFT AIRY CLOUDS, SUN, PEARL MOON, STARS & SWALLOWS)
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
        const cm = basicMat(0xfffdf6, { op: 0.72, toneMapped: false, depthWrite: false });
        [[0, 0, 0, 2.7], [-2.5, -0.45, 0.2, 1.85], [2.6, -0.4, -0.1, 2.0], [0.5, 0.85, 0, 1.55]].forEach(([cx, cy, cz, cr]) => {
          const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(cr, 1), cm);
          puff.scale.set(1.65, 0.50, 1.05); puff.position.set(cx, cy, cz); g.add(puff);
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
      // 11. PURE 24-SECOND GEOMETRY-SAMPLED MICRO-STARDUST COALESCENCE
      //     Zero orbs, zero sky beams, zero rune rings, zero pre-existing islands!
      //     Samples real world-space mesh vertices & InstancedMesh matrices across
      //     ALL 3 R=66 islands (Countryside, Modern City, Highlands Mountain)!
      // =========================================================================
      const cosmicDustUni = {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uActive: { value: 0 },
        uIsDark: { value: isDarkMode ? 1.0 : 0.0 },
        uPixelScale: { value: Math.max(460, (container.clientHeight || 720) * (renderer.getPixelRatio ? renderer.getPixelRatio() : 1) * 0.92) },
        uWorldCX: { value: WORLD_CX },
        uWorldCZ: { value: WORLD_CZ },
        uCityX: { value: CITY_X },
        uCityZ: { value: CITY_Z },
        uMtnX: { value: MTN_X },
        uMtnZ: { value: MTN_Z },
        uSeaX: { value: EAST_SEA_X },
        uSeaZ: { value: EAST_SEA_Z }
      };
      const cosmicDustGeo = new THREE.BufferGeometry();
      const cosmicDustMat = new THREE.ShaderMaterial({
        uniforms: cosmicDustUni,
        transparent: true,
        depthWrite: false,
        blending: isDarkMode ? THREE.AdditiveBlending : THREE.NormalBlending,
        toneMapped: false,
        vertexShader: `
          uniform float uTime;
          uniform float uProgress;
          uniform float uActive;
          uniform float uIsDark;
          uniform float uPixelScale;
          uniform float uWorldCX;
          uniform float uWorldCZ;
          uniform float uCityX;
          uniform float uCityZ;
          uniform float uMtnX;
          uniform float uMtnZ;
          uniform float uSeaX;
          uniform float uSeaZ;
          attribute vec3 aStart;
          attribute vec3 aColor;
          attribute vec4 aMeta;
          attribute vec3 aExtra;
          varying vec3 vColor;
          varying float vAlpha;
          varying float vIsDark;
          float smoother(float x) {
            x = clamp(x, 0.0, 1.0);
            return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
          }
          void main() {
            float delay = aMeta.x;
            float dur = aMeta.y;
            float seed = aMeta.z;
            float baseSize = aMeta.w;
            float swirlTurns = aExtra.x;
            float islMode = aExtra.y;
            float isAmb = aExtra.z;

            // 4 local gravitational wells: 0=Countryside, 1=City, 2=Mountain, 3=East Sea (HS/TS), 4=Global
            vec2 pivot = islMode < 0.5
              ? vec2(0.0, 0.0)
              : (islMode < 1.5
                ? vec2(uCityX, uCityZ)
                : (islMode < 2.5
                  ? vec2(uMtnX, uMtnZ)
                  : (islMode < 3.5 ? vec2(uSeaX, uSeaZ) : vec2(uWorldCX, uWorldCZ))));
            float tw = 0.68 + 0.32 * sin(uTime * (2.6 + seed * 4.8) + seed * 43.1);

            // Rich high-contrast jewel palette in Day Mode so particles POP vividly on sunlit sky!
            vec3 dayPalette = seed < 0.25 ? vec3(0.86, 0.16, 0.24)
              : (seed < 0.50 ? vec3(0.88, 0.52, 0.02)
              : (seed < 0.72 ? vec3(0.84, 0.20, 0.52)
              : (seed < 0.88 ? vec3(0.04, 0.56, 0.42) : vec3(0.10, 0.40, 0.78))));
            vec3 dayCol = mix(dayPalette, aColor * 0.68, 0.38);

            vec3 pos;
            float alpha;
            float flare = 1.0;

            if (uActive < 0.5) {
              // Keplerian calm deep-space stardust drifting faster near the inner gravity center!
              vec2 rel = aStart.xz - vec2(uWorldCX, uWorldCZ);
              float r0 = max(35.0, length(rel));
              float omega = 1.65 / pow(r0, 0.68);
              float ang = uTime * omega * (seed > 0.5 ? 1.0 : -1.0);
              float ca = cos(ang), sa = sin(ang);
              pos = vec3(
                uWorldCX + rel.x * ca - rel.y * sa,
                aStart.y + sin(uTime * 0.38 + seed * 19.0) * 8.0,
                uWorldCZ + rel.x * sa + rel.y * ca
              );
              alpha = (0.50 + 0.46 * tw) * mix(0.92, 1.0, uIsDark);
              vColor = mix(dayCol, mix(aColor, vec3(1.0, 0.96, 0.86), 0.32), uIsDark);
            } else {
              float rawT = clamp((uProgress - delay) / max(0.02, dur), 0.0, 1.0);
              // Phase 1: gravitational pull accelerates inward; Phase 2: magnetic brake locks smoothly!
              float e = smoother(pow(rawT, 0.88));
              // Slight vertical proto-planetary disk flattening mid-flight before rising to exact target height!
              float diskPhase = sin(e * 3.14159);
              vec3 lin = mix(aStart, position, e);
              vec2 rel = lin.xz - pivot;
              float rNow = max(12.0, length(rel));
              // Physical angular momentum conservation (faster swirl as radius shrinks!)
              float keplerBoost = clamp(90.0 / rNow, 0.45, 2.6);
              float spinEnv = pow(1.0 - e, 1.85);
              float spin = swirlTurns * keplerBoost * spinEnv * 2.2;
              float ca = cos(spin), sa = sin(spin);
              vec2 spun = vec2(rel.x * ca - rel.y * sa, rel.x * sa + rel.y * ca);
              float diskPullY = mix(lin.y, 4.0, diskPhase * 0.28 * (1.0 - isAmb));
              float lift = diskPhase * (6.0 + seed * 14.0) * (1.0 - isAmb * 0.72);
              float flutter = sin(uTime * 3.4 + seed * 51.0) * 1.45 * (1.0 - e);
              pos = vec3(pivot.x + spun.x + flutter, diskPullY + lift, pivot.y + spun.y - flutter * 0.6);

              // Phase 3: Ambient nebula dust gently sweeps outward on a radial solar-wind wave!
              if (isAmb > 0.5) {
                float windT = smoothstep(0.68, 1.0, uProgress);
                vec2 outDir = normalize(rel + vec2(0.001, 0.001));
                pos.xz += outDir * windT * 95.0;
                pos.y += windT * 28.0;
              }

              // Crisp crystallization flash right on magnetic lock-in!
              float arriveFlash = smoothstep(0.72, 0.91, rawT) * (1.0 - smoothstep(0.93, 1.0, rawT));
              flare = 1.0 + arriveFlash * 1.32;
              float landFade = isAmb > 0.5
                ? (1.0 - smoothstep(0.76, 0.99, uProgress)) * 0.60
                : (1.0 - smoothstep(0.94, 1.0, rawT));
              float startIn = smoothstep(0.0, 0.025, uProgress);
              alpha = mix(0.68, 1.0, arriveFlash) * tw * landFade * startIn * mix(0.96, 1.0, uIsDark);
              alpha *= (1.0 - smoothstep(0.95, 1.0, uProgress));
              vec3 nightCol = mix(aColor, vec3(1.0, 0.98, 0.90), arriveFlash * 0.76);
              vec3 dayHit = mix(dayCol, vec3(1.0, 0.74, 0.16), arriveFlash * 0.58);
              vColor = mix(dayHit, nightCol, uIsDark);
            }

            vec4 mv = modelViewMatrix * vec4(pos, 1.0);
            gl_Position = projectionMatrix * mv;
            float dayBoost = mix(1.48, 1.0, uIsDark);
            gl_PointSize = clamp(baseSize * dayBoost * flare * (uPixelScale / max(55.0, -mv.z)), mix(2.0, 1.05, uIsDark), mix(10.8, 8.2, uIsDark));
            vAlpha = alpha;
            vIsDark = uIsDark;
          }
        `,
        fragmentShader: `
          varying vec3 vColor;
          varying float vAlpha;
          varying float vIsDark;
          void main() {
            vec2 p = gl_PointCoord - vec2(0.5);
            float d = length(p) * 2.0;
            if (d > 1.0 || vAlpha < 0.01) discard;
            float soft = pow(max(0.0, 1.0 - d), mix(1.35, 2.45, vIsDark));
            float core = pow(max(0.0, 1.0 - d), mix(3.2, 6.4, vIsDark));
            // Night sparkles to white core; Day keeps rich saturated jewel center (never washes out to white sky!)
            vec3 dayCore = mix(vColor * 0.90, vec3(1.0, 0.85, 0.25), core * 0.45);
            vec3 nightCore = mix(vColor, vec3(1.0), core * 0.72);
            vec3 col = mix(dayCore, nightCore, vIsDark);
            float outA = mix(soft * 0.92 + core * 0.45, soft * 0.78 + core * 0.64, vIsDark) * vAlpha;
            gl_FragColor = vec4(col, clamp(outA, 0.0, 1.0));
          }
        `
      });
      const cosmicDust = new THREE.Points(cosmicDustGeo, cosmicDustMat);
      cosmicDust.frustumCulled = false;
      scene.add(cosmicDust);

      function buildCosmicDustFromScene() {
        islandRoot.updateMatrixWorld(true);
        const rawSamples = [];
        const pTmp = new THREE.Vector3();
        const mTmp = new THREE.Matrix4();
        const cTmp = new THREE.Color();
        const colBuf = new THREE.Color();
        const skipSet = new Set([lotusMesh, lotusFlameMesh, steamMesh, emberMesh, fairyMesh]);
        if (typeof extra !== 'undefined' && extra) skipSet.add(extra);

        islandRoot.traverse((obj) => {
          let pr = obj;
          while (pr) { if (skipSet.has(pr)) return; pr = pr.parent; }
          if (!obj.isMesh && !obj.isInstancedMesh) return;
          const geo = obj.geometry;
          if (!geo || !geo.attributes || !geo.attributes.position) return;
          const posAttr = geo.attributes.position;
          const vCount = posAttr.count;
          if (vCount < 3) return;
          const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
          if (mat && mat.color) cTmp.copy(mat.color);
          else cTmp.setHex(0xffd56a);
          // Skip ultra-transparent helper planes / invisible proxies
          if (mat && mat.transparent && mat.opacity !== undefined && mat.opacity < 0.20) return;

          if (obj.isInstancedMesh) {
            const ic = obj.count || 0;
            if (ic === 0) return;
            const take = Math.min(ic, ic > 600 ? 320 : (ic > 120 ? 110 : Math.max(8, ic)));
            const step = ic / take;
            for (let k = 0; k < take; k++) {
              const ii = Math.min(ic - 1, Math.floor(k * step + rand() * Math.max(0.5, step * 0.5)));
              obj.getMatrixAt(ii, mTmp);
              const vi = Math.floor(rand() * vCount);
              pTmp.fromBufferAttribute(posAttr, vi).applyMatrix4(mTmp).applyMatrix4(obj.matrixWorld);
              if (!Number.isFinite(pTmp.x) || !Number.isFinite(pTmp.y) || !Number.isFinite(pTmp.z)) continue;
              if (obj.instanceColor) {
                obj.getColorAt(ii, colBuf);
                colBuf.multiply(cTmp);
              } else {
                colBuf.copy(cTmp);
              }
              rawSamples.push(pTmp.x, pTmp.y, pTmp.z, colBuf.r, colBuf.g, colBuf.b);
            }
          } else {
            // Weight each solid mesh so roofs, spires, bridges, stilt houses & peaks ALL get crisp dust detail!
            const take = vCount > 1600 ? 64 : (vCount > 400 ? 34 : (vCount > 80 ? 18 : 8));
            for (let k = 0; k < take; k++) {
              const vi = Math.floor((k / take) * vCount + rand() * (vCount / take)) % vCount;
              pTmp.fromBufferAttribute(posAttr, vi).applyMatrix4(obj.matrixWorld);
              if (!Number.isFinite(pTmp.x) || !Number.isFinite(pTmp.y) || !Number.isFinite(pTmp.z)) continue;
              rawSamples.push(pTmp.x, pTmp.y, pTmp.z, cTmp.r, cTmp.g, cTmp.b);
            }
          }
        });

        // Add crisp dedicated target points for ALL 5 waving Vietnamese Flags across North, Central, South & East Sea!
        const flagDefs = [
          [FLAG_X, 31.2, FLAG_Z, 7.6, 5.1, 150],
          [CITY_X - 14.0, 78.6, CITY_Z - 24.0, 9.0, 6.0, 200],
          [MTN_X, 60.2, MTN_Z - 24.0, 8.2, 5.4, 170],
          [HS_X + 0.2, 10.6, HS_Z - 1.2, 4.4, 3.0, 110],
          [TS_X + 0.2, 12.6, TS_Z - 1.4, 5.0, 3.4, 120]
        ];
        flagDefs.forEach(([fx, fy, fz, fw, fh, cnt]) => {
          for (let i = 0; i < cnt; i++) {
            const u = rand(), v = (rand() - 0.5);
            const isStar = Math.hypot((u - 0.5) * fw, v * fh) < fh * 0.24;
            rawSamples.push(
              fx + u * fw, fy + v * fh, fz + Math.sin(u * 6.0) * 0.35,
              isStar ? 1.0 : 0.92, isStar ? 0.92 : 0.16, isStar ? 0.15 : 0.12
            );
          }
        });

        const totalPool = Math.floor(rawSamples.length / 6);
        const cdTarget = new Float32Array(COSMIC_DUST_N * 3);
        const cdStart = new Float32Array(COSMIC_DUST_N * 3);
        const cdColor = new Float32Array(COSMIC_DUST_N * 3);
        const cdMeta = new Float32Array(COSMIC_DUST_N * 4);
        const cdExtra = new Float32Array(COSMIC_DUST_N * 3);
        const cdPalette = [0xfff8dc, 0xffd56a, 0xff8ab8, 0x67e8f9, 0x3ef095, 0xc4b5fd, 0xffb347];
        const ambCount = Math.floor(COSMIC_DUST_N * 0.09);
        const geoCount = COSMIC_DUST_N - ambCount;

        for (let i = 0; i < COSMIC_DUST_N; i++) {
          const i3 = i * 3, i4 = i * 4;
          const seed = rand();
          let tx = 0, ty = 0, tz = 0, cr = 1, cg = 0.9, cb = 0.7;
          let delay = 0.08, dur = 0.24, islMode = 4, isAmb = 0;

          if (i < geoCount && totalPool > 0) {
            const si = Math.floor(rand() * totalPool) * 6;
            tx = rawSamples[si] + randRange(-0.20, 0.20);
            ty = rawSamples[si + 1] + randRange(-0.20, 0.20);
            tz = rawSamples[si + 2] + randRange(-0.20, 0.20);
            cr = Math.min(1.0, rawSamples[si + 3] * 1.12 + 0.10);
            cg = Math.min(1.0, rawSamples[si + 4] * 1.12 + 0.10);
            cb = Math.min(1.0, rawSamples[si + 5] * 1.12 + 0.10);

            // Identify nearest of the 4 gravity wells: Countryside, City, Mountain, East Sea (HS/TS)!
            const d0 = tx * tx + tz * tz;
            const d1 = (tx - CITY_X) * (tx - CITY_X) + (tz - CITY_Z) * (tz - CITY_Z);
            const d2 = (tx - MTN_X) * (tx - MTN_X) + (tz - MTN_Z) * (tz - MTN_Z);
            const d3 = (tx - EAST_SEA_X) * (tx - EAST_SEA_X) + (tz - EAST_SEA_Z) * (tz - EAST_SEA_Z);
            if (d3 < 1300 && d3 <= d0 && d3 <= d1 && d3 <= d2) {
              islMode = 3;
              delay = 0.06 + Math.min(0.08, Math.sqrt(d3) / 600);
            } else if (d2 <= d0 && d2 <= d1) {
              islMode = 2;
              delay = 0.04 + Math.min(0.09, Math.sqrt(d2) / 900);
            } else if (d1 <= d0) {
              islMode = 1;
              delay = 0.02 + Math.min(0.09, Math.sqrt(d1) / 900);
            } else {
              islMode = 0;
              delay = Math.min(0.09, Math.sqrt(d0) / 900);
            }
            // Strict physical bottom-up crystallization timing: bedrock -> deck -> architecture -> spires!
            if (ty < -2.0) {
              delay += 0.02 + clamp((-ty) / 48.0, 0, 1) * 0.10;
              dur = randRange(0.20, 0.27);
            } else if (ty < 2.8) {
              delay += 0.10 + rand() * 0.11;
              dur = randRange(0.20, 0.27);
            } else if (ty < 28.0) {
              delay += 0.22 + (ty / 28.0) * 0.19 + rand() * 0.07;
              dur = randRange(0.19, 0.26);
            } else {
              delay += 0.35 + clamp((ty - 28.0) / 56.0, 0, 1) * 0.20 + rand() * 0.06;
              dur = randRange(0.18, 0.25);
            }
            delay = clamp(delay, 0.02, 0.66);
          } else {
            // Outer cosmic dust halo swept gently outward by radial solar wind at finale!
            islMode = 4; isAmb = 1;
            const a = rand() * Math.PI * 2, rr = randRange(155, 395);
            tx = WORLD_CX + Math.cos(a) * rr;
            ty = randRange(-44, 130);
            tz = WORLD_CZ + Math.sin(a) * rr * 0.88;
            delay = 0.04 + rand() * 0.30; dur = 0.56;
            tmpColor.setHex(cdPalette[i % cdPalette.length]);
            cr = tmpColor.r; cg = tmpColor.g; cb = tmpColor.b;
          }

          // Vast 3D swirling cosmic dust field (no central orb, no beam, no islands!)
          const sa = rand() * Math.PI * 2;
          const sRad = randRange(130, 445);
          const sFlat = Math.pow(rand(), 1.35) * (rand() > 0.5 ? 1 : -1);
          cdStart[i3] = WORLD_CX + Math.cos(sa) * sRad;
          cdStart[i3 + 1] = 28.0 + sFlat * 180.0 + Math.sin(sa * 2.0) * 24.0;
          cdStart[i3 + 2] = WORLD_CZ + Math.sin(sa) * sRad * 0.90;

          cdTarget[i3] = tx; cdTarget[i3 + 1] = ty; cdTarget[i3 + 2] = tz;
          cdColor[i3] = cr; cdColor[i3 + 1] = cg; cdColor[i3 + 2] = cb;
          cdMeta[i4] = delay;
          cdMeta[i4 + 1] = dur;
          cdMeta[i4 + 2] = seed;
          cdMeta[i4 + 3] = rand() > 0.90 ? randRange(2.55, 3.55) : randRange(1.25, 2.25);
          cdExtra[i3] = randRange(1.1, 2.4) * (seed > 0.5 ? 1.0 : -1.0);
          cdExtra[i3 + 1] = islMode;
          cdExtra[i3 + 2] = isAmb;
        }
        cosmicDustGeo.setAttribute('position', new THREE.BufferAttribute(cdTarget, 3));
        cosmicDustGeo.setAttribute('aStart', new THREE.BufferAttribute(cdStart, 3));
        cosmicDustGeo.setAttribute('aColor', new THREE.BufferAttribute(cdColor, 3));
        cosmicDustGeo.setAttribute('aMeta', new THREE.BufferAttribute(cdMeta, 4));
        cosmicDustGeo.setAttribute('aExtra', new THREE.BufferAttribute(cdExtra, 3));
        cosmicDustGeo.computeBoundingSphere();
      }

      // Strict logical engineering build scheduler across 24s:
      // 1) Foundations lock -> 2) Bridges span across -> 3) Landmarks build bottom-up -> 4) Spires, Flagpoles & Characters!
      function schedulePiecewiseAssembly() {
        const bases = [];
        const bridges = [];
        const actors = [];
        const details = [];
        for (let i = 0; i < asmGroups.length; i++) {
          const it = asmGroups[i];
          if (it.mode === 'spiralRise') bases.push(it);
          else if (it.mode === 'bridgeSpan') bridges.push(it);
          else if (it.delay >= 7.0) actors.push(it);
          else details.push(it);
        }
        // Act 1: 4 Island Foundations stagger organically (Countryside -> City -> Mountain -> East Sea HS/TS)!
        bases.forEach((it, bi) => {
          it.delay = 0.20 + bi * 0.52;
          it.duration = 1.95;
        });
        // Act 1.5: Connective Suspension / Cable Bridges span right after both anchor islands lock!
        bridges.forEach((it, bi) => {
          it.delay = 2.15 + bi * 0.35;
          it.duration = 1.55;
        });
        // Act 2: Individual buildings, stilt houses, obelisks, towers & flora emerge sequentially across [2.2 .. 6.9]
        details.sort((a, b) => a.delay - b.delay);
        const dSpan = details.length > 1 ? 4.7 : 0;
        details.forEach((it, di) => {
          it.delay = 2.2 + (di / Math.max(1, details.length - 1)) * dSpan;
          it.duration = 1.38;
        });
        // Act 3: Flagpoles, centerpiece characters & finale elements
        actors.sort((a, b) => a.delay - b.delay);
        actors.forEach((it, ai) => {
          it.delay = 6.9 + (ai / Math.max(1, actors.length)) * 1.1;
          it.duration = 1.05;
        });
      }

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
      // 11B. ZONE D: "CÂU CHUYỆN NGÀY TẾT QUÊ EM" GRAND COUNTRYSIDE EXPANSION
      // =========================================================================
      const storyCam = {
        active: false, holdChapter: false, chapterIdx: 0, userOrbitedChapter: false,
        t: 0, dur: 2.4, holdT: 0,
        sTheta: 0, eTheta: 0, sPhi: 1.12, ePhi: 1.12, sRad: 140, eRad: 140,
        baseTheta: 0.24, basePhi: 1.12,
        sTx: 0, eTx: 0, sTy: 14.8, eTy: 14.8, sTz: 2, eTz: 2
      };
      const zoneD = {
        nightHalos: [],
        nightEmissiveMats: [],
        wishRibbons: [],
        dinhBanners: [],
        pagodaBellPivot: null,
        bellSwing: 0,
        pagodaSmoke: null,
        swingPivot: null,
        swingBoost: 0,
        tugGroup: null,
        tugTeamA: [],
        tugTeamB: [],
        tugRibbon: null,
        sapPoles: [],
        sapDancers: [],
        riceUniforms: { uTime: { value: 0 }, uWind: { value: 1.0 } },
        riceWaterUni: { uTime: { value: 0 }, uIsDark: { value: isDarkMode ? 1.0 : 0.0 } },
        waterWheel: null,
        wheelDrops: null,
        wheelDropPos: null,
        buffaloTail: null,
        buffaloHead: null,
        fluteBoy: null,
        scarecrowArms: null,
        denKeoQuanDrum: null,
        denKeoQuanGlow: null,
        kitchenSteamMesh: null,
        kitchenSteamPuffs: [],
        kitchenFireCores: [],
        kitchenWrappers: [],
        firecrackerTips: [],
        toHeGlow: null,
        wellWinch: null,
        chicks: [],
        motherHen: null,
        dragonflies: [],
        ducks: [],
        egrets: [],
        shootStars: [],
        shootTimer: 4.5,
        countryFireflyMesh: null,
        countryFireflies: [],
        extraWalkers: [],
        waterLanternHalos: [],
        teaElders: [],
        donGanhGuy: null,
        storyDispose: null,
        updateStoryLang: null,
        setChapter: null,
        // Helpers reused across sub-zones
        addNightHalo(parent, hex, x, y, z, scale = 2.6, op = 0.56) {
          const sp = makeGlowSprite(hex, scale, op);
          sp.position.set(x, y, z);
          sp.visible = isDarkMode;
          parent.add(sp);
          zoneD.nightHalos.push(sp);
          return sp;
        },
        makeStoneLantern(parent, x, y, z, sc = 1.0) {
          const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(sc);
          const sMat = stdMat(0x9e9588, 0.92);
          const base = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.28, 6), sMat)); base.position.y = 0.14;
          const post = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.95, 6), sMat)); post.position.y = 0.72;
          const chamber = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.38), sMat); chamber.position.y = 1.32;
          const coreMat = new THREE.MeshBasicMaterial({ color: isDarkMode ? 0xffd270 : 0x5c4d3e, toneMapped: false });
          zoneD.nightEmissiveMats.push([coreMat, 0xffd270, 0x5c4d3e]);
          const core = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.42), coreMat); core.position.y = 1.32;
          const coreZ = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.26), coreMat); coreZ.position.y = 1.32;
          const cap = enableShadows(new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.32, 6), sMat)); cap.position.y = 1.66;
          g.add(base, post, chamber, core, coreZ, cap);
          zoneD.addNightHalo(g, 0xffbe55, 0, 1.34, 0, 2.1, 0.52);
          parent.add(g);
          return g;
        },
        makeGuardianLion(parent, x, y, z, ry, sc = 1.0) {
          const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(sc);
          const sMat = stdMat(0xb8afa1, 0.88);
          const ped = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 1.35), stdMat(0x988f80, 0.9))); ped.position.y = 0.36;
          const body = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.92), sMat)); body.position.set(0, 1.02, -0.05);
          const chest = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 0.42), sMat); chest.position.set(0, 1.24, 0.28);
          const head = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.56), sMat); head.position.set(0, 1.66, 0.32);
          const mane = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), stdMat(0x9f9688, 0.9)); mane.position.set(0, 1.68, 0.14);
          const pawL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.28), sMat); pawL.position.set(-0.22, 0.9, 0.46);
          const pawR = pawL.clone(); pawR.position.x = 0.22;
          const ball = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), stdMat(0xc49a45, 0.5, 0.3)); ball.position.set(0.22, 0.82, 0.58);
          g.add(ped, body, chest, head, mane, pawL, pawR, ball);
          parent.add(g);
          return g;
        },
        makeUpturnedRoofEaves(parent, w, d, y, colMat) {
          const eaveGeo = new THREE.ConeGeometry(0.32, 1.65, 4);
          eaveGeo.rotateX(Math.PI * 0.28);
          [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
            const ev = new THREE.Mesh(eaveGeo, colMat);
            ev.position.set(sx * w * 0.5, y + 0.32, sz * d * 0.5);
            ev.rotation.y = Math.atan2(sx, sz);
            parent.add(ev);
          });
        }
      };

      // --- 15A. ZONE D1: CHÙA CỔ XUÂN AN, LẦU CHUÔNG ĐẠI HỒNG CHUNG & CÂY ƯỚC NGUYỆN ---
      function buildPagodaHill() {
        const pg = new THREE.Group();
        const baseGround = groundY(PAGODA_X, PAGODA_Z);
        pg.position.set(PAGODA_X, baseGround, PAGODA_Z);
        pg.rotation.y = 0.72; // Facing SE toward the heart of the village

        const stoneLight = stdMat(0xc2b9a7, 0.9);
        const stoneDark = stdMat(0x8e8679, 0.92);
        const redPillar = stdMat(0x9e1b1b, 0.58, 0.06);
        const goldTrim = stdMat(0xd9a738, 0.38, 0.65);
        const jadeRoof = roofJadeMat;

        // 3-Tier Grand Stepped Stone Terrace
        [[13.4, 0.75, 11.4, 0.375], [11.2, 0.7, 9.4, 1.1], [9.2, 0.62, 7.6, 1.76]].forEach(([w, h, d, y], ti) => {
          const tier = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ti % 2 === 0 ? stoneLight : stoneDark), true, true);
          tier.position.y = y; pg.add(tier);
        });
        // Carved Front Staircase with stone dragon balustrades
        for (let s = 0; s < 8; s++) {
          const step = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.28, 0.62), stoneLight));
          step.position.set(0, 0.14 + s * 0.25, 6.2 - s * 0.38);
          pg.add(step);
        }
        [-2.05, 2.05].forEach((bx) => {
          const rail = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.68, 3.6), stoneDark));
          rail.position.set(bx, 1.25, 4.95); rail.rotation.x = -0.58;
          const finialTop = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 5), stoneLight);
          finialTop.position.set(bx, 2.42, 3.5);
          const finialBot = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 5), stoneLight);
          finialBot.position.set(bx, 0.72, 6.45);
          pg.add(rail, finialTop, finialBot);
        });
        // Twin Stone Guardian Lions & 4 Stone Lanterns flanking Pagoda stairs
        zoneD.makeGuardianLion(pg, -3.1, 0.0, 6.8, 0, 0.92);
        zoneD.makeGuardianLion(pg, 3.1, 0.0, 6.8, 0, 0.92);
        zoneD.makeStoneLantern(pg, -4.6, 0.0, 5.9, 1.05);
        zoneD.makeStoneLantern(pg, 4.6, 0.0, 5.9, 1.05);
        zoneD.makeStoneLantern(pg, -4.8, 1.45, 3.6, 0.9);
        zoneD.makeStoneLantern(pg, 4.8, 1.45, 3.6, 0.9);

        // Chùa Tam Bảo Main Sanctuary (2-Tier upturned curved jade roofs!)
        const floorY = 2.08;
        const walls = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.8, 5.0), stdMat(0xf0cb72, 0.82)));
        walls.position.set(0, floorY + 1.9, -0.45);
        pg.add(walls);
        // Ornate front veranda columns
        [-3.2, -1.6, 1.6, 3.2].forEach((px) => {
          const p = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 3.9, 8), redPillar));
          p.position.set(px, floorY + 1.95, 2.4);
          const pBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.24, 8), stoneDark);
          pBase.position.set(px, floorY + 0.12, 2.4);
          pg.add(p, pBase);
        });
        // Gilded Sanctuary Door & Warm Glowing Buddha Altar inside
        const altarGlowMat = new THREE.MeshBasicMaterial({ color: isDarkMode ? 0xffcb5c : 0xd8a13f, toneMapped: false });
        zoneD.nightEmissiveMats.push([altarGlowMat, 0xffcb5c, 0xd8a13f]);
        const sanctFrame = new THREE.Mesh(new THREE.BoxGeometry(2.65, 2.9, 0.22), stdMat(0x6b211a, 0.65));
        sanctFrame.position.set(0, floorY + 1.45, 2.08);
        const sanctGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.45), altarGlowMat);
        sanctGlow.position.set(0, floorY + 1.45, 2.2);
        const buddhaBody = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 7), goldTrim);
        buddhaBody.position.set(0, floorY + 0.9, 2.28);
        const buddhaHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 7, 6), goldTrim);
        buddhaHead.position.set(0, floorY + 1.45, 2.28);
        const buddhaHalo = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.44, 14), basicMat(0xffe066, { double: true, toneMapped: false }));
        buddhaHalo.position.set(0, floorY + 1.45, 2.25);
        zoneD.addNightHalo(pg, 0xffc857, 0, floorY + 1.6, 2.5, 5.2, 0.44);
        pg.add(sanctFrame, sanctGlow, buddhaBody, buddhaHead, buddhaHalo);
        // Lattice side windows
        [-2.25, 2.25].forEach((wx) => {
          const wFrame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 0.16), redPillar);
          wFrame.position.set(wx, floorY + 1.75, 2.08);
          const wGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.08), altarGlowMat);
          wGlow.position.set(wx, floorY + 1.75, 2.17);
          pg.add(wFrame, wGlow);
        });
        // Pagoda Signboard ("CHÙA XUÂN AN")
        const pSign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshBasicMaterial({ map: pagodaSignTex, side: THREE.DoubleSide }));
        pSign.position.set(0, floorY + 3.45, 2.58);
        pg.add(pSign);
        // Tier 1 & Tier 2 Sweeping Curved Jade Pagoda Roofs + Dragon Ridge + Golden Finials
        const roof1 = makeCurvedRoof(9.8, 7.6, 1.85, jadeRoof, 12, 8, 0.72);
        roof1.position.set(0, floorY + 4.35, 0.1);
        zoneD.makeUpturnedRoofEaves(pg, 9.5, 7.3, floorY + 3.7, goldTrim);
        const upperNeck = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.65, 3.6), stdMat(0xdc2626, 0.7)));
        upperNeck.position.set(0, floorY + 5.6, -0.15);
        const roof2 = makeCurvedRoof(6.8, 5.2, 1.75, jadeRoof, 10, 6, 0.68);
        roof2.position.set(0, floorY + 6.95, -0.15);
        zoneD.makeUpturnedRoofEaves(pg, 6.5, 4.9, floorY + 6.4, goldTrim);
        const ridge = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.28, 0.34), goldTrim);
        ridge.position.set(0, floorY + 8.32, -0.15);
        const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), basicMat(0xffe066, { toneMapped: false }));
        jewel.position.set(0, floorY + 8.95, -0.15);
        pg.add(roof1, upperNeck, roof2, ridge, jewel);
        // Hanging Silk Lanterns along front eaves
        [-2.8, -1.4, 1.4, 2.8].forEach((lx) => {
          const lt = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 5), basicMat(0xff2f2f, { toneMapped: false }));
          lt.scale.set(0.95, 1.25, 0.95); lt.position.set(lx, floorY + 3.3, 3.25);
          pg.add(lt);
          zoneD.addNightHalo(pg, 0xff4d3b, lx, floorY + 3.3, 3.25, 2.4, 0.45);
        });
        // Courtyard Bronze Incense Tripod (Lư Hương) with curling smoke!
        const urnPed = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.98, 0.32, 8), stoneDark);
        urnPed.position.set(0, floorY + 0.16, 3.55);
        const urnBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.48, 0.72, 10), stdMat(0x6e542a, 0.42, 0.72));
        urnBowl.position.set(0, floorY + 0.68, 3.55);
        const pSmoke = makeGlowSprite(0xedeae1, 2.6, 0.34);
        pSmoke.material.blending = THREE.NormalBlending;
        pSmoke.position.set(0, floorY + 2.0, 3.55);
        zoneD.pagodaSmoke = pSmoke;
        pg.add(urnPed, urnBowl, pSmoke);
        islandRoot.add(pg);
        registerAsm(pg, 3.0, 2.1, 'rise', baseGround);

        // Red Bell Pavilion (Lầu Chuông) housing swaying Cast Bronze Bell (Đại Hồng Chung)!
        const bellTower = new THREE.Group();
        const btGround = groundY(BELL_X, BELL_Z);
        bellTower.position.set(BELL_X, btGround, BELL_Z);
        bellTower.rotation.y = 0.42;
        const btBase = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 1.35, 8), stoneDark), true, true);
        btBase.position.y = 0.675;
        bellTower.add(btBase);
        [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].forEach(([px, pz]) => {
          const pl = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.4, 7), redPillar));
          pl.position.set(px, 3.55, pz); bellTower.add(pl);
        });
        const btBeam = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.28, 0.3), redPillar);
        btBeam.position.y = 5.65; bellTower.add(btBeam);
        const bellPivot = new THREE.Group();
        bellPivot.position.y = 5.52;
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.72, 5), stdMat(0x5c3420, 0.85));
        rope.position.y = -0.36;
        const bronzeMat = stdMat(0x6d5630, 0.34, 0.82);
        const bellBody = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.92, 1.75, 12), bronzeMat));
        bellBody.position.y = -1.55;
        const bellLip = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.1, 6, 14), goldTrim);
        bellLip.rotation.x = Math.PI / 2; bellLip.position.y = -2.42;
        bellPivot.add(rope, bellBody, bellLip);
        bellTower.add(bellPivot);
        zoneD.pagodaBellPivot = bellPivot;
        const btRoof1 = makeCurvedRoof(5.4, 5.4, 1.55, jadeRoof, 10, 6, 0.65);
        btRoof1.position.y = 6.35;
        const btRoof2 = makeCurvedRoof(3.4, 3.4, 1.4, jadeRoof, 8, 5, 0.62);
        btRoof2.position.y = 7.75;
        const btTip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.15, 6), goldTrim);
        btTip.position.y = 8.95;
        bellTower.add(btRoof1, btRoof2, btTip);
        zoneD.addNightHalo(bellTower, 0xffd27a, 0, 3.8, 0, 4.2, 0.38);
        islandRoot.add(bellTower);
        registerAsm(bellTower, 3.6, 1.9, 'rise', btGround);

        // Sacred Wishing Tree (Cây Ước Nguyện) draped with fluttering red silk wish ribbons
        const wishTree = buildGnarledTree({
          x: PAGODA_X - 9.8, z: PAGODA_Z + 4.8, height: 12.6, canopyR: 5.8, trunkR: 0.72,
          curbR: 2.3, rootSpread: 2.2, leanX: 0.9, leanZ: 0.6, branches: 6, barkHex: 0x4b3120, seedOff: 3.1
        });
        const wishLeafMat = stdMat(0x2f7535, 0.8);
        const wishLeafGeo = new THREE.DodecahedronGeometry(1.4, 0);
        const ribbonMat = basicMat(0xe11d48, { double: true, toneMapped: false });
        const ribbonGeo = new THREE.PlaneGeometry(0.18, 0.92);
        ribbonGeo.translate(0, -0.46, 0);
        wishTree.tipAnchors.forEach((an, ai) => {
          const lf = enableShadows(new THREE.Mesh(wishLeafGeo, wishLeafMat));
          lf.scale.set(1.2, 0.78, 1.15); lf.position.copy(an); wishTree.group.add(lf);
          if (ai % 2 === 0) {
            const rp = new THREE.Group(); rp.position.set(an.x, an.y - 0.55, an.z);
            rp.add(new THREE.Mesh(ribbonGeo, ribbonMat));
            wishTree.group.add(rp);
            zoneD.wishRibbons.push({ p: rp, phase: ai * 0.85 });
          }
        });
        islandRoot.add(wishTree.group);
        registerAsm(wishTree.group, 4.1, 1.9, 'growY', groundY(PAGODA_X - 9.8, PAGODA_Z + 4.8));

        // Monk & 3 Bowing Devotees on Pagoda Steps & Courtyard
        const monk = buildPerson({ aoDai: true, color: 0xb45309, whitePants: true });
        monk.group.position.set(PAGODA_X + 2.8, baseGround + 2.1, PAGODA_Z + 2.5);
        monk.group.rotation.y = 0.72;
        peopleGroup.add(monk.group);
        stationaryPeople.push({ ...monk, role: 'pray', phase: 0.2 });
        [[-1.8, 3.2, 0xdc2626], [0.2, 4.0, 0x0f766e], [2.1, 3.6, 0x9333ea]].forEach(([ox, oz, col], di) => {
          const c = Math.cos(0.72), s = Math.sin(0.72);
          const wx = PAGODA_X + ox * c + oz * s, wz = PAGODA_Z - ox * s + oz * c;
          const dv = buildPerson({ aoDai: di % 2 === 0, color: col, elder: di === 1 });
          dv.group.position.set(wx, baseGround + 2.1, wz);
          dv.group.rotation.y = 0.72 + Math.PI;
          peopleGroup.add(dv.group);
          stationaryPeople.push({ ...dv, role: 'pray', phase: di * 1.1 });
        });
      }

      // --- 15B. ZONE D2: ĐÌNH LÀNG XUÂN & 3 ANIMATED FOLK GAMES (CÂY ĐU, KÉO CO, NHẢY SẠP) ---
      function buildDinhLangAndGames() {
        const dg = new THREE.Group();
        const dinhY = groundY(DINH_X, DINH_Z);
        dg.position.set(DINH_X, dinhY, DINH_Z);
        dg.rotation.y = -0.68; // Facing SW toward the village

        const redCol = stdMat(0x9b1c1c, 0.58);
        const stoneBase = stdMat(0xb6ad9b, 0.9);
        const goldDinh = stdMat(0xd9a738, 0.38, 0.65);

        // Wide Communal Courtyard + Elevated Platform
        const yard = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.45, 11.4), stdMat(0xc9b193, 0.88)), true, true);
        yard.position.y = 0.22; dg.add(yard);
        const plat = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.92, 6.8), stoneBase), true, true);
        plat.position.set(0, 0.88, -1.6); dg.add(plat);
        // Hall back walls & carved open timber front veranda
        const backWall = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(9.8, 3.8, 3.4), stdMat(0xebd2a4, 0.84)));
        backWall.position.set(0, 3.24, -2.55); dg.add(backWall);
        [-4.5, -2.25, 0, 2.25, 4.5].forEach((px) => {
          const p = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.9, 8), redCol));
          p.position.set(px, 3.25, 1.05); dg.add(p);
        });
        // Warm inner hall glow
        const dinhGlowMat = new THREE.MeshBasicMaterial({ color: isDarkMode ? 0xffcb66 : 0x6b4b32, toneMapped: false });
        zoneD.nightEmissiveMats.push([dinhGlowMat, 0xffcb66, 0x6b4b32]);
        const innerGlow = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 2.6), dinhGlowMat);
        innerGlow.position.set(0, 2.95, -0.82); dg.add(innerGlow);
        // Signboard ("ĐÌNH LÀNG XUÂN")
        const dSign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.95), new THREE.MeshBasicMaterial({ map: dinhSignTex, side: THREE.DoubleSide }));
        dSign.position.set(0, 4.75, 1.25); dg.add(dSign);
        // Iconic Sweeping Wide Đình Roof (massive curved terracotta overhang!)
        const dRoof = makeCurvedRoof(14.8, 9.2, 2.9, roofTerracottaMat, 14, 9, 0.95);
        dRoof.position.set(0, 6.25, -1.0); dg.add(dRoof);
        zoneD.makeUpturnedRoofEaves(dg, 14.3, 8.8, 5.1, goldDinh);
        const dRidge = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.34, 0.36), goldDinh);
        dRidge.position.set(0, 8.62, -1.0); dg.add(dRidge);
        // Twin flanking festive red lanterns & Guardian Lions
        [-5.2, -2.6, 2.6, 5.2].forEach((lx) => {
          const lt = new THREE.Mesh(new THREE.SphereGeometry(0.32, 7, 5), basicMat(0xff2f2f, { toneMapped: false }));
          lt.scale.set(0.95, 1.2, 0.95); lt.position.set(lx, 4.2, 2.1); dg.add(lt);
          zoneD.addNightHalo(dg, 0xff5a3d, lx, 4.2, 2.1, 2.8, 0.45);
        });
        zoneD.makeGuardianLion(dg, -4.4, 0.42, 4.2, 0, 0.95);
        zoneD.makeGuardianLion(dg, 4.4, 0.42, 4.2, 0, 0.95);
        // Twin tall red Dinh festival flags (cờ ngũ sắc style)
        [-6.6, 6.6].forEach((fx, fi) => {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 8.4, 6), sharedTimberMat);
          pole.position.set(fx, 4.2, 3.8); dg.add(pole);
          const pivot = new THREE.Group(); pivot.position.set(fx, 7.9, 3.8);
          const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.8), basicMat(fi === 0 ? 0xdc2626 : 0xf59e0b, { double: true, toneMapped: false }));
          banner.position.set(0.62, -1.1, 0); pivot.add(banner);
          dg.add(pivot); zoneD.dinhBanners.push({ p: pivot, phase: fi * 1.7 });
        });
        islandRoot.add(dg);
        registerAsm(dg, 3.2, 2.0, 'rise', dinhY);

        // === Folk Game 1: Animated Bamboo Swing (Cây Đu Tre) with 2 Áo Dài riders! ===
        const swingG = new THREE.Group();
        const swY = groundY(SWING_X, SWING_Z);
        swingG.position.set(SWING_X, swY, SWING_Z); swingG.rotation.y = -0.55;
        const bambooP = stdMat(0x7c9a45, 0.74);
        [[-2.4, -2.0], [2.4, -2.0], [-2.4, 2.0], [2.4, 2.0]].forEach(([bx, bz]) => {
          const len = 8.4;
          const pole = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, len, 6), bambooP));
          pole.position.set(bx * 0.52, 3.9, bz * 0.52);
          pole.rotation.z = bx > 0 ? 0.28 : -0.28;
          pole.rotation.x = bz > 0 ? -0.24 : 0.24;
          swingG.add(pole);
        });
        const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 6), bambooP);
        topBar.rotation.z = Math.PI / 2; topBar.position.y = 7.6; swingG.add(topBar);
        const pivot = new THREE.Group(); pivot.position.y = 7.55;
        const ropeMat = stdMat(0x8c6d46, 0.85);
        [-0.55, 0.55].forEach((rx) => {
          const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 5.7, 4), ropeMat);
          rp.position.set(rx, -2.85, 0); pivot.add(rp);
        });
        const seat = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.14, 0.58), stdMat(0x7c4f2d, 0.82));
        seat.position.y = -5.7; pivot.add(seat);
        const r1 = buildPerson({ aoDai: true, color: 0xec4899, whitePants: true });
        r1.group.position.set(-0.34, -5.62, 0); r1.group.rotation.y = Math.PI * 0.5;
        r1.armL.rotation.x = -1.6; r1.armR.rotation.x = -1.6;
        const r2 = buildPerson({ aoDai: true, color: 0x06b6d4, whitePants: true });
        r2.group.position.set(0.34, -5.62, 0); r2.group.rotation.y = -Math.PI * 0.5;
        r2.armL.rotation.x = -1.6; r2.armR.rotation.x = -1.6;
        pivot.add(r1.group, r2.group);
        swingG.add(pivot);
        zoneD.swingPivot = pivot;
        islandRoot.add(swingG);
        registerAsm(swingG, 4.4, 1.6, 'rise', swY);

        // === Folk Game 2: Animated Tug-of-War (Kéo Co) with 2 leaning teams of 3! ===
        const tugG = new THREE.Group();
        const tY = groundY(TUG_X, TUG_Z);
        tugG.position.set(TUG_X, tY + 0.08, TUG_Z); tugG.rotation.y = 0.28;
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 9.2, 6), stdMat(0xb5915e, 0.88));
        rope.rotation.z = Math.PI / 2; rope.position.y = 0.92;
        const tRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.68, 0.14), basicMat(0xda251d, { toneMapped: false }));
        tRibbon.position.set(0, 0.68, 0);
        tugG.add(rope, tRibbon);
        zoneD.tugRibbon = tRibbon;
        const teamACols = [0xdc2626, 0x0f766e, 0xd97706];
        const teamBCols = [0x1d4ed8, 0x9333ea, 0x15803d];
        for (let k = 0; k < 3; k++) {
          const pA = buildPerson({ color: teamACols[k], aoDai: k === 1 });
          pA.group.position.set(-2.0 - k * 1.15, 0, k % 2 === 0 ? 0.22 : -0.22);
          pA.group.rotation.y = Math.PI / 2; pA.group.rotation.z = 0.22;
          pA.armL.rotation.x = -1.25; pA.armR.rotation.x = -1.25;
          tugG.add(pA.group); zoneD.tugTeamA.push(pA);
          const pB = buildPerson({ color: teamBCols[k], nonLa: k === 0 });
          pB.group.position.set(2.0 + k * 1.15, 0, k % 2 === 0 ? -0.22 : 0.22);
          pB.group.rotation.y = -Math.PI / 2; pB.group.rotation.z = -0.22;
          pB.armL.rotation.x = -1.25; pB.armR.rotation.x = -1.25;
          tugG.add(pB.group); zoneD.tugTeamB.push(pB);
        }
        zoneD.tugGroup = tugG;
        islandRoot.add(tugG);
        registerAsm(tugG, 4.9, 1.5, 'pop', tY + 0.08);

        // === Folk Game 3: Animated Bamboo Pole Dance (Nhảy Sạp) ===
        const sapG = new THREE.Group();
        const sapY = groundY(SAP_X, SAP_Z);
        sapG.position.set(SAP_X, sapY + 0.06, SAP_Z); sapG.rotation.y = 0.45;
        [-1.8, 1.8].forEach((sx) => {
          const sleeper = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 2.8), sharedTimberMat);
          sleeper.position.set(sx, 0.1, 0); sapG.add(sleeper);
        });
        [-0.75, -0.25, 0.25, 0.75].forEach((pz, pi) => {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 4.5, 5), bambooP);
          pole.rotation.z = Math.PI / 2; pole.position.set(0, 0.24, pz);
          sapG.add(pole); zoneD.sapPoles.push({ m: pole, baseZ: pz, idx: pi });
        });
        [-2.35, 2.35].forEach((cx, ci) => {
          const cl = buildPerson({ color: ci === 0 ? 0xbe185d : 0x0f766e, nonLa: true });
          cl.group.position.set(cx, -0.18, 0); cl.group.rotation.y = ci === 0 ? Math.PI / 2 : -Math.PI / 2;
          cl.legL.rotation.x = -1.25; cl.legR.rotation.x = -1.25;
          cl.armL.rotation.x = -0.9; cl.armR.rotation.x = -0.9;
          sapG.add(cl.group);
        });
        [-0.45, 0.45].forEach((dx, di) => {
          const dn = buildPerson({ aoDai: true, color: di === 0 ? 0xf59e0b : 0xec4899, whitePants: true });
          dn.group.position.set(dx, 0.08, di === 0 ? 0.0 : -0.12);
          dn.armL.rotation.z = 0.85; dn.armR.rotation.z = -0.85;
          sapG.add(dn.group); zoneD.sapDancers.push({ p: dn, phase: di * Math.PI });
        });
        islandRoot.add(sapG);
        registerAsm(sapG, 5.1, 1.5, 'pop', sapY + 0.06);
      }

      // --- 15C. ZONE D3: CÁNH ĐỒNG LÚA XUÂN, CON TRÂU, MỤC ĐỒNG, GUỒNG NƯỚC TRE & CHÒI LÁ ---
      function makeBananaCluster(x, z, sc = 1.0) {
        const bg = new THREE.Group();
        const gy = groundY(x, z);
        bg.position.set(x, gy, z); bg.scale.setScalar(sc);
        const trunkMat = stdMat(0x5f8f38, 0.8);
        const leafMat = new THREE.MeshBasicMaterial({ map: bananaLeafTex, alphaTest: 0.34, side: THREE.DoubleSide });
        const leafGeo = new THREE.PlaneGeometry(1.15, 3.2, 2, 6);
        const lp = leafGeo.attributes.position;
        for (let i = 0; i < lp.count; i++) {
          const ly = lp.getY(i) + 1.6;
          lp.setY(i, ly);
          lp.setZ(i, Math.pow(Math.max(0, ly / 3.2), 1.8) * 1.35);
        }
        leafGeo.computeVertexNormals();
        [[0, 0, 1.0], [0.65, 0.55, 0.78], [-0.55, 0.45, 0.72]].forEach(([ox, oz, s], ki) => {
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.22 * s, 2.5 * s, 6), trunkMat);
          stem.position.set(ox, 1.25 * s, oz); bg.add(stem);
          const n = ki === 0 ? 7 : 5;
          for (let f = 0; f < n; f++) {
            const lf = new THREE.Mesh(leafGeo, leafMat);
            lf.position.set(ox, 2.3 * s, oz);
            lf.rotation.set(0.35 + (f % 2) * 0.22, (f / n) * Math.PI * 2 + ki, 0);
            lf.scale.setScalar(s * randRange(0.85, 1.15));
            bg.add(lf);
          }
        });
        return bg;
      }

      function buildRiceTerracesAndCountryside() {
        const rg = new THREE.Group();
        const bundMat = stdMat(0x6e5b3f, 0.94);
        const paddyWaterMat = new THREE.ShaderMaterial({
          uniforms: zoneD.riceWaterUni,
          vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: `
            uniform float uTime; uniform float uIsDark; varying vec2 vUv;
            void main(){
              float rip = sin(vUv.x * 26.0 + uTime * 1.8) * cos(vUv.y * 18.0 - uTime * 1.3) * 0.5 + 0.5;
              vec3 d = mix(vec3(0.18, 0.46, 0.34), vec3(0.46, 0.76, 0.68), rip * 0.45);
              vec3 n = mix(vec3(0.05, 0.14, 0.22), vec3(0.16, 0.34, 0.44), rip * 0.4);
              gl_FragColor = vec4(mix(d, n, uIsDark), 0.86);
            }
          `,
          transparent: true, depthWrite: false
        });

        // 3 Stepped Flooded Emerald/Golden Rice Terraces (Ruộng Bậc Thang!)
        const tiers = [
          { x: RICE_X + 3.2, z: RICE_Z - 5.2, w: 10.6, d: 7.4, y: 0.45, tint: 0x5ea637 },
          { x: RICE_X - 1.2, z: RICE_Z + 1.8, w: 11.4, d: 8.2, y: 0.85, tint: 0x7cb836 },
          { x: RICE_X + 1.8, z: RICE_Z + 8.6, w: 9.8, d: 6.2, y: 0.55, tint: 0xc2b235 }
        ];
        const stalkItems = [];
        tiers.forEach((tr) => {
          const gy = groundY(tr.x, tr.z);
          const bund = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(tr.w + 0.9, 0.65, tr.d + 0.9), bundMat), false, true);
          bund.position.set(tr.x, gy + tr.y * 0.4, tr.z);
          const water = new THREE.Mesh(new THREE.PlaneGeometry(tr.w, tr.d), paddyWaterMat);
          water.rotation.x = -Math.PI / 2;
          water.position.set(tr.x, gy + tr.y * 0.4 + 0.35, tr.z);
          rg.add(bund, water);
          const cols = Math.floor(tr.w / (isMobile ? 0.92 : 0.68));
          const rows = Math.floor(tr.d / (isMobile ? 0.92 : 0.68));
          for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            const sx = tr.x + ((c + 0.5) / cols - 0.5) * (tr.w - 0.6) + randRange(-0.18, 0.18);
            const sz = tr.z + ((r + 0.5) / rows - 0.5) * (tr.d - 0.6) + randRange(-0.18, 0.18);
            stalkItems.push({ x: sx, y: gy + tr.y * 0.4 + 0.35, z: sz, sc: randRange(0.75, 1.25), ry: rand() * Math.PI, tint: tr.tint });
          }
        });

        // GPU Wind-Rippled Rice Stalks InstancedMesh (1 draw call for 1,200+ stalks!)
        const stalkGeo = new THREE.ConeGeometry(0.11, 1.15, 4);
        stalkGeo.translate(0, 0.575, 0);
        const riceMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        riceMat.customProgramCacheKey = () => 'tet_rice_wind';
        riceMat.onBeforeCompile = (sh) => {
          sh.uniforms.uTime = zoneD.riceUniforms.uTime;
          sh.uniforms.uWind = zoneD.riceUniforms.uWind;
          sh.vertexShader = 'uniform float uTime;\nuniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\nvec4 wp=instanceMatrix*vec4(0.,0.,0.,1.);float sway=sin(uTime*2.1+wp.x*0.42+wp.z*0.35)*0.22*uWind*smoothstep(0.0,1.0,position.y);transformed.x+=sway;');
        };
        const riceMesh = new THREE.InstancedMesh(stalkGeo, riceMat, stalkItems.length);
        stalkItems.forEach((st, i) => {
          tmpDummy.position.set(st.x, st.y, st.z); tmpDummy.rotation.set(0, st.ry, 0);
          tmpDummy.scale.set(1.0, st.sc, 1.0); tmpDummy.updateMatrix();
          riceMesh.setMatrixAt(i, tmpDummy.matrix);
          tmpColor.setHex(st.tint).offsetHSL(randRange(-0.02, 0.02), randRange(-0.04, 0.04), randRange(-0.05, 0.06));
          riceMesh.setColorAt(i, tmpColor);
        });
        riceMesh.instanceMatrix.needsUpdate = true;
        if (riceMesh.instanceColor) riceMesh.instanceColor.needsUpdate = true;
        rg.add(riceMesh);

        // Bamboo Stilt Watch Hut (Chòi Lá Canh Lúa)
        const hutX = RICE_X + 6.8, hutZ = RICE_Z + 1.5, hutY = groundY(hutX, hutZ);
        const hut = new THREE.Group(); hut.position.set(hutX, hutY, hutZ); hut.rotation.y = 1.45;
        const thatchMat = stdMat(0xc4a459, 0.92);
        [[-1.3, -1.1], [1.3, -1.1], [-1.3, 1.1], [1.3, 1.1]].forEach(([px, pz]) => {
          const st = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 5), sharedTimberMat);
          st.position.set(px, 1.8, pz); hut.add(st);
        });
        const hFloor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 2.8), stdMat(0x8c5a32, 0.86));
        hFloor.position.y = 1.35;
        const hRoof = enableShadows(new THREE.Mesh(new THREE.ConeGeometry(2.85, 1.75, 4), thatchMat));
        hRoof.rotation.y = Math.PI / 4; hRoof.position.y = 4.2;
        hut.add(hFloor, hRoof);
        rg.add(hut);

        // Charming Sculpted Water Buffalo (Con Trâu) grazing by the rice bund!
        const buf = new THREE.Group();
        const bx = RICE_X - 5.2, bz = RICE_Z + 9.2, by = groundY(bx, bz);
        buf.position.set(bx, by + 0.08, bz); buf.rotation.y = 0.85;
        const bufMat = stdMat(0x3a3e47, 0.82);
        const hornMat = stdMat(0xd6d0c4, 0.65);
        const bBody = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.98, 2.05), bufMat));
        bBody.position.y = 1.02;
        const bHump = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.82), bufMat);
        bHump.position.set(0, 1.54, 0.46);
        const bHeadWrap = new THREE.Group(); bHeadWrap.position.set(0, 1.24, 1.08);
        const bHead = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.92), bufMat); bHead.position.set(0, 0, 0.36);
        const bSnout = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.36, 0.32), stdMat(0x282b33, 0.72)); bSnout.position.set(0, -0.08, 0.82);
        [-1, 1].forEach((side) => {
          const hc = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.28, 0.2, 0.14),
            new THREE.Vector3(side * 0.82, 0.44, -0.14),
            new THREE.Vector3(side * 0.72, 0.66, -0.52)
          ]);
          bHeadWrap.add(new THREE.Mesh(new THREE.TubeGeometry(hc, 8, 0.075, 5, false), hornMat));
        });
        bHeadWrap.add(bHead, bSnout);
        zoneD.buffaloHead = bHeadWrap;
        [[-0.36, 0.68], [0.36, 0.68], [-0.36, -0.68], [0.36, -0.68]].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.78, 6), bufMat);
          leg.position.set(lx, 0.39, lz); buf.add(leg);
        });
        const bTail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.78, 5), bufMat);
        bTail.position.set(0, 0.92, -1.16); bTail.rotation.x = 0.42;
        zoneD.buffaloTail = bTail;
        buf.add(bBody, bHump, bHeadWrap, bTail);
        rg.add(buf);

        // Golden Hayrick (Cây Rơm Vàng) + Herding Boy (Mục Đồng) playing bamboo flute!
        const hayX = RICE_X - 3.0, hayZ = RICE_Z + 12.6, hayY = groundY(hayX, hayZ);
        const hayBase = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.65, 1.65, 9), thatchMat));
        hayBase.position.set(hayX, hayY + 0.82, hayZ);
        const hayTop = enableShadows(new THREE.Mesh(new THREE.ConeGeometry(1.62, 1.85, 9), stdMat(0xdcb854, 0.94)));
        hayTop.position.set(hayX, hayY + 2.52, hayZ);
        rg.add(hayBase, hayTop);
        const fluteBoy = buildPerson({ child: true, nonLa: true, color: 0x0f766e });
        fluteBoy.group.position.set(hayX + 1.4, hayY + 0.28, hayZ + 0.55);
        fluteBoy.group.rotation.y = 0.9;
        fluteBoy.legL.rotation.x = -1.15; fluteBoy.legR.rotation.x = -1.15;
        fluteBoy.armL.rotation.x = -1.25; fluteBoy.armR.rotation.x = -1.25;
        const flute = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 5), stdMat(0xc4a259, 0.7));
        flute.rotation.z = Math.PI / 2; flute.position.set(0.18, 1.4, 0.28);
        fluteBoy.group.add(flute);
        rg.add(fluteBoy.group);
        zoneD.fluteBoy = fluteBoy;

        // Cute Scarecrow (Bù Nhìn) in Nón Lá standing guard in the rice terrace!
        const scG = new THREE.Group();
        scG.position.set(RICE_X + 2.6, groundY(RICE_X + 2.6, RICE_Z - 5.2) + 0.48, RICE_Z - 5.2);
        const scPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.35, 5), sharedTimberMat); scPole.position.y = 1.18;
        const scCross = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.65, 5), sharedTimberMat);
        scCross.rotation.z = Math.PI / 2; scCross.position.y = 1.68;
        const scShirt = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.28), stdMat(0x2563eb, 0.82)); scShirt.position.y = 1.52;
        const scHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 5), thatchMat); scHead.position.y = 2.08;
        const scHat = new THREE.Mesh(nonLaGeo, nonLaMat); scHat.position.y = 2.34;
        scG.add(scPole, scCross, scShirt, scHead, scHat);
        zoneD.scarecrowArms = scCross;
        rg.add(scG);

        // Banana Tree Clusters (Cụm Chuối Quê) around rural hut & well
        rg.add(makeBananaCluster(RICE_X + 8.6, RICE_Z + 5.8, 1.1));
        rg.add(makeBananaCluster(RICE_X - 7.8, RICE_Z - 4.2, 1.0));
        rg.add(makeBananaCluster(WELL_X + 4.8, WELL_Z + 2.4, 0.95));
        islandRoot.add(rg);
        registerAsm(rg, 3.3, 1.9, 'rise', 0);

        // Iconic Turning Bamboo Waterwheel (Guồng Nước Tre) dipping right into the West River!
        const whG = new THREE.Group();
        const whZ = riverZ(WHEEL_X) - RIVER_HALF_W + 1.35;
        whG.position.set(WHEEL_X, 1.85, whZ);
        const wFrameMat = stdMat(0x6e4f2d, 0.86);
        [-1.35, 1.35].forEach((fx) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 4.4, 6), wFrameMat);
          post.position.set(fx, -0.35, -0.65); post.rotation.x = 0.25; whG.add(post);
        });
        const wheelSpin = new THREE.Group();
        const rimGeo = new THREE.TorusGeometry(2.65, 0.12, 6, 18);
        const rim1 = new THREE.Mesh(rimGeo, stdMat(0x8c6d3e, 0.78)); rim1.position.z = -0.35;
        const rim2 = rim1.clone(); rim2.position.z = 0.35;
        wheelSpin.add(rim1, rim2);
        const cupMat = stdMat(0x7c9a45, 0.74);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 5.2, 5), stdMat(0x8c6d3e, 0.8));
          spoke.rotation.z = a; wheelSpin.add(spoke);
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.82, 6), cupMat);
          cup.rotation.x = Math.PI / 2; cup.position.set(Math.cos(a) * 2.65, Math.sin(a) * 2.65, 0);
          wheelSpin.add(cup);
        }
        whG.add(wheelSpin);
        zoneD.waterWheel = wheelSpin;
        const wdCount = 32;
        const wdPos = new Float32Array(wdCount * 3);
        const wdGeo = new THREE.BufferGeometry(); wdGeo.setAttribute('position', new THREE.BufferAttribute(wdPos, 3));
        const wdPts = new THREE.Points(wdGeo, new THREE.PointsMaterial({ color: 0xe6fbff, size: 0.42, transparent: true, opacity: 0.76, depthWrite: false }));
        wdPts.frustumCulled = false;
        zoneD.wheelDrops = wdGeo; zoneD.wheelDropPos = wdPos;
        whG.add(wdPts);
        islandRoot.add(whG);
        registerAsm(whG, 4.2, 1.7, 'rise', 1.85);
      }

      // --- 15D. ZONE D4: XƯỞNG GÓI BÁNH CHƯNG, ĐÈN KÉO QUÂN & PHỐ ẨM THỰC ĐÊM ---
      function buildTetKitchenAndFoodMarket() {
        const kg = new THREE.Group();
        const kY = groundY(KITCHEN_X, KITCHEN_Z);
        kg.position.set(KITCHEN_X, kY, KITCHEN_Z);
        kg.rotation.y = -1.2;

        // Rustic Open Bamboo Awning over Bánh Chưng Wrapping Yard
        const deck = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.2, 7.6), stdMat(0xc49a6c, 0.88)), false, true);
        deck.position.y = 0.1; kg.add(deck);
        [[-4.4, -3.4], [4.4, -3.4], [-4.4, 3.4], [4.4, 3.4]].forEach(([px, pz]) => {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.4, 6), sharedTimberMat);
          p.position.set(px, 1.8, pz); kg.add(p);
        });
        const kRoof = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.18, 8.2), stdMat(0xb8864b, 0.9)));
        kRoof.position.y = 3.5; kg.add(kRoof);
        // Hanging warm workshop bulbs
        [-3.0, 0, 3.0].forEach((lx) => {
          const bl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 5), basicMat(0xffd268, { toneMapped: false }));
          bl.position.set(lx, 3.12, 0); kg.add(bl);
          zoneD.addNightHalo(kg, 0xffbe55, lx, 3.12, 0, 2.8, 0.45);
        });
        // Woven sedge mats + green lá dong + sticky rice + finished Bánh Chưng & Bánh Tét!
        const mat1 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.05, 2.8), stdMat(0xd9b87a, 0.92));
        mat1.position.set(-2.0, 0.22, -0.4); kg.add(mat1);
        const dongLeafMat = stdMat(0x2e7d32, 0.72);
        for (let i = 0; i < 6; i++) {
          const bc = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.26, 0.55), dongLeafMat);
          bc.position.set(-2.8 + (i % 3) * 0.65, 0.36 + Math.floor(i / 3) * 0.26, -0.9); kg.add(bc);
        }
        for (let i = 0; i < 3; i++) {
          const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.72, 7), dongLeafMat);
          bt.rotation.z = Math.PI / 2; bt.position.set(-1.1, 0.38 + i * 0.2, -0.1); kg.add(bt);
        }
        const riceBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.28, 0.3, 8), stdMat(0xf8fafc, 0.42));
        riceBowl.position.set(-2.6, 0.38, 0.32); kg.add(riceBowl);
        // 2 Boiling Copper Cauldrons over glowing firewood!
        [1.4, 3.2].forEach((cx, ci) => {
          const fire = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), basicMat(0xff7b1a, { toneMapped: false }));
          fire.position.set(cx, 0.45, 0.6); kg.add(fire);
          zoneD.kitchenFireCores.push(fire);
          zoneD.addNightHalo(kg, 0xff8c2b, cx, 0.72, 0.6, 3.0, 0.5);
          const pot = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.68, 0.85, 10), stdMat(ci === 0 ? 0xb45309 : 0x374151, 0.42, 0.65)));
          pot.position.set(cx, 0.92, 0.6); kg.add(pot);
          const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.12, 10), stdMat(0x5b616b, 0.45, 0.6));
          lid.position.set(cx, 1.38, 0.6); kg.add(lid);
        });
        // 4 Seated Villagers wrapping Bánh Chưng
        [[-3.1, -1.65, 0.3, 0xb91c1c], [-1.0, -1.65, -0.4, 0x0f766e], [-3.2, 0.75, 2.2, 0xd97706], [-0.9, 0.82, 2.9, 0xbe185d]].forEach(([ox, oz, ry, col], wi) => {
          const p = buildPerson({ color: col, nonLa: wi % 2 === 0, elder: wi === 0 });
          p.group.position.set(ox, 0.08, oz); p.group.rotation.y = ry;
          p.legL.rotation.x = -1.2; p.legR.rotation.x = -1.2;
          p.armL.rotation.x = -0.9; p.armR.rotation.x = -0.9;
          kg.add(p.group); zoneD.kitchenWrappers.push({ p, phase: wi * 1.1 });
        });
        // Rising kitchen steam puffs InstancedMesh
        const ksCount = isMobile ? 10 : 16;
        const ksMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.32, 0), basicMat(0xf5f5f5, { op: 0.42, depthWrite: false, toneMapped: false }), ksCount);
        ksMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        zoneD.kitchenSteamMesh = ksMesh;
        zoneD.kitchenSteamPuffs = Array.from({ length: ksCount }, (_, i) => ({ phase: i / ksCount, potIdx: i % 2 }));
        kg.add(ksMesh);
        islandRoot.add(kg);
        registerAsm(kg, 3.8, 1.7, 'rise', kY);

        // === Giant Spinning Đèn Kéo Quân Lantern Pavilion (2027 Đinh Mùi Shadow Carousel!) ===
        const pav = new THREE.Group();
        const pvY = groundY(LANTERN_PAV_X, LANTERN_PAV_Z);
        pav.position.set(LANTERN_PAV_X, pvY, LANTERN_PAV_Z);
        const pvBase = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.82, 6), stdMat(0xa89f8e, 0.9)));
        pvBase.position.y = 0.41; pav.add(pvBase);
        const lacqRed = stdMat(0x9b1c1c, 0.5), lacqGold = stdMat(0xd9a738, 0.35, 0.65);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 5.2, 6), lacqRed);
          post.position.set(Math.cos(a) * 1.85, 3.4, Math.sin(a) * 1.85);
          pav.add(post);
        }
        // Rotating painted silk drum (Đèn Kéo Quân!)
        const drumMat = new THREE.MeshBasicMaterial({ map: denKeoQuanTex, side: THREE.DoubleSide, toneMapped: false });
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.68, 3.6, 6, 1, true), drumMat);
        drum.position.y = 3.55; pav.add(drum);
        zoneD.denKeoQuanDrum = drum;
        const innerCore = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 2.2, 8), basicMat(0xfff0b0, { op: 0.72, toneMapped: false }));
        innerCore.position.y = 3.55; pav.add(innerCore);
        zoneD.denKeoQuanGlow = zoneD.addNightHalo(pav, 0xffb84d, 0, 3.55, 0, 8.8, 0.52);
        const pvCap = enableShadows(new THREE.Mesh(new THREE.ConeGeometry(2.95, 1.9, 6), lacqRed));
        pvCap.position.y = 6.95;
        const pvTrim = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.12, 6, 6), lacqGold);
        pvTrim.rotation.x = Math.PI / 2; pvTrim.position.y = 6.02;
        const pvFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), basicMat(0xffe066, { toneMapped: false }));
        pvFinial.position.y = 8.15;
        pav.add(pvCap, pvTrim, pvFinial);
        islandRoot.add(pav);
        registerAsm(pav, 4.3, 1.8, 'rise', pvY);

        // === 3 Night Food Market Stalls (Phở Nóng Đêm, Mứt Tết Quê, Tò He Dân Gian!) ===
        const foodSpecs = [
          { x: 43.2, z: 1.5, ry: -1.45, sign: phoSignTex, awn: 0xb91c1c, kind: 'pho' },
          { x: 43.8, z: 11.4, ry: -1.75, sign: mutSignTex, awn: 0xd97706, kind: 'mut' },
          { x: 54.0, z: 8.8, ry: -2.05, sign: toHeSignTex, awn: 0x0f766e, kind: 'tohe' }
        ];
        foodSpecs.forEach((fs, fi) => {
          const fg = new THREE.Group();
          const fy = groundY(fs.x, fs.z);
          fg.position.set(fs.x, fy, fs.z); fg.rotation.y = fs.ry;
          const tbl = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.88, 1.5), stdMat(0x7c4f2d, 0.82))); tbl.position.y = 0.44;
          const awn = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.14, 2.2), stdMat(fs.awn, 0.72))); awn.position.set(0, 2.65, 0.1); awn.rotation.x = 0.18;
          const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 0.7), new THREE.MeshBasicMaterial({ map: fs.sign, side: THREE.DoubleSide }));
          sign.position.set(0, 2.95, 1.05); fg.add(sign);
          [[-1.55, -0.65], [1.55, -0.65], [-1.55, 0.65], [1.55, 0.65]].forEach(([px, pz]) => {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.65, 5), sharedTimberMat);
            post.position.set(px, 1.32, pz); fg.add(post);
          });
          if (fs.kind === 'pho') {
            const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.42, 0.62, 10), stdMat(0x9ca3af, 0.35, 0.78)); pot.position.set(-0.85, 1.18, 0);
            [-0.1, 0.5, 1.05].forEach((bx) => {
              const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.16, 8), stdMat(0xf8fafc, 0.4)); bowl.position.set(bx, 0.96, 0.15); fg.add(bowl);
            });
            fg.add(pot);
          } else if (fs.kind === 'mut') {
            const mCols = [0xef4444, 0xf59e0b, 0x22c55e, 0xec4899, 0xfef08a];
            mCols.forEach((mc, mi) => {
              const box = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.16, 7), stdMat(mc, 0.62));
              box.position.set(-1.1 + mi * 0.55, 0.98, 0.08 * (mi % 2 ? 1 : -1)); fg.add(box);
            });
          } else {
            // Colorful miniature Tò He folk figurines perched on bamboo sticks!
            const tCols = [0xef4444, 0xfacc15, 0x22c55e, 0x3b82f6, 0xec4899, 0xf97316, 0xa855f7];
            tCols.forEach((tc, ti) => {
              const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.65, 4), stdMat(0xc4954a, 0.8));
              st.position.set(-0.9 + ti * 0.3, 1.2, 0);
              const fig = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), basicMat(tc, { toneMapped: false }));
              fig.position.set(-0.9 + ti * 0.3, 1.54 + (ti % 2) * 0.1, 0); fg.add(st, fig);
            });
          }
          // Glowing lightbulb string + hanging firecracker strip
          [-1.2, 0, 1.2].forEach((lx) => {
            const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 5, 4), basicMat(0xffe082, { toneMapped: false }));
            b.position.set(lx, 2.38, 0.92); fg.add(b);
          });
          zoneD.addNightHalo(fg, 0xffc864, 0, 2.15, 0.75, 3.6, 0.42);
          const fcPivot = new THREE.Group(); fcPivot.position.set(1.65, 2.45, 0.95);
          for (let f = 0; f < 5; f++) {
            const fc = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 5), basicMat(f === 4 ? 0xffe066 : 0xda251d, { toneMapped: false }));
            fc.position.y = -f * 0.16; fcPivot.add(fc);
            if (f === 4) zoneD.firecrackerTips.push({ m: fc, phase: fi * 1.9 });
          }
          fg.add(tbl, awn, fcPivot);
          // Vendor + 1 hungry guest
          const vendor = buildPerson({ color: fs.awn, nonLa: fi % 2 === 0 });
          vendor.group.position.set(0, 0.08, -1.05); fg.add(vendor.group);
          const guest = buildPerson({ color: [0x1d4ed8, 0x15803d, 0xbe185d][fi], child: fi === 2 });
          guest.group.position.set(0.3, 0.08, 1.28); guest.group.rotation.y = Math.PI; fg.add(guest.group);
          islandRoot.add(fg);
          registerAsm(fg, 4.5 + fi * 0.25, 1.5, 'rise', fy);
        });
      }

      // --- 15E. ZONE D5: CÂY ĐA CỔ THỤ, GIẾNG LÀNG, QUÁN CHÈ XANH, CỔNG CHÀO LỚN & ĐÀN GÀ ---
      function buildSouthBanyanWellAndGate() {
        const sg = new THREE.Group();

        // Colossal Ancient Banyan Tree (Cây Đa Cổ Thụ) with sprawling canopy & 16 hanging aerial roots!
        const banyan = buildGnarledTree({
          x: BANYAN_X, z: BANYAN_Z, height: 15.8, canopyR: 8.6, trunkR: 1.48,
          curbR: 4.1, rootSpread: 3.6, leanX: -0.6, leanZ: 0.45, branches: 8, barkHex: 0x4f3d2e, seedOff: 4.2
        });
        const bLeafMat = stdMat(0x2f6b2e, 0.84);
        const bLeafGeo = new THREE.DodecahedronGeometry(2.05, 0);
        const aRootMat = stdMat(0x5b4634, 0.9);
        banyan.tipAnchors.forEach((an, ai) => {
          const lf = enableShadows(new THREE.Mesh(bLeafGeo, bLeafMat));
          lf.scale.set(randRange(1.2, 1.65), randRange(0.55, 0.82), randRange(1.15, 1.55));
          lf.position.copy(an); banyan.group.add(lf);
          if (ai < 16 && an.y > 4.5 && an.y < 11.0) {
            const rootLen = an.y;
            const rt = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, rootLen, 5), aRootMat);
            rt.position.set(an.x * 0.92, rootLen * 0.5, an.z * 0.92);
            rt.rotation.z = randRange(-0.08, 0.08);
            banyan.group.add(rt);
          }
        });
        islandRoot.add(banyan.group);
        registerAsm(banyan.group, 3.5, 2.0, 'growY', groundY(BANYAN_X, BANYAN_Z));

        // Mossy Stone Village Well (Giếng Làng) with wooden A-frame winch & bucket
        const wg = new THREE.Group();
        const wy = groundY(WELL_X, WELL_Z);
        wg.position.set(WELL_X, wy, WELL_Z);
        const wellWall = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.55, 0.98, 12, 1, true), stdMat(0x8a8275, 0.94, 0, { double: true })));
        wellWall.position.y = 0.49;
        const wellRim = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.16, 6, 14), stdMat(0x6d7c59, 0.9));
        wellRim.rotation.x = Math.PI / 2; wellRim.position.y = 0.98;
        const wellWater = new THREE.Mesh(new THREE.CircleGeometry(1.3, 12), basicMat(0x165b63));
        wellWater.rotation.x = -Math.PI / 2; wellWater.position.y = 0.58;
        [-1.35, 1.35].forEach((px) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.55, 5), sharedTimberMat);
          post.position.set(px, 1.28, 0); wg.add(post);
        });
        const wRoof = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.14, 1.65), stdMat(0xb8864b, 0.9)));
        wRoof.position.y = 2.58;
        const winch = new THREE.Group(); winch.position.y = 1.98;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.95, 6), sharedTimberMat);
        bar.rotation.z = Math.PI / 2; winch.add(bar);
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.15, 4), stdMat(0xb5915e, 0.85));
        rope.position.y = -0.58;
        const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.34, 7), stdMat(0x7c4f2d, 0.85));
        bucket.position.y = -1.16; winch.add(rope, bucket);
        zoneD.wellWinch = winch;
        wg.add(wellWall, wellRim, wellWater, wRoof, winch);
        sg.add(wg);

        // Rustic Roadside Tea Stall (Quán Nước Chè Xanh) + 2 chatting elders + Đòn Gánh vendor!
        const teaG = new THREE.Group();
        const ty = groundY(TEA_SOUTH_X, TEA_SOUTH_Z);
        teaG.position.set(TEA_SOUTH_X, ty, TEA_SOUTH_Z); teaG.rotation.y = 0.25;
        [[-2.1, -1.5], [2.1, -1.5], [-2.1, 1.5], [2.1, 1.5]].forEach(([px, pz]) => {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.7, 5), sharedTimberMat);
          p.position.set(px, 1.35, pz); teaG.add(p);
        });
        const tAwning = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.18, 3.6), stdMat(0xc4a459, 0.92)));
        tAwning.position.y = 2.75; tAwning.rotation.x = 0.12;
        const tTable = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.64, 1.05), stdMat(0x7c4f2d, 0.84)));
        tTable.position.y = 0.32;
        const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 5), stdMat(0x6b3a24, 0.45, 0.15));
        kettle.position.set(-0.35, 0.78, 0);
        [0.15, 0.38, 0.58].forEach((gx) => {
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.11, 6), basicMat(0xdbf0eb));
          cup.position.set(gx, 0.7, 0.08); teaG.add(cup);
        });
        zoneD.addNightHalo(teaG, 0xffc864, 0, 2.25, 0, 3.4, 0.4);
        teaG.add(tAwning, tTable, kettle);
        [-1.35, 1.35].forEach((ex, ei) => {
          const st = new THREE.Mesh(stoolGeo, stoolMat); st.position.set(ex, 0.2, 0.1); teaG.add(st);
          const elder = buildPerson({ elder: true, aoDai: ei === 0, nonLa: ei === 1, color: ei === 0 ? 0x7c2d12 : 0x334155 });
          elder.group.position.set(ex, -0.05, 0.1); elder.group.rotation.y = ei === 0 ? Math.PI / 2 : -Math.PI / 2;
          elder.legL.rotation.x = -1.15; elder.legR.rotation.x = -1.15;
          elder.armL.rotation.x = -0.8; elder.armR.rotation.x = -0.8;
          teaG.add(elder.group); zoneD.teaElders.push({ p: elder, phase: ei * 1.4 });
        });
        // Resting villager carrying traditional bamboo shoulder pole (Đòn Gánh!)
        const dg = buildPerson({ nonLa: true, color: 0x0f766e });
        dg.group.position.set(2.9, 0.05, 1.8); dg.group.rotation.y = -0.8;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.35, 5), stdMat(0xc4954a, 0.8));
        pole.rotation.z = Math.PI / 2; pole.position.set(0, 1.24, 0.15);
        [-1.08, 1.08].forEach((bx) => {
          const str = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.65, 3), stdMat(0x8c6d46, 0.8));
          str.position.set(bx, 0.92, 0.15);
          const bsk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.34, 7), stdMat(0xb5894a, 0.86));
          bsk.position.set(bx, 0.48, 0.15);
          const produce = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 5), bx > 0 ? melonMat : stdMat(0xf59e0b, 0.6));
          produce.position.set(bx, 0.72, 0.15);
          dg.group.add(str, bsk, produce);
        });
        dg.group.add(pole); teaG.add(dg.group); zoneD.donGanhGuy = dg;
        sg.add(teaG);

        // Grand South Welcome Arch ("CHÚC MỪNG NĂM MỚI 2027") + Carved PHÚC & LỘC Melons!
        const archG = new THREE.Group();
        const ay = groundY(WELCOME_SOUTH_X, WELCOME_SOUTH_Z);
        archG.position.set(WELCOME_SOUTH_X, ay, WELCOME_SOUTH_Z);
        const redM = stdMat(0xb91c1c, 0.62), goldM = stdMat(0xd9a738, 0.38, 0.65);
        [-4.2, 4.2].forEach((px, pi) => {
          const base = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 1.15), stdMat(0x9a9285, 0.9))); base.position.set(px, 0.31, 0);
          const col = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.75, 5.4, 0.75), redM)); col.position.set(px, 3.0, 0);
          const ring = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.25, 0.88), goldM); ring.position.set(px, 5.4, 0);
          const lt = new THREE.Mesh(new THREE.SphereGeometry(0.32, 7, 5), basicMat(0xffd02b, { toneMapped: false }));
          lt.position.set(px > 0 ? px - 0.68 : px + 0.68, 4.4, 0);
          // Giant carved PHÚC / LỘC watermelon perched on flanking plinth!
          const mPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.66, 0.55, 8), stdMat(0xa89f8e, 0.9));
          mPlinth.position.set(px > 0 ? px - 1.25 : px + 1.25, 0.275, 0.95);
          const mMat = new THREE.MeshStandardMaterial({ map: pi === 0 ? phucMelonTex : locMelonTex, roughness: 0.46 });
          const melon = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 10), mMat);
          melon.scale.set(0.95, 1.15, 0.95); melon.position.set(px > 0 ? px - 1.25 : px + 1.25, 1.05, 0.95);
          melon.rotation.y = -Math.PI * 0.5;
          archG.add(base, col, ring, lt, mPlinth, melon);
        });
        const signBack = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.72, 0.42), redM));
        signBack.position.y = 5.45;
        const signFront = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 1.56), new THREE.MeshBasicMaterial({ map: welcomeArchTex, toneMapped: false }));
        signFront.position.set(0, 5.45, 0.22);
        const signRear = signFront.clone(); signRear.position.z = -0.22; signRear.rotation.y = Math.PI;
        const aRoof = makeCurvedRoof(10.6, 2.35, 1.05, roofTerracottaMat, 12, 5, 0.52);
        aRoof.position.y = 6.72;
        zoneD.addNightHalo(archG, 0xffd27a, 0, 5.4, 0, 9.0, 0.34);
        archG.add(signBack, signFront, signRear, aRoof);
        sg.add(archG);

        // Mother Hen & 6 Tiny Yellow Chicks pecking by the Banyan Tree!
        const henMat = stdMat(0xc2410c, 0.8), chickMat = basicMat(0xfde047);
        const hen = new THREE.Group();
        const hb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 5), henMat); hb.scale.set(0.95, 0.85, 1.25); hb.position.y = 0.28;
        const hh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), henMat); hh.position.set(0, 0.5, 0.24);
        const comb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.16), basicMat(0xdc2626)); comb.position.set(0, 0.66, 0.24);
        hen.add(hb, hh, comb);
        hen.position.set(BANYAN_X + 5.2, groundY(BANYAN_X + 5.2, BANYAN_Z - 1.5), BANYAN_Z - 1.5);
        sg.add(hen); zoneD.motherHen = hen;
        for (let i = 0; i < 6; i++) {
          const ch = new THREE.Mesh(new THREE.SphereGeometry(0.12, 5, 4), chickMat);
          ch.position.set(BANYAN_X + 5.2 + Math.cos(i) * 1.1, groundY(BANYAN_X + 5.2, BANYAN_Z - 1.5) + 0.14, BANYAN_Z - 1.5 + Math.sin(i) * 1.1);
          sg.add(ch); zoneD.chicks.push({ m: ch, ang: i * 1.05, rad: 0.9 + (i % 3) * 0.35, phase: i * 1.6 });
        }
        islandRoot.add(sg);
        registerAsm(sg, 3.9, 1.75, 'rise', 0);
      }

      // --- 15F. ZONE D6: CẦU TRE, VƯỜN QUÝT HỒNG, HƯỚNG DƯƠNG - CÚC HOẠ MI, HỒ SEN NGOẠI Ô & HÀNG CAU ---
      function buildEastBridgeOrchardsAndLagoon() {
        const eg = new THREE.Group();

        // Iconic Arched Rural Bamboo Footbridge (Cầu Tre) crossing East River at x=36!
        const bbG = new THREE.Group();
        bbG.position.set(BAMBOO_BRIDGE_X, 0.0, BAMBOO_BRIDGE_Z);
        const bbMat = stdMat(0x8fa349, 0.78), bbDark = stdMat(0x6c7c35, 0.84);
        const steps = 16;
        for (let i = 0; i < steps; i++) {
          const f = i / (steps - 1), zOff = (f - 0.5) * 13.8, yOff = Math.sin(f * Math.PI) * 3.8 + 0.24;
          const slat = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.2, 0.92), bbMat));
          slat.position.set(0, yOff, zOff); slat.rotation.x = Math.cos(f * Math.PI) * 0.42;
          bbG.add(slat);
          if (i % 2 === 0 && i > 0 && i < steps - 1) {
            [-1.32, 1.32].forEach((rx) => {
              const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.35, 5), bbDark);
              p.position.set(rx, yOff + 0.65, zOff); bbG.add(p);
            });
          }
        }
        [-1.32, 1.32].forEach((rx) => {
          const railPts = [];
          for (let i = 0; i <= 10; i++) {
            const f = i / 10;
            railPts.push(new THREE.Vector3(rx, Math.sin(f * Math.PI) * 3.8 + 1.48, (f - 0.5) * 13.8));
          }
          bbG.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 14, 0.065, 5, false), bbDark));
        });
        // Twin glowing bamboo bridge lanterns at crest
        [-1.32, 1.32].forEach((rx) => {
          const lt = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 5), basicMat(0xffd02b, { toneMapped: false }));
          lt.position.set(rx, 5.2, 0); bbG.add(lt);
          zoneD.addNightHalo(bbG, 0xffbe55, rx, 5.2, 0, 2.5, 0.46);
        });
        islandRoot.add(bbG);
        registerAsm(bbG, 3.6, 1.85, 'rise', 0);

        // Vườn Quýt Hồng Lai Vung (SE Mandarin Orchard + wooden harvest crates!)
        const orchardSpots = [];
        for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) {
          const ox = 29.5 + col * 4.4 + (row % 2) * 1.4;
          const oz = 39.2 + row * 4.6;
          if (Math.hypot(ox, oz) > islandMaxR(Math.atan2(oz, ox)) - 4.2) continue;
          if (Math.abs(oz - riverZ(ox)) < RIVER_HALF_W + 3.2) continue;
          orchardSpots.push({ x: ox, z: oz, y: groundY(ox, oz), sc: randRange(0.92, 1.24) });
        }
        const mTrunkMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.28, 2.2, 6), stdMat(0x5b3b24, 0.88), orchardSpots.length);
        const mCrownMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.55, 1), stdMat(0x2e6f30, 0.78), orchardSpots.length);
        const mFruitMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.18, 5, 4), basicMat(0xff6b00, { toneMapped: false }), orchardSpots.length * 7);
        const mtItems = [], mcItems = [], mfItems = [];
        orchardSpots.forEach((op, i) => {
          const dly = waveDelay(op.x, op.z, 3.8, 2.0);
          mtItems.push({ x: op.x, y: op.y + 1.1 * op.sc, z: op.z, rx: 0, ry: rand() * 3, rz: 0, sx: op.sc, sy: op.sc, sz: op.sc, delay: dly, dur: 0.78 });
          mcItems.push({ x: op.x, y: op.y + 2.75 * op.sc, z: op.z, rx: 0, ry: rand() * 3, rz: 0, sx: op.sc * 1.08, sy: op.sc * 0.88, sz: op.sc * 1.08, delay: dly + 0.1, dur: 0.78 });
          for (let f = 0; f < 7; f++) {
            const fa = (f / 7) * Math.PI * 2 + i * 0.7, fe = randRange(-0.4, 0.75), rr = 1.48 * op.sc;
            mfItems.push({ x: op.x + Math.cos(fa) * rr * Math.cos(fe), y: op.y + 2.75 * op.sc + Math.sin(fe) * rr * 0.7, z: op.z + Math.sin(fa) * rr * Math.cos(fe), rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1, delay: dly + 0.2, dur: 0.6 });
          }
        });
        islandRoot.add(mTrunkMesh, mCrownMesh, mFruitMesh);
        gpuBloom(mTrunkMesh, mtItems); gpuBloom(mCrownMesh, mcItems); gpuBloom(mFruitMesh, mfItems);
        // Harvest crates brimming with bright tangerines
        [[33.0, 38.2], [41.5, 42.6]].forEach(([cx, cz]) => {
          const cr = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.56, 0.85), stdMat(0x9c6e3b, 0.86));
          cr.position.set(cx, groundY(cx, cz) + 0.28, cz); eg.add(cr);
          for (let k = 0; k < 6; k++) {
            const f = new THREE.Mesh(new THREE.SphereGeometry(0.14, 5, 4), basicMat(0xff7700, { toneMapped: false }));
            f.position.set(cx + (k % 3 - 1) * 0.28, groundY(cx, cz) + 0.62, cz + (k > 2 ? 0.18 : -0.18)); eg.add(f);
          }
        });

        // Cánh Đồng Hướng Dương & Cúc Hoạ Mi (SW Sunflower & White Daisy Field!)
        const sfSpots = [], dsSpots = [];
        const sfCap = isMobile ? 96 : 150, dsCap = isMobile ? 96 : 150;
        for (let i = 0; i < sfCap; i++) {
          const fx = randRange(-46.0, -33.0), fz = randRange(36.0, 48.0);
          if (Math.hypot(fx, fz) > islandMaxR(Math.atan2(fz, fx)) - 4.0) continue;
          if (Math.abs(fz - riverZ(fx)) < RIVER_HALF_W + 2.8) continue;
          sfSpots.push({ x: fx, y: groundY(fx, fz), z: fz, sc: randRange(0.95, 1.35) });
        }
        for (let i = 0; i < dsCap; i++) {
          const fx = randRange(-32.0, -23.0), fz = randRange(42.5, 52.0);
          if (Math.hypot(fx, fz) > islandMaxR(Math.atan2(fz, fx)) - 4.0) continue;
          if (Math.abs(fz - riverZ(fx)) < RIVER_HALF_W + 2.8) continue;
          dsSpots.push({ x: fx, y: groundY(fx, fz), z: fz, sc: randRange(0.85, 1.25) });
        }
        const sfStem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.06, 1.45, 4), stdMat(0x3a7d34, 0.8), sfSpots.length);
        const sfHead = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.28, 1.28), new THREE.MeshBasicMaterial({ map: sunflowerTex, alphaTest: 0.4, side: THREE.DoubleSide }), sfSpots.length);
        const dsStem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.05, 0.85, 4), stdMat(0x428a39, 0.8), dsSpots.length);
        const dsHead = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.98, 0.98), new THREE.MeshBasicMaterial({ map: daisyTex, alphaTest: 0.4, side: THREE.DoubleSide }), dsSpots.length);
        const sfStI = [], sfHdI = [], dsStI = [], dsHdI = [];
        sfSpots.forEach((p) => {
          const d = waveDelay(p.x, p.z, 3.8, 2.2);
          sfStI.push({ x: p.x, y: p.y + 0.72 * p.sc, z: p.z, rx: 0, ry: 0, rz: 0, sx: 1, sy: p.sc, sz: 1, delay: d, dur: 0.7 });
          sfHdI.push({ x: p.x, y: p.y + 1.42 * p.sc, z: p.z, rx: randRange(-0.4, 0.4), ry: rand() * 6, rz: 0, sx: p.sc, sy: p.sc, sz: 1, delay: d + 0.14, dur: 0.7 });
        });
        dsSpots.forEach((p) => {
          const d = waveDelay(p.x, p.z, 3.9, 2.2);
          dsStI.push({ x: p.x, y: p.y + 0.42 * p.sc, z: p.z, rx: 0, ry: 0, rz: 0, sx: 1, sy: p.sc, sz: 1, delay: d, dur: 0.7 });
          dsHdI.push({ x: p.x, y: p.y + 0.86 * p.sc, z: p.z, rx: -Math.PI / 2 + randRange(-0.25, 0.25), ry: rand() * 6, rz: 0, sx: p.sc, sy: p.sc, sz: 1, delay: d + 0.14, dur: 0.7 });
        });
        islandRoot.add(sfStem, sfHead, dsStem, dsHead);
        gpuBloom(sfStem, sfStI); gpuBloom(sfHead, sfHdI); gpuBloom(dsStem, dsStI); gpuBloom(dsHead, dsHdI);

        // Hồ Sen Ngoại Ô (North Suburban Lotus Lagoon + lily pads + pink/cream lotus + dragonflies!)
        const lagWater = new THREE.Mesh(new THREE.CircleGeometry(7.2, 24), stdMat(0x1f7a7c, 0.28, 0.12));
        lagWater.scale.set(1.38, 1.0, 1.0); lagWater.rotation.x = -Math.PI / 2;
        lagWater.position.set(LAGOON_X, 0.25, LAGOON_Z); eg.add(lagWater);
        const rimRockMat = stdMat(0x7c7468, 0.92);
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * Math.PI * 2;
          const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(randRange(0.7, 1.15), 0), rimRockMat);
          rk.scale.set(1.2, 0.65, 1.0);
          rk.position.set(LAGOON_X + Math.cos(a) * 9.8, 0.45, LAGOON_Z + Math.sin(a) * 7.1);
          eg.add(rk);
        }
        const padGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.05, 9, 1, false, 0, Math.PI * 1.82);
        const padMat = stdMat(0x2d7a36, 0.72);
        const lotusBudGeo = new THREE.ConeGeometry(0.32, 0.48, 7); lotusBudGeo.rotateX(Math.PI);
        const lotusPinkMat = basicMat(0xf472b6, { toneMapped: false });
        for (let i = 0; i < 18; i++) {
          const a = rand() * Math.PI * 2, r = randRange(1.2, 6.0);
          const lx = LAGOON_X + Math.cos(a) * r * 1.25, lz = LAGOON_Z + Math.sin(a) * r;
          const pad = new THREE.Mesh(padGeo, padMat);
          pad.position.set(lx, 0.29, lz); pad.rotation.y = rand() * 6; pad.scale.setScalar(randRange(0.75, 1.35));
          eg.add(pad);
          if (i % 2 === 0) {
            const fl = new THREE.Mesh(lotusBudGeo, i % 4 === 0 ? basicMat(0xfce7f3, { toneMapped: false }) : lotusPinkMat);
            fl.position.set(lx + 0.15, 0.56, lz); eg.add(fl);
          }
        }
        // 6 darting metallic-blue Dragonflies (Chuồn Chuồn) over the Lotus Lagoon
        for (let i = 0; i < 6; i++) {
          const df = new THREE.Group();
          const body = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.52, 4).rotateX(Math.PI / 2), basicMat(0x38bdf8, { toneMapped: false }));
          const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.02, 0.12), basicMat(0xe0f2fe, { op: 0.75 }));
          df.add(body, w1); eg.add(df);
          zoneD.dragonflies.push({ g: df, w: w1, ang: i * 1.05, spd: randRange(0.9, 1.65), rad: randRange(2.2, 5.8), phase: i * 2.1 });
        }

        // Hàng Cau Việt Nam (Slender Ringed Betel/Areca Palms lining the South lane & Village House!)
        const palmSpots = [
          [-10.4, 38.5], [-10.4, 42.0], [-4.0, 38.5], [-4.0, 42.0],
          [-22.0, 44.5], [-2.5, 48.0], [1.5, 47.0], [5.5, 45.8],
          [-9.5, -22.5], [7.5, -22.5], [14.0, -21.0]
        ];
        const pTrunkGeo = new THREE.CylinderGeometry(0.11, 0.18, 7.6, 6);
        const pTrunkMat = stdMat(0x9a8f7b, 0.88);
        const pFrondGeo = new THREE.PlaneGeometry(0.65, 2.5, 1, 3);
        const pfp = pFrondGeo.attributes.position;
        for (let i = 0; i < pfp.count; i++) { const y = pfp.getY(i) + 1.25; pfp.setY(i, y); pfp.setZ(i, Math.pow(y / 2.5, 1.8) * 1.15); }
        pFrondGeo.computeVertexNormals();
        const pFrondMat = stdMat(0x3a8235, 0.78, 0, { double: true });
        palmSpots.forEach(([px, pz]) => {
          const pg = new THREE.Group(); pg.position.set(px, groundY(px, pz), pz);
          const tr = enableShadows(new THREE.Mesh(pTrunkGeo, pTrunkMat)); tr.position.y = 3.8; pg.add(tr);
          for (let f = 0; f < 6; f++) {
            const fr = new THREE.Mesh(pFrondGeo, pFrondMat);
            fr.position.y = 7.45; fr.rotation.set(0.42, (f / 6) * Math.PI * 2, 0); pg.add(fr);
          }
          eg.add(pg);
        });

        // Ornate Waterfront Lantern Promenade lining both North & South riverbanks!
        for (let x = -54; x <= 54; x += 13.5) {
          if (Math.abs(x - BRIDGE_X) < 5.0 || Math.abs(x - BAMBOO_BRIDGE_X) < 4.5) continue;
          const rz = riverZ(x);
          [-1, 1].forEach((side) => {
            const lz = rz + side * (RIVER_HALF_W + 1.35);
            if (Math.hypot(x, lz) > islandMaxR(Math.atan2(lz, x)) - 3.5) return;
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.8, 5), sharedIronMat);
            post.position.set(x, groundY(x, lz) + 1.4, lz);
            const lt = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 5), basicMat(side < 0 ? 0xffd02b : 0xff4d4d, { toneMapped: false }));
            lt.position.set(x, groundY(x, lz) + 2.9, lz);
            eg.add(post, lt);
            zoneD.addNightHalo(eg, side < 0 ? 0xffc857 : 0xff5a5a, x, groundY(x, lz) + 2.9, lz, 2.5, 0.44);
          });
        }
        islandRoot.add(eg);
        registerAsm(eg, 3.6, 1.8, 'rise', 0);
      }

      // --- 15G. LIVING WILDLIFE, SHOOTING STARS, FIREFLIES & 18+ EXTRA WALKERS ---
      function buildCountrysideWildlifeAndWalkers() {
        // 7 Swimming White Ducks paddling near Bamboo Bridge river cove!
        const duckMat = stdMat(0xf8fafc, 0.72), beakMat = stdMat(0xf97316, 0.6);
        for (let i = 0; i < 7; i++) {
          const dg = new THREE.Group();
          const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 5), duckMat); body.scale.set(0.82, 0.7, 1.25); body.position.y = 0.14;
          const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), duckMat); head.position.set(0, 0.36, 0.24);
          const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 4).rotateX(Math.PI / 2), beakMat); beak.position.set(0, 0.34, 0.4);
          dg.add(body, head, beak); islandRoot.add(dg);
          zoneD.ducks.push({ g: dg, x: 24 + (i % 4) * 1.4, zOff: 1.1 + (i % 3) * 0.65, ang: i * 0.9, spd: 0.42 + (i % 2) * 0.08 });
        }

        // 9 Soaring White Egrets / Storks (Đàn Cò Trắng) in graceful V-formation (Day Mode!)
        const egretMat = basicMat(0xf8fafc);
        for (let i = 0; i < 9; i++) {
          const sg = new THREE.Group();
          const body = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.15, 5).rotateX(Math.PI / 2), egretMat);
          const wL = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.05, 0.4), egretMat); wL.geometry.translate(-0.7, 0, 0);
          const wR = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.05, 0.4), egretMat); wR.geometry.translate(0.7, 0, 0);
          sg.add(body, wL, wR); sg.visible = !isDarkMode; scene.add(sg);
          zoneD.egrets.push({ g: sg, wL, wR, row: Math.ceil(i / 2), side: i === 0 ? 0 : (i % 2 === 0 ? 1 : -1), phase: i * 0.4 });
        }

        // Occasional Shooting Stars streaking across Night Sky!
        for (let i = 0; i < 2; i++) {
          const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(-14, 5, 0)]);
          const mat = new THREE.LineBasicMaterial({ color: 0xfff7d6, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
          const ln = new THREE.Line(geo, mat); ln.visible = false; scene.add(ln);
          zoneD.shootStars.push({ ln, mat, active: false, t: 0, dur: 1.1, vx: 62, vy: -22, vz: 8 });
        }

        // Dense Emerald-Gold Fireflies pulsing through Rice Terraces, Pagoda & Bamboo Groves (Night!)
        const ffCount = isMobile ? 36 : 64;
        const ffMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14, 4, 4), basicMat(0xc8ff6a, { toneMapped: false }), ffCount);
        ffMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ffMesh.visible = false;
        islandRoot.add(ffMesh);
        zoneD.countryFireflyMesh = ffMesh;
        zoneD.countryFireflies = Array.from({ length: ffCount }, (_, i) => {
          const zone = i % 3;
          const cx = zone === 0 ? RICE_X : (zone === 1 ? PAGODA_X : LAGOON_X);
          const cz = zone === 0 ? RICE_Z : (zone === 1 ? PAGODA_Z : LAGOON_Z);
          return { x: cx + randRange(-12, 12), y: randRange(1.2, 5.2), z: cz + randRange(-10, 10), phase: rand() * Math.PI * 2, spd: randRange(1.8, 3.8) };
        });

        // 18 Extra Closed-Loop Villagers linking ALL new Zone D landmarks!
        const extraLoops = [
          loop([[-32, -32], [PAGODA_X + 6, PAGODA_Z + 9], [PAGODA_X + 2, PAGODA_Z + 12], [-20, -34], [-10, -32], [-18, -28]]),
          loop([[28, -32], [DINH_X - 4, DINH_Z + 9], [42, -30], [45, -16], [42, -4], [32, -18]]),
          loop([[35.2, 12], [35.4, 21], [35.8, BAMBOO_BRIDGE_Z], [35.8, 34], [32, 38], [26, 37], [36.4, 34], [36.2, BAMBOO_BRIDGE_Z], [36.4, 21], [36.2, 12]]),
          loop([[-10, 34], [-8.5, 42], [-7.2, 48], [-12, 50], [-14, 43], [-12, 35]])
        ];
        const eCols = [0xdc2626, 0x0f766e, 0xd97706, 0xbe185d, 0x1d4ed8, 0x15803d, 0xec4899, 0x7c3aed];
        for (let i = 0; i < 18; i++) {
          const li = i % extraLoops.length;
          const cv = extraLoops[li];
          const p = buildPerson({ aoDai: i % 2 === 0, nonLa: i % 3 === 1, color: eCols[i % eCols.length], whitePants: i % 4 === 0, child: i % 6 === 5 });
          peopleGroup.add(p.group);
          zoneD.extraWalkers.push({ ...p, curve: cv, len: cv.getLength(), t: (i / 18) % 1, pos: new THREE.Vector3(), phase: i * 0.9 });
        }
      }

      // --- 15G2. LINH VẬT DÊ VÀNG ĐINH MÙI 2027 & ĐÀN DÊ XUÂN ĐỒNG QUÊ ---
      zoneD.zodiacGoatHead = null;
      zoneD.zodiacGoatTail = null;
      zoneD.zodiacGoatGlow = null;
      zoneD.zodiacBoost = 0;
      zoneD.flockGoats = [];
      zoneD.breezeBoost = 0;
      zoneD.crackleBoost = 0;
      zoneD.hearthBoost = 0;
      function makeGoatSculpture(opts = {}) {
        const g = new THREE.Group();
        const sc = opts.sc || 1.0;
        const isHero = !!opts.saddle;
        const coatHex = opts.coatHex || 0xfff8eb;
        const bodyMat = stdMat(coatHex, isHero ? 0.42 : 0.68, isHero ? 0.14 : 0.02);
        const fleeceMat = stdMat(isHero ? 0xfffdf5 : coatHex, 0.72, isHero ? 0.08 : 0.0);
        const snoutMat = stdMat(isHero ? 0xf6e6cf : 0xf4dfd0, 0.62);
        const earInMat = stdMat(0xf2a7b0, 0.65);
        const hornMat = stdMat(opts.hornHex || (isHero ? 0xf5c443 : 0xc9a86a), isHero ? 0.24 : 0.36, isHero ? 0.86 : 0.55);
        const hoofMat = stdMat(isHero ? 0x6b4b2a : 0x45352c, isHero ? 0.35 : 0.72, isHero ? 0.48 : 0.1);
        const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a1412, roughness: 0.12, metalness: 0.25 });
        const catchMat = basicMat(0xffffff);
        const redMat = stdMat(0xc81d25, 0.46, 0.12);
        const goldTrimMat = stdMat(0xffd24c, 0.25, 0.88);

        // 1. Sculpted Organic Torso (LatheGeometry along spine Z axis!)
        const torsoProf = [
          new THREE.Vector2(0.01, -0.84),
          new THREE.Vector2(0.24, -0.78),
          new THREE.Vector2(0.39, -0.58),
          new THREE.Vector2(0.42, -0.32),
          new THREE.Vector2(0.37, 0.02),
          new THREE.Vector2(0.43, 0.38),
          new THREE.Vector2(0.45, 0.62),
          new THREE.Vector2(0.32, 0.80),
          new THREE.Vector2(0.01, 0.88)
        ];
        const torsoGeo = new THREE.LatheGeometry(torsoProf, 14);
        torsoGeo.rotateX(Math.PI / 2);
        const torso = enableShadows(new THREE.Mesh(torsoGeo, bodyMat), true, true);
        torso.scale.set(0.92, 1.04, 1.0);
        torso.position.set(0, 1.05, 0.0);
        g.add(torso);

        // Rounded sculpted chest & haunch musculature
        const rump = enableShadows(new THREE.Mesh(new THREE.SphereGeometry(0.41, 12, 10), bodyMat), true, true);
        rump.scale.set(0.92, 0.96, 1.05); rump.position.set(0, 1.08, -0.48);
        const chest = enableShadows(new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), fleeceMat), true, true);
        chest.scale.set(0.90, 1.08, 0.96); chest.position.set(0, 1.13, 0.56);
        g.add(rump, chest);

        // Layered sculpted fleece mane / chest ruff tufts!
        const ruffCount = isHero ? 9 : 6;
        for (let i = 0; i < ruffCount; i++) {
          const a = ((i / (ruffCount - 1)) - 0.5) * 1.95;
          const tuft = new THREE.Mesh(new THREE.ConeGeometry(isHero ? 0.14 : 0.11, isHero ? 0.34 : 0.24, 7), fleeceMat);
          tuft.position.set(Math.sin(a) * 0.28, 1.04 + Math.cos(a) * 0.12 - (isHero ? 0.04 : 0), 0.78 + Math.cos(a) * 0.12);
          tuft.rotation.set(Math.PI * 0.78, 0, -a * 0.55);
          g.add(tuft);
        }
        // Soft woolly back tufts for non-saddle flock goats
        if (!isHero) {
          for (let i = 0; i < 6; i++) {
            const puff = new THREE.Mesh(new THREE.SphereGeometry(0.18 + (i % 2) * 0.04, 8, 7), fleeceMat);
            puff.position.set((i % 2 ? 0.12 : -0.12), 1.32 + (i === 2 ? 0.04 : 0), -0.42 + i * 0.18);
            g.add(puff);
          }
        }

        // 2. Graceful Arched Neck (curved TubeGeometry feel via stacked smooth tapered rings)
        const neckCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 1.18, 0.58),
          new THREE.Vector3(0, 1.48, 0.78),
          new THREE.Vector3(0, 1.76, 0.88),
          new THREE.Vector3(0, 1.88, 0.94)
        ]);
        const neckMesh = enableShadows(new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 10, isHero ? 0.25 : 0.21, 10, false), bodyMat), true, true);
        neckMesh.scale.set(0.84, 1.0, 1.06);
        g.add(neckMesh);

        // 3. Royal Curved Crimson & Gold Tết Saddle Mantle (Hero Monument Goat!)
        if (isHero) {
          const mantleGeo = new THREE.CylinderGeometry(0.455, 0.455, 0.84, 18, 1, true, -Math.PI * 0.38, Math.PI * 0.76);
          mantleGeo.rotateX(Math.PI / 2);
          const mantle = new THREE.Mesh(mantleGeo, stdMat(0xc81d25, 0.46, 0.12, { double: true }));
          mantle.scale.set(0.94, 1.04, 1.0);
          mantle.position.set(0, 1.05, -0.04);
          const trimF = new THREE.Mesh(new THREE.TorusGeometry(0.458, 0.032, 6, 18, Math.PI * 0.76), goldTrimMat);
          trimF.rotation.z = Math.PI * 0.12;
          trimF.scale.set(0.94, 1.04, 1.0);
          trimF.position.set(0, 1.05, 0.38);
          const trimB = trimF.clone(); trimB.position.z = -0.46;
          // Flank gold border hems & circular lotus medallions with carved golden "7" (Đinh Mùi 2027!)
          [-1, 1].forEach((side) => {
            const hem = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.055, 0.86), goldTrimMat);
            hem.position.set(side * 0.398, 1.22, -0.04);
            const med = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.04, 14), goldTrimMat);
            med.rotation.z = Math.PI / 2; med.position.set(side * 0.362, 1.31, -0.04);
            const innerDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.044, 12), redMat);
            innerDisc.rotation.z = Math.PI / 2; innerDisc.position.set(side * 0.366, 1.31, -0.04);
            const sevS = new THREE.Group();
            const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.026, 0.025), basicMat(0xffe57f, { toneMapped: false }));
            topBar.position.set(0, 0.052, 0);
            const stem = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.135, 0.025), basicMat(0xffe57f, { toneMapped: false }));
            stem.position.set(0.015, -0.008, 0); stem.rotation.z = -0.34;
            sevS.add(topBar, stem);
            sevS.rotation.y = side * (Math.PI / 2);
            sevS.position.set(side * 0.395, 1.31, -0.04);
            g.add(hem, med, innerDisc, sevS);
          });
          // Ornate braided collar strap + golden brass bell + crimson silk tassel
          const collar = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.044, 8, 18), redMat);
          collar.rotation.x = Math.PI * 0.44; collar.position.set(0, 1.48, 0.80);
          const collarGold = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.018, 6, 18), goldTrimMat);
          collarGold.rotation.x = Math.PI * 0.44; collarGold.position.set(0, 1.46, 0.81);
          const bell = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), goldTrimMat);
          bell.position.set(0, 1.24, 1.03);
          const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 8), redMat);
          tassel.position.set(0, 1.06, 1.04);
          g.add(mantle, trimF, trimB, collar, collarGold, bell, tassel);
        }

        // 4. Refined Sculpted Head (graceful elongated skull, sloping nose bridge, expressive eyes, leaf ears, silk goatee, ribbed spiral horns!)
        const headWrap = new THREE.Group();
        headWrap.position.set(0, isHero ? 1.88 : 1.78, isHero ? 0.94 : 0.88);
        headWrap.rotation.x = isHero ? 0.06 : 0.14;

        const cranium = enableShadows(new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), bodyMat), true, true);
        cranium.scale.set(0.86, 0.88, 1.12); cranium.position.set(0, 0.04, 0.12);
        const brow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), fleeceMat);
        brow.scale.set(0.95, 0.72, 0.85); brow.position.set(0, 0.20, 0.08);
        const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.175, 0.42, 10), bodyMat);
        bridge.rotation.x = Math.PI * 0.56; bridge.scale.set(0.92, 1.0, 0.78);
        bridge.position.set(0, -0.02, 0.36);
        const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), snoutMat);
        muzzle.scale.set(0.92, 0.76, 1.08); muzzle.position.set(0, -0.08, 0.54);
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), stdMat(0x2f201e, 0.45));
        nose.scale.set(1.25, 0.65, 0.7); nose.position.set(0, -0.03, 0.67);
        // Sculpted gentle goatee beard
        const beardCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, -0.17, 0.44),
          new THREE.Vector3(0, -0.34, 0.46),
          new THREE.Vector3(0, -0.49, 0.38)
        ]);
        const beard = new THREE.Mesh(new THREE.TubeGeometry(beardCurve, 8, isHero ? 0.068 : 0.045, 7, false), fleeceMat);
        beard.scale.set(0.78, 1.0, 1.12);
        const beardTip = new THREE.Mesh(new THREE.ConeGeometry(isHero ? 0.065 : 0.045, isHero ? 0.18 : 0.12, 7), fleeceMat);
        beardTip.rotation.x = Math.PI + 0.36; beardTip.position.set(0, -0.51, 0.36);
        headWrap.add(cranium, brow, bridge, muzzle, nose, beard, beardTip);

        // Eyes with glossy catchlights, subtle blush cheeks, curved leaf ears & ribbed spiral horns!
        [-1, 1].forEach((s) => {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(isHero ? 0.048 : 0.052, 8, 7), eyeMat);
          eye.position.set(s * 0.175, 0.08, 0.25);
          const glint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 5, 4), catchMat);
          glint.position.set(s * 0.195, 0.10, 0.29);
          headWrap.add(eye, glint);
          if (!isHero) {
            const blush = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), earInMat);
            blush.scale.set(1.0, 0.55, 0.6); blush.position.set(s * 0.175, -0.02, 0.35);
            headWrap.add(blush);
          }

          // Graceful curved almond ear + warm peach inner lining
          const earG = new THREE.Group();
          earG.position.set(s * 0.19, 0.13, 0.02);
          earG.rotation.set(-0.22, s * 0.35, -s * (isHero ? 0.92 : 1.08));
          const earOut = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 6), bodyMat);
          earOut.scale.set(0.55, 1.75, 0.34); earOut.position.y = 0.14;
          const earIn = new THREE.Mesh(new THREE.SphereGeometry(0.08, 7, 5), earInMat);
          earIn.scale.set(0.42, 1.35, 0.22); earIn.position.set(0, 0.14, 0.028);
          earG.add(earOut, earIn);
          headWrap.add(earG);

          // Majestic ribbed sweeping spiral horns (big sculpted crescent curls on Hero, cute mini-curls on flock!)
          const hCurve = isHero
            ? new THREE.CatmullRomCurve3([
                new THREE.Vector3(s * 0.10, 0.22, 0.08),
                new THREE.Vector3(s * 0.21, 0.52, -0.06),
                new THREE.Vector3(s * 0.36, 0.64, -0.34),
                new THREE.Vector3(s * 0.44, 0.48, -0.66),
                new THREE.Vector3(s * 0.38, 0.24, -0.82),
                new THREE.Vector3(s * 0.28, 0.18, -0.68)
              ])
            : new THREE.CatmullRomCurve3([
                new THREE.Vector3(s * 0.09, 0.21, 0.07),
                new THREE.Vector3(s * 0.16, 0.38, -0.08),
                new THREE.Vector3(s * 0.20, 0.36, -0.26)
              ]);
          const hTube = enableShadows(new THREE.Mesh(new THREE.TubeGeometry(hCurve, isHero ? 18 : 10, isHero ? 0.056 : 0.036, 8, false), hornMat));
          headWrap.add(hTube);
          // Tapered horn tip cap
          const tipPt = hCurve.getPoint(1);
          const tipTan = hCurve.getTangent(1);
          const tip = new THREE.Mesh(new THREE.ConeGeometry(isHero ? 0.056 : 0.035, isHero ? 0.18 : 0.09, 7), hornMat);
          tip.position.copy(tipPt);
          tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tipTan);
          headWrap.add(tip);
          // Sculpted golden growth-ring ribs along Hero horns!
          if (isHero) {
            for (let r = 1; r <= 7; r++) {
              const u = r / 8.5;
              const rp = hCurve.getPoint(u);
              const rt = hCurve.getTangent(u);
              const rib = new THREE.Mesh(new THREE.TorusGeometry(0.062 - u * 0.012, 0.013, 5, 10), goldTrimMat);
              rib.position.copy(rp);
              rib.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), rt);
              headWrap.add(rib);
            }
          }
        });
        g.add(headWrap);

        // 5. Articulated Sculpted Legs (upper thigh/shoulder, slim tapered shin, fetlock tuft, bronze cloven hoof!)
        const legDefs = [
          [-0.23, 0.50, false],
          [0.23, 0.50, isHero], // Hero gracefully lifts right foreleg in regal prance!
          [-0.24, -0.50, false],
          [0.24, -0.50, false]
        ];
        legDefs.forEach(([lx, lz, lifted]) => {
          const legG = new THREE.Group();
          legG.position.set(lx, 0.88, lz);
          if (lifted) {
            // Regal bent lifted foreleg!
            legG.rotation.x = -0.78;
            const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.082, 0.44, 8), bodyMat);
            upper.position.set(0, -0.20, 0);
            const knee = new THREE.Group(); knee.position.set(0, -0.40, 0); knee.rotation.x = 1.25;
            const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.42, 8), bodyMat);
            shin.position.set(0, -0.20, 0);
            const fet = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.14, 7), fleeceMat);
            fet.rotation.x = Math.PI; fet.position.set(0, -0.34, -0.02);
            const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.078, 0.13, 8), hoofMat);
            hoof.position.set(0, -0.44, 0.01);
            knee.add(shin, fet, hoof);
            legG.add(upper, knee);
          } else {
            const upper = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(lz < 0 ? 0.135 : 0.112, 0.078, 0.44, 8), bodyMat), true, true);
            upper.position.set(0, -0.22, lz < 0 ? -0.03 : 0.01);
            upper.rotation.x = lz < 0 ? 0.14 : -0.06;
            const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.054, 0.42, 8), bodyMat);
            shin.position.set(0, -0.58, lz < 0 ? -0.05 : 0.02);
            const fet = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 7), fleeceMat);
            fet.rotation.x = Math.PI; fet.position.set(0, -0.73, lz < 0 ? -0.08 : 0.0);
            const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.082, 0.13, 8), hoofMat);
            hoof.position.set(0, -0.815, lz < 0 ? -0.04 : 0.03);
            legG.add(upper, shin, fet, hoof);
          }
          g.add(legG);
        });

        // 6. Cute Upturned Sculpted Tail
        const tail = new THREE.Group();
        tail.position.set(0, 1.24, -0.78);
        const tailPuff = new THREE.Mesh(new THREE.ConeGeometry(isHero ? 0.11 : 0.085, isHero ? 0.36 : 0.24, 8), fleeceMat);
        tailPuff.rotation.x = -0.62; tailPuff.position.set(0, 0.10, -0.08);
        tail.add(tailPuff);
        g.add(tail);

        g.scale.setScalar(sc);
        return { group: g, headWrap, tail };
      }

      function buildZodiacGoatAndFlock() {
        // Monumental Sculpted Zodiac Goat (Dê Đinh Mùi 2027) on lotus-jade pedestal!
        const mon = new THREE.Group();
        const gy = groundY(GOAT_X, GOAT_Z);
        mon.position.set(GOAT_X, gy + 0.08, GOAT_Z);
        mon.rotation.y = -0.35;
        const jadeMat = stdMat(0x0f766e, 0.38, 0.24);
        const goldMat = stdMat(0xf5c443, 0.25, 0.86);
        const stoneBase = stdMat(0xd8ceba, 0.82);
        const tier1 = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.72, 0.46, 8), stoneBase), true, true);
        tier1.rotation.y = Math.PI / 8; tier1.position.y = 0.23;
        const tier2 = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.72, 0.56, 8), jadeMat), true, true);
        tier2.rotation.y = Math.PI / 8; tier2.position.y = 0.74;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(2.48, 0.095, 8, 8), goldMat);
        rim.rotation.x = Math.PI / 2; rim.rotation.z = Math.PI / 8; rim.position.y = 1.02;
        // Golden Lotus Petal Collar ringing the jade top!
        for (let p = 0; p < 12; p++) {
          const a = (p / 12) * Math.PI * 2;
          const petal = new THREE.Mesh(new THREE.SphereGeometry(0.32, 7, 5), goldMat);
          petal.scale.set(0.62, 0.30, 1.32);
          petal.position.set(Math.cos(a) * 2.28, 1.04, Math.sin(a) * 2.28);
          petal.rotation.y = -a + Math.PI / 2;
          petal.rotation.x = -0.45;
          mon.add(petal);
        }
        const plaqueTex = createPlaqueTexture('ĐINH MÙI', '2027');
        const plqMat = new THREE.MeshBasicMaterial({ map: plaqueTex, side: THREE.DoubleSide });
        const plqF = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 0.50), plqMat);
        plqF.position.set(0, 0.72, 2.48);
        plqF.rotation.x = -0.35;
        const plqB = plqF.clone(); plqB.position.set(0, 0.72, -2.48); plqB.rotation.set(-0.35, Math.PI, 0);

        // Sculpted 3D Beveled Golden Numeral "7" carved prominently on front/back/side pedestal medallions!
        const sevenShape = new THREE.Shape();
        sevenShape.moveTo(-0.34, 0.44);
        sevenShape.lineTo(0.36, 0.44);
        sevenShape.lineTo(0.36, 0.25);
        sevenShape.lineTo(0.02, -0.44);
        sevenShape.lineTo(-0.20, -0.44);
        sevenShape.lineTo(0.11, 0.24);
        sevenShape.lineTo(-0.34, 0.24);
        sevenShape.closePath();
        const sevenGeo = new THREE.ExtrudeGeometry(sevenShape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.025, bevelSegments: 2 });
        sevenGeo.center();
        const sevenGlowMat = new THREE.MeshStandardMaterial({ color: 0xffd54f, emissive: 0xb87700, emissiveIntensity: 0.35, roughness: 0.22, metalness: 0.88 });
        // Place carved "7" jade-gold crests on East & West pedestal faces + large front crest below plaque
        [[0, 0.30, 3.36, 0], [0, 0.30, -3.36, Math.PI], [2.46, 0.72, 0, Math.PI / 2], [-2.46, 0.72, 0, -Math.PI / 2]].forEach(([mx, my, mz, ry], mi) => {
          const mg7 = new THREE.Group();
          const discR = mi < 2 ? 0.56 : 0.48;
          const ring = new THREE.Mesh(new THREE.CylinderGeometry(discR, discR * 1.04, 0.08, 8), goldMat);
          ring.rotation.x = Math.PI / 2;
          const face = new THREE.Mesh(new THREE.CylinderGeometry(discR * 0.82, discR * 0.82, 0.095, 8), stdMat(0x8b1514, 0.48, 0.18));
          face.rotation.x = Math.PI / 2;
          const num7 = new THREE.Mesh(sevenGeo, sevenGlowMat);
          num7.scale.setScalar(mi < 2 ? 0.72 : 0.62);
          num7.position.z = 0.06;
          mg7.add(ring, face, num7);
          mg7.position.set(mx, my, mz);
          mg7.rotation.y = ry;
          if (mi >= 2) mg7.rotation.x = 0.0;
          mon.add(mg7);
        });
        // Tall sculpted golden "7" emblem standing beside the Goat on front-right terrace corner!
        const stand7 = new THREE.Group();
        const s7Base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.24, 8), stoneBase);
        const s7Rim = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.045, 6, 8), goldMat);
        s7Rim.rotation.x = Math.PI / 2; s7Rim.position.y = 0.12;
        const s7Mesh = enableShadows(new THREE.Mesh(sevenGeo, sevenGlowMat), true, true);
        s7Mesh.scale.setScalar(1.38); s7Mesh.position.y = 0.88;
        stand7.add(s7Base, s7Rim, s7Mesh);
        stand7.position.set(1.92, 0.56, 2.15);
        stand7.rotation.y = 0.28;
        mon.add(stand7);
        // Sculpted Hero Celestial Zodiac Goat (ivory-pearl coat, ribbed gold spiral horns, crimson-gold mantle!)
        const heroGoat = makeGoatSculpture({ sc: 2.08, saddle: true, coatHex: 0xfffaf0, hornHex: 0xf5c443 });
        heroGoat.group.position.set(0, 1.02, -0.04);
        zoneD.zodiacGoatHead = heroGoat.headWrap;
        zoneD.zodiacGoatTail = heroGoat.tail;
        // 4 sleek bronze corner uplights + warm golden aura ring at night
        const bronzeFx = stdMat(0x4a3b2a, 0.36, 0.80);
        [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]].forEach(([ux, uz]) => {
          const fx = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.22, 6), bronzeFx);
          fx.position.set(ux, 0.56, uz); mon.add(fx);
          zoneD.addNightHalo(mon, 0xffd270, ux, 0.85, uz, 1.6, 0.44);
        });
        zoneD.zodiacGoatGlow = zoneD.addNightHalo(mon, 0xffd86b, 0, 3.8, 0, 8.0, 0.42);
        mon.add(tier1, tier2, rim, plqF, plqB, heroGoat.group);
        islandRoot.add(mon);
        registerAsm(mon, 3.8, 1.85, 'rise', gy + 0.08);

        // Cute Village Goat Paddock & Flock of 5 Sculpted Goats (SE Meadow!)
        const padG = new THREE.Group();
        const fenceMat = stdMat(0x9c7640, 0.88);
        const cx = 22.0, cz = 47.0;
        [[-4.2, -2.6, 8.4, 0], [-4.2, 2.6, 8.4, 0], [-4.2, -2.6, 5.2, Math.PI / 2], [4.2, -2.6, 5.2, Math.PI / 2]].forEach(([ox, oz, len, ry]) => {
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, len, 5), fenceMat);
          bar.rotation.z = Math.PI / 2; bar.rotation.y = ry;
          const midX = ox + (ry === 0 ? len * 0.5 : 0), midZ = oz + (ry !== 0 ? len * 0.5 : 0);
          bar.position.set(cx + midX, groundY(cx + midX, cz + midZ) + 0.65, cz + midZ);
          padG.add(bar);
        });
        [[-4.2, -2.6], [0, -2.6], [4.2, -2.6], [-4.2, 2.6], [0, 2.6], [4.2, 2.6]].forEach(([ox, oz]) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 1.0, 5), fenceMat);
          post.position.set(cx + ox, groundY(cx + ox, cz + oz) + 0.5, cz + oz);
          padG.add(post);
        });
        const goatDefs = [
          [cx - 2.0, cz - 0.8, 0.86, 0xfff8eb, 0.6],
          [cx + 1.4, cz - 0.6, 0.78, 0xf2e4cc, 2.1],
          [cx - 0.4, cz + 1.1, 0.58, 0xffffff, 3.8],
          [cx + 2.4, cz + 1.0, 0.56, 0xfae7cf, 4.9],
          [cx - 2.8, cz + 1.3, 0.54, 0xfffdf5, 1.2]
        ];
        goatDefs.forEach(([gx, gz, sc, col, ph], gi) => {
          const gt = makeGoatSculpture({ sc, coatHex: col, saddle: false, hornHex: 0xc9a86a });
          gt.group.position.set(gx, groundY(gx, gz) + 0.04, gz);
          gt.group.rotation.y = ph;
          padG.add(gt.group);
          zoneD.flockGoats.push({ ...gt, bx: gx, bz: gz, phase: ph, rad: gi < 2 ? 0.9 : 1.3 });
        });
        islandRoot.add(padG);
        registerAsm(padG, 4.3, 1.5, 'rise', 0);
      }

      // --- 15G3. KHU ĐÔ THỊ HIỆN ĐẠI 2027 (SAIGON / TOKYO LED SKYLINE, METRO, EV & ROBOTS!) ---
      const modernState = {
        ledUniforms: [],
        billboardUni: null,
        cableMat: null,
        metroCurve: null,
        metroCars: [],
        metroLen: 1,
        metroT: 0,
        evCurve: null,
        evCars: [],
        evLen: 1,
        drones: [],
        evtols: [],
        robots: [],
        cityWalkers: [],
        holoGlobe: null,
        holoRingA: null,
        holoRingB: null,
        sunWheelRim: null,
        sunWheelGondolas: [],
        fountainJets: null,
        fountainData: [],
        beaconMat: null,
        edgeRimMat: null,
        cityNightHalos: [],
        cyberBlossomMats: [],
        rooftopPads: [],
        cityHeroPad: null,
        cityFlagMesh: null,
        cityFlagAnchor: null,
        dynamicGrp: null,
        metroBoost: 0,
        ledPulse: 0,
        tmpP: new THREE.Vector3(),
        tmpT: new THREE.Vector3(),
        tmpP2: new THREE.Vector3()
      };

      function createScrollingLedTexture() {
        const cw = 1024, ch = 256;
        const c = document.createElement('canvas'); c.width = cw; c.height = ch;
        const g = c.getContext('2d');
        const bg = g.createLinearGradient(0, 0, cw, ch);
        bg.addColorStop(0, '#0f0a2b');
        bg.addColorStop(0.5, '#420b28');
        bg.addColorStop(1, '#082647');
        g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
        g.fillStyle = '#ffd166'; g.fillRect(0, 10, cw, 6); g.fillRect(0, ch - 16, cw, 6);
        g.fillStyle = '#38bdf8'; g.fillRect(0, 22, cw, 3); g.fillRect(0, ch - 25, cw, 3);
        const drawBlossom = (bx, by, r, col) => {
          g.save(); g.translate(bx, by); g.fillStyle = col;
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
            g.beginPath(); g.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.42, 0, Math.PI * 2); g.fill();
          }
          g.fillStyle = '#da251d'; g.beginPath(); g.arc(0, 0, r * 0.25, 0, Math.PI * 2); g.fill();
          g.restore();
        };
        drawBlossom(84, ch * 0.5, 28, '#ffd24c');
        drawBlossom(cw - 84, ch * 0.5, 28, '#ff85b3');
        drawBlossom(512, 58, 18, '#ffd24c');
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '800 52px "Plus Jakarta Sans",sans-serif';
        g.fillStyle = '#ffe588';
        g.fillText('CHÚC MỪNG NĂM MỚI 2027', cw * 0.5, ch * 0.46);
        g.font = '700 30px "Plus Jakarta Sans",sans-serif';
        g.fillStyle = '#7dd3fc';
        g.fillText('ĐINH MÙI  •  SÀI GÒN  •  TOKYO  •  2027', cw * 0.5, ch * 0.74);
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.anisotropy = 4; tex.needsUpdate = true;
        return tex;
      }

      function createVerticalSignTexture(text, bgHex, fgHex) {
        const c = document.createElement('canvas'); c.width = 128; c.height = 512;
        const g = c.getContext('2d');
        g.fillStyle = bgHex; g.fillRect(0, 0, 128, 512);
        g.strokeStyle = fgHex; g.lineWidth = 6; g.strokeRect(8, 8, 112, 496);
        g.fillStyle = fgHex; g.textAlign = 'center'; g.textBaseline = 'middle';
        const chars = text.split('');
        const step = 440 / Math.max(1, chars.length);
        g.font = `800 ${Math.min(54, Math.floor(step * 0.76))}px "Plus Jakarta Sans",sans-serif`;
        chars.forEach((ch, i) => g.fillText(ch, 64, 42 + i * step + step * 0.5));
        const t = new THREE.CanvasTexture(c);
        t.anisotropy = 4; t.needsUpdate = true;
        return t;
      }

      function createHorizontalSignTexture(text, bgHex, fgHex) {
        const c = document.createElement('canvas'); c.width = 512; c.height = 128;
        const g = c.getContext('2d');
        g.fillStyle = bgHex; g.fillRect(0, 0, 512, 128);
        g.strokeStyle = fgHex; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112);
        g.fillStyle = fgHex; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '800 50px "Plus Jakarta Sans",sans-serif';
        g.fillText(text, 256, 66);
        const t = new THREE.CanvasTexture(c);
        t.anisotropy = 4; t.needsUpdate = true;
        return t;
      }

      // 8 DISTINCT ARCHITECTURAL GPU LED FACADE SHADERS (styleIdx 0..7 + custom daytime glass tint!)
      // 0: Vertical Rising Energy Curtain (Landmark 81)
      // 1: Audio-Spectrum Equalizer Ribbons (Helix Tower)
      // 2: Diagrid Diamond X-Lattice Pulse (Twin Skybridge)
      // 3: Upward Spring Golden Chevrons (Octagonal Pagoda Tower)
      // 4: Sparkling Pixel Mosaic Fireworks Matrix (Jenga Tower)
      // 5: Dual-Color Helical Spiral Ribbons (Bitexco Lotus)
      // 6: Warm Architectural Luxury Frame & Sky Lounge (Eco-Condos / Opera / Eco-Terrace)
      // 7: Cyber Wave Interference Plasma (Shibuya Media Tower)
      function createLedFacadeMat(seedVal, colAHex, colBHex, densityX = 8.0, densityY = 18.0, styleIdx = 0, dayTintHex = 0x5c8ab0) {
        const uni = {
          uTime: { value: 0 },
          uIsDark: { value: isDarkMode ? 1.0 : 0.0 },
          uColA: { value: new THREE.Color(colAHex) },
          uColB: { value: new THREE.Color(colBHex) },
          uDayTint: { value: new THREE.Color(dayTintHex) },
          uSeed: { value: seedVal },
          uGrid: { value: new THREE.Vector2(densityX, densityY) },
          uStyle: { value: styleIdx }
        };
        modernState.ledUniforms.push(uni);
        return new THREE.ShaderMaterial({
          uniforms: uni,
          vertexShader: `
            varying vec2 vUv;
            varying vec3 vNorm;
            void main() {
              vUv = uv;
              vNorm = normalize(normalMatrix * normal);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            uniform float uTime;
            uniform float uIsDark;
            uniform vec3 uColA;
            uniform vec3 uColB;
            uniform vec3 uDayTint;
            uniform float uSeed;
            uniform vec2 uGrid;
            uniform float uStyle;
            varying vec2 vUv;
            varying vec3 vNorm;
            float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            void main() {
              vec2 gv = vUv * uGrid;
              vec2 cell = floor(gv);
              vec2 f = fract(gv);
              float h = hash(cell + uSeed);
              float mx = smoothstep(0.0, 0.11, f.x) * smoothstep(1.0, 0.89, f.x);
              float my = smoothstep(0.0, 0.14, f.y) * smoothstep(1.0, 0.86, f.y);
              float win = mx * my;

              // Daytime distinct reflective curtain-wall glazing per building!
              float skyGrad = clamp(vUv.y * 0.65 + 0.35, 0.0, 1.0);
              vec3 dayGlass = mix(uDayTint * 0.58, mix(uDayTint, vec3(0.92, 0.96, 1.0), 0.45), skyGrad);
              vec3 dayMullion = mix(vec3(0.76, 0.81, 0.87), uDayTint, 0.18);
              float spec = pow(max(0.0, dot(vNorm, normalize(vec3(0.55, 0.72, 0.42)))), 3.0) * 0.28;
              vec3 dayCol = mix(dayMullion, dayGlass + spec, win);

              // Base illuminated office/apartment interior grid at night
              vec3 nightBase = vec3(0.028, 0.042, 0.095);
              float lit = step(0.45, h);
              float flk = 0.86 + 0.14 * sin(uTime * 1.3 + h * 20.0);
              vec3 warmWin = mix(vec3(1.0, 0.80, 0.44), vec3(0.60, 0.88, 1.0), step(0.70, h));
              vec3 nightCol = mix(nightBase, warmWin * flk * 0.82, win * lit);

              float ledMask = 0.0;
              vec3 ledCol = mix(uColA, uColB, sin(uTime * 1.2 + vUv.y * 4.0 + uSeed) * 0.5 + 0.5);
              float topCrown = smoothstep(0.91, 0.995, vUv.y);
              float edge = step(0.92, fract(vUv.x * 2.0)) + step(fract(vUv.x * 2.0), 0.08);

              if (uStyle < 0.5) {
                // Style 0: Vertical Rising Energy Curtain (Landmark 81!)
                float colId = floor(vUv.x * 16.0);
                float colPhase = hash(vec2(colId, uSeed));
                float stream = smoothstep(0.32, 0.0, abs(fract(vUv.y * 0.9 - uTime * (0.38 + colPhase * 0.24) + colPhase) - 0.5));
                float rib = smoothstep(0.28, 0.0, abs(fract(vUv.x * 16.0) - 0.5));
                ledMask = stream * rib * 1.25 + edge * 0.42 + topCrown * 0.95;
                ledCol = mix(uColA, uColB, colPhase * 0.5 + 0.5 * sin(uTime * 2.0 + vUv.y * 6.0));
              } else if (uStyle < 1.5) {
                // Style 1: Audio-Spectrum Equalizer Ribbons (Helix!)
                float band = floor(vUv.y * 14.0);
                float bp = hash(vec2(band, uSeed + 3.1));
                float amp = 0.45 + 0.45 * sin(uTime * (2.6 + bp * 3.0) + band * 0.9);
                float eq = step(fract(vUv.y * 14.0), 0.34) * smoothstep(amp, amp - 0.14, abs(vUv.x - 0.5) * 2.0);
                ledMask = eq * 1.15 + topCrown * 0.85;
                ledCol = mix(uColA, uColB, abs(vUv.x - 0.5) * 1.8);
              } else if (uStyle < 2.5) {
                // Style 2: Diagrid Diamond X-Lattice Pulse (Twin Skybridge!)
                vec2 dp = vUv * vec2(6.0, 12.0);
                float d1 = smoothstep(0.11, 0.0, abs(fract(dp.x + dp.y) - 0.5));
                float d2 = smoothstep(0.11, 0.0, abs(fract(dp.x - dp.y) - 0.5));
                float wave = 0.45 + 0.55 * sin(vUv.y * 9.0 - uTime * 2.6 + uSeed);
                ledMask = max(d1, d2) * wave * 1.35 + topCrown * 0.9;
                ledCol = mix(uColA, uColB, fract(dp.y * 0.25 - uTime * 0.25));
              } else if (uStyle < 3.5) {
                // Style 3: Upward Spring Golden Chevrons (Octagonal Pagoda Tower!)
                float chev = abs(vUv.x - 0.5) * 2.0;
                float pat = fract(vUv.y * 8.0 + chev * 1.6 - uTime * 0.85);
                float chLine = smoothstep(0.18, 0.0, abs(pat - 0.5));
                ledMask = chLine * 1.18 + edge * 0.65 + topCrown * 1.05;
                ledCol = mix(uColA, uColB, chev);
              } else if (uStyle < 4.5) {
                // Style 4: Sparkling Pixel Mosaic Matrix (Jenga Tower!)
                float tw = sin(uTime * (2.5 + h * 4.5) + h * 40.0) * 0.5 + 0.5;
                float px = step(0.68, hash(cell + floor(uTime * 1.6) * 0.13 + uSeed));
                ledMask = win * px * (0.6 + 0.8 * tw) + edge * 0.52 + topCrown * 0.8;
                ledCol = mix(uColA, uColB, hash(cell * 1.7 + uSeed));
              } else if (uStyle < 5.5) {
                // Style 5: Dual-Color Helical Spiral Ribbons (Bitexco Lotus!)
                float sp1 = smoothstep(0.16, 0.0, abs(fract(vUv.x * 2.0 + vUv.y * 3.0 - uTime * 0.42) - 0.5));
                float sp2 = smoothstep(0.12, 0.0, abs(fract(vUv.x * 2.0 - vUv.y * 2.5 + uTime * 0.30) - 0.5));
                ledMask = sp1 * 1.15 + sp2 * 0.75 + topCrown * 1.0;
                ledCol = sp1 > sp2 ? uColA : uColB;
              } else if (uStyle < 6.5) {
                // Style 6: Warm Architectural Luxury Frame & Sky Lounge (Eco-Condos / Opera!)
                float lounge = smoothstep(0.08, 0.0, abs(vUv.y - 0.55)) + smoothstep(0.06, 0.0, abs(vUv.y - 0.92));
                float breathe = 0.65 + 0.35 * sin(uTime * 1.1 + uSeed);
                ledMask = (edge * 0.38 + lounge * 0.78 + topCrown * 0.65) * breathe;
              } else {
                // Style 7: Cyber Wave Interference Plasma (Shibuya Media Tower!)
                float w1 = sin(vUv.x * 12.0 + uTime * 2.4 + vUv.y * 6.0);
                float w2 = cos(vUv.y * 14.0 - uTime * 2.0 + uSeed);
                float plasma = smoothstep(0.35, 0.95, (w1 + w2) * 0.5);
                ledMask = plasma * 0.95 + edge * 0.45 + topCrown * 0.95;
                ledCol = mix(uColA, uColB, w1 * 0.5 + 0.5);
              }

              nightCol += ledCol * ledMask;
              dayCol += ledCol * topCrown * 0.20;
              gl_FragColor = vec4(mix(dayCol, nightCol, uIsDark), 1.0);
            }
          `
        });
      }

      function buildFriendlyRobot(colHex = 0x38bdf8, propKind = 'lantern') {
        const g = new THREE.Group();
        const shell = stdMat(0xf4f7fb, 0.28, 0.22);
        const accent = stdMat(colHex, 0.3, 0.45);
        const darkMat = stdMat(0x132033, 0.22, 0.6);
        const eyeGlow = basicMat(0x67e8f9, { toneMapped: false });

        const hover = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.065, 6, 16), basicMat(colHex, { toneMapped: false }));
        hover.rotation.x = Math.PI / 2; hover.position.y = 0.08;
        const basePod = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.24, 10), darkMat);
        basePod.position.y = 0.24;
        const torso = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.62, 10), shell), true, true);
        torso.position.y = 0.66;
        const chestBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), basicMat(0xffd166, { toneMapped: false }));
        chestBadge.position.set(0, 0.72, 0.30);

        const headWrap = new THREE.Group(); headWrap.position.y = 1.18;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), shell);
        head.scale.set(1.06, 0.92, 0.96);
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.20, 0.14), darkMat);
        visor.position.set(0, 0.02, 0.25);
        [-0.11, 0.11].forEach((ex) => {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 6, 5), eyeGlow);
          eye.position.set(ex, 0.03, 0.32);
          headWrap.add(eye);
        });
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 5), accent);
        ant.position.set(0, 0.34, 0);
        const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), basicMat(0xff6b8b, { toneMapped: false }));
        antTip.position.set(0, 0.46, 0);
        headWrap.add(head, visor, ant, antTip);

        const armL = new THREE.Group(); armL.position.set(-0.38, 0.86, 0);
        const aMeshL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.48, 7), shell);
        aMeshL.position.y = -0.22; armL.add(aMeshL);

        const armR = new THREE.Group(); armR.position.set(0.38, 0.86, 0);
        const aMeshR = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.48, 7), shell);
        aMeshR.position.y = -0.22; armR.add(aMeshR);
        if (propKind === 'lantern') {
          const lt = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), basicMat(0xee2b37, { toneMapped: false }));
          lt.scale.set(0.95, 1.25, 0.95); lt.position.set(0, -0.56, 0.14);
          armR.add(lt);
        } else {
          const env = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.03), basicMat(0xda251d, { toneMapped: false }));
          env.position.set(0, -0.50, 0.12);
          armR.add(env);
        }

        g.add(hover, basePod, torso, chestBadge, headWrap, armL, armR);
        return { group: g, headWrap, armL, armR, hover };
      }

      const evSharedWheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.18, 8);
      const evSharedGlassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.12, metalness: 0.85 });
      const evSharedWheelMat = stdMat(0x1f2937, 0.8);
      const evHeadLightMat = basicMat(0xe0f2fe, { toneMapped: false });
      const evTailLightMat = basicMat(0xff2d55, { toneMapped: false });

      function buildModernCar(hex, kind = 'sedan') {
        const g = new THREE.Group();
        const bodyMat = stdMat(hex, 0.28, 0.62);
        if (kind === 'bus') {
          const base = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.38, 4.9), bodyMat);
          base.position.y = 0.92;
          const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.22, 4.92), basicMat(0x38bdf8, { toneMapped: false }));
          stripe.position.y = 0.56;
          const win = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.56, 4.25), evSharedGlassMat);
          win.position.y = 1.18;
          const hb = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 0.08), evHeadLightMat); hb.position.set(0, 0.52, 2.46);
          const tb = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 0.08), evTailLightMat); tb.position.set(0, 0.56, -2.46);
          [[-0.84, 1.5], [0.84, 1.5], [-0.84, -1.5], [0.84, -1.5]].forEach(([wx, wz]) => {
            const wh = new THREE.Mesh(evSharedWheelGeo, evSharedWheelMat);
            wh.scale.setScalar(1.22); wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.28, wz); g.add(wh);
          });
          g.add(base, stripe, win, hb, tb);
          return g;
        }
        const isSuv = kind === 'suv';
        const base = new THREE.Mesh(new THREE.BoxGeometry(isSuv ? 1.52 : 1.38, isSuv ? 0.58 : 0.46, isSuv ? 3.2 : 2.85), bodyMat);
        base.position.y = isSuv ? 0.50 : 0.42;
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(isSuv ? 1.36 : 1.18, isSuv ? 0.52 : 0.42, isSuv ? 2.15 : 1.48), evSharedGlassMat);
        cabin.position.set(0, isSuv ? 0.98 : 0.82, isSuv ? -0.18 : -0.1);
        const headBar = new THREE.Mesh(new THREE.BoxGeometry(isSuv ? 1.38 : 1.24, 0.10, 0.08), evHeadLightMat);
        headBar.position.set(0, isSuv ? 0.56 : 0.46, isSuv ? 1.61 : 1.44);
        const tailBar = new THREE.Mesh(new THREE.BoxGeometry(isSuv ? 1.36 : 1.22, 0.10, 0.08), evTailLightMat);
        tailBar.position.set(0, isSuv ? 0.58 : 0.48, isSuv ? -1.61 : -1.44);
        const wxOff = isSuv ? 0.74 : 0.68, wzOff = isSuv ? 1.02 : 0.88;
        [[-wxOff, wzOff], [wxOff, wzOff], [-wxOff, -wzOff], [wxOff, -wzOff]].forEach(([wx, wz]) => {
          const wh = new THREE.Mesh(evSharedWheelGeo, evSharedWheelMat);
          wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.24, wz); g.add(wh);
        });
        g.add(base, cabin, headBar, tailBar);
        return g;
      }

      function buildModernMetropolis2027() {
        const mg = new THREE.Group();
        islandRoot.add(mg);
        const cityBaseGrp = new THREE.Group();
        mg.add(cityBaseGrp);
        const skyGrp = new THREE.Group();
        mg.add(skyGrp);
        const civicGrp = new THREE.Group();
        mg.add(civicGrp);
        const dynamicGrp = new THREE.Group();
        dynamicGrp.visible = false;
        mg.add(dynamicGrp);
        modernState.dynamicGrp = dynamicGrp;

        // Shared architectural materials
        const concreteMat = stdMat(0xdbe2ea, 0.52, 0.15);
        const slateMat = stdMat(0x2d3748, 0.76, 0.16);
        const darkRoadMat = stdMat(0x1b2230, 0.86, 0.08);
        const whiteArchMat = stdMat(0xf4f7fb, 0.34, 0.20);
        const glassAquaMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.46, roughness: 0.14, metalness: 0.62, side: THREE.DoubleSide });
        const poolWaterMat = basicMat(0x22d3ee, { toneMapped: false, op: 0.88 });
        const parkLawnMat = stdMat(0x3f8f4e, 0.90);
        const pylonMat = stdMat(0xf1f5f9, 0.36, 0.24);
        const goldAccentMat = basicMat(0xffd25e, { toneMapped: false });

        // =========================================================================
        // 1. FULL-SCALE FLOATING CITY PLATEAU (EXACT R = 66 PARITY WITH COUNTRYSIDE!)
        // =========================================================================
        const cityTopGeo = new THREE.CylinderGeometry(1.0, 0.96, 2.8, 40);
        cityTopGeo.scale(CITY_RX, 1.0, CITY_RZ);
        const cityTop = enableShadows(new THREE.Mesh(cityTopGeo, stdMat(0x263142, 0.74, 0.18)), false, true);
        cityTop.position.set(CITY_X, -1.28, CITY_Z);
        cityBaseGrp.add(cityTop);

        const cityCliffGeo = new THREE.ConeGeometry(1.0, 34.0, 26, 3);
        cityCliffGeo.rotateX(Math.PI);
        cityCliffGeo.scale(CITY_RX * 0.95, 1.0, CITY_RZ * 0.95);
        const cityCliff = new THREE.Mesh(cityCliffGeo, stdMat(0x474556, 0.93));
        cityCliff.position.set(CITY_X, -19.6, CITY_Z);
        cityBaseGrp.add(cityCliff);

        // Sleek sculpted underside bedrock ribs for monumental silhouette
        for (let ri = 0; ri < 6; ri++) {
          const ra = (ri / 6) * Math.PI * 2 + 0.3;
          const rib = new THREE.Mesh(new THREE.ConeGeometry(12, 22, 6), stdMat(0x3a3949, 0.95));
          rib.rotation.x = Math.PI;
          rib.position.set(CITY_X + Math.cos(ra) * 34, -14.0, CITY_Z + Math.sin(ra) * 34);
          cityBaseGrp.add(rib);
        }

        // Promenade top rim + glowing cyan-gold LED edge ring!
        const parapetGeo = new THREE.TorusGeometry(1.0, 0.020, 6, 64);
        parapetGeo.rotateX(Math.PI / 2);
        parapetGeo.scale(CITY_RX - 0.8, 1.0, CITY_RZ - 0.8);
        const parapet = new THREE.Mesh(parapetGeo, concreteMat);
        parapet.position.set(CITY_X, 0.34, CITY_Z);
        modernState.edgeRimMat = basicMat(0x38bdf8, { toneMapped: false });
        const neonRim = new THREE.Mesh(parapetGeo, modernState.edgeRimMat);
        neonRim.position.set(CITY_X, 0.14, CITY_Z);
        neonRim.scale.set(1.006, 0.8, 1.006);
        cityBaseGrp.add(parapet, neonRim);

        // =========================================================================
        // 2. MASTER-PLANNED URBAN GRID, BOULEVARDS, FLOWER STREET & PARKS
        // =========================================================================
        // District paved ground plates (zero bare voids!)
        const westPlaza = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 0.16, 32), slateMat);
        westPlaza.position.set(CITY_X - 6, 0.14, CITY_Z);
        cityBaseGrp.add(westPlaza);
        const plazaGoldRing = new THREE.Mesh(new THREE.RingGeometry(10.0, 10.6, 36).rotateX(-Math.PI / 2), basicMat(0xffd25e, { toneMapped: false, op: 0.78 }));
        plazaGoldRing.position.set(CITY_X - 6, 0.24, CITY_Z);
        cityBaseGrp.add(plazaGoldRing);

        // Grand East-West Nguyễn Huệ Boulevard & Pedestrian Tet Flower Street (ox = -56..+54, oz = 0)
        const ewRoad = new THREE.Mesh(new THREE.BoxGeometry(110.0, 0.12, 13.5), darkRoadMat);
        ewRoad.position.set(CITY_X - 1.0, 0.16, CITY_Z);
        const flowerStrip = new THREE.Mesh(new THREE.BoxGeometry(92.0, 0.18, 5.2), stdMat(0xc7bca6, 0.76));
        flowerStrip.position.set(CITY_X - 4.0, 0.18, CITY_Z);
        cityBaseGrp.add(ewRoad, flowerStrip);

        // North-South Lê Lợi Boulevard (ox = +12, oz = -50..+50)
        const nsRoad = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.12, 100.0), darkRoadMat);
        nsRoad.position.set(CITY_X + 12.0, 0.16, CITY_Z);
        cityBaseGrp.add(nsRoad);

        // Central Park Lawn Quadrant + Waterfront Park Strips (lush greenery balancing the skyline!)
        [
          [CITY_X - 24, CITY_Z + 38, 16, 10],
          [CITY_X + 34, CITY_Z + 26, 20, 18],
          [CITY_X - 40, CITY_Z - 6, 14, 14],
          [CITY_X - 8, CITY_Z - 42, 18, 12],
          [CITY_X + 42, CITY_Z - 18, 12, 14]
        ].forEach(([px, pz, pw, pd]) => {
          const lawn = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.14, pd), parkLawnMat);
          lawn.position.set(px, 0.14, pz);
          cityBaseGrp.add(lawn);
        });

        // Glowing Tet Flower Street Arches lining Đại Lộ Nguyễn Huệ!
        const archCols = [0xff4f9a, 0xffd25e, 0x38bdf8, 0xff6b6b, 0x3ef095];
        for (let ai = 0; ai < 7; ai++) {
          const ax = CITY_X - 38 + ai * 11.2;
          if (Math.abs(ax - (CITY_X - 6)) < 8.5) continue;
          const ag = new THREE.Group(); ag.position.set(ax, 0.24, CITY_Z);
          const arch = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.18, 6, 18, Math.PI), basicMat(archCols[ai % archCols.length], { toneMapped: false }));
          arch.rotation.y = Math.PI / 2; arch.position.y = 0.2;
          ag.add(arch);
          cityBaseGrp.add(ag);
        }

        // Instanced Crosswalk Stripes, Sidewalk Trees & City Streetlights (lean draw calls!)
        const cwGeo = new THREE.BoxGeometry(0.55, 0.04, 2.2);
        const cwMat = basicMat(0xe2e8f0, { op: 0.78 });
        const cwSpots = [];
        for (let i = -3; i <= 3; i++) {
          cwSpots.push([CITY_X + 5.5, CITY_Z + i * 1.15, 0]);
          cwSpots.push([CITY_X + 18.5, CITY_Z + i * 1.15, 0]);
          cwSpots.push([CITY_X + 12.0 + i * 1.0, CITY_Z - 7.8, Math.PI / 2]);
          cwSpots.push([CITY_X + 12.0 + i * 1.0, CITY_Z + 7.8, Math.PI / 2]);
        }
        const cwMesh = new THREE.InstancedMesh(cwGeo, cwMat, cwSpots.length);
        cwSpots.forEach(([x, z, ry], i) => {
          tmpDummy.position.set(x, 0.24, z); tmpDummy.rotation.set(0, ry, 0); tmpDummy.scale.set(1, 1, 1);
          tmpDummy.updateMatrix(); cwMesh.setMatrixAt(i, tmpDummy.matrix);
        });
        cwMesh.instanceMatrix.needsUpdate = true; cityBaseGrp.add(cwMesh);

        // Ring Boulevard EV Loop (Countryside east turnaround -> Ba Son Bridge -> Full R=52 City Ring!)
        const evPts = [
          new THREE.Vector3(58.0, 0.36, BRIDGE_CITY_Z + 1.8),
          new THREE.Vector3(90.0, 0.36, BRIDGE_CITY_Z + 1.8),
          new THREE.Vector3(102.0, 0.36, 18.0),
          new THREE.Vector3(122.0, 0.36, 46.0),
          new THREE.Vector3(162.0, 0.36, 51.0),
          new THREE.Vector3(196.0, 0.36, 30.0),
          new THREE.Vector3(201.0, 0.36, -6.0),
          new THREE.Vector3(192.0, 0.36, -39.0),
          new THREE.Vector3(156.0, 0.36, -52.0),
          new THREE.Vector3(116.0, 0.36, -42.0),
          new THREE.Vector3(92.0, 0.36, BRIDGE_CITY_Z - 1.8),
          new THREE.Vector3(58.0, 0.36, BRIDGE_CITY_Z - 1.8),
          new THREE.Vector3(54.0, 0.36, BRIDGE_CITY_Z)
        ];
        modernState.evCurve = new THREE.CatmullRomCurve3(evPts, true, 'centripetal', 0.4);
        modernState.evLen = modernState.evCurve.getLength();
        const evFlatCurve = new THREE.CatmullRomCurve3(evPts.map((p) => new THREE.Vector3(p.x, 0, p.z)), true, 'centripetal', 0.4);
        const roadGeo = new THREE.TubeGeometry(evFlatCurve, 112, 2.5, 4, true);
        roadGeo.scale(1, 0.05, 1);
        const roadMesh = new THREE.Mesh(roadGeo, darkRoadMat);
        roadMesh.position.y = 0.23;
        cityBaseGrp.add(roadMesh);

        // Instanced City Sidewalk Trees (lush green canopies + crisp trunks lining boulevards & parks!)
        const treeCoords = [];
        for (let i = 0; i < 42; i++) {
          const ang = (i / 42) * Math.PI * 2;
          const tx = CITY_X + Math.cos(ang) * 57.5, tz = CITY_Z + Math.sin(ang) * 57.5;
          if (Math.abs(tz - BRIDGE_CITY_Z) < 6 && tx < CITY_X) continue;
          treeCoords.push([tx, tz, 0.85 + (i % 3) * 0.16]);
        }
        for (let ix = -44; ix <= 42; ix += 14) {
          if (Math.abs(ix + 6) < 10 || Math.abs(ix - 12) < 6) continue;
          treeCoords.push([CITY_X + ix, CITY_Z - 8.2, 0.92], [CITY_X + ix, CITY_Z + 8.2, 0.92]);
        }
        const cTrGeo = new THREE.CylinderGeometry(0.16, 0.24, 2.6, 5);
        const cCanGeo = new THREE.IcosahedronGeometry(1.42, 0);
        const cityTrunkIM = new THREE.InstancedMesh(cTrGeo, stdMat(0x5c4033, 0.9), treeCoords.length);
        const cityCanopyIM = new THREE.InstancedMesh(cCanGeo, stdMat(0x3b9a57, 0.82), treeCoords.length);
        treeCoords.forEach(([x, z, s], i) => {
          tmpDummy.position.set(x, 1.3 * s + 0.16, z); tmpDummy.rotation.set(0, i * 0.7, 0); tmpDummy.scale.setScalar(s);
          tmpDummy.updateMatrix(); cityTrunkIM.setMatrixAt(i, tmpDummy.matrix);
          tmpDummy.position.set(x, 3.0 * s + 0.16, z); tmpDummy.scale.set(s * 1.1, s * 0.85, s * 1.1);
          tmpDummy.updateMatrix(); cityCanopyIM.setMatrixAt(i, tmpDummy.matrix);
          tmpColor.setHex(i % 4 === 0 ? 0xffd25e : (i % 5 === 0 ? 0xff85b3 : (i % 2 === 0 ? 0x3b9a57 : 0x52b768)));
          cityCanopyIM.setColorAt(i, tmpColor);
        });
        cityTrunkIM.instanceMatrix.needsUpdate = true;
        cityCanopyIM.instanceMatrix.needsUpdate = true;
        if (cityCanopyIM.instanceColor) cityCanopyIM.instanceColor.needsUpdate = true;
        cityBaseGrp.add(cityTrunkIM, cityCanopyIM);

        // Instanced Modern City Streetlights along Ring & Central Avenue!
        const lampPts = [];
        for (let i = 0; i < 28; i++) {
          const p = evFlatCurve.getPointAt(i / 28);
          if (p.x < 86 && p.x > 64) continue;
          lampPts.push([p.x, p.z]);
        }
        const lpPoleIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.08, 4.4, 5), stdMat(0x475569, 0.4, 0.7), lampPts.length);
        const lpBulbIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.16, 0.28), basicMat(0xffe9b0, { toneMapped: false }), lampPts.length);
        lampPts.forEach(([x, z], i) => {
          tmpDummy.position.set(x, 2.38, z); tmpDummy.rotation.set(0, 0, 0); tmpDummy.scale.set(1, 1, 1);
          tmpDummy.updateMatrix(); lpPoleIM.setMatrixAt(i, tmpDummy.matrix);
          tmpDummy.position.set(x, 4.62, z); tmpDummy.updateMatrix(); lpBulbIM.setMatrixAt(i, tmpDummy.matrix);
        });
        lpPoleIM.instanceMatrix.needsUpdate = true; lpBulbIM.instanceMatrix.needsUpdate = true;
        cityBaseGrp.add(lpPoleIM, lpBulbIM);

        // =========================================================================
        // 3. GRAND TWIN-PYLON CABLE-STAYED BRIDGE ("Cầu Ba Son 2027": x=56..90, z=-13.5)
        // =========================================================================
        const brG = new THREE.Group();
        const deck = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(36.0, 0.72, 8.6), stdMat(0x252c38, 0.78)), true, true);
        deck.position.set(73.0, 0.16, BRIDGE_CITY_Z);
        brG.add(deck);
        for (let i = -15; i <= 15; i += 3) {
          const dash = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 0.16), goldAccentMat);
          dash.position.set(73.0 + i, 0.54, BRIDGE_CITY_Z); brG.add(dash);
        }
        [-4.15, 4.15].forEach((rz) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(36.0, 0.90, 0.14), glassAquaMat);
          rail.position.set(73.0, 0.92, BRIDGE_CITY_Z + rz); brG.add(rail);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(36.0, 0.14, 0.24), pylonMat);
          cap.position.set(73.0, 1.40, BRIDGE_CITY_Z + rz); brG.add(cap);
        });
        modernState.cableMat = basicMat(0x67e8f9, { toneMapped: false });
        // Twin leaning sculpted white pylons framing the sky canyon!
        [68.0, 78.0].forEach((pxBase, pi) => {
          const dirLean = pi === 0 ? -1 : 1;
          const pier = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.6, 5.8, 8), stdMat(0x94a3b8, 0.72));
          pier.position.set(pxBase, -2.7, BRIDGE_CITY_Z); brG.add(pier);
          const pyl = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(1.5, 36.0, 1.7), pylonMat), true, true);
          pyl.position.set(pxBase + dirLean * 2.4, 17.5, BRIDGE_CITY_Z);
          pyl.rotation.z = -dirLean * 0.13;
          brG.add(pyl);
          const cross = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 6.2), pylonMat);
          cross.position.set(pxBase + dirLean * 1.1, 10.2, BRIDGE_CITY_Z); brG.add(cross);
          for (let i = 0; i < 6; i++) {
            const py = 15.0 + i * 3.1;
            const px = pxBase + dirLean * ((py - 0.5) * 0.13);
            [-1, 1].forEach((sd) => {
              const dx = pxBase + sd * (4.0 + i * 1.65);
              [-4.0, 4.0].forEach((rz) => {
                const pA = new THREE.Vector3(px, py, BRIDGE_CITY_Z + rz * 0.16);
                const pB = new THREE.Vector3(dx, 1.0, BRIDGE_CITY_Z + rz);
                const len = pA.distanceTo(pB);
                const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, len, 4), modernState.cableMat);
                cab.position.copy(pA).lerp(pB, 0.5);
                cab.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pB.clone().sub(pA).normalize());
                brG.add(cab);
              });
            });
          }
        });
        for (let i = -14; i <= 14; i += 7) {
          [-4.2, 4.2].forEach((rz) => {
            const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.8, 5), stdMat(0x64748b, 0.4, 0.7));
            sp.position.set(73.0 + i, 2.3, BRIDGE_CITY_Z + rz); brG.add(sp);
            const lm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.28), basicMat(0xfff1c1, { toneMapped: false }));
            lm.position.set(73.0 + i, 4.2, BRIDGE_CITY_Z + rz * 0.9); brG.add(lm);
            modernState.cityNightHalos.push(zoneD.addNightHalo(brG, 0xffe4a1, 73.0 + i, 4.1, BRIDGE_CITY_Z + rz * 0.85, 3.6, 0.34));
          });
        }
        mg.add(brG);
        registerAsm(brG, 3.0, 2.2, 'bridgeSpan', 0);

        // =========================================================================
        // 4. ELEVATED METRO VIADUCT, 2 GLASS STATIONS & 5-CAR BULLET TRAIN
        // =========================================================================
        const metroPts = [
          new THREE.Vector3(60.0, 6.2, -9.2),
          new THREE.Vector3(92.0, 6.2, -9.2),
          new THREE.Vector3(112.0, 6.2, 8.8),
          new THREE.Vector3(148.0, 6.2, 10.5),
          new THREE.Vector3(172.0, 6.2, 10.5),
          new THREE.Vector3(198.0, 6.2, 42.0),
          new THREE.Vector3(208.0, 6.2, 10.0),
          new THREE.Vector3(204.0, 6.2, -26.0),
          new THREE.Vector3(178.0, 6.2, -55.0),
          new THREE.Vector3(134.0, 6.2, -56.0),
          new THREE.Vector3(96.0, 6.2, -38.0),
          new THREE.Vector3(86.0, 6.2, -16.8),
          new THREE.Vector3(60.0, 6.2, -12.0)
        ];
        modernState.metroCurve = new THREE.CatmullRomCurve3(metroPts, true, 'centripetal', 0.45);
        modernState.metroLen = modernState.metroCurve.getLength();
        const metroFlatCurve = new THREE.CatmullRomCurve3(metroPts.map((p) => new THREE.Vector3(p.x, 0, p.z)), true, 'centripetal', 0.45);
        const trackGeo = new THREE.TubeGeometry(metroFlatCurve, 128, 1.08, 6, true);
        trackGeo.scale(1, 0.36, 1);
        const trackMesh = enableShadows(new THREE.Mesh(trackGeo, stdMat(0xcbd5e1, 0.45, 0.25)), true, true);
        trackMesh.position.y = 6.02;
        cityBaseGrp.add(trackMesh);
        const railGlow = new THREE.Mesh(new THREE.TubeGeometry(metroFlatCurve, 96, 0.16, 4, true), basicMat(0x38bdf8, { toneMapped: false }));
        railGlow.position.y = 5.72;
        cityBaseGrp.add(railGlow);
        for (let i = 0; i < 20; i++) {
          const pt = modernState.metroCurve.getPointAt(i / 20);
          if (pt.x > 64.0 && pt.x < 83.0) continue;
          const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 6.1, 7), stdMat(0x94a3b8, 0.72));
          pier.position.set(pt.x, 2.95, pt.z); cityBaseGrp.add(pier);
        }
        // Two sleek arched glass Metro Stations ("GA BA SON" & "GA CÔNG VIÊN")!
        [
          [94.0, 5.8, -7.8, 0.34, 'GA BA SON'],
          [205.0, 5.8, -4.0, Math.PI / 2, 'GA CÔNG VIÊN']
        ].forEach(([sx, sy, sz, srot, label]) => {
          const stG = new THREE.Group(); stG.position.set(sx, sy, sz); stG.rotation.y = srot;
          const stPlat = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.45, 4.4), stdMat(0xe2e8f0, 0.5));
          const stCanGeo = new THREE.CylinderGeometry(2.6, 2.6, 11.2, 14, 1, true, 0, Math.PI);
          stCanGeo.rotateZ(Math.PI / 2);
          const stCan = new THREE.Mesh(stCanGeo, glassAquaMat); stCan.position.y = 1.65;
          const stSign = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.35), basicMat(0xffffff, { map: createHorizontalSignTexture(label, '#0c4a6e', '#7dd3fc'), double: true }));
          stSign.position.set(0, 3.7, 2.4);
          stG.add(stPlat, stCan, stSign); cityBaseGrp.add(stG);
        });

        // 5-Car Sleek Bullet Metro Train!
        const carShellMat = stdMat(0xf8fafc, 0.22, 0.45);
        const carStripeMat = basicMat(0x0ea5e9, { toneMapped: false });
        const carWinMat = basicMat(0xffe7a8, { toneMapped: false });
        for (let ci = 0; ci < 5; ci++) {
          const cg = new THREE.Group();
          const body = new THREE.Mesh(new THREE.BoxGeometry(1.58, 1.48, 3.65), carShellMat); body.position.y = 0.85;
          const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.22, 3.68), carStripeMat); stripe.position.y = 0.42;
          const goldBand = new THREE.Mesh(new THREE.BoxGeometry(1.63, 0.1, 3.68), goldAccentMat); goldBand.position.y = 0.62;
          const winL = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.50, 2.95), carWinMat); winL.position.y = 1.05;
          cg.add(body, stripe, goldBand, winL);
          if (ci === 0 || ci === 4) {
            const nose = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.55, 4), carShellMat);
            nose.rotation.y = Math.PI / 4;
            nose.rotation.x = ci === 0 ? Math.PI / 2 : -Math.PI / 2;
            nose.position.set(0, 0.78, ci === 0 ? 2.55 : -2.55);
            const hl = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 0.12), basicMat(ci === 0 ? 0xffffff : 0xff2d55, { toneMapped: false }));
            hl.position.set(0, 0.56, ci === 0 ? 2.95 : -2.95);
            cg.add(nose, hl);
          }
          dynamicGrp.add(cg); modernState.metroCars.push(cg);
        }

        // =========================================================================
        // 5. 8 DISTINCT ARCHITECTURAL SKYSCRAPERS (EVERY TOWER UNIQUE LED & SILHOUETTE!)
        // =========================================================================
        // (1) LANDMARK 81 SPIRE (Style 0: Vertical Rising Energy Curtain, H = 68!)
        const lmX = CITY_X - 14.0, lmZ = CITY_Z - 24.0;
        const lmG = new THREE.Group(); lmG.position.set(lmX, 0.18, lmZ);
        const lmMat = createLedFacadeMat(1.1, 0x38bdf8, 0xffd166, 6.0, 28.0, 0, 0x3b82b8);
        [
          [0, 0, 68.0], [-3.2, 0, 56.0], [3.2, 0, 50.0], [0, -3.2, 60.0], [0, 3.2, 46.0],
          [-3.2, -3.2, 38.0], [3.2, -3.2, 34.0], [-3.2, 3.2, 30.0], [3.2, 3.2, 26.0]
        ].forEach(([sx, sz, sh]) => {
          const b = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(3.25, sh, 3.25), lmMat), true, true);
          b.position.set(sx, sh * 0.5, sz); lmG.add(b);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.42, 3.4), basicMat(0xffe17a, { toneMapped: false }));
          cap.position.set(sx, sh + 0.15, sz); lmG.add(cap);
        });
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.55, 16.0, 6), stdMat(0xe2e8f0, 0.3, 0.8));
        spire.position.set(0, 76.0, 0); lmG.add(spire);
        modernState.beaconMat = basicMat(0xff2e55, { toneMapped: false });
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), modernState.beaconMat);
        beacon.position.set(0, 84.4, 0); lmG.add(beacon);
        const cityFlagFinialHalo = makeGlowSprite(0xffde6a, 4.4, 0.65);
        cityFlagFinialHalo.position.set(0, 83.2, 0); lmG.add(cityFlagFinialHalo);
        modernState.cityNightHalos.push(cityFlagFinialHalo);
        modernState.cityFlagAnchor = { x: lmX + 0.22, yBase: 68.8, yTop: 78.6, z: lmZ };
        modernState.cityNightHalos.push(zoneD.addNightHalo(lmG, 0x38bdf8, 0, 64.0, 0, 22.0, 0.38));
        skyGrp.add(lmG); registerAsm(lmG, 3.5, 2.6, 'growY', 0.18);
        modernState.cityHeroPad = { x: lmX, y: 69.2, z: lmZ };
        modernState.rooftopPads.push({ x: lmX, y: 69.2, z: lmZ });

        // (2) BITEXCO LOTUS HELIPAD TOWER (Style 5: Dual-Color Helical Spiral Ribbons, H = 46!)
        const bxX = CITY_X - 34.0, bxZ = CITY_Z - 28.0;
        const bxG = new THREE.Group(); bxG.position.set(bxX, 0.18, bxZ);
        const bxMat = createLedFacadeMat(2.7, 0xff6fa5, 0x38bdf8, 10.0, 24.0, 5, 0x5c8ab5);
        const bxPts = [
          new THREE.Vector2(4.6, 0), new THREE.Vector2(5.1, 14), new THREE.Vector2(4.8, 30),
          new THREE.Vector2(3.6, 42), new THREE.Vector2(2.6, 46)
        ];
        const bxBody = enableShadows(new THREE.Mesh(new THREE.LatheGeometry(bxPts, 16), bxMat), true, true);
        bxBody.scale.set(1.22, 1.0, 0.80); bxG.add(bxBody);
        const heliArm = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.6, 2.6), stdMat(0xcbd5e1, 0.35, 0.6));
        heliArm.position.set(4.0, 34.5, 0); bxG.add(heliArm);
        const heliPad = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.1, 0.45, 18), stdMat(0x1e293b, 0.4, 0.5));
        heliPad.position.set(7.2, 34.85, 0); bxG.add(heliPad);
        const heliRing = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.85, 24).rotateX(-Math.PI / 2), basicMat(0x38bdf8, { toneMapped: false }));
        heliRing.position.set(7.2, 35.12, 0); bxG.add(heliRing);
        skyGrp.add(bxG); registerAsm(bxG, 3.9, 2.4, 'growY', 0.18);
        modernState.rooftopPads.push({ x: bxX, y: 46.8, z: bxZ });

        // (3) TWIN SKYBRIDGE TOWERS (Style 2: Diagrid Diamond X-Lattice, H = 48!)
        const twX = CITY_X + 28.0, twZ = CITY_Z - 26.0;
        const twG = new THREE.Group(); twG.position.set(twX, 0.18, twZ);
        const twMat = createLedFacadeMat(3.4, 0x22d3ee, 0xc084fc, 8.0, 22.0, 2, 0x43789c);
        [-6.6, 6.6].forEach((ox) => {
          const tShaft = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.3, 46.0, 8), twMat), true, true);
          tShaft.position.set(ox, 23.0, 0); twG.add(tShaft);
          const tCrown = new THREE.Mesh(new THREE.ConeGeometry(3.8, 5.2, 8), basicMat(0x67e8f9, { toneMapped: false, op: 0.72 }));
          tCrown.position.set(ox, 48.6, 0); twG.add(tCrown);
        });
        [27.5, 31.8].forEach((by) => {
          const sBr = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.5, 3.2), glassAquaMat);
          sBr.position.set(0, by, 0); twG.add(sBr);
        });
        skyGrp.add(twG); registerAsm(twG, 4.1, 2.5, 'growY', 0.18);
        modernState.rooftopPads.push({ x: twX, y: 50.5, z: twZ });

        // (4) TWISTING HELIX TOWER (Style 1: Audio-Spectrum Equalizer Ribbons, H = 42!)
        const hxG = new THREE.Group(); hxG.position.set(CITY_X + 46.0, 0.18, CITY_Z - 18.0);
        const hxMat = createLedFacadeMat(5.1, 0x3ef095, 0x38bdf8, 8.0, 20.0, 1, 0x3c8f83);
        for (let si = 0; si < 14; si++) {
          const sh = 3.0, sy = si * sh + sh * 0.5;
          const sc = 1.0 - si * 0.025;
          const slab = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(7.2 * sc, sh * 0.96, 5.2 * sc), hxMat), true, true);
          slab.position.y = sy; slab.rotation.y = si * 0.11;
          hxG.add(slab);
        }
        skyGrp.add(hxG); registerAsm(hxG, 4.3, 2.2, 'growY', 0.18);

        // (5) TOKYO SHIBUYA CURVED 3D LED MEDIA TOWER (Style 7: Cyber Wave Plasma, H = 32!)
        const mwG = new THREE.Group(); mwG.position.set(CITY_X + 24.0, 0.18, CITY_Z - 4.0);
        const mwMat = createLedFacadeMat(6.8, 0xff3b6b, 0xffd166, 8.0, 18.0, 7, 0x566c9e);
        const mwBase = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(11.6, 32.0, 10.2), mwMat), true, true);
        mwBase.position.y = 16.0; mwG.add(mwBase);
        const bbTex = createScrollingLedTexture();
        modernState.billboardUni = { uTime: { value: 0 }, uTex: { value: bbTex }, uIsDark: { value: isDarkMode ? 1.0 : 0.0 } };
        const bbMat = new THREE.ShaderMaterial({
          uniforms: modernState.billboardUni,
          vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `
            uniform float uTime; uniform sampler2D uTex; uniform float uIsDark; varying vec2 vUv;
            void main() {
              vec2 uv = vec2(fract(vUv.x + uTime * 0.075), vUv.y);
              vec3 c = texture2D(uTex, uv).rgb;
              float scan = 0.88 + 0.12 * sin(vUv.y * 140.0);
              float edge = smoothstep(0.0, 0.04, vUv.x) * smoothstep(1.0, 0.96, vUv.x) * smoothstep(0.0, 0.05, vUv.y) * smoothstep(1.0, 0.95, vUv.y);
              vec3 border = vec3(1.0, 0.82, 0.32) * (0.7 + 0.3 * sin(uTime * 4.0));
              vec3 finalC = mix(border, c * scan * mix(0.95, 1.25, uIsDark), edge);
              gl_FragColor = vec4(finalC, 1.0);
            }
          `,
          side: THREE.DoubleSide
        });
        // Giant wrap-around curved corner LED billboard screen!
        const bbCurveGeo = new THREE.CylinderGeometry(8.6, 8.6, 6.2, 24, 1, true, -Math.PI * 0.42, Math.PI * 0.84);
        const bbCurve = new THREE.Mesh(bbCurveGeo, bbMat);
        bbCurve.position.set(0.8, 17.5, 0.8); bbCurve.rotation.y = Math.PI * 0.72;
        mwG.add(bbCurve);
        skyGrp.add(mwG); registerAsm(mwG, 4.4, 2.2, 'growY', 0.18);

        // (6) CANTILEVERED JENGA CUBE TOWER (Style 4: Sparkling Pixel Mosaic Matrix, H = 35!)
        const jgG = new THREE.Group(); jgG.position.set(CITY_X + 42.0, 0.18, CITY_Z - 3.0);
        const jgMat = createLedFacadeMat(8.2, 0xffd24c, 0xff4f9a, 6.0, 14.0, 4, 0x877b59);
        [[0, 0, 8.0, 7.0, 7.8], [1.6, 0.8, 7.2, 7.0, 7.2], [-1.8, -0.6, 7.4, 7.0, 7.0], [1.2, -1.2, 6.6, 7.0, 6.4], [-0.4, 0.5, 6.2, 7.0, 6.0]].forEach(([ox, oz, w, h, d], idx) => {
          const blk = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), jgMat), true, true);
          blk.position.set(ox, idx * h + h * 0.5, oz); jgG.add(blk);
          const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.24, d + 0.25), basicMat(idx % 2 ? 0xff4f9a : 0xffd24c, { toneMapped: false }));
          rim.position.set(ox, idx * h + 0.14, oz); jgG.add(rim);
        });
        skyGrp.add(jgG); registerAsm(jgG, 4.6, 2.0, 'growY', 0.18);

        // (7) OCTAGONAL PAGODA-MODERN TOWER (Taipei 101 inspired - Style 3: Upward Spring Chevrons, H = 42!)
        const pgX = CITY_X + 18.0, pgZ = CITY_Z + 40.0;
        const pgG = new THREE.Group(); pgG.position.set(pgX, 0.18, pgZ);
        const pgMat = createLedFacadeMat(9.5, 0xffd24c, 0xda251d, 8.0, 20.0, 3, 0x457d7d);
        const pgPodium = new THREE.Mesh(new THREE.BoxGeometry(9.6, 9.0, 9.6), pgMat); pgPodium.position.y = 4.5; pgG.add(pgPodium);
        for (let ti = 0; ti < 6; ti++) {
          const rB = 4.6 - ti * 0.34, rT = 5.3 - ti * 0.34, th = 5.0;
          const tier = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(rT, rB, th, 8), pgMat), true, true);
          tier.position.y = 9.0 + ti * th + th * 0.5; pgG.add(tier);
          const lip = new THREE.Mesh(new THREE.TorusGeometry(rT + 0.12, 0.18, 6, 8), goldAccentMat);
          lip.rotation.x = Math.PI / 2; lip.position.y = 9.0 + (ti + 1) * th; pgG.add(lip);
        }
        const pgTip = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.85, 6.0, 8), stdMat(0xe2e8f0, 0.3, 0.8));
        pgTip.position.y = 42.0; pgG.add(pgTip);
        skyGrp.add(pgG); registerAsm(pgG, 4.7, 2.3, 'growY', 0.18);
        modernState.rooftopPads.push({ x: pgX, y: 45.2, z: pgZ });

        // (8) STEPPED ECO-TERRACE TOWER (Style 6: Architectural Warm Luxury, H = 28!)
        const ecoG = new THREE.Group(); ecoG.position.set(CITY_X - 42.0, 0.18, CITY_Z + 34.0);
        const ecoMat = createLedFacadeMat(10.8, 0x3ef095, 0xffd166, 8.0, 14.0, 6, 0x5c8c78);
        [[11.0, 9.0, 10.0, 4.5], [8.8, 8.0, 8.0, 13.0], [6.6, 7.0, 6.0, 20.5], [4.4, 4.5, 4.2, 26.2]].forEach(([w, h, d, cy]) => {
          const fl = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ecoMat), true, true);
          fl.position.y = cy; ecoG.add(fl);
          const garden = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.42, d + 0.6), parkLawnMat);
          garden.position.y = cy + h * 0.5 + 0.15; ecoG.add(garden);
        });
        skyGrp.add(ecoG); registerAsm(ecoG, 4.8, 2.0, 'growY', 0.18);

        // Blade neon signs flanking key commercial towers!
        [
          [CITY_X + 24.0, CITY_Z - 4.0, -6.5, 22, 5.2, 'TOKYO', '#1e1b4b', '#7dd3fc'],
          [CITY_X - 14.0, CITY_Z - 24.0, -5.8, 32, 4.6, 'SAIGON', '#064e3b', '#6ee7b7'],
          [CITY_X + 28.0, CITY_Z - 26.0, 11.4, 34, 1.5, '2027', '#7f1d1d', '#fde047'],
          [CITY_X + 18.0, CITY_Z + 40.0, -5.6, 26, 4.6, 'XUÂN', '#3b0764', '#e9d5ff']
        ].forEach(([tx, tz, ox, sy, oz, txt, bg, fg]) => {
          const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 8.8), basicMat(0xffffff, { map: createVerticalSignTexture(txt, bg, fg), double: true }));
          sg.position.set(tx + ox, sy, tz + oz); skyGrp.add(sg);
        });

        // =========================================================================
        // 6. FULL CIVIC, LIFESTYLE & ENTERTAINMENT INFRASTRUCTURE ("ĐỦ CÔNG TRÌNH!")
        // =========================================================================
        // (A) GRAND OPERA / PERFORMING ARTS DOME ("Nhà Hát Ánh Sáng")
        const opG = new THREE.Group(); opG.position.set(CITY_X - 42.0, 0.20, CITY_Z - 15.8);
        const opPool = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 0.18, 28), poolWaterMat);
        opPool.position.y = 0.08; opG.add(opPool);
        const opBase = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.2, 1.4, 24), concreteMat);
        opBase.position.y = 0.7; opG.add(opBase);
        [0, 1.15, -1.15].forEach((ang, si) => {
          const shellGeo = new THREE.SphereGeometry(4.8 - si * 0.45, 16, 12, 0, Math.PI, 0, Math.PI * 0.56);
          const sh = enableShadows(new THREE.Mesh(shellGeo, whiteArchMat), true, true);
          sh.scale.set(1.25, 1.0 + (si === 0 ? 0.35 : 0.08), 0.78);
          sh.position.set(si === 0 ? 0 : (si === 1 ? -2.8 : 2.8), 1.35, 0);
          sh.rotation.y = ang * 0.5; opG.add(sh);
        });
        const opGlow = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.2, 0.4), basicMat(0xffe099, { toneMapped: false }));
        opGlow.position.set(0, 2.5, 3.6); opG.add(opGlow);
        civicGrp.add(opG); registerAsm(opG, 3.7, 2.0, 'pop', 0.2);

        // (B) MODERN SHOPPING MALL ("TTTM Xuân 2027")
        const mlG = new THREE.Group(); mlG.position.set(CITY_X - 12.0, 0.20, CITY_Z + 19.5);
        const mlMat = createLedFacadeMat(12.2, 0xffd25e, 0xff5ea3, 8.0, 6.0, 6, 0x7c8fa6);
        const mlBody = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(19.0, 8.4, 11.4), mlMat), true, true);
        mlBody.position.y = 4.2; mlG.add(mlBody);
        const mlDome = new THREE.Mesh(new THREE.SphereGeometry(4.6, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.46), glassAquaMat);
        mlDome.scale.set(1.4, 0.55, 0.9); mlDome.position.y = 8.4; mlG.add(mlDome);
        const mlSign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.7), basicMat(0xffffff, { map: createHorizontalSignTexture('MALL 2027', '#8b1514', '#ffe58c'), double: true }));
        mlSign.position.set(0, 9.2, 5.9); mlG.add(mlSign);
        civicGrp.add(mlG); registerAsm(mlG, 4.0, 2.0, 'growY', 0.2);

        // (C) CITY HOSPITAL ("Bệnh Viện Đa Khoa") with glowing Red Cross & rooftop Helipad!
        const hpG = new THREE.Group(); hpG.position.set(CITY_X - 34.0, 0.20, CITY_Z + 18.0);
        const hpMain = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(12.6, 14.2, 7.6), whiteArchMat), true, true);
        hpMain.position.y = 7.1; hpG.add(hpMain);
        const hpWing = new THREE.Mesh(new THREE.BoxGeometry(6.8, 7.8, 12.2), stdMat(0xe2e8f0, 0.4, 0.15));
        hpWing.position.set(-4.2, 3.9, 1.2); hpG.add(hpWing);
        const crossMat = basicMat(0xef4444, { toneMapped: false });
        const cx1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 0.18), crossMat); cx1.position.set(1.5, 10.6, 3.9);
        const cx2 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 2.6, 0.18), crossMat); cx2.position.set(1.5, 10.6, 3.9);
        const hpSign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.2), basicMat(0xffffff, { map: createHorizontalSignTexture('BỆNH VIỆN', '#f8fafc', '#dc2626'), double: true }));
        hpSign.position.set(1.5, 13.0, 3.9);
        const hpPad = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.2, 20).rotateX(-Math.PI / 2), basicMat(0xef4444, { toneMapped: false }));
        hpPad.position.set(2.4, 14.28, 0);
        hpG.add(cx1, cx2, hpSign, hpPad);
        civicGrp.add(hpG); registerAsm(hpG, 4.2, 2.0, 'growY', 0.2);

        // (D) TECH UNIVERSITY CAMPUS ("Đại Học Công Nghệ") with Clock Tower & Solar Panels!
        const uniG = new THREE.Group(); uniG.position.set(CITY_X - 24.0, 0.20, CITY_Z + 40.0);
        const uHall = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(13.5, 6.2, 7.2), stdMat(0xd9e4ec, 0.48, 0.2)), true, true);
        uHall.position.y = 3.1; uniG.add(uHall);
        const uClockT = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(2.8, 16.5, 2.8), whiteArchMat), true, true);
        uClockT.position.set(5.4, 8.25, 0); uniG.add(uClockT);
        const uDial = new THREE.Mesh(new THREE.CircleGeometry(0.95, 16), basicMat(0xfff3c4, { toneMapped: false, double: true }));
        uDial.position.set(5.4, 14.0, 1.46); uniG.add(uDial);
        const uRoof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 2.6, 4), stdMat(0x0369a1, 0.35, 0.6));
        uRoof.rotation.y = Math.PI / 4; uRoof.position.set(5.4, 17.8, 0); uniG.add(uRoof);
        for (let sp = 0; sp < 3; sp++) {
          const sol = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 4.2), stdMat(0x0f172a, 0.22, 0.85));
          sol.position.set(-4.2 + sp * 3.5, 6.5, 0); sol.rotation.x = 0.22; uniG.add(sol);
        }
        civicGrp.add(uniG); registerAsm(uniG, 4.5, 1.8, 'growY', 0.2);

        // (E) FUTURISTIC SPORTS STADIUM ("Sân Vận Động 2027") with open oculus & glowing green pitch!
        const stG2 = new THREE.Group(); stG2.position.set(CITY_X + 32.0, 0.22, CITY_Z + 26.0);
        const pitch = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 8.6, 0.18, 28), basicMat(0x22c55e, { toneMapped: false }));
        pitch.scale.set(1.22, 1.0, 0.90); pitch.position.y = 0.25; stG2.add(pitch);
        const pLine = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.35, 24).rotateX(-Math.PI / 2), basicMat(0xffffff, { toneMapped: false }));
        pLine.position.y = 0.36; stG2.add(pLine);
        const bowl = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(13.2, 10.6, 5.2, 28, 1, true), whiteArchMat), true, true);
        bowl.scale.set(1.22, 1.0, 0.90); bowl.position.y = 2.6; stG2.add(bowl);
        const roofRing = new THREE.Mesh(new THREE.TorusGeometry(10.8, 1.75, 8, 32), stdMat(0xe2e8f0, 0.32, 0.25));
        roofRing.rotation.x = Math.PI / 2; roofRing.scale.set(1.22, 0.90, 0.55); roofRing.position.y = 5.3; stG2.add(roofRing);
        const stGlowRing = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.22, 6, 36), basicMat(0x38bdf8, { toneMapped: false }));
        stGlowRing.rotation.x = Math.PI / 2; stGlowRing.scale.set(1.22, 0.90, 1.0); stGlowRing.position.y = 6.0; stG2.add(stGlowRing);
        [[-10.5, -7], [10.5, -7], [-10.5, 7], [10.5, 7]].forEach(([fx, fz]) => {
          const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 11.5, 5), stdMat(0x64748b, 0.4, 0.7));
          fl.position.set(fx, 5.8, fz); stG2.add(fl);
          const hd = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.65, 0.45), basicMat(0xfffbe6, { toneMapped: false }));
          hd.position.set(fx, 11.6, fz); stG2.add(hd);
        });
        civicGrp.add(stG2); registerAsm(stG2, 4.4, 2.2, 'rise', 0.2);

        // (F) HIGH-TECH SUN WHEEL FERRIS WHEEL (R = 13.5, top y = 32, glowing neon gondolas!)
        const fwG = new THREE.Group(); fwG.position.set(CITY_X + 49.0, 0.22, CITY_Z + 11.0); fwG.rotation.y = -0.35;
        [[-2.2, 0], [2.2, 0]].forEach(([ox]) => {
          const legA = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 20.5, 6), pylonMat);
          legA.position.set(ox, 9.6, -4.0); legA.rotation.x = 0.21;
          const legB = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 20.5, 6), pylonMat);
          legB.position.set(ox, 9.6, 4.0); legB.rotation.x = -0.21;
          fwG.add(legA, legB);
        });
        const wheelRim = new THREE.Group(); wheelRim.position.y = 18.8;
        wheelRim.add(new THREE.Mesh(new THREE.TorusGeometry(13.0, 0.36, 8, 36), basicMat(0xff5ea3, { toneMapped: false })));
        wheelRim.add(new THREE.Mesh(new THREE.TorusGeometry(11.6, 0.18, 6, 32), basicMat(0x38bdf8, { toneMapped: false })));
        const gCols = [0xffd25e, 0xff5ea3, 0x38bdf8, 0x3ef095];
        for (let gi = 0; gi < 16; gi++) {
          const a = (gi / 16) * Math.PI * 2;
          const spk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 25.8, 4), stdMat(0xe2e8f0, 0.3, 0.6));
          spk.rotation.z = a; if (gi < 8) wheelRim.add(spk);
          const gond = new THREE.Mesh(new THREE.SphereGeometry(0.76, 8, 6), basicMat(gCols[gi % 4], { toneMapped: false }));
          gond.position.set(Math.cos(a) * 13.0, Math.sin(a) * 13.0, 0);
          wheelRim.add(gond);
          modernState.sunWheelGondolas.push(gond);
        }
        modernState.sunWheelRim = wheelRim;
        fwG.add(wheelRim);
        civicGrp.add(fwG); registerAsm(fwG, 4.8, 2.2, 'rise', 0.2);

        // (G) 3 MODERN ECO-CONDO APARTMENT BLOCKS with Glowing Cyan Rooftop Pools!
        const condoMat = createLedFacadeMat(14.5, 0xffd166, 0x67e8f9, 7.0, 12.0, 6, 0x8ea4b8);
        [
          [CITY_X - 4.0, CITY_Z + 43.0, 9.6, 18.0, 6.8],
          [CITY_X + 6.0, CITY_Z + 45.0, 8.2, 22.0, 6.2],
          [CITY_X - 4.0, CITY_Z - 42.0, 12.0, 20.0, 7.4]
        ].forEach(([cx, cz, cw, ch, cd], ci) => {
          const cg = new THREE.Group(); cg.position.set(cx, 0.20, cz);
          const body = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd), condoMat), true, true);
          body.position.y = ch * 0.5; cg.add(body);
          const pool = new THREE.Mesh(new THREE.BoxGeometry(cw * 0.55, 0.25, cd * 0.45), poolWaterMat);
          pool.position.y = ch + 0.14; cg.add(pool);
          civicGrp.add(cg); registerAsm(cg, 4.2 + ci * 0.15, 2.0, 'growY', 0.2);
        });

        // =========================================================================
        // 7. QUẢNG TRƯỜNG ÁNH SÁNG 2027 (HOLOGRAM GLOBE + DANCING FOUNTAINS + CYBER TREES)
        // =========================================================================
        const hG = new THREE.Group(); hG.position.set(CITY_X - 6.0, 0.25, CITY_Z);
        const hBase = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 0.72, 20), poolWaterMat);
        hBase.position.y = 0.36;
        const hCore = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 1.0, 16), stdMat(0x1e293b, 0.35, 0.6));
        hCore.position.y = 0.52;
        modernState.holoGlobe = new THREE.Mesh(new THREE.IcosahedronGeometry(2.85, 1), basicMat(0xffd25e, { wireframe: true, toneMapped: false, op: 0.94 }));
        modernState.holoGlobe.position.y = 5.4;
        modernState.holoRingA = new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.10, 6, 32), basicMat(0x38bdf8, { toneMapped: false }));
        modernState.holoRingA.position.y = 5.4;
        modernState.holoRingB = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.10, 6, 32), basicMat(0xff5ea3, { toneMapped: false }));
        modernState.holoRingB.position.y = 5.4; modernState.holoRingB.rotation.x = Math.PI * 0.35;
        modernState.cityNightHalos.push(zoneD.addNightHalo(hG, 0xffd25e, 0, 5.4, 0, 12.5, 0.42));
        hG.add(hBase, hCore, modernState.holoGlobe, modernState.holoRingA, modernState.holoRingB);
        mg.add(hG); registerAsm(hG, 4.6, 1.8, 'pop', 0.25);

        // Animated Dancing Fountain Water Jets around the 2027 Globe!
        const fCount = 32;
        const fGeo = new THREE.BufferGeometry();
        const fPos = new Float32Array(fCount * 3);
        fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
        modernState.fountainJets = new THREE.Points(fGeo, new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.72, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false }));
        modernState.fountainData = Array.from({ length: fCount }, (_, i) => ({ ang: (i % 8) * (Math.PI / 4), phase: (i / fCount) }));
        modernState.fountainJets.position.set(CITY_X - 6.0, 0.72, CITY_Z);
        dynamicGrp.add(modernState.fountainJets);

        // Fiber-Optic Cyber Mai & Đào Blossom Trees lining Đại Lộ Nguyễn Huệ!
        const cTrunkMat = stdMat(0x334155, 0.45, 0.65);
        [[-22, -2], [-14, 2], [2, -2], [8, 2], [-30, 2], [-44, -2], [2, -16], [-18, -16]].forEach(([ox, oz], ti) => {
          const ct = new THREE.Group(); ct.position.set(CITY_X + ox, 0.22, CITY_Z + oz);
          const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 3.8, 6), cTrunkMat); tr.position.y = 1.9;
          const bMat = basicMat(ti % 2 === 0 ? 0xffd25e : 0xff7aa2, { toneMapped: false, op: 0.90 });
          modernState.cyberBlossomMats.push(bMat);
          const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.75, 0), bMat);
          crown.scale.set(1.25, 0.72, 1.25); crown.position.y = 4.1;
          ct.add(tr, crown); cityBaseGrp.add(ct);
        });

        registerAsm(cityBaseGrp, 0.4, 2.25, 'spiralRise', 0);

        // Grand Waving Vietnamese Flag flying atop Landmark 81 Spire (exact 2:3 ratio, GPU wind + night lighting!)
        if (modernState.cityFlagAnchor) {
          const cf = new THREE.Mesh(flagGeo, flagMesh.material);
          cf.position.set(modernState.cityFlagAnchor.x, modernState.cityFlagAnchor.yBase, modernState.cityFlagAnchor.z);
          cf.rotation.y = -0.22;
          cf.scale.set(0.02, 1.18, 1.18);
          cf.visible = false;
          islandRoot.add(cf);
          modernState.cityFlagMesh = cf;
        }

        // =========================================================================
        // 8. LIVING MOBILITY: 14 VARIED EVs/BUSES, 6 ROBOTS, 8 DRONES, 2 eVTOLs, 26 CITIZENS!
        // =========================================================================
        const evPalette = [
          [0x0ea5e9, 'sedan'], [0xf8fafc, 'suv'], [0xdc2626, 'sedan'], [0x10b981, 'bus'],
          [0xf59e0b, 'sedan'], [0xa855f7, 'suv'], [0x38bdf8, 'sedan'], [0x0284c7, 'bus'],
          [0xf43f5e, 'sedan'], [0xe2e8f0, 'suv'], [0x22c55e, 'sedan'], [0xeab308, 'suv'],
          [0x6366f1, 'sedan'], [0x14b8a6, 'sedan']
        ];
        evPalette.forEach(([hex, kind], idx) => {
          const car = buildModernCar(hex, kind);
          dynamicGrp.add(car);
          modernState.evCars.push({ mesh: car, t: idx / evPalette.length, dir: idx % 2 === 0 ? 1 : -1, spd: kind === 'bus' ? 8.2 : (idx % 2 === 0 ? 11.4 : 9.6) });
        });

        [
          [60.0, 0.24, -10.8, 0.8, 0x38bdf8, 'lantern'],
          [94.0, 6.02, -6.5, -0.4, 0xff85b3, 'lixi'],
          [CITY_X - 1.5, 0.24, CITY_Z + 4.8, -0.9, 0x3ef095, 'lantern'],
          [CITY_X - 12.0, 0.24, CITY_Z + 12.8, 0.0, 0xffd25e, 'lixi'],
          [CITY_X - 31.0, 0.24, CITY_Z + 11.0, 0.4, 0x38bdf8, 'lantern'],
          [CITY_X + 26.0, 0.24, CITY_Z + 13.0, -0.6, 0xff6b8b, 'lixi']
        ].forEach(([rx, ry, rz, rot, col, kind], i) => {
          const rb = buildFriendlyRobot(col, kind);
          rb.group.position.set(rx, ry, rz); rb.group.rotation.y = rot;
          dynamicGrp.add(rb.group);
          modernState.robots.push({ ...rb, baseY: ry, baseRy: rot, phase: i * 1.1 });
        });

        for (let i = 0; i < 8; i++) {
          const dg = new THREE.Group();
          const hub = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.20, 0.68), stdMat(0xf8fafc, 0.3, 0.5));
          const gift = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.40, 0.40), basicMat(0xda251d, { toneMapped: false }));
          gift.position.y = -0.35;
          const led = new THREE.Mesh(new THREE.SphereGeometry(0.12, 5, 4), basicMat(i % 2 ? 0x38bdf8 : 0xffd25e, { toneMapped: false }));
          led.position.y = 0.2; dg.add(hub, gift, led);
          dynamicGrp.add(dg);
          modernState.drones.push({ group: dg, phase: i * (Math.PI * 0.25), rad: 22 + (i % 4) * 9.5, y: 26 + (i % 3) * 8.5, spd: 0.38 + (i % 3) * 0.08 });
        }

        // 2 Flying eVTOL Air-Taxis cruising above the twin-world skyline!
        for (let i = 0; i < 2; i++) {
          const evg = new THREE.Group();
          const pod = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 3.6), whiteArchMat);
          const wing = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.16, 1.0), basicMat(i ? 0x38bdf8 : 0xffd25e, { toneMapped: false }));
          wing.position.y = 0.42;
          const navL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 5), basicMat(0xef4444, { toneMapped: false })); navL.position.set(-2.4, 0.42, 0);
          const navR = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 5), basicMat(0x22c55e, { toneMapped: false })); navR.position.set(2.4, 0.42, 0);
          evg.add(pod, wing, navL, navR); dynamicGrp.add(evg);
          modernState.evtols.push({ group: evg, phase: i * Math.PI, y: 54 + i * 7.5, rx: 52, rz: 44, spd: 0.26 + i * 0.05 });
        }

        // 26 Modern City Citizens strolling Nguyễn Huệ Plaza, Flower Street & Park!
        const wCols = [0x0ea5e9, 0xec4899, 0xf8fafc, 0x10b981, 0xf59e0b, 0x6366f1, 0xef4444, 0x14b8a6, 0x8b5cf6, 0x334155];
        for (let i = 0; i < 26; i++) {
          const wk = buildPerson({ color: wCols[i % wCols.length], aoDai: i % 4 === 0 });
          dynamicGrp.add(wk.group);
          if (i < 16) {
            modernState.cityWalkers.push({ ...wk, mode: 'ring', ang: (i / 16) * Math.PI * 2, rad: 11.2 + (i % 3) * 1.6, spd: (i % 2 ? 0.14 : -0.12), phase: i * 0.9 });
          } else {
            modernState.cityWalkers.push({ ...wk, mode: 'ave', x0: -44 + (i - 16) * 8.5, zOff: (i % 2 ? -1.4 : 1.4), spd: (i % 2 ? 0.55 : -0.55), phase: i * 1.2 });
          }
        }
      }

      function updateModernCity(time, dt) {
        const darkF = isDarkMode ? 1.0 : 0.0;
        modernState.metroBoost = Math.max(0, modernState.metroBoost - dt * 0.35);
        modernState.ledPulse = Math.max(0, modernState.ledPulse - dt * 0.32);
        const ledTime = time + modernState.ledPulse * 3.0;
        const speedMul = 1.0 + modernState.metroBoost * 1.45;
        if (modernState.dynamicGrp) modernState.dynamicGrp.visible = isBuilding && buildTime >= 17.4;
        for (let i = 0; i < modernState.ledUniforms.length; i++) {
          const u = modernState.ledUniforms[i];
          u.uTime.value = ledTime; u.uIsDark.value = darkF;
        }
        if (modernState.billboardUni) {
          modernState.billboardUni.uTime.value = ledTime;
          modernState.billboardUni.uIsDark.value = darkF;
        }
        for (let i = 0; i < modernState.cyberBlossomMats.length; i++) {
          const bm = modernState.cyberBlossomMats[i];
          const base = i % 2 === 0 ? 0xffd25e : 0xff7aa2;
          bm.opacity = isDarkMode ? (0.82 + 0.16 * Math.sin(time * 2.4 + i) + modernState.ledPulse * 0.08) : 0.92;
          bm.color.setHex(modernState.ledPulse > 0.08 ? (i % 2 === 0 ? 0xfff099 : 0x67e8f9) : base);
        }
        if (modernState.cableMat) {
          const hueShift = (Math.sin(ledTime * 0.9) + 1) * 0.5;
          modernState.cableMat.color.setHex(isDarkMode ? (hueShift > 0.66 ? 0xffd166 : (hueShift > 0.33 ? 0x67e8f9 : 0xff7aa2)) : 0xe2e8f0);
        }
        if (modernState.edgeRimMat) modernState.edgeRimMat.color.setHex(isDarkMode ? (modernState.ledPulse > 0.15 ? 0xffd25e : 0x38bdf8) : 0x94a3b8);
        if (modernState.beaconMat) modernState.beaconMat.color.setHex(Math.sin(time * 4.2) > 0.25 ? 0xff2e55 : 0x550816);
        for (let i = 0; i < modernState.cityNightHalos.length; i++) {
          modernState.cityNightHalos[i].visible = isDarkMode && isBuilding && buildTime >= 15.5;
        }
        if (modernState.holoGlobe) {
          modernState.holoGlobe.rotation.y += (0.55 + modernState.ledPulse * 1.4) * dt;
          modernState.holoGlobe.position.y = 5.4 + Math.sin(time * 1.8) * 0.28;
          modernState.holoRingA.rotation.x = ledTime * 0.7; modernState.holoRingA.rotation.y = ledTime * 0.35;
          modernState.holoRingB.rotation.z = -ledTime * 0.6; modernState.holoRingB.rotation.x = 0.9 + Math.sin(ledTime * 0.5) * 0.25;
        }
        if (modernState.sunWheelRim) {
          modernState.sunWheelRim.rotation.z += (0.24 + modernState.ledPulse * 0.55) * dt;
        }
        if (!isBuilding || buildTime < 17.4) return;
        // Dancing water fountain jets
        if (modernState.fountainJets) {
          const pos = modernState.fountainJets.geometry.attributes.position.array;
          for (let i = 0; i < modernState.fountainData.length; i++) {
            const fd = modernState.fountainData[i];
            const u = (time * 0.9 + fd.phase) % 1;
            const rad = 1.6 + u * 2.2;
            pos[i * 3] = Math.cos(fd.ang) * rad;
            pos[i * 3 + 1] = Math.sin(u * Math.PI) * (2.6 + modernState.ledPulse * 1.5);
            pos[i * 3 + 2] = Math.sin(fd.ang) * rad;
          }
          modernState.fountainJets.geometry.attributes.position.needsUpdate = true;
        }
        if (modernState.metroCurve && modernState.metroCars.length) {
          modernState.metroT = (modernState.metroT + (16.5 * speedMul / modernState.metroLen) * dt) % 1;
          const spacing = 3.95 / modernState.metroLen;
          for (let ci = 0; ci < modernState.metroCars.length; ci++) {
            const ct = (modernState.metroT - ci * spacing + 1.0) % 1;
            modernState.metroCurve.getPointAt(ct, modernState.tmpP);
            modernState.metroCurve.getTangentAt(ct, modernState.tmpT);
            const car = modernState.metroCars[ci];
            car.position.set(modernState.tmpP.x, modernState.tmpP.y + 0.14, modernState.tmpP.z);
            car.rotation.y = Math.atan2(modernState.tmpT.x, modernState.tmpT.z);
          }
        }
        if (modernState.evCurve && modernState.evCars.length) {
          for (let i = 0; i < modernState.evCars.length; i++) {
            const ev = modernState.evCars[i];
            ev.t = (ev.t + (ev.spd * speedMul / modernState.evLen) * ev.dir * dt + 1.0) % 1;
            modernState.evCurve.getPointAt(ev.t, modernState.tmpP);
            modernState.evCurve.getTangentAt(ev.t, modernState.tmpT);
            const nx = -modernState.tmpT.z * 1.05 * ev.dir, nz = modernState.tmpT.x * 1.05 * ev.dir;
            ev.mesh.position.set(modernState.tmpP.x + nx, modernState.tmpP.y - 0.01, modernState.tmpP.z + nz);
            ev.mesh.rotation.y = Math.atan2(modernState.tmpT.x * ev.dir, modernState.tmpT.z * ev.dir);
          }
        }
        for (let i = 0; i < modernState.robots.length; i++) {
          const rb = modernState.robots[i];
          rb.group.position.y = rb.baseY + Math.sin(time * (2.8 + modernState.metroBoost * 3.0) + rb.phase) * 0.14;
          rb.group.rotation.y = rb.baseRy + Math.sin(time * 0.8 + rb.phase) * 0.35;
          rb.armR.rotation.x = -0.85 + Math.sin(time * (4.5 + modernState.metroBoost * 4.0) + rb.phase) * 0.42;
          rb.armL.rotation.x = -0.3 + Math.cos(time * 2.2 + rb.phase) * 0.18;
          rb.headWrap.rotation.z = Math.sin(time * 2.0 + rb.phase) * 0.12;
        }
        for (let i = 0; i < modernState.drones.length; i++) {
          const dr = modernState.drones[i];
          const a = time * dr.spd * speedMul + dr.phase;
          dr.group.position.set(CITY_X + Math.cos(a) * dr.rad, dr.y + Math.sin(time * 2.2 + dr.phase) * 1.5, CITY_Z + Math.sin(a * 0.88) * dr.rad * 0.78);
          dr.group.rotation.y = -a;
        }
        for (let i = 0; i < modernState.evtols.length; i++) {
          const ev = modernState.evtols[i];
          const a = time * ev.spd + ev.phase;
          ev.group.position.set(WORLD_CX + Math.cos(a) * (ev.rx + 42), ev.y + Math.sin(time * 1.1 + ev.phase) * 2.0, WORLD_CZ + Math.sin(a) * ev.rz);
          ev.group.rotation.y = -a;
        }
        for (let i = 0; i < modernState.cityWalkers.length; i++) {
          const wk = modernState.cityWalkers[i];
          if (wk.mode === 'ring') {
            wk.ang += wk.spd * dt;
            const wx = CITY_X - 6.0 + Math.cos(wk.ang) * wk.rad;
            const wz = CITY_Z + Math.sin(wk.ang) * wk.rad;
            wk.group.position.set(wx, 0.24 + Math.abs(Math.sin(time * 4.6 + wk.phase)) * 0.04, wz);
            wk.group.rotation.y = -wk.ang + (wk.spd > 0 ? 0 : Math.PI);
          } else {
            const p = ((wk.x0 + 44 + time * wk.spd * 2.8) % 88 + 88) % 88 - 44;
            wk.group.position.set(CITY_X + p, 0.28 + Math.abs(Math.sin(time * 4.6 + wk.phase)) * 0.04, CITY_Z + wk.zOff);
            wk.group.rotation.y = wk.spd > 0 ? Math.PI / 2 : -Math.PI / 2;
          }
          const sw = Math.sin(time * 4.6 + wk.phase) * 0.38;
          wk.legL.rotation.x = sw; wk.legR.rotation.x = -sw;
          wk.armL.rotation.x = -sw * 0.5; wk.armR.rotation.x = sw * 0.5;
        }
      }

      // =========================================================================
      // 11E. THIRD FULL-SCALE ISLAND (R=66): "ĐẢO MIỀN NÚI - TÂY BẮC & TÂY NGUYÊN"
      //      Fansipan summit + 3rd waving VN flag, Cable Car, Terraced Rice Paddies,
      //      Silver Waterfall, towering Nhà Rông, Gong Festival, 6 varied Stilt Houses,
      //      Highland Chợ Phiên, Sea of Clouds, Flora (Pines/Plum/Wild Peach/Dã Quỳ),
      //      Highland Wildlife, 2 Suspension Bridges & Mountain Firework Pads!
      // =========================================================================
      const mountainState = {
        dynamicGrp: null,
        flagMesh: null,
        flagAnchor: null,
        cabins: [],
        cableStart: new THREE.Vector3(),
        cableEnd: new THREE.Vector3(),
        cableBoost: 0,
        gongBoost: 0,
        clouds: [],
        fireCones: [],
        emberMesh: null,
        emberData: [],
        dancers: [],
        walkers: [],
        animals: [],
        nightHalos: [],
        winMats: [],
        rooftopPads: [],
        heroPad: { x: MTN_X, y: 49.0, z: MTN_Z - 24.0 },
        wfFoamPos: null,
        wfFoamGeo: null
      };

      function mtnGroundY(lx, lz) {
        const r = Math.hypot(lx, lz);
        let h = 1.65;
        // Main Fansipan alpine massif (North-Center: lx=0, lz=-24 -> y=48.0!)
        const dp = Math.hypot(lx * 0.92, (lz + 24.0) * 1.02);
        if (dp < 44.0) {
          const peak = 46.5 * Math.exp(-(dp * dp) / 420.0);
          h += peak;
          if (dp < 8.2) {
            const ft = smootherstep(clamp((8.2 - dp) / 3.4, 0, 1));
            h = lerp(h, 48.0, ft);
          }
        }
        // Secondary NW & NE rocky shoulders
        const dnw = Math.hypot(lx + 24.0, lz + 26.0);
        if (dnw < 26.0) h += 16.0 * Math.exp(-(dnw * dnw) / 200.0);
        const dne = Math.hypot(lx - 26.0, lz + 28.0);
        if (dne < 24.0) h += 18.0 * Math.exp(-(dne * dne) / 180.0);

        // East Tây Nguyên elevated plateau (Nhà Rông & Gong Festival Plaza: y=8.8)
        const de = Math.hypot((lx - 32.0) * 0.95, (lz + 2.0) * 0.95);
        if (de < 22.0) {
          const pe = smootherstep(clamp((22.0 - de) / 9.0, 0, 1));
          h = lerp(h, 8.8, pe * 0.94);
        }

        // West Mù Cang Chải / Sa Pa gentle hillside base for sculpted rice terraces
        const dw = Math.hypot(lx + 30.0, lz - 6.0);
        if (dw < 28.0) {
          const pw = 1.0 - clamp(dw / 28.0, 0, 1);
          h = Math.max(h, 1.8 + pw * 15.5);
        }

        // South valley gentle basin for Chợ Phiên & stream
        const ds = Math.hypot(lx * 0.9, lz - 28.0);
        if (ds < 20.0) {
          const ps = smootherstep(clamp((20.0 - ds) / 10.0, 0, 1));
          h = lerp(h, 2.0, ps * 0.85);
        }

        // Outer cliff rim taper so suspension bridges & rocky cliffs meet seamlessly
        if (r > 54.0) {
          const rt = smootherstep(clamp((r - 54.0) / 12.5, 0, 1));
          h = lerp(h, 0.85, rt);
        }
        return h;
      }

      function createRongBrocadeTex() {
        const c = document.createElement('canvas'); c.width = 512; c.height = 512;
        const g = c.getContext('2d');
        g.fillStyle = '#3b2416'; g.fillRect(0, 0, 512, 512);
        // Subtle thatch striations
        for (let y = 0; y < 512; y += 6) {
          g.fillStyle = y % 12 === 0 ? 'rgba(92,62,38,0.45)' : 'rgba(28,16,8,0.35)';
          g.fillRect(0, y, 512, 3);
        }
        // Authentic Central Highlands red-gold-black geometric diamond fascia band
        const bandY = 390;
        g.fillStyle = '#9b1c1c'; g.fillRect(0, bandY, 512, 72);
        g.fillStyle = '#18181b'; g.fillRect(0, bandY + 12, 512, 48);
        for (let x = 0; x < 512; x += 64) {
          g.strokeStyle = '#ffd166'; g.lineWidth = 4;
          g.beginPath();
          g.moveTo(x + 32, bandY + 16);
          g.lineTo(x + 56, bandY + 36);
          g.lineTo(x + 32, bandY + 56);
          g.lineTo(x + 8, bandY + 36);
          g.closePath(); g.stroke();
          g.fillStyle = '#ef4444';
          g.beginPath(); g.arc(x + 32, bandY + 36, 7, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = '#f59e0b'; g.fillRect(0, bandY + 68, 512, 6);
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.anisotropy = maxAniso;
        return registerTex(tex);
      }

      function createBrocadeAwningTex(c1, c2, c3) {
        const c = document.createElement('canvas'); c.width = 256; c.height = 128;
        const g = c.getContext('2d');
        g.fillStyle = c1; g.fillRect(0, 0, 256, 128);
        for (let x = 0; x < 256; x += 32) {
          g.fillStyle = (x / 32) % 2 === 0 ? c2 : c3;
          g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 16, 64); g.lineTo(x + 32, 0); g.fill();
          g.beginPath(); g.moveTo(x, 128); g.lineTo(x + 16, 64); g.lineTo(x + 32, 128); g.fill();
        }
        g.fillStyle = '#ffd166'; g.fillRect(0, 58, 256, 12);
        const tex = new THREE.CanvasTexture(c);
        tex.anisotropy = maxAniso;
        return registerTex(tex);
      }

      function buildMountainHighlands2027() {
        const mtnRoot = new THREE.Group();
        mtnRoot.position.set(MTN_X, 0, MTN_Z);
        islandRoot.add(mtnRoot);

        const baseGrp = new THREE.Group(); mtnRoot.add(baseGrp);
        const archGrp = new THREE.Group(); mtnRoot.add(archGrp);
        const floraGrp = new THREE.Group(); mtnRoot.add(floraGrp);
        const peakGrp = new THREE.Group(); mtnRoot.add(peakGrp);
        const marketGrp = new THREE.Group(); mtnRoot.add(marketGrp);
        const dynamicGrp = new THREE.Group(); mtnRoot.add(dynamicGrp);
        mountainState.dynamicGrp = dynamicGrp;

        const mtnWinSharedMat = new THREE.MeshBasicMaterial({ color: isDarkMode ? 0xffcb66 : 0x3b2a1e, toneMapped: false });
        mountainState.winMats.push(mtnWinSharedMat);
        const mtnWinMat = () => mtnWinSharedMat;
        const makeNightHalo = (par, x, y, z, col = 0xffb347, sz = 3.4, op = 0.56) => {
          const sp = makeGlowSprite(col, sz, op);
          sp.position.set(x, y, z); sp.visible = false; par.add(sp);
          mountainState.nightHalos.push(sp);
          return sp;
        };

        // 1. Sculpted Multi-Tiered R=66 Mountain Heightfield + Underside Granite Cliffs!
        const radSeg = isMobile ? 34 : 46, ringSeg = isMobile ? 16 : 22;
        const topPos = [], topCol = [], topIdx = [];
        for (let ri = 0; ri <= ringSeg; ri++) {
          const rf = ri / ringSeg;
          for (let ai = 0; ai <= radSeg; ai++) {
            const a = (ai / radSeg) * Math.PI * 2;
            const maxR = MTN_R + Math.sin(a * 5.0 + 0.6) * 2.1 + Math.cos(a * 3.0) * 1.9;
            const rr = rf * maxR;
            const lx = Math.cos(a) * rr, lz = Math.sin(a) * rr;
            const ly = mtnGroundY(lx, lz);
            topPos.push(lx, ly, lz);
            // Natural highland biome vertex color: valley lush green -> golden terrace -> slate rock -> pale mist peak!
            let hx = 0x4d7c42;
            if (ly > 36) hx = 0x9aa3ad;
            else if (ly > 24) hx = 0x627a68;
            else if (ly > 13 && lx < -6) hx = 0x7ca042;
            else if (ly > 7 && lx > 14) hx = 0x6d9344;
            else if (rf > 0.90) hx = 0x7c6858;
            else if (Math.abs(lx - 10) < 6 && lz > 10) hx = 0x458b66;
            else hx = 0x568d46;
            tmpColor.setHex(hx);
            // Subtle organic tint variation
            const nv = 0.94 + 0.14 * Math.sin(lx * 0.21 + lz * 0.17);
            topCol.push(clamp(tmpColor.r * nv, 0, 1), clamp(tmpColor.g * nv, 0, 1), clamp(tmpColor.b * nv, 0, 1));
          }
        }
        const stride = radSeg + 1;
        for (let ri = 0; ri < ringSeg; ri++) {
          for (let ai = 0; ai < radSeg; ai++) {
            const i0 = ri * stride + ai, i1 = i0 + 1, i2 = i0 + stride, i3 = i2 + 1;
            // Fixed CCW upward-facing winding so terrain is 100% solid from above!
            topIdx.push(i0, i1, i2, i1, i3, i2);
          }
        }
        const topGeo = new THREE.BufferGeometry();
        topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topPos, 3));
        topGeo.setAttribute('color', new THREE.Float32BufferAttribute(topCol, 3));
        topGeo.setIndex(topIdx); topGeo.computeVertexNormals();
        const topMesh = enableShadows(new THREE.Mesh(topGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.90, metalness: 0.03, flatShading: true, side: THREE.DoubleSide })), false, true);
        baseGrp.add(topMesh);

        // Dramatic Underside Rocky Stalactite Roots (y = 0.95 -> -42)
        const cliffSeg = isMobile ? 28 : 40;
        const clPos = [], clCol = [], clIdx = [];
        const tiers = 7;
        for (let ti = 0; ti <= tiers; ti++) {
          const tf = ti / tiers;
          const baseY = lerp(1.05, -42.0, Math.pow(tf, 1.08));
          const radScale = lerp(1.0, 0.08, Math.pow(tf, 1.15));
          for (let ai = 0; ai <= cliffSeg; ai++) {
            const a = (ai / cliffSeg) * Math.PI * 2;
            const maxR = MTN_R + Math.sin(a * 5.0 + 0.6) * 2.1 + Math.cos(a * 3.0) * 1.9;
            const jag = tf > 0 && tf < 1 ? (Math.sin(a * 9 + ti * 2.1) * 3.2 + Math.cos(a * 6 - ti) * 2.6) * (1 - tf * 0.5) : 0;
            const rr = Math.max(1.0, maxR * radScale + jag);
            const yJag = tf > 0 && tf < 1 ? Math.sin(a * 7 + ti * 1.7) * 2.2 : 0;
            clPos.push(Math.cos(a) * rr, baseY + yJag, Math.sin(a) * rr);
            tmpColor.setHex(ti < 2 ? 0x7c6756 : (ti < 5 ? 0x5c5552 : 0x3b3f4a));
            clCol.push(tmpColor.r, tmpColor.g, tmpColor.b);
          }
        }
        const cStride = cliffSeg + 1;
        for (let ti = 0; ti < tiers; ti++) {
          for (let ai = 0; ai < cliffSeg; ai++) {
            const i0 = ti * cStride + ai, i1 = i0 + 1, i2 = i0 + cStride, i3 = i2 + 1;
            clIdx.push(i0, i1, i2, i1, i3, i2);
          }
        }
        const clGeo = new THREE.BufferGeometry();
        clGeo.setAttribute('position', new THREE.Float32BufferAttribute(clPos, 3));
        clGeo.setAttribute('color', new THREE.Float32BufferAttribute(clCol, 3));
        clGeo.setIndex(clIdx); clGeo.computeVertexNormals();
        baseGrp.add(new THREE.Mesh(clGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.02, flatShading: true, side: THREE.DoubleSide })));

        // Solid rocky stone rim ring tying top plateau smoothly into the cliff face
        const rimCollar = new THREE.Mesh(new THREE.TorusGeometry(MTN_R - 0.5, 1.35, 6, isMobile ? 28 : 42).rotateX(Math.PI / 2), stdMat(0x7d6b5b, 0.92));
        rimCollar.position.y = 0.65;
        baseGrp.add(rimCollar);

        // 2. Sculpted Mù Cang Chải / Sa Pa Golden & Emerald Terraced Rice Paddies (7 crisp curved steps!)
        const terraceColors = [0x4c9a5e, 0x62b05a, 0xd4a938, 0xe2be4c, 0x8cc256, 0x69b578, 0xdfb43e];
        const riceTuftDummy = [];
        for (let ti = 0; ti < 7; ti++) {
          const rOut = 28.0 - ti * 2.9, rIn = rOut - 2.6;
          const yStep = 2.6 + ti * 2.35;
          const aStart = Math.PI * 0.48 + ti * 0.04;
          const aLen = Math.PI * 0.92 - ti * 0.06;
          const arcGeo = new THREE.RingGeometry(Math.max(2, rIn), rOut, isMobile ? 20 : 30, 1, aStart, aLen);
          arcGeo.rotateX(-Math.PI / 2);
          const pad = new THREE.Mesh(arcGeo, stdMat(terraceColors[ti], ti % 3 === 0 ? 0.32 : 0.78, ti % 3 === 0 ? 0.25 : 0.04, { double: true }));
          pad.position.set(-28.0, yStep + 0.14, 6.0);
          baseGrp.add(pad);
          // Earthen curved bund wall lip
          const rimGeo = new THREE.TorusGeometry(rOut, 0.36, 5, isMobile ? 20 : 30, aLen);
          rimGeo.rotateX(-Math.PI / 2); rimGeo.rotateY(aStart);
          const rim = new THREE.Mesh(rimGeo, stdMat(0x5f462e, 0.94));
          rim.position.set(-28.0, yStep + 0.12, 6.0);
          baseGrp.add(rim);
          const tufts = isMobile ? 16 : 26;
          for (let k = 0; k < tufts; k++) {
            const ang = aStart + (k + 0.5) / tufts * aLen;
            const rm = (rOut + rIn) * 0.5;
            riceTuftDummy.push({ x: -28.0 + Math.cos(ang) * rm, y: yStep + 0.36, z: 6.0 - Math.sin(ang) * rm, c: ti % 2 === 0 ? 0xf5d061 : 0x86efac });
          }
        }
        const mtnRiceMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.32, 0.85, 4), stdMat(0xffffff, 0.88), riceTuftDummy.length);
        riceTuftDummy.forEach((rt, idx) => {
          tmpDummy.position.set(rt.x, rt.y, rt.z); tmpDummy.rotation.set(0, rand() * Math.PI, 0); tmpDummy.scale.setScalar(randRange(0.75, 1.3));
          tmpDummy.updateMatrix(); mtnRiceMesh.setMatrixAt(idx, tmpDummy.matrix);
          mtnRiceMesh.setColorAt(idx, tmpColor.setHex(rt.c));
        });
        if (mtnRiceMesh.instanceColor) mtnRiceMesh.instanceColor.needsUpdate = true;
        floraGrp.add(mtnRiceMesh);

        // 3. Silver Mountain Waterfall (Thác Bạc), Plunge Pool & Winding Rocky Stream!
        const poolGeo = new THREE.CircleGeometry(7.2, 18); poolGeo.rotateX(-Math.PI / 2);
        const poolMesh = new THREE.Mesh(poolGeo, stdMat(0x28b8c5, 0.22, 0.15, { op: 0.90 }));
        poolMesh.position.set(14.0, 2.55, 12.0); baseGrp.add(poolMesh);
        const wfPts = [
          new THREE.Vector3(12.0, 27.5, -14.0),
          new THREE.Vector3(13.2, 17.5, -6.5),
          new THREE.Vector3(13.8, 9.2, 2.0),
          new THREE.Vector3(14.0, 2.6, 10.5)
        ];
        const wfCurve = new THREE.CatmullRomCurve3(wfPts);
        const wfGeo = new THREE.TubeGeometry(wfCurve, 18, 2.15, 6, false);
        wfGeo.scale(1.25, 1.0, 0.42);
        const wfMesh = new THREE.Mesh(wfGeo, basicMat(0xbff3ff, { op: 0.80, double: true, toneMapped: false }));
        baseGrp.add(wfMesh);
        // Sparkling animated waterfall spray particles
        const wfN = isMobile ? 28 : 48;
        const wfFoamPos = new Float32Array(wfN * 3);
        const wfFoamGeo = new THREE.BufferGeometry();
        wfFoamGeo.setAttribute('position', new THREE.BufferAttribute(wfFoamPos, 3));
        const wfFoamPts = new THREE.Points(wfFoamGeo, new THREE.PointsMaterial({ color: 0xe6faff, size: 1.35, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }));
        dynamicGrp.add(wfFoamPts);
        mountainState.wfFoamPos = wfFoamPos; mountainState.wfFoamGeo = wfFoamGeo;
        // Mist sprites at waterfall plunge base
        for (let i = 0; i < 4; i++) {
          const sp = makeGlowSprite(0xe0f8ff, 11.0 + i * 2.0, 0.28);
          sp.material.blending = THREE.NormalBlending;
          sp.position.set(13.5 + (i - 1.5) * 2.2, 3.6 + i * 0.6, 10.0 + (i % 2) * 2.0);
          baseGrp.add(sp);
        }
        // Winding valley stream down to south rim
        const stCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(14.0, 2.3, 15.0),
          new THREE.Vector3(9.5, 2.0, 28.0),
          new THREE.Vector3(11.5, 1.8, 44.0),
          new THREE.Vector3(10.0, 1.4, 61.0)
        ]);
        const stGeo = new THREE.TubeGeometry(stCurve, 18, 2.4, 6, false);
        stGeo.scale(1.0, 0.16, 1.0);
        baseGrp.add(new THREE.Mesh(stGeo, stdMat(0x28b8c5, 0.22, 0.18, { op: 0.90 })));

        // 4. FANSIPAN SUMMIT ("Nóc nhà Đông Dương"), 3,143m Monument, Bell Pavilion & 3RD WAVING VN FLAG!
        const peakBase = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 10.4, 1.8, 10), stdMat(0x9ca3af, 0.86));
        peakBase.position.set(0, 47.6, -24.0); peakGrp.add(peakBase);
        const railGeo = new THREE.TorusGeometry(8.0, 0.22, 5, 24);
        railGeo.rotateX(Math.PI / 2);
        const rail = new THREE.Mesh(railGeo, stdMat(0xd4a348, 0.35, 0.68));
        rail.position.set(0, 49.4, -24.0); peakGrp.add(rail);
        // Iconic stainless/brass 3,143m triangular pyramid marker!
        const chop = new THREE.Mesh(new THREE.ConeGeometry(1.75, 4.6, 3), stdMat(0xe5e7eb, 0.28, 0.82));
        chop.position.set(-2.6, 50.8, -22.2); peakGrp.add(chop);
        const chopBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 3.2), stdMat(0x7c2d12, 0.72));
        chopBase.position.set(-2.6, 48.9, -22.2); peakGrp.add(chopBase);
        // Curved-roof summit temple pavilion (Bích Vân Thiền Tự inspired)
        const pv = new THREE.Group(); pv.position.set(3.4, 48.5, -26.2);
        const pvFloor = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.6, 4.6), stdMat(0xb9b4aa, 0.84));
        pv.add(pvFloor);
        [[-2.2, -1.7], [2.2, -1.7], [-2.2, 1.7], [2.2, 1.7]].forEach(([px, pz]) => {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.4, 6), stdMat(0x7f1d1d, 0.78));
          p.position.set(px, 2.0, pz); pv.add(p);
        });
        const pvRoof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.2, 4), stdMat(0x8b3a2b, 0.74));
        pvRoof.rotation.y = Math.PI / 4; pvRoof.scale.set(1.18, 0.72, 1.0); pvRoof.position.y = 4.55; pv.add(pvRoof);
        const pvFinial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), stdMat(0xffd166, 0.28, 0.76));
        pvFinial.position.y = 5.45; pv.add(pvFinial);
        makeNightHalo(pv, 0, 2.6, 0, 0xffd166, 6.2, 0.56);
        peakGrp.add(pv);
        // Monumental Mountain Flagpole + 3rd Waving 2:3 Vietnamese Flag!
        const mPoleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.25, 1.8, 8), stdMat(0x78716c, 0.85));
        mPoleBase.position.set(0, 49.4, -24.0); peakGrp.add(mPoleBase);
        const mPole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.30, 15.2, 8), stdMat(0xe5e7eb, 0.32, 0.78));
        mPole.position.set(0, 57.2, -24.0); peakGrp.add(mPole);
        const mFinial = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), stdMat(0xffd166, 0.24, 0.82));
        mFinial.position.set(0, 65.0, -24.0); peakGrp.add(mFinial);
        makeNightHalo(peakGrp, 0, 64.5, -24.0, 0xffd86b, 6.0, 0.62);
        const mFlag = new THREE.Mesh(flagGeo, flagMesh.material);
        mFlag.position.set(0.2, 51.0, -24.0);
        mFlag.rotation.y = 0.16;
        mFlag.scale.set(0.02, 1.12, 1.12);
        mFlag.visible = false;
        mtnRoot.add(mFlag);
        mountainState.flagMesh = mFlag;
        mountainState.flagAnchor = { yBase: 51.0, yTop: 60.2 };
        // Summit firework launch pad!
        mountainState.rooftopPads.push({ x: MTN_X, y: 49.0, z: MTN_Z - 24.0 });

        // 5. FANSIPAN CABLE CAR ("Cáp treo Hoàng Liên" - Base Station, 2 Pylons, Cables & 2 Gliding Cabins!)
        const cbStart = new THREE.Vector3(-26.0, mtnGroundY(-26.0, 34.0) + 5.6, 34.0);
        const cbEnd = new THREE.Vector3(-7.0, 48.0, -20.0);
        mountainState.cableStart.copy(cbStart);
        mountainState.cableEnd.copy(cbEnd);
        // Base chalet station
        const stBase = new THREE.Group(); stBase.position.set(-26.0, mtnGroundY(-26.0, 34.0), 34.0);
        stBase.add(new THREE.Mesh(new THREE.BoxGeometry(8.6, 4.6, 6.4), stdMat(0x524034, 0.84)).translateY(2.3));
        const stWin = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.8, 6.6), mtnWinMat()); stWin.position.y = 2.6; stBase.add(stWin);
        const stRoof = new THREE.Mesh(new THREE.ConeGeometry(6.8, 3.2, 4), stdMat(0x334155, 0.72));
        stRoof.rotation.y = Math.PI / 4; stRoof.scale.set(1.15, 0.75, 0.9); stRoof.position.y = 5.9; stBase.add(stRoof);
        makeNightHalo(stBase, 0, 3.4, 3.8, 0xffcb66, 7.2, 0.48);
        archGrp.add(stBase);
        // Summit arrival canopy
        const stTop = new THREE.Group(); stTop.position.set(-7.0, 44.8, -19.5);
        stTop.add(new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.8, 4.8), stdMat(0x475569, 0.78)).translateY(1.9));
        const stTopWin = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.0, 5.0), mtnWinMat()); stTopWin.position.y = 2.0; stTop.add(stTopWin);
        peakGrp.add(stTop);
        // 2 Steel lattice support pylons along the cable line
        [0.34, 0.68].forEach((u) => {
          const px = lerp(cbStart.x, cbEnd.x, u), pz = lerp(cbStart.z, cbEnd.z, u);
          const pyCable = lerp(cbStart.y, cbEnd.y, u);
          const pyGnd = mtnGroundY(px, pz);
          const h = Math.max(4.0, pyCable - pyGnd + 1.2);
          const py = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.75, h, 4), stdMat(0x64748b, 0.52, 0.65));
          py.position.set(px, pyGnd + h * 0.5 - 0.5, pz); archGrp.add(py);
          const arm = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.38, 0.38), stdMat(0x94a3b8, 0.48, 0.70));
          arm.position.set(px, pyCable + 0.5, pz); archGrp.add(arm);
        });
        // Twin taut cables
        [-1.1, 1.1].forEach((off) => {
          const cGeo = new THREE.TubeGeometry(new THREE.LineCurve3(
            new THREE.Vector3(cbStart.x + off, cbStart.y + 0.3, cbStart.z),
            new THREE.Vector3(cbEnd.x + off, cbEnd.y + 0.3, cbEnd.z)
          ), 10, 0.10, 4, false);
          archGrp.add(new THREE.Mesh(cGeo, stdMat(0x1f2937, 0.45, 0.80)));
        });
        // 2 Red-Gold Panoramic Cable Car Cabins gliding continuously!
        [0, 1].forEach((ci) => {
          const cab = new THREE.Group();
          const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.8, 5), stdMat(0x334155, 0.4, 0.7));
          arm.position.y = -0.9;
          const body = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.65, 2.5), stdMat(ci === 0 ? 0xdc2626 : 0xf59e0b, 0.45, 0.25));
          body.position.y = -2.2;
          const win = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.85, 1.95), mtnWinMat());
          win.position.y = -2.0;
          cab.add(arm, body, win);
          dynamicGrp.add(cab);
          mountainState.cabins.push({ group: cab, off: ci === 0 ? -1.1 : 1.1, u: ci * 0.5, dir: ci === 0 ? 1 : -1 });
        });

        // 6. TOWERING NHÀ RÔNG TÂY NGUYÊN (Central Highlands Iconic Axe-Head Communal House!)
        const rongX = 33.0, rongZ = -10.5;
        const rongY = mtnGroundY(rongX, rongZ);
        const rongG = new THREE.Group(); rongG.position.set(rongX, rongY, rongZ);
        // Heavy ironwood stilt legs + raised plank veranda
        for (let sx = -3.8; sx <= 3.8; sx += 2.53) {
          for (let sz = -2.2; sz <= 2.2; sz += 2.2) {
            const st = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.6, 6), stdMat(0x3d2414, 0.90));
            st.position.set(sx, 2.3, sz); rongG.add(st);
          }
        }
        const rongDeck = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.48, 7.2), stdMat(0x5b3822, 0.88));
        rongDeck.position.y = 4.55; rongG.add(rongDeck);
        const rongWall = new THREE.Mesh(new THREE.BoxGeometry(8.8, 3.6, 5.4), stdMat(0x4f311e, 0.90));
        rongWall.position.y = 6.45; rongG.add(rongWall);
        const rongDoor = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.4, 0.24), mtnWinMat());
        rongDoor.position.set(0, 6.0, 2.75); rongG.add(rongDoor);
        // Iconic soaring axe-head curved thatched roof (y = 8 -> 26!)
        const rongTex = createRongBrocadeTex();
        const rongShape = new THREE.Shape();
        rongShape.moveTo(-5.8, 0);
        rongShape.quadraticCurveTo(-2.4, 6.5, -1.35, 16.5);
        rongShape.lineTo(1.35, 16.5);
        rongShape.quadraticCurveTo(2.4, 6.5, 5.8, 0);
        rongShape.closePath();
        const rongRoofGeo = new THREE.ExtrudeGeometry(rongShape, { depth: 7.4, bevelEnabled: false, curveSegments: 10 });
        rongRoofGeo.translate(0, 0, -3.7);
        const rongRoof = enableShadows(new THREE.Mesh(rongRoofGeo, new THREE.MeshStandardMaterial({ map: rongTex, roughness: 0.92, flatShading: true })));
        rongRoof.position.y = 8.1;
        rongG.add(rongRoof);
        // Decorative ridge bamboo cross-horns at peak
        [-1, 1].forEach((s) => {
          const horn = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.2, 0.28), stdMat(0xd4a348, 0.6));
          horn.position.set(s * 0.65, 25.0, 3.6); horn.rotation.z = s * 0.55; rongG.add(horn);
          const hornB = horn.clone(); hornB.position.z = -3.6; rongG.add(hornB);
        });
        // Notched wooden front ladder
        const lad = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5.6, 0.26), stdMat(0x6b442a, 0.88));
        lad.position.set(0, 2.4, 4.65); lad.rotation.x = -0.45; rongG.add(lad);
        makeNightHalo(rongG, 0, 6.4, 4.0, 0xffaa44, 8.6, 0.56);
        archGrp.add(rongG);
        mountainState.rooftopPads.push({ x: MTN_X + rongX, y: rongY + 25.0, z: MTN_Z + rongZ });

        // 7. GONG FESTIVAL PLAZA ("Sân Cồng Chiêng") - Blazing Campfire, Embers, 6 Brocade Dancers & Rượu Cần!
        const gongX = 32.0, gongZ = 2.8;
        const gongY = mtnGroundY(gongX, gongZ);
        const plaza = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.6, 0.6, 16), stdMat(0x8c7b6a, 0.90));
        plaza.position.set(gongX, gongY + 0.15, gongZ); archGrp.add(plaza);
        // Campfire crossed logs + flame cones + warm additive glow sprite
        for (let i = 0; i < 4; i++) {
          const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 2.8, 6), stdMat(0x4a2c18, 0.94));
          lg.position.set(gongX, gongY + 0.65, gongZ);
          lg.rotation.set(Math.PI / 2, 0, (i / 4) * Math.PI); archGrp.add(lg);
        }
        [0xff5722, 0xff9800, 0xffeb3b].forEach((fc, fi) => {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(0.95 - fi * 0.22, 2.8 - fi * 0.45, 6), basicMat(fc, { op: 0.92, toneMapped: false }));
          cone.position.set(gongX, gongY + 1.85 + fi * 0.25, gongZ);
          dynamicGrp.add(cone); mountainState.fireCones.push(cone);
        });
        const fireHalo = makeGlowSprite(0xff9a3d, 13.5, 0.72);
        fireHalo.position.set(gongX, gongY + 2.6, gongZ);
        dynamicGrp.add(fireHalo); mountainState.nightHalos.push(fireHalo);
        // Campfire rising embers InstancedMesh
        const embN = isMobile ? 16 : 26;
        const mEmb = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.14, 0), basicMat(0xffc947, { toneMapped: false }), embN);
        mEmb.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        dynamicGrp.add(mEmb);
        mountainState.emberMesh = mEmb;
        mountainState.emberData = Array.from({ length: embN }, () => ({ x: gongX, y: gongY + 1.4, z: gongZ, ph: rand(), rad: randRange(0.2, 1.3), spd: randRange(0.45, 0.95) }));
        // 6 Ethnic Brocade Dancers holding golden bronze gongs circling the campfire!
        const brocCols = [0xdc2626, 0x1d4ed8, 0xd97706, 0x0f766e, 0xbe185d, 0x15803d];
        for (let i = 0; i < 6; i++) {
          const p = buildPerson({ color: brocCols[i], aoDai: false });
          const gong = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.08, 12), stdMat(0xf59e0b, 0.28, 0.85));
          gong.rotation.x = Math.PI / 2; gong.position.set(0.32, 0.95, 0.42);
          p.group.add(gong);
          dynamicGrp.add(p.group);
          mountainState.dancers.push({ ...p, ang: (i / 6) * Math.PI * 2, cx: gongX, cz: gongZ, rad: 4.8, baseY: gongY + 0.45, phase: i * 1.1 });
        }
        // Ceramic Rượu Cần wine jars beside plaza
        [-2.2, 2.2].forEach((ox) => {
          const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.56, 1.15, 8), stdMat(0x6d3b1e, 0.65));
          jar.position.set(gongX + ox, gongY + 0.95, gongZ + 7.2); archGrp.add(jar);
        });

        // 8. 6 DISTINCT TRADITIONAL STILT HOUSES ("Nhà sàn Tây Bắc" - Thai/H'Mông/Tày variety!)
        const stiltSpecs = [
          [-2, 20, 0.15, 0x8b3a2b, 7.6, 5.0, 'tile'],
          [-14, 16, 0.48, 0x7c5b3e, 6.8, 4.6, 'thatch'],
          [18, 22, -0.32, 0x475569, 7.4, 4.8, 'slate'],
          [-10, 38, 0.25, 0x92400e, 7.0, 4.6, 'thatch'],
          [24, 34, -0.45, 0x8b3a2b, 6.6, 4.4, 'tile'],
          [38, 22, -0.82, 0x5c4033, 7.2, 4.8, 'thatch']
        ];
        stiltSpecs.forEach(([sx, sz, ry, roofCol, w, d, kind], sIdx) => {
          const gy = mtnGroundY(sx, sz);
          const hg = new THREE.Group(); hg.position.set(sx, gy, sz); hg.rotation.y = ry;
          // 6 wooden stilts plunging slightly into hillside so zero floating!
          for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz += 2) {
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.8, 5), stdMat(0x4a2f1d, 0.92));
            p.position.set(ix * (w * 0.40), 0.7, iz * (d * 0.36)); hg.add(p);
          }
          // Floor deck & timber railings
          const fl = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.32, d + 1.4), stdMat(0x6b4428, 0.88));
          fl.position.y = 2.6; hg.add(fl);
          // Walls + glowing windows
          const wl = new THREE.Mesh(new THREE.BoxGeometry(w, 2.8, d), stdMat(kind === 'slate' ? 0x6b5b4e : 0x7c5333, 0.90));
          wl.position.y = 4.15; hg.add(wl);
          const wm = mtnWinMat();
          [-w * 0.24, w * 0.24].forEach((wx) => {
            const wn = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, d + 0.14), wm);
            wn.position.set(wx, 4.2, 0); hg.add(wn);
          });
          // Curved highland roof
          const rf = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 2.9, 4), stdMat(roofCol, 0.86));
          rf.rotation.y = Math.PI / 4; rf.scale.set((w + 1.8) / Math.max(w, d), 0.88, (d + 1.8) / Math.max(w, d));
          rf.position.y = 6.95; hg.add(rf);
          // Drying golden corn cobs & red chili garlands under eaves!
          for (let ci = -2; ci <= 2; ci++) {
            const corn = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.55, 5), stdMat(ci % 2 === 0 ? 0xf59e0b : 0xdc2626, 0.72));
            corn.position.set(ci * 0.85, 4.75, d * 0.5 + 0.22); hg.add(corn);
          }
          // Entry notched ladder
          const ld = new THREE.Mesh(new THREE.BoxGeometry(0.85, 3.6, 0.18), stdMat(0x5c3820, 0.90));
          ld.position.set(0, 1.3, d * 0.5 + 1.3); ld.rotation.x = -0.52; hg.add(ld);
          makeNightHalo(hg, 0, 4.2, d * 0.5 + 0.8, 0xffc864, 5.4, 0.48);
          mtnRoot.add(hg);
          registerAsm(hg, 3.0 + sIdx * 0.25, 1.4, 'rise', gy);
        });
        mountainState.rooftopPads.push({ x: MTN_X - 18.0, y: mtnGroundY(-18.0, 26.0) + 4.0, z: MTN_Z + 26.0 });

        // 9. HIGHLAND CHỢ PHIÊN TẾT MARKET (Stone Gate + 5 Vibrant Brocade Stalls!)
        const gateG = new THREE.Group();
        const gY = mtnGroundY(-26.0, 48.0);
        gateG.position.set(-26.0, gY, 48.0); gateG.rotation.y = 0.54;
        [-3.4, 3.4].forEach((gx) => {
          gateG.add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.4, 1.4), stdMat(0x6b7280, 0.92)).translateX(gx).translateY(2.7));
        });
        const gBeam = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.9, 1.8), stdMat(0x5c3820, 0.88));
        gBeam.position.y = 5.4; gateG.add(gBeam);
        const gRoof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 1.9, 4), stdMat(0x7c2d12, 0.82));
        gRoof.rotation.y = Math.PI / 4; gRoof.scale.set(1.55, 0.65, 0.48); gRoof.position.y = 6.7; gateG.add(gRoof);
        makeNightHalo(gateG, -3.4, 5.0, 0.9, 0xff5a5f, 3.8, 0.55);
        makeNightHalo(gateG, 3.4, 5.0, 0.9, 0xff5a5f, 3.8, 0.55);
        mtnRoot.add(gateG);
        registerAsm(gateG, 3.6, 1.4, 'rise', gY);

        const awningPal = [
          ['#b91c1c', '#f59e0b', '#1e3a8a'],
          ['#0f766e', '#ffd166', '#991b1b'],
          ['#4338ca', '#ec4899', '#fde047'],
          ['#9a3412', '#10b981', '#fef08a'],
          ['#86198f', '#f59e0b', '#06b6d4']
        ];
        [[-8, 30, 0.2], [0, 32, -0.1], [7, 36, -0.35], [-16, 40, 0.42], [1, 43, 0.08]].forEach(([mx, mz, ry], idx) => {
          const sy = mtnGroundY(mx, mz);
          const sg = new THREE.Group(); sg.position.set(mx, sy, mz); sg.rotation.y = ry;
          const tbl = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.1, 2.0), stdMat(0x6b4428, 0.9)); tbl.position.y = 0.55; sg.add(tbl);
          const [c1, c2, c3] = awningPal[idx % awningPal.length];
          const awTex = createBrocadeAwningTex(c1, c2, c3);
          const aw = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 2.8), new THREE.MeshStandardMaterial({ map: awTex, roughness: 0.85 }));
          aw.position.set(0, 2.85, 0); aw.rotation.x = 0.16; sg.add(aw);
          [[-1.8, -0.9], [1.8, -0.9], [-1.8, 0.9], [1.8, 0.9]].forEach(([px, pz]) => {
            sg.add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.9, 5), stdMat(0x4a2f1d, 0.9)).translateX(px).translateY(1.45).translateZ(pz));
          });
          // Brocade bolts / honey jars / peach twigs
          for (let k = -1; k <= 1; k++) {
            const g = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.52, 6), stdMat(k === 0 ? 0xf59e0b : (k < 0 ? 0xdc2626 : 0x10b981), 0.72));
            g.position.set(k * 0.95, 1.36, 0); sg.add(g);
          }
          makeNightHalo(sg, 0, 2.35, 0.6, 0xffd166, 3.8, 0.45);
          mtnRoot.add(sg);
          registerAsm(sg, 4.0 + idx * 0.2, 1.25, 'rise', sy);
        });

        // 10. LUSH INSTANCED HIGHLAND FLORA (120 Pines, 520 White Plum, 360 Wild Peach, 140 Dã Quỳ, Boulders!)
        const pineCount = isMobile ? 75 : 120;
        const pTrMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.36, 3.2, 5), stdMat(0x4e342e, 0.92), pineCount);
        const pCn1 = new THREE.InstancedMesh(new THREE.ConeGeometry(2.3, 4.4, 6), stdMat(0x1f5c3a, 0.88), pineCount);
        const pCn2 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.65, 3.6, 6), stdMat(0x287046, 0.86), pineCount);
        const placedPines = [];
        let pTry = 0;
        while (placedPines.length < pineCount && pTry < 600) {
          pTry++;
          const a = rand() * Math.PI * 2, rr = randRange(12, 58);
          const lx = Math.cos(a) * rr, lz = Math.sin(a) * rr;
          // Keep Fansipan peak, Nhà Rông plaza, waterfall pool, rice terraces & village clear
          if (Math.hypot(lx, lz + 24) < 10.5) continue;
          if (Math.hypot(lx - 32, lz - 2) < 12.5) continue;
          if (Math.hypot(lx - 14, lz - 12) < 8.5) continue;
          if (lx < -10 && lx > -48 && lz > -12 && lz < 26) continue;
          if (lz > 16 && Math.abs(lx) < 28) continue;
          placedPines.push([lx, mtnGroundY(lx, lz), lz, randRange(0.75, 1.52)]);
        }
        placedPines.forEach(([lx, ly, lz, sc], idx) => {
          tmpDummy.position.set(lx, ly + 1.4 * sc, lz); tmpDummy.rotation.set(0, rand() * 3, 0); tmpDummy.scale.setScalar(sc);
          tmpDummy.updateMatrix(); pTrMesh.setMatrixAt(idx, tmpDummy.matrix);
          tmpDummy.position.set(lx, ly + 4.1 * sc, lz); tmpDummy.updateMatrix(); pCn1.setMatrixAt(idx, tmpDummy.matrix);
          tmpDummy.position.set(lx, ly + 6.4 * sc, lz); tmpDummy.updateMatrix(); pCn2.setMatrixAt(idx, tmpDummy.matrix);
        });
        pTrMesh.count = pCn1.count = pCn2.count = placedPines.length;
        pTrMesh.instanceMatrix.needsUpdate = pCn1.instanceMatrix.needsUpdate = pCn2.instanceMatrix.needsUpdate = true;
        floraGrp.add(pTrMesh, pCn1, pCn2);

        // White Plum (Hoa mận trắng) & Wild Peach (Hoa đào rừng) 5-petal InstancedMeshes!
        const plumCount = isMobile ? 280 : 520;
        const wPeachCount = isMobile ? 220 : 360;
        const plumMesh = new THREE.InstancedMesh(createCrossedFlowerGeo(0.95), new THREE.MeshBasicMaterial({ map: daoFlowerMat.map, color: 0xfffafa, alphaTest: 0.35, side: THREE.DoubleSide }), plumCount);
        const wPeachMesh = new THREE.InstancedMesh(createCrossedFlowerGeo(1.05), daoFlowerMat, wPeachCount);
        const plumClusters = [[-16, -24], [18, -32], [-34, -22], [42, -24], [-40, 26], [30, 42]];
        plumClusters.forEach(([cx, cz]) => {
          const gy = mtnGroundY(cx, cz);
          const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 4.2, 5), stdMat(0x4a3122, 0.9));
          tr.position.set(cx, gy + 2.0, cz); floraGrp.add(tr);
        });
        for (let i = 0; i < plumCount; i++) {
          const [cx, cz] = plumClusters[i % 4];
          const gy = mtnGroundY(cx, cz);
          tmpDummy.position.set(cx + randRange(-4.2, 4.2), gy + randRange(3.2, 6.8), cz + randRange(-4.2, 4.2));
          tmpDummy.rotation.set(rand() * 3, rand() * 3, rand() * 3); tmpDummy.scale.setScalar(randRange(0.85, 1.55));
          tmpDummy.updateMatrix(); plumMesh.setMatrixAt(i, tmpDummy.matrix);
        }
        for (let i = 0; i < wPeachCount; i++) {
          const [cx, cz] = plumClusters[4 + (i % 2)];
          const gy = mtnGroundY(cx, cz);
          tmpDummy.position.set(cx + randRange(-4.2, 4.2), gy + randRange(3.0, 6.5), cz + randRange(-4.2, 4.2));
          tmpDummy.rotation.set(rand() * 3, rand() * 3, rand() * 3); tmpDummy.scale.setScalar(randRange(0.85, 1.55));
          tmpDummy.updateMatrix(); wPeachMesh.setMatrixAt(i, tmpDummy.matrix);
        }
        plumMesh.instanceMatrix.needsUpdate = wPeachMesh.instanceMatrix.needsUpdate = true;
        floraGrp.add(plumMesh, wPeachMesh);

        // Golden Wild Sunflowers (Hoa dã quỳ) lining Tây Nguyên plateau
        const dqCount = isMobile ? 80 : 140;
        const dqMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.45, 0), stdMat(0xfbbf24, 0.72), dqCount);
        for (let i = 0; i < dqCount; i++) {
          const a = rand() * Math.PI * 2, rr = randRange(10.5, 22.0);
          const lx = 32.0 + Math.cos(a) * rr, lz = 2.0 + Math.sin(a) * rr;
          tmpDummy.position.set(lx, mtnGroundY(lx, lz) + 0.55, lz);
          tmpDummy.rotation.set(0, rand() * 3, 0); tmpDummy.scale.setScalar(randRange(0.65, 1.35));
          tmpDummy.updateMatrix(); dqMesh.setMatrixAt(i, tmpDummy.matrix);
        }
        dqMesh.instanceMatrix.needsUpdate = true;
        floraGrp.add(dqMesh);

        // 11. SEA OF DRIFTING CLOUDS ("Biển mây Tây Bắc" hugging mid-mountain flanks!)
        const cloudMat = basicMat(0xfffdf9, { op: 0.74, toneMapped: false, depthWrite: false });
        const clN = isMobile ? 10 : 16;
        for (let i = 0; i < clN; i++) {
          const cg = new THREE.Group();
          [[0, 0, 0, 4.6], [-3.8, -0.5, 0.4, 3.2], [4.0, -0.4, -0.3, 3.4]].forEach(([x0, y0, z0, r0]) => {
            const pf = new THREE.Mesh(new THREE.IcosahedronGeometry(r0, 1), cloudMat);
            pf.scale.set(1.7, 0.42, 1.2); pf.position.set(x0, y0, z0); cg.add(pf);
          });
          const ang = (i / clN) * Math.PI * 2;
          const rad = randRange(22, 46);
          const baseY = randRange(23.5, 36.0);
          cg.position.set(Math.cos(ang) * rad, baseY, -24.0 + Math.sin(ang) * rad * 0.65);
          dynamicGrp.add(cg);
          mountainState.clouds.push({ g: cg, ang, rad, baseY, spd: randRange(0.025, 0.055), ph: rand() * Math.PI * 2 });
        }

        // 12. HIGHLAND WILDLIFE (Mountain Buffalo, 2 Horses, 3 White Goats) & 12 Strolling Villagers!
        const makeQuad = (bodyCol, legCol, sc, hasHorns) => {
          const g = new THREE.Group();
          g.add(new THREE.Mesh(new THREE.BoxGeometry(1.1 * sc, 0.85 * sc, 2.0 * sc), stdMat(bodyCol, 0.9)).translateY(1.0 * sc));
          const hd = new THREE.Mesh(new THREE.BoxGeometry(0.65 * sc, 0.65 * sc, 0.85 * sc), stdMat(bodyCol, 0.88));
          hd.position.set(0, 1.35 * sc, 1.25 * sc); g.add(hd);
          if (hasHorns) {
            [-0.45, 0.45].forEach((hx) => {
              const hr = new THREE.Mesh(new THREE.ConeGeometry(0.09 * sc, 0.72 * sc, 5), stdMat(0xd6d3d1, 0.65));
              hr.position.set(hx * sc, 1.72 * sc, 1.15 * sc); hr.rotation.z = -Math.sign(hx) * 0.75; g.add(hr);
            });
          }
          [[-0.35, -0.65], [0.35, -0.65], [-0.35, 0.65], [0.35, 0.65]].forEach(([px, pz]) => {
            g.add(new THREE.Mesh(new THREE.BoxGeometry(0.24 * sc, 0.75 * sc, 0.24 * sc), stdMat(legCol, 0.92)).translateX(px * sc).translateY(0.38 * sc).translateZ(pz * sc));
          });
          return g;
        };
        [
          [makeQuad(0x3f3f46, 0x27272a, 1.25, true), -4, 42, 3.5],
          [makeQuad(0x78350f, 0x451a03, 1.05, false), 14, 46, 4.0],
          [makeQuad(0xf5f5f4, 0xd6d3d1, 0.95, false), 22, 44, 3.2],
          [makeQuad(0xfef3c7, 0xd6d3d1, 0.68, true), 28, 22, 2.8],
          [makeQuad(0xf8fafc, 0xcbd5e1, 0.64, true), -22, 42, 2.8],
          [makeQuad(0xe7e5e4, 0xa8a29e, 0.62, true), 4, 49, 2.6]
        ].forEach(([mg, ax, az, rad], i) => {
          dynamicGrp.add(mg);
          mountainState.animals.push({ g: mg, cx: ax, cz: az, rad, ang: i * 1.1, spd: 0.14 + (i % 3) * 0.05, ph: i });
        });

        for (let i = 0; i < 12; i++) {
          const wk = buildPerson({ color: brocCols[i % brocCols.length], aoDai: false });
          dynamicGrp.add(wk.group);
          mountainState.walkers.push({ ...wk, ang: (i / 12) * Math.PI * 2, rad: 9.0 + (i % 3) * 3.8, cx: i < 6 ? 0 : 28, cz: i < 6 ? 34 : 2, spd: (i % 2 ? 0.12 : -0.10), phase: i * 0.85 });
        }

        // 13. TWO MONUMENTAL SUSPENSION BRIDGES ("Cầu Treo" connecting Mountain <-> Countryside & City!)
        function buildSuspensionBridge(ax, ay, az, bx, by, bz) {
          const bg = new THREE.Group();
          const aVec = new THREE.Vector3(ax - MTN_X, ay, az - MTN_Z);
          const bVec = new THREE.Vector3(bx - MTN_X, by, bz - MTN_Z);
          const mid = aVec.clone().lerp(bVec, 0.5);
          const dir = bVec.clone().sub(aVec);
          const len = dir.length();
          const yaw = Math.atan2(dir.x, dir.z);
          bg.position.copy(mid); bg.rotation.y = yaw;
          // Timber plank deck
          const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.45, len + 4.0), stdMat(0x7c4d2b, 0.88));
          deck.position.y = 0.0; bg.add(deck);
          // Side rope/steel railings & red pylon A-frames at both ends
          [-len * 0.46, len * 0.46].forEach((pz) => {
            [-2.25, 2.25].forEach((px) => {
              const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 12.5, 6), stdMat(0xb91c1c, 0.65));
              p.position.set(px, 5.8, pz); bg.add(p);
              makeNightHalo(bg, px, 12.2, pz, 0xffd166, 3.8, 0.62);
            });
            const cross = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.65, 0.65), stdMat(0xb91c1c, 0.65));
            cross.position.set(0, 11.4, pz); bg.add(cross);
          });
          [-2.25, 2.25].forEach((px) => {
            const cCurve = new THREE.CatmullRomCurve3([
              new THREE.Vector3(px, 11.4, -len * 0.46),
              new THREE.Vector3(px, 4.4, 0),
              new THREE.Vector3(px, 11.4, len * 0.46)
            ]);
            bg.add(new THREE.Mesh(new THREE.TubeGeometry(cCurve, 16, 0.14, 5, false), stdMat(0xf59e0b, 0.35, 0.72)));
            // Vertical hangers
            for (let hi = -4; hi <= 4; hi++) {
              const hz = hi * (len * 0.095);
              const u = (hz + len * 0.46) / (len * 0.92);
              const hyTop = cCurve.getPointAt(clamp(u, 0, 1)).y;
              const hg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, Math.max(0.5, hyTop), 4), stdMat(0x94a3b8, 0.4, 0.8));
              hg.position.set(px, hyTop * 0.5, hz); bg.add(hg);
            }
          });
          mtnRoot.add(bg);
          registerAsm(bg, 2.8, 2.8, 'bridgeSpan', mid.y);
        }
        // West Suspension Bridge: Countryside NE (30, 0.9, -55) <-> Mountain SW (43, 2.0, -78)
        buildSuspensionBridge(30.0, 0.95, -55.0, 43.0, 2.0, -78.0);
        // East Suspension Bridge: Modern City NW (118, 0.9, -55) <-> Mountain SE (105, 2.0, -78)
        buildSuspensionBridge(118.0, 0.95, -55.0, 105.0, 2.0, -78.0);

        registerAsm(baseGrp, 0.6, 2.8, 'spiralRise', 0);
        registerAsm(archGrp, 2.4, 3.0, 'rise', 0);
        registerAsm(peakGrp, 3.4, 3.0, 'rise', 0);
        registerAsm(floraGrp, 3.2, 3.0, 'growY', 0);
      }

      function updateMountainHighlands(time, dt) {
        mountainState.cableBoost = Math.max(0, mountainState.cableBoost - dt * 0.35);
        mountainState.gongBoost = Math.max(0, mountainState.gongBoost - dt * 0.35);
        const wmCol = isDarkMode ? 0xffcb66 : 0x3b2a1e;
        for (let i = 0; i < mountainState.winMats.length; i++) mountainState.winMats[i].color.setHex(wmCol);
        const nightOn = isDarkMode && isBuilding && buildTime >= 16.5;
        for (let i = 0; i < mountainState.nightHalos.length; i++) mountainState.nightHalos[i].visible = nightOn;
        if (mountainState.dynamicGrp) mountainState.dynamicGrp.visible = isBuilding && buildTime >= 17.2;
        if (!isBuilding || buildTime < 17.2) return;

        // Gliding cable car cabins
        const cbSpd = 0.085 * (1.0 + mountainState.cableBoost * 1.9);
        for (let i = 0; i < mountainState.cabins.length; i++) {
          const cb = mountainState.cabins[i];
          cb.u += cb.dir * cbSpd * dt;
          if (cb.u >= 0.96) { cb.u = 0.96; cb.dir = -1; }
          if (cb.u <= 0.04) { cb.u = 0.04; cb.dir = 1; }
          cb.group.position.set(
            lerp(mountainState.cableStart.x, mountainState.cableEnd.x, cb.u) + cb.off,
            lerp(mountainState.cableStart.y, mountainState.cableEnd.y, cb.u) + 0.25,
            lerp(mountainState.cableStart.z, mountainState.cableEnd.z, cb.u)
          );
          cb.group.rotation.z = Math.sin(time * 1.8 + i) * 0.035;
        }
        // Drifting Sea of Clouds
        for (let i = 0; i < mountainState.clouds.length; i++) {
          const cl = mountainState.clouds[i];
          cl.ang += cl.spd * dt;
          cl.g.position.set(Math.cos(cl.ang) * cl.rad, cl.baseY + Math.sin(time * 0.4 + cl.ph) * 1.2, -24.0 + Math.sin(cl.ang) * cl.rad * 0.65);
        }
        // Waterfall spray cascade
        if (mountainState.wfFoamPos && mountainState.wfFoamGeo) {
          const fp = mountainState.wfFoamPos, n = fp.length / 3;
          for (let i = 0; i < n; i++) {
            const t = (time * 0.65 + i / n) % 1;
            fp[i * 3] = 12.0 + t * 2.0 + Math.sin(i * 2.1 + time * 3.0) * 1.6;
            fp[i * 3 + 1] = 27.5 * (1 - t) + 2.6 * t;
            fp[i * 3 + 2] = -14.0 + t * 25.0 + Math.cos(i * 1.7 + time * 2.5) * 1.1;
          }
          mountainState.wfFoamGeo.attributes.position.needsUpdate = true;
        }
        // Campfire flames & rising embers
        const gm = 1.0 + mountainState.gongBoost * 0.9;
        for (let i = 0; i < mountainState.fireCones.length; i++) {
          const fc = mountainState.fireCones[i];
          const s = (0.85 + Math.sin(time * 14.0 + i * 2.0) * 0.22) * gm;
          fc.scale.set(s, (0.95 + Math.cos(time * 18.0 + i) * 0.24) * gm, s);
        }
        if (mountainState.emberMesh) {
          for (let i = 0; i < mountainState.emberData.length; i++) {
            const ed = mountainState.emberData[i];
            const t = (ed.ph + time * ed.spd * gm) % 1;
            tmpDummy.position.set(ed.x + Math.sin(time * 2.8 + i) * ed.rad, ed.y + t * (5.8 + mountainState.gongBoost * 4.5), ed.z + Math.cos(time * 2.4 + i) * ed.rad);
            tmpDummy.rotation.set(0, 0, 0); tmpDummy.scale.setScalar((1 - t) * 1.2);
            tmpDummy.updateMatrix(); mountainState.emberMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          mountainState.emberMesh.instanceMatrix.needsUpdate = true;
        }
        // Gong Festival Brocade Dancers
        for (let i = 0; i < mountainState.dancers.length; i++) {
          const d = mountainState.dancers[i];
          d.ang += (0.28 + mountainState.gongBoost * 0.55) * dt;
          const dx = d.cx + Math.cos(d.ang) * d.rad, dz = d.cz + Math.sin(d.ang) * d.rad;
          d.group.position.set(dx, d.baseY + Math.abs(Math.sin(time * 4.8 + d.phase)) * 0.14, dz);
          d.group.rotation.y = -d.ang;
          d.armR.rotation.x = -0.95 + Math.sin(time * 5.2 + d.phase) * 0.35;
        }
        // Highland Animals grazing
        for (let i = 0; i < mountainState.animals.length; i++) {
          const a = mountainState.animals[i];
          a.ang += a.spd * dt;
          const ax = a.cx + Math.cos(a.ang) * a.rad, az = a.cz + Math.sin(a.ang) * a.rad * 0.72;
          a.g.position.set(ax, mtnGroundY(ax, az) + 0.05, az);
          a.g.rotation.y = -a.ang;
        }
        // Strolling Ethnic Villagers
        for (let i = 0; i < mountainState.walkers.length; i++) {
          const wk = mountainState.walkers[i];
          wk.ang += wk.spd * dt;
          const wx = wk.cx + Math.cos(wk.ang) * wk.rad, wz = wk.cz + Math.sin(wk.ang) * wk.rad * 0.78;
          wk.group.position.set(wx, mtnGroundY(wx, wz) + 0.06, wz);
          wk.group.rotation.y = -wk.ang + (wk.spd > 0 ? 0 : Math.PI);
          const sw = Math.sin(time * 4.5 + wk.phase) * 0.36;
          wk.legL.rotation.x = sw; wk.legR.rotation.x = -sw;
        }
      }

      // =========================================================================
      // 11F. BIỂN ĐÔNG (HOÀNG SA - TRƯỜNG SA) & VIETNAMESE NATIONAL PRIDE ICONS
      //      Dedicated floating turquoise East Sea archipelago with 2 coral atolls,
      //      Sovereignty Obelisks, Lighthouses w/ sweeping beams, Cultural Pavilion,
      //      Wind Turbine, Solar Panels, Patrol & Fishing Boats, 2 Waving VN Flags,
      //      Sovereign Plaque, Dong Son Drum Monument, City VIỆT NAM 2027 Ribbon,
      //      Mountain Đàn T'rưng & 3 Soaring Golden Lạc Birds!
      // =========================================================================
      const eastSeaState = {
        dynamicGrp: null,
        hsFlagMesh: null,
        tsFlagMesh: null,
        hsBeam: null,
        tsBeam: null,
        beaconBoost: 0,
        turbineRotor: null,
        patrolBoat: null,
        fishingBoat: null,
        ripples: [],
        lacBirds: [],
        seaGlows: [],
        heroPad: { x: TS_X, y: 8.5, z: TS_Z }
      };

      function createSovereigntySignTex(title, sub) {
        const c = document.createElement('canvas'); c.width = 1024; c.height = 192;
        const g = c.getContext('2d');
        const grad = g.createLinearGradient(0, 0, 1024, 192);
        grad.addColorStop(0, '#7f1d1d');
        grad.addColorStop(0.5, '#b91c1c');
        grad.addColorStop(1, '#7f1d1d');
        g.fillStyle = grad; g.fillRect(0, 0, 1024, 192);
        g.strokeStyle = '#ffd166'; g.lineWidth = 10; g.strokeRect(10, 10, 1004, 172);
        g.strokeStyle = 'rgba(255,214,102,0.5)'; g.lineWidth = 3; g.strokeRect(24, 24, 976, 144);
        g.fillStyle = '#ffe58f';
        g.font = 'bold 54px Georgia, "Times New Roman", serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 8;
        g.fillText(title, 512, sub ? 78 : 96);
        if (sub) {
          g.font = 'bold 34px Georgia, "Times New Roman", serif';
          g.fillStyle = '#fff3c4';
          g.fillText(sub, 512, 134);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.anisotropy = maxAniso;
        return registerTex(tex);
      }

      function createCoconutPalm(h = 4.6) {
        const pg = new THREE.Group();
        const segs = 5;
        let cx = 0, cy = 0;
        for (let i = 0; i < segs; i++) {
          const t = i / segs;
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 - t * 0.03, 0.18 - t * 0.03, h / segs + 0.15, 5), stdMat(0x7c5a3a, 0.90));
          trunk.position.set(cx + 0.14, cy + h / (segs * 2), 0);
          trunk.rotation.z = -0.14 - t * 0.08;
          pg.add(trunk);
          cx += 0.22 + t * 0.14;
          cy += h / segs - 0.08;
        }
        for (let f = 0; f < 6; f++) {
          const a = (f / 6) * Math.PI * 2;
          const frond = new THREE.Mesh(new THREE.ConeGeometry(0.38, 2.35, 4), stdMat(0x2f8f46, 0.80));
          frond.rotation.z = Math.PI / 2 - 0.42;
          frond.rotation.y = a;
          frond.scale.set(0.55, 1.0, 1.25);
          frond.position.set(cx + Math.cos(a) * 0.95, cy + 0.15, Math.sin(a) * 0.95);
          pg.add(frond);
        }
        return pg;
      }

      function buildEastSeaAndPride2027() {
        const seaRoot = new THREE.Group();
        seaRoot.position.set(EAST_SEA_X, 0, EAST_SEA_Z);
        islandRoot.add(seaRoot);

        const seaBase = new THREE.Group(); seaRoot.add(seaBase);
        const hsGrp = new THREE.Group(); hsGrp.position.set(HS_X - EAST_SEA_X, 0, HS_Z - EAST_SEA_Z); seaRoot.add(hsGrp);
        const tsGrp = new THREE.Group(); tsGrp.position.set(TS_X - EAST_SEA_X, 0, TS_Z - EAST_SEA_Z); seaRoot.add(tsGrp);
        const dynamicGrp = new THREE.Group(); seaRoot.add(dynamicGrp);
        eastSeaState.dynamicGrp = dynamicGrp;

        // 1. Floating Turquoise East Sea Basin (RX=27, RZ=15) + Basalt Underside
        const seaDisc = new THREE.Mesh(
          new THREE.CylinderGeometry(1.0, 0.88, 2.0, isMobile ? 28 : 42).scale(27.0, 1.0, 15.0),
          stdMat(0x0ea5b8, 0.24, 0.18, { double: true })
        );
        seaDisc.position.y = -0.85; seaBase.add(seaDisc);
        const seaCap = new THREE.Mesh(
          new THREE.CircleGeometry(1.0, isMobile ? 28 : 42).rotateX(-Math.PI / 2).scale(26.6, 1.0, 14.6),
          stdMat(0x16c2d5, 0.18, 0.22, { op: 0.92, double: true })
        );
        seaCap.position.y = 0.18; seaBase.add(seaCap);
        const seaRock = new THREE.Mesh(
          new THREE.ConeGeometry(1.0, 16.5, isMobile ? 20 : 28).rotateX(Math.PI).scale(23.8, 1.0, 12.8),
          stdMat(0x3a4252, 0.95, 0.04, { double: true })
        );
        seaRock.position.y = -9.9; seaBase.add(seaRock);
        // Sculpted golden-cyan rim ring hugging ocean edge
        const seaRim = new THREE.Mesh(
          new THREE.TorusGeometry(1.0, 0.032, 5, isMobile ? 28 : 42).rotateX(Math.PI / 2).scale(26.8, 1.0, 14.8),
          basicMat(0x99f6e4, { op: 0.72, toneMapped: false })
        );
        seaRim.position.y = 0.22; seaBase.add(seaRim);

        // Front Sovereignty Plaque ("HOÀNG SA - TRƯỜNG SA LÀ CỦA VIỆT NAM")
        const sovTex = createSovereigntySignTex('HOÀNG SA - TRƯỜNG SA', 'CHỦ QUYỀN THIÊNG LIÊNG CỦA VIỆT NAM');
        const sovPlaque = new THREE.Mesh(
          new THREE.BoxGeometry(19.6, 3.6, 0.42),
          [stdMat(0xd4a348, 0.35, 0.72), stdMat(0xd4a348, 0.35, 0.72), stdMat(0xd4a348, 0.35, 0.72), stdMat(0xd4a348, 0.35, 0.72),
           new THREE.MeshBasicMaterial({ map: sovTex, toneMapped: false }), stdMat(0x7f1d1d, 0.7)]
        );
        sovPlaque.position.set(0, 1.9, 14.4);
        sovPlaque.rotation.x = -0.32;
        seaBase.add(sovPlaque);
        [-7.5, 7.5].forEach((px) => {
          seaBase.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.2, 6), stdMat(0xd4a348, 0.35, 0.72)).translateX(px).translateY(0.8).translateZ(14.3));
        });

        // Subtle expanding ocean foam ripple rings around both coral atolls
        [[HS_X - EAST_SEA_X, HS_Z - EAST_SEA_Z, 5.2], [TS_X - EAST_SEA_X, TS_Z - EAST_SEA_Z, 6.4]].forEach(([rx, rz, rad], idx) => {
          for (let k = 0; k < 2; k++) {
            const rm = new THREE.MeshBasicMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
            const ring = new THREE.Mesh(new THREE.RingGeometry(rad, rad + 0.45, 24).rotateX(-Math.PI / 2), rm);
            ring.position.set(rx, 0.24, rz);
            dynamicGrp.add(ring);
            eastSeaState.ripples.push({ mesh: ring, mat: rm, ph: k * 0.5 + idx * 0.25 });
          }
        });

        // Shared helper: Sovereignty Obelisk ("Cột mốc Chủ quyền")
        const makeObelisk = (label, x, y, z) => {
          const og = new THREE.Group(); og.position.set(x, y, z);
          og.add(new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 2.1), stdMat(0x78716c, 0.85)).translateY(0.28));
          og.add(new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.9, 1.45), stdMat(0xf5f5f4, 0.70)).translateY(1.95));
          og.add(new THREE.Mesh(new THREE.ConeGeometry(1.06, 0.95, 4).rotateY(Math.PI / 4), stdMat(0xdc2626, 0.62)).translateY(3.85));
          const pTex = createPlaqueTexture(label, 'VIỆT NAM', '#b91c1c', '#ffe58c');
          const plq = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.52), new THREE.MeshBasicMaterial({ map: pTex, toneMapped: false }));
          plq.position.set(0, 2.35, 0.75); og.add(plq);
          return og;
        };

        // Shared helper: Striped Lighthouse + Rotating Soft Golden Beam
        const makeLighthouse = (h, x, y, z) => {
          const lg = new THREE.Group(); lg.position.set(x, y, z);
          for (let i = 0; i < 4; i++) {
            const band = new THREE.Mesh(new THREE.CylinderGeometry(0.56 - i * 0.05, 0.64 - i * 0.05, h / 4, 10), stdMat(i % 2 === 0 ? 0xf8fafc : 0xdc2626, 0.62));
            band.position.y = (i + 0.5) * (h / 4); lg.add(band);
          }
          const top = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), basicMat(0xfff3b0, { toneMapped: false }));
          top.position.y = h + 0.35; lg.add(top);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.72, 10), stdMat(0xb91c1c, 0.6));
          cap.position.y = h + 0.9; lg.add(cap);
          const beamWrap = new THREE.Group(); beamWrap.position.y = h + 0.35;
          const beamGeo = new THREE.ConeGeometry(2.6, 11.5, 10, 1, true);
          beamGeo.rotateZ(-Math.PI / 2); beamGeo.translate(5.75, 0, 0);
          const bMat = new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
          beamWrap.add(new THREE.Mesh(beamGeo, bMat));
          beamWrap.add(new THREE.Mesh(beamGeo.clone().rotateY(Math.PI), bMat));
          lg.add(beamWrap);
          const glow = makeGlowSprite(0xffe066, 4.4, 0.65); glow.position.y = h + 0.35; lg.add(glow);
          eastSeaState.seaGlows.push(glow);
          return { group: lg, beam: beamWrap, beamMat: bMat };
        };

        // 2. QUẦN ĐẢO HOÀNG SA (West Coral Atoll)
        const hsSand = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 6.8, 1.3, 18).scale(1.18, 1.0, 0.92), stdMat(0xecd090, 0.92));
        hsSand.position.y = 0.52; hsGrp.add(hsSand);
        const hsGrass = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.2, 0.85, 14).scale(1.12, 1.0, 0.88), stdMat(0x4f9a4b, 0.86));
        hsGrass.position.y = 1.25; hsGrp.add(hsGrass);
        hsGrp.add(makeObelisk('HOÀNG SA', -1.8, 1.65, 1.4));
        const hsLH = makeLighthouse(6.2, 2.2, 1.65, -0.8);
        hsGrp.add(hsLH.group); eastSeaState.hsBeam = hsLH;
        [[-3.6, -1.6, 0.9], [3.6, 1.4, 0.82], [-0.4, -3.0, 0.78]].forEach(([px, pz, sc]) => {
          const pm = createCoconutPalm(4.4 * sc); pm.position.set(px, 1.55, pz); hsGrp.add(pm);
        });
        // Hoàng Sa Flagpole + Golden Finial + Waving 2:3 Vietnamese Flag #4!
        hsGrp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.16, 10.6, 8), stdMat(0xe5e7eb, 0.3, 0.78)).translateX(0).translateY(6.9).translateZ(-1.2));
        hsGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), stdMat(0xffd25e, 0.28, 0.82)).translateX(0).translateY(12.28).translateZ(-1.2));
        const hsFlag = new THREE.Mesh(flagGeo, flagMesh.material);
        hsFlag.position.set(0.12, 7.6, -1.2); hsFlag.rotation.y = 0.14; hsFlag.scale.set(0.02, 0.62, 0.62); hsFlag.visible = false;
        hsGrp.add(hsFlag); eastSeaState.hsFlagMesh = hsFlag;

        // 3. QUẦN ĐẢO TRƯỜNG SA (East Coral Atoll - Cultural Pavilion, Wind Turbine, Solar, Pier & Lighthouse!)
        const tsSand = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 8.2, 1.3, 20).scale(1.16, 1.0, 0.95), stdMat(0xeed498, 0.92));
        tsSand.position.y = 0.52; tsGrp.add(tsSand);
        const tsGrass = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.4, 0.95, 16).scale(1.10, 1.0, 0.90), stdMat(0x479447, 0.86));
        tsGrass.position.y = 1.30; tsGrp.add(tsGrass);
        // Harbor concrete pier extending into turquoise reef
        const tsPier = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.55, 2.0), stdMat(0xb8b8c0, 0.86));
        tsPier.position.set(-7.6, 0.8, 1.8); tsGrp.add(tsPier);
        tsGrp.add(makeObelisk('TRƯỜNG SA', -2.4, 1.75, 2.0));
        // Red-tiled Trường Sa Cultural Pavilion / Chùa đảo
        const pav = new THREE.Group(); pav.position.set(2.4, 1.75, 1.8);
        pav.add(new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.9, 2.6), stdMat(0xfff5e0, 0.82)).translateY(0.95));
        const pRoof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.45, 4).rotateY(Math.PI / 4).scale(1.2, 0.85, 1.0), stdMat(0x9b2c2c, 0.72));
        pRoof.position.y = 2.55; pav.add(pRoof);
        const pWin = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 2.7), basicMat(0xffd25e, { toneMapped: false }));
        pWin.position.y = 1.0; pav.add(pWin);
        tsGrp.add(pav);
        // Tall Trường Sa Lighthouse
        const tsLH = makeLighthouse(7.4, 3.6, 1.75, -1.8);
        tsGrp.add(tsLH.group); eastSeaState.tsBeam = tsLH;
        // Offshore Wind Turbine (spinning blades!) + Solar Panels
        const wtTower = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 6.2, 6), stdMat(0xf8fafc, 0.4, 0.3));
        wtTower.position.set(-4.2, 4.7, -2.0); tsGrp.add(wtTower);
        const rotor = new THREE.Group(); rotor.position.set(-4.2, 7.8, -1.75);
        for (let b = 0; b < 3; b++) {
          const bl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 0.08), stdMat(0xf8fafc, 0.35, 0.25));
          bl.position.set(Math.sin(b * 2.094) * 1.1, Math.cos(b * 2.094) * 1.1, 0);
          bl.rotation.z = -b * 2.094; rotor.add(bl);
        }
        tsGrp.add(rotor); eastSeaState.turbineRotor = rotor;
        // Solar Panel rack
        const sp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.3), stdMat(0x1e3a8a, 0.22, 0.65));
        sp.position.set(-0.6, 2.25, -3.2); sp.rotation.x = 0.42; tsGrp.add(sp);
        [[-4.4, 1.8, 0.92], [5.2, 0.6, 0.85], [0.8, -3.8, 0.80], [4.0, 3.8, 0.78]].forEach(([px, pz, sc]) => {
          const pm = createCoconutPalm(4.6 * sc); pm.position.set(px, 1.65, pz); tsGrp.add(pm);
        });
        // Trường Sa Flagpole + Golden Finial + Waving 2:3 Vietnamese Flag #5!
        tsGrp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 13.4, 8), stdMat(0xe5e7eb, 0.3, 0.78)).translateX(0).translateY(8.4).translateZ(-1.4));
        tsGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), stdMat(0xffd25e, 0.28, 0.82)).translateX(0).translateY(15.18).translateZ(-1.4));
        const tsFlag = new THREE.Mesh(flagGeo, flagMesh.material);
        tsFlag.position.set(0.12, 8.6, -1.4); tsFlag.rotation.y = 0.14; tsFlag.scale.set(0.02, 0.72, 0.72); tsFlag.visible = false;
        tsGrp.add(tsFlag); eastSeaState.tsFlagMesh = tsFlag;

        // 4. White-Blue Patrol Vessel (Tàu Cảnh sát biển / Kiểm ngư) & Fishing Boat (Tàu cá ngư dân)
        const boatFlagMat = new THREE.MeshBasicMaterial({ map: vnFlagUniforms.uTex.value, side: THREE.DoubleSide, toneMapped: false });
        const makeVessel = (hullCol, cabCol, isPatrol) => {
          const vg = new THREE.Group();
          vg.add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.68, 3.6), stdMat(hullCol, 0.55)).translateY(0.35));
          vg.add(new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.35, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4).scale(0.85, 0.5, 1.0), stdMat(hullCol, 0.55)).translateY(0.35).translateZ(2.2));
          vg.add(new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.88, 1.45), stdMat(cabCol, 0.5)).translateY(1.05).translateZ(-0.2));
          vg.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.2, 0.08), stdMat(0xd4a348, 0.4, 0.7)).translateY(1.75).translateZ(-0.6));
          const miniFlag = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.50), boatFlagMat);
          miniFlag.position.set(0.39, 2.15, -0.6); vg.add(miniFlag);
          if (isPatrol) {
            vg.add(new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.18, 2.6), stdMat(0xf59e0b, 0.45)).translateY(0.55).translateZ(0.2));
          }
          return vg;
        };
        const pBoat = makeVessel(0xf8fafc, 0x0284c7, true);
        const fBoat = makeVessel(0x0284c7, 0xdc2626, false);
        dynamicGrp.add(pBoat, fBoat);
        eastSeaState.patrolBoat = pBoat;
        eastSeaState.fishingBoat = fBoat;

        // 5. Countryside National Pride Monument: Trống Đồng Đông Sơn Pedestal (x=36.5, z=44.5)
        const dsG = new THREE.Group();
        const dsY = groundY(36.5, 44.5);
        dsG.position.set(36.5, dsY, 44.5); dsG.rotation.y = 0.25;
        dsG.add(new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.2, 0.7, 16), stdMat(0x8c7b6a, 0.86)).translateY(0.35));
        dsG.add(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.9, 16), stdMat(0x9b1c1c, 0.70)).translateY(1.1));
        const drumDisc = new THREE.Mesh(
          new THREE.CylinderGeometry(2.35, 1.95, 2.1, 24).rotateX(Math.PI / 2 - 0.35),
          new THREE.MeshStandardMaterial({ map: dongSonTex, color: 0xf5c56b, roughness: 0.32, metalness: 0.78 })
        );
        drumDisc.position.set(0, 3.2, 0.25); dsG.add(drumDisc);
        const dsGlow = makeGlowSprite(0xffd166, 6.2, 0.52); dsGlow.position.set(0, 3.5, 0.5); dsG.add(dsGlow);
        eastSeaState.seaGlows.push(dsGlow);
        islandRoot.add(dsG);
        registerAsm(dsG, 4.6, 1.6, 'rise', dsY);

        // 6. Modern City Pride LED Ribbon: "VIỆT NAM 2027" atop clear southern waterfront promenade!
        const vnRibG = new THREE.Group();
        vnRibG.position.set(CITY_X - 2.0, 0.25, CITY_Z + 55.5);
        [-9.2, 9.2].forEach((px) => {
          vnRibG.add(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.52, 10.6, 8), stdMat(0xe5e7eb, 0.3, 0.78)).translateX(px).translateY(5.3));
        });
        const vnRibTex = createSovereigntySignTex('VIỆT NAM 2027', 'VỮNG BƯỚC TƯƠNG LAI');
        const vnRibBoard = new THREE.Mesh(new THREE.BoxGeometry(21.0, 4.0, 0.48), [
          stdMat(0xffd166, 0.3, 0.75), stdMat(0xffd166, 0.3, 0.75), stdMat(0xffd166, 0.3, 0.75), stdMat(0xffd166, 0.3, 0.75),
          new THREE.MeshBasicMaterial({ map: vnRibTex, toneMapped: false }),
          new THREE.MeshBasicMaterial({ map: vnRibTex, toneMapped: false })
        ]);
        vnRibBoard.position.y = 10.2; vnRibG.add(vnRibBoard);
        islandRoot.add(vnRibG);
        registerAsm(vnRibG, 4.9, 1.6, 'rise', 0.25);

        // 7. Mountain Highlands Pride: Đàn T'rưng Bamboo Chimes & 2 Carved Wood Totems beside Gong Plaza!
        const trG = new THREE.Group();
        const trY = mtnGroundY(24.0, 10.5);
        trG.position.set(MTN_X + 24.0, trY, MTN_Z + 10.5); trG.rotation.y = -0.35;
        [-1.8, 1.8].forEach((px) => {
          trG.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.2, 6), stdMat(0x5c3820, 0.90)).translateX(px).translateY(1.6));
        });
        for (let b = 0; b < 7; b++) {
          const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 2.2 - b * 0.18, 6).rotateZ(Math.PI / 2), stdMat(0xd4a348, 0.65));
          tube.position.set(0, 1.0 + b * 0.28, 0); trG.add(tube);
        }
        islandRoot.add(trG);
        registerAsm(trG, 4.8, 1.5, 'rise', trY);

        // 8. 3 Gleaming Golden Lạc Birds (Đàn Chim Lạc Đông Sơn) soaring high above the 4-Region Archipelago!
        const lacMat = stdMat(0xffd75e, 0.26, 0.84, { emissive: 0xffb703, emissiveIntensity: 0.45, double: true });
        for (let i = 0; i < 3; i++) {
          const lg = new THREE.Group();
          const body = new THREE.Mesh(new THREE.ConeGeometry(0.55, 4.6, 5).rotateX(Math.PI / 2), lacMat);
          const beak = new THREE.Mesh(new THREE.ConeGeometry(0.24, 2.8, 4).rotateX(Math.PI / 2), lacMat);
          beak.position.z = 3.2;
          const tail = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 2.6), lacMat);
          tail.position.z = -3.0;
          const wL = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 1.35), lacMat); wL.geometry.translate(-2.0, 0, 0);
          const wR = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 1.35), lacMat); wR.geometry.translate(2.0, 0, 0);
          lg.add(body, beak, tail, wL, wR);
          lg.visible = false;
          scene.add(lg);
          eastSeaState.lacBirds.push({ g: lg, wL, wR, ang: (i / 3) * Math.PI * 2, rad: 82 + i * 14, y: 74 + i * 4.5, spd: 0.16 + i * 0.02, ph: i * 1.9 });
        }

        // Register East Sea basin & coral islands into our 3-phase physical assembly!
        registerAsm(seaBase, 0.9, 2.4, 'spiralRise', 0);
        registerAsm(hsGrp, 3.8, 1.6, 'rise', 0);
        registerAsm(tsGrp, 4.1, 1.6, 'rise', 0);
      }

      function updateEastSeaAndPride(time, dt) {
        eastSeaState.beaconBoost = Math.max(0, eastSeaState.beaconBoost - dt * 0.35);
        const showBeam = isDarkMode || eastSeaState.beaconBoost > 0.02;
        const bGlow = isDarkMode ? (0.34 + eastSeaState.beaconBoost * 0.42) : Math.min(0.26, eastSeaState.beaconBoost * 0.22);
        if (eastSeaState.hsBeam) {
          eastSeaState.hsBeam.beam.visible = showBeam;
          eastSeaState.hsBeam.beam.rotation.y += (0.85 + eastSeaState.beaconBoost * 1.2) * dt;
          eastSeaState.hsBeam.beamMat.opacity = bGlow;
        }
        if (eastSeaState.tsBeam) {
          eastSeaState.tsBeam.beam.visible = showBeam;
          eastSeaState.tsBeam.beam.rotation.y -= (0.72 + eastSeaState.beaconBoost * 1.2) * dt;
          eastSeaState.tsBeam.beamMat.opacity = bGlow;
        }
        for (let i = 0; i < eastSeaState.seaGlows.length; i++) {
          eastSeaState.seaGlows[i].visible = isDarkMode && isBuilding && buildTime >= 16.5;
        }
        if (eastSeaState.dynamicGrp) eastSeaState.dynamicGrp.visible = isBuilding && buildTime >= 17.6;
        // Golden Lạc Birds soaring high once assembly awakens
        const showLac = isBuilding && buildTime >= 18.6;
        for (let i = 0; i < eastSeaState.lacBirds.length; i++) {
          const lb = eastSeaState.lacBirds[i];
          lb.g.visible = showLac;
          if (!showLac) continue;
          lb.ang += lb.spd * dt;
          lb.g.position.set(WORLD_CX + Math.cos(lb.ang) * lb.rad, lb.y + Math.sin(time * 1.1 + lb.ph) * 2.2, WORLD_CZ + Math.sin(lb.ang) * lb.rad * 0.72);
          lb.g.rotation.y = -lb.ang;
          const fl = Math.sin(time * 4.2 + lb.ph) * 0.34;
          lb.wL.rotation.z = fl; lb.wR.rotation.z = -fl;
        }
        if (!isBuilding || buildTime < 17.6) return;
        if (eastSeaState.turbineRotor) eastSeaState.turbineRotor.rotation.z -= 1.65 * dt;
        for (let i = 0; i < eastSeaState.ripples.length; i++) {
          const rp = eastSeaState.ripples[i];
          const u = (time * 0.28 + rp.ph) % 1;
          rp.mesh.scale.setScalar(0.85 + u * 0.95);
          rp.mat.opacity = (1 - u) * 0.42;
        }
        if (eastSeaState.patrolBoat) {
          const a = time * 0.42;
          const px = (HS_X - EAST_SEA_X) + Math.cos(a) * 9.2;
          const pz = (HS_Z - EAST_SEA_Z) + Math.sin(a) * 6.4;
          eastSeaState.patrolBoat.position.set(px, 0.22 + Math.sin(time * 2.6) * 0.06, pz);
          eastSeaState.patrolBoat.rotation.y = -a;
        }
        if (eastSeaState.fishingBoat) {
          const a = -time * 0.34 + 1.8;
          const fx = (TS_X - EAST_SEA_X) + Math.cos(a) * 10.6;
          const fz = (TS_Z - EAST_SEA_Z) + Math.sin(a) * 7.2;
          eastSeaState.fishingBoat.position.set(fx, 0.20 + Math.sin(time * 2.3 + 1.0) * 0.06, fz);
          eastSeaState.fishingBoat.rotation.y = -a + Math.PI;
        }
      }

      // --- 15H. INTERACTIVE 13-CHAPTER STORYBOOK TOUR UI (4-Region Vietnam Archipelago!) ---
      const STORY_CHAPTERS = [
        {
          cam: { isPanorama: true, th: 0.22, phi: 1.04, tx: WORLD_CX, ty: 17.5, tz: WORLD_CZ },
          icon: '🏮',
          act: { vi: 'Tung hoa', en: 'Release petals', 'zh-CN': '撒花瓣' },
          vi: ['Toàn cảnh Việt Nam', 'Quê hương, Phố thị 2027, Miền núi & Biển đảo Hoàng Sa - Trường Sa.'],
          en: ['Vietnam Overview', 'Countryside, 2027 City, Highlands & Hoàng Sa - Trường Sa.'],
          'zh-CN': ['越南全景', '乡村、现代都会、高原与黄沙长沙群岛全景。']
        },
        {
          cam: { th: -0.52, phi: 1.08, fitW: 8.6, fitH: 7.4, minD: 22.5, maxD: 50, tx: HOUSE_X - 1.2, ty: 3.0, tz: HOUSE_Z + 3.2 },
          icon: '🍲',
          act: { vi: 'Thêm lửa', en: 'Stoke fire', 'zh-CN': '添柴' },
          vi: ['Nhà 3 gian', 'Bếp lửa nấu bánh chưng và cả nhà quây quần.'],
          en: ['3-Bay House', 'Family gathered around the boiling Bánh Chưng pot.'],
          'zh-CN': ['三间古宅', '家人围坐在煮粽子的灶火旁。']
        },
        {
          cam: { th: 0.14, phi: 1.04, fitW: 9.2, fitH: 7.0, minD: 21, maxD: 58, tx: 2.8, ty: 2.3, tz: 22.8 },
          icon: '🛶',
          act: { vi: 'Thả đèn', en: 'Drop lanterns', 'zh-CN': '放灯' },
          vi: ['Chùa Cầu & Thuyền hoa', 'Bến sông và thuyền chở hoa Tết.'],
          en: ['Bridge & Boats', 'Covered bridge and riverside flower boats.'],
          'zh-CN': ['廊桥与花船', '河边廊桥与满载鲜花的木船。']
        },
        {
          cam: { th: 0.56, phi: 1.02, fitW: 9.4, fitH: 7.4, minD: 23, maxD: 60, tx: DINH_X + 3.0, ty: 3.6, tz: DINH_Z + 6.5 },
          icon: '🎪',
          act: { vi: 'Đánh trống', en: 'Hit drum', 'zh-CN': '击鼓' },
          vi: ['Đình làng', 'Sân đình với đu tre, kéo co và múa sạp.'],
          en: ['Village Hall', 'Swing, tug-of-war, and bamboo pole dance.'],
          'zh-CN': ['村亭', '秋千、拔河和竹竿舞活动区。']
        },
        {
          cam: { th: -1.14, phi: 1.05, fitW: 8.6, fitH: 6.8, minD: 21, maxD: 56, tx: RICE_X + 0.4, ty: 2.5, tz: RICE_Z + 2.2 },
          icon: '🌾',
          act: { vi: 'Thổi sáo', en: 'Play flute', 'zh-CN': '吹笛' },
          vi: ['Đồng lúa', 'Ruộng bậc thang, con trâu và cậu bé thổi sáo.'],
          en: ['Rice Fields', 'Terraced paddies, water buffalo, and flute boy.'],
          'zh-CN': ['稻田', '梯田、水牛和吹笛的牧童。']
        },
        {
          cam: { th: 1.24, phi: 1.04, fitW: 8.2, fitH: 6.8, minD: 21, maxD: 54, tx: 48.5, ty: 3.5, tz: 0.5 },
          icon: '🎡',
          act: { vi: 'Đốt pháo dây', en: 'Firecrackers', 'zh-CN': '点鞭炮' },
          vi: ['Phố ẩm thực', 'Quán phở, gian tò he và đèn kéo quân.'],
          en: ['Food Street', 'Phở stall, Tò He stand, and spinning lantern.'],
          'zh-CN': ['美食街', '河粉摊、彩塑和旋转走马灯。']
        },
        {
          cam: { th: -0.74, phi: 1.01, fitW: 8.0, fitH: 7.2, minD: 22, maxD: 54, tx: -34.0, ty: 5.8, tz: -42.2 },
          icon: '🔔',
          act: { vi: 'Đánh chuông', en: 'Ring bell', 'zh-CN': '敲钟' },
          vi: ['Chùa cổ', 'Ngôi chùa trên đồi với đại hồng chung.'],
          en: ['Hill Pagoda', 'Pagoda on the hill with a bronze bell.'],
          'zh-CN': ['山顶古寺', '山坡上的寺庙与大铜钟。']
        },
        {
          cam: { th: 0.72, phi: 1.04, fitW: 6.8, fitH: 6.8, minD: 20, maxD: 44, tx: GOAT_X + 0.8, ty: 3.4, tz: GOAT_Z - 0.6 },
          icon: '🐐',
          act: { vi: 'Bắn pháo', en: 'Fireworks', 'zh-CN': '放烟花' },
          vi: ['Tượng Dê 2027', 'Linh vật năm Đinh Mùi số 7 bên cột cờ.'],
          en: ['2027 Goat', 'Year of the Goat statue beside the flagpole.'],
          'zh-CN': ['2027 金羊', '国旗旁的丁未年羊雕像。']
        },
        {
          cam: { th: 0.34, phi: 1.06, fitW: 48.0, fitH: 40.0, minD: 82, maxD: 195, tx: CITY_X + 2.0, ty: 26.0, tz: CITY_Z - 4.0 },
          icon: '🏙️',
          act: { vi: 'Pháo đỉnh tháp', en: 'Rooftop Pyro', 'zh-CN': '楼顶烟花' },
          vi: ['Phố thị & Tháp LED', 'Landmark 81 có cờ Tổ quốc, Bitexco và 8 kiểu LED.'],
          en: ['City Skyline', 'Landmark Spire with VN flag, Bitexco & LED towers.'],
          'zh-CN': ['现代都会', '地标塔国旗、双子塔与 8 种 LED 灯光秀。']
        },
        {
          cam: { th: 0.14, phi: 1.05, fitW: 36.0, fitH: 20.0, minD: 54, maxD: 138, tx: CITY_X + 18.0, ty: 12.0, tz: CITY_Z + 12.0 },
          icon: '🚄',
          act: { vi: 'Tăng tốc tàu', en: 'Boost Metro', 'zh-CN': '地铁加速' },
          vi: ['Tàu điện & Sun Wheel', 'Metro 2 ga, xe điện, robot, TTTM, bệnh viện & sân VĐ.'],
          en: ['Civic & Transit', 'Metro, EVs, robots, Mall, Hospital & Sun Wheel.'],
          'zh-CN': ['城市与交通', '双站地铁、电车、机器人与摩天轮。']
        },
        {
          cam: { th: -0.24, phi: 0.96, fitW: 38.0, fitH: 34.0, minD: 68, maxD: 170, tx: MTN_X - 4.0, ty: 38.0, tz: MTN_Z - 14.0 },
          icon: '⛰️',
          act: { vi: 'Tăng tốc cáp', en: 'Boost cable', 'zh-CN': '加速缆车' },
          vi: ['Đỉnh Fansipan & Cáp treo', 'Nóc nhà Đông Dương, cờ Tổ quốc, biển mây & ruộng bậc thang.'],
          en: ['Fansipan & Cable Car', 'Summit flag, sea of clouds, cable car & rice terraces.'],
          'zh-CN': ['番西邦峰与缆车', '山顶国旗、云海、缆车与金色梯田。']
        },
        {
          cam: { th: 0.56, phi: 1.00, fitW: 24.0, fitH: 20.0, minD: 42, maxD: 112, tx: MTN_X + 28.0, ty: 16.0, tz: MTN_Z + 2.0 },
          icon: '🔥',
          act: { vi: 'Đánh cồng chiêng', en: 'Play gongs', 'zh-CN': '敲响铜锣' },
          vi: ['Nhà Rông & Cồng chiêng', 'Bản làng nhà sàn, lửa trại, múa cồng chiêng & chợ phiên.'],
          en: ['Rông House & Gongs', 'Stilt village, campfire, gong dance & mountain market.'],
          'zh-CN': ['公房与铜锣舞', '高脚屋、篝火、铜锣舞与山地集市。']
        },
        {
          cam: { th: 0.04, phi: 1.04, fitW: 26.0, fitH: 18.0, minD: 40, maxD: 118, tx: EAST_SEA_X, ty: 4.5, tz: EAST_SEA_Z + 1.5 },
          icon: '🇻🇳',
          act: { vi: 'Thắp đèn hải đăng', en: 'Light beacons', 'zh-CN': '点亮灯塔' },
          vi: ['Hoàng Sa & Trường Sa', 'Cột mốc chủ quyền, hải đăng, tàu kiểm ngư & cờ đỏ sao vàng.'],
          en: ['Hoàng Sa & Trường Sa', 'Sovereignty obelisks, lighthouses, patrol vessels & VN flags.'],
          'zh-CN': ['黄沙与长沙群岛', '主权界碑、灯塔、巡逻船与红旗。']
        }
      ];

      function computeChapterDist(camSpec) {
        if (camSpec.isPanorama) return baseFitRadius;
        const w = Math.max(1, container.clientWidth), h = Math.max(1, container.clientHeight);
        const aspect = w / h;
        const tanV = Math.tan((FOV_DEG * 0.5) * (Math.PI / 180));
        const tanH = tanV * aspect;
        const byH = (camSpec.fitH || 7.0) / tanV;
        const byW = (camSpec.fitW || 8.0) / tanH;
        return clamp(Math.max(byH, byW), camSpec.minD || 18, camSpec.maxD || 64);
      }

      function buildStoryTourUI() {
        const styleEl = document.createElement('style');
        styleEl.textContent = `
          .tet-story-wrap{position:absolute;right:calc(16px + env(safe-area-inset-right));bottom:calc(64px + env(safe-area-inset-bottom));z-index:26;display:flex;flex-direction:column;align-items:flex-end;gap:8px;font-family:"Plus Jakarta Sans",sans-serif;pointer-events:none;opacity:0;transition:opacity .5s ease;will-change:opacity;transform:translateZ(0)}
          .tet-story-wrap.show{opacity:1;pointer-events:auto}
          .tet-story-btn{display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;border:1px solid rgba(255,214,120,.38);background:rgba(28,18,22,.62);color:#ffe9a8;font-size:12.5px;font-weight:600;cursor:pointer;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 6px 20px rgba(0,0,0,.22);transition:transform .2s,background .2s}
          html[data-theme="light"] .tet-story-btn{background:rgba(255,252,244,.84);color:#8a2c17;border-color:rgba(168,85,32,.28)}
          .tet-story-btn:hover{transform:translateY(-1px)}
          .tet-story-btn:active{transform:scale(.95)}
          .tet-story-menu{display:none;flex-direction:column;gap:3px;padding:7px;border-radius:18px;width:min(238px,calc(100vw - 24px));max-height:48vh;overflow-y:auto;-webkit-overflow-scrolling:touch;background:rgba(22,16,24,.86);border:1px solid rgba(255,214,120,.28);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:0 14px 36px rgba(0,0,0,.4)}
          html[data-theme="light"] .tet-story-menu{background:rgba(255,253,246,.94);border-color:rgba(168,85,32,.24)}
          .tet-story-wrap.open .tet-story-menu{display:flex}
          .tet-story-item{display:flex;align-items:center;gap:8px;padding:7.5px 10px;border-radius:11px;border:0;background:transparent;color:#f8ebd2;font-size:12.5px;line-height:1.25;text-align:left;cursor:pointer;transition:background .18s;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
          .tet-story-item span:last-child{overflow:hidden;text-overflow:ellipsis}
          html[data-theme="light"] .tet-story-item{color:#3f2a1d}
          .tet-story-item:hover{background:rgba(255,214,120,.16)}
          .tet-story-item.active{background:rgba(218,37,29,.28);color:#ffe082;font-weight:700}
          html[data-theme="light"] .tet-story-item.active{background:rgba(218,37,29,.12);color:#b91c1c}
          .tet-story-cap{position:absolute;left:50%;top:calc(62px + env(safe-area-inset-top));transform:translateX(-50%) translateZ(0);width:max-content;max-width:min(92vw,640px);padding:7px 12px;border-radius:20px;background:rgba(24,14,18,.72);border:1px solid rgba(255,214,120,.34);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#fff2cc;font-size:12.5px;line-height:1.36;z-index:24;display:flex;align-items:center;gap:10px;pointer-events:none;opacity:0;transition:opacity .38s ease;will-change:opacity,transform}
          html[data-theme="light"] .tet-story-cap{background:rgba(255,252,244,.9);color:#5a2214;border-color:rgba(168,85,32,.24)}
          .tet-story-cap.show{opacity:1;pointer-events:auto}
          .tet-story-nav{width:28px;height:28px;border-radius:999px;border:1px solid rgba(255,214,120,.34);background:rgba(255,214,120,.12);color:inherit;font-size:16px;line-height:1;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0}
          .tet-story-nav:hover{background:rgba(255,214,120,.26)}
          .tet-story-text{flex:1;text-align:center;min-width:0}
          .tet-st-title{font-weight:700;color:#ffe28a}
          html[data-theme="light"] .tet-st-title{color:#a82418}
          .tet-st-sep{opacity:.6;margin:0 5px}
          .tet-st-sub{opacity:.92}
          .tet-story-act{padding:5.5px 12px;border-radius:999px;border:0;background:linear-gradient(135deg,#da251d,#b91c1c);color:#ffe9a8;font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap;flex-shrink:0;box-shadow:0 3px 12px rgba(218,37,29,.35)}
          .tet-story-act:active{transform:scale(.96)}
          .tet-wish-toast{position:absolute;left:50%;top:calc(130px + env(safe-area-inset-top));transform:translateX(-50%);width:max-content;max-width:min(86vw,480px);padding:8px 16px;border-radius:18px;background:rgba(120,20,20,.74);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#ffe9a8;text-align:center;text-wrap:balance;pointer-events:none;opacity:0;transition:opacity .45s ease;z-index:25;font-family:"Plus Jakarta Sans",sans-serif;font-size:13px;line-height:1.4;border:1px solid rgba(255,214,120,.38);box-shadow:0 10px 28px rgba(0,0,0,.28)}
          @media (max-width:1024px){
            .tet-story-cap{max-width:min(90vw,540px);font-size:12px;padding:7px 12px;gap:8px}
            .tet-story-btn{font-size:12px;padding:7px 12px}
          }
          @media (max-width:600px){
            .tet-story-wrap{right:calc(12px + env(safe-area-inset-right));bottom:max(68px,calc(env(safe-area-inset-bottom,0px) + 58px));gap:7px}
            .tet-story-btn span.lbl{display:none}
            .tet-story-btn{width:38px;height:34px;padding:0;justify-content:center;font-size:15px}
            .tet-story-menu{width:min(228px,calc(100vw - 24px));max-height:43vh;padding:6px;border-radius:16px}
            .tet-story-item{padding:7px 9px;font-size:12px;gap:7px;line-height:1.3}
            .tet-story-cap{top:calc(52px + env(safe-area-inset-top));width:calc(100vw - 20px);max-width:380px;padding:8px 11px;border-radius:16px;gap:6px 8px;flex-wrap:wrap;justify-content:center;font-size:11.6px;line-height:1.36;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
            .tet-story-text{order:-1;flex-basis:100%;display:flex;flex-direction:column;gap:2px;text-wrap:balance}
            .tet-st-title{font-size:12.4px;letter-spacing:.1px;line-height:1.28}
            .tet-st-sep{display:none}
            .tet-st-sub{font-size:11.2px;line-height:1.38;opacity:.92}
            .tet-story-nav{width:27px;height:27px;font-size:15px}
            .tet-story-act{padding:5.5px 12px;font-size:11.2px;line-height:1.2}
            .tet-wish-toast{top:calc(146px + env(safe-area-inset-top));max-width:min(88vw,330px);padding:7.5px 13px;border-radius:15px;font-size:11.8px;line-height:1.38;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
          }
          @media (max-width:360px){
            .tet-story-cap{width:calc(100vw - 16px);padding:7px 9px}
            .tet-st-title{font-size:11.8px}
            .tet-st-sub{font-size:10.8px}
          }
        `;
        document.head.appendChild(styleEl);

        const wrap = document.createElement('div'); wrap.className = 'tet-story-wrap';
        const menu = document.createElement('div'); menu.className = 'tet-story-menu';
        const btn = document.createElement('button'); btn.className = 'tet-story-btn'; btn.type = 'button';

        const cap = document.createElement('div'); cap.className = 'tet-story-cap';
        const prevBtn = document.createElement('button'); prevBtn.className = 'tet-story-nav'; prevBtn.type = 'button'; prevBtn.textContent = '‹';
        const nextBtn = document.createElement('button'); nextBtn.className = 'tet-story-nav'; nextBtn.type = 'button'; nextBtn.textContent = '›';
        const textSpan = document.createElement('div'); textSpan.className = 'tet-story-text';
        const actBtn = document.createElement('button'); actBtn.className = 'tet-story-act'; actBtn.type = 'button';
        cap.append(prevBtn, textSpan, actBtn, nextBtn);

        let activeIdx = 0, capTimer = null;
        const buttons = [];
        const labelFor = () => (currentLang === 'en' ? 'Scenes' : (currentLang === 'zh-CN' ? '景点' : 'Góc cảnh'));

        function refreshLang() {
          btn.innerHTML = `<span>📖</span><span class="lbl">${labelFor()} · ${activeIdx + 1}/${STORY_CHAPTERS.length}</span>`;
          STORY_CHAPTERS.forEach((ch, idx) => {
            const pair = ch[currentLang] || ch.vi;
            buttons[idx].innerHTML = `<span>${ch.icon}</span><span>${idx + 1}. ${pair[0]}</span>`;
            buttons[idx].classList.toggle('active', idx === activeIdx);
          });
          const cur = STORY_CHAPTERS[activeIdx];
          const pair = cur[currentLang] || cur.vi;
          textSpan.textContent = '';
          const tEl = document.createElement('span'); tEl.className = 'tet-st-title';
          tEl.textContent = `${cur.icon} ${pair[0]}`;
          const sepEl = document.createElement('span'); sepEl.className = 'tet-st-sep';
          sepEl.textContent = '-';
          const sEl = document.createElement('span'); sEl.className = 'tet-st-sub';
          sEl.textContent = pair[1];
          textSpan.append(tEl, sepEl, sEl);
          actBtn.textContent = cur.act[currentLang] || cur.act.vi;
        }

        function performChapterAction(idx) {
          if (sfxOn) unlockAudio();
          if (idx === 0) {
            triggerCelebrationBurst();
            if (isDarkMode) spawnFireworkBurst(randRange(-18, 18), 46, -12, [0xffd76a, 0xfff0b8, 0xffb347], 70, 'kamuro');
          } else if (idx === 1) {
            zoneD.hearthBoost = 1.0;
            const list = WISHES[currentLang] || WISHES.vi;
            toast.textContent = list[Math.floor(rand() * list.length)];
            toast.style.opacity = '1'; clearTimeout(wishTimer); wishTimer = trackTimeout(() => { toast.style.opacity = '0'; }, 3600);
          } else if (idx === 2) {
            lampAge = 0;
            for (let i = 0; i < 3; i++) {
              const li = Math.floor(rand() * LOTUS_COUNT);
              lotusItems[li].x = HERO_BOAT_BASE_X - 3 + i * 2.4;
            }
            if (isDarkMode) pulseRiverFlash(0xffd27a, 0.78, HERO_BOAT_BASE_X);
            ring.position.set(HERO_BOAT_BASE_X, 0.45, riverZ(HERO_BOAT_BASE_X) - 3.45); fxAge = 0;
          } else if (idx === 3) {
            zoneD.swingBoost = 1.25; leap = 1.0;
            if (sfxOn) sfx('drum', DINH_X, 2, DINH_Z, 1.0);
          } else if (idx === 4) {
            zoneD.breezeBoost = 1.4;
            if (sfxOn) sfx('flute', RICE_X, 2, RICE_Z, 0.95);
          } else if (idx === 5) {
            zoneD.crackleBoost = 1.2;
            if (sfxOn) sfx('crackle', KITCHEN_X, 3, KITCHEN_Z, 0.95);
            sparks.material.color.setHex(0xffd24c);
            for (let i = 0; i < 240; i += 3) {
              sparkPos[i] = LANTERN_PAV_X; sparkPos[i + 1] = 4.2; sparkPos[i + 2] = LANTERN_PAV_Z;
              sparkVel[i] = randRange(-5, 5); sparkVel[i + 1] = randRange(2, 8); sparkVel[i + 2] = randRange(-5, 5);
            }
            ring.position.set(LANTERN_PAV_X, groundY(LANTERN_PAV_X, LANTERN_PAV_Z) + 0.3, LANTERN_PAV_Z); fxAge = 0; sparks.visible = true;
          } else if (idx === 6) {
            zoneD.bellSwing = 0.38;
            if (sfxOn) sfx('bell', BELL_X, 6, BELL_Z, 1.0);
            const list = WISHES[currentLang] || WISHES.vi;
            toast.textContent = list[Math.floor(rand() * list.length)];
            toast.style.opacity = '1'; clearTimeout(wishTimer); wishTimer = trackTimeout(() => { toast.style.opacity = '0'; }, 3600);
          } else if (idx === 7) {
            zoneD.zodiacBoost = 1.2;
            if (isDarkMode) spawnFireworkBurst(GOAT_X, 42, GOAT_Z - 6, [0xffd76a, 0xff3b6b, 0xfff5d6], 70, 'superHanabi');
            else triggerCelebrationBurst();
          } else if (idx === 8) {
            modernState.ledPulse = 1.6;
            if (isDarkMode) {
              modernState.rooftopPads.forEach((pad, pi) => {
                emitRooftopCascade(pad, pi % 2 === 0 ? [0xffd166, 0x38bdf8, 0xffffff] : [0xff5ea3, 0xffd25e, 0x3ef095]);
              });
              spawnFireworkBurst(CITY_X - 14, 96, CITY_Z - 24, [0x38bdf8, 0xffd166, 0xff5ea3], 72, 'superHanabi', 1.0);
              spawnFireworkBurst(CITY_X + 28, 72, CITY_Z - 26, [0x3ef095, 0xffd24c, 0xffffff], 68, 'kamuro', 0.94);
            } else {
              ring.position.set(CITY_X - 6.0, 0.35, CITY_Z); fxAge = 0;
            }
          } else if (idx === 9) {
            modernState.metroBoost = 1.5;
            modernState.ledPulse = 0.8;
            sparks.material.color.setHex(0x67e8f9);
            for (let i = 0; i < 180; i += 3) {
              sparkPos[i] = 89.5; sparkPos[i + 1] = 8.4; sparkPos[i + 2] = -7.2;
              sparkVel[i] = randRange(-6, 6); sparkVel[i + 1] = randRange(2, 7); sparkVel[i + 2] = randRange(-6, 6);
            }
            ring.position.set(86.0, 1.0, -10.5); fxAge = 0; sparks.visible = true;
          } else if (idx === 10) {
            mountainState.cableBoost = 1.8;
            if (isDarkMode) {
              spawnFireworkBurst(MTN_X, 74, MTN_Z - 24, [0xffd166, 0xfff5d6, 0xff5a5f], 72, 'superHanabi', 0.96);
            } else {
              ring.position.set(MTN_X, 49.0, MTN_Z - 24.0); fxAge = 0;
            }
          } else if (idx === 11) {
            mountainState.gongBoost = 1.8;
            if (sfxOn) sfx('bell', MTN_X + 32.0, 11, MTN_Z + 2.8, 1.0);
            sparks.material.color.setHex(0xff9f1c);
            for (let i = 0; i < 180; i += 3) {
              sparkPos[i] = MTN_X + 32.0; sparkPos[i + 1] = 10.6; sparkPos[i + 2] = MTN_Z + 2.8;
              sparkVel[i] = randRange(-5.5, 5.5); sparkVel[i + 1] = randRange(3, 9); sparkVel[i + 2] = randRange(-5.5, 5.5);
            }
            sparks.visible = true;
            if (isDarkMode) {
              spawnFireworkBurst(MTN_X + 32.0, 56, MTN_Z - 6.0, [0xff9f1c, 0xffd166, 0xff4d6d], 70, 'kamuro', 0.92);
            }
          } else if (idx === 12) {
            eastSeaState.beaconBoost = 1.9;
            sparks.material.color.setHex(0xffd166);
            for (let i = 0; i < 180; i += 3) {
              sparkPos[i] = EAST_SEA_X; sparkPos[i + 1] = 8.0; sparkPos[i + 2] = EAST_SEA_Z;
              sparkVel[i] = randRange(-6.0, 6.0); sparkVel[i + 1] = randRange(3, 9); sparkVel[i + 2] = randRange(-5.0, 5.0);
            }
            ring.position.set(EAST_SEA_X, 0.4, EAST_SEA_Z); fxAge = 0; sparks.visible = true;
            if (isDarkMode) {
              spawnFireworkBurst(HS_X, 34, HS_Z, [0xff3b5c, 0xffd166, 0xffffff], 68, 'superHanabi', 0.92);
              spawnFireworkBurst(TS_X, 38, TS_Z, [0xffd166, 0xff3b5c, 0xfff5d6], 70, 'kamuro', 0.94);
            }
          }
        }

        function goChapter(idx, playFx = true) {
          activeIdx = (idx + STORY_CHAPTERS.length) % STORY_CHAPTERS.length;
          const ch = STORY_CHAPTERS[activeIdx];
          cinematicActive = false; tributeShow.camOwning = false;
          thetaVel = 0; camShakePower = 0;
          storyCam.active = true; storyCam.holdChapter = activeIdx !== 0; storyCam.chapterIdx = activeIdx;
          storyCam.userOrbitedChapter = false; storyCam.holdT = 0;
          storyCam.t = 0; storyCam.dur = 2.4;
          storyCam.sTheta = camTheta;
          let dTh = ch.cam.th - (camTheta % (Math.PI * 2));
          if (dTh > Math.PI) dTh -= Math.PI * 2;
          if (dTh < -Math.PI) dTh += Math.PI * 2;
          storyCam.eTheta = camTheta + dTh;
          storyCam.baseTheta = storyCam.eTheta;
          storyCam.sPhi = camPhi; storyCam.ePhi = ch.cam.phi;
          storyCam.basePhi = ch.cam.phi;
          storyCam.sRad = camRadius; storyCam.eRad = computeChapterDist(ch.cam);
          storyCam.sTx = targetCenter.x; storyCam.eTx = ch.cam.tx;
          storyCam.sTy = targetCenter.y; storyCam.eTy = ch.cam.ty;
          storyCam.sTz = targetCenter.z; storyCam.eTz = ch.cam.tz;
          refreshLang();
          cap.classList.add('show');
          clearTimeout(capTimer);
          capTimer = trackTimeout(() => cap.classList.remove('show'), 10000);
          if (playFx && activeIdx > 0) performChapterAction(activeIdx);
          wrap.classList.remove('open');
        }

        STORY_CHAPTERS.forEach((_, idx) => {
          const item = document.createElement('button');
          item.type = 'button'; item.className = 'tet-story-item';
          item.addEventListener('click', (e) => { e.stopPropagation(); goChapter(idx, true); });
          buttons.push(item); menu.appendChild(item);
        });
        prevBtn.addEventListener('click', (e) => { e.stopPropagation(); goChapter(activeIdx - 1, true); });
        nextBtn.addEventListener('click', (e) => { e.stopPropagation(); goChapter(activeIdx + 1, true); });
        actBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          performChapterAction(activeIdx);
          clearTimeout(capTimer);
          capTimer = trackTimeout(() => cap.classList.remove('show'), 9000);
        });
        btn.addEventListener('click', (e) => { e.stopPropagation(); wrap.classList.toggle('open'); });

        addTrackedListener(document, 'click', (e) => {
          if (wrap.classList.contains('open') && !wrap.contains(e.target)) wrap.classList.remove('open');
        });
        addTrackedListener(window, 'keydown', (e) => {
          if (!wrap.classList.contains('show')) return;
          if (e.key === 'ArrowRight') goChapter(activeIdx + 1, true);
          else if (e.key === 'ArrowLeft') goChapter(activeIdx - 1, true);
        });

        wrap.appendChild(menu); wrap.appendChild(btn);
        container.appendChild(wrap); container.appendChild(cap);
        refreshLang();

        zoneD.setStoryVisible = (v) => { wrap.classList.toggle('show', !!v); };
        zoneD.closeStoryMenu = () => { wrap.classList.remove('open'); cap.classList.remove('show'); };
        zoneD.updateStoryLang = refreshLang;
        zoneD.setChapter = goChapter;
        zoneD.storyDispose = () => {
          clearTimeout(capTimer);
          try { styleEl.remove(); wrap.remove(); cap.remove(); } catch (_) {}
        };
      }

      // Build all Zone D modules!
      buildPagodaHill();
      buildDinhLangAndGames();
      buildRiceTerracesAndCountryside();
      buildTetKitchenAndFoodMarket();
      buildSouthBanyanWellAndGate();
      buildEastBridgeOrchardsAndLagoon();
      buildZodiacGoatAndFlock();
      buildModernMetropolis2027();
      buildMountainHighlands2027();
      buildEastSeaAndPride2027();
      buildCountrysideWildlifeAndWalkers();
      buildStoryTourUI();

      // Unified per-frame animation update for Zone D (ZERO allocations!)
      function updateZoneD(time, dt, windSway) {
        zoneD.breezeBoost = Math.max(0, (zoneD.breezeBoost || 0) - dt * 0.35);
        zoneD.crackleBoost = Math.max(0, (zoneD.crackleBoost || 0) - dt * 0.38);
        zoneD.hearthBoost = Math.max(0, (zoneD.hearthBoost || 0) - dt * 0.32);
        zoneD.zodiacBoost = Math.max(0, (zoneD.zodiacBoost || 0) - dt * 0.36);

        zoneD.riceUniforms.uTime.value = time;
        zoneD.riceUniforms.uWind.value = (0.72 + windSway * 0.55) * (1 + zoneD.breezeBoost * 1.35);
        zoneD.riceWaterUni.uTime.value = time;
        zoneD.riceWaterUni.uIsDark.value = isDarkMode ? 1.0 : 0.0;

        // Monumental Zodiac Goat 2027 (Đinh Mùi) & 5 grazing/prancing village goats!
        if (zoneD.zodiacGoatHead) {
          zoneD.zodiacGoatHead.rotation.x = Math.sin(time * 1.6) * 0.12 - zoneD.zodiacBoost * Math.abs(Math.sin(time * 7.5)) * 0.32;
          zoneD.zodiacGoatHead.rotation.y = Math.sin(time * 0.85) * 0.24;
        }
        if (zoneD.zodiacGoatTail) zoneD.zodiacGoatTail.rotation.z = Math.sin(time * (4.2 + zoneD.zodiacBoost * 7.0)) * 0.38;
        if (zoneD.zodiacGoatGlow) {
          const gm = isDarkMode ? (0.34 + Math.sin(time * 2.2) * 0.08 + zoneD.zodiacBoost * 0.35) : (zoneD.zodiacBoost * 0.32);
          zoneD.zodiacGoatGlow.visible = gm > 0.02;
          zoneD.zodiacGoatGlow.material.opacity = clamp(gm, 0, 0.85);
        }
        for (let i = 0; i < zoneD.flockGoats.length; i++) {
          const fg = zoneD.flockGoats[i];
          const a = time * (0.28 + (i % 3) * 0.08) + fg.phase;
          const gx = clamp(fg.bx + Math.cos(a) * fg.rad * 0.85, 18.6, 25.4);
          const gz = clamp(fg.bz + Math.sin(a * 0.8) * fg.rad * 0.55, 45.1, 48.9);
          fg.group.position.set(gx, groundY(gx, gz) + 0.04 + Math.max(0, Math.sin(time * 4.2 + fg.phase)) * (i >= 2 ? 0.14 : 0.03), gz);
          fg.group.rotation.y = Math.atan2(-Math.sin(a) * fg.rad * 0.85, Math.cos(a * 0.8) * fg.rad * 0.55 * 0.8);
          fg.headWrap.rotation.x = 0.22 + Math.sin(time * 1.9 + fg.phase) * 0.24;
          fg.tail.rotation.z = Math.sin(time * 6.5 + fg.phase) * 0.42;
        }

        // Pagoda wishing ribbons, Dinh flags & swaying bronze bell
        for (let i = 0; i < zoneD.wishRibbons.length; i++) {
          zoneD.wishRibbons[i].p.rotation.z = Math.sin(time * 2.2 + zoneD.wishRibbons[i].phase) * 0.22 * (0.6 + windSway * 0.55);
        }
        for (let i = 0; i < zoneD.dinhBanners.length; i++) {
          zoneD.dinhBanners[i].p.rotation.y = Math.sin(time * 1.9 + zoneD.dinhBanners[i].phase) * 0.24;
        }
        if (zoneD.pagodaBellPivot) {
          zoneD.bellSwing *= Math.pow(0.28, dt);
          zoneD.pagodaBellPivot.rotation.z = Math.sin(time * 3.8) * (0.025 + zoneD.bellSwing);
        }
        if (zoneD.pagodaSmoke) {
          const pt = (time * 0.28) % 1;
          zoneD.pagodaSmoke.position.set(Math.sin(time * 1.1) * 0.28 + pt * windSway * 0.85, 3.6 + pt * 2.4, 3.55);
          zoneD.pagodaSmoke.scale.setScalar(1.6 + pt * 1.8);
          zoneD.pagodaSmoke.material.opacity = (1 - pt) * 0.32;
        }

        // Folk Games: Bamboo Swing, Tug-of-War & Bamboo Pole Dance
        if (zoneD.swingPivot) {
          zoneD.swingBoost = Math.max(0, zoneD.swingBoost - dt * 0.28);
          zoneD.swingPivot.rotation.x = Math.sin(time * 1.95) * (0.42 + zoneD.swingBoost * 0.25);
        }
        if (zoneD.tugGroup && zoneD.tugRibbon) {
          const pull = Math.sin(time * 2.35) * 0.42;
          zoneD.tugRibbon.position.x = pull;
          for (let i = 0; i < zoneD.tugTeamA.length; i++) {
            zoneD.tugTeamA[i].group.rotation.z = 0.22 + pull * 0.16;
            zoneD.tugTeamB[i].group.rotation.z = -0.22 + pull * 0.16;
          }
        }
        if (zoneD.sapPoles.length) {
          const cl = Math.sin(time * 5.2);
          for (let i = 0; i < zoneD.sapPoles.length; i++) {
            const sp = zoneD.sapPoles[i];
            sp.m.position.z = sp.baseZ + (i % 2 === 0 ? 0.16 : -0.16) * (0.5 + 0.5 * cl);
          }
          for (let i = 0; i < zoneD.sapDancers.length; i++) {
            const dn = zoneD.sapDancers[i];
            dn.p.group.position.y = 0.08 + Math.max(0, Math.sin(time * 5.2 + dn.phase)) * 0.46;
            dn.p.group.rotation.y = Math.sin(time * 1.3 + dn.phase) * 0.35;
          }
        }

        // Bamboo Waterwheel turning continuously & sparkling water drop arc!
        if (zoneD.waterWheel) {
          zoneD.waterWheel.rotation.z -= 0.72 * dt;
          const pos = zoneD.wheelDropPos;
          for (let i = 0; i < 32; i++) {
            const t = ((time * 1.15 + i / 32) % 1);
            const ang = (i / 32) * Math.PI * 1.1 - 0.1;
            pos[i * 3] = Math.cos(ang) * 2.55 - t * 0.8;
            pos[i * 3 + 1] = Math.sin(ang) * 2.55 - t * t * 3.8;
            pos[i * 3 + 2] = ((i % 3) - 1) * 0.22;
          }
          zoneD.wheelDrops.attributes.position.needsUpdate = true;
        }
        if (zoneD.buffaloTail) zoneD.buffaloTail.rotation.z = Math.sin(time * 3.2) * 0.42;
        if (zoneD.buffaloHead) zoneD.buffaloHead.rotation.x = 0.12 + Math.sin(time * 1.1) * 0.14;
        if (zoneD.fluteBoy) zoneD.fluteBoy.group.rotation.x = Math.sin(time * 1.8) * 0.06;
        if (zoneD.scarecrowArms) zoneD.scarecrowArms.rotation.x = Math.sin(time * 1.4) * 0.08 * (windSway + zoneD.breezeBoost * 0.9);

        // Rotating Đèn Kéo Quân shadow carousel drum + Boiling Kitchen Steam & Fire + Firecrackers!
        if (zoneD.denKeoQuanDrum) zoneD.denKeoQuanDrum.rotation.y += (0.46 + zoneD.crackleBoost * 1.65) * dt;
        const hbm = 1 + zoneD.hearthBoost * 0.75;
        for (let i = 0; i < zoneD.kitchenFireCores.length; i++) {
          const fc = zoneD.kitchenFireCores[i];
          const s = (0.82 + Math.sin(time * 15.0 + i * 2.1) * 0.22) * hbm;
          fc.scale.set(s, (0.9 + Math.cos(time * 18.0 + i) * 0.25) * hbm, s);
        }
        for (let i = 0; i < zoneD.kitchenWrappers.length; i++) {
          const kw = zoneD.kitchenWrappers[i];
          kw.p.armR.rotation.x = -0.9 + Math.sin(time * 3.2 + kw.phase) * 0.2;
          kw.p.armL.rotation.x = -0.9 - Math.sin(time * 3.2 + kw.phase) * 0.15;
        }
        if (zoneD.kitchenSteamMesh && isBuilding && buildTime > 17.8) {
          for (let i = 0; i < zoneD.kitchenSteamPuffs.length; i++) {
            const sp = zoneD.kitchenSteamPuffs[i], t = (sp.phase + time * (0.36 + zoneD.hearthBoost * 0.26)) % 1;
            tmpDummy.position.set((sp.potIdx === 0 ? 1.4 : 3.2) + Math.sin(time + i) * 0.24, 1.55 + t * (3.2 + zoneD.hearthBoost * 1.8), 0.6);
            tmpDummy.scale.setScalar((0.5 + t * (1.05 + zoneD.hearthBoost * 0.5)) * (1 - t * 0.5));
            tmpDummy.updateMatrix(); zoneD.kitchenSteamMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          zoneD.kitchenSteamMesh.instanceMatrix.needsUpdate = true;
        }
        for (let i = 0; i < zoneD.firecrackerTips.length; i++) {
          const ft = zoneD.firecrackerTips[i];
          ft.m.scale.setScalar((0.85 + Math.abs(Math.sin(time * 18.0 + ft.phase)) * 0.65) * (1 + zoneD.crackleBoost * 1.25));
        }

        // Well winch, Tea elders, Mother Hen & Chicks
        if (zoneD.wellWinch) zoneD.wellWinch.rotation.x = Math.sin(time * 0.85) * 0.35;
        if (zoneD.motherHen) {
          zoneD.motherHen.rotation.x = Math.max(0, Math.sin(time * 4.2)) * 0.32;
          for (let i = 0; i < zoneD.chicks.length; i++) {
            const c = zoneD.chicks[i], a = c.ang + time * 0.45;
            c.m.position.x = zoneD.motherHen.position.x + Math.cos(a) * c.rad;
            c.m.position.z = zoneD.motherHen.position.z + Math.sin(a) * c.rad;
            c.m.position.y = groundY(c.m.position.x, c.m.position.z) + 0.12 + Math.abs(Math.sin(time * 8.5 + c.phase)) * 0.08;
          }
        }
        for (let i = 0; i < zoneD.teaElders.length; i++) {
          const te = zoneD.teaElders[i];
          te.p.armR.rotation.x = -0.78 + Math.sin(time * 1.8 + te.phase) * 0.18;
        }

        // Dragonflies darting over Lotus Lagoon + Ducks swimming + Egrets soaring (Day)
        for (let i = 0; i < zoneD.dragonflies.length; i++) {
          const d = zoneD.dragonflies[i]; d.ang += d.spd * dt;
          d.g.position.set(LAGOON_X + Math.cos(d.ang) * d.rad * 1.25, 1.45 + Math.sin(time * 3.4 + d.phase) * 0.35, LAGOON_Z + Math.sin(d.ang * 1.4) * d.rad * 0.82);
          d.g.rotation.y = -d.ang;
          d.w.rotation.z = Math.sin(time * 36.0 + d.phase) * 0.38;
        }
        for (let i = 0; i < zoneD.ducks.length; i++) {
          const dk = zoneD.ducks[i]; dk.ang += dk.spd * dt;
          const dx = 27.5 + Math.cos(dk.ang) * 4.2, dz = riverZ(dx) + Math.sin(dk.ang) * 1.65;
          dk.g.position.set(dx, 0.04 + Math.sin(time * 3.0 + i) * 0.03, dz);
          dk.g.rotation.y = -dk.ang;
        }
        const showEgrets = !isDarkMode && isBuilding && buildTime >= 18.2;
        for (let i = 0; i < zoneD.egrets.length; i++) {
          const eg = zoneD.egrets[i]; eg.g.visible = showEgrets;
          if (showEgrets) {
            const leadA = time * 0.14;
            const a = leadA - eg.row * 0.06;
            const r = 60.0 + eg.side * eg.row * 2.8;
            eg.g.position.set(Math.cos(a) * r, 36.0 + eg.row * 0.6 + Math.sin(time * 1.1 + eg.phase) * 1.2, Math.sin(a) * r);
            eg.g.rotation.y = -a + Math.PI / 2;
            const fl = Math.sin(time * 5.6 + eg.phase) * 0.55;
            eg.wL.rotation.z = fl; eg.wR.rotation.z = -fl;
          }
        }

        // Occasional Shooting Stars & Countryside Fireflies (Night Mode!)
        if (isDarkMode) {
          zoneD.shootTimer -= dt;
          if (zoneD.shootTimer <= 0) {
            zoneD.shootTimer = randRange(7.5, 13.5);
            const ss = zoneD.shootStars.find((s) => !s.active);
            if (ss) {
              ss.active = true; ss.t = 0; ss.ln.visible = true;
              ss.ln.position.set(randRange(-75, 10), randRange(65, 92), randRange(-95, -55));
            }
          }
          for (let i = 0; i < zoneD.shootStars.length; i++) {
            const ss = zoneD.shootStars[i]; if (!ss.active) continue;
            ss.t += dt;
            if (ss.t >= ss.dur) { ss.active = false; ss.ln.visible = false; continue; }
            ss.ln.position.x += ss.vx * dt; ss.ln.position.y += ss.vy * dt; ss.ln.position.z += ss.vz * dt;
            ss.mat.opacity = Math.sin((ss.t / ss.dur) * Math.PI) * 0.85;
          }
          if (zoneD.countryFireflyMesh && isBuilding && buildTime > 18.6) {
            zoneD.countryFireflyMesh.visible = true;
            for (let i = 0; i < zoneD.countryFireflies.length; i++) {
              const ff = zoneD.countryFireflies[i];
              const tw = 0.55 + 0.55 * Math.sin(time * ff.spd + ff.phase);
              tmpDummy.position.set(ff.x + Math.sin(time * 0.7 + ff.phase) * 1.1, ff.y + Math.sin(time * 1.3 + ff.phase) * 0.5, ff.z + Math.cos(time * 0.6 + ff.phase) * 1.0);
              tmpDummy.rotation.set(0, 0, 0); tmpDummy.scale.setScalar(tw);
              tmpDummy.updateMatrix(); zoneD.countryFireflyMesh.setMatrixAt(i, tmpDummy.matrix);
            }
            zoneD.countryFireflyMesh.instanceMatrix.needsUpdate = true;
          }
        } else {
          if (zoneD.countryFireflyMesh) zoneD.countryFireflyMesh.visible = false;
          for (let i = 0; i < zoneD.shootStars.length; i++) zoneD.shootStars[i].ln.visible = false;
        }

        // 18 Extra Closed-Loop Villagers linking all Zone D landmarks!
        if (isBuilding && buildTime > 18.2) {
          for (let i = 0; i < zoneD.extraWalkers.length; i++) {
            const wk = zoneD.extraWalkers[i];
            wk.t = (wk.t + (1.15 / wk.len) * dt) % 1;
            const px0 = wk.group.position.x, pz0 = wk.group.position.z;
            wk.curve.getPointAt(wk.t, wk.pos);
            const wx = wk.pos.x, wz = wk.pos.z;
            wk.group.position.set(wx, getWalkableY(wx, wz) + Math.abs(Math.sin(time * 4.8 + wk.phase)) * 0.05, wz);
            if (dt > 0) wk.group.rotation.y = Math.atan2(wx - px0, wz - pz0);
            const sw = Math.sin(time * 4.8 + wk.phase) * 0.4;
            wk.legL.rotation.x = sw; wk.legR.rotation.x = -sw;
            wk.armL.rotation.x = -sw * 0.52; wk.armR.rotation.x = sw * 0.52;
          }
        }

        updateModernCity(time, dt);
        updateMountainHighlands(time, dt);
        updateEastSeaAndPride(time, dt);
      }

      // =========================================================================
      // 12. THEME, CAMERA FRAMING & ORBIT CONTROLS
      // =========================================================================
      function applyTheme(dark) {
        isDarkMode = !!dark;
        riverUniforms.uIsDark.value = isDarkMode ? 1.0 : 0.0;
        vnFlagUniforms.uIsDark.value = isDarkMode ? 1.0 : 0.0;
        cosmicDustUni.uIsDark.value = isDarkMode ? 1.0 : 0.0;
        const targetBlend = isDarkMode ? THREE.AdditiveBlending : THREE.NormalBlending;
        if (cosmicDustMat.blending !== targetBlend) { cosmicDustMat.blending = targetBlend; cosmicDustMat.needsUpdate = true; }
        maiFlowerMat.color.setHex(isDarkMode ? 0xf5e2a4 : 0xffffff);
        daoFlowerMat.color.setHex(isDarkMode ? 0xf8cfdc : 0xffffff);
        if (maiBlossomMesh && maiBlossomMesh.material) maiBlossomMesh.material.color.setHex(isDarkMode ? 0xf5e2a4 : 0xffffff);
        if (daoBlossomMesh && daoBlossomMesh.material) daoBlossomMesh.material.color.setHex(isDarkMode ? 0xf8cfdc : 0xffffff);
        willowCurtainMat.color.setHex(isDarkMode ? 0x6b946e : 0xcce6c2);
        bLeafMat.color.setHex(isDarkMode ? 0x6e9870 : 0xd0e6c7);
        for (let i = 0; i < shopWinMats.length; i++) shopWinMats[i].color.setHex(isDarkMode ? 0xffcb6b : 0x3b2a1e);
        for (let i = 0; i < houseGlowMats.length; i++) houseGlowMats[i].color.setHex(isDarkMode ? 0xffc864 : 0x4b3120);
        for (let i = 0; i < lanternHalos.length; i++) lanternHalos[i].visible = isDarkMode && isBuilding && buildTime > 15.5;
        for (let i = 0; i < zoneD.nightHalos.length; i++) zoneD.nightHalos[i].visible = isDarkMode && isBuilding && buildTime > 15.5;
        for (let i = 0; i < zoneD.nightEmissiveMats.length; i++) {
          const [m, dHex, lHex] = zoneD.nightEmissiveMats[i];
          m.color.setHex(isDarkMode ? dHex : lHex);
        }

        if (isDarkMode) {
          hemiLight.color.setHex(0x6b7fd7); hemiLight.groundColor.setHex(0x1e2038); hemiLight.intensity = 0.78;
          sunLight.color.setHex(0xffe0a3); sunLight.intensity = 0.58;
          plazaLight.intensity = 1.75; hearthLight.intensity = 1.95; riverLight.intensity = 1.55;
          daySkyGroup.visible = false; nightSkyGroup.visible = true;
          lotusMesh.visible = lotusFlameMesh.visible = isBuilding && buildTime >= 18.8;
          fairyMesh.visible = isBuilding && buildTime >= 17.6;
          skyLanternMesh.visible = skyLanternFlameMesh.visible = isBuilding && buildTime >= 19.2;
          for (let i = 0; i < swallows.length; i++) swallows[i].group.visible = false;
        } else {
          hemiLight.color.setHex(0xdff0ff); hemiLight.groundColor.setHex(0x6f8e56); hemiLight.intensity = 0.96;
          sunLight.color.setHex(0xfff1d2); sunLight.intensity = 1.42;
          plazaLight.intensity = 0; hearthLight.intensity = 0.35; riverLight.intensity = 0;
          daySkyGroup.visible = true; nightSkyGroup.visible = false;
          lotusMesh.visible = lotusFlameMesh.visible = false;
          fairyMesh.visible = false;
          skyLanternMesh.visible = skyLanternFlameMesh.visible = false;
          for (let i = 0; i < childSparklers.length; i++) { childSparklers[i].glow.visible = childSparklers[i].core.visible = false; }
          for (let i = 0; i < swallows.length; i++) swallows[i].group.visible = isBuilding && buildTime >= 18.2;
          if (!tributeShow.active && !midnightShow.active) {
            openingShow.active = false;
            chainEvents.length = 0; megaChainTimer = 0;
            textSky.clear(); shapeSky.clear(); clearShellPool();
            skyFlashPool.forEach((f) => { f.age = 9; f.sp.visible = false; });
            rockets.forEach((r) => { r.done = null; r.t = 1; r.pauseLeft = 0; r.isHero = false; r.s.visible = false; });
            mortars.forEach((m) => { m.age = 9; m.flash.visible = m.smoke.visible = false; });
            cityMortars.forEach((m) => { m.age = 9; m.flash.visible = m.smoke.visible = false; });
            if (typeof mountainMortars !== 'undefined') mountainMortars.forEach((m) => { m.age = 9; m.flash.visible = m.smoke.visible = false; });
            if (typeof eastSeaMortars !== 'undefined') eastSeaMortars.forEach((m) => { m.age = 9; m.flash.visible = m.smoke.visible = false; });
            cityHeroMortar.age = 9; cityHeroMortar.flash.visible = cityHeroMortar.smoke.visible = false;
            centerHeroMortar.age = 9; centerHeroMortar.flash.visible = centerHeroMortar.smoke.visible = false;
            titanLiftTimer = 0;
          }
        }
        if (renderer.shadowMap.enabled && allAsmSettled) renderer.shadowMap.needsUpdate = true;
      }

      const targetCenter = new THREE.Vector3(WORLD_CX, 17.5, WORLD_CZ);
      function getOptimalCamRadius() {
        const w = Math.max(1, container.clientWidth), h = Math.max(1, container.clientHeight);
        const aspect = w / h;
        const tanV = Math.tan((FOV_DEG * 0.5) * (Math.PI / 180));
        const tanH = tanV * aspect;
        const halfHeight = aspect < 0.85 ? 120.0 : 108.0;
        const halfWidth = aspect < 0.85 ? 192.0 : 188.0;
        return clamp(Math.max(halfHeight / tanV, halfWidth / tanH), 48, 1600);
      }
      let camTheta = 0.22, camPhi = 1.04, targetPhi = 1.04;
      let baseFitRadius = getOptimalCamRadius();
      let camRadius = baseFitRadius, targetRadius = baseFitRadius;
      let thetaVel = 0, camShakePower = 0, cinematicActive = false;

      const pyroPixelScaleUni = { value: Math.max(460, (container.clientHeight || 720) * (renderer.getPixelRatio ? renderer.getPixelRatio() : 1) * 1.38) };
      function syncPyroScale() {
        const pScale = Math.max(460, (container.clientHeight || 720) * (renderer.getPixelRatio ? renderer.getPixelRatio() : 1) * 1.38);
        pyroPixelScaleUni.value = pScale;
        cosmicDustUni.uPixelScale.value = pScale * 0.72;
      }

      const activePointers = new Map();
      let isDragging = false, lastX = 0, lastY = 0, lastPinchDist = 0, lastTapTime = 0, hintDismissed = false;

      function syncViewportSize() {
        const w = Math.max(1, container.clientWidth), h = Math.max(1, container.clientHeight);
        camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h);
        const newFit = getOptimalCamRadius();
        const zr = targetRadius / Math.max(1, baseFitRadius);
        baseFitRadius = newFit;
        if (storyCam.holdChapter && typeof storyCam.chapterIdx === 'number' && STORY_CHAPTERS[storyCam.chapterIdx]) {
          const chDist = computeChapterDist(STORY_CHAPTERS[storyCam.chapterIdx].cam);
          targetRadius = chDist;
          if (storyCam.active) storyCam.eRad = chDist;
          else if (!isDragging) camRadius = chDist;
        } else {
          targetRadius = clamp(baseFitRadius * zr, 18, 1600);
          if (!isDragging && !cinematicActive && !storyCam.active) camRadius = targetRadius;
        }
        syncPyroScale();
      }
      syncViewportSize(); camRadius = targetRadius;
      addTrackedListener(window, 'resize', syncViewportSize);
      addTrackedListener(window, 'orientationchange', () => trackTimeout(syncViewportSize, 120));
      function dismissHint() { if (!hintDismissed) { hintDismissed = true; uiPatch({ dismissHint: true }); } }
      function triggerCelebrationBurst() {
        if (isDarkMode) {
          if (megaChainTimer <= 0 && !openingShow.active && !tributeShow.active && !midnightShow.active) {
            launchHeroMegaChain(WORLD_CX, 64, -22, null, false);
          } else {
            const st = ['superHanabi', 'kamuro', 'shiniri', 'senrin', 'colorShift'][Math.floor(rand() * 5)];
            spawnFireworkBurst(randRange(-38, 194), randRange(46, 76), randRange(-24, 16), FINALE_PALETTES[Math.floor(rand() * FINALE_PALETTES.length)], 68, st, 0.92);
            triggerFlash(0.18, 130);
          }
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
        if (midnightShow.active && midnightShow.t >= 5.5) midnightShow.camOwning = false;
        storyCam.active = false;
        if (storyCam.holdChapter) storyCam.userOrbitedChapter = true;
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
          if (lastPinchDist > 0) {
            targetRadius = clamp(targetRadius - (d - lastPinchDist) * 0.42, 18, 1200);
            if (storyCam.holdChapter && targetRadius > baseFitRadius * 0.78) { storyCam.holdChapter = false; storyCam.userOrbitedChapter = false; }
          }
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
        vi: ['Chúc năm mới bình an, sức khỏe.', 'Năm mới nhiều niềm vui và may mắn nhé.', 'Chúc công việc thuận lợi, hanh thông.', 'Cả nhà mạnh khỏe, sum vầy là vui nhất.', 'Chúc một năm nhẹ nhàng và suôn sẻ.', 'Năm mới phát tài, phát lộc.'],
        en: ['Wishing you a peaceful, healthy new year.', 'May this year bring lots of good luck and joy.', 'Smooth work and great progress ahead.', 'Good health and happy moments with family.', 'Wishing you an easy, bright year.', 'Prosperity and happiness in 2027.'],
        'zh-CN': ['祝新的一年平安健康。', '新年快乐，万事顺意。', '祝工作顺利，步步高升。', '阖家健康团圆。', '祝一年轻松顺遂。', '2027 新春大吉，财源广进。']
      };
      const toast = document.createElement('div');
      toast.className = 'tet-wish-toast';
      container.appendChild(toast);

      const spots = [
        ['tree', MAI_X, 8, MAI_Z, 5], ['tree', DAO_X, 6, DAO_Z, 4],
        ['boat', HERO_BOAT_BASE_X, 1.8, riverZ(HERO_BOAT_BASE_X) - 3.45, 6.0],
        ['goat', GOAT_X, 3.2, GOAT_Z, 3.8],
        ['lion', LION_X, 2, LION_Z, 2.8], ['pond', POND_X, 0.5, POND_Z, 3.8],
        ['hearth', HOUSE_X - 4.5, 1, HOUSE_Z + 6, 2.4],
        ['pagoda', BELL_X, 4.0, BELL_Z, 5.4],
        ['swing', SWING_X, 3.5, SWING_Z, 4.2],
        ['den', LANTERN_PAV_X, 4.0, LANTERN_PAV_Z, 3.8]
      ].map(([kind, x, y, z, r]) => ({ kind, s: new THREE.Sphere(new THREE.Vector3(x, y, z), r) }));
      const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
      const boatSpot = spots.find((sp) => sp.kind === 'boat');
      function pick(e) {
        if (!hasStarted || buildTime < 13.4) return null;
        const b = renderer.domElement.getBoundingClientRect();
        ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
        ray.setFromCamera(ndc, camera);
        if (heroBoat && heroBoat.visible) {
          const bh = ray.intersectObject(heroBoat, true);
          if (bh.length > 0 && boatSpot) return boatSpot;
        }
        let best = null, near = Infinity;
        for (const sp of spots) if (ray.ray.intersectSphere(sp.s, hit)) { const d = hit.distanceTo(ray.ray.origin); if (d < near) { near = d; best = sp; } }
        return best;
      }
      let wishTimer = 0, tapTimer = 0, downX = 0, downY = 0, downAt = 0;
      let pondBoost = 0;
      function touch(sp) {
        const c = sp.s.center;
        if (sp.kind === 'boat' && buildTime >= BUILD_DONE_AT && !tributeShow.active) {
          lampAge = 0;
          startSecretTribute(false);
          return;
        }
        sparks.material.color.setHex({ tree: 0xffe14d, boat: 0xffd180, goat: 0xffd85e, lion: 0xffc400, pond: 0x9fe8ff, hearth: 0xff7a1a, pagoda: 0xffdf7a, swing: 0xff9ec2, den: 0xffc44d }[sp.kind] || 0xffe14d);
        for (let i = 0; i < 240; i += 3) {
          sparkPos[i] = c.x; sparkPos[i + 1] = c.y; sparkPos[i + 2] = c.z;
          sparkVel[i] = randRange(-4, 4); sparkVel[i + 1] = randRange(1, 7); sparkVel[i + 2] = randRange(-4, 4);
        }
        ring.position.set(c.x, Math.max(0.4, groundY(c.x, c.z) + 0.25), c.z); fxAge = 0; sparks.visible = true;
        if (sp.kind === 'boat') lampAge = 0;
        if (sp.kind === 'goat') zoneD.zodiacBoost = 1.25;
        if (sp.kind === 'lion') { leap = 0.92; if (sfxOn) sfx('drum', c.x, c.y, c.z); }
        if (sp.kind === 'pond') pondBoost = 1.0;
        if (sp.kind === 'swing') zoneD.swingBoost = 1.0;
        if (sp.kind === 'pagoda') {
          zoneD.bellSwing = 0.34;
          if (sfxOn) sfx('bell', c.x, c.y, c.z, 1.0);
        }
        if (sp.kind !== 'tree' && sp.kind !== 'pagoda' && sp.kind !== 'goat') return;
        const list = WISHES[currentLang] || WISHES.vi;
        toast.textContent = list[Math.floor(rand() * list.length)];
        toast.style.opacity = '1';
        clearTimeout(wishTimer); wishTimer = trackTimeout(() => { toast.style.opacity = '0'; }, 3800);
      }
      addTrackedListener(renderer.domElement, 'pointerdown', (e) => { downX = e.clientX; downY = e.clientY; downAt = performance.now(); });
      function onTap(e) {
        clearTimeout(tapTimer);
        if (performance.now() - downAt > 600 || Math.hypot(e.clientX - downX, e.clientY - downY) > 14) return;
        const sp = pick(e);
        if (sp) tapTimer = trackTimeout(() => touch(sp), 240);
      }
      addTrackedListener(renderer.domElement, 'pointermove', (e) => { if (e.pointerType === 'mouse' && !e.buttons) renderer.domElement.style.cursor = pick(e) ? 'pointer' : ''; });

      let lastFade = -1;
      function extrasUpdate(time, dt) {
        const fade = isBuilding ? clamp((buildTime - 13.2) / 1.6, 0, 1) : 0;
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
      scene.traverse((o) => { if (o.getWorldPosition(farPos).length() > 380) noFog(o); });

      const mist = Array.from({ length: 14 }, (_, i) => {
        const sp = makeTrackedGlowSprite(0xe8f4ff, 18, 0.14);
        sp.material.blending = THREE.NormalBlending;
        return put(sp, Math.cos(i * 0.45) * (18 + i % 3 * 9), -18 - i % 4 * 3, Math.sin(i * 0.45) * (18 + i % 3 * 9));
      });
      const lamps = [0, 1].map((i) => put(makeTrackedGlowSprite(i ? 0xffd36b : 0xff8fc0, 1.35, 0.92), 0, -50, 0));
      let lampAge = 99, leap = 0;

      function lateFx(time, dt) {
        const wind = 0.6 + 0.4 * Math.sin(time * 0.7) * Math.sin(time * 0.23);
        neuGroup.rotation.z = -wind * 0.018 * (1 + (zoneD.breezeBoost || 0) * 1.45);
        scene.fog.color.setHex(isDarkMode ? 0x101531 : 0xcfe0ee);
        scene.fog.density = camera.aspect < 0.85 ? 0.00016 : 0.00028;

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

      // ===== Realistic Low-Lag Outdoor Hanabi Web Audio API Foley Engine =====
      let ac = null, masterGain = null, compNode = null, reverbNode = null, wetGain = null;
      let pinkBuf = null, brownBuf = null, crackleBuf = null, softCurve = null, sfxOn = false, twTick = -1;
      let lastBoomAt = 0, lastLaunchAt = 0, lastCrackleAt = 0;

      function makeSoftClipCurve() {
        const samples = 1024, curve = new Float32Array(samples);
        for (let i = 0; i < samples; i++) {
          const x = (i * 2) / samples - 1;
          curve[i] = Math.tanh(x * 1.85);
        }
        return curve;
      }
      function makeOutdoorReverbIR(ctxAudio) {
        // Authentic 2.85s open river-valley night-sky impulse response with warm distant early reflections!
        const dur = 2.85, len = Math.floor(ctxAudio.sampleRate * dur);
        const ir = ctxAudio.createBuffer(2, len, ctxAudio.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
          const d = ir.getChannelData(ch);
          let lp = 0, lp2 = 0;
          for (let i = 0; i < len; i++) {
            const t = i / len;
            const sec = i / ctxAudio.sampleRate;
            const env = Math.pow(1 - t, 3.1) * (1 - Math.exp(-t * 95));
            const raw = (Math.random() * 2 - 1) * env;
            lp = lp * 0.80 + raw * 0.20;
            lp2 = lp2 * 0.90 + lp * 0.10;
            let val = lp * 0.62 + lp2 * 0.34;
            // Subtle distant hills / water reflection bumps
            if (Math.abs(sec - (0.34 + ch * 0.05)) < 0.018) val += raw * 0.42;
            if (Math.abs(sec - (0.72 + (1 - ch) * 0.06)) < 0.025) val += lp * 0.28;
            d[i] = val;
          }
        }
        return ir;
      }
      function makeCrackleClusterBuffer(ctxAudio) {
        const dur = 2.1, len = Math.floor(ctxAudio.sampleRate * dur);
        const buf = ctxAudio.createBuffer(1, len, ctxAudio.sampleRate);
        const d = buf.getChannelData(0);
        const popCount = 34;
        for (let p = 0; p < popCount; p++) {
          const start = Math.floor((0.04 + Math.pow(Math.random(), 0.78) * 1.92) * ctxAudio.sampleRate);
          const popLen = Math.floor((0.005 + Math.random() * 0.019) * ctxAudio.sampleRate);
          const amp = 0.20 + Math.random() * 0.62;
          for (let j = 0; j < popLen && start + j < len; j++) {
            const u = j / popLen;
            d[start + j] += (Math.random() * 2 - 1) * Math.exp(-u * 11.0) * amp;
          }
        }
        return buf;
      }
      function unlockAudio() {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C || disposed) return;
        if (!ac) {
          try {
            // Reuse shared AudioContext attached to bgMusic so switching scenes never breaks Web Audio bridging!
            if (bgMusic && bgMusic.__tmBridge && bgMusic.__tmBridge.ac && bgMusic.__tmBridge.ac.state !== 'closed') {
              ac = bgMusic.__tmBridge.ac;
            } else {
              ac = new C();
            }
            if (bgMusic && !bgMusic.__tmBridge && typeof ac.createMediaElementSource === 'function') {
              try {
                const src = ac.createMediaElementSource(bgMusic);
                const mg = ac.createGain();
                mg.gain.value = 0.0;
                src.connect(mg);
                mg.connect(ac.destination);
                bgMusic.volume = 1.0;
                bgMusic.__tmBridge = { ac, src, mg };
              } catch (_) {}
            }
            compNode = ac.createDynamicsCompressor();
            compNode.threshold.value = -13; compNode.knee.value = 16; compNode.ratio.value = 6;
            compNode.attack.value = 0.004; compNode.release.value = 0.18;
            masterGain = ac.createGain(); masterGain.gain.value = 0.88;
            reverbNode = ac.createConvolver(); reverbNode.buffer = makeOutdoorReverbIR(ac);
            wetGain = ac.createGain(); wetGain.gain.value = 0.42;
            masterGain.connect(compNode);
            masterGain.connect(reverbNode); reverbNode.connect(wetGain); wetGain.connect(compNode);
            compNode.connect(ac.destination);
            softCurve = makeSoftClipCurve();

            const nLen = Math.floor(ac.sampleRate * 2.5);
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
              last = (last + 0.034 * w) / 1.034;
              bd[i] = clamp(last * 3.8, -1, 1);
            }
            crackleBuf = makeCrackleClusterBuffer(ac);
          } catch (_) { ac = null; return; }
        }
        if (ac.state === 'suspended') ac.resume().catch(() => {});
        applyMusicGain();
      }
      function routeNode(node, pan, vol, at, dur, src, sendRev = true) {
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), at + 0.008);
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
        if (kind === 'bell') {
          const partials = [
            [146.8, 0.22, 5.0], [293.6, 0.14, 3.9], [440.0, 0.08, 3.1],
            [554.4, 0.05, 2.5], [880.0, 0.024, 1.8]
          ];
          partials.forEach(([freq, gainVal, dur]) => {
            const osc = ac.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.996, now + dur);
            routeNode(osc, pan, gainVal * power, now, dur, osc, true);
          });
          return;
        }
        if (kind === 'flute') {
          const notes = [587.3, 659.3, 784.0, 880.0, 784.0, 659.3, 587.3];
          notes.forEach((f, idx) => {
            const st = now + idx * 0.23;
            const dur = idx === notes.length - 1 ? 0.68 : 0.26;
            const osc = ac.createOscillator(), flt = ac.createBiquadFilter();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(f * 0.985, st);
            osc.frequency.linearRampToValueAtTime(f, st + 0.045);
            flt.type = 'lowpass'; flt.frequency.value = f * 2.4;
            osc.connect(flt);
            routeNode(flt, pan, 0.095 * power, st, dur, osc, true);
          });
          return;
        }
        if (kind === 'crackle') {
          if (!crackleBuf || now - lastCrackleAt < 0.075) return;
          lastCrackleAt = now;
          const src = ac.createBufferSource(), flt = ac.createBiquadFilter();
          src.buffer = crackleBuf;
          flt.type = 'bandpass'; flt.frequency.value = 2150; flt.Q.value = 0.7;
          src.connect(flt);
          routeNode(flt, pan, 0.22 * power, now, 1.55, src, true);
          return;
        }
        if (kind === 'heroWhoosh') {
          // Deep steel-tube cannon THOOMP + soaring pressurized air roar (NO cartoon whistle!)
          const thoomp = ac.createOscillator(), kf = ac.createBiquadFilter(), ws = ac.createWaveShaper();
          thoomp.type = 'triangle';
          thoomp.frequency.setValueAtTime(104, now); thoomp.frequency.exponentialRampToValueAtTime(28, now + 0.28);
          kf.type = 'lowpass'; kf.frequency.value = 210;
          ws.curve = softCurve;
          thoomp.connect(kf); kf.connect(ws); routeNode(ws, pan, 0.44 * power, now, 0.34, thoomp, true);
          // Mortar air puff
          const puff = ac.createBufferSource(), pf = ac.createBiquadFilter();
          puff.buffer = brownBuf; pf.type = 'lowpass'; pf.frequency.setValueAtTime(520, now); pf.frequency.exponentialRampToValueAtTime(140, now + 0.26);
          puff.connect(pf); routeNode(pf, pan, 0.24 * power, now, 0.28, puff, false);
          // Sustained vertical comet air rush (lasts nearly whole 2.0s climb, fades silently at apex!)
          const rush = ac.createBufferSource(), rf = ac.createBiquadFilter();
          rush.buffer = brownBuf; rf.type = 'bandpass'; rf.Q.value = 0.72;
          rf.frequency.setValueAtTime(170, now + 0.04); rf.frequency.exponentialRampToValueAtTime(860, now + 1.55);
          rf.frequency.exponentialRampToValueAtTime(290, now + 1.98);
          rush.connect(rf); routeNode(rf, pan, 0.16 * power, now + 0.04, 1.94, rush, true);
          return;
        }
        if (kind === 'launch') {
          if (now - lastLaunchAt < 0.095) return;
          lastLaunchAt = now;
          const osc = ac.createOscillator(), flt = ac.createBiquadFilter();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(98 + randRange(-8, 10), now); osc.frequency.exponentialRampToValueAtTime(32, now + 0.17);
          flt.type = 'lowpass'; flt.frequency.value = 220;
          osc.connect(flt); routeNode(flt, pan, 0.22 * power, now, 0.20, osc, false);
          const air = ac.createBufferSource(), af = ac.createBiquadFilter();
          air.buffer = brownBuf; af.type = 'bandpass'; af.Q.value = 0.85;
          af.frequency.setValueAtTime(320, now); af.frequency.exponentialRampToValueAtTime(680, now + 0.36);
          air.connect(af); routeNode(af, pan, 0.036 * power, now + 0.02, 0.40, air, false);
          return;
        }
        if (kind === 'drum') {
          const osc = ac.createOscillator(), flt = ac.createBiquadFilter();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(124, now); osc.frequency.exponentialRampToValueAtTime(52, now + 0.22);
          flt.type = 'lowpass'; flt.frequency.value = 320;
          osc.connect(flt); routeNode(flt, pan, 0.26 * power, now, 0.26, osc, true);
          return;
        }
        // Cinema-grade outdoor Japanese Hanabi detonation ('titanBoom' or standard 'boom')!
        const isTitan = kind === 'titanBoom';
        if (!isTitan && now - lastBoomAt < 0.068) return;
        lastBoomAt = now;
        const speedDelay = isTitan ? randRange(0.11, 0.15) : randRange(0.16, 0.26);
        const at = now + speedDelay;
        const distFade = isTitan ? 1.0 : (1.0 - Math.abs(pan) * 0.16);
        const pwr = power * distFade;

        // 1. Sub-bass atmospheric pressure thump (physical chest-felt shockwave!)
        const sub = ac.createOscillator(), subFlt = ac.createBiquadFilter(), subWs = ac.createWaveShaper();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(isTitan ? 92 : 76 + randRange(-8, 8), at);
        sub.frequency.exponentialRampToValueAtTime(isTitan ? 24 : 27, at + (isTitan ? 0.85 : 0.48));
        subFlt.type = 'lowpass'; subFlt.frequency.value = isTitan ? 140 : 120;
        subWs.curve = softCurve;
        sub.connect(subFlt); subFlt.connect(subWs);
        routeNode(subWs, pan, (isTitan ? 0.54 : 0.34) * pwr, at, isTitan ? 0.96 : 0.52, sub, false);

        // 2. Pressurized brown-noise concussion wave (warm analog body!)
        const conc = ac.createBufferSource(), cf0 = ac.createBiquadFilter(), ws = ac.createWaveShaper();
        conc.buffer = brownBuf; cf0.type = 'lowpass'; cf0.Q.value = isTitan ? 1.9 : 1.5;
        cf0.frequency.setValueAtTime((isTitan ? 390 : 285) + randRange(-25, 40), at);
        cf0.frequency.exponentialRampToValueAtTime(isTitan ? 48 : 60, at + (isTitan ? 0.95 : 0.50));
        ws.curve = softCurve;
        conc.connect(cf0); cf0.connect(ws);
        routeNode(ws, pan, (isTitan ? 0.52 : 0.44) * pwr, at, isTitan ? 1.08 : 0.62, conc, true);

        // 3. Crisp supersonic shell-burst snap transient (air-crack!)
        const snap = ac.createBufferSource(), sf = ac.createBiquadFilter();
        snap.buffer = pinkBuf; sf.type = 'bandpass'; sf.Q.value = 0.78;
        sf.frequency.setValueAtTime((isTitan ? 1320 : 1080) + randRange(-140, 240), at);
        sf.frequency.exponentialRampToValueAtTime(isTitan ? 260 : 340, at + (isTitan ? 0.24 : 0.16));
        snap.connect(sf);
        routeNode(sf, pan, (isTitan ? 0.36 : 0.27) * pwr, at, isTitan ? 0.28 : 0.20, snap, false);

        // 4. Rolling open-sky valley thunder tail through stereo ConvolverNode reverb!
        const tail = ac.createBufferSource(), tf = ac.createBiquadFilter();
        tail.buffer = brownBuf; tf.type = 'lowpass';
        tf.frequency.setValueAtTime(isTitan ? 480 : 390, at + 0.04);
        tf.frequency.exponentialRampToValueAtTime(isTitan ? 54 : 68, at + (isTitan ? 2.45 : 1.60));
        tail.connect(tf);
        routeNode(tf, pan, (isTitan ? 0.38 : 0.26) * pwr, at + 0.04, isTitan ? 2.55 : 1.70, tail, true);

        // 5. Realistic distant mountain/river echo slapback on huge Titan bursts!
        if (isTitan) {
          const echo = ac.createBufferSource(), ef = ac.createBiquadFilter();
          echo.buffer = brownBuf; ef.type = 'lowpass';
          ef.frequency.setValueAtTime(240, at + 0.62);
          ef.frequency.exponentialRampToValueAtTime(62, at + 2.25);
          echo.connect(ef);
          routeNode(ef, -pan * 0.55, 0.20 * pwr, at + 0.62, 1.85, echo, true);
          // Delicate golden willow rain sizzle across the whole sky!
          const fizz = ac.createBufferSource(), ff = ac.createBiquadFilter();
          fizz.buffer = pinkBuf; ff.type = 'bandpass'; ff.Q.value = 0.55; ff.frequency.value = 2800;
          fizz.connect(ff);
          routeNode(ff, pan * 0.4, 0.068 * pwr, at + 0.35, 2.2, fizz, true);
        }

        // 6. Staggered delicate crackling stardust pops!
        if (crackleBuf && (isTitan || rand() < 0.78)) {
          const cr = ac.createBufferSource(), crf = ac.createBiquadFilter();
          cr.buffer = crackleBuf; crf.type = 'highpass'; crf.frequency.value = isTitan ? 1650 : 1950;
          cr.connect(crf);
          routeNode(crf, clamp(pan + randRange(-0.24, 0.24), -0.9, 0.9), (isTitan ? 0.14 : randRange(0.06, 0.11)) * pwr, at + (isTitan ? 0.28 : randRange(0.18, 0.44)), isTitan ? 2.05 : 1.45, cr, true);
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
              gl_PointSize = clamp(aSize * uPixelScale * ${isText ? '0.68' : '1.12'} / max(16.0, -mv.z), ${isText ? '1.8' : '2.2'}, ${isText ? '14.0' : '50.0'});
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
              float core = exp(-d2 * ${isText ? '24.0' : '15.0'});
              float halo = exp(-d2 * ${isText ? '7.5' : '3.1'}) * ${isText ? '0.32' : '0.92'};
              vec3 col = mix(vColor, vec3(1.0, 0.99, 0.95), core * ${isText ? '0.52' : '0.90'});
              float a = clamp((core * ${isText ? '1.05' : '1.35'} + halo) * vAlpha, 0.0, 1.0);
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
          r: 1, g: 1, b: 1, sz: 1, hold: 1, life: 2, age: 0, delay: 0, driftY: 0, seed: 0
        }));
        const tc = new THREE.Color();
        let cur = 0;
        return {
          emit(x, y, z, dx, dy, dz, hex, sz, hold, life, driftY = 0.55, delay = 0) {
            tc.setHex(hex);
            const p = list[cur++]; cur %= n;
            p.on = true; p.x = x; p.y = y; p.z = z; p.dx = dx; p.dy = dy; p.dz = dz;
            p.r = tc.r; p.g = tc.g; p.b = tc.b; p.sz = sz; p.hold = hold; p.life = life;
            p.age = 0; p.delay = delay; p.driftY = driftY; p.seed = rand() * 100.0;
          },
          update(dt) {
            let dirty = false;
            for (let i = 0; i < n; i++) {
              const p = list[i]; if (!p.on) continue;
              dirty = true;
              if (p.delay > 0) {
                p.delay -= dt;
                alp[i] = 0;
                continue;
              }
              p.age += dt;
              if (p.age >= p.life) { p.on = false; alp[i] = 0; continue; }
              const e = isText ? easeOutCubic(Math.min(1, p.age / 0.28)) : easeOutQuart(Math.min(1, p.age / 0.52));
              const fall = Math.max(0, p.age - p.hold);
              const fadeSpan = Math.max(0.12, p.life - p.hold);
              const fU = clamp(fall / fadeSpan, 0, 1);
              let a = Math.pow(1 - fU, isText ? 1.25 : 1.35);
              // Realistic flickering lancework flame & sparkling ember fade
              const tw = isText
                ? (0.80 + 0.20 * Math.sin(p.age * 24.0 + p.seed) * Math.cos(p.age * 11.0 + p.seed * 0.7))
                : (0.84 + 0.16 * Math.sin(p.age * 16.0 + p.seed));
              if (fU > 0.08) a *= (0.68 + 0.32 * Math.sin(p.age * 30.0 + p.seed * 1.7));
              const hot = Math.max(0, 1 - p.age / (isText ? 0.14 : 0.18));
              const drip = isText ? (0.35 + (p.seed % 1.0) * 0.85) : 1.0;
              pos[i * 3] = p.x + p.dx * e;
              pos[i * 3 + 1] = p.y + p.dy * e - (fall * fall * p.driftY * 0.24 + fall * p.driftY * 0.22) * drip;
              pos[i * 3 + 2] = p.z + p.dz * e;
              col[i * 3] = lerp(p.r, 1.0, hot * 0.82);
              col[i * 3 + 1] = lerp(p.g, 0.97, hot * 0.82);
              col[i * 3 + 2] = lerp(p.b, 0.86, hot * 0.82);
              siz[i] = p.sz * (1.0 + hot * 0.95) * (1.0 - fU * 0.34);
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

      // Continuous Glowing Streak-Trail Shell Engine (Incandescent Heads + Silky Long-Exposure Ribbons!)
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
            if (lum < 0.015) discard;
            vec3 norm = vColor / max(0.001, lum);
            vec3 bright = mix(norm, vec3(1.0, 0.97, 0.90), clamp(lum * 0.48, 0.0, 0.65));
            gl_FragColor = vec4(bright, clamp(lum * 1.18, 0.0, 1.0));
          }
        `,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false
      }));
      trLines.frustumCulled = false; scene.add(trLines);

      const shellPool = Array.from({ length: SHELL_MAX }, () => ({
        on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
        r: 1, g: 1, b: 1, r2: 1, g2: 1, b2: 1, shift: false,
        sz: 2.8, life: 2.4, age: 0, grav: 4.2, drag: 0.36,
        strobe: false, willow: false, superTail: false, splitAt: -1, splitCol: 0xffd700,
        senrinAt: -1, senrinCol: 0xff9ec2,
        histX: new Float32Array(TRAIL_SEGS + 1),
        histY: new Float32Array(TRAIL_SEGS + 1),
        histZ: new Float32Array(TRAIL_SEGS + 1),
        histTimer: 0
      }));
      let shCur = 0;
      const shColor = new THREE.Color(), shColor2 = new THREE.Color();
      function emitPyroStar(x, y, z, vx, vy, vz, hex, sz, life, grav, drag, strobe = false, willow = false, splitAt = -1, splitCol = 0xffd700, shiftHex = -1, senrinAt = -1, senrinCol = 0xff9ec2, superTail = false) {
        shColor.setHex(hex);
        const s = shellPool[shCur++]; shCur %= SHELL_MAX;
        s.on = true; s.x = x; s.y = y; s.z = z; s.vx = vx; s.vy = vy; s.vz = vz;
        s.r = shColor.r; s.g = shColor.g; s.b = shColor.b;
        if (shiftHex >= 0) {
          shColor2.setHex(shiftHex);
          s.r2 = shColor2.r; s.g2 = shColor2.g; s.b2 = shColor2.b; s.shift = true;
        } else {
          s.r2 = s.r; s.g2 = s.g; s.b2 = s.b; s.shift = false;
        }
        s.sz = sz; s.life = life; s.age = 0; s.grav = grav; s.drag = drag;
        s.strobe = strobe; s.willow = willow; s.superTail = superTail; s.splitAt = splitAt; s.splitCol = splitCol;
        s.senrinAt = senrinAt; s.senrinCol = senrinCol; s.histTimer = 0;
        for (let k = 0; k <= TRAIL_SEGS; k++) { s.histX[k] = x; s.histY[k] = y; s.histZ[k] = z; }
      }
      function updateShellPool(dt) {
        let dirty = false;
        for (let i = 0; i < SHELL_MAX; i++) {
          const s = shellPool[i];
          if (!s.on) continue;
          const base = i * TRAIL_SEGS * 6;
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

          // True mid-air Crossette 5-way split!
          if (s.splitAt > 0 && s.age >= s.splitAt) {
            const sx = s.x, sy = s.y, sz = s.z, sc = s.splitCol;
            s.splitAt = -1;
            for (let j = 0; j < 5; j++) {
              const a = (j / 5) * Math.PI * 2 + rand() * 0.4;
              emitPyroStar(sx, sy, sz, Math.cos(a) * 14.5, randRange(2.0, 7.2), Math.sin(a) * 14.5, sc, 3.0, randRange(1.4, 1.9), 3.4, 0.18, true, false);
            }
          }
          // Japanese Hanabi Senrin mid-air jewel bouquet mini-burst!
          if (s.senrinAt > 0 && s.age >= s.senrinAt) {
            const sx = s.x, sy = s.y, sz = s.z, sc = s.senrinCol;
            s.senrinAt = -1;
            triggerSkyBloom(sx, sy, sz, sc, 44, isDarkMode ? 0.40 : 0.10, 1.35);
            const cnt = isMobile ? 16 : 24;
            for (let j = 0; j < cnt; j++) {
              const yN = 1 - (j / (cnt - 1)) * 2, rad = Math.sqrt(Math.max(0, 1 - yN * yN)), th = GOLDEN_ANGLE * j;
              emitPyroStar(sx, sy, sz, Math.cos(th) * rad * 15.5, yN * 15.5 + 1.0, Math.sin(th) * rad * 15.5, j % 4 === 0 ? 0xfff6e0 : sc, 3.05, randRange(1.5, 2.2), 2.8, 0.18, j % 2 === 0, false, -1, 0xffd700, -1, -1, 0xff9ec2, true);
            }
          }

          s.histTimer += dt;
          const hStep = s.superTail ? (isMobile ? 0.072 : 0.058) : (s.willow ? 0.048 : 0.036);
          if (s.histTimer >= hStep) {
            s.histTimer = 0;
            for (let k = TRAIL_SEGS; k > 0; k--) {
              s.histX[k] = s.histX[k - 1]; s.histY[k] = s.histY[k - 1]; s.histZ[k] = s.histZ[k - 1];
            }
          }
          s.histX[0] = s.x; s.histY[0] = s.y; s.histZ[0] = s.z;

          const hot = Math.max(0, 1 - s.age / 0.22);
          const sw = s.shift ? smootherstep(clamp((u - 0.20) / 0.34, 0, 1)) : 0;
          const br = lerp(s.r, s.r2, sw), bg = lerp(s.g, s.g2, sw), bb0 = lerp(s.b, s.b2, sw);
          const cool = clamp((u - (s.willow || s.superTail ? 0.48 : 0.58)) / 0.46, 0, 1);
          let a = Math.pow(1 - u, s.willow || s.superTail ? 0.78 : 1.08);
          if (s.strobe && u > 0.42) a *= (Math.sin(s.age * 42.0 + i * 2.7) > 0.02 ? 1.36 : 0.22);
          const rr = lerp(lerp(br, 1.0, hot * 0.88), 1.0, cool * 0.28);
          const gg = lerp(lerp(bg, 0.96, hot * 0.88), s.willow || s.superTail ? 0.72 : 0.58, cool * 0.44);
          const bb = lerp(lerp(bb0, 0.90, hot * 0.88), s.willow || s.superTail ? 0.32 : 0.24, cool * 0.58);

          shPos[i * 3] = s.x; shPos[i * 3 + 1] = s.y; shPos[i * 3 + 2] = s.z;
          shCol[i * 3] = rr; shCol[i * 3 + 1] = gg; shCol[i * 3 + 2] = bb;
          shSiz[i] = s.sz * (1.0 + hot * 1.15) * (1.0 - u * 0.22);
          shAlp[i] = a;

          const tScale = s.superTail ? 1.24 : (s.willow ? 1.08 : 0.94);
          const tPow = s.superTail ? 0.82 : (s.willow ? 0.98 : 1.22);
          for (let k = 0; k < TRAIL_SEGS; k++) {
            const vo = base + k * 6;
            trPos[vo] = s.histX[k]; trPos[vo + 1] = s.histY[k]; trPos[vo + 2] = s.histZ[k];
            trPos[vo + 3] = s.histX[k + 1]; trPos[vo + 4] = s.histY[k + 1]; trPos[vo + 5] = s.histZ[k + 1];
            const f0 = Math.pow(1 - k / TRAIL_SEGS, tPow) * a * tScale;
            const f1 = Math.pow(1 - (k + 1) / TRAIL_SEGS, tPow) * a * tScale;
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

      // Dynamic Atmospheric Sky-Bloom Flash & Illuminated Cloud Sprites behind major bursts!
      const skyFlashPool = Array.from({ length: 24 }, () => {
        const sp = makeGlowSprite(0xffd27a, 54, 0.0);
        sp.material.fog = false; sp.visible = false; scene.add(sp);
        return { sp, age: 9, dur: 1.2, baseOp: 0.48, baseSc: 56 };
      });
      let sfCur = 0;
      function triggerSkyBloom(x, y, z, hex, sc = 56, op = 0.48, dur = 1.1) {
        const f = skyFlashPool[sfCur++ % skyFlashPool.length];
        f.sp.position.set(x, y, z); f.sp.material.color.setHex(hex);
        f.sp.visible = true; f.age = 0; f.dur = dur; f.baseOp = op; f.baseSc = sc;
      }

      const timber = stdMat(0x6b4428, 0.9), steel = stdMat(0x2a2f38, 0.45, 0.6), band = stdMat(0xc8202a, 0.6), goldBand = stdMat(0xf2b928, 0.4, 0.4);
      const beamGeo = new THREE.BoxGeometry(3, 0.35, 0.4), tubeGeo = new THREE.CylinderGeometry(0.27, 0.3, 2, 10), ringGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.18, 10);
      const mortars = [[-52, -16], [50, -36], [-22, -56], [22, -56], [-50, 12], [50, 14]].map(([x, z]) => {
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

      // Skyscraper Rooftop & City Waterfront Pyrotechnic Launchers (Landmark 81, Bitexco, Twin Towers, Pagoda + 2 Plazas!)
      const cityPadsRaw = modernState.rooftopPads.length
        ? modernState.rooftopPads.concat([
            { x: CITY_X - 42.0, y: 2.0, z: CITY_Z + 12.0 },
            { x: CITY_X + 38.0, y: 2.0, z: CITY_Z + 18.0 }
          ])
        : [{ x: CITY_X - 14, y: 69.2, z: CITY_Z - 24 }];
      const cityMortars = cityPadsRaw.map((pad) => {
        const flash = makeGlowSprite(0x7dd3fc, 4.6, 0.96), smoke = makeGlowSprite(0xa8b5c8, 3.0, 0.36);
        flash.position.set(pad.x, pad.y + 0.6, pad.z); smoke.position.copy(flash.position); flash.visible = smoke.visible = false;
        scene.add(flash, smoke);
        return { x: pad.x, y: pad.y + 0.4, z: pad.z, flash, smoke, age: 9 };
      });
      const cityHeroPos = modernState.cityHeroPad || { x: CITY_X - 14, y: 69.2, z: CITY_Z - 24 };
      const cityHeroMortar = { x: cityHeroPos.x, y: cityHeroPos.y, z: cityHeroPos.z, flash: makeGlowSprite(0x67e8f9, 7.2, 1.0), smoke: makeGlowSprite(0xa8b5c8, 4.8, 0.42), age: 9 };
      cityHeroMortar.flash.position.set(cityHeroPos.x, cityHeroPos.y + 0.8, cityHeroPos.z);
      cityHeroMortar.smoke.position.set(cityHeroPos.x, cityHeroPos.y + 0.8, cityHeroPos.z);
      cityHeroMortar.flash.visible = cityHeroMortar.smoke.visible = false;
      scene.add(cityHeroMortar.flash, cityHeroMortar.smoke);

      const centerHeroMortar = { x: 18, y: 2.0, z: -32, flash: makeGlowSprite(0xffd97d, 5.8, 1.0), smoke: makeGlowSprite(0x9aa0aa, 4.2, 0.42), age: 9 };
      centerHeroMortar.flash.position.set(18, 2.4, -32);
      centerHeroMortar.smoke.position.set(18, 2.4, -32);
      centerHeroMortar.flash.visible = centerHeroMortar.smoke.visible = false;
      scene.add(centerHeroMortar.flash, centerHeroMortar.smoke);

      // Highland Mountain Summit & Nhà Rông Pyrotechnic Launchers!
      const mtnPadsRaw = mountainState.rooftopPads.length
        ? mountainState.rooftopPads
        : [{ x: MTN_X, y: 49.0, z: MTN_Z - 24.0 }];
      const mountainMortars = mtnPadsRaw.map((pad) => {
        const flash = makeGlowSprite(0xffd166, 5.2, 0.96), smoke = makeGlowSprite(0xb8bcc8, 3.2, 0.36);
        flash.position.set(pad.x, pad.y + 0.6, pad.z); smoke.position.copy(flash.position); flash.visible = smoke.visible = false;
        scene.add(flash, smoke);
        return { x: pad.x, y: pad.y + 0.4, z: pad.z, flash, smoke, age: 9 };
      });
      const mtnHeroPos = mountainState.heroPad || { x: MTN_X, y: 49.0, z: MTN_Z - 24.0 };
      const mountainHeroMortar = { x: mtnHeroPos.x, y: mtnHeroPos.y, z: mtnHeroPos.z, flash: makeGlowSprite(0xffb703, 7.2, 1.0), smoke: makeGlowSprite(0xb8bcc8, 4.8, 0.42), age: 9 };
      mountainHeroMortar.flash.position.set(mtnHeroPos.x, mtnHeroPos.y + 0.8, mtnHeroPos.z);
      mountainHeroMortar.smoke.position.set(mtnHeroPos.x, mtnHeroPos.y + 0.8, mtnHeroPos.z);
      mountainHeroMortar.flash.visible = mountainHeroMortar.smoke.visible = false;
      scene.add(mountainHeroMortar.flash, mountainHeroMortar.smoke);

      // East Sea Archipelago (Hoàng Sa & Trường Sa) Launch Pads for 4-Region Pride Salvos!
      const eastSeaMortars = [
        { x: HS_X, y: 8.6, z: HS_Z },
        { x: TS_X, y: 9.8, z: TS_Z }
      ].map((pad) => {
        const flash = makeGlowSprite(0xff5a5f, 5.4, 0.96), smoke = makeGlowSprite(0xb8bcc8, 3.6, 0.36);
        flash.position.set(pad.x, pad.y + 0.6, pad.z); smoke.position.copy(flash.position); flash.visible = smoke.visible = false;
        scene.add(flash, smoke);
        return { x: pad.x, y: pad.y + 0.4, z: pad.z, flash, smoke, age: 9 };
      });

      // Taipei 101 / Marina Bay Style Rooftop Fountain & Waterfall Pyrotechnic Cascade!
      function emitRooftopCascade(pad, cols) {
        const c0 = cols[0] || 0xffd166, c1 = cols[1 % cols.length] || 0x38bdf8, c2 = cols[2 % cols.length] || 0xffffff;
        const cnt = isMobile ? 28 : 44;
        for (let i = 0; i < cnt; i++) {
          const a = (i / cnt) * Math.PI * 2;
          const out = randRange(7.5, 16.5);
          const up = randRange(12.0, 26.0);
          emitPyroStar(
            pad.x, pad.y + 0.5, pad.z,
            Math.cos(a) * out, up, Math.sin(a) * out,
            i % 3 === 0 ? c2 : (i % 2 === 0 ? c0 : c1),
            2.95, randRange(1.8, 2.9), 7.8, 0.22, i % 3 === 0, true
          );
        }
        triggerSkyBloom(pad.x, pad.y + 6.0, pad.z, c0, 48, isDarkMode ? 0.52 : 0.10, 1.15);
      }

      const rockets = Array.from({ length: 72 }, () => ({ s: makeGlowSprite(0xffe099, 2.1, 1), t: 1, dur: 1.05, pauseLeft: 0, isHero: false, done: null }));
      rockets.forEach((r) => { r.s.visible = false; scene.add(r.s); });
      let rocketCur = 0, mortarCur = 0, cityMortarCur = 0, mtnMortarCur = 0;
      let megaChainTimer = 0, titanLiftTimer = 0;
      const chainEvents = [];
      let chainTime = 0;
      function launch(x, y, z, done, dur = 1.05, isHero = false, sfxScale = 1.0, forceMortar = null) {
        const r = rockets[rocketCur++ % rockets.length];
        const m = forceMortar
          ? forceMortar
          : (z < -68
            ? (isHero ? mountainHeroMortar : mountainMortars[mtnMortarCur++ % mountainMortars.length])
            : (isHero ? (x >= 72 ? cityHeroMortar : centerHeroMortar)
              : (x >= 72 ? cityMortars[cityMortarCur++ % cityMortars.length] : mortars[mortarCur++ % mortars.length])));
        const tx = (isHero && !forceMortar) ? m.x : x;
        const tz = (isHero && !forceMortar) ? m.z : z;
        r.s.scale.setScalar(isHero ? 6.2 : 2.1);
        r.s.material.color.setHex(isHero ? (m === cityHeroMortar ? 0x93c5fd : (m === mountainHeroMortar ? 0xffd166 : 0xfff8dc)) : (m.y > 10 ? 0x7dd3fc : 0xffe099));
        Object.assign(r, { m, x: tx, y, z: tz, t: 0, dur, pauseLeft: isHero ? 0.28 : 0, isHero, done });
        m.age = 0;
        if (isHero) sfx('heroWhoosh', m.x, m.y, m.z, 1.32 * sfxScale);
        else sfx('launch', m.x, m.y, m.z, 0.88 * sfxScale);
      }

      // SIGNATURE TITAN HANABI: True ~104-112u diameter (~80-85% of the 132u island!) slow-blooming globe!
      // Physics check: dg = (1 - 0.145)^(dt*6) => k = 0.94/s => R_max = v0 / 0.94.
      // With v0 = 49..53 -> R_max = 52..56u (diameter 104..112u!) expanding gracefully over 4.5-5.8s!
      function emitSuperHanabiCore(x, y, z, outerCols, innerPistilCols, scale = 1.0, isTitan = false) {
        const cOuter = outerCols[0] || 0xffd27a;
        const cRim = outerCols[1 % outerCols.length] || 0xfff5d6;
        const cGlow = outerCols[2 % outerCols.length] || 0xff7aa2;
        pulseRiverFlash(cOuter, isTitan ? 1.0 : 0.88, x);
        // Huge glowing atmospheric sky-mist cloud halo + blinding ignition core!
        triggerSkyBloom(x, y, z, cGlow, (isTitan ? 190 : 128) * scale, isDarkMode ? (isTitan ? 0.54 : 0.44) : 0.12, isTitan ? 3.8 : 2.6);
        triggerSkyBloom(x, y, z, cOuter, (isTitan ? 135 : 92) * scale, isDarkMode ? (isTitan ? 0.78 : 0.62) : 0.16, isTitan ? 1.85 : 1.25);
        triggerFlash(isDarkMode ? (isTitan ? 0.28 : 0.18) : 0.09, isTitan ? 230 : 165);
        camShakePower = Math.min(0.62, camShakePower + (isTitan ? 0.30 : 0.18));
        sfx(isTitan ? 'titanBoom' : 'boom', x, y, z, isTitan ? 1.25 : 1.18);

        // Layer 1: Ultra-dense slow-expanding spherical canopy (~104u diam for Titan, ~66u for flank!)
        const baseSpd = isTitan ? 49.0 : 35.0;
        const drag = isTitan ? 0.145 : 0.165;
        const lifeMin = isTitan ? 4.5 : 3.2;
        const lifeMax = isTitan ? 5.8 : 4.2;
        const grav = isTitan ? 2.5 : 2.9;
        const outerCnt = isTitan
          ? (isMobile ? 168 : (isTablet ? 230 : 290))
          : (isMobile ? 105 : (isTablet ? 145 : 180));
        for (let i = 0; i < outerCnt; i++) {
          const yN = 1 - (i / (outerCnt - 1)) * 2;
          const rad = Math.sqrt(Math.max(0, 1 - yN * yN));
          const th = GOLDEN_ANGLE * i;
          const spd = baseSpd * randRange(0.90, 1.05) * scale;
          const col = i % 5 === 0 ? 0xfff8e6 : (i % 2 === 0 ? cOuter : cRim);
          emitPyroStar(
            x, y, z,
            Math.cos(th) * rad * spd, yN * spd + (isTitan ? 2.8 : 2.4), Math.sin(th) * rad * spd,
            col, isTitan ? 3.85 : 3.25, randRange(lifeMin, lifeMax), grav, drag,
            i % 3 === 0, true, -1, 0xffd700, -1, -1, 0xff9ec2, true
          );
        }
        // Layer 2: Crisp outer rim halo ring (~112u diam = ~85% of the island!)
        const ringCnt = isTitan ? (isMobile ? 54 : 76) : (isMobile ? 36 : 54);
        const rimSpd = (isTitan ? 53.0 : 37.5) * scale;
        for (let i = 0; i < ringCnt; i++) {
          const a = (i / ringCnt) * Math.PI * 2;
          const spd = rimSpd * randRange(0.97, 1.03);
          emitPyroStar(
            x, y, z,
            Math.cos(a) * spd, Math.sin(a) * spd + 2.4, randRange(-3.2, 3.2),
            i % 2 ? 0xffffff : cRim, isTitan ? 4.0 : 3.4, randRange(isTitan ? 3.8 : 2.8, isTitan ? 5.0 : 3.6), grav * 0.9, drag,
            true, false, -1, 0xffd700, cGlow, -1, 0xff9ec2, true
          );
        }
        // Layer 3: Multi-color Inner Jewel Pistil Bouquet (blooms inside the gigantic golden globe!)
        const pistils = innerPistilCols || [0xff4f9a, 0x5ce8ff, 0xb388ff, 0x4effa8, 0xffe066, 0xff756b];
        const pCount = isTitan ? (isMobile ? 5 : 7) : (isMobile ? 4 : 5);
        const spawnPistils = () => {
          for (let p = 0; p < pCount; p++) {
            const ang = (p / pCount) * Math.PI * 2 + 0.35;
            const dist = p === 0 && pCount >= 6 ? 0.0 : (isTitan ? 19.0 : 11.5) * scale;
            const px = x + Math.cos(ang) * dist;
            const py = y + Math.sin(ang) * dist * 0.85;
            const pz = z + randRange(-2.2, 2.2);
            const pCol = pistils[p % pistils.length];
            triggerSkyBloom(px, py, pz, pCol, (isTitan ? 58 : 36) * scale, isDarkMode ? 0.44 : 0.08, isTitan ? 2.1 : 1.4);
            const dots = isTitan ? (isMobile ? 20 : 28) : (isMobile ? 14 : 20);
            for (let j = 0; j < dots; j++) {
              const yN = 1 - (j / (dots - 1)) * 2;
              const rad = Math.sqrt(Math.max(0, 1 - yN * yN));
              const th = GOLDEN_ANGLE * j;
              const spd = (isTitan ? randRange(12.5, 17.5) : randRange(8.5, 12.2)) * scale;
              emitPyroStar(
                px, py, pz,
                Math.cos(th) * rad * spd, yN * spd + 1.2, Math.sin(th) * rad * spd,
                j % 4 === 0 ? 0xffffff : pCol, isTitan ? 3.65 : 3.15, randRange(isTitan ? 2.4 : 1.9, isTitan ? 3.6 : 2.6), 2.1, 0.17,
                j % 2 === 0, false, -1, 0xffd700, -1, -1, 0xff9ec2, true
              );
            }
          }
        };
        if (isTitan) {
          chainEvents.push({ at: chainTime + 0.36, fn: spawnPistils });
          // Extra crackling shimmer rim wave halfway through the slow bloom!
          chainEvents.push({
            at: chainTime + 1.45,
            fn: () => {
              triggerSkyBloom(x, y + 4, z, 0xffd873, 145 * scale, isDarkMode ? 0.28 : 0.05, 1.8);
              const crkCnt = isMobile ? 40 : 64;
              for (let k = 0; k < crkCnt; k++) {
                const a = (k / crkCnt) * Math.PI * 2 + rand() * 0.1;
                const el = randRange(-0.4, 0.75);
                const rD = 36 * scale * randRange(0.85, 1.05);
                emitPyroStar(
                  x + Math.cos(a) * Math.cos(el) * rD,
                  y + Math.sin(el) * rD,
                  z + Math.sin(a) * Math.cos(el) * rD * 0.4,
                  randRange(-3.2, 3.2), randRange(-2.5, 3.8), randRange(-2.5, 2.5),
                  k % 2 ? 0xfff8d6 : cRim, 3.3, randRange(1.2, 1.9), 3.6, 0.20, true, true
                );
              }
            }
          });
        } else {
          spawnPistils();
        }
      }

      function launchHeroMegaChain(x = WORLD_CX, y = 62, z = -24, palettes = null, withCuteShapes = false) {
        megaChainTimer = Math.max(megaChainTimer, 14.5);
        titanLiftTimer = Math.max(titanLiftTimer, 14.0);
        const pals = palettes || [
          [0xffd670, 0xffaa2b, 0xff6b9d],
          [0xff85b3, 0xfff0e6, 0xb87cff],
          [0x2ee6ff, 0xff85c0, 0xfff5d6],
          [0x3ef095, 0xffd76a, 0xffffff]
        ];
        // ACT 1: SYNCHRONIZED 3-WORLD TITAN ROCKETS (Countryside + Landmark 81 Rooftop + Fansipan Summit!)
        const cityH = cityHeroMortar;
        const mtnH = mountainHeroMortar;
        launch(mtnH.x, 88, mtnH.z, () => {
          emitSuperHanabiCore(mtnH.x, 88, mtnH.z, [0xffd166, 0xfff5d6, 0xff5a5f], [0xffd166, 0x3ef095, 0xff7aa2, 0x67e8f9], 1.0, true);
          mountainState.rooftopPads.forEach((pad, pi) => emitRooftopCascade(pad, pals[(pi + 2) % pals.length]));
        }, 1.90, true, 1.12, mtnH);
        launch(cityH.x, 96, cityH.z, () => {
          emitSuperHanabiCore(cityH.x, 96, cityH.z, [0x67e8f9, 0xfff5d6, 0xff5ea3], [0xffd873, 0x3ef095, 0xb388ff, 0xff4f9a, 0xffffff], 1.02, true);
          modernState.rooftopPads.forEach((pad, pi) => {
            emitRooftopCascade(pad, pals[pi % pals.length]);
          });
        }, 1.95, true, 1.18, cityH);

        launch(18, 56, -32, () => {
          // COLOSSAL TITAN SHELL #1 over Countryside!
          emitSuperHanabiCore(18, 56, -32, [0xffd873, 0xfff2c2, 0xff70a6], [0xff4f9a, 0x5ce8ff, 0xb388ff, 0x4effa8, 0xffe066, 0xff6b6b, 0xff94c2], 1.0, true);

          // ACT 2: Overlapping wing domes framing BOTH islands + Double Saturn Rings!
          const sideCols = withCuteShapes
            ? [[0xff8ab8, 0xffe8f0, 0xff3b78], [0xffd873, 0xfff6dc, 0xff9ec2]]
            : [[0xff85a1, 0xfff0d6, 0xb87cff], [0xffcf56, 0xfff5d0, 0xff4d73]];
          chainEvents.push({
            at: chainTime + 1.15,
            fn: () => emitSuperHanabiCore(-38, 48, -24, sideCols[0], [0xff4f9a, 0x5ce8ff, 0xb388ff, 0x4effa8, 0xffd75e], 0.94, false)
          });
          chainEvents.push({
            at: chainTime + 1.45,
            fn: () => emitSuperHanabiCore(CITY_X + 34, 72, CITY_Z - 24, sideCols[1], [0xff3b6b, 0xffd23f, 0xff85c0, 0x5ce8ff, 0xfff0f5], 0.96, false)
          });
          chainEvents.push({
            at: chainTime + 2.25,
            fn: () => {
              burstShell(WORLD_CX - 34, 62, -20, [0x2ee6ff, 0xfff5d6, 0xff85c0], 'ring', 0.92);
              burstShell(WORLD_CX + 34, 68, -20, [0xffd76a, 0xff3b6b, 0xffffff], 'ring', 0.92);
            }
          });

          // ACT 3: Relentless sweeping liên hoàn volley spanning BOTH Countryside & Modern City (-52..200)!
          const waves = isMobile ? 10 : 14;
          const styles = ['kamuro', 'senrin', 'shiniri', 'colorShift', 'crossette', 'palm', 'superHanabi', 'ring'];
          for (let w = 0; w < waves; w++) {
            const delay = 2.95 + w * (isMobile ? 0.34 : 0.27);
            const wx = lerp(-52, 200, w / Math.max(1, waves - 1)) + randRange(-5, 5);
            const wy = wx >= 76 ? randRange(62, 92) : randRange(38, 56);
            const wz = randRange(-26, -12);
            const wp = pals[w % pals.length];
            const st = styles[w % styles.length];
            chainEvents.push({
              at: chainTime + delay,
              fn: () => {
                burstShell(wx, wy, wz, wp, st, w % 2 === 0 ? 1.0 : 0.72);
                if (w % 4 === 0 && modernState.rooftopPads.length) {
                  const pad = modernState.rooftopPads[(w >> 2) % modernState.rooftopPads.length];
                  emitRooftopCascade(pad, wp);
                }
                if (withCuteShapes && (w === 2 || w === 6 || w === 10)) {
                  const dc = !isDarkMode;
                  const shp = w === 2 ? heart(dc, 1.58) : (w === 6 ? sakura(dc, 1.58) : rose(dc, 1.55));
                  paintLayer(shapeSky, shp, (w - 6) * 14, 58, wp, 3.4, 2.7, 4.8, 0.62, true, false, false);
                }
              }
            });
          }

          // ACT 4 (6.8s - 8.1s): Twin-World 6-Point Golden Fan Curtain Barrage + Rooftop Fountains!
          const fanXs = isMobile ? [-44, 6, 62, 128, 186] : [-52, -4, 48, 102, 152, 198];
          fanXs.forEach((fx, fi) => {
            chainEvents.push({
              at: chainTime + 6.85 + Math.abs(fi - 2.5) * 0.14,
              fn: () => burstShell(fx, fx >= 76 ? 76 : 46, -22, pals[fi % pals.length], (fi === 2 || fi === 3) ? 'kamuro' : 'shiniri', (fi === 2 || fi === 3) ? 1.15 : 0.80)
            });
          });
          chainEvents.push({
            at: chainTime + 7.6,
            fn: () => modernState.rooftopPads.forEach((pad, pi) => emitRooftopCascade(pad, pals[(pi + 1) % pals.length]))
          });

          // ACT 5 (8.4s - 13.0s): SECOND GRAND DUAL-WORLD TITAN SALVO (Countryside + Landmark 81!)
          chainEvents.push({
            at: chainTime + 8.35,
            fn: () => {
              launch(cityH.x, 98, cityH.z, () => {
                emitSuperHanabiCore(cityH.x, 98, cityH.z, [0xffd873, 0xffffff, 0x38bdf8], [0xff4f9a, 0x5ce8ff, 0x4effa8, 0xffd25e], 1.06, true);
              }, 1.85, true, 1.25, cityH);
              launch(18, 56, -32, () => {
                emitSuperHanabiCore(18, 56, -32, [0xfff0b3, 0xffaa2b, 0xff3b6b], [0xffd873, 0xff4f9a, 0x5ce8ff, 0x4effa8, 0xb388ff, 0xffffff, 0xff85c0], 1.06, true);
                chainEvents.push({
                  at: chainTime + 0.55,
                  fn: () => {
                    emitSuperHanabiCore(-42, 46, -24, [0xffd23f, 0xfff8d6, 0xff85b3], [0x5ce8ff, 0xff4f9a, 0xffde6a, 0x4effa8], 0.90, false);
                    emitSuperHanabiCore(CITY_X + 36, 76, CITY_Z - 24, [0xff85b3, 0xfff5e0, 0x2ee6ff], [0xffde6a, 0xb388ff, 0xff4f9a, 0xffffff], 0.92, false);
                  }
                });
                if (withCuteShapes) {
                  chainEvents.push({
                    at: chainTime + 1.0,
                    fn: () => paintLayer(shapeSky, doubleHeart(!isDarkMode, 1.72), 0, 56, [0xffc2d1, 0xff4d73, 0xfff4f0], 3.5, 3.2, 5.4, 0.58, true, false, false)
                  });
                }
              }, 1.85, true, 1.3);
            }
          });
        }, 2.05, true, 1.25);
      }

      let riverFlashTurn = 0;
      function pulseRiverFlash(hex, amt = 0.45, wx = 0) {
        if (!isDarkMode) return;
        riverFlashTurn = (riverFlashTurn + 1) % 2;
        if (riverFlashTurn === 0) {
          riverUniforms.uFlashCol.value.setHex(hex);
          riverUniforms.uFlashAmt.value = Math.min(1.0, Math.max(riverUniforms.uFlashAmt.value, amt));
          riverUniforms.uFlashX.value = wx;
        } else {
          riverUniforms.uFlashCol2.value.setHex(hex);
          riverUniforms.uFlashAmt2.value = Math.min(1.0, Math.max(riverUniforms.uFlashAmt2.value, amt));
          riverUniforms.uFlashX2.value = wx;
        }
      }

      // Golden-Angle Fibonacci Sphere + Authentic Japanese Hanabi (花火) Shells (True Low-Drag Large Scale!)
      const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
      function burstShell(x, y, z, colors, style = 'chrys', sfxScale = 1.0) {
        const c0 = colors[0] || 0xffd700;
        const c1 = colors[1 % colors.length] || 0xffffff;
        const c2 = colors[2 % colors.length] || 0xff85c0;
        if (style === 'superHanabi') {
          emitSuperHanabiCore(x, y, z, [c0, c1, c2], [0xff4f9a, 0x5ce8ff, 0xb388ff, 0x4effa8, 0xffe066], 0.86, false);
          return;
        }
        pulseRiverFlash(c0, (style === 'kamuro' || style === 'willow') ? 0.82 : 0.60, x);
        triggerSkyBloom(x, y, z, c0, (style === 'kamuro' || style === 'willow') ? 98 : 74, isDarkMode ? 0.48 : 0.10, style === 'kamuro' ? 2.1 : 1.35);
        camShakePower = Math.min(0.48, camShakePower + 0.09 * sfxScale);
        sfx('boom', x, y, z, ((style === 'kamuro' || style === 'willow') ? 1.18 : 0.98) * sfxScale);

        if (style === 'kamuro') {
          // Nishiki Kamuro: giant slow-draping Japanese golden-amber rain (~56u diam!)
          const cnt = isMobile ? 84 : 132;
          for (let i = 0; i < cnt; i++) {
            const yN = 1 - (i / (cnt - 1)) * 2, rad = Math.sqrt(Math.max(0, 1 - yN * yN)), th = GOLDEN_ANGLE * i;
            const spd = randRange(24.0, 32.5);
            const col = i % 4 === 0 ? 0xfff8d6 : (i % 2 === 0 ? 0xffcb4d : 0xffaa2b);
            emitPyroStar(x, y, z, Math.cos(th) * rad * spd, yN * spd + 3.4, Math.sin(th) * rad * spd, col, 3.25, randRange(3.6, 4.9), 3.4, 0.17, i % 4 === 0, true, -1, 0xffd700, -1, -1, 0xff9ec2, true);
          }
          return;
        }
        if (style === 'shiniri') {
          // Shin-iri: large vivid nested concentric chrysanthemum (~54u diam!)
          const outer = isMobile ? 74 : 112;
          const inner = isMobile ? 34 : 52;
          for (let i = 0; i < outer; i++) {
            const yN = 1 - (i / (outer - 1)) * 2, rad = Math.sqrt(Math.max(0, 1 - yN * yN)), th = GOLDEN_ANGLE * i;
            const spd = 31.0 * randRange(0.95, 1.05);
            emitPyroStar(x, y, z, Math.cos(th) * rad * spd, yN * spd + 1.8, Math.sin(th) * rad * spd, c0, 3.05, randRange(2.5, 3.3), 2.8, 0.175, i % 3 === 0, false, -1, 0xffd700, c2, -1, 0xff9ec2, true);
          }
          for (let i = 0; i < inner; i++) {
            const yN = 1 - (i / (inner - 1)) * 2, rad = Math.sqrt(Math.max(0, 1 - yN * yN)), th = GOLDEN_ANGLE * i;
            const spd = 16.5 * randRange(0.95, 1.05);
            emitPyroStar(x, y, z, Math.cos(th) * rad * spd, yN * spd + 1.5, Math.sin(th) * rad * spd, c1, 3.25, randRange(2.1, 2.8), 2.6, 0.18, true, false);
          }
          return;
        }
        if (style === 'senrin') {
          // Senrin: launches 10 wide bouquet sub-shells exploding into pastel flowers mid-air!
          const sub = isMobile ? 7 : 10;
          const cols = [0xff85c0, 0xffd76a, 0x3ef095, 0x2ee6ff, 0xff4d73, 0xb87cff];
          for (let i = 0; i < sub; i++) {
            const yN = 1 - (i / (sub - 1)) * 1.6, rad = Math.sqrt(Math.max(0.08, 1 - yN * yN)), th = GOLDEN_ANGLE * i;
            const spd = randRange(21.0, 28.5);
            emitPyroStar(x, y, z, Math.cos(th) * rad * spd, Math.max(1.5, yN * spd + 2.8), Math.sin(th) * rad * spd, 0xfff5d6, 3.0, 1.65, 3.1, 0.18, false, false, -1, 0xffd700, -1, randRange(0.55, 0.90), cols[i % cols.length]);
          }
          return;
        }
        if (style === 'colorShift') {
          const cnt = isMobile ? 74 : 112;
          for (let i = 0; i < cnt; i++) {
            const yN = 1 - (i / (cnt - 1)) * 2, rad = Math.sqrt(Math.max(0, 1 - yN * yN)), th = GOLDEN_ANGLE * i;
            const spd = 30.5 * randRange(0.94, 1.06);
            emitPyroStar(x, y, z, Math.cos(th) * rad * spd, yN * spd + 1.6, Math.sin(th) * rad * spd, c0, 3.15, randRange(2.6, 3.4), 2.8, 0.17, i % 3 === 0, false, -1, 0xffd700, c1, -1, 0xff9ec2, true);
          }
          return;
        }
        if (style === 'ring') {
          for (let ringIdx = 0; ringIdx < 2; ringIdx++) {
            const cnt = ringIdx === 0 ? 58 : 38, spd = ringIdx === 0 ? 34.0 : 20.5;
            const tilt = ringIdx === 0 ? 0.48 : -0.72;
            const col = colors[ringIdx % colors.length];
            for (let i = 0; i < cnt; i++) {
              const a = (i / cnt) * Math.PI * 2;
              emitPyroStar(x, y, z, Math.cos(a) * spd, Math.sin(a) * spd * Math.cos(tilt), Math.sin(a) * spd * Math.sin(tilt), col, 3.1, 2.75, 2.5, 0.17, ringIdx === 0 && i % 3 === 0, false, -1, 0xffd700, -1, -1, 0xff9ec2, true);
            }
          }
          for (let i = 0; i < 24; i++) {
            const yN = 1 - (i / 23) * 2, rad = Math.sqrt(Math.max(0, 1 - yN * yN)), th = GOLDEN_ANGLE * i;
            emitPyroStar(x, y, z, Math.cos(th) * rad * 12.5, yN * 12.5, Math.sin(th) * rad * 12.5, 0xfff5d6, 3.15, 1.9, 2.4, 0.18, true, false);
          }
          return;
        }
        if (style === 'crossette') {
          const cnt = 18;
          for (let i = 0; i < cnt; i++) {
            const yN = 1 - (i / (cnt - 1)) * 2, rad = Math.sqrt(Math.max(0, 1 - yN * yN)), th = GOLDEN_ANGLE * i;
            emitPyroStar(x, y, z, Math.cos(th) * rad * 26.5, yN * 26.5 + 2.0, Math.sin(th) * rad * 26.5, c0, 3.3, 2.1, 3.1, 0.17, false, false, 0.65 + rand() * 0.22, c1);
          }
          return;
        }
        if (style === 'palm') {
          for (let arm = 0; arm < 12; arm++) {
            const a = (arm / 12) * Math.PI * 2, el = randRange(0.28, 0.78);
            const spd = randRange(25.0, 31.5);
            for (let k = 0; k < 7; k++) {
              const f = 0.44 + k * 0.10;
              emitPyroStar(x, y, z, Math.cos(a) * Math.cos(el) * spd * f, Math.sin(el) * spd * f + 3.2, Math.sin(a) * Math.cos(el) * spd * f, k >= 5 ? c1 : 0xffd166, 3.05, 3.1, 3.8, 0.185, k >= 4, true, -1, 0xffd700, -1, -1, 0xff9ec2, true);
            }
          }
          return;
        }
        const isWillow = style === 'willow';
        const isPeony = style === 'peony';
        const cnt = isWillow ? 96 : (isPeony ? 108 : 96);
        for (let i = 0; i < cnt; i++) {
          const yN = 1 - (i / (cnt - 1)) * 2, rad = Math.sqrt(Math.max(0, 1 - yN * yN)), th = GOLDEN_ANGLE * i;
          const jitter = randRange(0.92, 1.08);
          const spd = (isWillow ? randRange(22.0, 29.5) : (isPeony ? (i < 42 ? 16.5 : 30.0) : 29.5)) * jitter;
          const col = isPeony ? (i < 42 ? c1 : c0) : (isWillow ? (i % 3 === 0 ? 0xfff0b3 : 0xffc84d) : colors[i % colors.length]);
          emitPyroStar(
            x, y, z,
            Math.cos(th) * rad * spd,
            yN * spd + (isWillow ? 3.2 : 1.6),
            Math.sin(th) * rad * spd,
            col,
            isWillow ? 3.05 : 3.15,
            isWillow ? randRange(3.2, 4.4) : randRange(2.3, 3.1),
            isWillow ? 3.7 : 2.9,
            isWillow ? 0.17 : 0.175,
            i % 3 === 0,
            isWillow,
            -1, 0xffd700, -1, -1, 0xff9ec2, true
          );
        }
      }
      function spawnFireworkBurst(x, y, z, colors, _count, style = 'chrys', sfxScale = 1.0) {
        launch(x, y, z, () => burstShell(x, y, z, colors, style, sfxScale), 1.0, false, sfxScale);
      }

      // High-resolution Set-Piece Lancework Sky Text canvas (1408x400) with crisp Vietnamese diacritics!
      const cv = document.createElement('canvas'); cv.width = 1408; cv.height = 400;
      const g2 = cv.getContext('2d');
      function textShape(text) {
        const isNum = text.length < 3;
        const words = text.split(' ');
        let lines = [text];
        if (text.length > 26) {
          let best = Infinity;
          for (let i = 1; i < words.length; i++) {
            const two = [words.slice(0, i).join(' '), words.slice(i).join(' ')], m = Math.max(two[0].length, two[1].length);
            if (m < best) { best = m; lines = two; }
          }
        }
        let size = isNum ? 280 : 148;
        const font = () => { g2.font = '800 ' + size + 'px "Plus Jakarta Sans","Playfair Display",sans-serif'; };
        for (font(); lines.some((l) => g2.measureText(l).width > 1320); font()) size -= 4;
        g2.clearRect(0, 0, 1408, 400); g2.fillStyle = '#fff'; g2.strokeStyle = '#fff'; g2.lineWidth = isNum ? 8 : 3.8;
        g2.textAlign = 'center'; g2.textBaseline = 'middle';
        lines.forEach((l, i) => {
          const ly = 200 + (i - (lines.length - 1) / 2) * size * 1.32;
          g2.strokeText(l, 704, ly); g2.fillText(l, 704, ly);
        });
        const d = g2.getImageData(0, 0, 1408, 400).data, k = isNum ? 0.095 : 0.072, max = TEXT_SKY_N * 0.88;
        let pts, step = 4;
        do {
          pts = [];
          for (let y = 0; y < 400; y += step) for (let x = 0; x < 1408; x += step) if (d[(y * 1408 + x) * 4 + 3] > 140) pts.push([(x - 704) * k, (200 - y) * k]);
          step++;
        } while (pts.length > max);
        // Add luminous circular Hanabi ring framing countdown digits 10..0!
        if (isNum) {
          const rc = 68, rad = 16.5;
          for (let i = 0; i < rc; i++) {
            const a = (i / rc) * Math.PI * 2;
            pts.push([Math.cos(a) * rad, Math.sin(a) * rad, 0xfff0b8, 3.2]);
          }
        }
        return pts;
      }
      const right = new THREE.Vector3();
      function paintLayer(layer, pts, sx, y, colors, ptSize, hold, life, driftY, flash, clearFirst = false, isLance = false) {
        if (clearFirst) layer.clear();
        right.setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
        const cx = WORLD_CX + right.x * sx, cz = WORLD_CZ + right.z * sx;
        let minX = Infinity, maxX = -Infinity;
        if (isLance) {
          for (let i = 0; i < pts.length; i++) { const px = pts[i][0]; if (px < minX) minX = px; if (px > maxX) maxX = px; }
        }
        const spanX = Math.max(1, maxX - minX);
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          const delay = isLance ? ((p[0] - minX) / spanX) * 0.44 : 0;
          layer.emit(cx, y, cz, right.x * p[0], p[1], right.z * p[0], p[2] || colors[i % colors.length], p[3] || ptSize, hold, life, driftY, delay);
        }
        if (flash) {
          pulseRiverFlash(colors[0] || 0xffd27a, 0.56, cx);
          triggerSkyBloom(cx, y, cz, colors[0] || 0xffd27a, 78, isDarkMode ? 0.36 : 0.08, 1.35);
        }
        sfx('boom', cx, y, cz, 0.94);
      }
      function textShot(pts, sx, y, colors, hold, life, dur = 1.05, isLance = true) {
        right.setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
        launch(WORLD_CX + right.x * sx, y, WORLD_CZ + right.z * sx, () => paintLayer(textSky, pts, sx, y, colors, pts.length < 480 ? 4.35 : 3.4, hold, life, 0.56, true, true, isLance), dur);
      }
      function shapeShot(pts, sx, y, colors, hold, life, dur = 1.15) {
        right.setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
        launch(WORLD_CX + right.x * sx, y, WORLD_CZ + right.z * sx, () => paintLayer(shapeSky, pts, sx, y, colors, 3.35, hold, life, 0.62, true, false, false), dur);
      }

      // ===== Sculpted Kawaii, Romantic & Zodiac Hanabi Shapes =====
      function heart(dayContrast = false, scale = 1.48) {
        const out = [];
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
        for (let i = 0; i < 64; i++) {
          const t = rand() * Math.PI * 2, sc = randRange(0.06, 0.28) * scale;
          out.push([16 * Math.pow(Math.sin(t), 3) * sc, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * sc, dayContrast ? 0xb8860b : 0xffd67a, 2.3]);
        }
        return out;
      }
      function doubleHeart(dayContrast = false, scale = 1.45) {
        const out = [];
        [[-2.2, 0.5, 0.92, dayContrast ? 0x9e0b2b : 0xff3b78], [2.4, -0.4, 0.72, dayContrast ? 0xc28a0a : 0xffd466]].forEach(([ox, oy, sm, col]) => {
          const cnt = 86, sc = 0.34 * scale * sm;
          for (let i = 0; i < cnt; i++) {
            const t = (i / cnt) * Math.PI * 2;
            out.push([ox * scale + 16 * Math.pow(Math.sin(t), 3) * sc, oy * scale + (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * sc, i % 4 === 0 ? 0xfff0f5 : col, 3.2]);
          }
        });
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
      function corgi(dayContrast = false, scale = 1.6) {
        // Super cute Chó Corgi face: fluffy golden-amber ears & brow, cream cheeks, starry eyes, heart nose, happy tongue & collar!
        const p = [];
        const gold = dayContrast ? 0xc26500 : 0xffa630;
        const cream = dayContrast ? 0x6b3f1a : 0xfff5e0;
        const pink = dayContrast ? 0xb01e4f : 0xff8ab8;
        const noseCol = dayContrast ? 0x800f2f : 0xff3b6b;
        const eyeCol = dayContrast ? 0x1b4f8c : 0x9fe8ff;
        // Outer fluffy head contour
        for (let i = 0; i < 110; i++) {
          const a = (i / 110) * Math.PI * 2;
          const x = Math.cos(a) * 5.0 * (1 + 0.08 * Math.pow(Math.sin(a - 0.35), 2));
          const y = Math.sin(a) * 4.1 - (Math.sin(a) < 0 ? 0.3 : 0);
          p.push([x * scale, y * scale, y > -0.2 ? gold : cream, 3.3]);
        }
        // Iconic tall triangular Corgi ears (left & right + cute pink inner ear!)
        for (const s of [-1, 1]) {
          for (let k = 0; k <= 24; k++) {
            const f = k / 24;
            p.push([s * lerp(4.4, 4.9, f) * scale, lerp(1.9, 7.6, f) * scale, gold, 3.2]);
            p.push([s * lerp(1.4, 4.9, f) * scale, lerp(3.4, 7.6, f) * scale, gold, 3.2]);
          }
          for (let k = 0; k <= 14; k++) {
            const f = k / 14;
            p.push([s * lerp(3.8, 4.3, f) * scale, lerp(2.8, 6.2, f) * scale, pink, 2.7]);
            p.push([s * lerp(2.2, 4.3, f) * scale, lerp(3.6, 6.2, f) * scale, pink, 2.7]);
          }
          // Twinkling eyes + bright corner cheek blush!
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2;
            p.push([(s * 1.9 + Math.cos(a) * 0.42) * scale, (0.95 + Math.sin(a) * 0.48) * scale, eyeCol, 2.9]);
          }
          p.push([(s * 1.78) * scale, 1.12 * scale, 0xffffff, 3.4]);
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2;
            p.push([(s * 3.15 + Math.cos(a) * 0.62) * scale, (-0.35 + Math.sin(a) * 0.32) * scale, pink, 2.5]);
          }
        }
        // Cream forehead blaze + rounded snout
        for (let k = 0; k <= 12; k++) {
          const y = lerp(-0.2, 3.6, k / 12);
          p.push([-0.6 * (1 - k / 18) * scale, y * scale, cream, 2.8]);
          p.push([0.6 * (1 - k / 18) * scale, y * scale, cream, 2.8]);
        }
        // Cute heart nose
        for (let i = 0; i < 16; i++) {
          const t = (i / 16) * Math.PI * 2;
          p.push([0.042 * 16 * Math.pow(Math.sin(t), 3) * scale, (-0.7 + 0.036 * (13 * Math.cos(t) - 5 * Math.cos(2 * t))) * scale, noseCol, 3.0]);
        }
        // Happy Corgi W smile & adorable pink tongue!
        for (const s of [-1, 1]) {
          for (let k = 0; k <= 12; k++) {
            const f = k / 12;
            p.push([s * (f * 1.45) * scale, (-1.6 + Math.sin(f * Math.PI) * -0.55) * scale, cream, 2.8]);
          }
        }
        for (let k = 0; k <= 14; k++) {
          const a = Math.PI + (k / 14) * Math.PI;
          p.push([Math.cos(a) * 0.72 * scale, (-2.05 + Math.sin(a) * 0.92) * scale, pink, 3.0]);
        }
        // Festive crimson collar + golden bell tag
        for (let k = 0; k <= 20; k++) {
          const f = (k / 20) * 2 - 1;
          p.push([f * 3.1 * scale, (-4.25 + f * f * 0.35) * scale, 0xff2e63, 3.1]);
        }
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          p.push([Math.cos(a) * 0.55 * scale, (-4.95 + Math.sin(a) * 0.55) * scale, 0xffd75e, 3.0]);
        }
        return p;
      }
      function sakura(dayContrast = false, scale = 1.45) {
        const p = [];
        const pCol = dayContrast ? 0xb01e4f : 0xffa6c9;
        const coreCol = dayContrast ? 0xb8860b : 0xffe27a;
        for (let k = 0; k < 5; k++) {
          const base = (k / 5) * Math.PI * 2 + Math.PI / 2;
          for (let i = 0; i < 36; i++) {
            const u = (i / 36) * Math.PI * 2;
            const notch = 1 - 0.22 * Math.exp(-Math.pow((u - Math.PI) * 3.0, 2));
            const r = (1.6 + 2.9 * Math.sin(u * 0.5)) * notch * scale;
            const ang = base + Math.cos(u) * 0.44;
            p.push([Math.cos(ang) * r, Math.sin(ang) * r, i % 5 === 0 ? 0xfff0f5 : pCol, 3.0]);
          }
          p.push([Math.cos(base) * 1.9 * scale, Math.sin(base) * 1.9 * scale, coreCol, 3.2]);
        }
        return p;
      }
      function star(dayContrast = false, scale = 1.55) {
        const p = [];
        const c = dayContrast ? 0xb8860b : 0xffe066;
        const verts = [];
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
          const r = (i % 2 === 0 ? 5.2 : 2.15) * scale;
          verts.push([Math.cos(a) * r, Math.sin(a) * r]);
        }
        for (let i = 0; i < 10; i++) {
          const v0 = verts[i], v1 = verts[(i + 1) % 10];
          for (let k = 0; k < 14; k++) {
            const f = k / 14;
            p.push([lerp(v0[0], v1[0], f), lerp(v0[1], v1[1], f), k % 3 === 0 ? 0xffffff : c, 3.2]);
          }
        }
        // Sparkling shooting tail
        for (let k = 1; k <= 26; k++) {
          p.push([(-2.5 - k * 0.34) * scale, (-1.8 - k * 0.14 + Math.sin(k * 0.6) * 0.2) * scale, k % 2 ? 0xffb3c6 : c, Math.max(1.8, 3.0 - k * 0.05)]);
        }
        return p;
      }
      function paw(dayContrast = false, scale = 1.48) {
        const p = [];
        const c = dayContrast ? 0xb01e4f : 0xff9ec2;
        const g = dayContrast ? 0xb8860b : 0xffe296;
        // Main plump pad
        for (let i = 0; i < 52; i++) {
          const a = (i / 52) * Math.PI * 2;
          p.push([Math.cos(a) * 2.5 * scale, (-1.4 + Math.sin(a) * 1.9 * (1 + 0.18 * Math.sin(a))) * scale, i % 3 ? c : g, 3.0]);
        }
        // 4 adorable toe beans
        [[-2.9, 1.3], [-1.1, 2.85], [1.1, 2.85], [2.9, 1.3]].forEach(([tx, ty]) => {
          for (let i = 0; i < 20; i++) {
            const a = (i / 20) * Math.PI * 2;
            p.push([(tx + Math.cos(a) * 0.92) * scale, (ty + Math.sin(a) * 1.2) * scale, i % 4 === 0 ? 0xffffff : c, 2.8]);
          }
        });
        return p;
      }
      function goatShape(dayContrast = false, scale = 1.55) {
        // Stylized 2027 Đinh Mùi Golden Zodiac Goat leaping right!
        const p = [];
        const gold = dayContrast ? 0xb8860b : 0xffde6a;
        const rim = dayContrast ? 0x8a5200 : 0xffaa2b;
        const white = dayContrast ? 0x6b3f1a : 0xfff8dc;
        // Body oval
        for (let i = 0; i < 64; i++) {
          const a = (i / 64) * Math.PI * 2;
          p.push([(Math.cos(a) * 3.8 - 0.6) * scale, (Math.sin(a) * 1.9) * scale, i % 2 ? gold : rim, 3.0]);
        }
        // Neck & proud head
        for (let k = 0; k <= 14; k++) {
          const f = k / 14;
          p.push([lerp(2.2, 3.8, f) * scale, lerp(0.9, 3.6, f) * scale, gold, 3.0]);
          p.push([lerp(3.0, 4.7, f) * scale, lerp(0.2, 2.8, f) * scale, gold, 3.0]);
        }
        for (let i = 0; i < 28; i++) {
          const a = (i / 28) * Math.PI * 2;
          p.push([(4.6 + Math.cos(a) * 1.35) * scale, (3.2 + Math.sin(a) * 0.85) * scale, white, 3.0]);
        }
        // Iconic goatee beard
        for (let k = 0; k < 8; k++) p.push([(5.3 - k * 0.08) * scale, (2.3 - k * 0.24) * scale, white, 2.7]);
        // Swept spiral horns!
        for (const ox of [0, -0.45]) for (let k = 0; k <= 20; k++) {
          const f = k / 20;
          p.push([(4.1 + ox - Math.sin(f * Math.PI * 0.85) * 2.5 - f * 0.6) * scale, (3.9 + f * 2.2 - f * f * 1.4) * scale, gold, 3.1]);
        }
        // 4 slender prancing legs & upturned tail
        [[-3.1, -1.3, -4.0, -4.6], [-1.9, -1.5, -2.2, -4.8], [1.4, -1.4, 2.1, -4.7], [2.4, -1.2, 3.6, -4.0]].forEach(([x0, y0, x1, y1]) => {
          for (let k = 0; k <= 12; k++) p.push([lerp(x0, x1, k / 12) * scale, lerp(y0, y1, k / 12) * scale, gold, 2.7]);
        });
        for (let k = 0; k <= 8; k++) p.push([(-4.3 - k * 0.14) * scale, (0.9 + k * 0.2) * scale, white, 2.6]);
        return p;
      }

      // ===== Unified Public 30s Night Opening Show (Hanabi + Hero MegaChain + Goat 2027 + Lancework Text!) =====
      const hues = [0xffd23f, 0xff3b6b, 0x2ee6ff, 0x3ef095, 0xff85c0, 0xffa31a, 0xb87cff];
      const openingEvents = [];
      const addOpen = (t, fn) => openingEvents.push({ t: Math.max(0, t - 1.0), fn });
      const openFlank = (t, style) => addOpen(t, () => {
        spawnFireworkBurst(-34, 42 + randRange(-2, 4), -14, FINALE_PALETTES[Math.floor(rand() * FINALE_PALETTES.length)], 68, style, 0.92);
        spawnFireworkBurst(CITY_X + 26, 72 + randRange(-4, 6), CITY_Z - 18, FINALE_PALETTES[Math.floor(rand() * FINALE_PALETTES.length)], 68, style, 0.95);
        spawnFireworkBurst(MTN_X, 74 + randRange(-3, 5), MTN_Z - 24, FINALE_PALETTES[Math.floor(rand() * FINALE_PALETTES.length)], 70, style, 0.90);
      });
      for (let n = 10; n >= 0; n--) {
        const t = 11.2 - n;
        addOpen(t, () => textShot(textShape(String(n)), 0, 88, [hues[n % 7], hues[n % 7], 0xfff5d4], 0.54, 1.02, 0.95, false));
        if (n % 2 === 0 || n === 1) openFlank(t, n % 4 === 0 ? 'kamuro' : (n === 10 || n === 0 ? 'superHanabi' : (n % 3 === 0 ? 'shiniri' : 'colorShift')));
      }
      // Hero 3-World Skyrockets right after countdown 0!
      addOpen(11.4, () => launchHeroMegaChain(WORLD_CX, 62, -24, null, false));
      addOpen(12.8, () => textShot(textShape('Happy New Year 2027'), 0, 94, hues, 5.2, 7.2, 1.05, true));
      addOpen(13.3, () => shapeShot(goatShape(false, 1.48), -74, 74, [0xffde6a, 0xffaa2b, 0xfff8dc], 3.6, 5.6, 1.15));
      addOpen(13.7, () => shapeShot(goatShape(false, 1.48), 74, 82, [0xffde6a, 0xffaa2b, 0xfff8dc], 3.6, 5.6, 1.15));
      openFlank(15.6, 'superHanabi');
      openFlank(17.8, 'shiniri');
      // 4-Region Pride Salvo over East Sea Hoàng Sa & Trường Sa (no cluttered long sentence!)
      addOpen(19.2, () => {
        spawnFireworkBurst(HS_X, 38, HS_Z, [0xff3b5c, 0xffd166, 0xffffff], 68, 'superHanabi', 0.92);
        spawnFireworkBurst(TS_X, 42, TS_Z, [0xffd166, 0xff3b5c, 0xfff5d6], 70, 'kamuro', 0.95);
      });
      [20.4, 22.6].forEach((t, i) => openFlank(t, ['superHanabi', 'senrin'][i % 2]));
      // Grand Finale: 3-World + East Sea Titan Skyrockets & Rooftop Fountains!
      addOpen(25.2, () => launchHeroMegaChain(WORLD_CX, 64, -26, null, false));
      openingEvents.sort((a, b) => a.t - b.t);

      const openingShow = { active: false, done: false, t: 0, idx: 0, ambientTimer: 0 };
      function startOpeningShow() {
        openingShow.active = true; openingShow.done = false; openingShow.t = 0; openingShow.idx = 0; openingShow.ambientTimer = 0;
      }

      // ===== Secret "Thanh Tiền" Boat Hanabi Finale (NO TEXT! Hero MegaChain + Cute Corgi + Rose + Heart + Sakura + Star + Paw!) =====
      // STRICT RULE: zoom auto-trigger runs ONCE per page load (resets ONLY on reload, NOT replay!).
      // Clicking/tapping the Hero Boat directly can ALWAYS replay this finale.
      let zoomTributeUsed = false;
      const tributeShow = {
        active: false, t: 0, idx: 0, events: [],
        holdZoomTimer: 0,
        camOwning: false, startRadius: 0, startPhi: 1.12, startTheta: 0.22, startTargetY: 20.0, endTheta: 0.22
      };
      function startSecretTribute(fromZoom = false) {
        if (fromZoom) zoomTributeUsed = true;
        textSky.clear(); shapeSky.clear(); clearShellPool();
        chainEvents.length = 0;
        openingShow.active = false; openingShow.done = true; openingShow.ambientTimer = 0;

        tributeShow.active = true; tributeShow.t = 0; tributeShow.idx = 0;
        tributeShow.holdZoomTimer = 0;
        tributeShow.camOwning = true;
        tributeShow.startRadius = camRadius; tributeShow.startPhi = camPhi;
        tributeShow.startTheta = camTheta; tributeShow.startTargetY = targetCenter.y;
        let dTheta = 0.22 - (camTheta % (Math.PI * 2));
        if (dTheta > Math.PI) dTheta -= Math.PI * 2;
        if (dTheta < -Math.PI) dTheta += Math.PI * 2;
        tributeShow.endTheta = camTheta + dTheta;

        const dc = !isDarkMode;
        const roseCols = dc ? [0x9e0b2b, 0xb8860b, 0x7f1111] : [0xffc2d1, 0xff4d73, 0xfff4f0];
        const goldCols = [0xffde6a, 0xffaa2b, 0xfff8dc];
        const cutePals = [roseCols, goldCols, [0xff85c0, 0xfff5e0, 0x2ee6ff], [0xff3b6b, 0xffd23f, 0xfff0f5]];
        const ev = [];
        const addT = (t, fn) => ev.push({ t, fn });

        // Act I (0.2s): MASSIVE Twin-World Hero Skyrockets chase camera glide-out!
        addT(0.2, () => launchHeroMegaChain(WORLD_CX, 62, -24, cutePals, true));
        // Act II (3.7s): GIANT central Chó Corgi flanked by Double Hearts & Roses!
        addT(3.7, () => {
          shapeShot(corgi(dc, 1.98), 0, 56, goldCols, 3.6, 5.8, 1.15);
          shapeShot(doubleHeart(dc, 1.50), -64, 48, roseCols, 3.0, 5.0, 1.18);
          shapeShot(rose(dc, 1.50), 64, 52, roseCols, 3.0, 5.0, 1.18);
        });
        addT(5.2, () => {
          spawnFireworkBurst(-24, 40, -16, [0xff7aa2, 0xfff5e0, 0xffd23f], 70, 'shiniri', 0.92);
          spawnFireworkBurst(CITY_X + 20, 68, CITY_Z - 16, [0xff7aa2, 0xfff5e0, 0xffd23f], 70, 'shiniri', 0.92);
        });
        // Act III (6.9s): Giant twin Roses framing Sakura & Paw Print!
        addT(6.9, () => {
          shapeShot(rose(dc, 1.68), -52, 54, roseCols, 3.0, 5.2, 1.15);
          shapeShot(rose(dc, 1.68), 52, 58, roseCols, 3.0, 5.2, 1.15);
          shapeShot(sakura(dc, 1.58), 0, 60, roseCols, 2.8, 4.8, 1.15);
        });
        addT(8.2, () => {
          shapeShot(paw(dc, 1.32), -76, 40, roseCols, 2.4, 4.2, 1.15);
          shapeShot(paw(dc, 1.32), 76, 48, roseCols, 2.4, 4.2, 1.15);
          spawnFireworkBurst(WORLD_CX, 56, -18, [0xfff0f5, 0xff6b9d, 0xffd76a], 70, 'superHanabi', 0.92);
        });
        // Act IV (10.1s): Second Chó Corgi cameo + Shooting Stars + Twin Hearts!
        addT(10.1, () => {
          shapeShot(corgi(dc, 1.80), -46, 52, goldCols, 3.2, 5.2, 1.15);
          shapeShot(heart(dc, 1.60), 46, 56, roseCols, 3.2, 5.2, 1.15);
          shapeShot(star(dc, 1.42), 0, 68, goldCols, 2.6, 4.4, 1.15);
        });
        addT(11.7, () => {
          spawnFireworkBurst(-40, 44, -12, goldCols, 72, 'superHanabi', 0.96);
          spawnFireworkBurst(WORLD_CX, 58, -16, [0xff85c0, 0xfff5d6, 0x2ee6ff], 70, 'senrin', 0.92);
          spawnFireworkBurst(CITY_X + 34, 74, CITY_Z - 14, goldCols, 72, 'superHanabi', 0.96);
        });
        // Act V (13.6s): SECOND Grand Dual-World Hero Skyrocket Finale!
        addT(13.6, () => {
          launchHeroMegaChain(WORLD_CX, 64, -22, cutePals, true);
          shapeShot(doubleHeart(dc, 1.68), 0, 60, roseCols, 3.4, 5.6, 1.15);
        });
        ev.sort((a, b) => a.t - b.t);
        tributeShow.events = ev;
        if (dc) {
          for (let i = 0; i < Math.min(90, PETAL_COUNT); i++) {
            const p = petals[Math.floor(rand() * PETAL_COUNT)];
            p.x = randRange(-30, 160); p.y = randRange(14, 42); p.z = randRange(-20, 20);
          }
        }
      }

      // ===== MIDNIGHT NEW YEAR GRAND GALA (Solar & Lunar Eve: 15s Countdown + 5-Min 5-Act Symphony!) =====
      const MIDNIGHT_COUNTDOWN_DUR = 15.0;
      const MIDNIGHT_TOTAL_DUR = 315.0;
      const MIDNIGHT_PALETTES = [
        [0xffd666, 0xfff5d6, 0xff4f7b],
        [0xff3b5c, 0xffd166, 0xffffff],
        [0x38bdf8, 0xfff5d6, 0xff85c0],
        [0x3ef095, 0xffd76a, 0x67e8f9],
        [0xffc64d, 0xff8811, 0xfff8dc],
        [0xc084fc, 0xff85c0, 0xffe066]
      ];
      const MIDNIGHT_STYLES = ['superHanabi', 'kamuro', 'shiniri', 'senrin', 'colorShift', 'palm', 'ring', 'crossette'];
      const midnightShow = {
        active: false,
        kind: 'solar',
        year: 2027,
        canChi: 'Đinh Mùi',
        zhCanChi: '丁未',
        t: 0,
        lastCd: 16,
        camOwning: false,
        startRadius: 0, startPhi: 1.04, startTheta: 0.22,
        startTargetX: WORLD_CX, startTargetY: 17.5, startTargetZ: WORLD_CZ,
        endTheta: 0.22,
        waveTimer: 0,
        fanTimer: 0,
        titanTimer: 0,
        rooftopTimer: 0,
        eastSeaTimer: 0,
        shapeTimer: 0,
        lanternTimer: 0,
        sweepCount: 0,
        shapeIdx: 0,
        flagsDone: {},
        onEnd: null,
        onTick: null
      };

      function boostSkyLanterns(cnt = 14) {
        const lim = Math.min(cnt, SKY_LANTERN_COUNT);
        for (let i = 0; i < lim; i++) {
          const sl = skyLanterns[Math.floor(rand() * SKY_LANTERN_COUNT)];
          const regionPick = rand();
          if (regionPick < 0.42) {
            sl.x = randRange(-42, 42); sl.z = randRange(-36, 28);
          } else if (regionPick < 0.76) {
            sl.x = CITY_X + randRange(-40, 42); sl.z = CITY_Z + randRange(-36, 30);
          } else {
            sl.x = MTN_X + randRange(-34, 34); sl.z = MTN_Z + randRange(-26, 22);
          }
          sl.y = randRange(4, 16);
          sl.boost = randRange(1.4, 2.3);
        }
      }

      function emitAllRooftopWaterfalls(pal) {
        const p = pal || MIDNIGHT_PALETTES[Math.floor(rand() * MIDNIGHT_PALETTES.length)];
        if (modernState.rooftopPads && modernState.rooftopPads.length) {
          for (let i = 0; i < modernState.rooftopPads.length; i++) emitRooftopCascade(modernState.rooftopPads[i], p);
        }
        if (mountainState.rooftopPads && mountainState.rooftopPads.length) {
          for (let i = 0; i < mountainState.rooftopPads.length; i++) emitRooftopCascade(mountainState.rooftopPads[i], p);
        }
      }

      function emitMidnightEastSeaPride(strong = false) {
        eastSeaState.beaconBoost = strong ? 2.8 : 2.1;
        launch(HS_X, strong ? 48 : 42, HS_Z, () => {
          emitSuperHanabiCore(HS_X, strong ? 48 : 42, HS_Z, [0xff2e55, 0xffd166, 0xffffff], [0xffd166, 0xff3b5c, 0xfff5d6, 0x67e8f9], strong ? 0.96 : 0.82, strong);
        }, 1.25, strong, strong ? 1.15 : 0.95, eastSeaMortars[0]);
        chainEvents.push({
          at: chainTime + 0.24,
          fn: () => launch(TS_X, strong ? 52 : 44, TS_Z, () => {
            emitSuperHanabiCore(TS_X, strong ? 52 : 44, TS_Z, [0xffd166, 0xff2e55, 0xfff5d6], [0xff2e55, 0xffd166, 0xffffff, 0x38bdf8], strong ? 0.98 : 0.84, strong);
          }, 1.25, strong, strong ? 1.15 : 0.95, eastSeaMortars[1])
        });
      }

      function emitMidnightTripleTitan(palA, palB, palC) {
        titanLiftTimer = Math.max(titanLiftTimer, 11.0);
        megaChainTimer = Math.max(megaChainTimer, 11.0);
        const a = palA || [0xffd873, 0xfff5d6, 0xff5a7a];
        const b = palB || [0x67e8f9, 0xfff5d6, 0xff5ea3];
        const c = palC || [0xffd166, 0xfff5d6, 0x3ef095];
        const cityH = cityHeroMortar, mtnH = mountainHeroMortar;
        launch(18, 60, -30, () => {
          emitSuperHanabiCore(18, 60, -30, a, [0xff4f9a, 0x5ce8ff, 0xb388ff, 0x4effa8, 0xffe066], 1.05, true);
        }, 1.85, true, 1.25, centerHeroMortar);
        launch(cityH.x, 100, cityH.z, () => {
          emitSuperHanabiCore(cityH.x, 100, cityH.z, b, [0xffd873, 0x3ef095, 0xb388ff, 0xff4f9a, 0xffffff], 1.06, true);
          if (modernState.rooftopPads.length) {
            modernState.rooftopPads.forEach((pad, pi) => emitRooftopCascade(pad, MIDNIGHT_PALETTES[pi % MIDNIGHT_PALETTES.length]));
          }
        }, 1.9, true, 1.25, cityH);
        launch(mtnH.x, 92, mtnH.z, () => {
          emitSuperHanabiCore(mtnH.x, 92, mtnH.z, c, [0xffd166, 0x3ef095, 0xff7aa2, 0x67e8f9], 1.04, true);
          if (mountainState.rooftopPads.length) {
            mountainState.rooftopPads.forEach((pad, pi) => emitRooftopCascade(pad, MIDNIGHT_PALETTES[(pi + 2) % MIDNIGHT_PALETTES.length]));
          }
        }, 1.88, true, 1.22, mtnH);
      }

      function emitMidnightCrossFan(dir = 1, pal = null, style = 'kamuro') {
        const pts = isMobile
          ? [[-46, 48, -18], [4, 52, -22], [74, 56, 36], [134, 72, -16], [186, 78, -22], [74, 84, MTN_Z - 14]]
          : [[-56, 48, -18], [-12, 54, -24], [34, 50, -16], [74, 54, 42], [116, 70, -12], [160, 82, -22], [202, 76, -14], [74, 86, MTN_Z - 18]];
        if (dir < 0) pts.reverse();
        const basePal = pal || MIDNIGHT_PALETTES[Math.floor(rand() * MIDNIGHT_PALETTES.length)];
        for (let i = 0; i < pts.length; i++) {
          const [px, py, pz] = pts[i];
          const wp = pal ? basePal : MIDNIGHT_PALETTES[(i + midnightShow.sweepCount) % MIDNIGHT_PALETTES.length];
          const st = style === 'mix' ? MIDNIGHT_STYLES[(i + midnightShow.sweepCount) % MIDNIGHT_STYLES.length] : style;
          chainEvents.push({
            at: chainTime + i * 0.16,
            fn: () => burstShell(px, py, pz, wp, st, i === 0 || i === pts.length - 1 ? 0.96 : 0.70)
          });
        }
        midnightShow.sweepCount++;
      }

      function emitMidnightGoldenCurtain(yBase = 68, spreadHalf = 135, count = null) {
        const n = count || (isMobile ? 5 : 8);
        for (let i = 0; i < n; i++) {
          const u = n <= 1 ? 0.5 : i / (n - 1);
          const wx = WORLD_CX + lerp(-spreadHalf, spreadHalf, u);
          const wy = yBase + Math.sin(u * Math.PI) * 18 + randRange(-4, 4);
          const wz = WORLD_CZ + randRange(-26, 20);
          chainEvents.push({
            at: chainTime + i * 0.12,
            fn: () => burstShell(wx, wy, wz, [0xffd86b, 0xfff6d6, 0xffaa2b], i % 2 === 0 ? 'kamuro' : 'willow', i % 2 === 0 ? 0.95 : 0.68)
          });
        }
        triggerFlash(isDarkMode ? 0.24 : 0.08, 220);
      }

      function getMidnightGreeting(slot) {
        const y = midnightShow.year || 2027;
        const isLunar = midnightShow.kind === 'lunar';
        if (slot === 0) {
          if (currentLang === 'zh-CN') return isLunar ? `${y} 新春快乐` : `${y} 新年快乐`;
          if (currentLang === 'en') return `Happy New Year ${y}`;
          return isLunar ? `Chúc Mừng Năm Mới ${y}` : `Happy New Year ${y}`;
        }
        if (currentLang === 'zh-CN') return isLunar ? `${midnightShow.zhCanChi || ''} 平安喜乐` : `万事顺意 ${y}`;
        if (currentLang === 'en') return isLunar ? `Welcome ${y}` : `Cheers to ${y}`;
        return isLunar ? `Xuân ${midnightShow.canChi || ''} ${y}` : `Chào ${y}!`;
      }

      function snapWorldAssembledForMidnight() {
        clearIntroTimers();
        hasStarted = true;
        isBuilding = true;
        buildTime = BUILD_DONE_AT + 1.5;
        allAsmSettled = true;
        cinematicActive = false;
        bloomUni.value = 12.0;
        cosmicDust.visible = false;
        cosmicDustUni.uActive.value = 0;
        cosmicDustUni.uProgress.value = 1;
        if (extra) extra.visible = true;
        if (modernState.dynamicGrp) modernState.dynamicGrp.visible = true;
        if (mountainState.dynamicGrp) mountainState.dynamicGrp.visible = true;
        if (eastSeaState.dynamicGrp) eastSeaState.dynamicGrp.visible = true;
        for (let i = 0; i < miniIslands.length; i++) { miniIslands[i].group.visible = true; miniIslands[i].group.scale.setScalar(1); }
        for (let i = 0; i < eastSeaState.lacBirds.length; i++) eastSeaState.lacBirds[i].g.visible = true;
        for (let i = 0; i < zoneD.egrets.length; i++) zoneD.egrets[i].g.visible = true;
        petalMesh.visible = petalMode > 0;
        if (heroBoatObj.sigWrap) { heroBoatObj.sigWrap.visible = true; boatSigShown = true; }
        if (zoneD.setStoryVisible) zoneD.setStoryVisible(true);
        if (zoneD.closeStoryMenu) zoneD.closeStoryMenu();
        if (zoneD.countryFireflyMesh) zoneD.countryFireflyMesh.visible = isDarkMode;
        for (let i = 0; i < asmGroups.length; i++) {
          const it = asmGroups[i];
          it.obj.visible = true; it.obj.position.y = it.baseY; it.obj.scale.set(1, 1, 1); it.obj.rotation.y = it.origRy; it.settled = true;
        }
        for (let b = 0; b < instAsmBatches.length; b++) {
          const batch = instAsmBatches[b];
          const items = batch.items;
          for (let i = 0; i < items.length; i++) {
            const it = items[i];
            if (!it.settled) {
              tmpDummy.position.set(it.x, it.y, it.z); tmpDummy.rotation.set(it.rx, it.ry, it.rz); tmpDummy.scale.set(it.sx, it.sy, it.sz);
              tmpDummy.updateMatrix(); batch.mesh.setMatrixAt(i, tmpDummy.matrix); it.settled = true;
            }
          }
          batch.mesh.instanceMatrix.needsUpdate = true;
          batch.allSettled = true;
        }
        for (let i = 0; i < lanternPositions.length; i++) {
          const lp = lanternPositions[i];
          tmpDummy.position.set(lp.x, lp.y, lp.z); tmpDummy.rotation.set(0, 0, 0); tmpDummy.scale.set(0.95, 1.24, 0.95);
          tmpDummy.updateMatrix(); lanternBulbs.setMatrixAt(i, tmpDummy.matrix);
          lanternHalos[i].visible = isDarkMode; lanternHalos[i].position.set(lp.x, lp.y, lp.z);
        }
        lanternBulbs.instanceMatrix.needsUpdate = true;
        flagMesh.visible = true; flagMesh.position.y = 31.2; flagMesh.scale.set(1, 1, 1);
        if (modernState.cityFlagMesh && modernState.cityFlagAnchor) {
          modernState.cityFlagMesh.visible = true; modernState.cityFlagMesh.position.y = modernState.cityFlagAnchor.yTop; modernState.cityFlagMesh.scale.set(1.18, 1.18, 1.18);
        }
        if (mountainState.flagMesh && mountainState.flagAnchor) {
          mountainState.flagMesh.visible = true; mountainState.flagMesh.position.y = mountainState.flagAnchor.yTop; mountainState.flagMesh.scale.set(1.12, 1.12, 1.12);
        }
        if (eastSeaState.hsFlagMesh) { eastSeaState.hsFlagMesh.visible = true; eastSeaState.hsFlagMesh.position.y = 10.1; eastSeaState.hsFlagMesh.scale.set(0.62, 0.62, 0.62); }
        if (eastSeaState.tsFlagMesh) { eastSeaState.tsFlagMesh.visible = true; eastSeaState.tsFlagMesh.position.y = 12.6; eastSeaState.tsFlagMesh.scale.set(0.72, 0.72, 0.72); }
        if (renderer.shadowMap.enabled && !shadowsFrozen) {
          renderer.shadowMap.needsUpdate = true; shadowsFrozen = true;
        }
      }

      function stopMidnightGala() {
        const cb = midnightShow.onEnd;
        midnightShow.active = false;
        midnightShow.camOwning = false;
        midnightShow.onEnd = null;
        midnightShow.onTick = null;
        openingShow.done = true;
        openingShow.ambientTimer = 0;
        if (typeof cb === 'function') { try { cb(); } catch (_) {} }
      }

      function startMidnightGala(kind = 'solar', opts = {}) {
        if (disposed) return;
        const offsetSec = clamp(Number(opts.offsetSec) || 0, 0, MIDNIGHT_TOTAL_DUR - 10);
        // Cancel every competing mode & force Night Mode
        resetShow();
        openingShow.active = false; openingShow.done = true;
        tributeShow.active = false; tributeShow.camOwning = false;
        storyCam.active = false; storyCam.holdChapter = false; storyCam.userOrbitedChapter = false;
        snapWorldAssembledForMidnight();
        applyTheme(true);
        uiPatch({ showBrand: true, showCountdown: true, showHint: false, introState: 'exit' });

        sfxOn = true;
        unlockAudio();
        if (hasMusic && !userMuted) startMusic();

        midnightShow.active = true;
        midnightShow.kind = kind === 'lunar' ? 'lunar' : 'solar';
        midnightShow.year = Number(opts.year) || (new Date().getFullYear());
        midnightShow.canChi = opts.canChi || 'Đinh Mùi';
        midnightShow.zhCanChi = opts.zhCanChi || '丁未';
        midnightShow.t = offsetSec;
        midnightShow.lastCd = offsetSec > 0 ? Math.max(-1, Math.ceil(MIDNIGHT_COUNTDOWN_DUR - offsetSec) + 1) : 16;
        midnightShow.camOwning = true;
        midnightShow.startRadius = camRadius;
        midnightShow.startPhi = camPhi;
        midnightShow.startTheta = camTheta;
        midnightShow.startTargetX = targetCenter.x;
        midnightShow.startTargetY = targetCenter.y;
        midnightShow.startTargetZ = targetCenter.z;
        let dTheta = 0.22 - (camTheta % (Math.PI * 2));
        if (dTheta > Math.PI) dTheta -= Math.PI * 2;
        if (dTheta < -Math.PI) dTheta += Math.PI * 2;
        midnightShow.endTheta = camTheta + dTheta;
        midnightShow.waveTimer = 0;
        midnightShow.fanTimer = 0;
        midnightShow.titanTimer = 0;
        midnightShow.rooftopTimer = 0;
        midnightShow.eastSeaTimer = 0;
        midnightShow.shapeTimer = 0;
        midnightShow.lanternTimer = 0;
        midnightShow.sweepCount = 0;
        midnightShow.shapeIdx = 0;
        midnightShow.flagsDone = {};
        midnightShow.onEnd = typeof opts.onEnd === 'function' ? opts.onEnd : null;
        midnightShow.onTick = typeof opts.onTick === 'function' ? opts.onTick : null;

        boostSkyLanterns(SKY_LANTERN_COUNT);
        if (midnightShow.onTick) {
          try { midnightShow.onTick(midnightShow.t, Math.max(0, Math.ceil(MIDNIGHT_COUNTDOWN_DUR - midnightShow.t)), midnightShow.kind); } catch (_) {}
        }
        // If jumping mid-show (e.g. page opened after 00:00:25 or preview via ?t=...), immediately kick off an impressive salvo!
        if (offsetSec >= MIDNIGHT_COUNTDOWN_DUR) {
          midnightShow.flagsDone.zero = true;
          emitMidnightTripleTitan();
          if (offsetSec >= 18) midnightShow.flagsDone.greet1 = true;
          if (offsetSec >= 40) midnightShow.flagsDone.greet2 = true;
        }
      }

      function updateMidnightShow(dt) {
        if (!midnightShow.active) return;
        midnightShow.t += dt;
        const t = midnightShow.t;
        const cdLeft = Math.max(0, Math.ceil(MIDNIGHT_COUNTDOWN_DUR - t));
        if (midnightShow.onTick) {
          try { midnightShow.onTick(t, cdLeft, midnightShow.kind); } catch (_) {}
        }

        // PRE-ACT (0 - 15s): Wide panorama zoom-out & colossal 15 -> 0 sky countdown!
        if (t < MIDNIGHT_COUNTDOWN_DUR) {
          const n = Math.max(0, Math.min(15, Math.ceil(MIDNIGHT_COUNTDOWN_DUR - t)));
          if (n < midnightShow.lastCd) {
            midnightShow.lastCd = n;
            const col = n <= 5 ? 0xffd23f : hues[n % hues.length];
            textShot(textShape(String(n)), 0, 94, [col, 0xfff5d4, n <= 3 ? 0xff3b5c : col], 0.62, 1.04, 0.72, false);
            if (n === 15) {
              boostSkyLanterns(20);
              emitAllRooftopWaterfalls([0xffd166, 0xfff5d6, 0xff5a7a]);
            }
            if (n >= 11 && n % 2 === 1) {
              burstShell(-42, 52, -18, MIDNIGHT_PALETTES[n % MIDNIGHT_PALETTES.length], 'ring', 0.85);
              burstShell(CITY_X + 36, 76, CITY_Z - 18, MIDNIGHT_PALETTES[(n + 2) % MIDNIGHT_PALETTES.length], 'shiniri', 0.85);
            } else if (n >= 6 && n <= 10) {
              const st = n % 2 === 0 ? 'kamuro' : 'colorShift';
              burstShell(-46, 54, -18, MIDNIGHT_PALETTES[n % MIDNIGHT_PALETTES.length], st, 0.92);
              burstShell(CITY_X + 36, 80, CITY_Z - 18, MIDNIGHT_PALETTES[(n + 1) % MIDNIGHT_PALETTES.length], st, 0.92);
              burstShell(MTN_X, 82, MTN_Z - 20, MIDNIGHT_PALETTES[(n + 3) % MIDNIGHT_PALETTES.length], 'shiniri', 0.88);
              if (n % 2 === 0) emitAllRooftopWaterfalls(MIDNIGHT_PALETTES[n % MIDNIGHT_PALETTES.length]);
            } else if (n >= 1 && n <= 5) {
              triggerFlash(isDarkMode ? (0.14 + (6 - n) * 0.03) : 0.05, 160);
              eastSeaState.beaconBoost = 1.6 + (6 - n) * 0.25;
              emitSuperHanabiCore(-42, 54, -18, MIDNIGHT_PALETTES[n % MIDNIGHT_PALETTES.length], [0xffd873, 0xfff5d6, 0xff4f7b], 0.88, false);
              emitSuperHanabiCore(CITY_X + 36, 80, CITY_Z - 18, MIDNIGHT_PALETTES[(n + 2) % MIDNIGHT_PALETTES.length], [0x67e8f9, 0xfff5d6, 0xff85c0], 0.90, false);
              if (n <= 3) emitAllRooftopWaterfalls([0xffd166, 0xff3b5c, 0xffffff]);
            }
          }
          return;
        }

        // ZERO-HOUR IGNITION (t >= 15.0s)!
        if (!midnightShow.flagsDone.zero) {
          midnightShow.flagsDone.zero = true;
          textShot(textShape('0'), 0, 94, [0xffd666, 0xffffff, 0xff3b5c], 0.82, 1.4, 0.55, false);
          triggerFlash(isDarkMode ? 0.36 : 0.12, 280);
          camShakePower = Math.min(0.65, camShakePower + 0.38);
          emitMidnightTripleTitan();
          emitMidnightEastSeaPride(true);
          emitAllRooftopWaterfalls([0xffd666, 0xff3b5c, 0xffffff]);
          boostSkyLanterns(SKY_LANTERN_COUNT);
        }

        // Act timers
        midnightShow.waveTimer -= dt;
        midnightShow.fanTimer -= dt;
        midnightShow.titanTimer -= dt;
        midnightShow.rooftopTimer -= dt;
        midnightShow.eastSeaTimer -= dt;
        midnightShow.shapeTimer -= dt;
        midnightShow.lanternTimer -= dt;

        // ACT 1 (15s - 60s): Khai Mạc Giao Thừa & Midnight Greetings
        if (t < 60.0) {
          if (t >= 16.4 && !midnightShow.flagsDone.greet1) {
            midnightShow.flagsDone.greet1 = true;
            textShot(textShape(getMidnightGreeting(0)), 0, 96, hues, 6.2, 8.6, 0.95, true);
            if (midnightShow.kind === 'lunar' && midnightShow.year === 2027) {
              shapeShot(goatShape(false, 1.56), -78, 76, [0xffde6a, 0xffaa2b, 0xfff8dc], 4.2, 6.2, 1.0);
              shapeShot(goatShape(false, 1.56), 78, 84, [0xffde6a, 0xffaa2b, 0xfff8dc], 4.2, 6.2, 1.0);
            } else {
              shapeShot(doubleHeart(false, 1.55), -78, 76, [0xff85c0, 0xff3b6b, 0xfff0f5], 4.2, 6.2, 1.0);
              shapeShot(star(false, 1.62), 78, 84, [0xffde6a, 0xfff8dc, 0xffaa2b], 4.2, 6.2, 1.0);
            }
          }
          if (t >= 37.5 && !midnightShow.flagsDone.greet2) {
            midnightShow.flagsDone.greet2 = true;
            textShot(textShape(getMidnightGreeting(1)), 0, 96, [0xffd86b, 0xfff5d6, 0xff4f7b, 0x38bdf8], 5.6, 7.8, 0.95, true);
            emitMidnightGoldenCurtain(76, 130, isMobile ? 5 : 8);
          }
          if (midnightShow.waveTimer <= 0) {
            midnightShow.waveTimer = isMobile ? 2.1 : 1.65;
            const st = MIDNIGHT_STYLES[Math.floor(rand() * MIDNIGHT_STYLES.length)];
            const pal = MIDNIGHT_PALETTES[Math.floor(rand() * MIDNIGHT_PALETTES.length)];
            const pick = rand();
            if (pick < 0.36) spawnFireworkBurst(randRange(-52, 42), randRange(44, 62), randRange(-26, 12), pal, 70, st, 0.92);
            else if (pick < 0.72) spawnFireworkBurst(CITY_X + randRange(-40, 44), randRange(70, 98), CITY_Z + randRange(-24, 16), pal, 70, st, 0.92);
            else spawnFireworkBurst(MTN_X + randRange(-36, 36), randRange(66, 94), MTN_Z + randRange(-24, 10), pal, 70, st, 0.92);
          }
          if (midnightShow.titanTimer <= 0) {
            midnightShow.titanTimer = 14.5;
            emitMidnightTripleTitan();
          }
          if (midnightShow.rooftopTimer <= 0) {
            midnightShow.rooftopTimer = 7.5;
            emitAllRooftopWaterfalls();
          }
          if (midnightShow.eastSeaTimer <= 0) {
            midnightShow.eastSeaTimer = 16.0;
            emitMidnightEastSeaPride(false);
          }
        }
        // ACT 2 (60s - 125s): Japanese Hanabi Masterclass (Liên Hoàn Curtains, Kamuro, Shin-iri, Senrin)
        else if (t < 125.0) {
          if (midnightShow.fanTimer <= 0) {
            midnightShow.fanTimer = isMobile ? 5.0 : 4.2;
            const dir = midnightShow.sweepCount % 2 === 0 ? 1 : -1;
            emitMidnightCrossFan(dir, null, midnightShow.sweepCount % 3 === 0 ? 'kamuro' : 'mix');
          }
          if (midnightShow.waveTimer <= 0) {
            midnightShow.waveTimer = isMobile ? 1.85 : 1.4;
            const jpStyles = ['kamuro', 'shiniri', 'senrin', 'crossette', 'ring', 'palm', 'colorShift'];
            const st = jpStyles[Math.floor(rand() * jpStyles.length)];
            const pal = MIDNIGHT_PALETTES[Math.floor(rand() * MIDNIGHT_PALETTES.length)];
            spawnFireworkBurst(randRange(-52, 200), randRange(50, 94), randRange(-40, 22), pal, 72, st, 0.92);
          }
          if (midnightShow.titanTimer <= 0) {
            midnightShow.titanTimer = 15.0;
            const r = midnightShow.sweepCount % 3;
            if (r === 0) emitMidnightTripleTitan([0xffd86b, 0xfff5d6, 0xffaa2b], [0xffd86b, 0xffffff, 0xff5a7a], [0xffaa2b, 0xfff5d6, 0xffd166]);
            else emitMidnightGoldenCurtain(70, 140, isMobile ? 5 : 8);
          }
          if (midnightShow.rooftopTimer <= 0) {
            midnightShow.rooftopTimer = 8.0;
            emitAllRooftopWaterfalls();
          }
          if (midnightShow.lanternTimer <= 0) {
            midnightShow.lanternTimer = 12.0;
            boostSkyLanterns(12);
          }
        }
        // ACT 3 (125s - 190s): Vũ Khúc 4 Miền & Biển Đảo (Countryside -> City -> Highlands -> Hoàng Sa / Trường Sa)
        else if (t < 190.0) {
          const sub = Math.floor((t - 125.0) / 16.25);
          if (sub === 0) {
            // Đảo Quê Hương: Golden Mai & Peach Blossom Hanabi
            if (midnightShow.waveTimer <= 0) {
              midnightShow.waveTimer = isMobile ? 1.55 : 1.15;
              const pal = rand() > 0.5 ? [0xffd86b, 0xffaa2b, 0xfff5d6] : [0xff85b3, 0xffe5ec, 0xffd166];
              burstShell(randRange(-48, 48), randRange(44, 68), randRange(-32, 22), pal, rand() > 0.4 ? 'kamuro' : 'senrin', 0.9);
            }
          } else if (sub === 1) {
            // Phố Thị Hiện Đại: Neon Cyber & Continuous Rooftop Waterfalls
            if (midnightShow.waveTimer <= 0) {
              midnightShow.waveTimer = isMobile ? 1.55 : 1.15;
              const pal = rand() > 0.5 ? [0x38bdf8, 0xffffff, 0xff5ea3] : [0xc084fc, 0x67e8f9, 0xffe066];
              burstShell(CITY_X + randRange(-48, 48), randRange(70, 102), CITY_Z + randRange(-32, 24), pal, rand() > 0.5 ? 'shiniri' : 'ring', 0.92);
            }
            if (midnightShow.rooftopTimer <= 0) {
              midnightShow.rooftopTimer = 4.2;
              if (modernState.rooftopPads.length) modernState.rooftopPads.forEach((pad, pi) => emitRooftopCascade(pad, MIDNIGHT_PALETTES[pi % MIDNIGHT_PALETTES.length]));
            }
          } else if (sub === 2) {
            // Miền Núi Fansipan: Emerald Jade & Sunrise Gold
            if (midnightShow.waveTimer <= 0) {
              midnightShow.waveTimer = isMobile ? 1.55 : 1.15;
              const pal = rand() > 0.5 ? [0x3ef095, 0xffd166, 0xffffff] : [0xff9f1c, 0xffd166, 0x2ec4b6];
              burstShell(MTN_X + randRange(-44, 44), randRange(66, 98), MTN_Z + randRange(-26, 20), pal, rand() > 0.5 ? 'palm' : 'superHanabi', 0.92);
            }
            if (midnightShow.rooftopTimer <= 0) {
              midnightShow.rooftopTimer = 4.2;
              if (mountainState.rooftopPads.length) mountainState.rooftopPads.forEach((pad, pi) => emitRooftopCascade(pad, [0xffd166, 0x3ef095, 0xffffff]));
            }
          } else {
            // Biển Đảo Hoàng Sa - Trường Sa Pride Finale!
            if (midnightShow.eastSeaTimer <= 0) {
              midnightShow.eastSeaTimer = 4.8;
              emitMidnightEastSeaPride(true);
            }
            if (midnightShow.fanTimer <= 0) {
              midnightShow.fanTimer = 5.4;
              emitMidnightCrossFan(1, [0xff2e55, 0xffd166, 0xffffff], 'superHanabi');
            }
            if (midnightShow.waveTimer <= 0) {
              midnightShow.waveTimer = isMobile ? 1.9 : 1.4;
              burstShell(WORLD_CX + randRange(-70, 70), randRange(54, 88), randRange(-20, 68), [0xff3b5c, 0xffd166, 0xffffff], 'shiniri', 0.9);
            }
          }
        }
        // ACT 4 (190s - 255s): Mưa Hoa Trời & Đèn Đăng (Sky Shapes + Lanterns + Color-Shift Symphony)
        else if (t < 255.0) {
          if (midnightShow.lanternTimer <= 0) {
            midnightShow.lanternTimer = 7.5;
            boostSkyLanterns(18);
          }
          if (midnightShow.shapeTimer <= 0) {
            midnightShow.shapeTimer = 8.0;
            const si = midnightShow.shapeIdx++ % 5;
            const sx = (si % 2 === 0 ? -1 : 1) * 32;
            if (si === 0) shapeShot(sakura(false, 1.72), 0, 78, [0xffa6c9, 0xffe066, 0xfff0f5], 4.2, 6.2, 1.0);
            else if (si === 1) shapeShot(rose(false, 1.70), sx, 76, [0xff3b6b, 0xffc2d1, 0x22c55e], 4.2, 6.2, 1.0);
            else if (si === 2) shapeShot(doubleHeart(false, 1.72), 0, 80, [0xff3b78, 0xffd466, 0xfff0f5], 4.2, 6.2, 1.0);
            else if (si === 3) shapeShot(star(false, 1.74), sx, 82, [0xffe066, 0xffffff, 0xffb3c6], 4.0, 5.8, 1.0);
            else shapeShot(midnightShow.kind === 'lunar' && midnightShow.year === 2027 ? goatShape(false, 1.66) : heart(false, 1.76), 0, 78, [0xffde6a, 0xffaa2b, 0xfff8dc], 4.2, 6.2, 1.0);
          }
          if (midnightShow.waveTimer <= 0) {
            midnightShow.waveTimer = isMobile ? 1.85 : 1.38;
            const pal = MIDNIGHT_PALETTES[Math.floor(rand() * MIDNIGHT_PALETTES.length)];
            burstShell(randRange(-54, 202), randRange(46, 92), randRange(-40, 20), pal, rand() > 0.5 ? 'colorShift' : 'peony', 0.88);
          }
          if (midnightShow.rooftopTimer <= 0) {
            midnightShow.rooftopTimer = 9.0;
            emitAllRooftopWaterfalls();
          }
        }
        // ACT 5 (255s - 315s): 60-SECOND SIÊU ĐẠI KẾT (Unforgettable Escalating Golden Finale!)
        else if (t < MIDNIGHT_TOTAL_DUR) {
          if (t < 276.0) {
            if (midnightShow.fanTimer <= 0) {
              midnightShow.fanTimer = isMobile ? 3.2 : 2.5;
              emitMidnightCrossFan(midnightShow.sweepCount % 2 === 0 ? 1 : -1, null, 'mix');
            }
            if (midnightShow.titanTimer <= 0) {
              midnightShow.titanTimer = 9.5;
              emitMidnightTripleTitan();
            }
            if (midnightShow.rooftopTimer <= 0) {
              midnightShow.rooftopTimer = 5.0;
              emitAllRooftopWaterfalls();
            }
          } else if (t < 296.0) {
            // Non-stop Golden Kamuro Wall & Triple-Region Barrage!
            if (midnightShow.fanTimer <= 0) {
              midnightShow.fanTimer = isMobile ? 3.2 : 2.6;
              emitMidnightGoldenCurtain(72 + (midnightShow.sweepCount % 2) * 14, 146, isMobile ? 6 : 9);
            }
            if (midnightShow.waveTimer <= 0) {
              midnightShow.waveTimer = isMobile ? 1.15 : 0.82;
              const pal = MIDNIGHT_PALETTES[Math.floor(rand() * MIDNIGHT_PALETTES.length)];
              burstShell(randRange(-56, 204), randRange(50, 96), randRange(-36, 28), pal, rand() > 0.5 ? 'shiniri' : 'senrin', 0.92);
            }
            if (midnightShow.eastSeaTimer <= 0) {
              midnightShow.eastSeaTimer = 7.0;
              emitMidnightEastSeaPride(true);
            }
            if (midnightShow.rooftopTimer <= 0) {
              midnightShow.rooftopTimer = 3.8;
              emitAllRooftopWaterfalls([0xffd86b, 0xfff5d6, 0xffaa2b]);
            }
          } else if (t < 308.0) {
            // PEAK CRESCENDO! Stacked Triple-Titan + Closing Sky Greeting!
            if (!midnightShow.flagsDone.closeGreet) {
              midnightShow.flagsDone.closeGreet = true;
              textShot(textShape(getMidnightGreeting(0)), 0, 98, [0xffd86b, 0xffffff, 0xff4f7b, 0x38bdf8], 8.0, 11.5, 0.95, true);
              emitMidnightTripleTitan([0xffd86b, 0xffffff, 0xff3b5c], [0x67e8f9, 0xffffff, 0xffd86b], [0xffd166, 0x3ef095, 0xffffff]);
              emitMidnightEastSeaPride(true);
              emitAllRooftopWaterfalls([0xffd86b, 0xffffff, 0xff4f7b]);
              boostSkyLanterns(SKY_LANTERN_COUNT);
            }
            if (midnightShow.titanTimer <= 0) {
              midnightShow.titanTimer = 4.6;
              emitMidnightGoldenCurtain(78, 150, isMobile ? 6 : 9);
              emitAllRooftopWaterfalls([0xffd86b, 0xfff5d6, 0xffaa2b]);
              triggerFlash(isDarkMode ? 0.28 : 0.08, 220);
            }
            if (midnightShow.waveTimer <= 0) {
              midnightShow.waveTimer = isMobile ? 1.05 : 0.72;
              burstShell(randRange(-56, 204), randRange(52, 98), randRange(-26, 20), [0xffd86b, 0xfff8dc, 0xffaa2b], 'kamuro', 0.95);
            }
          } else {
            // 308-315s: Gentle shimmering golden fallout & drifting lanterns!
            if (!midnightShow.flagsDone.fallout) {
              midnightShow.flagsDone.fallout = true;
              emitMidnightGoldenCurtain(82, 130, isMobile ? 5 : 7);
              boostSkyLanterns(SKY_LANTERN_COUNT);
            }
          }
        } else {
          stopMidnightGala();
        }
      }

      function showUpdate(time, dt) {
        heroBoatObj.wakeL.visible = heroBoatObj.wakeR.visible = false;
        chainTime += dt;
        if (megaChainTimer > 0) megaChainTimer = Math.max(0, megaChainTimer - dt);
        if (titanLiftTimer > 0) titanLiftTimer = Math.max(0, titanLiftTimer - dt);
        for (let i = chainEvents.length - 1; i >= 0; i--) {
          if (chainEvents[i].at <= chainTime) {
            const fn = chainEvents[i].fn;
            chainEvents.splice(i, 1);
            fn();
          }
        }

        if (midnightShow.active) {
          updateMidnightShow(dt);
        } else if (isDarkMode && isBuilding && buildTime >= BUILD_DONE_AT && !tributeShow.active) {
          if (!openingShow.active && !openingShow.done) startOpeningShow();
          if (openingShow.active) {
            openingShow.t += dt;
            while (openingShow.idx < openingEvents.length && openingEvents[openingShow.idx].t <= openingShow.t) {
              openingEvents[openingShow.idx++].fn();
            }
            if (openingShow.t >= 41.5 && openingShow.idx >= openingEvents.length && chainEvents.length === 0) {
              openingShow.active = false; openingShow.done = true; openingShow.ambientTimer = 0;
            }
          } else if (openingShow.done) {
            openingShow.ambientTimer += dt;
            if (openingShow.ambientTimer > 3.4) {
              openingShow.ambientTimer = 0;
              const style = ['superHanabi', 'kamuro', 'shiniri', 'senrin', 'colorShift', 'palm'][Math.floor(rand() * 6)];
              const pick = rand();
              if (pick < 0.34) {
                spawnFireworkBurst(randRange(-42, 42), randRange(38, 52), randRange(-24, 14), FINALE_PALETTES[Math.floor(rand() * FINALE_PALETTES.length)], 68, style, 0.46);
              } else if (pick < 0.68) {
                spawnFireworkBurst(randRange(CITY_X - 42, CITY_X + 46), randRange(66, 94), randRange(-24, 14), FINALE_PALETTES[Math.floor(rand() * FINALE_PALETTES.length)], 68, style, 0.46);
                if (rand() > 0.5 && modernState.rooftopPads.length) {
                  emitRooftopCascade(modernState.rooftopPads[Math.floor(rand() * modernState.rooftopPads.length)], FINALE_PALETTES[Math.floor(rand() * FINALE_PALETTES.length)]);
                }
              } else {
                spawnFireworkBurst(MTN_X + randRange(-32, 32), randRange(62, 86), MTN_Z + randRange(-26, 8), FINALE_PALETTES[Math.floor(rand() * FINALE_PALETTES.length)], 70, style, 0.46);
                if (rand() > 0.5 && mountainState.rooftopPads.length) {
                  emitRooftopCascade(mountainState.rooftopPads[Math.floor(rand() * mountainState.rooftopPads.length)], FINALE_PALETTES[Math.floor(rand() * FINALE_PALETTES.length)]);
                }
              }
            }
          }
        }

        if (tributeShow.active && !midnightShow.active) {
          tributeShow.t += dt;
          while (tributeShow.idx < tributeShow.events.length && tributeShow.events[tributeShow.idx].t <= tributeShow.t) {
            tributeShow.events[tributeShow.idx++].fn();
          }
          if (tributeShow.t >= 28.5 && tributeShow.idx >= tributeShow.events.length && chainEvents.length === 0) {
            tributeShow.active = false; tributeShow.camOwning = false;
          }
        }

        for (let i = 0; i < rockets.length; i++) {
          const r = rockets[i];
          r.s.visible = !!r.done;
          if (!r.done) continue;
          if (r.t < 1) {
            r.t += dt / (r.dur || 1.05);
            const u = Math.min(1, r.t);
            const e = r.isHero ? easeOutQuart(u) : easeOutCubic(u);
            const px = r.isHero ? r.x : lerp(r.m.x, r.x, u);
            const py = r.isHero ? lerp(r.m.y, r.y, e) : (lerp(r.m.y, r.y, e) + Math.sin(u * Math.PI) * 3.8);
            const pz = r.isHero ? r.z : lerp(r.m.z, r.z, u);
            r.s.position.set(px, py, pz);
            if (r.isHero) {
              r.s.scale.setScalar(6.2 * (1.0 - u * 0.25));
              for (let hs = 0; hs < 4; hs++) {
                emitPyroStar(
                  px + randRange(-0.35, 0.35), py - hs * 0.55, pz + randRange(-0.35, 0.35),
                  randRange(-1.4, 1.4), randRange(-4.2, -1.2), randRange(-1.4, 1.4),
                  hs === 0 ? 0xfff8dc : 0xffc64d, hs === 0 ? 2.85 : 2.25, randRange(0.75, 1.25), 2.4, 0.16,
                  hs === 0, true, -1, 0xffd700, -1, -1, 0xff9ec2, true
                );
              }
            } else {
              emitPyroStar(px, py, pz, randRange(-0.8, 0.8), randRange(-1.8, -0.3), randRange(-0.8, 0.8), 0xffcb6b, 1.65, 0.36, 1.4, 0.18, false, true);
            }
          } else if (r.pauseLeft > 0) {
            r.pauseLeft -= dt;
            r.s.position.set(r.x, r.y, r.z);
            const pulse = 1.0 + Math.sin(r.pauseLeft * 36.0) * 0.22;
            r.s.scale.setScalar(3.4 * pulse);
          } else {
            const f = r.done; r.done = null; r.s.visible = false; f();
          }
        }
        const updateMortarFlash = (m) => {
          m.age += dt;
          m.flash.visible = m.age < 0.16; m.smoke.visible = m.age < 1.15;
          m.smoke.position.y = m.y + 0.2 + m.age * 2.2; m.smoke.scale.setScalar(1 + m.age * 2.8);
          m.smoke.material.opacity = 0.34 * Math.max(0, 1 - m.age);
        };
        for (let i = 0; i < mortars.length; i++) updateMortarFlash(mortars[i]);
        for (let i = 0; i < cityMortars.length; i++) updateMortarFlash(cityMortars[i]);
        for (let i = 0; i < mountainMortars.length; i++) updateMortarFlash(mountainMortars[i]);
        for (let i = 0; i < eastSeaMortars.length; i++) updateMortarFlash(eastSeaMortars[i]);
        [centerHeroMortar, cityHeroMortar, mountainHeroMortar].forEach((hm) => {
          hm.age += dt;
          hm.flash.visible = hm.age < 0.24;
          hm.smoke.visible = hm.age < 1.8;
          hm.smoke.position.y = hm.y + 0.5 + hm.age * 3.0;
          hm.smoke.scale.setScalar(1.4 + hm.age * 4.2);
          hm.smoke.material.opacity = 0.42 * Math.max(0, 1 - hm.age / 1.8);
        });
        for (let i = 0; i < skyFlashPool.length; i++) {
          const f = skyFlashPool[i]; if (f.age >= f.dur) { f.sp.visible = false; continue; }
          f.age += dt; const u = f.age / f.dur;
          f.sp.scale.setScalar(f.baseSc * (0.7 + u * 0.65));
          f.sp.material.opacity = f.baseOp * Math.pow(1 - u, 2.0);
        }
        textSky.update(dt); shapeSky.update(dt); updateShellPool(dt);
      }
      function resetShow() {
        openingShow.active = false; openingShow.done = false; openingShow.t = 0; openingShow.idx = 0; openingShow.ambientTimer = 0;
        tributeShow.active = false; tributeShow.t = 0; tributeShow.idx = 0; tributeShow.camOwning = false; tributeShow.holdZoomTimer = 0;
        midnightShow.active = false; midnightShow.camOwning = false; midnightShow.t = 0;
        chainEvents.length = 0; megaChainTimer = 0; titanLiftTimer = 0;
        textSky.clear(); shapeSky.clear(); clearShellPool();
        skyFlashPool.forEach((f) => { f.age = 9; f.sp.visible = false; });
        riverUniforms.uFlashAmt.value = 0; riverUniforms.uFlashAmt2.value = 0;
        rockets.forEach((r) => { r.done = null; r.t = 1; r.pauseLeft = 0; r.isHero = false; r.s.visible = false; });
        mortars.forEach((m) => { m.age = 9; m.flash.visible = m.smoke.visible = false; });
        cityMortars.forEach((m) => { m.age = 9; m.flash.visible = m.smoke.visible = false; });
        mountainMortars.forEach((m) => { m.age = 9; m.flash.visible = m.smoke.visible = false; });
        eastSeaMortars.forEach((m) => { m.age = 9; m.flash.visible = m.smoke.visible = false; });
        cityHeroMortar.age = 9; cityHeroMortar.flash.visible = cityHeroMortar.smoke.visible = false;
        centerHeroMortar.age = 9; centerHeroMortar.flash.visible = centerHeroMortar.smoke.visible = false;
        mountainHeroMortar.age = 9; mountainHeroMortar.flash.visible = mountainHeroMortar.smoke.visible = false;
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
        if (midnightShow.active && midnightShow.t >= 5.5) midnightShow.camOwning = false;
        storyCam.active = false;
        if (storyCam.holdChapter) storyCam.userOrbitedChapter = true;
        targetRadius = clamp(targetRadius + e.deltaY * 0.09, 18, 1600);
        if (storyCam.holdChapter && targetRadius > baseFitRadius * 0.78) { storyCam.holdChapter = false; storyCam.userOrbitedChapter = false; }
      }, { passive: true });

      // =========================================================================
      // 13. SEQUENTIAL INTRO -> PURE 24s MICRO-STARDUST COALESCENCE -> ANIMATE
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
        if (modernState.dynamicGrp) modernState.dynamicGrp.visible = false;
        modernState.metroBoost = 0; modernState.ledPulse = 0;
        if (mountainState.dynamicGrp) mountainState.dynamicGrp.visible = false;
        mountainState.cableBoost = 0; mountainState.gongBoost = 0;
        if (typeof extra !== 'undefined' && extra) extra.visible = false;
        for (let i = 0; i < miniIslands.length; i++) miniIslands[i].group.visible = false;
        for (let i = 0; i < swallows.length; i++) swallows[i].group.visible = false;
        for (let i = 0; i < zoneD.egrets.length; i++) zoneD.egrets[i].g.visible = false;
        petalMesh.visible = false;
        flagMesh.visible = false; flagMesh.scale.set(0.02, 1, 1); flagMesh.position.y = 14.0;
        if (modernState.cityFlagMesh && modernState.cityFlagAnchor) {
          modernState.cityFlagMesh.visible = false;
          modernState.cityFlagMesh.scale.set(0.02, 1.18, 1.18);
          modernState.cityFlagMesh.position.y = modernState.cityFlagAnchor.yBase;
        }
        if (mountainState.flagMesh && mountainState.flagAnchor) {
          mountainState.flagMesh.visible = false;
          mountainState.flagMesh.scale.set(0.02, 1.12, 1.12);
          mountainState.flagMesh.position.y = mountainState.flagAnchor.yBase;
        }
        if (eastSeaState.dynamicGrp) eastSeaState.dynamicGrp.visible = false;
        eastSeaState.beaconBoost = 0;
        for (let i = 0; i < eastSeaState.lacBirds.length; i++) eastSeaState.lacBirds[i].g.visible = false;
        if (eastSeaState.hsFlagMesh) {
          eastSeaState.hsFlagMesh.visible = false;
          eastSeaState.hsFlagMesh.scale.set(0.02, 0.62, 0.62);
          eastSeaState.hsFlagMesh.position.y = 7.6;
        }
        if (eastSeaState.tsFlagMesh) {
          eastSeaState.tsFlagMesh.visible = false;
          eastSeaState.tsFlagMesh.scale.set(0.02, 0.72, 0.72);
          eastSeaState.tsFlagMesh.position.y = 8.6;
        }
        if (heroBoatObj.sigWrap) heroBoatObj.sigWrap.visible = false;
        storyCam.active = false; storyCam.holdChapter = false; storyCam.userOrbitedChapter = false; storyCam.holdT = 0;
        if (zoneD.setStoryVisible) zoneD.setStoryVisible(false);
        if (zoneD.countryFireflyMesh) zoneD.countryFireflyMesh.visible = false;
        lotusMesh.visible = lotusFlameMesh.visible = false; fairyMesh.visible = false; skyLanternMesh.visible = skyLanternFlameMesh.visible = false;
        for (let i = 0; i < childSparklers.length; i++) { childSparklers[i].glow.visible = childSparklers[i].core.visible = false; }
        cosmicDust.visible = true; cosmicDustUni.uActive.value = 0; cosmicDustUni.uProgress.value = 0;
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

      // STRICT SEQUENTIAL INTRO:
      // Text plays in pure deep-space stardust FIRST -> exits completely -> ONLY THEN does 24s full-detail coalescence begin!
      function playIntroAndBuild() {
        resetSceneForBuild();
        cinematicActive = true;
        targetCenter.set(WORLD_CX, 17.5, WORLD_CZ);
        camTheta = -0.38; camPhi = 1.00; targetPhi = 1.00;
        camRadius = clamp(baseFitRadius * 0.80, 48, 1600);
        targetRadius = camRadius;
        hintDismissed = false;
        uiPatch({ showBrand: false, showCountdown: false, showHint: false, introState: 'reset' });

        introTimers.push(trackTimeout(() => {
          uiPatch({ introState: 'show' });
        }, 80));

        introTimers.push(trackTimeout(() => {
          uiPatch({ introState: 'exit' });
        }, 2250));

        // Wait until the CSS exit transition finishes completely BEFORE launching 24s pure micro-stardust coalescence!
        introTimers.push(trackTimeout(() => {
          isBuilding = true;
        }, 3250));

        introTimers.push(trackTimeout(() => {
          uiPatch({ showBrand: true, showCountdown: true });
          if (zoneD.setStoryVisible) zoneD.setStoryVisible(true);
        }, 4200));

        introTimers.push(trackTimeout(() => {
          if (!hintDismissed) uiPatch({ showHint: true });
        }, 27600));

        introTimers.push(trackTimeout(() => dismissHint(), 35600));
      }

      function triggerStart(withMusic) {
        sfxOn = !!withMusic; if (sfxOn) unlockAudio();
        if (hasStarted) return;
        hasStarted = true;
        if (withMusic) { userMuted = false; startMusic(); } else userMuted = true;
        playIntroAndBuild();
      }

      let lastTime = performance.now(), elapsed = 0, smoothDt = 0.016, fairyTick = -1;
      const boatNdc = new THREE.Vector3();
      function animate(now) {
        if (disposed || isPageHidden) { rafId = 0; return; }
        rafId = requestAnimationFrame(animate);
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
        smoothDt += (dt - smoothDt) * 0.22;
        lastTime = now; elapsed += dt; const time = elapsed;

        if (isBuilding) buildTime += dt * (buildTime < BUILD_DONE_AT ? BUILD_SPEED_SCALE : 1.0);
        // Pure dust gathers freely during 0..3.6s; individual landmarks emerge piece-by-piece across 3.6..20.4s!
        const asmT = isBuilding ? Math.max(0, buildTime - 3.6) / 2.05 : 0;
        const dustP = isBuilding ? clamp(buildTime / BUILD_DONE_AT, 0, 1) : 0;
        cosmicDustUni.uTime.value = time;
        cosmicDustUni.uActive.value = isBuilding ? 1.0 : 0.0;
        cosmicDustUni.uProgress.value = dustP;
        cosmicDust.visible = !isBuilding || buildTime < BUILD_DONE_AT + 0.6;

        updateMusicEnvelope(dt);
        riverUniforms.uTime.value = time;
        riverUniforms.uFlashAmt.value = Math.max(0, riverUniforms.uFlashAmt.value - dt * 0.40);
        riverUniforms.uFlashAmt2.value = Math.max(0, riverUniforms.uFlashAmt2.value - dt * 0.40);
        vnFlagUniforms.uTime.value = time + Math.sin(time * 0.7) * 0.45;
        bloomUni.value = asmT;

        // SILKY C2 SMOOTHERSTEP CAMERA CURVES (full 24s 3-world vista sweep + zero-jitter Story Tour sway!)
        if (midnightShow.camOwning && midnightShow.active) {
          const mp = clamp(midnightShow.t / 4.8, 0, 1);
          const em = smootherstep(mp);
          const wideR = clamp(baseFitRadius * 1.24, 58, 1600);
          camRadius = lerp(midnightShow.startRadius, wideR, em);
          targetRadius = camRadius;
          camPhi = lerp(midnightShow.startPhi, 1.08, em);
          targetPhi = camPhi;
          if (mp < 1) {
            camTheta = lerp(midnightShow.startTheta, midnightShow.endTheta, em);
            targetCenter.set(
              lerp(midnightShow.startTargetX, WORLD_CX, em),
              lerp(midnightShow.startTargetY, 28.0, em),
              lerp(midnightShow.startTargetZ, WORLD_CZ, em)
            );
          } else {
            camTheta += 0.030 * smoothDt;
            targetCenter.set(WORLD_CX, 28.0 + Math.sin(midnightShow.t * 0.09) * 2.2, WORLD_CZ);
          }
        } else if (tributeShow.camOwning && tributeShow.active) {
          const gp = clamp(tributeShow.t / 3.8, 0, 1);
          const eg = smootherstep(gp);
          camRadius = lerp(tributeShow.startRadius, clamp(baseFitRadius * 1.02, 48, 1600), eg);
          targetRadius = camRadius;
          camPhi = lerp(tributeShow.startPhi, 1.04, eg);
          targetPhi = camPhi;
          camTheta = lerp(tributeShow.startTheta, tributeShow.endTheta, eg);
          targetCenter.y = lerp(tributeShow.startTargetY, 17.5, eg);
          targetCenter.x = lerp(targetCenter.x, WORLD_CX, Math.min(1, smoothDt * 2.4));
          targetCenter.z = lerp(targetCenter.z, WORLD_CZ, Math.min(1, smoothDt * 2.4));
          if (gp >= 1) tributeShow.camOwning = false;
        } else if (cinematicActive && isBuilding) {
          const p = clamp(buildTime / BUILD_DONE_AT, 0, 1), e = smootherstep(p);
          camTheta = lerp(-0.38, 0.22, e);
          camPhi = lerp(1.00, 1.04, e); targetPhi = camPhi;
          camRadius = clamp(baseFitRadius * lerp(0.80, 1.0, e), 48, 1600); targetRadius = camRadius;
          targetCenter.set(WORLD_CX, lerp(15.5, 17.5, e), WORLD_CZ);
          if (p >= 1) cinematicActive = false;
        } else if (storyCam.active) {
          storyCam.t += smoothDt;
          const sp = clamp(storyCam.t / storyCam.dur, 0, 1), se = smootherstep(sp);
          camTheta = lerp(storyCam.sTheta, storyCam.eTheta, se);
          camPhi = lerp(storyCam.sPhi, storyCam.ePhi, se); targetPhi = camPhi;
          camRadius = clamp(lerp(storyCam.sRad, storyCam.eRad, se), 18, 1200); targetRadius = camRadius;
          targetCenter.set(
            lerp(storyCam.sTx, storyCam.eTx, se),
            lerp(storyCam.sTy, storyCam.eTy, se),
            lerp(storyCam.sTz, storyCam.eTz, se)
          );
          if (sp >= 1) { storyCam.active = false; storyCam.holdT = 0; }
        } else if (!isDragging) {
          if (storyCam.holdChapter && !storyCam.userOrbitedChapter) {
            storyCam.holdT += smoothDt;
            const ramp = smootherstep(clamp(storyCam.holdT / 1.8, 0, 1));
            const goalTh = storyCam.baseTheta + Math.sin(storyCam.holdT * 0.26) * 0.24 * ramp;
            const goalPh = storyCam.basePhi + Math.sin(storyCam.holdT * 0.19) * 0.022 * ramp;
            camTheta += (goalTh - camTheta) * Math.min(1, smoothDt * 3.8);
            camPhi += (goalPh - camPhi) * Math.min(1, smoothDt * 3.8);
            targetPhi = camPhi;
            camRadius += (targetRadius - camRadius) * Math.min(1, smoothDt * 5.0);
          } else {
            camTheta += (storyCam.holdChapter ? 0 : (hasStarted ? 0.050 : 0.042)) * smoothDt + thetaVel;
            thetaVel *= Math.pow(0.04, smoothDt);
            camPhi += (targetPhi - camPhi) * Math.min(1, smoothDt * 6.2);
            camRadius += (targetRadius - camRadius) * Math.min(1, smoothDt * 5.4);
            if (!tributeShow.active && !midnightShow.active && !storyCam.holdChapter) {
              const restTy = titanLiftTimer > 0 ? 31.0 : 17.5;
              targetCenter.x += (WORLD_CX - targetCenter.x) * Math.min(1, smoothDt * 1.5);
              targetCenter.y += (restTy - targetCenter.y) * Math.min(1, smoothDt * 1.35);
              targetCenter.z += (WORLD_CZ - targetCenter.z) * Math.min(1, smoothDt * 1.5);
            }
          }
        } else {
          camPhi += (targetPhi - camPhi) * Math.min(1, smoothDt * 8.0);
          camRadius += (targetRadius - camRadius) * Math.min(1, smoothDt * 7.5);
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

        // Secret Easter Egg Detector: ONCE per page load on manual zoom-in on "Thanh Tiền" Hero Boat (~0.60s hold)
        if (!zoomTributeUsed && isBuilding && buildTime >= BUILD_DONE_AT && !tributeShow.active && !midnightShow.active && !isDragging && !storyCam.active && !storyCam.holdChapter) {
          if (camRadius < baseFitRadius * 0.56) {
            boatNdc.set(HERO_BOAT_BASE_X, 1.5, riverZ(HERO_BOAT_BASE_X) - 3.45).project(camera);
            if (Math.abs(boatNdc.x) < 0.50 && Math.abs(boatNdc.y) < 0.50) {
              tributeShow.holdZoomTimer += dt;
              if (tributeShow.holdZoomTimer >= 0.60) startSecretTribute(true);
            } else {
              tributeShow.holdZoomTimer = Math.max(0, tributeShow.holdZoomTimer - dt);
            }
          } else {
            tributeShow.holdZoomTimer = 0;
          }
        }

        // Gate extras (waterfalls, koi, spring insects, bronze uplights) so zero flashes appear pre-dust!
        if (typeof extra !== 'undefined' && extra) extra.visible = isBuilding && buildTime >= 16.5;
        if (isBuilding && buildTime >= 16.5) extrasUpdate(time, dt);

        // Smooth C2 Smootherstep Group Materialization synced to 24s Pure Micro-Stardust (via asmT!)
        if (isBuilding && !allAsmSettled) {
          let pending = 0;
          for (let i = 0; i < asmGroups.length; i++) {
            const it = asmGroups[i]; if (it.settled) continue;
            const p = (asmT - it.delay) / it.duration;
            if (p <= 0) { it.obj.visible = false; pending++; continue; }
            if (p >= 1) { it.obj.visible = true; it.obj.position.y = it.baseY; it.obj.scale.set(1, 1, 1); it.obj.rotation.y = it.origRy; it.settled = true; continue; }
            pending++; const es = smootherstep(p);
            if (es < 0.012) { it.obj.visible = false; continue; }
            it.obj.visible = true;
            if (it.mode === 'spiralRise') {
              const sc = clamp(es, 0.001, 1);
              it.obj.position.y = it.baseY - (1 - es) * 14.0;
              it.obj.rotation.y = it.origRy + (1 - es) * 0.22;
              it.obj.scale.set(sc, clamp(0.15 + 0.85 * es, 0.001, 1), sc);
            } else if (it.mode === 'bridgeSpan') {
              // Physically spans outward from pylons to join both anchor islands cleanly!
              const span = clamp(es, 0.001, 1);
              it.obj.position.y = it.baseY - (1 - es) * 1.4;
              it.obj.scale.set(clamp(0.4 + 0.6 * span, 0.001, 1), clamp(0.25 + 0.75 * span, 0.001, 1), span);
            } else if (it.mode === 'rise') {
              const spring = 1 - Math.exp(-5.4 * p) * Math.cos(4.2 * p);
              const sc = clamp(es, 0.001, 1);
              it.obj.position.y = it.baseY - (1 - clamp(spring, 0, 1.04)) * 3.6;
              it.obj.scale.setScalar(sc);
            } else if (it.mode === 'growY') {
              it.obj.position.y = it.baseY;
              it.obj.scale.set(clamp(es * 0.85 + 0.15 * es, 0.001, 1), clamp(es, 0.001, 1), clamp(es * 0.85 + 0.15 * es, 0.001, 1));
            } else {
              it.obj.position.y = it.baseY;
              it.obj.scale.setScalar(clamp(es, 0.001, 1));
            }
          }
          for (let b = 0; b < instAsmBatches.length; b++) {
            const batch = instAsmBatches[b]; if (batch.allSettled) continue;
            let bp = 0, dirty = false; const items = batch.items;
            for (let i = 0; i < items.length; i++) {
              const it = items[i]; if (it.settled) continue;
              const p = (asmT - it.delay) / it.dur;
              if (p <= 0) { bp++; continue; }
              dirty = true;
              if (p >= 1) {
                tmpDummy.position.set(it.x, it.y, it.z); tmpDummy.rotation.set(it.rx, it.ry, it.rz); tmpDummy.scale.set(it.sx, it.sy, it.sz);
                tmpDummy.updateMatrix(); batch.mesh.setMatrixAt(i, tmpDummy.matrix); it.settled = true; continue;
              }
              bp++; const eq = clamp(smootherstep(p), 0.01, 1);
              tmpDummy.position.set(it.x, it.y - (1 - eq) * 0.8, it.z);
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

        // Act 4 Hoisting ALL 5 Vietnamese Flags (Countryside, Landmark 81, Fansipan, Hoàng Sa & Trường Sa!)
        if (isBuilding && buildTime >= 17.8) {
          flagMesh.visible = true;
          const eh = easeOutCubic(clamp((buildTime - 17.8) / 3.4, 0, 1));
          flagMesh.position.y = lerp(14.0, 31.2, eh);
          flagMesh.scale.set(clamp(0.18 + eh * 0.82, 0.1, 1), 1, 1);
        }
        if (isBuilding && buildTime >= 18.0 && modernState.cityFlagMesh && modernState.cityFlagAnchor) {
          const cfa = modernState.cityFlagAnchor;
          modernState.cityFlagMesh.visible = true;
          const ehc = easeOutCubic(clamp((buildTime - 18.0) / 3.4, 0, 1));
          modernState.cityFlagMesh.position.y = lerp(cfa.yBase, cfa.yTop, ehc);
          modernState.cityFlagMesh.scale.set(clamp(0.18 + ehc * 1.0, 0.1, 1.18), 1.18, 1.18);
        }
        if (isBuilding && buildTime >= 18.2 && mountainState.flagMesh && mountainState.flagAnchor) {
          const mfa = mountainState.flagAnchor;
          mountainState.flagMesh.visible = true;
          const ehm = easeOutCubic(clamp((buildTime - 18.2) / 3.4, 0, 1));
          mountainState.flagMesh.position.y = lerp(mfa.yBase, mfa.yTop, ehm);
          mountainState.flagMesh.scale.set(clamp(0.18 + ehm * 0.94, 0.1, 1.12), 1.12, 1.12);
        }
        if (isBuilding && buildTime >= 18.4 && eastSeaState.hsFlagMesh) {
          eastSeaState.hsFlagMesh.visible = true;
          const ehh = easeOutCubic(clamp((buildTime - 18.4) / 3.2, 0, 1));
          eastSeaState.hsFlagMesh.position.y = lerp(7.6, 10.1, ehh);
          eastSeaState.hsFlagMesh.scale.set(clamp(0.12 + ehh * 0.50, 0.08, 0.62), 0.62, 0.62);
        }
        if (isBuilding && buildTime >= 18.6 && eastSeaState.tsFlagMesh) {
          eastSeaState.tsFlagMesh.visible = true;
          const eht = easeOutCubic(clamp((buildTime - 18.6) / 3.2, 0, 1));
          eastSeaState.tsFlagMesh.position.y = lerp(8.6, 12.6, eht);
          eastSeaState.tsFlagMesh.scale.set(clamp(0.14 + eht * 0.58, 0.08, 0.72), 0.72, 0.72);
        }
        if (!boatSigShown && isBuilding && buildTime >= 17.6 && heroBoatObj.sigWrap) {
          heroBoatObj.sigWrap.visible = true; boatSigShown = true;
        }

        // Hoi An Lanterns (smooth damped easeOutQuart synced via asmT)
        if (isBuilding && asmT > 5.0) {
          for (let i = 0; i < lanternPositions.length; i++) {
            const lp = lanternPositions[i], lpAge = (asmT - lp.delay) / 0.85; if (lpAge <= 0) continue;
            const sc = clamp(easeOutQuart(Math.min(1, lpAge)), 0.01, 1.0), sw = Math.sin(time * 2.1 + lp.phase) * 0.14;
            tmpDummy.position.set(lp.x + sw, lp.y, lp.z); tmpDummy.rotation.set(0, 0, sw * 1.2);
            tmpDummy.scale.set(0.95 * sc, 1.24 * sc, 0.95 * sc); tmpDummy.updateMatrix(); lanternBulbs.setMatrixAt(i, tmpDummy.matrix);
            lanternHalos[i].visible = isDarkMode && lpAge > 0.25; lanternHalos[i].position.set(lp.x + sw, lp.y, lp.z);
          }
          lanternBulbs.instanceMatrix.needsUpdate = true;
        }

        // Calm moored Hero Boat + 2-lane collision-free merchant sampans
        if (isBuilding && buildTime > 15.8) {
          heroBoat.position.set(HERO_BOAT_BASE_X, 0.06 + Math.sin(time * 1.5) * 0.065, riverZ(HERO_BOAT_BASE_X) - 3.45);
          heroBoat.rotation.set(Math.sin(time * 1.2) * 0.016, -Math.atan(riverSlope(HERO_BOAT_BASE_X)), Math.sin(time * 1.0) * 0.01);

          for (let i = 0; i < activeBoats.length; i++) {
            const b = activeBoats[i];
            b.x += b.spd * b.dir * dt;
            if (b.x > 58) b.x -= 116;
            if (b.x < -58) b.x += 116;
            if (buildTime > 18.0) b.obj.group.scale.setScalar(b.sc * clamp((58 - Math.abs(b.x)) / 6.5, 0.001, 1));
            const slope = riverSlope(b.x);
            b.obj.group.position.set(b.x, 0.04 + Math.sin(time * 2.1 + i) * 0.07, riverZ(b.x) + b.zOff);
            b.obj.group.rotation.y = (b.dir > 0 ? -Math.atan(slope) : Math.PI - Math.atan(slope));
            b.obj.wakeL.scale.x = 0.82 + Math.sin(time * 5.0 + i) * 0.22;
            b.obj.wakeR.scale.x = 0.82 + Math.cos(time * 5.0 + i) * 0.22;
          }
          // Index 0 is the moored Hero Boat oarsman - rests oar naturally across lap/gunwale!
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
        if (isBuilding && buildTime > 18.0) {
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
            } else if (sp.role === 'pray') {
              const bow = Math.max(0, Math.sin(time * 1.05 + sp.phase));
              sp.group.rotation.x = 0.08 + bow * 0.24;
              sp.armL.rotation.x = -1.05; sp.armR.rotation.x = -1.05;
              sp.armL.rotation.z = -0.25; sp.armR.rotation.z = 0.25;
            } else {
              sp.armR.rotation.z = -0.28 + Math.sin(time * 2.4 + sp.phase) * 0.18;
            }
          }
        }

        // Hearth, Lion Dance, Drum, Cây Nêu, Firecrackers & Village Dog Tail
        if (isBuilding && buildTime > 18.0) {
          const hb = 1 + (zoneD.hearthBoost || 0) * 0.9;
          const fl = (0.8 + Math.sin(time * 16.0) * 0.2) * (1 + (zoneD.hearthBoost || 0) * 0.45);
          fireCore.scale.set(fl, (0.9 + Math.cos(time * 19.0) * 0.26) * hb, fl);
          hearthLight.intensity = isDarkMode ? (1.9 + Math.sin(time * 13.0) * 0.45) * hb : (0.35 + (zoneD.hearthBoost || 0) * 1.1);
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
        const spNight = isDarkMode && isBuilding && buildTime > 18.2;
        for (let i = 0; i < childSparklers.length; i++) {
          const cs = childSparklers[i];
          cs.glow.visible = cs.core.visible = spNight;
          if (spNight) {
            const flick = 0.75 + 0.5 * Math.abs(Math.sin(time * 24.0 + cs.phase));
            cs.glow.scale.setScalar(1.35 * flick); cs.core.scale.setScalar(0.85 * flick);
          }
        }
        if (isDarkMode && isBuilding && buildTime >= 17.6) {
          fairyMesh.visible = true;
          const ft = Math.floor(time * 20);
          if (ft !== fairyTick) {
            fairyTick = ft;
            for (let i = 0; i < FAIRY_COUNT; i++) {
              const fd = fairyData[i];
              const tw = 0.65 + 0.55 * Math.sin(time * fd.spd + fd.phase);
              tmpDummy.position.set(fd.x, fd.y, fd.z); tmpDummy.rotation.set(0, 0, 0); tmpDummy.scale.setScalar(tw);
              tmpDummy.updateMatrix(); fairyMesh.setMatrixAt(i, tmpDummy.matrix);
            }
            fairyMesh.instanceMatrix.needsUpdate = true;
          }
        } else fairyMesh.visible = false;

        const stActive = isBuilding && buildTime > 18.2;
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

        const showMini = isBuilding && buildTime >= 18.6;
        for (let i = 0; i < miniIslands.length; i++) {
          const mi = miniIslands[i]; mi.group.visible = showMini;
          if (!showMini) continue;
          mi.ang += mi.spd * dt;
          mi.group.position.set(WORLD_CX + Math.cos(mi.ang) * mi.r, mi.y + Math.sin(time * 1.2 + i) * 1.2, WORLD_CZ + Math.sin(mi.ang) * mi.r * 0.76);
          mi.group.rotation.y += 0.1 * dt;
          mi.group.scale.setScalar(clamp(smootherstep((buildTime - 18.6) / 2.2), 0.01, 1.0));
        }

        if (isDarkMode && isBuilding && buildTime > 18.8) {
          lotusMesh.visible = lotusFlameMesh.visible = true;
          for (let i = 0; i < LOTUS_COUNT; i++) {
            const lt = lotusItems[i]; lt.x += lt.spd * dt; if (lt.x > 58) lt.x = -58;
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
          skyLanternMesh.visible = skyLanternFlameMesh.visible = true;
          for (let i = 0; i < SKY_LANTERN_COUNT; i++) {
            const sl = skyLanterns[i];
            sl.y += (sl.spd + (sl.boost || 0) * 1.4) * dt;
            if (sl.boost) sl.boost = Math.max(0, sl.boost - dt * 0.25);
            if (sl.y > 68) sl.y = 4 + rand() * 4;
            const lx = sl.x + Math.sin(time * 0.65 + sl.phase) * 1.8;
            const lz = sl.z + Math.cos(time * 0.55 + sl.phase) * 1.4;
            const sw = Math.sin(time * 1.1 + sl.phase) * 0.08;
            tmpDummy.position.set(lx, sl.y, lz);
            tmpDummy.rotation.set(0, sl.phase, sw);
            tmpDummy.scale.setScalar(sl.sc || 1.05);
            tmpDummy.updateMatrix(); skyLanternMesh.setMatrixAt(i, tmpDummy.matrix);
            const flk = 0.85 + Math.sin(time * 12.0 + sl.phase * 2.3) * 0.25;
            tmpDummy.position.set(lx, sl.y - 0.14 * (sl.sc || 1.05), lz);
            tmpDummy.rotation.set(0, time * 0.8, 0);
            tmpDummy.scale.set(0.85, flk * 1.15, 0.85);
            tmpDummy.updateMatrix(); skyLanternFlameMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          skyLanternMesh.instanceMatrix.needsUpdate = true;
          skyLanternFlameMesh.instanceMatrix.needsUpdate = true;
        } else { lotusMesh.visible = lotusFlameMesh.visible = false; skyLanternMesh.visible = skyLanternFlameMesh.visible = false; }
        // Gently soften moon halo when sky text shows so fireworks & letters pop cleanly
        if (tetMoonHalo) tetMoonHalo.material.opacity += (((openingShow.active || tributeShow.active || midnightShow.active) ? 0.11 : 0.26) - tetMoonHalo.material.opacity) * Math.min(1, dt * 2.0);

        if (!isDarkMode) {
          springSun.rotation.y += 0.04 * dt;
          for (let i = 0; i < springClouds.length; i++) {
            const cl = springClouds[i]; cl.ang += cl.spd * dt; const cy = cl.baseY + Math.sin(time * 0.3 + cl.phase) * 1.8;
            cl.group.position.set(Math.cos(cl.ang) * cl.rad, cy, Math.sin(cl.ang) * cl.rad); cl.group.lookAt(0, cy, 0);
          }
          const showSw = isBuilding && buildTime >= 18.2;
          for (let i = 0; i < swallows.length; i++) {
            const sw = swallows[i]; sw.group.visible = showSw;
            if (!showSw) continue;
            sw.ang += sw.spd * (1 + sw.boost * 1.4) * dt; sw.boost = Math.max(0, sw.boost - dt * 0.7);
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

        const showPetals = petalMode > 0 && isBuilding && buildTime >= 17.5;
        petalMesh.visible = showPetals;
        if (showPetals) {
          const whirl = (!isDarkMode && isBuilding && buildTime >= BUILD_DONE_AT && buildTime < BUILD_DONE_AT + FINALE_DURATION) ? 2.3 : (tributeShow.active && !isDarkMode ? 2.0 : 1.0);
          const mult = (petalMode === 2 ? 1.85 : 1.0) * whirl;
          for (let i = 0; i < PETAL_COUNT; i++) {
            const p = petals[i]; p.y -= p.vy * mult * dt;
            p.x += (Math.sin(time * 0.9 + p.phase) * p.drift + windSway * 0.45) * mult * dt;
            p.z += Math.cos(time * 0.8 + p.phase) * p.drift * 0.85 * mult * dt;
            if (p.y < -3) { p.y = 48 + rand() * 6; p.x = randRange(-66, 66); p.z = randRange(-66, 66); }
            tmpDummy.position.set(p.x, p.y, p.z); tmpDummy.rotation.set(time * 1.6 + p.phase, time * 1.2, p.phase);
            tmpDummy.scale.setScalar(p.sc); tmpDummy.updateMatrix(); petalMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          petalMesh.instanceMatrix.needsUpdate = true;
        }

        updateZoneD(time, dt, windSway);
        lateFx(time, dt);
        renderer.render(scene, camera);
      }

      // Auto-stagger every landmark sequentially & sample TRUE world vertices across ALL 3 islands!
      schedulePiecewiseAssembly();
      buildCosmicDustFromScene();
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
          if (isDarkMode && isBuilding && buildTime >= BUILD_DONE_AT && !openingShow.done && !openingShow.active && !tributeShow.active && !midnightShow.active) {
            startOpeningShow();
          }
        },
        startMidnightGala(kind, opts) { if (!disposed) startMidnightGala(kind, opts); },
        stopMidnightGala() { if (!disposed && midnightShow.active) stopMidnightGala(); },
        isMidnightActive() { return !!midnightShow.active; },
        setLang(lang) { if (!disposed) { currentLang = lang || 'vi'; if (zoneD.updateStoryLang) zoneD.updateStoryLang(); } },
        triggerCelebration() {
          if (disposed) return;
          if (isDarkMode) {
            for (let i = 0; i < Math.min(8, SKY_LANTERN_COUNT); i++) {
              const sl = skyLanterns[Math.floor(rand() * SKY_LANTERN_COUNT)];
              sl.x = randRange(-26, 26); sl.z = randRange(-22, 18); sl.y = randRange(5, 11); sl.boost = 1.6;
            }
            launchHeroMegaChain(WORLD_CX, 64, -22, null, false);
          } else {
            triggerCelebrationBurst();
            trackTimeout(triggerCelebrationBurst, 260);
          }
        },
        cycleParticle() {
          if (disposed) return;
          petalMode = (petalMode + 1) % 3; petalMesh.visible = petalMode > 0; uiPatch({ particleMode: petalMode });
        },
        setUserVolume(v, resumeIfPaused = false) {
          if (disposed) return;
          userVol = clamp(v, 0, 1);
          if (resumeIfPaused && hasStarted && hasMusic && userVol > 0.01 && (!isMusicPlaying || isMusicFadingOut)) {
            userMuted = false;
            sfxOn = true;
            unlockAudio();
            startMusic();
          } else {
            applyMusicGain();
          }
        },
        toggleAudio() {
          if (disposed) return;
          if (!hasMusic) { sfxOn = !sfxOn; if (sfxOn) unlockAudio(); return; }
          if (isMusicPlaying && !isMusicFadingOut) {
            userMuted = true;
            stopMusic();
          } else {
            userMuted = false;
            sfxOn = true;
            unlockAudio();
            startMusic();
          }
        },
        dispose() {
          if (disposed) return; disposed = true;
          if (zoneD.storyDispose) zoneD.storyDispose();
          try { toast.remove(); } catch (_) {}
          try {
            if (compNode) compNode.disconnect();
            if (masterGain) masterGain.disconnect();
            if (reverbNode) reverbNode.disconnect();
            if (wetGain) wetGain.disconnect();
          } catch (_) {}
          if (ac && !(bgMusic && bgMusic.__tmBridge && bgMusic.__tmBridge.ac === ac)) {
            try { ac.close(); } catch (_) {}
          }
          ac = null;
          clearIntroTimers();
          if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
          activeTimeouts.forEach((id) => clearTimeout(id)); activeTimeouts.clear();
          activeIntervals.forEach((id) => clearInterval(id)); activeIntervals.clear();
          trackedListeners.forEach(([t, type, fn, opts]) => { try { t.removeEventListener(type, fn, opts); } catch (_) {} });
          trackedListeners.length = 0;
          try {
            isMusicPlaying = false; isMusicFadingOut = false; musicPlayToken++;
            bgMusic.pause();
            if (bgMusic.__tmBridge && bgMusic.__tmBridge.mg) bgMusic.__tmBridge.mg.gain.value = 1.0;
          } catch (_) {}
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