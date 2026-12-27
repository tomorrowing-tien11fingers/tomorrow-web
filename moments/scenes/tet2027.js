/* TOMORROW Moments - Tet Dinh Mui 2027: "Dao Xuan Dat Viet"
 * Stylized Low-Poly 3D Diorama (flatShading: true) with GPU water & flag shaders,
 * strict InstancedMesh batching, zero per-frame allocations, and full dispose().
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
      // 1. DETERMINISTIC PRNG, EASING & SHARED CACHES
      // =========================================================================
      let seed = 20270206;
      function rand() {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      }
      function randRange(a, b) { return a + (b - a) * rand(); }
      function clamp(v, min, max) { return v < min ? min : v > max ? max : v; }
      function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
      function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
      function easeOutBack(t) {
        const c1 = 1.70158;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      }

      const ISLAND_R = 29.0;
      const FLAG_X = 12.2;
      const FLAG_Z = -10.4;
      const HOUSE_X = 0.0;
      const HOUSE_Z = -14.8;
      const MAI_X = 0.0;
      const MAI_Z = -0.8;
      const DAO_X = -11.8;
      const DAO_Z = -5.8;
      const NEU_X = 7.8;
      const NEU_Z = 1.8;
      const GATE_X = -11.2;
      const GATE_Z = 4.6;
      const BRIDGE_X = -2.2;
      const RIVER_HALF_W = 2.75;

      function riverZ(x) {
        return 11.4 + Math.sin(x * 0.145) * 3.0;
      }

      // Device-scaled particle budgets for silky FPS on Mobile, Tablet, and PC
      const MAI_COUNT = isMobile ? 340 : (isTablet ? 460 : 620);
      const DAO_COUNT = isMobile ? 190 : (isTablet ? 260 : 340);
      const PETAL_COUNT = isMobile ? 120 : (isTablet ? 200 : 280);
      const LOTUS_COUNT = isMobile ? 14 : (isTablet ? 20 : 28);
      const FW_COUNT = isMobile ? 240 : (isTablet ? 380 : 560);
      const SKY_STAR_COUNT = isMobile ? 110 : (isTablet ? 165 : 220);
      const STEAM_COUNT = isMobile ? 10 : 16;

      // =========================================================================
      // 2. AUDIO HOOK (Optional - hidden gracefully when TET_MUSIC_URL is empty)
      // =========================================================================
      let isMusicPlaying = false;
      let userMuted = false;
      let fadeTimer = null;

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
        bgMusic.volume = 0.01;
        const p = bgMusic.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (disposed) { try { bgMusic.pause(); } catch (_) {} return; }
            isMusicPlaying = true;
            uiPatch({ audioPlaying: true });
            fadeVolume(0.65, 1100);
          }).catch(() => {});
        }
      }
      function stopMusic() {
        if (!isMusicPlaying) return;
        isMusicPlaying = false;
        uiPatch({ audioPlaying: false });
        fadeVolume(0, 320, () => {
          if (!isMusicPlaying) { try { bgMusic.pause(); } catch (_) {} }
        });
      }

      // =========================================================================
      // 3. THREE.JS SCENE, RENDERER, CAMERAS, SHARED CACHES & LIGHTING
      // =========================================================================
      let isDarkMode = !!ctx.isDark;
      let currentLang = ctx.lang || 'vi';
      const scene = new THREE.Scene();
      const FOV_DEG = 40;
      const camera = new THREE.PerspectiveCamera(FOV_DEG, 1, 0.5, 1000);

      const renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: true,
        powerPreference: 'high-performance'
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.0 : 1.25));
      renderer.shadowMap.enabled = !isMobile;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.shadowMap.autoUpdate = true;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      container.appendChild(renderer.domElement);

      const skyBackdropGroup = new THREE.Group();
      scene.add(skyBackdropGroup);

      const matCache = new Map();
      const extraTextures = [];
      function stdMat(hex, roughness = 0.78, metalness = 0.04, opts = {}) {
        const key = `s_${hex}_${roughness}_${metalness}_${opts.emissive || 0}_${opts.emissiveIntensity ?? 0.6}_${opts.flat === false ? 0 : 1}_${opts.double ? 1 : 0}_${opts.op ?? 1}`;
        if (matCache.has(key)) return matCache.get(key);
        const cfg = {
          color: hex,
          roughness,
          metalness,
          flatShading: opts.flat !== false
        };
        if (opts.emissive) {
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

      // Soft radial glow sprite texture
      function makeGlowTexture() {
        const c = document.createElement('canvas');
        c.width = 128; c.height = 128;
        const g = c.getContext('2d');
        const grad = g.createRadialGradient(64, 64, 2, 64, 64, 62);
        grad.addColorStop(0.0, 'rgba(255, 248, 224, 1.0)');
        grad.addColorStop(0.26, 'rgba(255, 214, 128, 0.72)');
        grad.addColorStop(0.6, 'rgba(255, 168, 76, 0.18)');
        grad.addColorStop(1.0, 'rgba(255, 140, 48, 0.0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 128, 128);
        const tex = new THREE.CanvasTexture(c);
        extraTextures.push(tex);
        return tex;
      }
      const glowTex = makeGlowTexture();
      function makeGlowSprite(hex, scale, opacity = 0.8) {
        const mat = new THREE.SpriteMaterial({
          map: glowTex,
          color: hex,
          transparent: true,
          opacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const sp = new THREE.Sprite(mat);
        sp.scale.set(scale, scale, 1);
        return sp;
      }

      function enableShadows(mesh, cast = true, receive = true) {
        mesh.castShadow = !isMobile && cast;
        mesh.receiveShadow = !isMobile && receive;
        return mesh;
      }

      // Lean lighting budget: 1 HemisphereLight + 1 DirectionalLight + 2 PointLights
      const hemiLight = new THREE.HemisphereLight(0xfff2dc, 0x7b634a, 0.9);
      scene.add(hemiLight);

      const dirLight = new THREE.DirectionalLight(0xfff4d6, 1.25);
      dirLight.position.set(22, 38, 18);
      dirLight.castShadow = !isMobile;
      dirLight.shadow.mapSize.width = 1024;
      dirLight.shadow.mapSize.height = 1024;
      dirLight.shadow.camera.near = 6;
      dirLight.shadow.camera.far = 96;
      const dCam = 38;
      dirLight.shadow.camera.left = -dCam;
      dirLight.shadow.camera.right = dCam;
      dirLight.shadow.camera.top = dCam;
      dirLight.shadow.camera.bottom = -dCam;
      dirLight.shadow.bias = -0.0005;
      scene.add(dirLight);

      const hearthLight = new THREE.PointLight(0xff8c2b, 0, 18, 1.6);
      hearthLight.position.set(5.4, 2.3, -10.0);
      scene.add(hearthLight);

      const plazaLight = new THREE.PointLight(0xffc966, 0, 48, 1.4);
      plazaLight.position.set(0.0, 10.5, -3.5);
      scene.add(plazaLight);

      // Assembly tracking helper (groups pop/rise smoothly during 5-act build)
      const asmGroups = [];
      function registerAsm(obj, delay, dur, mode = 'rise', baseY = obj.position.y) {
        obj.userData._asmBaseY = baseY;
        obj.userData._asmDelay = delay;
        obj.userData._asmDur = dur;
        obj.userData._asmMode = mode;
        obj.userData._asmSettled = false;
        obj.userData._asmBaseSX = obj.scale.x;
        obj.userData._asmBaseSY = obj.scale.y;
        obj.userData._asmBaseSZ = obj.scale.z;
        asmGroups.push(obj);
        return obj;
      }

      // Reusable CanvasTexture generators
      function createVietnamFlagTexture() {
        const W = 768, H = 512; // exact 3:2 ratio
        const c = document.createElement('canvas');
        c.width = W; c.height = H;
        const g = c.getContext('2d');
        g.fillStyle = '#DA251D';
        g.fillRect(0, 0, W, H);
        const cx = W * 0.5, cy = H * 0.5;
        const outerR = H * 0.30;
        const innerR = outerR * (Math.sin(Math.PI / 10) / Math.sin(3 * Math.PI / 10));
        g.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? outerR : innerR;
          const ang = -Math.PI / 2 + (i * Math.PI) / 5;
          const px = cx + Math.cos(ang) * r;
          const py = cy + Math.sin(ang) * r;
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath();
        g.fillStyle = '#FFFF00';
        g.fill();
        const tex = new THREE.CanvasTexture(c);
        tex.anisotropy = 4;
        extraTextures.push(tex);
        return tex;
      }

      function paintCoupletCanvas(c, lines, bg, fg) {
        const g = c.getContext('2d');
        g.clearRect(0, 0, 160, 512);
        g.fillStyle = bg;
        g.fillRect(0, 0, 160, 512);
        g.strokeStyle = fg;
        g.lineWidth = 6;
        g.strokeRect(10, 10, 140, 492);
        g.lineWidth = 2;
        g.strokeRect(18, 18, 124, 476);
        g.fillStyle = fg;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = 'bold 44px "Playfair Display", "Noto Serif SC", Georgia, serif';
        const step = 380 / Math.max(1, lines.length);
        lines.forEach((word, i) => {
          g.fillText(word, 80, 96 + i * step);
        });
      }

      const fontRedrawCallbacks = [];
      function registerFontRedraw(fn) {
        fontRedrawCallbacks.push(fn);
      }

      function createCoupletTexture(lines, bg = '#9e1917', fg = '#ffe07d') {
        const c = document.createElement('canvas');
        c.width = 160; c.height = 512;
        paintCoupletCanvas(c, lines, bg, fg);
        const tex = new THREE.CanvasTexture(c);
        tex.anisotropy = 2;
        extraTextures.push(tex);
        registerFontRedraw(() => { paintCoupletCanvas(c, lines, bg, fg); tex.needsUpdate = true; });
        return tex;
      }

      function createBrickTexture() {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        g.fillStyle = '#7e3326';
        g.fillRect(0, 0, 256, 256);
        const rows = 4, cols = 4, bw = 256 / cols, bh = 256 / rows;
        for (let r = 0; r < rows; r++) {
          for (let q = 0; q < cols; q++) {
            const shade = (r + q) % 2 === 0 ? '#b24b37' : '#a24130';
            g.fillStyle = shade;
            g.fillRect(q * bw + 3, r * bh + 3, bw - 6, bh - 6);
            g.fillStyle = 'rgba(255,220,180,0.08)';
            g.fillRect(q * bw + 5, r * bh + 5, bw - 10, 5);
          }
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(4, 2);
        extraTextures.push(tex);
        return tex;
      }

      function createYinYangRoofTexture() {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        g.fillStyle = '#9d2f22';
        g.fillRect(0, 0, 256, 256);
        const cols = 8, cw = 256 / cols;
        for (let i = 0; i < cols; i++) {
          const x = i * cw;
          // Raised convex tile ridge (ngói dương)
          const grad = g.createLinearGradient(x, 0, x + cw, 0);
          grad.addColorStop(0.0, '#7e2318');
          grad.addColorStop(0.28, '#c64b36');
          grad.addColorStop(0.55, '#b63d2c');
          grad.addColorStop(0.85, '#86251a');
          grad.addColorStop(1.0, '#6c1b12');
          g.fillStyle = grad;
          g.fillRect(x, 0, cw, 256);
          // Subtle horizontal overlap shadow bands
          for (let r = 0; r < 6; r++) {
            const ry = r * (256 / 6);
            g.fillStyle = 'rgba(42, 10, 6, 0.24)';
            g.fillRect(x, ry, cw, 4);
            g.fillStyle = 'rgba(255, 200, 150, 0.08)';
            g.fillRect(x + 2, ry + 4, cw - 4, 3);
          }
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(3.5, 1.5);
        extraTextures.push(tex);
        return tex;
      }

      function createWatermelonTexture() {
        const c = document.createElement('canvas');
        c.width = 128; c.height = 64;
        const g = c.getContext('2d');
        g.fillStyle = '#248f44';
        g.fillRect(0, 0, 128, 64);
        g.fillStyle = '#114d23';
        for (let i = 0; i < 8; i++) {
          const x = i * 16;
          g.beginPath();
          g.moveTo(x + 2, 0);
          g.bezierCurveTo(x + 6, 20, x - 2, 44, x + 3, 64);
          g.lineTo(x + 10, 64);
          g.bezierCurveTo(x + 5, 44, x + 13, 20, x + 9, 0);
          g.closePath();
          g.fill();
        }
        const tex = new THREE.CanvasTexture(c);
        extraTextures.push(tex);
        return tex;
      }

      function paintPlaqueCanvas(c, text, subText) {
        const g = c.getContext('2d');
        g.clearRect(0, 0, 512, 144);
        g.fillStyle = '#7c1414';
        g.fillRect(0, 0, 512, 144);
        g.strokeStyle = '#ffd562';
        g.lineWidth = 8;
        g.strokeRect(8, 8, 496, 128);
        g.fillStyle = '#ffe588';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = 'bold 46px "Playfair Display", Georgia, serif';
        g.fillText(text, 256, subText ? 60 : 74);
        if (subText) {
          g.font = '600 22px "Plus Jakarta Sans", sans-serif';
          g.fillStyle = '#ffd88a';
          g.fillText(subText, 256, 106);
        }
      }

      function createPlaqueTexture(text, subText) {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 144;
        paintPlaqueCanvas(c, text, subText);
        const tex = new THREE.CanvasTexture(c);
        tex.anisotropy = 4;
        extraTextures.push(tex);
        registerFontRedraw(() => { paintPlaqueCanvas(c, text, subText); tex.needsUpdate = true; });
        return tex;
      }

      function drawSmallRose(g, cx, cy, r) {
        g.save();
        g.translate(cx, cy);
        // Tiny green leaves
        g.fillStyle = '#38b000';
        g.beginPath(); g.ellipse(-r * 0.9, r * 0.65, r * 0.62, r * 0.28, -0.45, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(r * 0.85, r * 0.72, r * 0.56, r * 0.26, 0.4, 0, Math.PI * 2); g.fill();
        // Outer rose petals
        g.fillStyle = '#d90429';
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          g.beginPath();
          g.arc(Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34, r * 0.5, 0, Math.PI * 2);
          g.fill();
        }
        // Inner crimson petals
        g.fillStyle = '#ef233c';
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.4;
          g.beginPath();
          g.arc(Math.cos(a) * r * 0.18, Math.sin(a) * r * 0.18, r * 0.34, 0, Math.PI * 2);
          g.fill();
        }
        // Warm swirl core
        g.fillStyle = '#ff758f';
        g.beginPath(); g.arc(0, 0, r * 0.17, 0, Math.PI * 2); g.fill();
        g.restore();
      }

      function paintBoatSignatureCanvas(c) {
        const W = 512, H = 160;
        const g = c.getContext('2d');
        g.clearRect(0, 0, W, H);
        // Dark carved rosewood plaque with refined gold bevel border
        g.fillStyle = 'rgba(56, 24, 15, 0.96)';
        g.beginPath();
        g.roundRect ? g.roundRect(10, 14, W - 20, H - 28, 22) : g.rect(10, 14, W - 20, H - 28);
        g.fill();
        g.strokeStyle = '#f2c14e';
        g.lineWidth = 4.5;
        g.stroke();
        g.strokeStyle = 'rgba(255, 226, 150, 0.45)';
        g.lineWidth = 1.5;
        g.strokeRect(20, 24, W - 40, H - 48);

        // Refined crimson-gold calligraphy "Thanh Tiền"
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = 'italic 700 62px "Playfair Display", Georgia, serif';
        g.lineWidth = 5;
        g.strokeStyle = '#ffd25c';
        g.strokeText('Thanh Tiền', 222, 82);
        g.fillStyle = '#dc1e2a';
        g.fillText('Thanh Tiền', 222, 82);

        // Small tasteful red rose icon on right
        drawSmallRose(g, 434, 80, 28);
      }

      // Personal signature texture for the Flower Boat wooden hull ("Thanh Tiền" + red rose)
      function createBoatSignatureTexture() {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 160;
        paintBoatSignatureCanvas(c);
        const tex = new THREE.CanvasTexture(c);
        tex.anisotropy = 4;
        extraTextures.push(tex);
        registerFontRedraw(() => { paintBoatSignatureCanvas(c); tex.needsUpdate = true; });
        return tex;
      }

      const roofTileTex = createYinYangRoofTexture();
      const watermelonTex = createWatermelonTexture();

      // =========================================================================
      // 4. FLOATING LOW-POLY ISLAND TERRAIN (CARVED RIVER BASIN) + MINI-ISLANDS
      // =========================================================================
      const islandGroup = new THREE.Group();
      scene.add(islandGroup);

      function isInsideIslandEdge(x, z) {
        const ang = Math.atan2(z, x);
        const rim = ISLAND_R + Math.sin(ang * 5.0) * 1.15 + Math.cos(ang * 3.0 + 0.6) * 1.35;
        return Math.hypot(x, z) <= rim;
      }

      function buildTerrainTopMesh() {
        const grid = isMobile ? 40 : 52;
        const size = ISLAND_R * 2.12;
        const geo = new THREE.PlaneGeometry(size, size, grid, grid);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position;
        const colors = new Float32Array(pos.count * 3);
        const col = new THREE.Color();

        for (let i = 0; i < pos.count; i++) {
          let x = pos.getX(i);
          let z = pos.getZ(i);
          const ang = Math.atan2(z, x);
          const maxR = ISLAND_R + Math.sin(ang * 5.0) * 1.15 + Math.cos(ang * 3.0 + 0.6) * 1.35;
          const r = Math.hypot(x, z);
          if (r > maxR) {
            const s = maxR / r;
            x *= s; z *= s;
            pos.setX(i, x); pos.setZ(i, z);
          }

          const rz = riverZ(x);
          const dRiv = Math.abs(z - rz);
          let y = 0.24 + Math.sin(x * 0.16) * Math.cos(z * 0.16) * 0.2;

          // Flat raised terrace for House & Flagpole
          const dHouse = Math.hypot((x - HOUSE_X) * 0.85, (z - HOUSE_Z) * 1.25);
          if (dHouse < 8.5) y = 0.34;
          const dFlag = Math.hypot(x - FLAG_X, z - FLAG_Z);
          if (dFlag < 5.0) y = 0.28;
          const dMai = Math.hypot(x - MAI_X, z - MAI_Z);
          if (dMai < 5.8) y = 0.22;

          // Carve deep, crisp winding emerald-jade river basin across front half
          if (dRiv < RIVER_HALF_W + 2.0 && r < maxR - 0.5) {
            if (dRiv < RIVER_HALF_W + 0.2) {
              y = -1.6;
              col.setHex(0x165e5d); // deep jade riverbed
            } else if (dRiv < RIVER_HALF_W + 1.15) {
              const t = (dRiv - (RIVER_HALF_W + 0.2)) / 0.95;
              y = -1.6 + t * 1.78;
              col.setHex(t < 0.55 ? 0x2c8c82 : 0xc9af82); // teal shallows -> warm sand edge
            } else {
              y = Math.max(0.18, y);
              col.setHex(0x70b153); // lush mossy riverbank
            }
          } else if (r > maxR - 0.75) {
            y -= (r - (maxR - 0.75)) * 0.45;
            col.setHex(0x9a7856); // tight warm cliff lip
          } else {
            const gRoll = Math.sin(x * 0.31 + z * 0.22);
            if (dMai < 6.0) col.setHex(0x88c45c);
            else if (gRoll > 0.35) col.setHex(0x78b950);
            else if (gRoll < -0.35) col.setHex(0x5fa044);
            else col.setHex(0x6db04a);
          }

          pos.setY(i, y);
          colors[i * 3] = col.r;
          colors[i * 3 + 1] = col.g;
          colors[i * 3 + 2] = col.b;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geo.computeVertexNormals();

        const mat = new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.86,
          metalness: 0.02,
          flatShading: true
        });
        const mesh = new THREE.Mesh(geo, mat);
        enableShadows(mesh, false, true);
        return mesh;
      }

      islandGroup.add(buildTerrainTopMesh());

      // Sculpted low-poly faceted underside cliff + earthy rim + glowing jade core
      function buildIslandUnderside() {
        const g = new THREE.Group();
        const segs = 22;
        const rimGeo = new THREE.CylinderGeometry(ISLAND_R + 0.08, ISLAND_R * 0.84, 3.0, segs, 1, true);
        const rp = rimGeo.attributes.position;
        for (let i = 0; i < rp.count; i++) {
          const vx = rp.getX(i), vy = rp.getY(i), vz = rp.getZ(i);
          const ang = Math.atan2(vz, vx);
          const edge = Math.sin(ang * 5.0) * 1.1 + Math.cos(ang * 3.0 + 0.6) * 1.25;
          const r = Math.hypot(vx, vz);
          if (r > 0.1) {
            const s = (r + edge * (vy > 0 ? 0.95 : 0.72)) / r;
            rp.setX(i, vx * s);
            rp.setZ(i, vz * s);
          }
          if (vy > 0) rp.setY(i, vy - 0.15);
          if (vy < 0) rp.setY(i, vy + (rand() - 0.5) * 0.9);
        }
        rimGeo.computeVertexNormals();
        const rim = new THREE.Mesh(rimGeo, stdMat(0x8e6442, 0.92, 0.02, { double: true }));
        rim.position.y = -1.58;
        g.add(rim);

        const rockGeo = new THREE.ConeGeometry(ISLAND_R * 0.84, 12.2, 18, 3);
        rockGeo.rotateX(Math.PI);
        const kp = rockGeo.attributes.position;
        for (let i = 0; i < kp.count; i++) {
          const vx = kp.getX(i), vy = kp.getY(i), vz = kp.getZ(i);
          if (vy > -5.6) {
            const jitter = 1 + Math.sin(vx * 0.25 + vy * 0.4) * 0.09 + Math.cos(vz * 0.28) * 0.08;
            kp.setX(i, vx * jitter);
            kp.setZ(i, vz * jitter);
          }
        }
        rockGeo.computeVertexNormals();
        const rock = new THREE.Mesh(rockGeo, stdMat(0x6c5e5a, 0.95, 0.04));
        rock.position.y = -8.6;
        g.add(rock);

        // Glowing jade spirit crystal tucked beneath the island tip
        const tipCrystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(2.1, 0),
          basicMat(0x4ad2c8, { op: 0.92 })
        );
        tipCrystal.scale.set(0.8, 1.55, 0.8);
        tipCrystal.position.y = -14.8;
        g.add(tipCrystal);
        const tipHalo = makeGlowSprite(0x52e0d4, 9.0, 0.45);
        tipHalo.position.y = -14.8;
        g.add(tipHalo);
        return g;
      }
      islandGroup.add(buildIslandUnderside());
      registerAsm(islandGroup, 0.1, 1.55, 'rise', 0);

      // Curved stone stepping paths connecting Gate -> Plaza -> Mai -> House -> Flagpole -> Pier
      const pathsGroup = new THREE.Group();
      const stonePadGeo = new THREE.CylinderGeometry(0.95, 1.05, 0.18, 7);
      const stoneCoords = [
        [-9.2, 4.2], [-7.5, 3.6], [-5.2, 3.4], [-3.2, 2.2], [-1.8, 4.6], [-2.0, 6.4],
        [1.8, 4.2], [3.2, 5.4], [4.2, 6.8],
        [2.8, -3.2], [4.6, -4.8], [6.6, -6.2], [8.5, -7.8], [10.4, -9.0],
        [-3.0, -4.8], [-5.4, -5.8], [-8.0, -5.8],
        [0.0, -5.6], [0.0, -7.2], [0.0, -8.8]
      ];
      const pathInst = new THREE.InstancedMesh(stonePadGeo, stdMat(0xd9cfc1, 0.9, 0.02), stoneCoords.length);
      const tmpDummy = new THREE.Object3D();
      stoneCoords.forEach(([sx, sz], i) => {
        tmpDummy.position.set(sx, 0.22, sz);
        tmpDummy.rotation.set(0, rand() * Math.PI, 0);
        const sc = 0.85 + rand() * 0.35;
        tmpDummy.scale.set(sc, 1, sc * 0.88);
        tmpDummy.updateMatrix();
        pathInst.setMatrixAt(i, tmpDummy.matrix);
      });
      pathInst.instanceMatrix.needsUpdate = true;
      enableShadows(pathInst, false, true);
      pathsGroup.add(pathInst);
      scene.add(pathsGroup);
      registerAsm(pathsGroup, 1.15, 0.9, 'pop', 0);

      // =========================================================================
      // 5. WINDING SPRING RIVER (GPU WATER SHADER) + ARCHED BRIDGE + LOTUS LIGHTS
      // =========================================================================
      const riverUniforms = {
        uTime: { value: 0 },
        uIsDark: { value: isDarkMode ? 1.0 : 0.0 }
      };
      function buildRiverMesh() {
        const segX = 64, segZ = 10;
        const geo = new THREE.PlaneGeometry(ISLAND_R * 2.02, RIVER_HALF_W * 2.55, segX, segZ);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let vx = pos.getX(i);
          let vz = riverZ(vx) + pos.getZ(i);
          const ang = Math.atan2(vz, vx);
          const maxR = ISLAND_R + Math.sin(ang * 5.0) * 1.15 + Math.cos(ang * 3.0 + 0.6) * 1.35 - 0.85;
          const rr = Math.hypot(vx, vz);
          if (rr > maxR) {
            const sc = maxR / rr;
            vx *= sc;
            vz *= sc;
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
              float w = sin(p.x * 0.65 - uTime * 2.1 + p.z * 0.35) * 0.06
                      + cos(p.x * 1.15 + uTime * 1.7 - p.z * 0.9) * 0.04;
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
              float edgeFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
              float bank = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.8, vUv.y);
              vec3 deepDay = vec3(0.04, 0.48, 0.52);
              vec3 shallowDay = vec3(0.22, 0.84, 0.80);
              vec3 deepNight = vec3(0.04, 0.20, 0.34);
              vec3 shallowNight = vec3(0.14, 0.52, 0.60);
              vec3 deep = mix(deepDay, deepNight, uIsDark);
              vec3 shallow = mix(shallowDay, shallowNight, uIsDark);
              float band = smoothstep(-0.06, 0.08, vRipple);
              vec3 col = mix(deep, shallow, 0.3 + 0.5 * bank + 0.2 * band);
              float glint = pow(max(0.0, sin(vUv.x * 46.0 - uTime * 2.8 + vUv.y * 12.0)), 14.0);
              vec3 glintCol = mix(vec3(1.0, 0.96, 0.82), vec3(1.0, 0.82, 0.45), uIsDark);
              col += glintCol * glint * (0.32 + 0.26 * uIsDark);
              float foam = (1.0 - bank) * 0.48;
              col = mix(col, vec3(0.88, 0.99, 0.97), foam * (1.0 - uIsDark * 0.55));
              gl_FragColor = vec4(col, edgeFade * 0.94);
            }
          `,
          transparent: true,
          depthWrite: false
        });
        const m = new THREE.Mesh(geo, mat);
        m.position.y = -0.05;
        return m;
      }
      const riverMesh = buildRiverMesh();
      scene.add(riverMesh);
      registerAsm(riverMesh, 0.95, 1.15, 'pop', -0.05);

      // Arched Wooden Red-Lacquer Footbridge at x = BRIDGE_X
      const bridgeGroup = new THREE.Group();
      const bZ = riverZ(BRIDGE_X);
      bridgeGroup.position.set(BRIDGE_X, 0.0, bZ);
      const deckSteps = 11;
      for (let i = 0; i < deckSteps; i++) {
        const f = i / (deckSteps - 1);
        const zOff = (f - 0.5) * 6.8;
        const yOff = Math.sin(f * Math.PI) * 1.45 + 0.1;
        const plank = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 0.72), stdMat(0x9a4430, 0.75)));
        plank.position.set(0, yOff, zOff);
        plank.rotation.x = Math.cos(f * Math.PI) * 0.42;
        bridgeGroup.add(plank);
        // Side rail posts
        if (i % 2 === 0) {
          [-1.32, 1.32].forEach((rx) => {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.16), stdMat(0xc42828, 0.6));
            post.position.set(rx, yOff + 0.5, zOff);
            bridgeGroup.add(post);
            if (i === 0 || i === 10) {
              const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 6), basicMat(0xffd66b));
              cap.position.set(rx, yOff + 1.05, zOff);
              bridgeGroup.add(cap);
            }
          });
        }
      }
      // Curved bridge side rails
      [-1.32, 1.32].forEach((rx) => {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(rx, 0.95, -3.4),
          new THREE.Vector3(rx, 2.38, 0.0),
          new THREE.Vector3(rx, 0.95, 3.4)
        ]);
        const rail = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.08, 6, false), stdMat(0xd4af37, 0.45, 0.35));
        bridgeGroup.add(rail);
      });
      scene.add(bridgeGroup);
      registerAsm(bridgeGroup, 1.65, 1.1, 'rise', 0.0);

      // Floating Lotus River Lanterns (Den Hoa Dang - Night Mode)
      const lotusGeo = new THREE.ConeGeometry(0.36, 0.25, 7);
      lotusGeo.rotateX(Math.PI);
      const lotusMesh = new THREE.InstancedMesh(
        lotusGeo,
        basicMat(0xffffff),
        LOTUS_COUNT
      );
      lotusMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const lotusItems = [];
      for (let i = 0; i < LOTUS_COUNT; i++) {
        const x0 = randRange(-22.5, 22.5);
        lotusItems.push({
          x: x0,
          zOff: randRange(-1.7, 1.7),
          spd: randRange(0.42, 0.85),
          phase: rand() * Math.PI * 2,
          sc: randRange(0.85, 1.25)
        });
        const col = i % 3 === 0 ? 0xff7aa2 : (i % 3 === 1 ? 0xffd25c : 0xffb3c6);
        lotusMesh.setColorAt(i, new THREE.Color(col));
      }
      if (lotusMesh.instanceColor) lotusMesh.instanceColor.needsUpdate = true;
      lotusMesh.visible = false;
      scene.add(lotusMesh);

      // =========================================================================
      // 6. HIGHEST LANDMARK: CEREMONIAL VIETNAMESE FLAGPOLE (COT CO TO QUOC)
      // =========================================================================
      const flagpoleGroup = new THREE.Group();
      flagpoleGroup.position.set(FLAG_X, 0.2, FLAG_Z);

      // 3-tier granite-terracotta stone terrace
      const ped1 = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 0.8, 8), stdMat(0xd6cfc4, 0.82)));
      ped1.position.y = 0.4;
      const ped2 = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.65, 0.85, 8), stdMat(0xe5dfd5, 0.78)));
      ped2.position.y = 1.22;
      const ped3 = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.65, 0.85, 8), stdMat(0xefeae0, 0.75)));
      ped3.position.y = 2.05;
      const pedGold = new THREE.Mesh(new THREE.TorusGeometry(2.48, 0.08, 6, 8), stdMat(0xd4af37, 0.35, 0.65));
      pedGold.rotation.x = Math.PI / 2;
      pedGold.position.y = 0.82;
      flagpoleGroup.add(ped1, ped2, ped3, pedGold);

      // Corner brass bollards
      const bollardGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.75, 6);
      const bollardMat = stdMat(0xd4af37, 0.32, 0.68);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const b = new THREE.Mesh(bollardGeo, bollardMat);
        b.position.set(Math.cos(a) * 2.85, 1.15, Math.sin(a) * 2.85);
        flagpoleGroup.add(b);
      }

      // Tapered tall ceremonial pole (y = 2.5 -> 27.6, clearly taller than Mai tree 18.4!)
      const poleShaft = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.30, 25.1, 12), stdMat(0xf1f5f9, 0.35, 0.55)));
      poleShaft.position.y = 15.05;
      const poleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.24, 0.38, 10), stdMat(0xffd24c, 0.3, 0.7));
      poleCollar.position.y = 27.58;
      // Sculpted two-tier golden lotus finial (đài sen vàng)
      const lotusPetalGeo = new THREE.ConeGeometry(0.19, 0.62, 5);
      const lotusGoldMat = stdMat(0xffd24c, 0.24, 0.78, { emissive: 0xffb830, emissiveIntensity: 0.28 });
      const lotusInnerMat = stdMat(0xffe680, 0.22, 0.74, { emissive: 0xffc83b, emissiveIntensity: 0.36 });
      const finialLotus = new THREE.Group();
      finialLotus.position.y = 27.86;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const outerP = new THREE.Mesh(lotusPetalGeo, lotusGoldMat);
        outerP.scale.set(1.0, 1.0, 0.42);
        outerP.position.set(Math.cos(a) * 0.38, 0.08, Math.sin(a) * 0.38);
        outerP.rotation.y = -a + Math.PI / 2;
        outerP.rotation.x = 0.88;
        finialLotus.add(outerP);
        const ia = a + Math.PI / 6;
        const innerP = new THREE.Mesh(lotusPetalGeo, lotusInnerMat);
        innerP.scale.set(0.8, 0.88, 0.38);
        innerP.position.set(Math.cos(ia) * 0.24, 0.24, Math.sin(ia) * 0.24);
        innerP.rotation.y = -ia + Math.PI / 2;
        innerP.rotation.x = 0.52;
        finialLotus.add(innerP);
      }
      const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), stdMat(0xffe066, 0.22, 0.75, { emissive: 0xffc83b, emissiveIntensity: 0.45 }));
      finialOrb.position.y = 28.26;
      const finialTip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.68, 8), stdMat(0xffcf33, 0.25, 0.78));
      finialTip.position.y = 28.82;
      flagpoleGroup.add(poleShaft, poleCollar, finialLotus, finialOrb, finialTip);

      const flagFinialHalo = makeGlowSprite(0xffe07d, 0.01, 0.8);
      flagFinialHalo.position.set(0, 28.2, 0);
      flagpoleGroup.add(flagFinialHalo);

      scene.add(flagpoleGroup);
      registerAsm(flagpoleGroup, 2.35, 2.1, 'rise', 0.2);

      // Authentic 2:3 Vietnamese Flag with GPU Wind Ripple Shader
      const vnFlagTex = createVietnamFlagTexture();
      const vnFlagUniforms = {
        uMap: { value: vnFlagTex },
        uTime: { value: 0 },
        uUnfurl: { value: 0 },
        uBright: { value: 1.0 }
      };
      const vnFlagGeo = new THREE.PlaneGeometry(6.6, 4.4, 28, 18); // exact 3:2 ratio
      vnFlagGeo.translate(3.3, 0, 0); // anchored flush at pole edge (u = 0)
      const vnFlagMat = new THREE.ShaderMaterial({
        uniforms: vnFlagUniforms,
        vertexShader: `
          uniform float uTime;
          uniform float uUnfurl;
          varying vec2 vUv;
          varying float vWave;
          void main() {
            vUv = uv;
            vec3 p = position;
            float pin = smoothstep(0.0, 0.14, uv.x);
            float billow = sin(uv.x * 6.8 - uTime * 4.0) * 0.46 * pin;
            float ripple = sin(uv.x * 13.0 + uv.y * 3.8 - uTime * 6.4) * 0.16 * pin * uv.x;
            float flutter = cos(uv.x * 5.0 - uTime * 3.0) * 0.09 * pin;
            float w = (billow + ripple) * uUnfurl;
            p.x *= (0.12 + 0.88 * uUnfurl);
            p.y += flutter * uUnfurl - (1.0 - uUnfurl) * uv.x * 0.55;
            p.z += w;
            vWave = w;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D uMap;
          uniform float uBright;
          varying vec2 vUv;
          varying float vWave;
          void main() {
            vec4 tex = texture2D(uMap, vUv);
            float shade = clamp(0.92 + vWave * 0.30, 0.72, 1.14);
            gl_FragColor = vec4(tex.rgb * shade * uBright, 1.0);
          }
        `,
        side: THREE.DoubleSide
      });
      const vnFlagMesh = new THREE.Mesh(vnFlagGeo, vnFlagMat);
      vnFlagMesh.position.set(FLAG_X, 25.4, FLAG_Z);
      vnFlagMesh.rotation.y = -0.32;
      vnFlagMesh.visible = false;
      scene.add(vnFlagMesh);

      // =========================================================================
      // 7. TRADITIONAL 3-COMPARTMENT HOUSE (NHA 3 GIAN CO) & COURTYARD
      // =========================================================================
      const houseGroup = new THREE.Group();
      houseGroup.position.set(HOUSE_X, 0.25, HOUSE_Z);

      // Red brick courtyard (san gach tau) extending in front of the house
      const brickTex = createBrickTexture();
      const courtGeo = new THREE.BoxGeometry(17.2, 0.36, 9.2);
      const courtMesh = enableShadows(new THREE.Mesh(courtGeo, new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.88, flatShading: true })), false, true);
      courtMesh.position.set(0, 0.08, 3.8);
      houseGroup.add(courtMesh);

      // Stone foundation plinth
      const plinth = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.78, 6.4), stdMat(0xc7beb0, 0.86)));
      plinth.position.set(0, 0.56, 0);
      houseGroup.add(plinth);

      // Main ochre-lime walls
      const wallMesh = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(13.2, 3.85, 5.1), stdMat(0xebdcb8, 0.86)));
      wallMesh.position.set(0, 2.86, -0.15);
      houseGroup.add(wallMesh);

      // Ironwood veranda columns (cot go lim)
      const colPositions = [-6.2, -3.1, -0.95, 0.95, 3.1, 6.2];
      colPositions.forEach((cx) => {
        const colM = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 3.9, 8), stdMat(0x4a2c1c, 0.75)));
        colM.position.set(cx, 2.9, 2.58);
        houseGroup.add(colM);
        const stoneBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.22, 8), stdMat(0xb8b0a2, 0.85));
        stoneBase.position.set(cx, 1.02, 2.58);
        houseGroup.add(stoneBase);
      });

      // 3 glowing carved wooden lattice doors (cua buc ban)
      const houseWindowMats = [];
      [-4.1, 0.0, 4.1].forEach((dx, idx) => {
        const w = idx === 1 ? 2.5 : 2.1;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 2.55, 0.16), stdMat(0x4a2818, 0.72));
        frame.position.set(dx, 2.25, 2.42);
        houseGroup.add(frame);
        const glowM = new THREE.MeshStandardMaterial({
          color: 0xffd27a,
          emissive: 0xffb347,
          emissiveIntensity: 0.95,
          roughness: 0.5
        });
        houseWindowMats.push(glowM);
        const panel = new THREE.Mesh(new THREE.BoxGeometry(w, 2.3, 0.12), glowM);
        panel.position.set(dx, 2.25, 2.46);
        houseGroup.add(panel);
        // Lattice divider strips
        const midBar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.18), stdMat(0x3f2214, 0.7));
        midBar.position.set(dx, 2.35, 2.48);
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.3, 0.18), stdMat(0x3f2214, 0.7));
        vBar.position.set(dx, 2.25, 2.48);
        houseGroup.add(midBar, vBar);
      });

      // Red Calligraphy Couplets (Cau doi do) flanking main door
      const cpLeftTex = createCoupletTexture(['PHÚC', 'LỘC', 'AN', 'KHANG']);
      const cpRightTex = createCoupletTexture(['TÂN', 'NIÊN', 'VẠN', 'PHÚC']);
      const cpL = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 2.35), new THREE.MeshBasicMaterial({ map: cpLeftTex, side: THREE.DoubleSide }));
      cpL.position.set(-1.72, 2.48, 2.54);
      const cpR = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 2.35), new THREE.MeshBasicMaterial({ map: cpRightTex, side: THREE.DoubleSide }));
      cpR.position.set(1.72, 2.48, 2.54);
      houseGroup.add(cpL, cpR);

      // Swept curved yin-yang terracotta tiled roof (ngoi am duong) with upturned eaves
      function buildCurvedVietRoof() {
        const rg = new THREE.Group();
        const roofGeo = new THREE.BoxGeometry(16.2, 0.55, 8.6, 18, 1, 10);
        const p = roofGeo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          const nz = Math.abs(z) / 4.3;
          const nx = Math.abs(x) / 8.1;
          // Graceful concave sag slope + upturned corner eaves (dao mai)
          const slope = (1.0 - Math.pow(nz, 0.85)) * 3.1;
          const eaveLift = Math.pow(nz, 2.4) * Math.pow(nx, 2.0) * 1.15;
          p.setY(i, y + slope + eaveLift);
          if (y > 0) p.setX(i, x * (1.0 - Math.pow(1 - nz, 1.8) * 0.04));
        }
        roofGeo.computeVertexNormals();
        const roofMat = new THREE.MeshStandardMaterial({ map: roofTileTex, roughness: 0.74, metalness: 0.05, flatShading: true });
        const roofMesh = enableShadows(new THREE.Mesh(roofGeo, roofMat));
        roofMesh.position.y = 4.65;
        rg.add(roofMesh);

        // Ridge beam & sculpted ceramic lotus finials
        const ridge = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.42, 0.58), stdMat(0xd4a45a, 0.58, 0.15)));
        ridge.position.set(0, 7.98, 0);
        rg.add(ridge);
        [-7.7, 7.7].forEach((rx) => {
          const crest = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 6), stdMat(0xe5b84b, 0.42, 0.35));
          crest.position.set(rx, 8.45, 0);
          crest.rotation.z = rx > 0 ? -0.35 : 0.35;
          rg.add(crest);
        });
        const roofOrb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), stdMat(0xffd24c, 0.3, 0.65));
        roofOrb.position.set(0, 8.45, 0);
        rg.add(roofOrb);
        return rg;
      }
      houseGroup.add(buildCurvedVietRoof());

      // Two flanking glowing porch lanterns
      [-2.5, 2.5].forEach((lx) => {
        const lan = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), basicMat(0xef233c));
        lan.scale.set(0.95, 1.25, 0.95);
        lan.position.set(lx, 3.85, 2.95);
        houseGroup.add(lan);
        const lh = makeGlowSprite(0xff7d4d, 2.8, 0.68);
        lh.position.set(lx, 3.85, 2.95);
        houseGroup.add(lh);
      });

      // Five-Fruit Tray (Mam Ngu Qua) on carved lacquered red table
      const table = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 1.1), stdMat(0x8f1d1d, 0.42, 0.12));
      table.position.set(0, 1.18, 4.1);
      [[-0.78, 3.7], [0.78, 3.7], [-0.78, 4.5], [0.78, 4.5]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.12), stdMat(0x6b1414, 0.5));
        leg.position.set(lx, 0.72, lz);
        houseGroup.add(leg);
      });
      const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.34, 0.12, 10), stdMat(0xd4af37, 0.32, 0.65));
      tray.position.set(0, 1.32, 4.1);
      houseGroup.add(table, tray);
      // Five colorful fruits
      [[0, 1.56, 4.1, 0.2, 0x7cb518], [-0.22, 1.48, 4.18, 0.14, 0xffd000], [0.22, 1.48, 4.16, 0.13, 0xff6b00], [0.05, 1.48, 3.9, 0.14, 0xd62828], [-0.08, 1.52, 4.28, 0.12, 0x9ef01a]].forEach(([fx, fy, fz, fr, fc]) => {
        const frt = new THREE.Mesh(new THREE.DodecahedronGeometry(fr, 0), stdMat(fc, 0.55));
        frt.position.set(fx, fy, fz);
        houseGroup.add(frt);
      });

      // Scholar's Calligraphy Corner (Ong do desk) on left veranda
      const desk = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.14, 1.0), stdMat(0x5d321c, 0.65));
      desk.position.set(-5.1, 0.96, 4.6);
      const scroll = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.72), basicMat(0xda251d, { double: true }));
      scroll.rotation.x = -Math.PI / 2;
      scroll.position.set(-5.1, 1.05, 4.6);
      const inkstone = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.18), stdMat(0x22262f, 0.4));
      inkstone.position.set(-4.35, 1.08, 4.55);
      const lixiTray = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.32), basicMat(0xff3b30));
      lixiTray.position.set(-5.78, 1.08, 4.65);
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.5, 8), stdMat(0x4d2817, 0.72));
      stool.position.set(-5.1, 0.52, 5.4);
      houseGroup.add(desk, scroll, inkstone, lixiTray, stool);

      // Wood-fire Hearth & Boiling Banh Chung / Banh Tet Pot on right veranda
      const hx = 5.4, hz = 4.6;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 0), stdMat(0x6d6a64, 0.95));
        st.position.set(hx + Math.cos(a) * 0.72, 0.38, hz + Math.sin(a) * 0.72);
        houseGroup.add(st);
      }
      const pot = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.56, 0.85, 10), stdMat(0x2b2d34, 0.55, 0.55)));
      pot.position.set(hx, 0.92, hz);
      // Leaf-wrapped Banh Chung & Banh Tet peeking on top
      const bc = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.24, 0.48), stdMat(0x3a7d32, 0.85));
      bc.position.set(hx - 0.14, 1.38, hz);
      const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.56, 8), stdMat(0x2e6b29, 0.85));
      bt.rotation.z = Math.PI / 2;
      bt.position.set(hx + 0.18, 1.4, hz + 0.1);
      const fireFlame = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.7, 6), basicMat(0xff922b));
      fireFlame.position.set(hx, 0.48, hz);
      const fireHalo = makeGlowSprite(0xff7b29, 3.0, 0.65);
      fireHalo.position.set(hx, 0.56, hz);
      houseGroup.add(pot, bc, bt, fireFlame, fireHalo);

      // Rising soft steam puffs above the Banh Chung pot
      const steamMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.28, 0), basicMat(0xf5f8ff, { op: 0.48 }), STEAM_COUNT);
      const steamPuffs = Array.from({ length: STEAM_COUNT }, (_, i) => ({
        age: (i / STEAM_COUNT) * 3.0,
        maxAge: 3.0,
        dx: randRange(-0.4, 0.4),
        dz: randRange(-0.4, 0.4)
      }));
      scene.add(steamMesh);

      // Two flanking potted Kumquat trees (Cay quat) at courtyard steps
      [-3.1, 3.1].forEach((kx) => {
        const kPot = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 0.58, 8), stdMat(0xa63a2a, 0.7));
        kPot.position.set(kx, 0.56, 7.2);
        const kCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), stdMat(0x287838, 0.8));
        kCrown.scale.set(0.95, 1.25, 0.95);
        kCrown.position.set(kx, 1.62, 7.2);
        houseGroup.add(kPot, kCrown);
        for (let q = 0; q < 6; q++) {
          const qa = (q / 6) * Math.PI * 2;
          const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), stdMat(0xff7b00, 0.4));
          fruit.position.set(kx + Math.cos(qa) * 0.58, 1.4 + (q % 2) * 0.45, 7.2 + Math.sin(qa) * 0.58);
          houseGroup.add(fruit);
        }
      });

      scene.add(houseGroup);
      registerAsm(houseGroup, 1.25, 1.45, 'rise', 0.25);

      // =========================================================================
      // 8. CENTERPIECE: ANCIENT CAY MAI VANG, CAY DAO PHAI & CAY NEU
      // =========================================================================
      const maiTreeGroup = new THREE.Group();
      maiTreeGroup.position.set(MAI_X, 0.08, MAI_Z);

      // Decorative stone ring bed around the ancient Mai tree
      const maiBed = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.42, 10), stdMat(0xc9b9a6, 0.85));
      maiBed.position.y = 0.21;
      maiTreeGroup.add(maiBed);

      // Gnarled twisted trunk via smooth curved TubeGeometry
      const trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.35, 3.2, 0.25),
        new THREE.Vector3(0.45, 6.8, -0.3),
        new THREE.Vector3(0.1, 10.6, 0.15),
        new THREE.Vector3(-0.2, 14.0, 0.0)
      ]);
      const maiTrunk = enableShadows(new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 18, 0.72, 7, false), stdMat(0x5a3926, 0.92)));
      maiTreeGroup.add(maiTrunk);

      // 8 sprawling organic arching limbs
      const maiBranchSpecs = [
        [[0.2, 6.2, 0.0], [3.2, 8.2, 2.4], [5.8, 9.6, 3.6]],
        [[-0.1, 6.8, 0.1], [-3.4, 8.6, 2.6], [-6.1, 10.0, 3.0]],
        [[0.3, 7.6, -0.2], [3.8, 9.8, -2.5], [6.2, 11.4, -3.4]],
        [[-0.2, 8.2, -0.1], [-3.6, 10.2, -2.4], [-5.8, 12.0, -2.6]],
        [[0.1, 10.0, 0.1], [2.4, 12.6, 1.8], [4.2, 14.2, 2.0]],
        [[0.0, 10.8, 0.0], [-2.2, 13.4, -1.5], [-4.0, 15.0, -1.4]],
        [[0.1, 11.8, 0.1], [0.8, 14.6, -2.2], [1.4, 16.4, -3.2]],
        [[-0.15, 13.2, 0.0], [0.2, 16.2, 0.4], [0.0, 18.0, 0.1]]
      ];
      const maiClusterCenters = [];
      maiBranchSpecs.forEach((pts) => {
        const cv = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2])));
        const bm = enableShadows(new THREE.Mesh(new THREE.TubeGeometry(cv, 10, 0.28, 6, false), stdMat(0x633f2b, 0.9)));
        maiTreeGroup.add(bm);
        maiClusterCenters.push(pts[1], pts[2]);
      });

      // InstancedMesh golden apricot blossoms (compact low-poly clusters)
      const maiBlossomGeo = new THREE.DodecahedronGeometry(0.42, 0);
      const maiBlossomMesh = new THREE.InstancedMesh(maiBlossomGeo, stdMat(0xffffff, 0.52, 0.02), MAI_COUNT);
      const maiColors = [0xffe14d, 0xffc300, 0xffd12a, 0xfff099];
      for (let i = 0; i < MAI_COUNT; i++) {
        const ctr = maiClusterCenters[i % maiClusterCenters.length];
        const rx = randRange(-1.85, 1.85);
        const ry = randRange(-0.95, 1.35);
        const rz = randRange(-1.85, 1.85);
        tmpDummy.position.set(ctr[0] + rx, ctr[1] + ry, ctr[2] + rz);
        tmpDummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
        const sc = randRange(0.75, 1.48);
        tmpDummy.scale.set(sc, sc * 0.85, sc);
        tmpDummy.updateMatrix();
        maiBlossomMesh.setMatrixAt(i, tmpDummy.matrix);
        maiBlossomMesh.setColorAt(i, new THREE.Color(maiColors[i % maiColors.length]));
      }
      maiBlossomMesh.instanceMatrix.needsUpdate = true;
      if (maiBlossomMesh.instanceColor) maiBlossomMesh.instanceColor.needsUpdate = true;
      maiTreeGroup.add(maiBlossomMesh);

      // Tiny hanging red li xi envelopes on lower Mai branches
      const lixiGeo = new THREE.BoxGeometry(0.24, 0.42, 0.04);
      const lixiInst = new THREE.InstancedMesh(lixiGeo, basicMat(0xe01e26), 16);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const r = randRange(2.4, 5.4);
        tmpDummy.position.set(Math.cos(a) * r, randRange(6.8, 10.6), Math.sin(a) * r);
        tmpDummy.rotation.set(0, rand() * Math.PI, (rand() - 0.5) * 0.25);
        tmpDummy.scale.set(1, 1, 1);
        tmpDummy.updateMatrix();
        lixiInst.setMatrixAt(i, tmpDummy.matrix);
      }
      lixiInst.instanceMatrix.needsUpdate = true;
      maiTreeGroup.add(lixiInst);

      scene.add(maiTreeGroup);
      registerAsm(maiTreeGroup, 1.8, 1.75, 'pop', 0.08);

      // Northern Peach Blossom Tree (Cay Dao Phai)
      const daoTreeGroup = new THREE.Group();
      daoTreeGroup.position.set(DAO_X, 0.08, DAO_Z);
      const daoCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.3, 2.5, -0.2),
        new THREE.Vector3(-0.4, 5.6, 0.25),
        new THREE.Vector3(0.1, 8.8, 0.0)
      ]);
      daoTreeGroup.add(enableShadows(new THREE.Mesh(new THREE.TubeGeometry(daoCurve, 12, 0.44, 6, false), stdMat(0x52342c, 0.9))));
      const daoPts = [
        [[-0.2, 4.4, 0.1], [-2.8, 6.4, 1.8]],
        [[0.2, 5.2, -0.1], [2.6, 7.2, 1.6]],
        [[-0.1, 6.2, -0.1], [-2.2, 8.6, -2.0]],
        [[0.15, 7.0, 0.1], [2.2, 9.2, -1.6]],
        [[0.0, 8.2, 0.0], [0.2, 10.6, 0.2]]
      ];
      const daoCenters = [];
      daoPts.forEach(([a, b]) => {
        const cv = new THREE.CatmullRomCurve3([new THREE.Vector3(...a), new THREE.Vector3(...b)]);
        daoTreeGroup.add(enableShadows(new THREE.Mesh(new THREE.TubeGeometry(cv, 7, 0.19, 5, false), stdMat(0x5c3a31, 0.9))));
        daoCenters.push(b);
      });
      const daoMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.38, 0), stdMat(0xffffff, 0.56), DAO_COUNT);
      const daoColors = [0xffb3c6, 0xff8fab, 0xffe5ec, 0xfb6f92];
      for (let i = 0; i < DAO_COUNT; i++) {
        const c = daoCenters[i % daoCenters.length];
        tmpDummy.position.set(c[0] + randRange(-1.7, 1.7), c[1] + randRange(-0.9, 1.15), c[2] + randRange(-1.7, 1.7));
        tmpDummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
        const s = randRange(0.7, 1.35);
        tmpDummy.scale.set(s, s * 0.85, s);
        tmpDummy.updateMatrix();
        daoMesh.setMatrixAt(i, tmpDummy.matrix);
        daoMesh.setColorAt(i, new THREE.Color(daoColors[i % daoColors.length]));
      }
      daoMesh.instanceMatrix.needsUpdate = true;
      if (daoMesh.instanceColor) daoMesh.instanceColor.needsUpdate = true;
      daoTreeGroup.add(daoMesh);
      scene.add(daoTreeGroup);
      registerAsm(daoTreeGroup, 2.15, 1.45, 'pop', 0.08);

      // Tall Bamboo Cay Neu ngay Tet
      const cayNeuGroup = new THREE.Group();
      cayNeuGroup.position.set(NEU_X, 0.08, NEU_Z);
      const neuCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.08, 4.5, 0.04),
        new THREE.Vector3(-0.08, 9.2, 0.0),
        new THREE.Vector3(0.55, 13.5, 0.35)
      ]);
      cayNeuGroup.add(enableShadows(new THREE.Mesh(new THREE.TubeGeometry(neuCurve, 14, 0.14, 6, false), stdMat(0x528f3b, 0.72))));
      // Top tuft + woven ring + bamboo wind chimes (khánh tre) + lucky red charms + glowing red lantern
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.9, 7), stdMat(0x3b7a2c, 0.82));
      tuft.position.set(0.55, 13.6, 0.35);
      tuft.rotation.z = -0.3;
      const neuRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 6, 12), stdMat(0xe0b354, 0.7));
      neuRing.rotation.x = Math.PI / 2;
      neuRing.position.set(0.65, 12.1, 0.35);
      const neuCharms = [];
      const charmGeo = new THREE.BoxGeometry(0.2, 1.05, 0.04);
      const chimeGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.72, 6);
      const chimeMat = stdMat(0xd6a656, 0.65);
      for (let c = 0; c < 3; c++) {
        const ca = (c / 3) * Math.PI * 2 + 0.5;
        const cx = 0.65 + Math.cos(ca) * 0.52;
        const cz = 0.35 + Math.sin(ca) * 0.52;
        const ch = new THREE.Mesh(charmGeo, basicMat(c === 1 ? 0xffba08 : 0xda251d));
        ch.position.set(cx, 11.2 - c * 0.14, cz);
        ch.rotation.y = -ca;
        cayNeuGroup.add(ch);
        neuCharms.push({ mesh: ch, baseRotZ: 0, phase: c * 1.4 });
        const bChime = new THREE.Mesh(chimeGeo, chimeMat);
        bChime.position.set(0.65 + Math.cos(ca + 0.55) * 0.44, 11.45, 0.35 + Math.sin(ca + 0.55) * 0.44);
        cayNeuGroup.add(bChime);
        neuCharms.push({ mesh: bChime, baseRotZ: 0, phase: c * 1.9 + 0.7 });
      }
      const neuLantern = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 6), basicMat(0xff3b30));
      neuLantern.scale.set(0.92, 1.2, 0.92);
      neuLantern.position.set(1.18, 12.22, 0.35);
      const neuHalo = makeGlowSprite(0xff6b35, 3.2, 0.72);
      neuHalo.position.copy(neuLantern.position);
      cayNeuGroup.add(tuft, neuRing, neuLantern, neuHalo);
      scene.add(cayNeuGroup);
      registerAsm(cayNeuGroup, 2.55, 1.35, 'rise', 0.08);

      // =========================================================================
      // 9. WOODEN PIER & SIGNATURE FLOWER BOAT (THUYEN HOA "Thanh Tiền" + ROSE)
      // =========================================================================
      const pierGroup = new THREE.Group();
      pierGroup.position.set(4.2, 0.1, 8.9);
      const pierDeck = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 4.8), stdMat(0x805130, 0.85)));
      pierDeck.position.set(0, 0.18, 0);
      pierGroup.add(pierDeck);
      const pierPostGeo = new THREE.CylinderGeometry(0.14, 0.16, 1.85, 6);
      const pierPostMat = stdMat(0x4d2e1a, 0.85);
      [[-1.3, 2.0], [1.3, 2.0], [-1.3, -1.6], [1.3, -1.6]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(pierPostGeo, pierPostMat);
        post.position.set(px, -0.15, pz);
        pierGroup.add(post);
      });
      scene.add(pierGroup);
      registerAsm(pierGroup, 1.9, 0.95, 'rise', 0.1);

      const wmGeo = new THREE.SphereGeometry(0.24, 8, 6);
      const wmMat = new THREE.MeshStandardMaterial({ map: watermelonTex, roughness: 0.45, metalness: 0.02, flatShading: true });
      const cargoGeo = new THREE.DodecahedronGeometry(0.29, 0);

      function buildFlowerBoat(withSignature) {
        const bg = new THREE.Group();
        // Curved wooden sampan hull
        const hullGeo = new THREE.BoxGeometry(5.8, 0.92, 1.95, 10, 2, 4);
        const hp = hullGeo.attributes.position;
        for (let i = 0; i < hp.count; i++) {
          const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i);
          const nx = Math.abs(x) / 2.9;
          const taper = 1.0 - Math.pow(nx, 2.2) * 0.72;
          hp.setZ(i, z * taper);
          if (y > 0) hp.setY(i, y + Math.pow(nx, 2.0) * 0.58);
          else hp.setY(i, y + Math.pow(nx, 2.4) * 0.42);
        }
        hullGeo.computeVertexNormals();
        const hull = enableShadows(new THREE.Mesh(hullGeo, stdMat(0x7d4c2a, 0.76)));
        hull.position.y = 0.12;
        bg.add(hull);

        // Woven bamboo arch canopy (mui thuyen)
        const canopyGeo = new THREE.CylinderGeometry(0.76, 0.76, 1.9, 10, 1, true, 0, Math.PI);
        canopyGeo.rotateZ(Math.PI / 2);
        canopyGeo.rotateX(Math.PI / 2);
        const canopy = new THREE.Mesh(canopyGeo, stdMat(0xc8a468, 0.88, 0, { double: true }));
        canopy.position.set(-1.12, 0.56, 0);
        bg.add(canopy);

        // Overflowing cargo: yellow chrysanthemums, orange marigolds, striped watermelons
        const cargoColors = [0xffd000, 0xffbe0b, 0xff7b00, 0xffe066, 0xfb8500];
        for (let i = 0; i < 16; i++) {
          const fl = new THREE.Mesh(cargoGeo, stdMat(cargoColors[i % cargoColors.length], 0.58));
          fl.scale.setScalar(randRange(0.84, 1.24));
          fl.position.set(randRange(-0.2, 2.05), randRange(0.58, 1.04), randRange(-0.56, 0.56));
          bg.add(fl);
        }
        // Round striped green watermelons (dua hau)
        for (let m = 0; m < 4; m++) {
          const wm = new THREE.Mesh(wmGeo, wmMat);
          wm.scale.set(1.18, 0.95, 0.95);
          wm.position.set(0.15 + m * 0.36, 0.7, (m % 2 === 0 ? -0.36 : 0.36));
          bg.add(wm);
        }

        // Boat bow lantern
        const bLan = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 5), basicMat(0xff3b30));
        bLan.position.set(2.55, 1.18, 0);
        bg.add(bLan);

        // Personal Signature Plaque: "Thanh Tiền" + red rose on BOTH sides of hull (clearly above waterline)
        const sigPlanes = [];
        if (withSignature) {
          const sigTex = createBoatSignatureTexture();
          const sigMat = new THREE.MeshBasicMaterial({
            map: sigTex,
            transparent: true,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2
          });
          const sigGeo = new THREE.PlaneGeometry(2.7, 0.76);
          [-1, 1].forEach((side) => {
            const pl = new THREE.Mesh(sigGeo, sigMat);
            pl.position.set(0.1, 0.28, side * 1.01);
            if (side < 0) pl.rotation.y = Math.PI;
            pl.visible = false;
            bg.add(pl);
            sigPlanes.push(pl);
          });
        }
        return { group: bg, sigPlanes };
      }

      const heroBoatObj = buildFlowerBoat(true);
      const heroBoat = heroBoatObj.group;
      const boatBaseZ = riverZ(5.6) + 0.1;
      heroBoat.position.set(5.6, 0.04, boatBaseZ);
      heroBoat.rotation.y = -0.18;
      scene.add(heroBoat);
      registerAsm(heroBoat, 2.7, 1.25, 'pop', 0.04);

      // Second smaller sampan gently gliding along the far-left river bend
      const driftBoatObj = buildFlowerBoat(false);
      const driftBoat = driftBoatObj.group;
      driftBoat.scale.setScalar(0.76);
      driftBoat.position.set(-10.5, -0.02, riverZ(-10.5));
      scene.add(driftBoat);
      registerAsm(driftBoat, 3.0, 1.15, 'pop', -0.02);

      // =========================================================================
      // 10. ARCHED VILLAGE GATE (CONG LANG), HOI AN LANTERNS & LION DANCE (MUA LAN)
      // =========================================================================
      const gateGroup = new THREE.Group();
      gateGroup.position.set(GATE_X, 0.1, GATE_Z);
      gateGroup.rotation.y = 0.62;
      // Twin stepped cream-ochre masonry pillars with stone plinths
      [-2.2, 2.2].forEach((px) => {
        const plinth = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.48, 1.42), stdMat(0x9a9387, 0.9)));
        plinth.position.set(px, 0.24, 0);
        const pil = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(1.12, 4.15, 1.12), stdMat(0xe5d3b0, 0.88)));
        pil.position.set(px, 2.48, 0);
        gateGroup.add(plinth, pil);
      });
      // Sculpted curved arch doorway (vòm cổng làng)
      const archSegGeo = new THREE.BoxGeometry(0.62, 0.52, 1.18);
      const archMat = stdMat(0xc4b088, 0.86);
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * Math.PI;
        const ax = Math.cos(a) * 1.65;
        const ay = 2.65 + Math.sin(a) * 1.45;
        const voussoir = enableShadows(new THREE.Mesh(archSegGeo, i === 4 ? stdMat(0xb63d2c, 0.72) : archMat));
        voussoir.position.set(ax, ay, 0);
        voussoir.rotation.z = a - Math.PI / 2;
        gateGroup.add(voussoir);
      }
      const gateBeam = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.86, 1.38), stdMat(0xd9c39b, 0.85)));
      gateBeam.position.set(0, 4.58, 0);
      gateGroup.add(gateBeam);
      // Red plaque "XUÂN ĐINH MÙI"
      const gPlaqueMat = new THREE.MeshBasicMaterial({ map: createPlaqueTexture('XUÂN ĐINH MÙI', '2027'), side: THREE.DoubleSide });
      const gPlaque = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 0.76), gPlaqueMat);
      gPlaque.position.set(0, 4.58, 0.73);
      gateGroup.add(gPlaque);
      // Double-tiered curved terracotta tiled roofs with upturned eaves (đao mái)
      function makeGateCurvedRoof(w, d, h, yPos) {
        const rGeo = new THREE.BoxGeometry(w, 0.36, d, 12, 1, 6);
        const rp = rGeo.attributes.position;
        for (let i = 0; i < rp.count; i++) {
          const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i);
          const nz = Math.abs(z) / (d * 0.5);
          const nx = Math.abs(x) / (w * 0.5);
          const slope = (1.0 - Math.pow(nz, 0.88)) * h;
          const lift = Math.pow(nz, 2.2) * Math.pow(nx, 2.0) * 0.52;
          rp.setY(i, y + slope + lift);
        }
        rGeo.computeVertexNormals();
        const m = enableShadows(new THREE.Mesh(rGeo, new THREE.MeshStandardMaterial({ map: roofTileTex, roughness: 0.72, metalness: 0.05, flatShading: true })));
        m.position.y = yPos;
        return m;
      }
      gateGroup.add(makeGateCurvedRoof(6.8, 2.75, 0.9, 5.15));
      gateGroup.add(makeGateCurvedRoof(4.4, 2.05, 1.0, 6.08));
      const gateRidge = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.24, 0.32), stdMat(0xd4a45a, 0.52, 0.2));
      gateRidge.position.set(0, 7.12, 0);
      gateGroup.add(gateRidge);
      // Red firecracker strings hanging inside gate pillars (dây pháo đỏ)
      const fcGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.16, 6);
      const fcMat = basicMat(0xda251d);
      const fcSway = [];
      [-1.45, 1.45].forEach((fx, fi) => {
        const strG = new THREE.Group();
        strG.position.set(fx, 4.12, 0.62);
        for (let k = 0; k < 6; k++) {
          const fc = new THREE.Mesh(fcGeo, k === 0 ? basicMat(0xffd24c) : fcMat);
          fc.position.set(Math.sin(k * 1.1) * 0.07, -k * 0.2 - 0.12, Math.cos(k * 1.1) * 0.05);
          fc.rotation.z = k % 2 === 0 ? 0.55 : -0.55;
          strG.add(fc);
        }
        gateGroup.add(strG);
        fcSway.push({ g: strG, phase: fi * 1.8 });
      });
      scene.add(gateGroup);
      registerAsm(gateGroup, 2.0, 1.35, 'rise', 0.1);

      // Festive Hoi An Silk Lantern Strings with wooden anchor posts (no floating cords)
      const lanternColors = [0xef233c, 0xffba08, 0xff7f11, 0x06d6a0, 0xec4899];
      const hoiAnLanterns = [];
      const lanternGroup = new THREE.Group();
      const postGeo = new THREE.CylinderGeometry(0.11, 0.14, 5.0, 6);
      const postMat = stdMat(0x5c3621, 0.85);
      const postCoords = [
        [-3.5, -2.5], [-6.0, -8.5], [6.0, -8.5]
      ];
      postCoords.forEach(([px, pz]) => {
        const post = enableShadows(new THREE.Mesh(postGeo, postMat));
        post.position.set(px, 2.4, pz);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.24, 6), stdMat(0xb63d2c, 0.72));
        cap.position.set(px, 4.95, pz);
        lanternGroup.add(post, cap);
      });
      const strings = [
        { from: [GATE_X + 1.5, 4.2, GATE_Z - 1.2], to: [-3.5, 4.6, -2.5], count: 5 },
        { from: [-6.0, 4.8, -8.5], to: [6.0, 4.8, -8.5], count: 7 },
        { from: [GATE_X + 2.5, 3.8, GATE_Z + 1.2], to: [BRIDGE_X - 1.3, 2.8, bZ - 2.6], count: 4 }
      ];
      const lGeo = new THREE.SphereGeometry(0.32, 8, 6);
      strings.forEach((st) => {
        const p0 = new THREE.Vector3(...st.from);
        const p1 = new THREE.Vector3((st.from[0] + st.to[0]) * 0.5, Math.min(st.from[1], st.to[1]) - 0.95, (st.from[2] + st.to[2]) * 0.5);
        const p2 = new THREE.Vector3(...st.to);
        const cv = new THREE.CatmullRomCurve3([p0, p1, p2]);
        const cord = new THREE.Mesh(new THREE.TubeGeometry(cv, 12, 0.03, 4, false), basicMat(0x2b1d14));
        lanternGroup.add(cord);
        for (let i = 1; i <= st.count; i++) {
          const t = i / (st.count + 1);
          const pos = cv.getPoint(t);
          const col = lanternColors[(i + hoiAnLanterns.length) % lanternColors.length];
          const lm = new THREE.Mesh(lGeo, basicMat(col));
          lm.scale.set(0.95, 1.25, 0.95);
          lm.position.set(pos.x, pos.y - 0.42, pos.z);
          lanternGroup.add(lm);
          const halo = makeGlowSprite(col, 2.2, 0.58);
          halo.position.copy(lm.position);
          lanternGroup.add(halo);
          hoiAnLanterns.push({ mesh: lm, halo, baseX: pos.x, phase: rand() * Math.PI * 2 });
        }
      });
      scene.add(lanternGroup);
      registerAsm(lanternGroup, 3.1, 1.1, 'pop', 0);

      // Animated Low-Poly Lion Dance Troupe (Doan mua lan) + Red Festival Drum (Trong hoi)
      const lionGroup = new THREE.Group();
      lionGroup.position.set(-5.8, 0.25, 1.9);
      lionGroup.rotation.y = 0.55;

      const lionHead = new THREE.Group();
      lionHead.position.set(0, 1.45, 0.85);
      const lhCore = enableShadows(new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), stdMat(0xda251d, 0.52)));
      lhCore.scale.set(1.08, 0.95, 1.15);
      const lhHorn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 6), stdMat(0xffd24c, 0.3, 0.7));
      lhHorn.position.set(0, 0.72, 0.1);
      lhHorn.rotation.x = 0.25;
      const lhJaw = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 0.72), stdMat(0xf4f1ea, 0.8));
      lhJaw.position.set(0, -0.45, 0.35);
      // Expressive blinking eyes & bouncing brows
      const lionEyes = [];
      const lionBrows = [];
      [-0.3, 0.3].forEach((ex) => {
        const eyeWrap = new THREE.Group();
        eyeWrap.position.set(ex, 0.16, 0.58);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.17, 7, 5), basicMat(0xffffff));
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), basicMat(0x111111));
        pupil.position.set(0, 0, 0.14);
        eyeWrap.add(eye, pupil);
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.18), stdMat(0xfff5db, 0.8));
        brow.position.set(ex, 0.38, 0.58);
        lionHead.add(eyeWrap, brow);
        lionEyes.push(eyeWrap);
        lionBrows.push(brow);
      });
      lionHead.add(lhCore, lhHorn, lhJaw);
      lionGroup.add(lionHead);

      const lionSegments = [];
      for (let s = 0; s < 4; s++) {
        const seg = enableShadows(new THREE.Mesh(
          new THREE.BoxGeometry(1.12 - s * 0.1, 0.88 - s * 0.08, 0.85),
          stdMat(s % 2 === 0 ? 0xda251d : 0xffbe0b, 0.62)
        ));
        seg.position.set(0, 0.96, 0.0 - s * 0.78);
        lionGroup.add(seg);
        lionSegments.push(seg);
      }
      const lionTail = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.75, 6), stdMat(0xffe066, 0.55));
      lionTail.rotation.x = -Math.PI / 2 - 0.3;
      lionTail.position.set(0, 1.02, -3.28);
      lionGroup.add(lionTail);
      scene.add(lionGroup);
      registerAsm(lionGroup, 3.2, 1.0, 'pop', 0.25);

      // Red Festival Drum (Trong hoi)
      const drumGroup = new THREE.Group();
      drumGroup.position.set(-8.1, 0.25, 0.6);
      drumGroup.rotation.y = 0.85;
      const drumCore = new THREE.Group();
      drumCore.position.y = 1.05;
      const drumBody = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.82, 12), stdMat(0xc81e1e, 0.52)));
      drumBody.rotation.x = Math.PI / 2;
      const drumSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.88, 12), stdMat(0xf5e6c8, 0.75));
      drumSkin.rotation.x = Math.PI / 2;
      drumCore.add(drumBody, drumSkin);
      const stand1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.2, 0.16), stdMat(0x522e1b, 0.8));
      stand1.position.set(-0.4, 0.52, 0); stand1.rotation.z = -0.35;
      const stand2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.2, 0.16), stdMat(0x522e1b, 0.8));
      stand2.position.set(0.4, 0.52, 0); stand2.rotation.z = 0.35;
      drumGroup.add(drumCore, stand1, stand2);
      scene.add(drumGroup);
      registerAsm(drumGroup, 3.1, 0.9, 'pop', 0.25);

      // =========================================================================
      // 11. BAMBOO CLUMPS, FLOWER POTS & FLOATING SPRING MINI-ISLANDS
      // =========================================================================
      const sceneryGroup = new THREE.Group();
      const bambooSpots = [
        [-19.5, -13.0], [-18.2, -11.4], [-21.0, -9.2], [18.5, -14.8], [20.2, -12.6],
        [19.4, -3.5], [21.2, -1.2], [-20.5, 2.0], [13.2, 18.6], [-12.6, 18.6]
      ];
      const bambooCulmGeo = new THREE.CylinderGeometry(0.11, 0.15, 6.2, 6);
      const bambooInst = new THREE.InstancedMesh(bambooCulmGeo, stdMat(0x4c9544, 0.72), bambooSpots.length * 4);
      const bambooLeafInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.95, 2.2, 6), stdMat(0x3a7d34, 0.78), bambooSpots.length * 4);
      let bIdx = 0;
      bambooSpots.forEach(([bx, bz]) => {
        for (let k = 0; k < 4; k++) {
          const ox = bx + randRange(-1.1, 1.1);
          const oz = bz + randRange(-1.1, 1.1);
          const hSc = randRange(0.72, 1.35);
          tmpDummy.position.set(ox, 3.0 * hSc, oz);
          tmpDummy.rotation.set(randRange(-0.08, 0.08), rand() * 3, randRange(-0.08, 0.08));
          tmpDummy.scale.set(1, hSc, 1);
          tmpDummy.updateMatrix();
          bambooInst.setMatrixAt(bIdx, tmpDummy.matrix);
          tmpDummy.position.set(ox, 6.1 * hSc, oz);
          tmpDummy.scale.set(0.85, 0.8 + rand() * 0.4, 0.85);
          tmpDummy.updateMatrix();
          bambooLeafInst.setMatrixAt(bIdx, tmpDummy.matrix);
          bIdx++;
        }
      });
      bambooInst.instanceMatrix.needsUpdate = true;
      bambooLeafInst.instanceMatrix.needsUpdate = true;
      sceneryGroup.add(bambooInst, bambooLeafInst);

      // Terracotta flower pots of yellow chrysanthemums & orange marigolds
      const potCoords = [
        [7.6, -9.8], [8.8, -11.4], [15.4, -10.8], [14.2, -13.2],
        [-7.8, -9.6], [-8.8, -11.2], [-14.2, 4.4], [-13.4, 3.0],
        [2.6, 5.4], [5.8, 5.8], [10.4, 1.4], [6.4, 2.8],
        [-4.2, -4.6], [4.2, -4.2], [-2.8, 17.0], [5.2, 17.5]
      ];
      const potMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 0.34, 0.56, 7), stdMat(0xb2432e, 0.78), potCoords.length);
      const potFlowerMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.56, 0), stdMat(0xffffff, 0.6), potCoords.length);
      potCoords.forEach(([px, pz], i) => {
        tmpDummy.position.set(px, 0.36, pz);
        tmpDummy.rotation.set(0, rand() * 3, 0);
        tmpDummy.scale.set(1, 1, 1);
        tmpDummy.updateMatrix();
        potMesh.setMatrixAt(i, tmpDummy.matrix);
        tmpDummy.position.set(px, 0.88, pz);
        tmpDummy.scale.set(1.1, 0.85, 1.1);
        tmpDummy.updateMatrix();
        potFlowerMesh.setMatrixAt(i, tmpDummy.matrix);
        potFlowerMesh.setColorAt(i, new THREE.Color(i % 2 === 0 ? 0xffcf00 : 0xff7b00));
      });
      potMesh.instanceMatrix.needsUpdate = true;
      potFlowerMesh.instanceMatrix.needsUpdate = true;
      if (potFlowerMesh.instanceColor) potFlowerMesh.instanceColor.needsUpdate = true;
      sceneryGroup.add(potMesh, potFlowerMesh);
      scene.add(sceneryGroup);
      registerAsm(sceneryGroup, 2.6, 1.25, 'pop', 0);

      // 2 Floating Spring Mist Mini-Islands
      const miniIslands = [];
      [
        { r: 34.5, y: 12.2, ang: 0.7, spd: 0.055, col: 0xffb3c6 },
        { r: 35.8, y: 8.6,  ang: 3.6, spd: 0.048, col: 0xffd12a }
      ].forEach((sp) => {
        const g = new THREE.Group();
        const top = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 1.6, 0.7, 7), stdMat(0x76b052, 0.85));
        const rock = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.6, 7), stdMat(0x75645b, 0.92));
        rock.rotation.x = Math.PI;
        rock.position.y = -1.6;
        const blossom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 0), stdMat(sp.col, 0.55));
        blossom.position.set(0.3, 1.35, 0);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.0, 5), stdMat(0x5a3a27, 0.88));
        trunk.position.set(0.3, 0.7, 0);
        g.add(top, rock, trunk, blossom);
        scene.add(g);
        miniIslands.push({ group: g, ...sp });
      });

      // =========================================================================
      // 12. SKY BACKDROP (STARS, MOON, SUN, CLOUDS), SWALLOWS, PETALS & FIREWORKS
      // =========================================================================
      const daySkyGroup = new THREE.Group();
      skyBackdropGroup.add(daySkyGroup);

      const springSun = new THREE.Group();
      springSun.add(new THREE.Mesh(new THREE.IcosahedronGeometry(12.5, 1), basicMat(0xfff4ad, { toneMapped: false })));
      springSun.add(makeGlowSprite(0xffd86b, 62, 0.65));
      springSun.position.set(178, -76, -245);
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
      createLowPolyCloud(-2.4, 310, -86, 3.6, 0.011);
      createLowPolyCloud(-1.2, 335, -78, 4.2, 0.008);
      createLowPolyCloud(-0.2, 300, -98, 3.3, 0.013);
      createLowPolyCloud(1.3, 325, -82, 3.8, 0.01);
      createLowPolyCloud(2.7, 345, -76, 4.4, 0.007);

      const nightSkyGroup = new THREE.Group();
      skyBackdropGroup.add(nightSkyGroup);

      // Golden Tet spring full moon (far away at r ~ 305)
      const tetMoon = new THREE.Group();
      tetMoon.add(new THREE.Mesh(new THREE.IcosahedronGeometry(11.5, 1), basicMat(0xfff4d4, { toneMapped: false })));
      tetMoon.add(makeGlowSprite(0xffd27a, 54, 0.55));
      tetMoon.position.set(-178, -76, -245);
      nightSkyGroup.add(tetMoon);

      const skyStarMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), basicMat(0xffffff), SKY_STAR_COUNT);
      const skyStars = [];
      for (let i = 0; i < SKY_STAR_COUNT; i++) {
        const th = rand() * Math.PI * 2;
        const ph = randRange(0.22, Math.PI * 0.72);
        const r = randRange(325, 415);
        const sx = r * Math.sin(ph) * Math.cos(th);
        const sy = r * Math.cos(ph);
        const sz = r * Math.sin(ph) * Math.sin(th);
        const size = randRange(0.75, 1.65);
        skyStars.push({ x: sx, y: sy, z: sz, size, phase: rand() * Math.PI * 2, spd: randRange(1.2, 3.2) });
        tmpDummy.position.set(sx, sy, sz);
        tmpDummy.scale.setScalar(size);
        tmpDummy.updateMatrix();
        skyStarMesh.setMatrixAt(i, tmpDummy.matrix);
        skyStarMesh.setColorAt(i, rand() > 0.65 ? new THREE.Color(0xffe6a3) : new THREE.Color(0xd8e8ff));
      }
      skyStarMesh.instanceMatrix.needsUpdate = true;
      if (skyStarMesh.instanceColor) skyStarMesh.instanceColor.needsUpdate = true;
      nightSkyGroup.add(skyStarMesh);

      // Animated Flock of Spring Swallows (Dan chim en - Day Mode)
      const swallows = [];
      for (let i = 0; i < 9; i++) {
        const sg = new THREE.Group();
        const body = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9, 5), basicMat(0x1b263b));
        body.rotation.x = Math.PI / 2;
        const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.34), basicMat(0x1b263b));
        wingL.geometry.translate(-0.47, 0, 0);
        const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.34), basicMat(0x1b263b));
        wingR.geometry.translate(0.47, 0, 0);
        sg.add(body, wingL, wingR);
        scene.add(sg);
        swallows.push({
          group: sg, wingL, wingR,
          ang: (i / 9) * Math.PI * 2,
          r: randRange(18, 30),
          y: randRange(14, 25),
          spd: randRange(0.32, 0.56),
          phase: rand() * Math.PI * 2,
          boost: 0
        });
      }

      // Drifting Falling Spring Blossom Petals (Golden Mai + Pink Dao)
      let petalMode = 1;
      const petalMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.04, 0.16), basicMat(0xffffff), PETAL_COUNT);
      petalMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const petals = [];
      for (let i = 0; i < PETAL_COUNT; i++) {
        petals.push({
          x: randRange(-30, 30), y: randRange(-4, 34), z: randRange(-30, 30),
          vy: randRange(0.85, 1.95), swayR: randRange(0.4, 1.2), swaySpd: randRange(0.7, 1.5),
          phase: rand() * Math.PI * 2, sc: randRange(0.8, 1.45)
        });
        const col = i % 3 === 0 ? 0xffb3c6 : (i % 3 === 1 ? 0xffe04d : 0xffd02a);
        petalMesh.setColorAt(i, new THREE.Color(col));
      }
      if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;
      scene.add(petalMesh);

      // Spring Energy Rings (assembly choreography — dedicated materials to avoid mutating matCache)
      const ringMat1 = new THREE.MeshBasicMaterial({ color: 0xffd24c, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
      const ringMat2 = new THREE.MeshBasicMaterial({ color: 0xff7aa2, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
      const energyRing1 = new THREE.Mesh(new THREE.RingGeometry(11.8, 12.6, 48), ringMat1);
      const energyRing2 = new THREE.Mesh(new THREE.RingGeometry(14.5, 15.1, 48), ringMat2);
      energyRing1.rotation.x = -Math.PI / 2;
      energyRing2.rotation.x = -Math.PI / 2;
      energyRing1.position.y = 0.45;
      energyRing2.position.y = 0.35;
      scene.add(energyRing1, energyRing2);

      // Grand Giao Thua Fireworks Engine (shared InstancedMesh pool)
      const fwMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.24, 0), basicMat(0xffffff), FW_COUNT);
      fwMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(fwMesh);
      const fwPool = Array.from({ length: FW_COUNT }, () => ({
        active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
        life: 0, maxLife: 1.5, size: 1.0, grav: 3.4, drag: 0.28
      }));
      let fwCursor = 0;
      const fwPalettes = [
        [0xffe066, 0xffb703, 0xfff8d6], // Royal Tet Gold
        [0xff2a55, 0xff7aa2, 0xffe066], // Crimson Ruby
        [0x2dd4bf, 0x6ee7b7, 0xfef08a], // Spring Jade
        [0xfb7185, 0xffb3c6, 0xffffff], // Peach Blossom
        [0xc084fc, 0xf472b6, 0xffe599]  // Lantern Orchid
      ];
      for (let i = 0; i < FW_COUNT; i++) {
        tmpDummy.scale.set(0.0001, 0.0001, 0.0001);
        tmpDummy.updateMatrix();
        fwMesh.setMatrixAt(i, tmpDummy.matrix);
        fwMesh.setColorAt(i, new THREE.Color(0xffe066));
      }
      fwMesh.instanceMatrix.needsUpdate = true;
      if (fwMesh.instanceColor) fwMesh.instanceColor.needsUpdate = true;

      const tempColor = new THREE.Color();
      let camShakePower = 0;

      function spawnFireworkBurst(cx, cy, cz, palIdx, willow = false) {
        const pal = fwPalettes[palIdx % fwPalettes.length];
        const count = isMobile ? (willow ? 34 : 30) : (willow ? 52 : 44);
        for (let k = 0; k < count; k++) {
          const idx = fwCursor;
          const p = fwPool[idx];
          fwCursor = (fwCursor + 1) % FW_COUNT;
          const u = Math.random(), v = Math.random();
          const th = 2 * Math.PI * u;
          const ph = Math.acos(2 * v - 1);
          const spd = willow ? (3.5 + Math.random() * 4.5) : (5.2 + Math.random() * 6.0);
          p.active = true;
          p.x = cx; p.y = cy; p.z = cz;
          p.vx = Math.sin(ph) * Math.cos(th) * spd;
          p.vy = Math.cos(ph) * spd + (willow ? 2.8 : 1.6);
          p.vz = Math.sin(ph) * Math.sin(th) * spd;
          p.life = 0;
          p.maxLife = willow ? (1.9 + Math.random() * 0.9) : (1.2 + Math.random() * 0.75);
          p.size = willow ? randRange(0.9, 1.45) : randRange(1.0, 1.7);
          p.grav = willow ? 4.8 : 3.5;
          p.drag = willow ? 0.36 : 0.25;
          tempColor.setHex(willow ? (k % 2 === 0 ? 0xffe88c : 0xffbe42) : pal[Math.floor(Math.random() * pal.length)]);
          fwMesh.setColorAt(idx, tempColor);
        }
        if (fwMesh.instanceColor) fwMesh.instanceColor.needsUpdate = true;
        camShakePower = Math.max(camShakePower, 0.2);
      }

      function spawnDayBlossomBurst(cx, cy, cz) {
        const pal = [0xffd12a, 0xffe066, 0xffb3c6, 0xff8fab, 0xffffff];
        const count = isMobile ? 28 : 42;
        for (let k = 0; k < count; k++) {
          const idx = fwCursor;
          const p = fwPool[idx];
          fwCursor = (fwCursor + 1) % FW_COUNT;
          const th = Math.random() * Math.PI * 2;
          const spd = 2.6 + Math.random() * 4.4;
          p.active = true;
          p.x = cx; p.y = cy; p.z = cz;
          p.vx = Math.cos(th) * spd;
          p.vy = 2.2 + Math.random() * 4.2;
          p.vz = Math.sin(th) * spd;
          p.life = 0;
          p.maxLife = 1.9 + Math.random() * 1.1;
          p.size = randRange(0.9, 1.5);
          p.grav = 1.9;
          p.drag = 0.55;
          tempColor.setHex(pal[Math.floor(Math.random() * pal.length)]);
          fwMesh.setColorAt(idx, tempColor);
        }
        if (fwMesh.instanceColor) fwMesh.instanceColor.needsUpdate = true;
      }

      // Choreographed 10-second Grand Giao Thua Night Fireworks Finale (frame-driven)
      const FINALE_CUES = [
        { t: 0.0,  x:   0.0, y: 26.5, z:   0.0, pal: 0, willow: true },
        { t: 0.4,  x: -14.0, y: 23.5, z:  -5.5, pal: 1, willow: false },
        { t: 0.4,  x:  14.0, y: 24.5, z:   5.5, pal: 2, willow: false },
        { t: 1.1,  x: -10.5, y: 28.0, z:  10.5, pal: 3, willow: true },
        { t: 1.6,  x:  12.5, y: 31.0, z: -11.0, pal: 0, willow: false },
        { t: 2.2,  x:  -2.5, y: 27.5, z: -13.5, pal: 4, willow: false },
        { t: 2.7,  x:   6.8, y: 25.5, z:  13.2, pal: 1, willow: true },
        { t: 3.3,  x: -16.5, y: 25.0, z:   2.5, pal: 2, willow: false },
        { t: 3.5,  x:  16.2, y: 26.0, z:  -2.5, pal: 3, willow: false },
        { t: 4.15, x:   0.0, y: 31.5, z:   2.0, pal: 0, willow: true },
        { t: 4.85, x: -12.0, y: 26.5, z: -11.5, pal: 4, willow: false },
        { t: 5.25, x:  12.0, y: 29.0, z:  10.5, pal: 2, willow: true },
        { t: 5.95, x:  -8.0, y: 29.5, z:   8.5, pal: 1, willow: false },
        { t: 6.35, x:  14.5, y: 31.5, z: -10.5, pal: 0, willow: true },
        { t: 7.05, x:   0.0, y: 28.5, z: -10.0, pal: 3, willow: false },
        { t: 7.6,  x: -15.0, y: 28.0, z:  -2.0, pal: 0, willow: true },
        { t: 7.6,  x:  15.0, y: 28.0, z:   2.0, pal: 1, willow: true },
        { t: 8.35, x:  -9.0, y: 31.5, z:   9.8, pal: 2, willow: false },
        { t: 8.7,  x:   9.0, y: 32.0, z:  -9.8, pal: 4, willow: false },
        { t: 9.25, x:  -5.5, y: 29.0, z:   0.0, pal: 1, willow: true },
        { t: 9.25, x:   5.5, y: 29.0, z:   0.0, pal: 0, willow: true },
        { t: 9.75, x:   0.0, y: 31.0, z:   0.0, pal: 0, willow: true }
      ];
      let finaleCueIdx = 0;

      function triggerFlash(op = 0.6) {
        flashLayer.style.opacity = String(op);
        trackTimeout(() => { flashLayer.style.opacity = '0'; }, 220);
      }

      function triggerCelebrationBurst() {
        if (isDarkMode) {
          const ang = Math.random() * Math.PI * 2;
          const r = 10.0 + Math.random() * 9.0;
          spawnFireworkBurst(Math.cos(ang) * r, 22.0 + Math.random() * 9.0, Math.sin(ang) * r, Math.floor(Math.random() * fwPalettes.length), Math.random() < 0.38);
        } else {
          const ang = Math.random() * Math.PI * 2;
          const r = 6.5 + Math.random() * 8.0;
          spawnDayBlossomBurst(Math.cos(ang) * r, 16.0 + Math.random() * 6.0, Math.sin(ang) * r);
          swallows.forEach((sw) => { sw.boost = 1.0; });
        }
      }

      // =========================================================================
      // 13. THEME ENGINE & CAMERA FRAMING
      // =========================================================================
      function applyTheme(dark) {
        isDarkMode = !!dark;
        daySkyGroup.visible = !isDarkMode;
        nightSkyGroup.visible = isDarkMode;
        riverUniforms.uIsDark.value = isDarkMode ? 1.0 : 0.0;
        vnFlagUniforms.uBright.value = isDarkMode ? 0.88 : 1.0;

        if (isDarkMode) {
          hemiLight.color.setHex(0x3e4c84);
          hemiLight.groundColor.setHex(0x1f172a);
          hemiLight.intensity = 0.56;
          dirLight.color.setHex(0x9fb8f5);
          dirLight.intensity = 0.58;
          dirLight.position.set(-20, 32, -16);
          houseWindowMats.forEach((m) => { m.emissiveIntensity = 1.15; });
          hoiAnLanterns.forEach((l) => { l.halo.visible = true; });
          neuHalo.visible = true;
          fireHalo.visible = true;
          swallows.forEach((s) => { s.group.visible = false; });
        } else {
          hemiLight.color.setHex(0xfff4df);
          hemiLight.groundColor.setHex(0x7e6b4c);
          hemiLight.intensity = 0.94;
          dirLight.color.setHex(0xfff2d2);
          dirLight.intensity = 1.32;
          dirLight.position.set(22, 38, 18);
          hearthLight.intensity = 0;
          plazaLight.intensity = 0;
          flagFinialHalo.scale.set(0.01, 0.01, 1);
          houseWindowMats.forEach((m) => { m.emissiveIntensity = 0.08; });
          hoiAnLanterns.forEach((l) => { l.halo.visible = false; });
          neuHalo.visible = false;
          fireHalo.visible = false;
          lotusMesh.visible = false;
          swallows.forEach((s) => { s.group.visible = true; });
        }
        if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
      }
      applyTheme(isDarkMode);

      const targetCenter = new THREE.Vector3(0, 6.4, 0);
      function getOptimalCamRadius() {
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        const aspect = w / h;
        const vFovHalf = (FOV_DEG * 0.5) * (Math.PI / 180);
        const tanV = Math.tan(vFovHalf);
        const tanH = tanV * aspect;
        const halfHeight = aspect < 0.85 ? 25.5 : 28.5;
        const halfWidth = aspect < 0.85 ? 28.5 : 34.5;
        return clamp(Math.max(halfHeight / tanV, halfWidth / tanH), 24, 215);
      }

      let camTheta = 0.34;
      let camPhi = 1.15;
      let targetPhi = 1.15;
      let baseFitRadius = getOptimalCamRadius();
      let camRadius = baseFitRadius;
      let targetRadius = baseFitRadius;
      let thetaVel = 0;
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
        targetRadius = clamp(baseFitRadius * zoomRatio, 24, 215);
      }
      syncViewportSize();
      camRadius = targetRadius;
      addTrackedListener(window, 'resize', syncViewportSize);
      addTrackedListener(window, 'orientationchange', () => trackTimeout(syncViewportSize, 120));

      // Orbit & Pinch-Zoom Controls
      const activePointers = new Map();
      let isDragging = false, lastX = 0, lastY = 0, lastPinchDist = 0, lastTapTime = 0;
      let hintDismissed = false;
      function dismissHint() {
        if (!hintDismissed) {
          hintDismissed = true;
          uiPatch({ dismissHint: true });
        }
      }
      const domEl = renderer.domElement;
      addTrackedListener(domEl, 'pointerdown', (e) => {
        if (hasStarted) startMusic();
        dismissHint();
        cinematicActive = false;
        const nowMs = performance.now();
        if (e.pointerType !== 'touch' || activePointers.size === 0) {
          if (nowMs - lastTapTime < 290 && hasStarted) {
            triggerCelebrationBurst();
            trackTimeout(triggerCelebrationBurst, 190);
          }
          lastTapTime = nowMs;
        }
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activePointers.size === 1) {
          isDragging = true; lastX = e.clientX; lastY = e.clientY;
        } else if (activePointers.size === 2) {
          isDragging = false;
          const pts = Array.from(activePointers.values());
          lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        }
        try { domEl.setPointerCapture(e.pointerId); } catch (_) {}
      });
      addTrackedListener(domEl, 'pointermove', (e) => {
        if (!activePointers.has(e.pointerId)) return;
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activePointers.size === 2) {
          const pts = Array.from(activePointers.values());
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          if (lastPinchDist > 12 && dist > 12) {
            targetRadius = clamp(targetRadius * (lastPinchDist / dist), 24, 215);
          }
          lastPinchDist = dist;
          return;
        }
        if (!isDragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX; lastY = e.clientY;
        camTheta -= dx * 0.0072;
        thetaVel = -dx * 0.0072;
        targetPhi = clamp(targetPhi - dy * 0.0054, 0.36, 1.54);
      });
      function onPointerUp(e) {
        activePointers.delete(e.pointerId);
        if (activePointers.size < 2) lastPinchDist = 0;
        if (activePointers.size === 1) {
          const rem = Array.from(activePointers.values())[0];
          lastX = rem.x; lastY = rem.y; isDragging = true;
        } else if (activePointers.size === 0) isDragging = false;
      }
      addTrackedListener(domEl, 'pointerup', onPointerUp);
      addTrackedListener(domEl, 'pointercancel', onPointerUp);
      addTrackedListener(domEl, 'wheel', (e) => {
        e.preventDefault();
        cinematicActive = false;
        if (hasStarted) startMusic();
        dismissHint();
        targetRadius = clamp(targetRadius * (e.deltaY > 0 ? 1.07 : 0.93), 24, 215);
      }, { passive: false });

      // =========================================================================
      // 14. MULTI-ACT ASSEMBLY & PLAYBACK CONTROLLER
      // =========================================================================
      let hasStarted = false;
      let isBuilding = false;
      let buildTime = 0;
      let autoFireworkTimer = 0;
      let introTimers = [];
      let allAsmSettled = false;
      let boatSigShown = false;
      let finaleReplayOffset = null;
      let finaleHasPlayedInNight = false;
      const BUILD_DONE_AT = 7.4;

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          if (disposed) return;
          for (let i = 0; i < fontRedrawCallbacks.length; i++) {
            try { fontRedrawCallbacks[i](); } catch (_) {}
          }
        });
      }

      function resetSceneForBuild() {
        allAsmSettled = false;
        boatSigShown = false;
        finaleReplayOffset = null;
        finaleHasPlayedInNight = false;
        asmGroups.forEach((obj) => {
          obj.userData._asmSettled = false;
          obj.scale.set(0.0001, 0.0001, 0.0001);
          obj.position.y = obj.userData._asmBaseY - (obj.userData._asmMode === 'rise' ? 5.2 : 0);
        });
        vnFlagMesh.visible = false;
        vnFlagUniforms.uUnfurl.value = 0;
        for (let i = 0; i < heroBoatObj.sigPlanes.length; i++) heroBoatObj.sigPlanes[i].visible = false;
        miniIslands.forEach((mi) => mi.group.scale.set(0.001, 0.001, 0.001));
        flagFinialHalo.scale.set(0.01, 0.01, 1);
        hearthLight.intensity = 0;
        plazaLight.intensity = 0;
        lotusMesh.visible = false;
        energyRing1.visible = false;
        energyRing2.visible = false;
        finaleCueIdx = 0;
        autoFireworkTimer = 0;
        camShakePower = 0;
        if (renderer.shadowMap.enabled) {
          renderer.shadowMap.autoUpdate = true;
          renderer.shadowMap.needsUpdate = true;
        }
      }

      function playIntroAndBuild() {
        introTimers.forEach((id) => { clearTimeout(id); activeTimeouts.delete(id); });
        introTimers = [];
        isBuilding = false;
        buildTime = 0;
        hintDismissed = false;
        resetSceneForBuild();

        camTheta = -0.58;
        targetPhi = 1.18;
        targetRadius = clamp(baseFitRadius * 0.68, 24, 215);
        cinematicActive = true;

        uiPatch({ showBrand: false, showCountdown: false, showHint: false, introState: 'idle' });
        introTimers.push(trackTimeout(() => { uiPatch({ introState: 'show' }); }, 80));
        introTimers.push(trackTimeout(() => {
          uiPatch({ introState: 'exit' });
          isBuilding = true;
          if (isDarkMode) {
            triggerFlash(0.5);
            spawnFireworkBurst(0, 12.0, 0, 0, false);
          } else {
            spawnDayBlossomBurst(0, 10.5, 0);
            swallows.forEach((s) => { s.boost = 1.0; });
          }
        }, 1900));
        introTimers.push(trackTimeout(() => {
          uiPatch({ showBrand: true, showCountdown: true });
        }, 2500));
        introTimers.push(trackTimeout(() => {
          if (!hintDismissed) uiPatch({ showHint: true });
        }, 8200));
        introTimers.push(trackTimeout(() => { dismissHint(); }, 15500));
      }

      function triggerStart(withMusic) {
        if (hasStarted) return;
        hasStarted = true;
        if (withMusic) { userMuted = false; startMusic(); }
        else userMuted = true;
        playIntroAndBuild();
      }

      // =========================================================================
      // 15. ANIMATION LOOP (Zero allocations, early-return settled flags)
      // =========================================================================
      let lastTime = performance.now();
      let pagePaused = document.hidden;
      let starTwinkleAccum = 0;
      let shadowFrameCounter = 0;

      addTrackedListener(document, 'visibilitychange', () => {
        pagePaused = document.hidden;
        if (!pagePaused) lastTime = performance.now();
      });

      function animate(now) {
        if (disposed) return;
        rafId = requestAnimationFrame(animate);
        if (pagePaused) return;

        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        const time = now * 0.001;

        if (isBuilding) buildTime += dt;

        // Shader uniforms (100% GPU driven)
        riverUniforms.uTime.value = time;
        vnFlagUniforms.uTime.value = time;

        // Cinematic Camera Crane Pullback -> Gentle Auto-Orbit
        if (cinematicActive && isBuilding) {
          const p = clamp(buildTime / 7.2, 0, 1);
          const ep = easeInOutCubic(p);
          camTheta = -0.58 + ep * 1.15;
          targetPhi = 1.22 - Math.sin(p * Math.PI) * 0.12 - ep * 0.12;
          targetRadius = clamp(baseFitRadius * (0.68 + 0.50 * ep), 24, 215);
          if (p >= 1) cinematicActive = false;
        } else if (!isDragging) {
          camTheta += 0.11 * dt + thetaVel;
          thetaVel *= Math.pow(0.04, dt);
        }
        camPhi += (targetPhi - camPhi) * Math.min(1, dt * 6.0);
        camRadius += (targetRadius - camRadius) * Math.min(1, dt * 5.2);

        let sx = 0, sy = 0;
        if (camShakePower > 0.004) {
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

        // Multi-Act Assembly Animation (with strict settled early-return)
        if (isBuilding && !allAsmSettled) {
          let settledCount = 0;
          for (let i = 0; i < asmGroups.length; i++) {
            const obj = asmGroups[i];
            if (obj.userData._asmSettled) { settledCount++; continue; }
            const t = (buildTime - obj.userData._asmDelay) / obj.userData._asmDur;
            if (t <= 0) continue;
            if (t >= 1) {
              obj.position.y = obj.userData._asmBaseY;
              obj.scale.set(obj.userData._asmBaseSX, obj.userData._asmBaseSY, obj.userData._asmBaseSZ);
              obj.userData._asmSettled = true;
              settledCount++;
            } else {
              const e = easeOutBack(t);
              const ec = easeOutCubic(t);
              obj.scale.set(
                obj.userData._asmBaseSX * Math.max(0.001, e),
                obj.userData._asmBaseSY * Math.max(0.001, e),
                obj.userData._asmBaseSZ * Math.max(0.001, e)
              );
              if (obj.userData._asmMode === 'rise') {
                obj.position.y = obj.userData._asmBaseY - (1 - ec) * 5.2;
              }
            }
          }
          if (settledCount >= asmGroups.length) allAsmSettled = true;
        }

        // Golden Spring Energy Rings during opening (hidden once faded)
        if (isBuilding && buildTime < 3.6) {
          energyRing1.visible = true;
          energyRing2.visible = true;
          const rf = buildTime / 3.6;
          const sc = 0.25 + easeOutCubic(Math.min(1, buildTime / 1.4)) * 1.15;
          energyRing1.scale.setScalar(sc);
          energyRing2.scale.setScalar(sc * 1.06);
          const op = (rf < 0.6 ? Math.min(1, buildTime / 0.4) : Math.max(0, 1 - (rf - 0.6) / 0.4));
          ringMat1.opacity = op * 0.65;
          ringMat2.opacity = op * 0.42;
        } else if (energyRing1.visible || energyRing2.visible) {
          ringMat1.opacity = 0;
          ringMat2.opacity = 0;
          energyRing1.visible = false;
          energyRing2.visible = false;
        }

        // Synchronized Vietnamese Flag hoist & unfurl (4.15s -> 5.7s)
        if (isBuilding && buildTime >= 4.15) {
          const fp = clamp((buildTime - 4.15) / 1.55, 0, 1);
          const efp = easeOutCubic(fp);
          const uf = Math.min(1.04, easeOutBack(fp));
          vnFlagMesh.visible = true;
          vnFlagMesh.position.y = 22.0 + efp * 3.4;
          vnFlagUniforms.uUnfurl.value = uf;
        } else {
          vnFlagMesh.visible = false;
          vnFlagUniforms.uUnfurl.value = 0;
        }

        // Reveal Boat "Thanh Tiền" Signature cleanly after boat easeOutBack completes (2.7 + 1.25 = 3.95s)
        const showBoatSig = isBuilding && buildTime >= 3.98;
        if (showBoatSig !== boatSigShown) {
          boatSigShown = showBoatSig;
          for (let i = 0; i < heroBoatObj.sigPlanes.length; i++) {
            heroBoatObj.sigPlanes[i].visible = showBoatSig;
          }
        }

        // Throttle shadow-map re-renders after assembly completes
        if (renderer.shadowMap.enabled && isBuilding && buildTime > BUILD_DONE_AT + 1.0) {
          renderer.shadowMap.autoUpdate = false;
          shadowFrameCounter++;
          if (shadowFrameCounter % 4 === 0) renderer.shadowMap.needsUpdate = true;
        }

        // Live Ambient Life: Boat bobbing, Drift boat, Lion dance, Drum pulse, Charms, Firecrackers, Steam
        if (isBuilding && buildTime > 2.8) {
          heroBoat.position.y = 0.04 + Math.sin(time * 1.8) * 0.06;
          heroBoat.rotation.z = Math.sin(time * 1.35) * 0.032;
          heroBoat.rotation.x = Math.cos(time * 1.6) * 0.02;

          const dbx = -12.5 + Math.sin(time * 0.25) * 4.5;
          driftBoat.position.set(dbx, -0.02 + Math.sin(time * 2.1 + 1.2) * 0.05, riverZ(dbx));
          driftBoat.rotation.y = Math.cos(time * 0.25) > 0 ? 0.1 : Math.PI - 0.1;

          // Mini-islands gentle orbit
          for (let i = 0; i < miniIslands.length; i++) {
            const mi = miniIslands[i];
            const pop = easeOutBack(clamp((buildTime - 3.6 - i * 0.3) / 1.1, 0, 1));
            const a = mi.ang + time * mi.spd;
            mi.group.position.set(Math.cos(a) * mi.r, mi.y + Math.sin(time * 1.1 + i) * 0.9, Math.sin(a) * mi.r);
            mi.group.scale.setScalar(Math.max(0.001, pop));
          }

          // Animated Lion Dance (with blinking eyes & bouncing brows) + Festival Drum synced pulse
          const beat = Math.abs(Math.sin(time * 5.2));
          lionHead.position.y = 1.42 + beat * 0.34;
          lionHead.rotation.x = -0.1 + Math.sin(time * 5.2) * 0.24;
          lionHead.rotation.y = Math.sin(time * 2.6) * 0.38;
          lhJaw.rotation.x = Math.max(0, Math.sin(time * 7.5)) * 0.32;
          const blinkCycle = (time % 3.6);
          const eyeScaleY = (blinkCycle > 3.38 && blinkCycle < 3.52) ? 0.12 : 1.0;
          for (let e = 0; e < lionEyes.length; e++) {
            lionEyes[e].scale.y = eyeScaleY;
            lionBrows[e].position.y = 0.38 + beat * 0.05;
          }
          for (let s = 0; s < lionSegments.length; s++) {
            const seg = lionSegments[s];
            seg.position.x = Math.sin(time * 3.8 - s * 0.7) * (0.14 + s * 0.08);
            seg.position.y = 0.96 + Math.abs(Math.sin(time * 5.2 - s * 0.55)) * 0.18;
          }
          lionTail.position.x = Math.sin(time * 3.8 - 2.9) * 0.44;
          lionTail.rotation.y = Math.sin(time * 5.2) * 0.35;
          const dPulse = 1 + Math.pow(beat, 4) * 0.1;
          drumCore.scale.set(dPulse, dPulse, 1 + Math.pow(beat, 4) * 0.04);

          // Swaying Cay Neu charms & bamboo chimes + gate firecracker strings
          for (let i = 0; i < neuCharms.length; i++) {
            const nc = neuCharms[i];
            nc.mesh.rotation.z = nc.baseRotZ + Math.sin(time * 2.1 + nc.phase) * 0.16;
          }
          for (let i = 0; i < fcSway.length; i++) {
            fcSway[i].g.rotation.z = Math.sin(time * 1.9 + fcSway[i].phase) * 0.09;
          }

          // Swaying Hoi An Silk Lanterns
          for (let i = 0; i < hoiAnLanterns.length; i++) {
            const hl = hoiAnLanterns[i];
            hl.mesh.position.x = hl.baseX + Math.sin(time * 1.7 + hl.phase) * 0.12;
            hl.halo.position.x = hl.mesh.position.x;
          }

          // Flickering Hearth Fire & Rising Steam above Banh Chung Pot
          const flick = 0.85 + Math.sin(time * 16.0) * 0.12 + Math.cos(time * 23.0) * 0.08;
          fireFlame.scale.set(0.9 + flick * 0.14, 0.8 + flick * 0.32, 0.9 + flick * 0.14);
          if (isDarkMode) {
            hearthLight.intensity = 2.4 * flick;
            plazaLight.intensity = 2.2 * (0.95 + Math.sin(time * 2.0) * 0.05);
            const fSc = 4.5 + Math.sin(time * 4.0) * 0.45;
            flagFinialHalo.scale.set(fSc, fSc, 1);
          }

          // Steam puffs
          for (let i = 0; i < STEAM_COUNT; i++) {
            const st = steamPuffs[i];
            st.age += dt;
            if (st.age >= st.maxAge) st.age -= st.maxAge;
            const f = st.age / st.maxAge;
            tmpDummy.position.set(
              5.4 + st.dx * f * 2.2 + Math.sin(time * 1.5 + i) * 0.16,
              1.85 + f * 3.4,
              HOUSE_Z + 4.6 + st.dz * f * 2.2
            );
            const sc = Math.sin(f * Math.PI) * 1.1 + 0.02;
            tmpDummy.scale.setScalar(sc);
            tmpDummy.rotation.set(time * 0.5 + i, time * 0.4, 0);
            tmpDummy.updateMatrix();
            steamMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          steamMesh.instanceMatrix.needsUpdate = true;
          steamMesh.visible = true;
        } else {
          steamMesh.visible = false;
        }

        // Night Lotus River Lanterns (Den hoa dang)
        if (isDarkMode && isBuilding && buildTime > 3.2) {
          lotusMesh.visible = true;
          for (let i = 0; i < LOTUS_COUNT; i++) {
            const lt = lotusItems[i];
            lt.x += lt.spd * dt;
            if (lt.x > 22.5) lt.x = -22.5;
            const fade = Math.sin(clamp((lt.x + 22.5) / 45.0, 0, 1) * Math.PI);
            tmpDummy.position.set(lt.x, 0.08 + Math.sin(time * 2.2 + lt.phase) * 0.04, riverZ(lt.x) + lt.zOff);
            tmpDummy.rotation.set(0, time * 0.5 + lt.phase, 0);
            tmpDummy.scale.setScalar(Math.max(0.01, lt.sc * fade));
            tmpDummy.updateMatrix();
            lotusMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          lotusMesh.instanceMatrix.needsUpdate = true;
        } else {
          lotusMesh.visible = false;
        }

        // Day Mode Swallows (Dan chim en)
        if (!isDarkMode) {
          for (let i = 0; i < swallows.length; i++) {
            const sw = swallows[i];
            sw.boost = Math.max(0, sw.boost - dt * 0.35);
            sw.ang += (sw.spd + sw.boost * 0.65) * dt;
            const sx2 = Math.cos(sw.ang) * sw.r;
            const sz2 = Math.sin(sw.ang) * sw.r;
            const sy2 = sw.y + Math.sin(time * 1.6 + sw.phase) * 1.5;
            const nx = Math.cos(sw.ang + 0.08) * sw.r;
            const nz = Math.sin(sw.ang + 0.08) * sw.r;
            sw.group.position.set(sx2, sy2, sz2);
            sw.group.lookAt(nx, sy2 + 0.2, nz);
            const flap = Math.sin(time * (12 + sw.boost * 8) + sw.phase) * 0.6;
            sw.wingL.rotation.z = flap;
            sw.wingR.rotation.z = -flap;
          }
          springSun.rotation.y += 0.05 * dt;
          for (let c = 0; c < springClouds.length; c++) {
            const cl = springClouds[c];
            cl.ang += cl.spd * dt;
            const cy = cl.baseY + Math.sin(time * 0.3 + cl.phase) * 2.0;
            cl.group.position.set(Math.cos(cl.ang) * cl.rad, cy, Math.sin(cl.ang) * cl.rad);
            cl.group.lookAt(0, cy, 0);
          }
        } else {
          starTwinkleAccum += dt;
          if (starTwinkleAccum >= 0.05) {
            starTwinkleAccum = 0;
            for (let i = 0; i < SKY_STAR_COUNT; i++) {
              const st = skyStars[i];
              const tw = 0.55 + 0.45 * Math.sin(time * st.spd + st.phase);
              tmpDummy.position.set(st.x, st.y, st.z);
              tmpDummy.scale.setScalar(st.size * tw);
              tmpDummy.updateMatrix();
              skyStarMesh.setMatrixAt(i, tmpDummy.matrix);
            }
            skyStarMesh.instanceMatrix.needsUpdate = true;
          }
        }

        // Falling Spring Petals
        if (petalMode > 0) {
          petalMesh.visible = true;
          const pMult = petalMode === 2 ? 1.95 : 1.0;
          const wind = Math.sin(time * 0.5) * (petalMode === 2 ? 1.85 : 0.65);
          for (let i = 0; i < PETAL_COUNT; i++) {
            const pt = petals[i];
            pt.y -= pt.vy * pMult * dt;
            pt.x += wind * dt;
            if (pt.y < -4) { pt.y = 34; pt.x = randRange(-30, 30); pt.z = randRange(-30, 30); }
            if (pt.x > 30) pt.x -= 60;
            if (pt.x < -30) pt.x += 60;
            const px = pt.x + Math.sin(time * pt.swaySpd + pt.phase) * pt.swayR;
            const pz = pt.z + Math.cos(time * pt.swaySpd * 0.8 + pt.phase) * pt.swayR * 0.6;
            const dCam2 = Math.hypot(px - camera.position.x, pt.y - camera.position.y, pz - camera.position.z);
            const nearClip = clamp((dCam2 - 10) / 8, 0.001, 1.0);
            tmpDummy.position.set(px, pt.y, pz);
            tmpDummy.rotation.set(time * 1.4 + pt.phase, time * 1.1, time * 0.8);
            tmpDummy.scale.setScalar(pt.sc * nearClip);
            tmpDummy.updateMatrix();
            petalMesh.setMatrixAt(i, tmpDummy.matrix);
          }
          petalMesh.instanceMatrix.needsUpdate = true;
        } else {
          petalMesh.visible = false;
        }

        // Grand 10-Second Giao Thua Night Fireworks Finale (frame-driven, zero leaks)
        if (isBuilding && isDarkMode) {
          if (finaleReplayOffset === null && buildTime >= BUILD_DONE_AT) {
            finaleReplayOffset = buildTime;
            finaleCueIdx = 0;
            finaleHasPlayedInNight = true;
          }
          if (finaleReplayOffset !== null && finaleCueIdx < FINALE_CUES.length) {
            const finaleT = buildTime - finaleReplayOffset;
            while (finaleCueIdx < FINALE_CUES.length && finaleT >= FINALE_CUES[finaleCueIdx].t) {
              const cue = FINALE_CUES[finaleCueIdx++];
              spawnFireworkBurst(cue.x, cue.y, cue.z, cue.pal, cue.willow);
              if (cue.t < 0.1 || cue.t > 9.1) triggerFlash(0.45);
            }
          }
          if (finaleReplayOffset !== null && (buildTime - finaleReplayOffset) > 10.6) {
            autoFireworkTimer += dt;
            if (autoFireworkTimer >= 6.2) {
              autoFireworkTimer = 0;
              triggerCelebrationBurst();
            }
          }
        } else if (isBuilding && buildTime > BUILD_DONE_AT + 0.6) {
          autoFireworkTimer += dt;
          if (autoFireworkTimer >= 8.8) {
            autoFireworkTimer = 0;
            triggerCelebrationBurst();
          }
        }

        // Update Fireworks / Blossom Confetti Pool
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

      // Initialize ready-state & begin render loop
      resetSceneForBuild();
      lastTime = performance.now();
      rafId = requestAnimationFrame(animate);

      // =========================================================================
      // 16. PUBLIC MOMENTS HUB LIFECYCLE API + STRICT CLEANUP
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
          trackTimeout(triggerCelebrationBurst, 240);
          if (isDarkMode) trackTimeout(triggerCelebrationBurst, 480);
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
          try { isMusicPlaying = false; bgMusic.pause(); } catch (_) {}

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
              geos.add(obj.geometry);
              obj.geometry.dispose();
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
            if (renderer.renderLists && typeof renderer.renderLists.dispose === 'function') {
              renderer.renderLists.dispose();
            }
            renderer.dispose();
            if (typeof renderer.forceContextLoss === 'function') {
              renderer.forceContextLoss();
            }
            if (renderer.domElement && renderer.domElement.parentNode) {
              renderer.domElement.parentNode.removeChild(renderer.domElement);
            }
          } catch (_) {}
        }
      };
    }
  };
})();
