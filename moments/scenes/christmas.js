/* TOMORROW Moments - Christmas 3D Voxel Wonderland Module
 * Preserved 100% intact from /christmas/index.html with strict dispose() cleanup.
 */
(function () {
  'use strict';
  window.TOMORROW_MOMENTS_SCENES = window.TOMORROW_MOMENTS_SCENES || {};

  window.TOMORROW_MOMENTS_SCENES['christmas'] = {
    mount(ctx) {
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

      // Guard animate against disposed state
      'use strict';

      // =========================================================================
      // 1. DETERMINISTIC PRNG & EASING UTILITIES
      // =========================================================================
      let seed = 20261225;
      function rand() {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      }
      function randRange(a, b) { return a + (b - a) * rand(); }
      function clamp(v, min, max) { return v < min ? min : v > max ? max : v; }

      function easeOutBack(t) {
        const c1 = 1.70158;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      }
      function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
      function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

      // =========================================================================
      // 2. VIEWPORT & SHELL SETUP
      // =========================================================================
      const appShell = ctx.appShell;
      const container = ctx.container;
      const flashLayer = ctx.flashLayer;
      const isEmbedded = !!ctx.isEmbedded;

      const isMobile = !!ctx.isMobile;
      const isTablet = !!ctx.isTablet;

      function applyShellHeight() {}
      // shell height owned by Moments hub

      // =========================================================================
      // 3. AUDIO CONTROLLER (LAST CHRISTMAS + 107.6 BPM BEAT SYNC)
      // =========================================================================
      const bgMusic = ctx.bgMusic;
      const audioBtn = { classList: { add() { uiPatch({ audioPlaying: true }); }, remove() { uiPatch({ audioPlaying: false }); } }, addEventListener() {} };
      const TARGET_VOL = 0.65;
      let isMusicPlaying = false;
      let userMuted = false;
      let fadeTimer = null;
      let musicPlayToken = 0;

      function fadeVolume(toVol, durationMs, onDone) {
        if (fadeTimer) { clearInterval(fadeTimer); activeIntervals.delete(fadeTimer); }
        const startVol = bgMusic.volume;
        const steps = Math.max(1, Math.round(durationMs / 40));
        let step = 0;
        fadeTimer = trackInterval(() => {
          step++;
          bgMusic.volume = clamp(startVol + (toVol - startVol) * (step / steps), 0, 1);
          if (step >= steps) {
            if (fadeTimer) { clearInterval(fadeTimer); activeIntervals.delete(fadeTimer); }
            fadeTimer = null;
            if (onDone) onDone();
          }
        }, 40);
      }

      function startMusic() {
        if (isMusicPlaying || userMuted) return;
        const token = ++musicPlayToken;
        bgMusic.volume = 0.01;
        const p = bgMusic.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (disposed || token !== musicPlayToken) return;
            isMusicPlaying = true;
            audioBtn.classList.add('playing');
            fadeVolume(TARGET_VOL, 1200);
          }).catch(() => {});
        }
      }

      function stopMusic() {
        if (!isMusicPlaying) return;
        isMusicPlaying = false;
        audioBtn.classList.remove('playing');
        fadeVolume(0, 360, () => {
          if (!isMusicPlaying) bgMusic.pause();
        });
      }

      audioBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isMusicPlaying) {
          userMuted = true;
          stopMusic();
        } else {
          userMuted = false;
          startMusic();
        }
      });

      function getMusicBeatPulse(time) {
        // Locked to 107.6 BPM of Wham! - Last Christmas
        const clock = (isMusicPlaying && !bgMusic.paused) ? bgMusic.currentTime : time;
        const beatPhase = (clock * (107.6 / 60)) % 1;
        return Math.pow(Math.max(0, 1 - beatPhase * 2.1), 2);
      }

      // =========================================================================
      // 4. DAY / NIGHT THEME ENGINE
      // =========================================================================
      const themeBtn = { addEventListener() {} };
      const themeIcon = { innerHTML: '' };
      const ICON_SUN = '<circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>';
      const ICON_MOON = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>';

      function isNightHour() {
        const h = new Date().getHours();
        return h >= 18 || h < 6;
      }
      let isDarkMode = !!ctx.isDark;

      // =========================================================================
      // 5. THREE.JS SCENE, RENDERER, TEXTURES & LIGHTS
      // =========================================================================
      const scene = new THREE.Scene();
      const FOV_DEG = 41;
      const camera = new THREE.PerspectiveCamera(FOV_DEG, 1, 0.5, 1000);

      // Camera-centered backdrop group so stars, moon, sun, clouds, and aurora
      // always stay behind the island (r >= 290) regardless of zoom or orbit.
      const skyBackdropGroup = new THREE.Group();
      scene.add(skyBackdropGroup);

      const renderer = new THREE.WebGLRenderer({ antialias: !isMobile, alpha: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.0 : 1.25));
      renderer.shadowMap.enabled = !isMobile;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.shadowMap.autoUpdate = true;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      container.appendChild(renderer.domElement);

      function getOptimalCamRadius() {
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        const aspect = w / h;
        const vFovHalf = (FOV_DEG * 0.5) * (Math.PI / 180);
        const tanV = Math.tan(vFovHalf);
        const tanH = tanV * aspect;
        const halfHeight = 35.0;
        const halfWidth = 43.0;
        return clamp(Math.max(halfHeight / tanV, halfWidth / tanH), 24, 220);
      }

      function createVoxelBevelTexture() {
        const c = document.createElement('canvas');
        c.width = 32; c.height = 32;
        const g = c.getContext('2d');
        g.fillStyle = '#ffffff';
        g.fillRect(0, 0, 32, 32);
        g.strokeStyle = 'rgba(0, 0, 0, 0.08)';
        g.lineWidth = 2;
        g.strokeRect(1, 1, 30, 30);
        g.fillStyle = 'rgba(255, 255, 255, 0.16)';
        g.fillRect(2, 2, 28, 2);
        g.fillRect(2, 2, 2, 28);
        for (let y = 4; y < 28; y += 4) {
          for (let x = 4; x < 28; x += 4) {
            if ((x + y) % 8 === 0) {
              g.fillStyle = 'rgba(0, 0, 0, 0.022)';
              g.fillRect(x, y, 4, 4);
            }
          }
        }
        const tex = new THREE.CanvasTexture(c);
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.LinearMipMapLinearFilter;
        return tex;
      }

      function createSoftGlowTexture() {
        const c = document.createElement('canvas');
        c.width = 128; c.height = 128;
        const g = c.getContext('2d');
        const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
        grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
        grad.addColorStop(0.22, 'rgba(255, 246, 210, 0.72)');
        grad.addColorStop(0.55, 'rgba(255, 215, 130, 0.22)');
        grad.addColorStop(1.0, 'rgba(255, 200, 100, 0.0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
      }

      const voxelTex = createVoxelBevelTexture();
      const glowTex = createSoftGlowTexture();
      const boxGeo = new THREE.BoxGeometry(1, 1, 1);

      function makeGlowSprite(hex, scale, opacity = 0.85) {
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

      const hemiLight = new THREE.HemisphereLight(0xdff0ff, 0x4b5d73, 0.85);
      scene.add(hemiLight);

      const dirLight = new THREE.DirectionalLight(0xfff6e5, 1.25);
      dirLight.position.set(18, 34, 16);
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.width = 1024;
      dirLight.shadow.mapSize.height = 1024;
      dirLight.shadow.camera.near = 6;
      dirLight.shadow.camera.far = 95;
      const dCam = 40;
      dirLight.shadow.camera.left = -dCam;
      dirLight.shadow.camera.right = dCam;
      dirLight.shadow.camera.top = dCam;
      dirLight.shadow.camera.bottom = -dCam;
      dirLight.shadow.bias = -0.0006;
      scene.add(dirLight);

      const fillLight = new THREE.DirectionalLight(0x88b8ff, 0.35);
      fillLight.position.set(-16, 12, -14);
      scene.add(fillLight);

      const starLight = new THREE.PointLight(0xffd260, 0, 50, 1.35);
      starLight.position.set(0, 24.0, 0);
      scene.add(starLight);

      const starHalo = makeGlowSprite(0xffe07d, 0.01, 0.92);
      starHalo.position.set(0, 24.0, 0);
      scene.add(starHalo);

      const treeWarmLight = new THREE.PointLight(0xffb44c, 0, 34, 1.4);
      treeWarmLight.position.set(0, 12.5, 0);
      scene.add(treeWarmLight);

      const cityAmbientLight = new THREE.PointLight(0xffb866, 0, 72, 1.35);
      cityAmbientLight.position.set(0, 12.5, 0);
      scene.add(cityAmbientLight);

      const lampHalos = [];

      // =========================================================================
      // 6. 3D REAL-TIME SHADER AURORA BOREALIS CURTAINS (NIGHT SKY)
      // =========================================================================
      const aurora3DGroup = new THREE.Group();
      skyBackdropGroup.add(aurora3DGroup);

      const auroraUniforms = {
        uTime: { value: 0 },
        uIntensity: { value: 0.78 }
      };

      function createAuroraCurtain(radius, height, yPos, thetaStart, thetaLen, seedShift) {
        const geo = new THREE.CylinderGeometry(radius, radius * 1.06, height, 36, 6, true, thetaStart, thetaLen);
        const mat = new THREE.ShaderMaterial({
          uniforms: {
            uTime: auroraUniforms.uTime,
            uIntensity: auroraUniforms.uIntensity,
            uShift: { value: seedShift }
          },
          vertexShader: `
            uniform float uTime;
            uniform float uShift;
            varying vec2 vUv;
            void main() {
              vUv = uv;
              vec3 p = position;
              float wave = sin(uv.x * 12.0 + uTime * 0.55 + uShift) * 9.5
                         + cos(uv.x * 7.0 - uTime * 0.35 + uShift * 1.7) * 6.0;
              p.x += normalize(position.xz).x * wave * (0.4 + uv.y * 0.6);
              p.z += normalize(position.xz).y * wave * (0.4 + uv.y * 0.6);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
            }
          `,
          fragmentShader: `
            uniform float uTime;
            uniform float uIntensity;
            uniform float uShift;
            varying vec2 vUv;
            void main() {
              float streak1 = sin(vUv.x * 26.0 + uTime * 0.8 + uShift) * 0.5 + 0.5;
              float streak2 = sin(vUv.x * 48.0 - uTime * 1.15 + vUv.y * 2.0) * 0.5 + 0.5;
              float curtain = pow(streak1 * 0.65 + streak2 * 0.35, 1.6);
              float vFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
              float hFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
              vec3 cEmerald = vec3(0.14, 0.92, 0.62);
              vec3 cCyan    = vec3(0.22, 0.78, 1.0);
              vec3 cViolet  = vec3(0.62, 0.42, 0.98);
              vec3 col = mix(cEmerald, cCyan, smoothstep(0.15, 0.65, vUv.y));
              col = mix(col, cViolet, smoothstep(0.55, 0.98, vUv.y));
              float alpha = curtain * vFade * hFade * uIntensity * 0.52;
              gl_FragColor = vec4(col, alpha);
            }
          `,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.y = yPos;
        return mesh;
      }

      aurora3DGroup.add(createAuroraCurtain(300, 120, 12, -Math.PI * 0.85, Math.PI * 1.35, 0.0));
      aurora3DGroup.add(createAuroraCurtain(340, 130, 26, Math.PI * 0.15, Math.PI * 1.25, 2.4));

      // =========================================================================
      // 7. MAGIC PRE-START CORE, SKY PILLAR, MAGIC RINGS & WEAVING COMETS
      // =========================================================================
      const magicCoreGroup = new THREE.Group();
      magicCoreGroup.position.set(0, 8.6, 0);
      scene.add(magicCoreGroup);

      const coreCrystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.45, 0),
        new THREE.MeshBasicMaterial({ color: 0xffe694, transparent: true, opacity: 0.94 })
      );
      const coreHeart = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.8, 0),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98 })
      );
      const coreHalo = makeGlowSprite(0xffe07d, 9.5, 0.8);
      const coreRing1 = new THREE.Mesh(
        new THREE.TorusGeometry(2.8, 0.06, 8, 48),
        new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.78 })
      );
      const coreRing2 = new THREE.Mesh(
        new THREE.TorusGeometry(3.6, 0.045, 8, 48),
        new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.62 })
      );
      coreRing1.rotation.x = Math.PI * 0.35;
      coreRing2.rotation.x = -Math.PI * 0.28;
      coreRing2.rotation.y = Math.PI * 0.25;
      magicCoreGroup.add(coreCrystal, coreHeart, coreHalo, coreRing1, coreRing2);

      // Vertical Celestial Sky Beam (Fires at Assembly Opening & Star Ignition)
      const skyBeamMat = new THREE.MeshBasicMaterial({
        color: 0xfff0b0,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const skyBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 2.8, 88, 24, 1, true), skyBeamMat);
      skyBeam.position.set(0, 42, 0);
      scene.add(skyBeam);

      // Ground Magic Runes / Rings
      const groundRingMat1 = new THREE.MeshBasicMaterial({ color: 0xffdf80, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
      const groundRingMat2 = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
      const groundRing1 = new THREE.Mesh(new THREE.RingGeometry(12.6, 13.15, 64), groundRingMat1);
      const groundRing2 = new THREE.Mesh(new THREE.RingGeometry(14.3, 14.7, 64), groundRingMat2);
      groundRing1.rotation.x = -Math.PI / 2;
      groundRing2.rotation.x = -Math.PI / 2;
      groundRing1.position.y = 0.25;
      groundRing2.position.y = 0.15;
      scene.add(groundRing1, groundRing2);

      // Double Expanding Shockwave Rings on Star Ignition
      const shockMat1 = new THREE.MeshBasicMaterial({ color: 0xffe999, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
      const shockMat2 = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
      const starShock1 = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.55, 48), shockMat1);
      const starShock2 = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.15, 48), shockMat2);
      starShock1.position.set(0, 24.0, 0);
      starShock2.position.set(0, 24.0, 0);
      starShock1.rotation.x = Math.PI / 2;
      starShock2.rotation.x = Math.PI / 2.6;
      scene.add(starShock1, starShock2);

      // 3 Magic Weaving Comets spiraling upward during assembly
      const weavingComets = [0xffe47a, 0x5ce1ff, 0xff7aa2].map((hex, idx) => {
        const sp = makeGlowSprite(hex, 2.8, 0.95);
        sp.visible = false;
        scene.add(sp);
        return { sprite: sp, phase: idx * (Math.PI * 2 / 3), emitAccum: 0 };
      });

      // =========================================================================
      // 8. GRAND VOXEL WONDERLAND BUILDER (ISLAND + VILLAGE + TREE + TRACK)
      // =========================================================================
      const terrainVoxels = [];
      const solidVoxels = [];
      const glossyVoxels = [];
      const emissiveVoxels = [];
      const occupied = new Set();

      function varyColor(hex, variance = 0.045) {
        const col = new THREE.Color(hex);
        col.offsetHSL(0, 0, (rand() - 0.5) * 2 * variance);
        return col;
      }

      function addVoxel(list, x, y, z, hex, delay, opts = {}) {
        const key = `${Math.round(x * 2)},${Math.round(y * 2)},${Math.round(z * 2)}`;
        if (!opts.allowOverlap && occupied.has(key)) return;
        if (!opts.allowOverlap) occupied.add(key);

        const col = opts.exactColor ? new THREE.Color(hex) : varyColor(hex, opts.variance ?? 0.04);
        list.push({
          x, y, z,
          sx: opts.sx ?? 1,
          sy: opts.sy ?? 1,
          sz: opts.sz ?? 1,
          color: col,
          baseColor: col.clone(),
          delay,
          flyY: opts.flyY ?? 4.2,
          swirlRad: opts.swirlRad ?? 1.45,
          radialFly: opts.radialFly ?? 0.55,
          spin: opts.spin ?? 0.65,
          twinkle: !!opts.twinkle,
          twinklePhase: rand() * Math.PI * 2,
          twinkleSpeed: randRange(2.4, 4.8),
          isStar: !!opts.isStar,
          isWindow: !!opts.isWindow,
          isGarland: !!opts.isGarland
        });
      }

      const R_TRACK = 7.15;
      const FLAG_X = 12.8;
      const FLAG_Z = -13.0;

      function buildVoxelWorld() {
        seed = 20261225;
        terrainVoxels.length = 0;
        solidVoxels.length = 0;
        glossyVoxels.length = 0;
        emissiveVoxels.length = 0;
        occupied.clear();

        // A. FLOATING VOXEL SNOWY ISLAND (SPACIOUS 3-ZONE WINTER METROPOLIS: ISLAND_R = 32.0)
        // Outer flat snow tiles outside roads, ponds, and buildings merge into 2x1x2 blocks in terrainVoxels (castShadow=false)
        const ISLAND_R = 32.0;
        const buildingFootprints = [
          [8.4, -5.6, 4.2], [-14.2, -10.4, 3.6], [16.4, 3.0, 3.4], [-16.6, 6.2, 3.4],
          [10.6, 15.0, 3.4], [0, -25.4, 5.2], [22.8, -11.4, 4.6], [-23.2, -12.6, 4.5],
          [0, 25.0, 4.2], [24.4, 1.6, 3.4], [23.6, 10.6, 3.4], [17.6, 19.4, 3.4],
          [8.8, 24.2, 3.4], [-24.4, 3.2, 3.4], [-22.8, 13.4, 3.4], [-23.0, -4.6, 3.4],
          [-11.2, -23.0, 3.4], [11.4, -22.8, 3.4], [19.2, -19.8, 3.4],
          [-6.8, 13.8, 2.8], [2.8, -14.8, 2.8], [18.2, 13.8, 2.8], [-6.4, 23.6, 2.8],
          [-19.6, -20.2, 2.8], [6.2, -19.2, 2.8], [FLAG_X, FLAG_Z, 2.8]
        ];

        function isInsideIslandTop(x, z) {
          const dist = Math.hypot(x, z);
          const organicEdge = Math.sin(x * 0.24) * 1.15 + Math.cos(z * 0.24) * 1.15;
          return dist <= ISLAND_R + organicEdge * 0.72;
        }
        function isRoadOrWater(x, z) {
          const dist = Math.hypot(x, z);
          if (Math.hypot(x - 1.6, z - 10.15) < 2.2) return true;
          if (Math.hypot((x + 11.8) * 0.72, z - 22.8) < 3.4) return true;
          const ang = Math.atan2(z, x);
          if (dist >= 8.0 && dist <= 8.9 && Math.abs(Math.sin(ang * 14)) > 0.22) return true;
          if (dist >= 12.8 && dist <= 14.0 && Math.abs(Math.sin(ang * 22)) > 0.18) return true;
          if (dist >= 20.6 && dist <= 21.9 && Math.abs(Math.sin(ang * 28)) > 0.16) return true;
          if ((Math.abs(x) <= 0.95 || Math.abs(z) <= 0.95) && dist >= 8.6 && dist <= 27.6) return true;
          return false;
        }
        function isNearBuilding(x, z) {
          for (let i = 0; i < buildingFootprints.length; i++) {
            const fp = buildingFootprints[i];
            if (Math.abs(x - fp[0]) < fp[2] && Math.abs(z - fp[1]) < fp[2]) return true;
          }
          return false;
        }
        function isFlatOuterSnow(x, z) {
          return isInsideIslandTop(x, z) && Math.hypot(x, z) >= 9.5 && !isRoadOrWater(x, z) && !isNearBuilding(x, z);
        }

        function emitTopCell(x, z) {
          if (!isInsideIslandTop(x, z)) return;
          const dist = Math.hypot(x, z);
          const pondDist = Math.hypot(x - 1.6, z - 10.15);
          if (pondDist < 2.2) {
            addVoxel(glossyVoxels, x, 0.05, z, rand() > 0.35 ? 0x8be2ff : 0xbef5ff, 1.35 + pondDist * 0.08, {
              variance: 0.02, sy: 0.94, flyY: -4.5, swirlRad: 1.2, radialFly: 0.4
            });
            return;
          }
          const canalDist = Math.hypot((x + 11.8) * 0.72, z - 22.8);
          if (canalDist < 3.4) {
            addVoxel(glossyVoxels, x, 0.05, z, rand() > 0.35 ? 0x8be2ff : 0xc4f7ff, 1.85 + canalDist * 0.05, {
              variance: 0.02, sy: 0.94, flyY: -4.5, swirlRad: 1.1, radialFly: 0.4
            });
            return;
          }
          const ang = Math.atan2(z, x);
          const onOldTownRing = dist >= 8.0 && dist <= 8.9 && Math.abs(Math.sin(ang * 14)) > 0.22;
          const onMidtownAve = dist >= 12.8 && dist <= 14.0 && Math.abs(Math.sin(ang * 22)) > 0.18;
          const onOuterBlvd = dist >= 20.6 && dist <= 21.9 && Math.abs(Math.sin(ang * 28)) > 0.16;
          const onCrossAve = (Math.abs(x) <= 0.95 || Math.abs(z) <= 0.95) && dist >= 8.6 && dist <= 27.6;
          const color = (onOldTownRing || onMidtownAve || onOuterBlvd || onCrossAve)
            ? (rand() > 0.42 ? 0xd5deea : 0xc4cfde)
            : (rand() > 0.35 ? 0xf5faff : 0xe4f0fc);
          const delay = 0.06 + 7 * 0.14 + (dist / ISLAND_R) * 0.72 + rand() * 0.08;
          addVoxel(terrainVoxels, x, 0, z, color, delay, {
            allowOverlap: true, variance: 0.03, sx: 1.0, sy: 1.02, sz: 1.0, flyY: -6.2, swirlRad: 1.35, radialFly: 0.52
          });
        }

        // y = 0 surface with 2x1x2 merged outer flat snow blocks
        const topBound = Math.ceil(ISLAND_R) + 2;
        for (let bx = -topBound; bx <= topBound; bx += 2) {
          for (let bz = -topBound; bz <= topBound; bz += 2) {
            if (
              isFlatOuterSnow(bx, bz) &&
              isFlatOuterSnow(bx + 1, bz) &&
              isFlatOuterSnow(bx, bz + 1) &&
              isFlatOuterSnow(bx + 1, bz + 1)
            ) {
              const cx = bx + 0.5, cz = bz + 0.5;
              const dist = Math.hypot(cx, cz);
              const color = rand() > 0.35 ? 0xf5faff : 0xe4f0fc;
              const delay = 0.06 + 7 * 0.14 + (dist / ISLAND_R) * 0.72 + rand() * 0.08;
              addVoxel(terrainVoxels, cx, 0, cz, color, delay, {
                allowOverlap: true, variance: 0.025, sx: 2.02, sy: 1.02, sz: 2.02, flyY: -6.2, swirlRad: 1.35, radialFly: 0.52
              });
            } else {
              emitTopCell(bx, bz);
              emitTopCell(bx + 1, bz);
              emitTopCell(bx, bz + 1);
              emitTopCell(bx + 1, bz + 1);
            }
          }
        }

        // y = -7..-1 rocky & soil cliff underside -> terrainVoxels (castShadow=false)
        for (let y = -7; y <= -1; y++) {
          const depth = -y;
          const maxR = ISLAND_R - depth * 2.55;
          const isDeepRock = y <= -2;
          const step = isDeepRock ? 2 : 1;
          const bSize = isDeepRock ? 2.02 : 1.0;
          const bound = Math.ceil(maxR) + 2;
          for (let x = -bound; x <= bound; x += step) {
            for (let z = -bound; z <= bound; z += step) {
              const dist = Math.hypot(x, z);
              const organicEdge = Math.sin(x * 0.24) * 1.15 + Math.cos(z * 0.24) * 1.15;
              if (dist > maxR + organicEdge * 0.72) continue;

              const isShell = (dist > maxR - (isDeepRock ? 3.2 : 1.9)) || (y === -7);
              if (!isShell) continue;

              let color = 0x7a8594;
              if (y === -1) {
                color = dist > maxR - 1.4 ? 0x5c8f47 : 0x7c5436;
              } else if (y === -2 || y === -3) {
                color = rand() > 0.28 ? 0x785032 : 0x654128;
              } else {
                color = rand() > 0.4 ? 0x7a8594 : 0x5e6978;
              }

              const delay = 0.06 + (y + 7) * 0.14 + (dist / ISLAND_R) * 0.72 + rand() * 0.08;
              addVoxel(terrainVoxels, x, y, z, color, delay, {
                allowOverlap: true, variance: 0.03, sx: bSize, sy: 1.02, sz: bSize, flyY: -6.2, swirlRad: 1.35, radialFly: 0.52
              });
            }
          }
        }

        // B. POLAR EXPRESS CIRCULAR RAILWAY TRACK (R = 6.9, Act 1.5 -> 2.4s)
        const SLEEPER_COUNT = 44;
        for (let i = 0; i < SLEEPER_COUNT; i++) {
          const ang = (i / SLEEPER_COUNT) * Math.PI * 2;
          const sx = Math.cos(ang) * R_TRACK;
          const sz = Math.sin(ang) * R_TRACK;
          const d = 1.6 + (i / SLEEPER_COUNT) * 0.85;
          addVoxel(solidVoxels, sx, 0.56, sz, 0x5d3a1f, d, {
            allowOverlap: true, sx: 0.72, sy: 0.14, sz: 0.72, flyY: 3.5, swirlRad: 0.8
          });
          // Inner & outer metallic rail segments
          addVoxel(glossyVoxels, Math.cos(ang) * (R_TRACK - 0.34), 0.66, Math.sin(ang) * (R_TRACK - 0.34), 0xd8e2ec, d + 0.06, {
            allowOverlap: true, exactColor: true, sx: 0.22, sy: 0.12, sz: 0.22, flyY: 3.0, swirlRad: 0.6
          });
          addVoxel(glossyVoxels, Math.cos(ang) * (R_TRACK + 0.34), 0.66, Math.sin(ang) * (R_TRACK + 0.34), 0xd8e2ec, d + 0.06, {
            allowOverlap: true, exactColor: true, sx: 0.22, sy: 0.12, sz: 0.22, flyY: 3.0, swirlRad: 0.6
          });
        }

        // C. MINI SNOWY PINE TREES (SPACIOUS PARKLAND & OUTER CLIFF FOREST)
        const miniPines = [
          // Zone 1 & 2 inner/midtown accents
          { x: -10.8, z: -4.2, scale: 1.05, delay: 2.0 },
          { x: -2.6,  z: -10.8, scale: 0.98, delay: 2.15 },
          { x: 10.6,  z:  4.0, scale: 1.0,  delay: 2.3 },
          { x: -11.4, z:  1.4, scale: 0.92, delay: 2.45 },
          { x: 17.6,  z: -3.6, scale: 1.06, delay: 2.6 },
          { x: -18.0, z: -1.8, scale: 1.0,  delay: 2.72 },
          { x:  8.4,  z: -17.2, scale: 1.08, delay: 2.84 },
          { x: -8.6,  z: 16.4, scale: 0.96, delay: 2.94 },
          // Zone 3 grand outer park forest
          { x: 27.6,  z: -5.2, scale: 1.2,  delay: 3.1 },
          { x: 27.4,  z:  5.8, scale: 1.12, delay: 3.18 },
          { x: 21.8,  z: 19.6, scale: 1.18, delay: 3.24 },
          { x: 13.8,  z: 25.4, scale: 1.08, delay: 3.3 },
          { x: -22.2, z: 18.8, scale: 1.16, delay: 3.36 },
          { x: -27.8, z:  6.8, scale: 1.12, delay: 3.42 },
          { x: -28.0, z: -4.2, scale: 1.22, delay: 3.48 },
          { x: -15.6, z: -25.0, scale: 1.16, delay: 3.54 },
          { x: 14.4,  z: -24.8, scale: 1.2,  delay: 3.6 },
          { x: 26.8,  z: -16.4, scale: 1.1,  delay: 3.66 },
          { x: -5.2,  z: -27.6, scale: 1.08, delay: 3.72 },
          { x:  5.4,  z: 27.2, scale: 1.12, delay: 3.78 },
          { x: -20.8, z: 12.2, scale: 1.05, delay: 3.84 },
          { x: 24.4,  z: 12.6, scale: 1.14, delay: 3.9 }
        ];
        miniPines.forEach((mp) => {
          const s = mp.scale;
          addVoxel(solidVoxels, mp.x, 1.0, mp.z, 0x633c1e, mp.delay, { allowOverlap: true, sx: 0.72 * s, sy: 1.2 * s, sz: 0.72 * s });
          const layers = [
            { dy: 2.0, r: 1.35 },
            { dy: 3.0, r: 1.0 },
            { dy: 4.0, r: 0.65 },
            { dy: 4.85, r: 0.2 }
          ];
          layers.forEach((ly, idx) => {
            const bound = Math.ceil(ly.r);
            for (let dx = -bound; dx <= bound; dx++) {
              for (let dz = -bound; dz <= bound; dz++) {
                if (Math.hypot(dx, dz) > ly.r + 0.15) continue;
                const col = idx % 2 === 0 ? 0x1a5f37 : 0x227444;
                addVoxel(solidVoxels, mp.x + dx * 0.85 * s, ly.dy * s, mp.z + dz * 0.85 * s, col, mp.delay + 0.16 + idx * 0.11, {
                  allowOverlap: true, sx: 0.88 * s, sy: 0.92 * s, sz: 0.88 * s, variance: 0.04, flyY: 5.0
                });
                if (idx >= 1 && Math.hypot(dx, dz) >= ly.r - 0.5 && rand() < 0.48) {
                  addVoxel(solidVoxels, mp.x + dx * 0.85 * s, (ly.dy + 0.52) * s, mp.z + dz * 0.85 * s, 0xf2f8ff, mp.delay + 0.28 + idx * 0.11, {
                    allowOverlap: true, sx: 0.8 * s, sy: 0.25 * s, sz: 0.8 * s, variance: 0.02
                  });
                }
              }
            }
          });
        });

        // D. 14 VICTORIAN CITY LAMP POSTS (INNER SQUARE + MIDTOWN + GRAND BOULEVARD)
        const lampCoords = [
          { x:  8.6, z:  0.2, delay: 2.45 },
          { x: -5.4, z:  8.2, delay: 2.62 },
          { x:  4.2, z: -8.6, delay: 2.78 },
          { x: -12.6, z: -2.2, delay: 2.92 },
          { x: 13.8, z:  6.4, delay: 3.04 },
          { x: -3.0, z: 13.6, delay: 3.16 },
          { x: 20.8, z:  0.4, delay: 3.28 },
          { x: -20.8, z: 0.4, delay: 3.36 },
          { x:  0.4, z: 20.8, delay: 3.44 },
          { x:  0.4, z: -20.8, delay: 3.52 },
          { x: 15.2, z: -15.2, delay: 3.6 },
          { x: -15.2, z: 15.2, delay: 3.68 },
          { x: 15.4, z: 15.6, delay: 3.76 },
          { x: -15.6, z: -15.6, delay: 3.84 }
        ];
        lampCoords.forEach((lp, lpIdx) => {
          addVoxel(solidVoxels, lp.x, 1.0, lp.z, 0x262d38, lp.delay, { allowOverlap: true, sx: 0.65, sy: 0.45, sz: 0.65 });
          for (let y = 1.6; y <= 3.8; y += 0.7) {
            addVoxel(solidVoxels, lp.x, y, lp.z, 0x1f2630, lp.delay + 0.12, { allowOverlap: true, sx: 0.26, sy: 0.72, sz: 0.26 });
          }
          addVoxel(emissiveVoxels, lp.x, 4.45, lp.z, 0xffe28a, lp.delay + 0.28, {
            allowOverlap: true, exactColor: true, isWindow: true, sx: 0.64, sy: 0.7, sz: 0.64
          });
          addVoxel(solidVoxels, lp.x, 4.94, lp.z, 0x1f2630, lp.delay + 0.34, { allowOverlap: true, sx: 0.86, sy: 0.22, sz: 0.86 });
          addVoxel(solidVoxels, lp.x, 5.12, lp.z, 0xf2f8ff, lp.delay + 0.38, { allowOverlap: true, sx: 0.72, sy: 0.16, sz: 0.72 });

          // Emissive glass + additive glow halos on all 14 lamps (zero extra PointLights!)
          const hl = makeGlowSprite(0xffd875, 0.01, 0.78);
          hl.position.set(lp.x, 4.5, lp.z);
          scene.add(hl);
          lampHalos.push({ sprite: hl, delay: lp.delay + 0.3 });
        });

        // E. FESTIVE CANDY CANES
        const canes = [
          { x:  5.8, z:  7.2, dir: 1, delay: 2.85 },
          { x: -7.4, z: -7.2, dir: -1, delay: 2.95 }
        ];
        canes.forEach((cn) => {
          for (let i = 0; i < 5; i++) {
            const col = i % 2 === 0 ? 0xe5253d : 0xffffff;
            addVoxel(glossyVoxels, cn.x, 1.0 + i * 0.46, cn.z, col, cn.delay + i * 0.05, {
              allowOverlap: true, exactColor: true, sx: 0.38, sy: 0.46, sz: 0.38
            });
          }
          addVoxel(glossyVoxels, cn.x + cn.dir * 0.38, 3.22, cn.z, 0xffffff, cn.delay + 0.28, { allowOverlap: true, exactColor: true, sx: 0.42, sy: 0.38, sz: 0.38 });
          addVoxel(glossyVoxels, cn.x + cn.dir * 0.74, 2.92, cn.z, 0xe5253d, cn.delay + 0.34, { allowOverlap: true, exactColor: true, sx: 0.38, sy: 0.48, sz: 0.38 });
        });

        // F. VOXEL SNOWMAN AT (-8.0, 5.2)
        const smX = -8.0, smZ = 5.2;
        const smD = 2.15;
        for (let dy = 0; dy < 2; dy++) {
          for (let dx = -0.5; dx <= 0.5; dx += 1) {
            for (let dz = -0.5; dz <= 0.5; dz += 1) {
              addVoxel(solidVoxels, smX + dx, 1 + dy, smZ + dz, 0xf5faff, smD + dy * 0.12, { allowOverlap: true, variance: 0.015 });
            }
          }
        }
        addVoxel(solidVoxels, smX, 3.2, smZ, 0xf5faff, smD + 0.26, { allowOverlap: true, sx: 1.55, sy: 1.45, sz: 1.55, variance: 0.015 });
        addVoxel(solidVoxels, smX + 0.42, 3.35, smZ + 0.68, 0x1e242c, smD + 0.38, { allowOverlap: true, exactColor: true, sx: 0.24, sy: 0.24, sz: 0.24 });
        addVoxel(solidVoxels, smX + 0.42, 2.85, smZ + 0.68, 0x1e242c, smD + 0.38, { allowOverlap: true, exactColor: true, sx: 0.24, sy: 0.24, sz: 0.24 });
        addVoxel(solidVoxels, smX, 3.95, smZ, 0xd9263e, smD + 0.35, { allowOverlap: true, exactColor: true, sx: 1.65, sy: 0.32, sz: 1.65 });
        addVoxel(solidVoxels, smX + 0.72, 3.55, smZ + 0.45, 0xd9263e, smD + 0.40, { allowOverlap: true, exactColor: true, sx: 0.32, sy: 0.78, sz: 0.32 });
        addVoxel(solidVoxels, smX, 4.65, smZ, 0xf7fbff, smD + 0.42, { allowOverlap: true, sx: 1.22, sy: 1.18, sz: 1.22, variance: 0.015 });
        addVoxel(solidVoxels, smX + 0.12, 4.82, smZ + 0.56, 0x1a1f28, smD + 0.52, { allowOverlap: true, exactColor: true, sx: 0.22, sy: 0.22, sz: 0.22 });
        addVoxel(solidVoxels, smX + 0.48, 4.82, smZ + 0.38, 0x1a1f28, smD + 0.52, { allowOverlap: true, exactColor: true, sx: 0.22, sy: 0.22, sz: 0.22 });
        addVoxel(solidVoxels, smX + 0.48, 4.58, smZ + 0.68, 0xf97316, smD + 0.55, { allowOverlap: true, exactColor: true, sx: 0.26, sy: 0.24, sz: 0.62 });
        addVoxel(solidVoxels, smX, 5.32, smZ, 0x1e242e, smD + 0.58, { allowOverlap: true, exactColor: true, sx: 1.55, sy: 0.22, sz: 1.55 });
        addVoxel(solidVoxels, smX, 5.55, smZ, 0xd9263e, smD + 0.62, { allowOverlap: true, exactColor: true, sx: 1.04, sy: 0.22, sz: 1.04 });
        addVoxel(solidVoxels, smX, 6.02, smZ, 0x1e242e, smD + 0.65, { allowOverlap: true, exactColor: true, sx: 1.0, sy: 0.78, sz: 1.0 });
        addVoxel(solidVoxels, smX - 1.15, 3.35, smZ - 0.1, 0x6b4423, smD + 0.48, { allowOverlap: true, exactColor: true, sx: 0.95, sy: 0.2, sz: 0.2 });
        addVoxel(solidVoxels, smX + 1.15, 3.45, smZ + 0.1, 0x6b4423, smD + 0.48, { allowOverlap: true, exactColor: true, sx: 0.95, sy: 0.2, sz: 0.2 });

        // G. COZY LOG CABIN AT (8.4, -5.6)
        const cbX = 8.4, cbZ = -5.6;
        const cbD = 1.95;
        for (let dy = 0; dy < 3; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            for (let dz = -2; dz <= 1; dz++) {
              const isEdge = (dx === -2 || dx === 2 || dz === -2 || dz === 1);
              if (!isEdge) continue;
              const vx = cbX + dx, vy = 1 + dy, vz = cbZ + dz;
              const isFront = (dz === 1);

              if (isFront && dx === 1 && dy <= 1) {
                addVoxel(solidVoxels, vx, vy, vz, 0x4a2c16, cbD + dy * 0.14, { allowOverlap: true, variance: 0.02 });
                continue;
              }
              if ((isFront && dx === -1 && dy === 1) || (dx === -2 && dz === -1 && dy === 1)) {
                addVoxel(emissiveVoxels, vx, vy, vz, 0xffca57, cbD + 0.48, { allowOverlap: true, exactColor: true, isWindow: true });
                continue;
              }
              const logCol = (dy % 2 === 0) ? 0x7d4e2d : 0x693f22;
              addVoxel(solidVoxels, vx, vy, vz, logCol, cbD + dy * 0.14 + Math.abs(dx) * 0.04, { allowOverlap: true, variance: 0.03 });
            }
          }
        }
        for (let r = 0; r < 3; r++) {
          const halfW = 2 - r;
          const ry = 4 + r;
          for (let dx = -halfW - 1; dx <= halfW + 1; dx++) {
            for (let dz = -2.5; dz <= 1.5; dz += 1) {
              const isRoofEdge = Math.abs(dx) === halfW + 1;
              const col = isRoofEdge ? 0x4f2e18 : 0xf2f8ff;
              addVoxel(solidVoxels, cbX + dx, ry, cbZ + dz, col, cbD + 0.55 + r * 0.15, {
                allowOverlap: true, variance: 0.02, sy: isRoofEdge ? 0.85 : 1.0
              });
            }
          }
        }
        for (let dz = -2.5; dz <= 1.5; dz += 1) {
          addVoxel(solidVoxels, cbX, 6.8, cbZ + dz, 0xf6fbff, cbD + 0.95, { allowOverlap: true, sy: 0.65, variance: 0.015 });
        }
        for (let cy = 5; cy <= 7; cy++) {
          addVoxel(solidVoxels, cbX + 1.6, cy, cbZ - 1.4, 0x7b8694, cbD + 0.85 + (cy - 5) * 0.1, {
            allowOverlap: true, sx: 0.85, sy: 1.0, sz: 0.85, variance: 0.04
          });
        }

        // G2. WINTER CHRISTMAS CITY - ZONE 2 (MIDTOWN: CLOCK TOWER, SHOPS & PLAZA)
        // 1) Grand Clock Tower at (-14.2, -10.4)
        const twX = -14.2, twZ = -10.4, twD = 2.75;
        for (let dy = 0; dy < 9; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            for (let dz = -1; dz <= 1; dz++) {
              const isShell = Math.abs(dx) === 1 || Math.abs(dz) === 1 || dy === 0 || dy === 8;
              if (!isShell) continue;
              const isClockFace = (dy === 6) && ((dx === 0 && dz === 1) || (dx === 1 && dz === 0));
              const isLowerWin = (dy === 3) && (dx === 0 && dz === 1);
              if (isClockFace || isLowerWin) {
                addVoxel(emissiveVoxels, twX + dx, 1 + dy, twZ + dz, isClockFace ? 0xffe8a0 : 0xffca57, twD + dy * 0.14 + 0.3, {
                  allowOverlap: true, exactColor: true, isWindow: true
                });
              } else {
                const col = dy === 0 ? 0x6b7280 : (dy % 2 === 0 ? 0xc77d63 : 0xb56c54);
                addVoxel(solidVoxels, twX + dx, 1 + dy, twZ + dz, col, twD + dy * 0.14, {
                  allowOverlap: true, variance: 0.03, flyY: 5.5
                });
              }
            }
          }
        }
        // Clock Tower snowy steeple spire
        [
          { y: 10, r: 1.5, col: 0x334155 },
          { y: 11, r: 1.1, col: 0xf4f9ff },
          { y: 12, r: 0.7, col: 0x334155 },
          { y: 13, r: 0.3, col: 0xf4f9ff }
        ].forEach((sp, sIdx) => {
          const b = Math.ceil(sp.r);
          for (let dx = -b; dx <= b; dx++) {
            for (let dz = -b; dz <= b; dz++) {
              if (Math.hypot(dx, dz) > sp.r) continue;
              addVoxel(solidVoxels, twX + dx * 0.9, sp.y, twZ + dz * 0.9, sp.col, twD + 1.4 + sIdx * 0.16, {
                allowOverlap: true, sx: 0.92, sy: 1.0, sz: 0.92, variance: 0.02
              });
            }
          }
        });
        addVoxel(glossyVoxels, twX, 14.0, twZ, 0xffd24c, twD + 2.1, {
          allowOverlap: true, exactColor: true, sx: 0.42, sy: 0.95, sz: 0.42
        });

        // Helper for charming 2-story Alpine Townhouses
        function addTownhouse(cx, cz, wallHex1, wallHex2, awningHex1, awningHex2, delayBase, heightFloors = 4) {
          for (let dy = 0; dy < heightFloors; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              for (let dz = -1; dz <= 1; dz++) {
                const isShell = Math.abs(dx) === 1 || Math.abs(dz) === 1;
                if (!isShell) continue;
                const isWin = (dy === 1 || dy === 3) && (dz === 1 && dx === 0 || dx === -1 && dz === 0 || dx === 1 && dz === 0);
                if (isWin) {
                  addVoxel(emissiveVoxels, cx + dx, 1 + dy, cz + dz, 0xffd275, delayBase + dy * 0.16 + 0.35, {
                    allowOverlap: true, exactColor: true, isWindow: true
                  });
                } else {
                  const col = (dy === 0) ? 0x64748b : (dy % 2 === 0 ? wallHex1 : wallHex2);
                  addVoxel(solidVoxels, cx + dx, 1 + dy, cz + dz, col, delayBase + dy * 0.16, {
                    allowOverlap: true, variance: 0.025, flyY: 5.0
                  });
                }
              }
            }
          }
          // Striped festive front awning
          for (let dx = -1; dx <= 1; dx++) {
            addVoxel(solidVoxels, cx + dx, 2.25, cz + 1.55, Math.abs(dx) % 2 === 0 ? awningHex1 : awningHex2, delayBase + 0.55, {
              allowOverlap: true, exactColor: true, sx: 0.98, sy: 0.32, sz: 0.82
            });
          }
          // Snowy gable roof
          for (let r = 0; r < 2; r++) {
            const ry = 1 + heightFloors + r;
            const halfW = 1 - r;
            for (let dx = -halfW - 1; dx <= halfW + 1; dx++) {
              for (let dz = -1.5; dz <= 1.5; dz += 1) {
                const isEdge = Math.abs(dx) === halfW + 1;
                addVoxel(solidVoxels, cx + dx, ry, cz + dz, isEdge ? 0x475569 : 0xf4f9ff, delayBase + 0.85 + r * 0.18, {
                  allowOverlap: true, variance: 0.02, sy: isEdge ? 0.82 : 1.0
                });
              }
            }
          }
          addVoxel(solidVoxels, cx, heightFloors + 2.75, cz, 0xf7fbff, delayBase + 1.25, {
            allowOverlap: true, sx: 1.05, sy: 0.55, sz: 3.1, variance: 0.015
          });
        }

        // 2) Bakery & Sweet Shop Townhouse at (16.4, 3.0)
        addTownhouse(16.4, 3.0, 0xe8d8c4, 0xd8bfa3, 0xd6243a, 0xf8fafc, 3.1, 5);
        // 3) Blue Nordic Toy Emporium at (-16.6, 6.2)
        addTownhouse(-16.6, 6.2, 0x7ca2c4, 0x6289ad, 0x1e8f5a, 0xf8fafc, 3.4, 5);
        // 4) Cocoa Cafe Cottage at (10.6, 15.0)
        addTownhouse(10.6, 15.0, 0x8ea88d, 0x749073, 0xd97706, 0xfff8e7, 3.7, 4);

        // 5) Two Festive Winter Market Stalls near Midtown Plaza
        function addMarketStall(mx, mz, roofA, roofB, delayBase) {
          for (let dx = -1; dx <= 1; dx++) {
            addVoxel(solidVoxels, mx + dx, 1.0, mz, 0x7a4e2c, delayBase, { allowOverlap: true, sx: 0.96, sy: 0.9, sz: 0.85 });
            addVoxel(solidVoxels, mx + dx, 2.55, mz, dx % 2 === 0 ? roofA : roofB, delayBase + 0.25, { allowOverlap: true, exactColor: true, sx: 1.0, sy: 0.34, sz: 1.35 });
          }
          addVoxel(solidVoxels, mx - 1.2, 1.75, mz, 0x5c381c, delayBase + 0.14, { allowOverlap: true, sx: 0.22, sy: 1.6, sz: 0.22 });
          addVoxel(solidVoxels, mx + 1.2, 1.75, mz, 0x5c381c, delayBase + 0.14, { allowOverlap: true, sx: 0.22, sy: 1.6, sz: 0.22 });
          addVoxel(glossyVoxels, mx, 1.62, mz, 0xffd24c, delayBase + 0.34, { allowOverlap: true, exactColor: true, sx: 0.42, sy: 0.42, sz: 0.42 });
          addVoxel(glossyVoxels, mx - 0.55, 1.6, mz, 0xe82a44, delayBase + 0.38, { allowOverlap: true, exactColor: true, sx: 0.34, sy: 0.38, sz: 0.34 });
        }
        addMarketStall(-6.8, 13.8, 0xd6243a, 0xffffff, 3.85);
        addMarketStall(2.8, -14.8, 0x1e8f5a, 0xf6c945, 4.0);

        // 6) Cute 2nd Mini Snowman near Toy Emporium
        const msmX = -12.6, msmZ = 9.4, msmD = 3.6;
        addVoxel(solidVoxels, msmX, 1.1, msmZ, 0xf5faff, msmD, { allowOverlap: true, sx: 1.15, sy: 1.1, sz: 1.15, variance: 0.015 });
        addVoxel(solidVoxels, msmX, 2.0, msmZ, 0xf7fbff, msmD + 0.16, { allowOverlap: true, sx: 0.85, sy: 0.82, sz: 0.85, variance: 0.015 });
        addVoxel(solidVoxels, msmX, 1.62, msmZ, 0x2563eb, msmD + 0.12, { allowOverlap: true, exactColor: true, sx: 0.96, sy: 0.2, sz: 0.96 });
        addVoxel(solidVoxels, msmX + 0.38, 1.98, msmZ + 0.38, 0xf97316, msmD + 0.26, { allowOverlap: true, exactColor: true, sx: 0.18, sy: 0.18, sz: 0.42 });

        // G3. OUTER METROPOLIS RING - ZONE 3 (SPACIOUS BOULEVARD, CATHEDRAL, STATION, ARCHWAY, 10 TOWNHOUSES)
        // 7) Grand Twin-Spire Winter Cathedral at (0, -25.4)
        const catX = 0, catZ = -25.4, catD = 4.25;
        for (let dy = 0; dy < 5; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            for (let dz = -2; dz <= 2; dz++) {
              const isShell = Math.abs(dx) === 3 || Math.abs(dz) === 2;
              if (!isShell) continue;
              const isRose = (dz === 2 && dx === 0 && dy >= 2 && dy <= 3);
              const isSideWin = (Math.abs(dx) === 3 && Math.abs(dz) <= 1 && dy === 2);
              const isDoor = (dz === 2 && Math.abs(dx) <= 1 && dy <= 1);
              if (isRose || isSideWin) {
                addVoxel(emissiveVoxels, catX + dx, 1 + dy, catZ + dz, isRose ? 0xffe49e : 0xffca6b, catD + dy * 0.16 + 0.35, {
                  allowOverlap: true, exactColor: true, isWindow: true
                });
              } else if (isDoor) {
                addVoxel(solidVoxels, catX + dx, 1 + dy, catZ + dz, 0x4b2f1b, catD + dy * 0.14, { allowOverlap: true, variance: 0.02 });
              } else {
                addVoxel(solidVoxels, catX + dx, 1 + dy, catZ + dz, dy === 0 ? 0x64748b : (dy % 2 === 0 ? 0xe7dfd5 : 0xd6cabd), catD + dy * 0.15, {
                  allowOverlap: true, variance: 0.025, flyY: 5.5
                });
              }
            }
          }
        }
        // Vaulted snow roof
        for (let r = 0; r < 3; r++) {
          const halfD = 2 - r;
          for (let dx = -3; dx <= 3; dx++) {
            for (let dz = -halfD; dz <= halfD; dz++) {
              addVoxel(solidVoxels, catX + dx, 6 + r, catZ + dz, Math.abs(dz) === halfD ? 0x334155 : 0xf4f9ff, catD + 0.85 + r * 0.16, {
                allowOverlap: true, variance: 0.02
              });
            }
          }
        }
        // Twin Spires
        [-3, 3].forEach((sxOff) => {
          for (let dy = 0; dy < 4; dy++) {
            addVoxel(solidVoxels, catX + sxOff, 6 + dy, catZ + 1.5, dy % 2 === 0 ? 0xe7dfd5 : 0xcfbda9, catD + 1.2 + dy * 0.12, {
              allowOverlap: true, sx: 1.5, sy: 1.0, sz: 1.5, variance: 0.02
            });
          }
          addVoxel(solidVoxels, catX + sxOff, 10.6, catZ + 1.5, 0x334155, catD + 1.75, { allowOverlap: true, sx: 1.25, sy: 1.2, sz: 1.25 });
          addVoxel(solidVoxels, catX + sxOff, 11.7, catZ + 1.5, 0xf5faff, catD + 1.9, { allowOverlap: true, sx: 0.85, sy: 1.1, sz: 0.85 });
          addVoxel(glossyVoxels, catX + sxOff, 12.8, catZ + 1.5, 0xffd24c, catD + 2.05, { allowOverlap: true, exactColor: true, sx: 0.34, sy: 1.0, sz: 0.34 });
        });

        // 8) Central Train Station Hall at (22.8, -11.4)
        const stX = 22.8, stZ = -11.4, stD = 4.4;
        for (let dy = 0; dy < 4; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            for (let dz = -2; dz <= 2; dz++) {
              const isShell = Math.abs(dx) === 2 || Math.abs(dz) === 2;
              if (!isShell) continue;
              const isWin = dy === 2 && (Math.abs(dx) === 1 || Math.abs(dz) === 1);
              if (isWin) {
                addVoxel(emissiveVoxels, stX + dx, 1 + dy, stZ + dz, 0xffd275, stD + dy * 0.14 + 0.3, {
                  allowOverlap: true, exactColor: true, isWindow: true
                });
              } else {
                addVoxel(solidVoxels, stX + dx, 1 + dy, stZ + dz, dy === 0 ? 0x525d6b : 0x9b4840, stD + dy * 0.14, {
                  allowOverlap: true, variance: 0.025
                });
              }
            }
          }
        }
        for (let r = 0; r < 2; r++) {
          for (let dx = -2.4; dx <= 2.4; dx += 0.96) {
            for (let dz = -2 + r; dz <= 2 - r; dz++) {
              addVoxel(solidVoxels, stX + dx, 5 + r, stZ + dz, r === 0 ? 0x3b4859 : 0xf4f9ff, stD + 0.72 + r * 0.18, {
                allowOverlap: true, variance: 0.02
              });
            }
          }
        }
        addVoxel(solidVoxels, stX, 6.75, stZ, 0xf7fbff, stD + 1.0, { allowOverlap: true, sx: 5.2, sy: 0.55, sz: 1.2 });

        // 9) Grand South Entrance Brick Archway at (0, 25.0)
        const arX = 0, arZ = 25.0, arD = 4.15;
        [-2.2, 2.2].forEach((px) => {
          for (let dy = 0; dy < 4; dy++) {
            addVoxel(solidVoxels, arX + px, 1 + dy, arZ, dy % 2 === 0 ? 0xa33b3b : 0x8d3030, arD + dy * 0.12, {
              allowOverlap: true, sx: 1.2, sy: 1.0, sz: 1.2, variance: 0.02
            });
          }
        });
        for (let dx = -2.4; dx <= 2.4; dx += 0.8) {
          addVoxel(solidVoxels, arX + dx, 5.2, arZ, 0xa33b3b, arD + 0.65, { allowOverlap: true, sx: 0.9, sy: 0.95, sz: 1.25 });
          addVoxel(solidVoxels, arX + dx, 5.9, arZ, 0xf5faff, arD + 0.78, { allowOverlap: true, sx: 0.88, sy: 0.35, sz: 1.3 });
        }
        addVoxel(glossyVoxels, arX, 6.45, arZ, 0xffd24c, arD + 0.95, { allowOverlap: true, exactColor: true, sx: 0.75, sy: 0.75, sz: 0.4 });

        // 10) Ten Spaciously Arranged Outer-Boulevard Alpine Townhouses (varied heights 4-7 stories!)
        addTownhouse( 24.4,  1.6, 0xd8a79c, 0xc48e82, 0xd6243a, 0xffffff, 4.15, 6);
        addTownhouse( 23.6, 10.6, 0x94b49f, 0x7a9a86, 0xe6a825, 0xfff8e7, 4.4, 5);
        addTownhouse( 17.6, 19.4, 0xe3d1a8, 0xd1bc8d, 0x1e8f5a, 0xffffff, 4.6, 6);
        addTownhouse(  8.8, 24.2, 0xa992b3, 0x8f7899, 0xd6243a, 0xf8fafc, 4.8, 4);
        addTownhouse(-24.4,  3.2, 0x7da6b8, 0x628b9e, 0xd97706, 0xffffff, 4.25, 7);
        addTownhouse(-22.8, 13.4, 0xe8cab1, 0xd5b296, 0x2563eb, 0xffffff, 4.5, 5);
        addTownhouse(-23.0, -4.6, 0xb8c4cc, 0x9caab3, 0xc92a3e, 0xf8fafc, 4.7, 6);
        addTownhouse(-11.2, -23.0, 0xd69f7e, 0xbf8868, 0x1e8f5a, 0xffe8a3, 4.85, 5);
        addTownhouse( 11.4, -22.8, 0x82b2b8, 0x67989e, 0xd6243a, 0xffffff, 5.0, 6);
        addTownhouse( 19.2, -19.8, 0xead8c0, 0xd7c2a6, 0x1e8f5a, 0xffffff, 5.15, 4);

        // 11) Four Extra Winter Market Stalls around outer promenade
        addMarketStall( 18.2, 13.8, 0xd6243a, 0xfde68a, 4.9);
        addMarketStall( -6.4, 23.6, 0x2563eb, 0xffffff, 5.05);
        addMarketStall(-19.6, -20.2, 0x1e8f5a, 0xffffff, 5.15);
        addMarketStall(  6.2, -19.2, 0xe6a825, 0xd6243a, 5.25);

        // H. GRAND VOXEL CHRISTMAS TREE (TALLER & FULLER: y = 4 -> 22, BASE R = 5.9)
        for (let y = 1; y <= 6; y++) {
          for (let x = 0; x <= 1; x++) {
            for (let z = 0; z <= 1; z++) {
              const col = (x + y + z) % 2 === 0 ? 0x6d4525 : 0x5b371b;
              addVoxel(solidVoxels, x - 0.5, y, z - 0.5, col, 2.15 + (y - 1) * 0.11, { variance: 0.03, flyY: -3.5, swirlRad: 1.0 });
            }
          }
        }

        const tierRadii = [
          { y: 4,  r: 5.9,  snow: 0.30 },
          { y: 5,  r: 5.3,  snow: 0.22 },
          { y: 6,  r: 4.5,  snow: 0.14 },
          { y: 7,  r: 5.2,  snow: 0.32 },
          { y: 8,  r: 4.55, snow: 0.22 },
          { y: 9,  r: 3.85, snow: 0.14 },
          { y: 10, r: 4.5,  snow: 0.34 },
          { y: 11, r: 3.85, snow: 0.24 },
          { y: 12, r: 3.2,  snow: 0.15 },
          { y: 13, r: 3.75, snow: 0.34 },
          { y: 14, r: 3.15, snow: 0.24 },
          { y: 15, r: 2.5,  snow: 0.16 },
          { y: 16, r: 2.95, snow: 0.35 },
          { y: 17, r: 2.35, snow: 0.24 },
          { y: 18, r: 1.85, snow: 0.18 },
          { y: 19, r: 1.95, snow: 0.36 },
          { y: 20, r: 1.4,  snow: 0.26 },
          { y: 21, r: 0.95, snow: 0.20 },
          { y: 22, r: 0.55, snow: 0.00 }
        ];

        const lightColors = [0xffe785, 0xffb347, 0xfff8dc, 0xff5470, 0x5ce1ff];
        const ornamentColors = [0xe82a44, 0xf8c332, 0x38bdf8, 0xeef6ff];
        const pineShades = [0x144f2e, 0x1b643a, 0x227745, 0x185a34];

        tierRadii.forEach((tier, tIdx) => {
          const y = tier.y;
          const R = tier.r;
          const bound = Math.ceil(R) + 1;
          const baseDelay = 2.6 + tIdx * 0.21;

          for (let x = -bound; x <= bound; x++) {
            for (let z = -bound; z <= bound; z++) {
              const dist = Math.hypot(x, z);
              if (dist > R + 0.15) continue;
              if (dist < R - 1.95 && y < 20) continue;

              const isOuter = dist > R - 1.05;
              const angleNorm = (Math.atan2(z, x) + Math.PI) / (Math.PI * 2);
              const spiralDelay = baseDelay + angleNorm * 0.36 + rand() * 0.07;

              const roll = rand();
              if (isOuter && y >= 5 && y <= 20 && roll < 0.115) {
                const lCol = lightColors[Math.floor(rand() * lightColors.length)];
                addVoxel(emissiveVoxels, x, y, z, lCol, spiralDelay + 0.3, {
                  exactColor: true, twinkle: true, sx: 0.86, sy: 0.86, sz: 0.86, flyY: 7.2, swirlRad: 2.4, radialFly: 0.95
                });
              } else if (isOuter && y >= 4 && y <= 19 && roll < 0.20) {
                const oCol = ornamentColors[Math.floor(rand() * ornamentColors.length)];
                addVoxel(glossyVoxels, x, y, z, oCol, spiralDelay + 0.26, {
                  variance: 0.02, sx: 0.94, sy: 0.94, sz: 0.94, flyY: 6.6, swirlRad: 2.15, radialFly: 0.88
                });
              } else {
                const pCol = pineShades[Math.floor(rand() * pineShades.length)];
                addVoxel(solidVoxels, x, y, z, pCol, spiralDelay, {
                  variance: 0.04, flyY: 5.8, swirlRad: 1.95, radialFly: 0.72
                });
                if (isOuter && rand() < tier.snow) {
                  addVoxel(solidVoxels, x, y + 0.65, z, 0xf2f8ff, spiralDelay + 0.16, {
                    allowOverlap: true, variance: 0.02, sx: 0.92, sy: 0.32, sz: 0.92, flyY: 6.4
                  });
                }
              }
            }
          }
        });

        // SPIRAL GOLDEN FAIRY-LIGHT GARLAND SWEEPING UP THE TALLER TREE
        const GARLAND_STEPS = 128;
        for (let i = 0; i < GARLAND_STEPS; i++) {
          const f = i / (GARLAND_STEPS - 1);
          const gy = 4.2 + f * 17.3;
          const gr = (6.12 * (1 - f * 0.88)) + Math.sin(f * Math.PI * 6) * 0.28;
          const ga = f * Math.PI * 2 * 6.0;
          const gx = Math.cos(ga) * gr;
          const gz = Math.sin(ga) * gr;
          const gCol = i % 3 === 0 ? 0xfff5bd : (i % 3 === 1 ? 0xffcb47 : 0xffdf7a);
          addVoxel(emissiveVoxels, gx, gy, gz, gCol, 5.5 + f * 1.65, {
            allowOverlap: true, exactColor: true, twinkle: true, isGarland: true,
            sx: 0.34, sy: 0.34, sz: 0.34, flyY: 4.0, swirlRad: 1.65
          });
        }

        // I. WRAPPED GIFTS (ALL KEPT CLEANLY INSIDE R <= 5.3, CLEAR OF R_TRACK = 7.15)
        const giftSpecs = [
          { x: -3.5, z:  2.8, w: 2, h: 2, d: 2, box: 0xd9263e, rib: 0xffd24c },
          { x:  3.2, z:  3.0, w: 2, h: 2, d: 2, box: 0x267be0, rib: 0xf4f8ff },
          { x:  0.0, z:  4.2, w: 2, h: 1, d: 2, box: 0xe6a825, rib: 0xc92238 },
          { x: -3.8, z: -2.4, w: 2, h: 2, d: 2, box: 0x1e9b64, rib: 0xffdc70 },
          { x:  2.2, z: -4.0, w: 2, h: 2, d: 2, box: 0x9b3ae0, rib: 0xffe07d },
          { x: -1.4, z: -4.2, w: 2, h: 1, d: 2, box: 0xe04868, rib: 0xffffff },
          { x:  4.5, z:  0.6, w: 2, h: 2, d: 2, box: 0x1c9999, rib: 0xffd24c },
          { x: -4.6, z:  0.4, w: 2, h: 1, d: 2, box: 0xe86c2c, rib: 0xfff0c2 },
          { x: -3.5, z:  2.8, y0: 3, w: 1, h: 1, d: 1, box: 0x249c68, rib: 0xffe066 }
        ];
        giftSpecs.forEach((g, gIdx) => {
          const yStart = g.y0 || 1;
          const baseD = 5.0 + gIdx * 0.14;
          const offX = (g.w - 1) * 0.5;
          const offZ = (g.d - 1) * 0.5;
          for (let dy = 0; dy < g.h; dy++) {
            for (let dx = 0; dx < g.w; dx++) {
              for (let dz = 0; dz < g.d; dz++) {
                addVoxel(solidVoxels, g.x + dx - offX, yStart + dy, g.z + dz - offZ, g.box, baseD + dy * 0.08, {
                  allowOverlap: true, variance: 0.03, flyY: 6.5, swirlRad: 1.2
                });
              }
            }
          }
          const ribH = g.h + 0.06;
          const ribY = yStart + (g.h - 1) * 0.5;
          addVoxel(glossyVoxels, g.x, ribY, g.z, g.rib, baseD + 0.16, { allowOverlap: true, exactColor: true, sx: g.w + 0.08, sy: ribH, sz: 0.28 });
          addVoxel(glossyVoxels, g.x, ribY, g.z, g.rib, baseD + 0.16, { allowOverlap: true, exactColor: true, sx: 0.28, sy: ribH, sz: g.d + 0.08 });
          const bowY = yStart + g.h - 0.35;
          addVoxel(glossyVoxels, g.x - 0.26, bowY, g.z, g.rib, baseD + 0.22, { allowOverlap: true, exactColor: true, sx: 0.34, sy: 0.28, sz: 0.28 });
          addVoxel(glossyVoxels, g.x + 0.26, bowY, g.z, g.rib, baseD + 0.22, { allowOverlap: true, exactColor: true, sx: 0.34, sy: 0.28, sz: 0.28 });
        });

        // J. GRAND PEAK STAR (CENTER y = 24.0, TIPS TO ~25.4, DELAY 7.55s -> 7.95s)
        const starDelay = 7.55;
        const starCY = 24.0;
        const starBlocks = [
          [0, starCY, 0, 1.48, 1.48, 1.48, 0xfff9d0],
          [0, starCY + 1.32, 0, 0.94, 1.32, 0.94, 0xffdb4d],
          [0, starCY - 1.24, 0, 0.94, 1.12, 0.94, 0xffcf33],
          [-1.3, starCY, 0, 1.24, 0.94, 0.94, 0xffdb4d],
          [ 1.3, starCY, 0, 1.24, 0.94, 0.94, 0xffdb4d],
          [0, starCY, -1.3, 0.94, 0.94, 1.24, 0xffdb4d],
          [0, starCY,  1.3, 0.94, 0.94, 1.24, 0xffdb4d],
          [-0.88, starCY + 0.88, 0, 0.64, 0.64, 0.64, 0xffe670],
          [ 0.88, starCY + 0.88, 0, 0.64, 0.64, 0.64, 0xffe670],
          [-0.88, starCY - 0.88, 0, 0.64, 0.64, 0.64, 0xffc830],
          [ 0.88, starCY - 0.88, 0, 0.64, 0.64, 0.64, 0xffc830]
        ];
        starBlocks.forEach(([sx, sy, sz, w, h, d, col], idx) => {
          addVoxel(emissiveVoxels, sx, sy, sz, col, starDelay + idx * 0.032, {
            allowOverlap: true, exactColor: true, isStar: true, sx: w, sy: h, sz: d, flyY: 10.5, swirlRad: 3.14
          });
        });

        // K. CEREMONIAL VIETNAMESE FLAGPOLE (TALLER THAN TREE: FINIAL AT y = 29.5)
        const fpDelay = 4.65;
        // 3-step ceremonial stone pedestal
        addVoxel(solidVoxels, FLAG_X, 0.92, FLAG_Z, 0xcbd5e1, fpDelay, { allowOverlap: true, sx: 4.2, sy: 0.78, sz: 4.2, variance: 0.02 });
        addVoxel(solidVoxels, FLAG_X, 1.52, FLAG_Z, 0xe2e8f0, fpDelay + 0.14, { allowOverlap: true, sx: 3.1, sy: 0.68, sz: 3.1, variance: 0.02 });
        addVoxel(solidVoxels, FLAG_X, 2.08, FLAG_Z, 0xf1f5f9, fpDelay + 0.28, { allowOverlap: true, sx: 2.0, sy: 0.56, sz: 2.0, variance: 0.02 });
        addVoxel(glossyVoxels, FLAG_X, 1.32, FLAG_Z, 0xd4af37, fpDelay + 0.22, { allowOverlap: true, exactColor: true, sx: 4.28, sy: 0.14, sz: 4.28 });
        addVoxel(glossyVoxels, FLAG_X, 1.88, FLAG_Z, 0xd4af37, fpDelay + 0.34, { allowOverlap: true, exactColor: true, sx: 3.18, sy: 0.14, sz: 3.18 });
        // Corner gold bollards on pedestal
        [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]].forEach(([bx, bz]) => {
          addVoxel(glossyVoxels, FLAG_X + bx, 1.55, FLAG_Z + bz, 0xf0c243, fpDelay + 0.38, { allowOverlap: true, exactColor: true, sx: 0.28, sy: 0.68, sz: 0.28 });
        });
        // Pole shaft (y = 2.4 -> 28.4)
        for (let seg = 0; seg < 26; seg++) {
          const py = 2.8 + seg;
          const taper = seg < 10 ? 0.38 : (seg < 20 ? 0.32 : 0.26);
          addVoxel(glossyVoxels, FLAG_X, py, FLAG_Z, seg % 2 === 0 ? 0xf1f5f9 : 0xe2e8f0, fpDelay + 0.42 + seg * 0.055, {
            allowOverlap: true, exactColor: true, sx: taper, sy: 1.04, sz: taper, flyY: 5.5, swirlRad: 0.75
          });
        }
        // Golden collar ring + lotus-orb finial (peak y = 29.5)
        addVoxel(glossyVoxels, FLAG_X, 28.45, FLAG_Z, 0xffd24c, fpDelay + 1.9, { allowOverlap: true, exactColor: true, sx: 0.56, sy: 0.28, sz: 0.56 });
        addVoxel(emissiveVoxels, FLAG_X, 29.02, FLAG_Z, 0xffe478, fpDelay + 2.02, {
          allowOverlap: true, exactColor: true, isStar: true, sx: 0.72, sy: 0.72, sz: 0.72, flyY: 6.0, swirlRad: 1.8
        });
        addVoxel(glossyVoxels, FLAG_X, 29.48, FLAG_Z, 0xffcf33, fpDelay + 2.1, { allowOverlap: true, exactColor: true, sx: 0.3, sy: 0.42, sz: 0.3 });
      }

      buildVoxelWorld();

      const solidMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: voxelTex, roughness: 0.85, metalness: 0.04 });
      const glossyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18, metalness: 0.56 });
      const emissiveMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

      function createInstancedFromList(list, material, castShadow, receiveShadow) {
        const mesh = new THREE.InstancedMesh(boxGeo, material, list.length);
        mesh.castShadow = castShadow;
        mesh.receiveShadow = receiveShadow;
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        const dummy = new THREE.Object3D();
        for (let i = 0; i < list.length; i++) {
          const v = list[i];
          dummy.position.set(v.x, v.y, v.z);
          dummy.scale.set(0.0001, 0.0001, 0.0001);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
          mesh.setColorAt(i, v.color);
        }
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        scene.add(mesh);
        return mesh;
      }

      const terrainMesh = createInstancedFromList(terrainVoxels, solidMat, false, !isMobile);
      const solidMesh = createInstancedFromList(solidVoxels, solidMat, !isMobile, !isMobile);
      const glossyMesh = createInstancedFromList(glossyVoxels, glossyMat, !isMobile, !isMobile);
      const emissiveMesh = createInstancedFromList(emissiveVoxels, emissiveMat, false, false);
      terrainMesh._settledCount = 0;
      solidMesh._settledCount = 0;
      glossyMesh._settledCount = 0;
      emissiveMesh._settledCount = 0;
      terrainMesh._allSettled = false;
      solidMesh._allSettled = false;
      glossyMesh._allSettled = false;
// KHẮC TÊN "Thanh Tiền" MÀU ĐỎ + HOA HỒNG TRÊN NÓC NHÀ (KHÔNG HIỆU ỨNG LẮP RÁP)
      const CARVE_CABIN_X = 8.4;
      const CARVE_CABIN_Z = -5.6;

      const carveCanvas = document.createElement('canvas');
      carveCanvas.width = 768;
      carveCanvas.height = 192;
      const carveCtx = carveCanvas.getContext('2d');
      const carveTex = new THREE.CanvasTexture(carveCanvas);

      function drawRoseIcon(ctx, cx, cy) {
        ctx.save();
        ctx.translate(cx, cy);

        // 2 chiếc lá xanh nhỏ dưới đài hoa
        ctx.fillStyle = '#1f7a43';
        ctx.beginPath();
        ctx.ellipse(-15, 13, 12, 6, -0.55, 0, Math.PI * 2);
        ctx.ellipse(15, 13, 12, 6, 0.55, 0, Math.PI * 2);
        ctx.fill();

        // Lớp cánh ngoài đỏ thẫm
        ctx.fillStyle = '#a81427';
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 9, Math.sin(a) * 9, 11, 0, Math.PI * 2);
          ctx.fill();
        }

        // Lớp cánh giữa đỏ tươi
        ctx.fillStyle = '#dc2638';
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();

        // Xoắn nhụy hoa hồng tinh tế
        ctx.strokeStyle = '#ffccd5';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, 7.5, 0.3, Math.PI * 1.45);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 3.6, Math.PI, Math.PI * 2.5);
        ctx.stroke();

        ctx.restore();
      }

      function drawRoofCarving() {
        if (disposed) return;
        carveCtx.clearRect(0, 0, 768, 192);
        carveCtx.font = 'italic 700 58px "Playfair Display", Georgia, serif';
        carveCtx.textAlign = 'left';
        carveCtx.textBaseline = 'middle';

        const text = 'Thanh Tiền';
        const tw = carveCtx.measureText(text).width;
        const startX = (768 - (tw + 66)) / 2;

        // Subtle recessed shadow in snow
        carveCtx.fillStyle = 'rgba(95, 10, 22, 0.3)';
        carveCtx.fillText(text, startX + 2, 100.5);

        // Delicate ruby red text on white snow roof
        carveCtx.fillStyle = '#c81d32';
        carveCtx.fillText(text, startX, 98.5);

        // Small rose icon beside text
        drawRoseIcon(carveCtx, startX + tw + 36, 98);
        carveTex.needsUpdate = true;
      }

      drawRoofCarving();
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(drawRoofCarving);
      }

      const cabinCarving = new THREE.Mesh(
        new THREE.PlaneGeometry(2.75, 0.64),
        new THREE.MeshStandardMaterial({
          map: carveTex,
          transparent: true,
          roughness: 0.9,
          metalness: 0.0,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2
        })
      );
      // Nằm phẳng trên đỉnh nóc tuyết trắng
      cabinCarving.position.set(CARVE_CABIN_X, 7.15, CARVE_CABIN_Z - 0.5);
      cabinCarving.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
      cabinCarving.visible = false;
      scene.add(cabinCarving);

      // Authentic Standard Vietnamese Flag (2:3 ratio, #DA251D field, #FFFF00 5-pointed star)
      // GPU ShaderMaterial wind ripple anchored at the pole edge (uv.x = 0)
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
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.closePath();
        g.fillStyle = '#FFFF00';
        g.fill();
        const tex = new THREE.CanvasTexture(c);
        tex.anisotropy = 4;
        return tex;
      }

      const vnFlagTex = createVietnamFlagTexture();
      const vnFlagUniforms = {
        uMap: { value: vnFlagTex },
        uTime: { value: 0 },
        uUnfurl: { value: 0 },
        uBright: { value: 1.0 }
      };
      const vnFlagGeo = new THREE.PlaneGeometry(6.0, 4.0, 28, 18); // exact 3:2 width:height
      vnFlagGeo.translate(3.0, 0, 0); // anchor left edge flush to pole (x = 0)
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
            float billow = sin(uv.x * 6.8 - uTime * 4.2) * 0.42 * pin;
            float ripple = sin(uv.x * 13.0 + uv.y * 4.0 - uTime * 6.5) * 0.15 * pin * uv.x;
            float flutter = cos(uv.x * 5.2 - uTime * 3.1) * 0.08 * pin;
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
            float shade = clamp(0.92 + vWave * 0.32, 0.72, 1.14);
            gl_FragColor = vec4(tex.rgb * shade * uBright, 1.0);
          }
        `,
        side: THREE.DoubleSide
      });
      const vnFlagMesh = new THREE.Mesh(vnFlagGeo, vnFlagMat);
      vnFlagMesh.position.set(FLAG_X, 26.15, FLAG_Z);
      vnFlagMesh.rotation.y = -0.35;
      vnFlagMesh.visible = false;
      scene.add(vnFlagMesh);

      const flagFinialHalo = makeGlowSprite(0xffe07d, 0.01, 0.78);
      flagFinialHalo.position.set(FLAG_X, 29.02, FLAG_Z);
      scene.add(flagFinialHalo);
      const voxelPartMatCache = new Map();
      function makeVoxelPart(w, h, d, hex, x, y, z, emissive = false) {
        const key = `${hex}_${emissive}`;
        let mat = voxelPartMatCache.get(key);
        if (!mat) {
          mat = emissive
            ? new THREE.MeshBasicMaterial({ color: hex })
            : new THREE.MeshStandardMaterial({ color: hex, roughness: 0.76, metalness: 0.1 });
          voxelPartMatCache.set(key, mat);
        }
        const m = new THREE.Mesh(boxGeo, mat);
        m.scale.set(w, h, d);
        m.position.set(x, y, z);
        if (!emissive && !isMobile) { m.castShadow = true; m.receiveShadow = true; }
        return m;
      }

      // =========================================================================
      // 9. POLAR EXPRESS 3D VOXEL TRAIN (CHUGGING AROUND TRACK + STEAM!)
      // =========================================================================
      const trainGroup = new THREE.Group();
      scene.add(trainGroup);

      function createLocomotive() {
        const g = new THREE.Group();
        // Chassis & Wheels
        g.add(makeVoxelPart(0.86, 0.24, 1.95, 0x1e242c, 0, 0.28, 0));
        [-0.44, 0.44].forEach((wx) => {
          [-0.65, 0.0, 0.65].forEach((wz) => {
            g.add(makeVoxelPart(0.14, 0.34, 0.34, 0xf6c343, wx, 0.2, wz));
          });
        });
        // Boiler (crimson + gold bands)
        g.add(makeVoxelPart(0.76, 0.72, 1.15, 0xc91e36, 0, 0.76, 0.28));
        g.add(makeVoxelPart(0.82, 0.76, 0.12, 0xffd24c, 0, 0.76, 0.68));
        g.add(makeVoxelPart(0.82, 0.76, 0.12, 0xffd24c, 0, 0.76, -0.05));
        // Cab
        g.add(makeVoxelPart(0.88, 1.05, 0.72, 0xb0182e, 0, 0.92, -0.58));
        g.add(makeVoxelPart(0.96, 0.16, 0.84, 0x1e242c, 0, 1.48, -0.58));
        g.add(makeVoxelPart(0.92, 0.32, 0.38, 0xffe082, 0, 1.06, -0.58, true));
        // Smokestack + Cowcatcher
        g.add(makeVoxelPart(0.28, 0.56, 0.28, 0x1e242c, 0, 1.35, 0.62));
        g.add(makeVoxelPart(0.38, 0.14, 0.38, 0xffd24c, 0, 1.62, 0.62));
        g.add(makeVoxelPart(0.76, 0.28, 0.34, 0xf6c343, 0, 0.26, 1.08));
        // Bright Headlight + Glow Halo
        g.add(makeVoxelPart(0.28, 0.28, 0.18, 0xfff8cc, 0, 0.94, 0.9, true));
        const hlSprite = makeGlowSprite(0xffe999, 2.2, 0.9);
        hlSprite.position.set(0, 0.94, 1.05);
        g.add(hlSprite);
        return g;
      }

      function createTrainCar(bodyHex, isGiftCar) {
        const g = new THREE.Group();
        g.add(makeVoxelPart(0.82, 0.22, 1.5, 0x1e242c, 0, 0.26, 0));
        [-0.42, 0.42].forEach((wx) => {
          [-0.45, 0.45].forEach((wz) => {
            g.add(makeVoxelPart(0.14, 0.3, 0.3, 0xf6c343, wx, 0.18, wz));
          });
        });
        if (isGiftCar) {
          g.add(makeVoxelPart(0.82, 0.46, 1.4, bodyHex, 0, 0.6, 0));
          g.add(makeVoxelPart(0.46, 0.46, 0.46, 0x267be0, -0.14, 1.02, 0.26));
          g.add(makeVoxelPart(0.42, 0.42, 0.42, 0xffd24c, 0.16, 0.98, -0.28));
          g.add(makeVoxelPart(0.34, 0.34, 0.34, 0x24a366, 0.04, 1.36, 0.04));
        } else {
          g.add(makeVoxelPart(0.84, 0.88, 1.42, bodyHex, 0, 0.82, 0));
          g.add(makeVoxelPart(0.92, 0.15, 1.54, 0xf2f8ff, 0, 1.3, 0));
          g.add(makeVoxelPart(0.88, 0.32, 0.3, 0xffdf80, 0, 0.9, 0.34, true));
          g.add(makeVoxelPart(0.88, 0.32, 0.3, 0xffdf80, 0, 0.9, -0.34, true));
        }
        return g;
      }

      const trainCars = [
        { mesh: createLocomotive(), arcOffset: 0.0 },
        { mesh: createTrainCar(0x1b7a46, false), arcOffset: -0.31 },
        { mesh: createTrainCar(0xd6243a, true),  arcOffset: -0.59 }
      ];
      trainCars.forEach((c) => {
        c.mesh.scale.set(0.001, 0.001, 0.001);
        trainGroup.add(c.mesh);
      });

      // Headlight halo sprite handles night illumination without extra PointLight cost

      // Train steam puffs
      const TRAIN_STEAM_COUNT = 12;
      const trainSteamMat = new THREE.MeshBasicMaterial({ color: 0xf4f9ff, transparent: true, opacity: 0.65 });
      const trainSteams = Array.from({ length: TRAIN_STEAM_COUNT }, () => {
        const m = new THREE.Mesh(boxGeo, trainSteamMat);
        m.visible = false;
        scene.add(m);
        return { mesh: m, active: false, life: 0, maxLife: 1.2, x: 0, y: 0, z: 0, vx: 0, vz: 0 };
      });
      let trainSteamCursor = 0;
      let trainSteamAccum = 0;

      // =========================================================================
      // 10. SKATING VOXEL PENGUIN ON THE FROZEN ICE POND
      // =========================================================================
      const penguinGroup = new THREE.Group();
      penguinGroup.add(makeVoxelPart(0.54, 0.72, 0.48, 0x1b222c, 0, 0.42, 0));
      penguinGroup.add(makeVoxelPart(0.4, 0.56, 0.14, 0xf7fbff, 0, 0.4, 0.22));
      penguinGroup.add(makeVoxelPart(0.44, 0.4, 0.42, 0x1b222c, 0, 0.96, 0.02));
      penguinGroup.add(makeVoxelPart(0.18, 0.12, 0.22, 0xf97316, 0, 0.94, 0.28)); // beak
      penguinGroup.add(makeVoxelPart(0.46, 0.12, 0.46, 0xe11d48, 0, 0.76, 0.02)); // scarf
      penguinGroup.add(makeVoxelPart(0.14, 0.42, 0.24, 0x1b222c, -0.32, 0.46, 0));
      penguinGroup.add(makeVoxelPart(0.14, 0.42, 0.24, 0x1b222c,  0.32, 0.46, 0));
      penguinGroup.add(makeVoxelPart(0.18, 0.1, 0.28, 0xf97316, -0.14, 0.06, 0.08));
      penguinGroup.add(makeVoxelPart(0.18, 0.1, 0.28, 0xf97316,  0.14, 0.06, 0.08));
      penguinGroup.scale.set(0.001, 0.001, 0.001);
      scene.add(penguinGroup);

      // =========================================================================
      // 11. 3 FLOATING SATELLITE CRYSTAL MINI-ISLANDS
      // =========================================================================
      const satellites = [];
      const satSpecs = [
        { r: 35.8, y: 13.5, ang: 0.4, spd: 0.068, crystalCol: 0x67e8f9 },
        { r: 38.2, y: 7.4,  ang: 2.5, spd: 0.056, crystalCol: 0xffe07d },
        { r: 36.6, y: 17.6, ang: 4.5, spd: 0.062, crystalCol: 0xc084fc }
      ];
      satSpecs.forEach((sp) => {
        const g = new THREE.Group();
        g.add(makeVoxelPart(2.2, 0.65, 2.2, 0xf2f8ff, 0, 0, 0));
        g.add(makeVoxelPart(1.6, 0.7, 1.6, 0x7a5233, 0, -0.65, 0));
        g.add(makeVoxelPart(0.95, 0.85, 0.95, 0x6b7785, 0, -1.35, 0));
        // Tiny pine + glowing crystal
        g.add(makeVoxelPart(0.32, 0.5, 0.32, 0x5c381c, -0.42, 0.55, -0.3));
        g.add(makeVoxelPart(0.95, 0.7, 0.95, 0x1b663a, -0.42, 1.1, -0.3));
        g.add(makeVoxelPart(0.6, 0.65, 0.6, 0x227a46, -0.42, 1.65, -0.3));
        const crys = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.48, 0),
          new THREE.MeshBasicMaterial({ color: sp.crystalCol })
        );
        crys.position.set(0.55, 0.95, 0.35);
        g.add(crys);
        const halo = makeGlowSprite(sp.crystalCol, 2.4, 0.65);
        halo.position.copy(crys.position);
        g.add(halo);
        g.scale.set(0.001, 0.001, 0.001);
        scene.add(g);
        satellites.push({ group: g, crystal: crys, ...sp });
      });

      // =========================================================================
      // 11B. GIANT ROTATING VOXEL FERRIS WHEEL AT (-23.2, -12.6)
      // =========================================================================
      const ferrisGroup = new THREE.Group();
      ferrisGroup.position.set(-23.2, 1.0, -12.6);
      ferrisGroup.rotation.y = 0.65;
      ferrisGroup.scale.set(0.001, 0.001, 0.001);
      scene.add(ferrisGroup);

      // A-frame support legs
      [-0.75, 0.75].forEach((zp) => {
        const legL = makeVoxelPart(0.45, 7.2, 0.45, 0x334155, -1.6, 3.2, zp);
        legL.rotation.z = -0.28;
        const legR = makeVoxelPart(0.45, 7.2, 0.45, 0x334155, 1.6, 3.2, zp);
        legR.rotation.z = 0.28;
        ferrisGroup.add(legL, legR);
      });

      const ferrisWheelRot = new THREE.Group();
      ferrisWheelRot.position.set(0, 6.4, 0);
      ferrisGroup.add(ferrisWheelRot);

      const ferrisRimBulbs = [];
      const gondolaColors = [0xd6243a, 0x2563eb, 0x1e9b64, 0xf59e0b, 0x9b3ae0, 0xec4899, 0x0ea5e9, 0xf43f5e];
      const WHEEL_R = 4.6;
      const SPOKES = 8;
      const ferrisRingMesh = new THREE.Mesh(
        new THREE.TorusGeometry(WHEEL_R, 0.16, 8, 32),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45, metalness: 0.35 })
      );
      ferrisWheelRot.add(ferrisRingMesh);

      const ferrisGondolas = [];
      for (let i = 0; i < SPOKES; i++) {
        const a = (i / SPOKES) * Math.PI * 2;
        const spoke = makeVoxelPart(0.14, WHEEL_R * 2, 0.14, 0xcbd5e1, 0, 0, 0);
        spoke.rotation.z = a;
        ferrisWheelRot.add(spoke);

        const gx = Math.cos(a) * WHEEL_R;
        const gy = Math.sin(a) * WHEEL_R;
        const cab = new THREE.Group();
        cab.position.set(gx, gy, 0);
        const box = makeVoxelPart(0.88, 0.88, 0.88, gondolaColors[i % gondolaColors.length], 0, -0.45, 0);
        const cap = makeVoxelPart(0.96, 0.16, 0.96, 0xffffff, 0, 0.02, 0);
        cab.add(box, cap);
        ferrisWheelRot.add(cab);
        ferrisGondolas.push(cab);

        const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });
        const bulb = new THREE.Mesh(boxGeo, bulbMat);
        bulb.scale.set(0.28, 0.28, 0.28);
        bulb.position.set(gx, gy, 0.35);
        ferrisWheelRot.add(bulb);
        ferrisRimBulbs.push({ mesh: bulb, mat: bulbMat });
      }

      // =========================================================================
      // 12. 3D CRYSTAL SNOW GLOBE DOME + LUXURY PEDESTAL (TOGGLEABLE)
      // =========================================================================
      const globeGroup = new THREE.Group();
      globeGroup.visible = false;
      scene.add(globeGroup);

      const globeGlassMat = new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(0xc8ecff) },
          uOpacity: { value: 0.0 }
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalize(normalMatrix * normal);
            vViewDir = normalize(-mvPos.xyz);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            float fresnel = pow(1.0 - abs(dot(vNormal, vViewDir)), 2.6);
            float spec = pow(max(0.0, dot(reflect(-normalize(vec3(0.4, 0.8, 0.5)), vNormal), vViewDir)), 24.0);
            vec3 col = uColor * (0.65 + fresnel * 0.85) + vec3(1.0) * spec * 0.9;
            float alpha = (0.05 + fresnel * 0.52 + spec * 0.45) * uOpacity;
            gl_FragColor = vec4(col, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide
      });

      const globeDome = new THREE.Mesh(new THREE.SphereGeometry(39.0, 48, 36), globeGlassMat);
      globeDome.position.set(0, 11.2, 0);
      globeGroup.add(globeDome);

      const baseRedMat = new THREE.MeshStandardMaterial({ color: 0x7d1222, roughness: 0.35, metalness: 0.25 });
      const baseGoldMat = new THREE.MeshStandardMaterial({ color: 0xf4c245, roughness: 0.25, metalness: 0.78 });
      const pedTop = new THREE.Mesh(new THREE.CylinderGeometry(32.8, 35.8, 2.8, 48), baseRedMat);
      pedTop.position.set(0, -8.2, 0);
      const pedGoldRing1 = new THREE.Mesh(new THREE.TorusGeometry(32.9, 0.4, 12, 64), baseGoldMat);
      pedGoldRing1.rotation.x = Math.PI / 2;
      pedGoldRing1.position.set(0, -6.8, 0);
      const pedGoldRing2 = new THREE.Mesh(new THREE.TorusGeometry(35.85, 0.46, 12, 64), baseGoldMat);
      pedGoldRing2.rotation.x = Math.PI / 2;
      pedGoldRing2.position.set(0, -9.6, 0);
      globeGroup.add(pedTop, pedGoldRing1, pedGoldRing2);

      let globeEnabled = false;
      let globeAnim = 0;

      // =========================================================================
      // 13. 3D VOXEL FIREWORKS ENGINE (SPHERICAL + WILLOW CASCADES!)
      // =========================================================================
      const FW_COUNT = isMobile ? 240 : (isTablet ? 360 : 520);
      const fwMesh = new THREE.InstancedMesh(boxGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), FW_COUNT);
      fwMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(fwMesh);

      const fwPool = Array.from({ length: FW_COUNT }, () => ({
        active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
        life: 0, maxLife: 1.6, size: 0.24, gravity: 3.6, drag: 0.28
      }));
      let fwCursor = 0;
      const fwDummy = new THREE.Object3D();
      const fwPalettes = [
        [0xffe66d, 0xffb703, 0xfff8d6], // Golden Royal
        [0xff4d6d, 0xff8fa3, 0xffe066], // Ruby Gold
        [0x38bdf8, 0xa5f3fc, 0xffffff], // Frost Cyan
        [0x34d399, 0x6ee7b7, 0xfef08a], // Aurora Emerald
        [0xc084fc, 0xf472b6, 0xffe8a3]  // Magic Violet
      ];

      for (let i = 0; i < FW_COUNT; i++) {
        fwDummy.scale.set(0.0001, 0.0001, 0.0001);
        fwDummy.updateMatrix();
        fwMesh.setMatrixAt(i, fwDummy.matrix);
        fwMesh.setColorAt(i, new THREE.Color(0xffe66d));
      }
      fwMesh.instanceMatrix.needsUpdate = true;
      if (fwMesh.instanceColor) fwMesh.instanceColor.needsUpdate = true;

      let camShakePower = 0;

      function spawnFireworkBurst(cx, cy, cz, paletteIdx, willow = false) {
        const pal = fwPalettes[paletteIdx % fwPalettes.length];
        const count = willow ? 44 : 38;
        for (let k = 0; k < count; k++) {
          const idx = fwCursor;
          const p = fwPool[idx];
          fwCursor = (fwCursor + 1) % FW_COUNT;

          const u = Math.random();
          const v = Math.random();
          const theta = 2 * Math.PI * u;
          const phi = Math.acos(2 * v - 1);
          const speed = willow ? (3.2 + Math.random() * 4.0) : (4.8 + Math.random() * 5.6);

          p.active = true;
          p.x = cx; p.y = cy; p.z = cz;
          p.vx = Math.sin(phi) * Math.cos(theta) * speed;
          p.vy = Math.cos(phi) * speed + (willow ? 2.6 : 1.5);
          p.vz = Math.sin(phi) * Math.sin(theta) * speed;
          p.life = 0;
          p.maxLife = willow ? (1.8 + Math.random() * 0.9) : (1.15 + Math.random() * 0.75);
          p.size = willow ? (0.18 + Math.random() * 0.16) : (0.22 + Math.random() * 0.22);
          p.gravity = willow ? 4.8 : 3.4;
          p.drag = willow ? 0.36 : 0.26;

          const colHex = willow ? (k % 2 === 0 ? 0xffe88c : 0xffbd42) : pal[Math.floor(Math.random() * pal.length)];
          fwMesh.setColorAt(idx, new THREE.Color(colHex));
        }
        if (fwMesh.instanceColor) fwMesh.instanceColor.needsUpdate = true;
        camShakePower = Math.max(camShakePower, 0.22);
      }

      // =========================================================================
      // 13B. DAYTIME WINTER MAGIC: SNOW-BLOSSOM PRISM CONFETTI + SOARING WHITE DOVES
      // =========================================================================
      const dayPrismPalettes = [
        [0xffffff, 0xe0f2fe, 0xbae6fd, 0xfde68a],
        [0xfce7f3, 0xffffff, 0xa7f3d0, 0xbfdbfe],
        [0xfffbeb, 0xfecdd3, 0xe0e7ff, 0xffffff]
      ];

      const DOVE_COUNT = 9;
      const doveList = [];
      const doveWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0.05 });
      for (let i = 0; i < DOVE_COUNT; i++) {
        const g = new THREE.Group();
        const body = new THREE.Mesh(boxGeo, doveWhiteMat);
        body.scale.set(0.28, 0.22, 0.56);
        const wingL = new THREE.Mesh(boxGeo, doveWhiteMat);
        wingL.scale.set(0.62, 0.08, 0.3);
        wingL.position.set(-0.34, 0.06, 0);
        const wingR = new THREE.Mesh(boxGeo, doveWhiteMat);
        wingR.scale.set(0.62, 0.08, 0.3);
        wingR.position.set(0.34, 0.06, 0);
        const tail = new THREE.Mesh(boxGeo, doveWhiteMat);
        tail.scale.set(0.22, 0.08, 0.28);
        tail.position.set(0, 0.02, -0.36);
        g.add(body, wingL, wingR, tail);
        g.visible = false;
        scene.add(g);
        doveList.push({
          group: g, wingL, wingR, active: false,
          life: 0, maxLife: 4.5, ang: 0, r: 0, y: 0, spd: 1.0, phase: rand() * Math.PI * 2
        });
      }

      function spawnDaytimePrismBurst(cx, cy, cz) {
        const pal = dayPrismPalettes[Math.floor(Math.random() * dayPrismPalettes.length)];
        const count = 42;
        for (let k = 0; k < count; k++) {
          const idx = fwCursor;
          const p = fwPool[idx];
          fwCursor = (fwCursor + 1) % FW_COUNT;

          const theta = Math.random() * Math.PI * 2;
          const up = 2.6 + Math.random() * 4.2;
          const out = 2.2 + Math.random() * 4.8;

          p.active = true;
          p.x = cx; p.y = cy; p.z = cz;
          p.vx = Math.cos(theta) * out;
          p.vy = up;
          p.vz = Math.sin(theta) * out;
          p.life = 0;
          p.maxLife = 2.4 + Math.random() * 1.4;
          p.size = 0.16 + Math.random() * 0.14;
          p.gravity = 1.45;
          p.drag = 0.42;

          fwMesh.setColorAt(idx, new THREE.Color(pal[Math.floor(Math.random() * pal.length)]));
        }
        if (fwMesh.instanceColor) fwMesh.instanceColor.needsUpdate = true;
      }

      function releaseDaytimeDoves() {
        for (let i = 0; i < DOVE_COUNT; i++) {
          const d = doveList[i];
          d.active = true;
          d.life = 0;
          d.maxLife = 4.6 + Math.random() * 1.8;
          d.ang = (i / DOVE_COUNT) * Math.PI * 2 + Math.random() * 0.35;
          d.r = 2.8 + Math.random() * 3.5;
          d.y = 9.5 + Math.random() * 3.5;
          d.spd = 0.95 + Math.random() * 0.45;
          d.group.visible = true;
        }
      }

      function launchCelebrationEffect() {
        if (isDarkMode) {
          launchFestiveFireworkSalvo();
        } else {
          const ang = Math.random() * Math.PI * 2;
          const r = 7.5 + Math.random() * 6.5;
          spawnDaytimePrismBurst(Math.cos(ang) * r, 15.8 + Math.random() * 4.5, Math.sin(ang) * r);
          if (Math.random() < 0.65) releaseDaytimeDoves();
        }
      }

      function launchFestiveFireworkSalvo() {
        const ang = Math.random() * Math.PI * 2;
        const r = 11.5 + Math.random() * 8.5;
        spawnFireworkBurst(
          Math.cos(ang) * r,
          24.0 + Math.random() * 8.0,
          Math.sin(ang) * r,
          Math.floor(Math.random() * fwPalettes.length),
          Math.random() < 0.35
        );
      }

      // Choreographed 10-second grand Night-Mode fireworks finale cues (frame-driven, zero stray timers)
      const FINALE_CUES = [
        { t: 0.05, x:   0.0, y: 27.5, z:   0.0, pal: 0, willow: true },
        { t: 0.45, x: -14.5, y: 24.5, z:  -6.5, pal: 1, willow: false },
        { t: 0.45, x:  14.5, y: 25.0, z:   6.5, pal: 2, willow: false },
        { t: 1.15, x: -10.5, y: 29.0, z:  12.0, pal: 3, willow: true },
        { t: 1.65, x:  13.5, y: 31.0, z: -13.5, pal: 0, willow: false },
        { t: 2.25, x:  -2.5, y: 28.5, z: -14.5, pal: 4, willow: false },
        { t: 2.75, x:   6.5, y: 26.5, z:  14.0, pal: 1, willow: true },
        { t: 3.35, x: -16.5, y: 25.5, z:   3.5, pal: 2, willow: false },
        { t: 3.55, x:  16.5, y: 26.5, z:  -3.5, pal: 3, willow: false },
        { t: 4.25, x:   0.0, y: 31.5, z:   4.0, pal: 0, willow: true },
        { t: 4.95, x: -12.0, y: 27.0, z: -12.0, pal: 4, willow: false },
        { t: 5.35, x:  12.0, y: 29.5, z:  11.5, pal: 2, willow: true },
        { t: 6.05, x:  -8.0, y: 30.0, z:   9.0, pal: 1, willow: false },
        { t: 6.45, x:  15.0, y: 32.0, z: -12.0, pal: 0, willow: true },
        { t: 7.15, x:   0.0, y: 29.0, z: -11.0, pal: 3, willow: false },
        { t: 7.75, x: -15.5, y: 28.5, z:  -2.0, pal: 0, willow: true },
        { t: 7.75, x:  15.5, y: 28.5, z:   2.0, pal: 4, willow: true },
        { t: 8.55, x:  -9.5, y: 32.0, z:  10.5, pal: 2, willow: false },
        { t: 8.85, x:   9.5, y: 32.5, z: -10.5, pal: 1, willow: false },
        { t: 9.35, x:   0.0, y: 30.5, z:   0.0, pal: 0, willow: true }
      ];
      let finaleCueIdx = 0;

      function triggerFlash(opacity = 0.78) {
        flashLayer.style.opacity = String(opacity);
        trackTimeout(() => { flashLayer.style.opacity = '0'; }, 230);
      }

      // =========================================================================
      // 14. FLOATING WISH LANTERNS (ĐÈN TRỜI ƯỚC NGUYỆN)
      // =========================================================================
      const LANTERN_COUNT = isMobile ? 12 : (isTablet ? 16 : 22);
      const lanternMesh = new THREE.InstancedMesh(boxGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), LANTERN_COUNT);
      lanternMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(lanternMesh);

      const lanterns = Array.from({ length: LANTERN_COUNT }, (_, i) => {
        const ang = (i / LANTERN_COUNT) * Math.PI * 2 + randRange(-0.2, 0.2);
        const rad = randRange(30.0, 42.0);
        return {
          ang, rad,
          y: randRange(2, 28),
          vy: randRange(0.55, 1.1),
          sway: randRange(0.45, 1.05),
          phase: rand() * Math.PI * 2
        };
      });
      for (let i = 0; i < LANTERN_COUNT; i++) {
        lanternMesh.setColorAt(i, i % 2 === 0 ? new THREE.Color(0xffa430) : new THREE.Color(0xff7a22));
      }
      if (lanternMesh.instanceColor) lanternMesh.instanceColor.needsUpdate = true;

      // =========================================================================
      // 15. CHIMNEY SMOKE, SANTA SLEIGH & REINDEER, STARDUST, SNOW, SKY
      // =========================================================================
      const SMOKE_COUNT = 14;
      const smokeMat = new THREE.MeshStandardMaterial({ color: 0xdbe6f4, roughness: 1.0, transparent: true, opacity: 0.55 });
      const smokePuffs = Array.from({ length: SMOKE_COUNT }, (_, i) => {
        const m = new THREE.Mesh(boxGeo, smokeMat);
        m.visible = false;
        scene.add(m);
        return { mesh: m, age: (i / SMOKE_COUNT) * 3.6, maxAge: 3.6, driftX: randRange(-0.22, 0.32), driftZ: randRange(-0.22, 0.22), rotSpd: randRange(-0.8, 0.8) };
      });

      const santaGroup = new THREE.Group();
      scene.add(santaGroup);

      const sleighGroup = new THREE.Group();
      sleighGroup.add(makeVoxelPart(0.18, 0.16, 2.8, 0xf8c630, -0.75, -0.45, 0.1));
      sleighGroup.add(makeVoxelPart(0.18, 0.16, 2.8, 0xf8c630,  0.75, -0.45, 0.1));
      sleighGroup.add(makeVoxelPart(0.18, 0.35, 0.22, 0xf8c630, -0.75, -0.22, 1.45));
      sleighGroup.add(makeVoxelPart(0.18, 0.35, 0.22, 0xf8c630,  0.75, -0.22, 1.45));
      sleighGroup.add(makeVoxelPart(0.14, 0.36, 0.14, 0xd49c1a, -0.75, -0.22, -0.6));
      sleighGroup.add(makeVoxelPart(0.14, 0.36, 0.14, 0xd49c1a,  0.75, -0.22, -0.6));
      sleighGroup.add(makeVoxelPart(0.14, 0.36, 0.14, 0xd49c1a, -0.75, -0.22,  0.7));
      sleighGroup.add(makeVoxelPart(0.14, 0.36, 0.14, 0xd49c1a,  0.75, -0.22,  0.7));
      sleighGroup.add(makeVoxelPart(1.65, 0.65, 2.3, 0xd6243a, 0, 0.2, 0));
      sleighGroup.add(makeVoxelPart(1.72, 0.18, 2.36, 0xffd24c, 0, 0.56, 0));
      sleighGroup.add(makeVoxelPart(1.65, 0.55, 0.3, 0xb81c30, 0, 0.72, -1.0));
      sleighGroup.add(makeVoxelPart(1.65, 0.38, 0.28, 0xd6243a, 0, 0.65, 1.05));
      sleighGroup.add(makeVoxelPart(1.05, 0.82, 0.78, 0x8f5b34, 0, 0.85, -0.58));
      sleighGroup.add(makeVoxelPart(0.36, 0.36, 0.36, 0x267be0, -0.3, 1.25, -0.55));
      sleighGroup.add(makeVoxelPart(0.34, 0.34, 0.34, 0x24a366,  0.28, 1.28, -0.62));
      sleighGroup.add(makeVoxelPart(0.76, 0.72, 0.62, 0xd9263e, 0, 0.88, 0.32));
      sleighGroup.add(makeVoxelPart(0.78, 0.16, 0.64, 0x1c2026, 0, 0.74, 0.32));
      sleighGroup.add(makeVoxelPart(0.54, 0.52, 0.52, 0xffd4b8, 0, 1.46, 0.32));
      sleighGroup.add(makeVoxelPart(0.58, 0.32, 0.22, 0xffffff, 0, 1.28, 0.56));
      sleighGroup.add(makeVoxelPart(0.60, 0.16, 0.58, 0xffffff, 0, 1.74, 0.32));
      sleighGroup.add(makeVoxelPart(0.46, 0.34, 0.46, 0xd9263e, 0, 1.94, 0.28));
      sleighGroup.add(makeVoxelPart(0.22, 0.22, 0.22, 0xffffff, 0, 2.04, 0.04));
      const santaArm = makeVoxelPart(0.24, 0.62, 0.24, 0xd9263e, 0.54, 1.25, 0.36);
      sleighGroup.add(santaArm);
      sleighGroup.add(makeVoxelPart(0.26, 0.26, 0.26, 0xffe985, 0, 0.92, 1.25, true));
      const sleighLampHalo = makeGlowSprite(0xffe484, 2.2, 0.85);
      sleighLampHalo.position.set(0, 0.92, 1.32);
      sleighGroup.add(sleighLampHalo);
      santaGroup.add(sleighGroup);

      const reindeerList = [];
      function createVoxelReindeer(isRudolph) {
        const g = new THREE.Group();
        g.add(makeVoxelPart(0.56, 0.56, 1.28, 0x8b5a34, 0, 0.4, 0));
        g.add(makeVoxelPart(0.22, 0.24, 0.24, 0xf2e6d8, 0, 0.62, -0.68));
        g.add(makeVoxelPart(0.36, 0.56, 0.36, 0x8b5a34, 0, 0.82, 0.52));
        g.add(makeVoxelPart(0.42, 0.42, 0.66, 0x9c683e, 0, 1.12, 0.72));
        g.add(makeVoxelPart(0.45, 0.11, 0.11, 0x1a1e24, 0, 1.20, 0.82));
        if (isRudolph) {
          g.add(makeVoxelPart(0.24, 0.24, 0.24, 0xff2244, 0, 1.12, 1.12, true));
          const rHalo = makeGlowSprite(0xff3355, 2.4, 0.92);
          rHalo.position.set(0, 1.12, 1.22);
          g.add(rHalo);
        } else {
          g.add(makeVoxelPart(0.18, 0.18, 0.18, 0x3b2416, 0, 1.10, 1.08));
        }
        g.add(makeVoxelPart(0.10, 0.42, 0.10, 0xd8be96, -0.22, 1.48, 0.60));
        g.add(makeVoxelPart(0.10, 0.42, 0.10, 0xd8be96,  0.22, 1.48, 0.60));
        g.add(makeVoxelPart(0.22, 0.10, 0.10, 0xd8be96, -0.32, 1.56, 0.66));
        g.add(makeVoxelPart(0.22, 0.10, 0.10, 0xd8be96,  0.32, 1.56, 0.66));
        g.add(makeVoxelPart(0.44, 0.16, 0.44, 0xd9263e, 0, 0.72, 0.52));

        const legFL = makeVoxelPart(0.16, 0.58, 0.16, 0x6e4425, -0.18, -0.06,  0.44);
        const legFR = makeVoxelPart(0.16, 0.58, 0.16, 0x6e4425,  0.18, -0.06,  0.44);
        const legBL = makeVoxelPart(0.16, 0.58, 0.16, 0x6e4425, -0.18, -0.06, -0.44);
        const legBR = makeVoxelPart(0.16, 0.58, 0.16, 0x6e4425,  0.18, -0.06, -0.44);
        g.add(legFL, legFR, legBL, legBR);
        return { group: g, legs: [legFL, legFR, legBL, legBR] };
      }

      [
        { x:  0.0, y: 0.15, z: 5.4, rudolph: true,  phase: 0.0 },
        { x: -0.9, y: 0.05, z: 3.1, rudolph: false, phase: 1.4 },
        { x:  0.9, y: 0.05, z: 3.1, rudolph: false, phase: 2.8 }
      ].forEach((cfg) => {
        const deer = createVoxelReindeer(cfg.rudolph);
        deer.group.position.set(cfg.x, cfg.y, cfg.z);
        deer.baseY = cfg.y;
        deer.phase = cfg.phase;
        santaGroup.add(deer.group);
        reindeerList.push(deer);
      });
      santaGroup.add(makeVoxelPart(0.06, 0.06, 4.4, 0xf7c948, -0.48, 0.65, 3.0, true));
      santaGroup.add(makeVoxelPart(0.06, 0.06, 4.4, 0xf7c948,  0.48, 0.65, 3.0, true));
      santaGroup.scale.set(0.001, 0.001, 0.001);

      // Stardust Trail (shared by Santa Sleigh + Weaving Comets)
      const DUST_COUNT = isMobile ? 80 : (isTablet ? 120 : 160);
      const dustMesh = new THREE.InstancedMesh(boxGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), DUST_COUNT);
      dustMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(dustMesh);

      const dustPool = Array.from({ length: DUST_COUNT }, () => ({
        active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1.3, size: 0.18
      }));
      let dustCursor = 0;
      const dustDummy = new THREE.Object3D();
      const dustColors = [new THREE.Color(0xffe066), new THREE.Color(0xffc947), new THREE.Color(0x52c4ff), new THREE.Color(0xff8fab), new THREE.Color(0xffffff)];

      for (let i = 0; i < DUST_COUNT; i++) {
        dustDummy.scale.set(0.0001, 0.0001, 0.0001);
        dustDummy.updateMatrix();
        dustMesh.setMatrixAt(i, dustDummy.matrix);
        dustMesh.setColorAt(i, dustColors[i % dustColors.length]);
      }
      dustMesh.instanceMatrix.needsUpdate = true;
      if (dustMesh.instanceColor) dustMesh.instanceColor.needsUpdate = true;

      function spawnStardust(pos, spread = 1.0, sizeBoost = 1.0) {
        const p = dustPool[dustCursor];
        dustCursor = (dustCursor + 1) % DUST_COUNT;
        p.active = true;
        p.x = pos.x + (Math.random() - 0.5) * spread;
        p.y = pos.y + (Math.random() - 0.5) * spread * 0.45;
        p.z = pos.z + (Math.random() - 0.5) * spread;
        p.vx = (Math.random() - 0.5) * 0.5;
        p.vy = -0.45 - Math.random() * 0.65;
        p.vz = (Math.random() - 0.5) * 0.5;
        p.life = 0;
        p.maxLife = 0.95 + Math.random() * 0.85;
        p.size = (0.14 + Math.random() * 0.16) * sizeBoost;
      }

      // 3D Voxel Snow
      const SNOW_COUNT = isMobile ? 130 : (isTablet ? 210 : 280);
      const snowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.86 });
      const snowMesh = new THREE.InstancedMesh(boxGeo, snowMat, SNOW_COUNT);
      snowMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(snowMesh);

      const snowFlakes = Array.from({ length: SNOW_COUNT }, () => ({
        x: randRange(-34, 34),
        y: randRange(-6, 36),
        z: randRange(-34, 34),
        vy: randRange(1.1, 2.3),
        swayR: randRange(0.3, 0.9),
        swaySpd: randRange(0.7, 1.4),
        phase: rand() * Math.PI * 2,
        size: randRange(0.08, 0.14)
      }));

      // Day & Night Sky Props (kept in distant camera-centered skyBackdropGroup)
      const daySkyGroup = new THREE.Group();
      skyBackdropGroup.add(daySkyGroup);

      const voxelSun = new THREE.Group();
      voxelSun.add(makeVoxelPart(8.2, 8.2, 8.2, 0xfff3a1, 0, 0, 0, true));
      voxelSun.add(makeVoxelPart(10.6, 5.8, 5.8, 0xffe26b, 0, 0, 0, true));
      voxelSun.add(makeVoxelPart(5.8, 10.6, 5.8, 0xffe26b, 0, 0, 0, true));
      voxelSun.add(makeVoxelPart(5.8, 5.8, 10.6, 0xffe26b, 0, 0, 0, true));
      voxelSun.add(makeGlowSprite(0xffe07d, 52, 0.62));
      voxelSun.position.set(185, -82, -245);
      daySkyGroup.add(voxelSun);

      const voxelClouds = [];
      function createVoxelCloud(ang, rad, y, scale, speed) {
        const g = new THREE.Group();
        const cMat = new THREE.MeshBasicMaterial({
          color: 0xf8fbff,
          transparent: true,
          opacity: 0.88,
          toneMapped: false,
          depthWrite: false
        });
        [
          [0, 0, 0, 3.8, 1.3, 2.2],
          [-1.6, -0.25, 0.2, 2.1, 0.9, 1.6],
          [1.8, -0.2, -0.1, 2.2, 0.95, 1.7],
          [-0.4, 0.75, 0, 2.0, 0.85, 1.5]
        ].forEach(([px, py, pz, w, h, d]) => {
          const m = new THREE.Mesh(boxGeo, cMat);
          m.position.set(px, py, pz);
          m.scale.set(w, h, d);
          g.add(m);
        });
        g.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
        g.scale.setScalar(scale);
        g.lookAt(0, y, 0);
        daySkyGroup.add(g);
        voxelClouds.push({ group: g, ang, rad, speed, baseY: y, phase: rand() * Math.PI * 2 });
      }
      createVoxelCloud(-2.35, 310, -96, 4.0, 0.012);
      createVoxelCloud(-1.15, 335, -88, 4.6, 0.009);
      createVoxelCloud(-0.25, 300, -108, 3.6, 0.014);
      createVoxelCloud(1.35, 325, -92, 4.2, 0.011);
      createVoxelCloud(2.65, 345, -86, 4.8, 0.008);

      const nightSkyGroup = new THREE.Group();
      skyBackdropGroup.add(nightSkyGroup);

      // Sculpted layered voxel moon (soft cratered orb + blue-white halo, far in sky)
      const voxelMoon = new THREE.Group();
      voxelMoon.add(makeVoxelPart(7.8, 7.8, 7.8, 0xeef4ff, 0, 0, 0, true));
      voxelMoon.add(makeVoxelPart(9.8, 5.6, 5.6, 0xe6effd, 0, 0, 0, true));
      voxelMoon.add(makeVoxelPart(5.6, 9.8, 5.6, 0xe6effd, 0, 0, 0, true));
      voxelMoon.add(makeVoxelPart(5.6, 5.6, 9.8, 0xe6effd, 0, 0, 0, true));
      voxelMoon.add(makeVoxelPart(2.1, 2.1, 1.0, 0xc3d4ec, -1.6, 1.2, 3.7, true));
      voxelMoon.add(makeVoxelPart(1.6, 1.6, 1.0, 0xb8cae6, 1.9, -1.4, 3.7, true));
      voxelMoon.add(makeVoxelPart(1.2, 1.2, 1.0, 0xcddbf0, 0.6, 2.1, 3.7, true));
      voxelMoon.add(makeGlowSprite(0xb8d4ff, 44, 0.48));
      voxelMoon.position.set(-185, -82, -245);
      voxelMoon.lookAt(0, 0, 0);
      const moonBaseYaw = voxelMoon.rotation.y;
      nightSkyGroup.add(voxelMoon);

      const SKY_STAR_COUNT = isMobile ? 110 : (isTablet ? 165 : 220);
      const skyStarMesh = new THREE.InstancedMesh(boxGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), SKY_STAR_COUNT);
      const skyStars = [];
      const starDummy = new THREE.Object3D();
      for (let i = 0; i < SKY_STAR_COUNT; i++) {
        const theta = rand() * Math.PI * 2;
        const phi = randRange(0.22, Math.PI * 0.72);
        const r = randRange(320, 410);
        const sx = r * Math.sin(phi) * Math.cos(theta);
        const sy = r * Math.cos(phi);
        const sz = r * Math.sin(phi) * Math.sin(theta);
        const size = randRange(0.75, 1.55);
        skyStars.push({ x: sx, y: sy, z: sz, size, phase: rand() * Math.PI * 2, speed: randRange(1.2, 3.4) });
        starDummy.position.set(sx, sy, sz);
        starDummy.scale.set(size, size, size);
        starDummy.updateMatrix();
        skyStarMesh.setMatrixAt(i, starDummy.matrix);
        skyStarMesh.setColorAt(i, rand() > 0.68 ? new THREE.Color(0xffe8b0) : new THREE.Color(0xd2e6ff));
      }
      skyStarMesh.instanceMatrix.needsUpdate = true;
      if (skyStarMesh.instanceColor) skyStarMesh.instanceColor.needsUpdate = true;
      nightSkyGroup.add(skyStarMesh);

      const shootingStars = Array.from({ length: 3 }, () => {
        const mat = new THREE.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, opacity: 0 });
        const m = new THREE.Mesh(boxGeo, mat);
        m.scale.set(0.55, 0.55, 22.0);
        nightSkyGroup.add(m);
        return { mesh: m, mat, active: false, cooldown: 2.0 + Math.random() * 5.0, life: 0, maxLife: 0.9, vx: 0, vy: 0, vz: 0 };
      });

      function applyTheme(dark) {
        isDarkMode = dark;
        themeIcon.innerHTML = dark ? ICON_SUN : ICON_MOON;

        daySkyGroup.visible = !dark;
        nightSkyGroup.visible = dark;
        aurora3DGroup.visible = dark;
        if (!dark) lanternMesh.visible = false;

        snowMat.color.setHex(dark ? 0xffffff : 0xd6ebff);
        snowMat.opacity = dark ? 0.88 : 0.76;

        if (dark) {
          hemiLight.color.setHex(0x2d4a7c);
          hemiLight.groundColor.setHex(0x101828);
          hemiLight.intensity = 0.52;
          dirLight.color.setHex(0xa8c8ff);
          dirLight.intensity = 0.62;
          dirLight.position.set(-18, 28, -16);
          fillLight.color.setHex(0x5278b8);
          fillLight.intensity = 0.3;
        } else {
          hemiLight.color.setHex(0xe8f4ff);
          hemiLight.groundColor.setHex(0x6c8299);
          hemiLight.intensity = 0.94;
          dirLight.color.setHex(0xfff5e0);
          dirLight.intensity = 1.28;
          dirLight.position.set(18, 34, 16);
          fillLight.color.setHex(0x9ac6ff);
          fillLight.intensity = 0.4;
          // No artificial night glow sprites during crisp daylight
          starHalo.scale.set(0.01, 0.01, 1);
          flagFinialHalo.scale.set(0.01, 0.01, 1);
          lampHalos.forEach((h) => { h.sprite.scale.set(0.01, 0.01, 1); });
          treeWarmLight.intensity = 0;
          cityAmbientLight.intensity = 0;
          starLight.intensity = 0;
        }
        if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
        if (typeof window.__xmasCopyReady !== 'undefined' && window.__xmasCopyReady) {
          updateThemeDependentCopy();
        }
      }
      window.__xmasCopyReady = false;
      applyTheme(isDarkMode);

      themeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        applyTheme(!isDarkMode);
      });

      // =========================================================================
      // 16. ORBIT CAMERA + CINEMATIC CRANE SWEEP + INTERACTION
      // =========================================================================
      const targetCenter = new THREE.Vector3(0, 10.2, 0);
      let camTheta = 0.42;
      let camPhi = 1.18;
      let targetPhi = 1.18;
      let baseFitRadius = getOptimalCamRadius();
      let camRadius = baseFitRadius;
      let targetRadius = baseFitRadius;
      let thetaVel = 0;
      let cinematicActive = false;

      function syncViewportSize() {
        applyShellHeight();
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);

        const newFit = getOptimalCamRadius();
        const zoomRatio = targetRadius / Math.max(1, baseFitRadius);
        baseFitRadius = newFit;
        targetRadius = clamp(baseFitRadius * zoomRatio, 24, 220);
      }

      syncViewportSize();
      camRadius = targetRadius;
      addTrackedListener(window, 'resize', syncViewportSize);
      const onOrient = () => trackTimeout(syncViewportSize, 120);
      addTrackedListener(window, 'orientationchange', onOrient);

      const activePointers = new Map();
      let isDragging = false;
      let lastX = 0, lastY = 0;
      let lastPinchDist = 0;
      let lastTapTime = 0;
      let hintDismissed = false;
      const hintPill = { classList: { add(c) { if (c === 'visible') uiPatch({ showHint: true }); if (c === 'fade-out') uiPatch({ showHint: false }); }, remove(c) { if (c === 'visible') uiPatch({ showHint: false }); } } };

      function dismissHint() {
        if (!hintDismissed) {
          hintDismissed = true;
          hintPill.classList.remove('visible');
          hintPill.classList.add('fade-out');
        }
      }

      const domEl = renderer.domElement;

      addTrackedListener(domEl, 'pointerdown', (e) => {
        if (hasStarted) startMusic();
        dismissHint();
        cinematicActive = false;

        const nowMs = performance.now();
        if (hasStarted && activePointers.size === 0 && (nowMs - lastTapTime) < 320) {
          launchCelebrationEffect();
          trackTimeout(launchCelebrationEffect, 180);
          lastTapTime = 0;
        } else {
          lastTapTime = nowMs;
        }

        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        domEl.setPointerCapture(e.pointerId);
        if (activePointers.size === 1) {
          isDragging = true;
          lastX = e.clientX; lastY = e.clientY;
          thetaVel = 0;
        } else if (activePointers.size === 2) {
          isDragging = false;
          const pts = Array.from(activePointers.values());
          lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        }
      });

      addTrackedListener(domEl, 'pointermove', (e) => {
        if (!activePointers.has(e.pointerId)) return;
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (activePointers.size === 2) {
          const pts = Array.from(activePointers.values());
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (lastPinchDist > 0) {
            targetRadius = clamp(targetRadius * (lastPinchDist / dist), 24, 220);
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
        targetPhi = clamp(targetPhi - dy * 0.0055, 0.34, 1.56);
      });

      function onPointerUp(e) {
        activePointers.delete(e.pointerId);
        if (activePointers.size < 2) lastPinchDist = 0;
        if (activePointers.size === 1) {
          const rem = Array.from(activePointers.values())[0];
          lastX = rem.x; lastY = rem.y;
          isDragging = true;
        } else if (activePointers.size === 0) {
          isDragging = false;
        }
      }
      addTrackedListener(domEl, 'pointerup', onPointerUp);
      addTrackedListener(domEl, 'pointercancel', onPointerUp);

      addTrackedListener(domEl, 'wheel', (e) => {
        e.preventDefault();
        cinematicActive = false;
        if (hasStarted) startMusic();
        dismissHint();
        targetRadius = clamp(targetRadius * (e.deltaY > 0 ? 1.07 : 0.93), 24, 220);
      }, { passive: false });

      // =========================================================================
      // 17. GRAND 5-ACT CINEMATIC CONTROLLER
      // =========================================================================
      const noopBtn = { addEventListener() {}, classList: { add() {}, remove() {}, toggle() {} } };
      const startOverlay = { classList: { add() {}, remove() {} } };
      const startBtn = noopBtn;
      const quietBtn = noopBtn;
      const snowBtn = { addEventListener() {}, classList: { add() {}, remove() {}, toggle(c, v) { if (c === 'playing') uiPatch({ particleMode: v ? snowMode : 0 }); } } };
      const globeBtn = { addEventListener() {}, classList: { add() {}, remove() {}, toggle(c, v) { if (c === 'playing') uiPatch({ globeEnabled: !!v }); } } };
      const fireworkBtn = noopBtn;
      const countdownChip = { textContent: '', classList: { add(c) { if (c === 'visible') uiPatch({ showCountdown: true }); }, remove(c) { if (c === 'visible') uiPatch({ showCountdown: false }); } } };
      const welcomeCountdown = { textContent: '' };
      const introOverlay = { offsetWidth: 0, classList: { add(c) { if (c === 'show') uiPatch({ introState: 'show' }); if (c === 'exit') uiPatch({ introState: 'exit' }); }, remove() { uiPatch({ introState: 'idle' }); } } };
      const brandPill = { classList: { add(c) { if (c === 'visible') uiPatch({ showBrand: true }); }, remove(c) { if (c === 'visible') uiPatch({ showBrand: false }); } } };

      let hasStarted = false;
      let introTimers = [];
      let isBuilding = false;
      let buildTime = 0;
      let starFinaleFired = false;
      let autoFireworkTimer = 0;
      let snowMode = 1;
      let currentXmasLang = 'vi';
      const BUILD_POP_DUR = 0.82;
      const BUILD_DONE_AT = 12.2;
      const BUILD_SPEED_SCALE = 0.74;

      function resetAllVoxelsToHidden() {
        const hideMesh = (mesh, list) => {
          mesh._settledCount = 0;
          mesh._allSettled = false;
          const dummy = new THREE.Object3D();
          for (let i = 0; i < list.length; i++) {
            const v = list[i];
            v._settled = false;
            v._dayColored = false;
            dummy.position.set(v.x, v.y, v.z);
            dummy.scale.set(0.0001, 0.0001, 0.0001);
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
          }
          mesh.instanceMatrix.needsUpdate = true;
        };
        hideMesh(terrainMesh, terrainVoxels);
        hideMesh(solidMesh, solidVoxels);
        hideMesh(glossyMesh, glossyVoxels);
        hideMesh(emissiveMesh, emissiveVoxels);
      }

      function playIntroAndBuild() {
        introTimers.forEach((id) => { clearTimeout(id); activeTimeouts.delete(id); });
        introTimers = [];

        isBuilding = false;
        buildTime = 0;
        starFinaleFired = false;
        finaleCueIdx = 0;
        autoFireworkTimer = 0;
        camShakePower = 0;

        resetAllVoxelsToHidden();
        cabinCarving.visible = false;
        vnFlagMesh.visible = false;
        vnFlagUniforms.uUnfurl.value = 0;
        flagFinialHalo.scale.set(0.01, 0.01, 1);
        santaGroup.scale.set(0.001, 0.001, 0.001);
        penguinGroup.scale.set(0.001, 0.001, 0.001);
        trainCars.forEach((c) => c.mesh.scale.set(0.001, 0.001, 0.001));
        satellites.forEach((s) => s.group.scale.set(0.001, 0.001, 0.001));
        ferrisGroup.scale.set(0.001, 0.001, 0.001);
        for (let i = 0; i < DUST_COUNT; i++) dustPool[i].active = false;
        starLight.intensity = 0;
        starHalo.scale.set(0.01, 0.01, 1);
        treeWarmLight.intensity = 0;
        cityAmbientLight.intensity = 0;
        lampHalos.forEach((h) => { h.sprite.scale.set(0.01, 0.01, 1); });
        if (renderer.shadowMap.enabled) {
          renderer.shadowMap.autoUpdate = true;
          renderer.shadowMap.needsUpdate = true;
        }

        groundRingMat1.opacity = 0;
        groundRingMat2.opacity = 0;
        shockMat1.opacity = 0;
        shockMat2.opacity = 0;
        skyBeamMat.opacity = 0;
        weavingComets.forEach((c) => { c.sprite.visible = false; });

        // Epic cinematic camera start (smooth pull-back to full-island panoramic overview!)
        cinematicActive = true;
        camTheta = -0.85;
        camPhi = 1.24;
        targetPhi = 1.24;
        targetRadius = clamp(baseFitRadius * 0.65, 24, 220);

        brandPill.classList.remove('visible');
        hintPill.classList.remove('visible', 'fade-out');
        hintDismissed = false;

        introOverlay.classList.remove('show', 'exit');
        void introOverlay.offsetWidth;

        introTimers.push(trackTimeout(() => { introOverlay.classList.add('show'); }, 80));

        introTimers.push(trackTimeout(() => {
          introOverlay.classList.add('exit');
          isBuilding = true;
          if (isDarkMode) {
            triggerFlash(0.55);
            spawnFireworkBurst(0, 8.6, 0, 0, false);
          } else {
            spawnDaytimePrismBurst(0, 8.6, 0);
            releaseDaytimeDoves();
          }
        }, 2150));

        introTimers.push(trackTimeout(() => {
          brandPill.classList.add('visible');
          countdownChip.classList.add('visible');
        }, 2700));

        introTimers.push(trackTimeout(() => {
          if (!hintDismissed) hintPill.classList.add('visible');
        }, 9500));

        introTimers.push(trackTimeout(() => { dismissHint(); }, 16800));
      }

      function triggerStart(withMusic) {
        if (hasStarted) return;
        hasStarted = true;
        startOverlay.classList.add('hidden');
        if (withMusic) {
          userMuted = false;
          startMusic();
        } else {
          userMuted = true;
        }
        playIntroAndBuild();
      }

      startBtn.addEventListener('click', (e) => { e.stopPropagation(); triggerStart(true); });
      if (quietBtn) quietBtn.addEventListener('click', (e) => { e.stopPropagation(); triggerStart(false); });

      if (snowBtn) {
        snowBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          snowMode = (snowMode + 1) % 3;
          snowBtn.classList.toggle('playing', snowMode > 0);
          snowMesh.visible = snowMode > 0;
        });
      }

      if (globeBtn) {
        globeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          globeEnabled = !globeEnabled;
          globeBtn.classList.toggle('playing', globeEnabled);
          if (globeEnabled) {
            globeGroup.visible = true;
            // Swirl snow burst on globe activation
            for (let i = 0; i < 24; i++) {
              spawnStardust({ x: (Math.random() - 0.5) * 16, y: 4 + Math.random() * 14, z: (Math.random() - 0.5) * 16 }, 1.2, 1.3);
            }
            targetRadius = clamp(Math.max(targetRadius, baseFitRadius * 1.28), 24, 220);
          }
        });
      }

      if (fireworkBtn) {
        fireworkBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          launchCelebrationEffect();
          trackTimeout(launchCelebrationEffect, 240);
          if (isDarkMode) trackTimeout(launchCelebrationEffect, 500);
        });
      }

      if (false) window.addEventListener('keydown', (e) => {
        if (!hasStarted && (e.key === 'Enter' || e.code === 'Space' || e.key === ' ')) {
          e.preventDefault();
          triggerStart(true);
        }
      });

      if (false) document.body.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!hasStarted) {
          hasStarted = true;
          startOverlay.classList.add('hidden');
          // Do not auto-start music from Replay before user clicks Explore or Audio
          userMuted = true;
        }
        playIntroAndBuild();
      });

      const animDummy = new THREE.Object3D();
      const tempCol = new THREE.Color();

      function updateInstancedBuild(mesh, list, elapsed, time, isEmissive, beat) {
        // Early return for non-emissive meshes once every block has settled
        if (!isEmissive && mesh._allSettled) return;

        let matrixDirty = false;
        let colorDirty = false;

        for (let i = 0; i < list.length; i++) {
          const v = list[i];
          const localT = (elapsed - v.delay) / BUILD_POP_DUR;

          if (localT <= 0) continue;

          if (!v._settled) {
            const clamped = Math.min(1, localT);
            const pop = clamped >= 1 ? 1 : easeOutBack(clamped);
            const inv = clamped >= 1 ? 0 : (1 - easeOutCubic(clamped));

            if (clamped >= 1) {
              animDummy.position.set(v.x, v.y, v.z);
              animDummy.rotation.set(0, 0, 0);
              animDummy.scale.set(v.sx, v.sy, v.sz);
              v._settled = true;
              mesh._settledCount = (mesh._settledCount || 0) + 1;
              if (mesh._settledCount >= list.length) {
                mesh._allSettled = true;
              }
            } else {
              const swirl = inv * v.swirlRad;
              const cA = Math.cos(swirl), sA = Math.sin(swirl);
              const rExpand = 1 + inv * v.radialFly;
              const arcLift = Math.sin(clamped * Math.PI) * 1.45;
              const px = (v.x * cA - v.z * sA) * rExpand;
              const pz = (v.x * sA + v.z * cA) * rExpand;
              const py = v.y + inv * v.flyY + arcLift;

              animDummy.position.set(px, py, pz);
              animDummy.rotation.set(inv * 0.9, inv * v.spin * Math.PI, inv * 0.6);
              animDummy.scale.set(v.sx * pop, v.sy * pop, v.sz * pop);
            }
            animDummy.updateMatrix();
            mesh.setMatrixAt(i, animDummy.matrix);
            matrixDirty = true;
          }

          if (isEmissive && localT >= 1.0) {
            if (!isDarkMode) {
              // Upload static daytime unlit glass/bulb colors ONCE per day switch
              if (!v._dayColored) {
                if (v.isStar) {
                  tempCol.copy(v.baseColor).multiplyScalar(0.94);
                } else if (v.isWindow) {
                  tempCol.setHex(0xb8d4ea);
                } else {
                  tempCol.copy(v.baseColor).multiplyScalar(0.68);
                }
                mesh.setColorAt(i, tempCol);
                v._dayColored = true;
                colorDirty = true;
              }
            } else {
              v._dayColored = false;
              if (v.isGarland) {
                const wave = 0.6 + 0.45 * Math.sin(time * 5.2 - v.y * 0.95);
                const boost = (0.78 + 0.58 * wave) + beat * 0.28;
                tempCol.copy(v.baseColor).multiplyScalar(boost);
                mesh.setColorAt(i, tempCol);
                colorDirty = true;
              } else if (v.twinkle) {
                const tw = 0.55 + 0.45 * Math.sin(time * v.twinkleSpeed + v.twinklePhase);
                const boost = (0.65 + 0.62 * tw) + beat * 0.22;
                tempCol.copy(v.baseColor).multiplyScalar(boost);
                mesh.setColorAt(i, tempCol);
                colorDirty = true;
              } else if (v.isStar) {
                const pulse = 0.96 + 0.18 * Math.sin(time * 4.5) + beat * 0.24;
                tempCol.copy(v.baseColor).multiplyScalar(pulse);
                mesh.setColorAt(i, tempCol);
                colorDirty = true;
              } else if (v.isWindow) {
                const flick = 0.92 + 0.08 * Math.sin(time * 5.2 + v.x);
                tempCol.copy(v.baseColor).multiplyScalar(flick * 1.18);
                mesh.setColorAt(i, tempCol);
                colorDirty = true;
              }
            }
          }
        }

        if (matrixDirty) mesh.instanceMatrix.needsUpdate = true;
        if (colorDirty && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }

      // =========================================================================
      // 18. MAIN 60FPS ANIMATION LOOP
      // =========================================================================
      let lastTime = performance.now();
      let dustEmitAccum = 0;
      let starTwinkleAccum = 0;
      let shadowFrameCounter = 0;
      const worldSleighPos = new THREE.Vector3();
      const locoWorldPos = new THREE.Vector3();

      let pagePaused = document.hidden;
      const onVisibilityChange = () => {
        pagePaused = document.hidden;
        if (!pagePaused) lastTime = performance.now();
      };
      addTrackedListener(document, 'visibilitychange', onVisibilityChange);

      function animate(now) {
        if (disposed) return;
        rafId = requestAnimationFrame(animate);
        if (pagePaused) return;

        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        const time = now * 0.001;
        const beat = getMusicBeatPulse(time);

        if (isBuilding) buildTime += dt * (buildTime < BUILD_DONE_AT ? BUILD_SPEED_SCALE : 1.0);

        // 0. 3D Aurora & Vietnamese Flag Uniforms
        auroraUniforms.uTime.value = time;
        const auroraBoost = (buildTime > 7.8 && buildTime < 12.2) ? 0.45 : 0;
        auroraUniforms.uIntensity.value = 0.72 + beat * 0.28 + auroraBoost;
        vnFlagUniforms.uTime.value = time;
        vnFlagUniforms.uBright.value = isDarkMode ? 0.86 : 1.0;

        // 1. Pre-Start Magic Crystal Core
        if (!isBuilding) {
          magicCoreGroup.visible = true;
          const cp = 1 + Math.sin(time * 2.5) * 0.09 + beat * 0.08;
          magicCoreGroup.position.y = 8.6 + Math.sin(time * 1.6) * 0.6;
          magicCoreGroup.scale.setScalar(cp);
          coreCrystal.rotation.y = time * 0.85;
          coreCrystal.rotation.x = Math.sin(time * 0.5) * 0.25;
          coreHeart.rotation.y = -time * 1.3;
          coreRing1.rotation.z = time * 0.95;
          coreRing2.rotation.z = -time * 0.72;
        } else if (buildTime < 0.75) {
          const dissolve = 1 - easeOutCubic(buildTime / 0.75);
          magicCoreGroup.visible = true;
          magicCoreGroup.scale.setScalar(Math.max(0.001, dissolve * 1.8));
          coreCrystal.rotation.y += dt * 10;
        } else {
          magicCoreGroup.visible = false;
        }

        // 2. Camera Choreography + Wider Panoramic Zoom-Out
        if (cinematicActive && isBuilding) {
          const p = clamp(buildTime / 11.4, 0, 1);
          const ep = easeInOutCubic(p);
          camTheta = -0.85 + ep * 2.1;
          // Gently pull up & out from 0.65 -> 1.22 so full island + outer satellites sit comfortably inside viewport
          targetPhi = 1.24 - Math.sin(p * Math.PI) * 0.14 - ep * 0.20;
          targetRadius = clamp(baseFitRadius * (0.65 + 0.57 * ep), 24, 220);
          if (p >= 1) cinematicActive = false;
        } else if (!isDragging) {
          camTheta += 0.13 * dt + thetaVel;
          thetaVel *= Math.pow(0.04, dt);
        }

        camPhi += (targetPhi - camPhi) * Math.min(1, dt * 6.0);
        camRadius += (targetRadius - camRadius) * Math.min(1, dt * 5.2);

        let shakeX = 0, shakeY = 0;
        if (camShakePower > 0.005) {
          shakeX = (Math.random() - 0.5) * camShakePower;
          shakeY = (Math.random() - 0.5) * camShakePower;
          camShakePower *= Math.pow(0.03, dt);
        }

        camera.position.set(
          targetCenter.x + camRadius * Math.sin(camPhi) * Math.sin(camTheta) + shakeX,
          targetCenter.y + camRadius * Math.cos(camPhi) + shakeY,
          targetCenter.z + camRadius * Math.sin(camPhi) * Math.cos(camTheta)
        );
        camera.lookAt(targetCenter);
        skyBackdropGroup.position.copy(camera.position);

        // 3. 5-Act Assembly + Weaving Comets + Sky Beam + Finale
        if (isBuilding) {
          // Ground magic rings
          if (buildTime < 3.8) {
            const rf = buildTime / 3.8;
            const ringScale = 0.2 + easeOutCubic(Math.min(1, buildTime / 1.4)) * 0.92;
            groundRing1.scale.setScalar(ringScale);
            groundRing2.scale.setScalar(ringScale * 1.08);
            groundRing1.rotation.z = time * 0.75;
            groundRing2.rotation.z = -time * 0.55;
            const fade = rf < 0.65 ? Math.min(1, buildTime / 0.45) : Math.max(0, 1 - (rf - 0.65) / 0.35);
            groundRingMat1.opacity = fade * (isDarkMode ? 0.75 : 0.48);
            groundRingMat2.opacity = fade * (isDarkMode ? 0.55 : 0.35);
          } else {
            groundRingMat1.opacity = 0;
            groundRingMat2.opacity = 0;
          }

          // Celestial Sky Pillar (opening burst + star ignition burst)
          let beamOp = 0;
          if (buildTime < 1.8) {
            beamOp = Math.sin((buildTime / 1.8) * Math.PI) * 0.42;
            skyBeam.scale.set(0.7 + buildTime * 0.5, 1, 0.7 + buildTime * 0.5);
          } else if (buildTime >= 7.82 && buildTime <= 10.2) {
            const bf = (buildTime - 7.82) / 2.38;
            beamOp = Math.sin(bf * Math.PI) * (isDarkMode ? 0.58 : 0.35);
            skyBeam.scale.set(0.55 + bf * 1.45, 1, 0.55 + bf * 1.45);
          }
          skyBeamMat.opacity = beamOp;

          // 3 Orbiting Magic Comets weaving the taller tree (2.5s -> 7.88s)
          if (buildTime >= 2.5 && buildTime <= 7.88) {
            const cf = (buildTime - 2.5) / 5.38;
            const cy = 2.0 + cf * 22.4;
            const cr = (8.4 * (1 - cf * 0.86)) + 1.0;
            for (let k = 0; k < weavingComets.length; k++) {
              const cm = weavingComets[k];
              cm.sprite.visible = true;
              const ang = buildTime * 3.6 + cm.phase;
              const cx = Math.cos(ang) * cr;
              const cz = Math.sin(ang) * cr;
              cm.sprite.position.set(cx, cy, cz);
              const sc = 2.4 + Math.sin(time * 12 + k) * 0.5;
              cm.sprite.scale.set(sc, sc, 1);
              cm.emitAccum += dt;
              if (cm.emitAccum >= 0.035) {
                cm.emitAccum = 0;
                spawnStardust(cm.sprite.position, 0.45, 0.95);
              }
            }
          } else {
            weavingComets.forEach((c) => { c.sprite.visible = false; });
          }

          updateInstancedBuild(terrainMesh, terrainVoxels, buildTime, time, false, beat);
          updateInstancedBuild(solidMesh, solidVoxels, buildTime, time, false, beat);
          updateInstancedBuild(glossyMesh, glossyVoxels, buildTime, time, false, beat);
          updateInstancedBuild(emissiveMesh, emissiveVoxels, buildTime, time, true, beat);

          // Throttle shadow-map re-renders to every 4th frame after assembly completes
          if (renderer.shadowMap.enabled && buildTime > BUILD_DONE_AT + 1.0) {
            renderer.shadowMap.autoUpdate = false;
            shadowFrameCounter++;
            if (shadowFrameCounter % 4 === 0) {
              renderer.shadowMap.needsUpdate = true;
            }
          }

          const starIgnite = clamp((buildTime - 7.55) / 0.8, 0, 1);
          const lightsIgnite = clamp((buildTime - 5.2) / 1.6, 0, 1);
          const cabinIgnite = clamp((buildTime - 2.35) / 0.6, 0, 1);
          cabinCarving.visible = buildTime >= 3.35;

          // Synchronized Ceremonial Vietnamese Flag hoist & unfurl (6.45s -> 8.15s)
          if (buildTime >= 6.45) {
            const fp = clamp((buildTime - 6.45) / 1.7, 0, 1);
            const efp = easeOutCubic(fp);
            const uf = Math.min(1.04, easeOutBack(fp));
            vnFlagMesh.visible = true;
            vnFlagMesh.position.y = 22.8 + efp * 3.35;
            vnFlagUniforms.uUnfurl.value = uf;
          } else {
            vnFlagMesh.visible = false;
            vnFlagUniforms.uUnfurl.value = 0;
          }

          // GRAND STAR IGNITION BURST (Night: Opening salvo | Day: Snow-Blossom Prism & White Doves)
          if (!starFinaleFired && buildTime >= 7.86) {
            starFinaleFired = true;
            if (isDarkMode) {
              triggerFlash(0.75);
              camShakePower = 0.55;
              spawnFireworkBurst(0, 25.0, 0, 0, true);
            } else {
              spawnDaytimePrismBurst(0, 24.8, 0);
              trackTimeout(() => spawnDaytimePrismBurst(-11.5, 22.8, -6.5), 260);
              trackTimeout(() => spawnDaytimePrismBurst(11.5, 23.2, 6.0), 520);
              releaseDaytimeDoves();
            }
          }

          // Double Expanding Shockwave Rings
          if (buildTime >= 7.84 && buildTime <= 9.5) {
            const sf = (buildTime - 7.84) / 1.66;
            const s1 = 1 + easeOutCubic(sf) * 24;
            const s2 = 1 + easeOutCubic(Math.max(0, sf - 0.08)) * 20;
            starShock1.scale.setScalar(s1);
            starShock2.scale.setScalar(s2);
            shockMat1.opacity = (1 - sf) * (isDarkMode ? 0.88 : 0.58);
            shockMat2.opacity = (1 - sf) * (isDarkMode ? 0.62 : 0.38);
          } else {
            shockMat1.opacity = 0;
            shockMat2.opacity = 0;
          }

          if (isDarkMode) {
            const starFlash = starIgnite > 0 && starIgnite < 1 ? Math.sin(starIgnite * Math.PI) * 3.5 : 0;
            starLight.intensity = (3.1 * easeOutCubic(starIgnite) + starFlash) * (0.9 + 0.1 * Math.sin(time * 4.5) + beat * 0.28);
            const haloSc = easeOutBack(starIgnite) * (9.6 + beat * 2.2);
            starHalo.scale.set(Math.max(0.01, haloSc), Math.max(0.01, haloSc), 1);

            const finialP = clamp((buildTime - 6.65) / 0.6, 0, 1);
            const finialSc = easeOutBack(finialP) * (4.2 + beat * 0.9);
            flagFinialHalo.scale.set(Math.max(0.01, finialSc), Math.max(0.01, finialSc), 1);

            treeWarmLight.intensity = 2.2 * easeOutCubic(lightsIgnite) * (1 + beat * 0.25);
            cityAmbientLight.intensity = 2.2 * easeOutCubic(cabinIgnite) * (0.94 + 0.06 * Math.sin(time * 4.2));

            for (let i = 0; i < lampHalos.length; i++) {
              const h = lampHalos[i];
              const hp = clamp((buildTime - h.delay) / 0.5, 0, 1);
              const hs = easeOutBack(hp) * 2.8;
              h.sprite.scale.set(Math.max(0.01, hs), Math.max(0.01, hs), 1);
            }
          } else {
            starLight.intensity = 0;
            starHalo.scale.set(0.01, 0.01, 1);
            flagFinialHalo.scale.set(0.01, 0.01, 1);
            treeWarmLight.intensity = 0;
            cityAmbientLight.intensity = 0;
            for (let i = 0; i < lampHalos.length; i++) {
              lampHalos[i].sprite.scale.set(0.01, 0.01, 1);
            }
          }

          // Rotating Giant Voxel Ferris Wheel pop-in & spin
          if (buildTime >= 5.2) {
            const fwPop = easeOutBack(clamp((buildTime - 5.2) / 1.1, 0, 1));
            ferrisGroup.scale.setScalar(Math.max(0.001, fwPop));
            ferrisWheelRot.rotation.z = time * 0.24;
            for (let g = 0; g < ferrisGondolas.length; g++) {
              ferrisGondolas[g].rotation.z = -ferrisWheelRot.rotation.z;
            }
            for (let b = 0; b < ferrisRimBulbs.length; b++) {
              ferrisRimBulbs[b].mesh.visible = isDarkMode;
            }
          }

          // Floating Satellite Mini-Islands pop-in & gentle orbit
          if (buildTime >= 6.4) {
            const satPop = easeOutBack(clamp((buildTime - 6.4) / 1.1, 0, 1));
            for (let i = 0; i < satellites.length; i++) {
              const s = satellites[i];
              const a = s.ang + time * s.spd;
              s.group.position.set(
                Math.cos(a) * s.r,
                s.y + Math.sin(time * 1.3 + i * 2.1) * 0.85,
                Math.sin(a) * s.r
              );
              s.group.scale.setScalar(Math.max(0.001, satPop));
              s.group.rotation.y = -a;
              s.crystal.rotation.y = time * 1.6 + i;
            }
          }

          // Polar Express Voxel Train chugging along R = 6.9
          if (buildTime >= 6.8) {
            const trainPop = easeOutBack(clamp((buildTime - 6.8) / 0.9, 0, 1));
            const baseArc = (buildTime - 6.8) * 0.48;
            for (let c = 0; c < trainCars.length; c++) {
              const car = trainCars[c];
              const a = baseArc + car.arcOffset;
              const tx = Math.cos(a) * R_TRACK;
              const tz = Math.sin(a) * R_TRACK;
              const nextA = a + 0.08;
              car.mesh.position.set(tx, 0.72 + Math.abs(Math.sin(time * 14 + c)) * 0.04, tz);
              car.mesh.lookAt(Math.cos(nextA) * R_TRACK, 0.72, Math.sin(nextA) * R_TRACK);
              car.mesh.scale.setScalar(Math.max(0.001, trainPop * 0.95));
            }
            // Headlight glow sprite handles night beam; chugging steam stays active

            trainSteamAccum += dt;
            if (trainSteamAccum >= 0.12 && trainPop > 0.7) {
              trainSteamAccum = 0;
              trainCars[0].mesh.getWorldPosition(locoWorldPos);
              const st = trainSteams[trainSteamCursor];
              trainSteamCursor = (trainSteamCursor + 1) % TRAIN_STEAM_COUNT;
              st.active = true;
              st.life = 0;
              st.maxLife = 1.15;
              st.x = locoWorldPos.x;
              st.y = locoWorldPos.y + 1.65;
              st.z = locoWorldPos.z;
              st.vx = (Math.random() - 0.5) * 0.4;
              st.vz = (Math.random() - 0.5) * 0.4;
            }
          }

          // Skating Voxel Penguin on Frozen Pond (1.6, 0.55, 10.15)
          if (buildTime >= 4.2) {
            const penPop = easeOutBack(clamp((buildTime - 4.2) / 0.7, 0, 1));
            const pt = time * 1.15;
            const px = 1.6 + Math.sin(pt) * 1.05;
            const pz = 10.15 + Math.sin(pt * 2.0) * 0.68;
            const nx = 1.6 + Math.sin(pt + 0.06) * 1.05;
            const nz = 10.15 + Math.sin((pt + 0.06) * 2.0) * 0.68;
            penguinGroup.position.set(px, 0.55 + Math.abs(Math.sin(time * 7)) * 0.05, pz);
            penguinGroup.lookAt(nx, 0.55, nz);
            penguinGroup.rotation.z = Math.cos(pt) * 0.16;
            penguinGroup.scale.setScalar(Math.max(0.001, penPop * 0.92));
          }

          // Grand 10-Second Night-Mode Fireworks Finale (BUILD_DONE_AT -> BUILD_DONE_AT + 10.0s)
          if (!isDarkMode && buildTime >= BUILD_DONE_AT + 0.5 && finaleCueIdx < FINALE_CUES.length) {
            finaleCueIdx = FINALE_CUES.length;
          } else if (isDarkMode && buildTime >= BUILD_DONE_AT && finaleCueIdx < FINALE_CUES.length) {
            while (finaleCueIdx < FINALE_CUES.length && buildTime >= BUILD_DONE_AT + FINALE_CUES[finaleCueIdx].t) {
              const cue = FINALE_CUES[finaleCueIdx++];
              spawnFireworkBurst(cue.x, cue.y, cue.z, cue.pal, cue.willow);
              if (cue.t < 0.1 || cue.t > 9.0) triggerFlash(0.45);
            }
          }

          // Transition smoothly back to subtle ambient celebration after finale
          if (buildTime > (isDarkMode ? BUILD_DONE_AT + 10.6 : BUILD_DONE_AT + 0.5)) {
            autoFireworkTimer += dt;
            if (autoFireworkTimer >= (isDarkMode ? 6.4 : 9.0)) {
              autoFireworkTimer = 0;
              launchCelebrationEffect();
            }
          }
        }

        // Update Train Steam Puffs
        for (let i = 0; i < TRAIN_STEAM_COUNT; i++) {
          const st = trainSteams[i];
          if (!st.active) { st.mesh.visible = false; continue; }
          st.life += dt;
          if (st.life >= st.maxLife) {
            st.active = false;
            st.mesh.visible = false;
          } else {
            const f = st.life / st.maxLife;
            st.x += st.vx * dt;
            st.y += 1.65 * dt;
            st.z += st.vz * dt;
            st.mesh.visible = true;
            st.mesh.position.set(st.x, st.y, st.z);
            const sc = Math.sin(f * Math.PI) * 0.38 + 0.04;
            st.mesh.scale.set(sc, sc, sc);
            st.mesh.rotation.y += dt * 1.5;
          }
        }

        // 4. Crystal Snow Globe Dome Smooth Transition
        const targetGlobe = globeEnabled ? 1 : 0;
        globeAnim += (targetGlobe - globeAnim) * Math.min(1, dt * 5.0);
        if (globeAnim > 0.008) {
          globeGroup.visible = true;
          const sc = 0.85 + 0.15 * easeOutCubic(globeAnim);
          globeGroup.scale.setScalar(sc);
          globeGlassMat.uniforms.uOpacity.value = globeAnim;
        } else {
          globeGroup.visible = false;
        }

        // 5. Update 3D Voxel Fireworks
        let fwDirty = false;
        for (let i = 0; i < FW_COUNT; i++) {
          const p = fwPool[i];
          if (!p.active) continue;
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.active = false;
            fwDummy.scale.set(0.0001, 0.0001, 0.0001);
          } else {
            const drag = Math.pow(p.drag, dt);
            p.vx *= drag; p.vz *= drag;
            p.vy = p.vy * drag - p.gravity * dt;
            p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
            const frac = 1 - p.life / p.maxLife;
            const flicker = 0.72 + 0.28 * Math.sin(p.life * 30 + i);
            const s = p.size * frac * flicker;
            fwDummy.position.set(p.x, p.y, p.z);
            fwDummy.rotation.set(p.life * 4, p.life * 5, 0);
            fwDummy.scale.set(s, s, s);
          }
          fwDummy.updateMatrix();
          fwMesh.setMatrixAt(i, fwDummy.matrix);
          fwDirty = true;
        }
        if (fwDirty) fwMesh.instanceMatrix.needsUpdate = true;

        // 5B. Update Soaring Daytime White Doves
        for (let i = 0; i < DOVE_COUNT; i++) {
          const d = doveList[i];
          if (!d.active) continue;
          d.life += dt;
          if (d.life >= d.maxLife) {
            d.active = false;
            d.group.visible = false;
            continue;
          }
          const frac = d.life / d.maxLife;
          d.ang += d.spd * dt;
          d.r += 2.2 * dt;
          d.y += 2.4 * dt;
          const dx = Math.cos(d.ang) * d.r;
          const dz = Math.sin(d.ang) * d.r;
          const nx = Math.cos(d.ang + 0.08) * (d.r + 0.16);
          const nz = Math.sin(d.ang + 0.08) * (d.r + 0.16);
          d.group.position.set(dx, d.y + Math.sin(time * 3 + d.phase) * 0.4, dz);
          d.group.lookAt(nx, d.y + 0.2, nz);
          const flap = Math.sin(time * 16 + d.phase) * 0.65;
          d.wingL.rotation.z = flap;
          d.wingR.rotation.z = -flap;
          const sc = frac < 0.15 ? frac / 0.15 : (frac > 0.8 ? (1 - frac) / 0.2 : 1);
          d.group.scale.setScalar(Math.max(0.01, sc * 1.15));
        }

        // 6. Floating Wish Lanterns (visible in Night Mode after build)
        const showLanterns = isDarkMode && isBuilding && buildTime > 7.5;
        lanternMesh.visible = showLanterns;
        if (showLanterns) {
          const lFade = clamp((buildTime - 7.5) / 2.2, 0, 1);
          for (let i = 0; i < LANTERN_COUNT; i++) {
            const l = lanterns[i];
            l.y += l.vy * dt;
            if (l.y > 30) l.y = 2;
            const a = l.ang + time * 0.04;
            const lx = Math.cos(a) * l.rad + Math.sin(time * 0.9 + l.phase) * l.sway;
            const lz = Math.sin(a) * l.rad + Math.cos(time * 0.8 + l.phase) * l.sway;
            const yFade = Math.sin(clamp((l.y - 2) / 28, 0, 1) * Math.PI);
            const distToCam = Math.hypot(lx - camera.position.x, l.y - camera.position.y, lz - camera.position.z);
            const nearClip = clamp((distToCam - 22) / 14, 0.001, 1.0);
            const sc = (0.26 + beat * 0.04) * lFade * yFade * nearClip;
            animDummy.position.set(lx, l.y, lz);
            animDummy.rotation.set(0, time * 0.5 + l.phase, 0);
            animDummy.scale.set(sc * 0.85, sc * 1.18, sc * 0.85);
            animDummy.updateMatrix();
            lanternMesh.setMatrixAt(i, animDummy.matrix);
          }
          lanternMesh.instanceMatrix.needsUpdate = true;
        }

        // 7. Rising Chimney Smoke
        const smokeActive = isBuilding && buildTime > 3.0;
        for (let i = 0; i < SMOKE_COUNT; i++) {
          const p = smokePuffs[i];
          if (!smokeActive) { p.mesh.visible = false; continue; }
          p.age += dt;
          if (p.age >= p.maxAge) p.age -= p.maxAge;
          const f = p.age / p.maxAge;
          p.mesh.visible = true;
          p.mesh.position.set(
            10.0 + p.driftX * f * 3.2 + Math.sin(time * 1.5 + i) * 0.18,
            7.6 + f * 4.4,
            -7.0 + p.driftZ * f * 3.2
          );
          const sc = Math.sin(f * Math.PI) * 0.48 + 0.05;
          p.mesh.scale.set(sc, sc, sc);
          p.mesh.rotation.y += p.rotSpd * dt;
        }

        // 8. Flying Santa Sleigh & 3 Galloping Reindeer
        if (isBuilding && buildTime >= 7.7) {
          const santaIntro = clamp((buildTime - 7.7) / 1.25, 0, 1);
          const sScale = 0.76 * easeOutBack(santaIntro);
          santaGroup.scale.set(sScale, sScale, sScale);

          const orbitT = (buildTime - 7.7) * 0.44;
          const orbitR = 28.5 + Math.sin(orbitT * 2.0) * 1.6;
          const ox = Math.cos(orbitT) * orbitR;
          const oz = Math.sin(orbitT) * orbitR;
          const oy = 31.4 + Math.sin(orbitT * 2.0) * 1.8;

          const nextT = orbitT + 0.05;
          const nextR = 28.5 + Math.sin(nextT * 2.0) * 1.6;
          santaGroup.position.set(ox, oy, oz);
          santaGroup.lookAt(Math.cos(nextT) * nextR, 31.4 + Math.sin(nextT * 2.0) * 1.8, Math.sin(nextT) * nextR);

          santaArm.rotation.z = -0.35 + Math.sin(time * 6.5) * 0.45;
          for (let d = 0; d < reindeerList.length; d++) {
            const deer = reindeerList[d];
            const gPhase = time * 10.0 - deer.phase;
            deer.group.position.y = deer.baseY + Math.sin(gPhase) * 0.26;
            const swing = Math.sin(gPhase) * 0.62;
            deer.legs[0].rotation.x = swing;
            deer.legs[1].rotation.x = swing * 0.85;
            deer.legs[2].rotation.x = -swing;
            deer.legs[3].rotation.x = -swing * 0.85;
          }

          dustEmitAccum += dt;
          if (dustEmitAccum >= 0.038) {
            dustEmitAccum = 0;
            sleighGroup.getWorldPosition(worldSleighPos);
            spawnStardust(worldSleighPos, 1.1, 1.0);
          }
        }

        // Update Stardust Particles
        let dustDirty = false;
        for (let i = 0; i < DUST_COUNT; i++) {
          const p = dustPool[i];
          if (!p.active) continue;
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.active = false;
            dustDummy.scale.set(0.0001, 0.0001, 0.0001);
          } else {
            p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
            const f = 1 - p.life / p.maxLife;
            const s = p.size * f;
            dustDummy.position.set(p.x, p.y, p.z);
            dustDummy.rotation.set(p.life * 2, p.life * 3, 0);
            dustDummy.scale.set(s, s, s);
          }
          dustDummy.updateMatrix();
          dustMesh.setMatrixAt(i, dustDummy.matrix);
          dustDirty = true;
        }
        if (dustDirty) dustMesh.instanceMatrix.needsUpdate = true;

        // 9. Falling 3D Voxel Snow
        if (snowMode > 0) {
          const speedMult = snowMode === 2 ? 2.15 : 1.0;
          const sizeMult = snowMode === 2 ? 1.32 : 1.0;
          const wind = Math.sin(time * 0.45) * (snowMode === 2 ? 1.95 : 0.5);
          for (let i = 0; i < SNOW_COUNT; i++) {
            const s = snowFlakes[i];
            s.y -= s.vy * speedMult * dt;
            s.x += wind * dt;
            if (s.y < -6) {
              s.y = 36;
              s.x = randRange(-34, 34);
              s.z = randRange(-34, 34);
            }
            if (s.x > 34) s.x -= 68;
            if (s.x < -34) s.x += 68;

            const sx = s.x + Math.sin(time * s.swaySpd + s.phase) * s.swayR;
            const sz = s.z + Math.cos(time * s.swaySpd * 0.8 + s.phase) * s.swayR * 0.6;
            const distToCam = Math.hypot(sx - camera.position.x, s.y - camera.position.y, sz - camera.position.z);
            const nearClip = clamp((distToCam - 10) / 8, 0.001, 1.0);
            const finalSize = s.size * sizeMult * nearClip;

            animDummy.position.set(sx, s.y, sz);
            animDummy.rotation.set(time * 0.6 + s.phase, time * 0.5, 0);
            animDummy.scale.set(finalSize, finalSize, finalSize);
            animDummy.updateMatrix();
            snowMesh.setMatrixAt(i, animDummy.matrix);
          }
          snowMesh.instanceMatrix.needsUpdate = true;
        }

        // 10. Sky Props & Night Shooting Stars
        if (!isDarkMode) {
          voxelSun.rotation.y += 0.08 * dt;
          for (let c = 0; c < voxelClouds.length; c++) {
            const cl = voxelClouds[c];
            cl.ang += cl.speed * dt;
            const cy = cl.baseY + Math.sin(time * 0.3 + cl.phase) * 2.2;
            cl.group.position.set(Math.cos(cl.ang) * cl.rad, cy, Math.sin(cl.ang) * cl.rad);
            cl.group.lookAt(0, cy, 0);
          }
        } else {
          // Throttle sky star twinkle updates to ~20 FPS
          starTwinkleAccum += dt;
          if (starTwinkleAccum >= 0.05) {
            starTwinkleAccum = 0;
            for (let i = 0; i < SKY_STAR_COUNT; i++) {
              const st = skyStars[i];
              const tw = 0.55 + 0.45 * Math.sin(time * st.speed + st.phase);
              const sc = st.size * tw;
              starDummy.position.set(st.x, st.y, st.z);
              starDummy.scale.set(sc, sc, sc);
              starDummy.updateMatrix();
              skyStarMesh.setMatrixAt(i, starDummy.matrix);
            }
            skyStarMesh.instanceMatrix.needsUpdate = true;
          }
          voxelMoon.rotation.y = moonBaseYaw + Math.sin(time * 0.15) * 0.08;

          for (let s = 0; s < shootingStars.length; s++) {
            const ss = shootingStars[s];
            if (!ss.active) {
              ss.cooldown -= dt;
              if (ss.cooldown <= 0) {
                ss.active = true;
                ss.life = 0;
                ss.maxLife = 0.85 + Math.random() * 0.45;
                const ang = Math.random() * Math.PI * 2;
                const rad = 315;
                ss.mesh.position.set(Math.cos(ang) * rad, -35 + Math.random() * 75, Math.sin(ang) * rad);
                ss.vx = -Math.sin(ang) * 195 + (Math.random() - 0.5) * 55;
                ss.vy = -75 - Math.random() * 40;
                ss.vz = Math.cos(ang) * 195 + (Math.random() - 0.5) * 55;
                ss.mesh.lookAt(ss.mesh.position.x + ss.vx, ss.mesh.position.y + ss.vy, ss.mesh.position.z + ss.vz);
              }
            } else {
              ss.life += dt;
              if (ss.life >= ss.maxLife) {
                ss.active = false;
                ss.mat.opacity = 0;
                ss.cooldown = 3.5 + Math.random() * 6.0;
              } else {
                ss.mesh.position.x += ss.vx * dt;
                ss.mesh.position.y += ss.vy * dt;
                ss.mesh.position.z += ss.vz * dt;
                ss.mat.opacity = Math.sin((ss.life / ss.maxLife) * Math.PI) * 0.92;
              }
            }
          }
        }

        renderer.render(scene, camera);
      }

      // =========================================================================
      // 19. I18N & COUNTDOWN (SYNCED WITH TOMORROW-SHELL.JS)
      // =========================================================================
      const XMAS_I18N = {
        vi: {
          brand: 'Giáng sinh',
          eyebrow: '✦ TOMORROW Winter',
          welcomeTitle: 'Giáng Sinh An Lành',
          startBtn: 'Khám phá',
          quietBtn: 'Ngắm lặng lẽ',
          introKicker: 'THÀNH PHỐ MÙA ĐÔNG',
          introSub: 'Mùa Đông Không Lạnh',
          audioTitle: 'Bật / Tắt nhạc Last Christmas',
          fireworkTitle: 'Bắn pháo hoa Giáng sinh',
          dayMagicTitle: 'Tung hoa tuyết & thả chim bồ câu',
          globeTitle: 'Bật / Tắt Quả cầu tuyết pha lê 3D',
          snowTitle: 'Đổi hiệu ứng tuyết rơi',
          replayTitle: 'Phát lại lắp ráp 3D',
          themeTitle: 'Đổi giao diện Ngày / Đêm',
          hint: 'Kéo xoay · Nhấp đúp bắn pháo hoa',
          hintDay: 'Kéo xoay · Nhấp đúp tung hoa tuyết',
          cdToday: '🎄 Chúc Giáng sinh an lành!',
          cdPrefix: '🎄 Còn',
          cdDay: 'ngày'
        },
        en: {
          brand: 'Christmas',
          eyebrow: '✦ TOMORROW Winter',
          welcomeTitle: 'Merry Christmas',
          startBtn: 'Explore',
          quietBtn: 'Quiet View',
          introKicker: 'WINTER CHRISTMAS CITY',
          introSub: 'A Warm Winter Night',
          audioTitle: 'Toggle Last Christmas Music',
          fireworkTitle: 'Launch Christmas Fireworks',
          dayMagicTitle: 'Release Snow Blossoms & Doves',
          globeTitle: 'Toggle 3D Crystal Snow Globe',
          snowTitle: 'Cycle Snowfall Intensity',
          replayTitle: 'Replay 3D Assembly',
          themeTitle: 'Toggle Day / Night Theme',
          hint: 'Drag to orbit · Double-tap for fireworks',
          hintDay: 'Drag to orbit · Double-tap for snow blossoms',
          cdToday: '🎄 Wishing you a Merry Christmas!',
          cdPrefix: '🎄',
          cdDay: 'd left'
        },
        'zh-CN': {
          brand: '圣诞夜',
          eyebrow: '✦ TOMORROW 冬日',
          welcomeTitle: '圣诞快乐',
          startBtn: '探索',
          quietBtn: '静静欣赏',
          introKicker: '冬日圣诞之城',
          introSub: '温暖冬夜 · 星光圣诞',
          audioTitle: '开启 / 关闭圣诞音乐',
          fireworkTitle: '燃放圣诞烟花',
          dayMagicTitle: '绽放冰晶花雨与白鸽',
          globeTitle: '开启 / 关闭 3D 水晶雪球',
          snowTitle: '切换雪花密度',
          replayTitle: '重播 3D 拼装动画',
          themeTitle: '切换昼夜光影',
          hint: '拖动旋转 · 双击燃放烟花',
          hintDay: '拖动旋转 · 双击释放冰晶白鸽',
          cdToday: '🎄 祝您圣诞快乐，平安喜乐！',
          cdPrefix: '🎄 距圣诞',
          cdDay: '天'
        }
      };

      function updateThemeDependentCopy() { /* handled by Moments hub */ }

      function updateXmasCountdown() {}

      function resolveXmasLang(raw) {
        const val = String(raw || '').trim().toLowerCase();
        if (val.startsWith('zh')) return 'zh-CN';
        if (val.startsWith('en')) return 'en';
        return 'vi';
      }

      function detectXmasLang() {
        try {
          const qp = new URLSearchParams(window.location.search).get('lang');
          if (qp) return resolveXmasLang(qp);
        } catch (_) {}
        try {
          const s = localStorage.getItem('tomorrow_shell_lang_v1');
          if (s) return resolveXmasLang(s);
        } catch (_) {}
        return resolveXmasLang((navigator.languages && navigator.languages[0]) || navigator.language || 'vi');
      }

      function applyXmasLang(lang) { currentXmasLang = resolveXmasLang(lang); }
      window.__xmasCopyReady = true;

      // lang sync driven by Moments hub via setLang()

      function bootChristmasScene() {
        if (bootChristmasScene._ran) return;
        bootChristmasScene._ran = true;
        applyXmasLang(ctx.lang || detectXmasLang());
        updateXmasCountdown();
        // countdown interval owned by Moments hub
        syncViewportSize();
        camRadius = targetRadius;
        resetAllVoxelsToHidden();
        lastTime = performance.now();
        rafId = requestAnimationFrame(animate);
      }

      bootChristmasScene();
      // Return public Moments Hub lifecycle API
      return {
        start(withMusic) {
          if (!disposed) triggerStart(!!withMusic);
        },
        replay() {
          if (disposed) return;
          if (!hasStarted) {
            hasStarted = true;
            userMuted = true;
          }
          playIntroAndBuild();
        },
        setTheme(dark) {
          if (!disposed) applyTheme(!!dark);
        },
        setLang(lang) {
          if (!disposed) applyXmasLang(lang);
        },
        triggerCelebration() {
          if (disposed) return;
          launchCelebrationEffect();
          trackTimeout(launchCelebrationEffect, 240);
          if (isDarkMode) trackTimeout(launchCelebrationEffect, 500);
        },
        cycleParticle() {
          if (disposed) return;
          snowMode = (snowMode + 1) % 3;
          snowMesh.visible = snowMode > 0;
          uiPatch({ particleMode: snowMode });
        },
        toggleGlobe() {
          if (disposed) return;
          globeEnabled = !globeEnabled;
          uiPatch({ globeEnabled });
          if (globeEnabled) {
            globeGroup.visible = true;
            for (let i = 0; i < 24; i++) {
              spawnStardust({ x: (Math.random() - 0.5) * 16, y: 4 + Math.random() * 14, z: (Math.random() - 0.5) * 16 }, 1.2, 1.3);
            }
            targetRadius = clamp(Math.max(targetRadius, baseFitRadius * 1.28), 24, 220);
          }
        },
        toggleAudio() {
          if (disposed) return;
          if (isMusicPlaying) {
            userMuted = true;
            stopMusic();
          } else {
            userMuted = false;
            startMusic();
          }
        },
        dispose() {
          if (disposed) return;
          disposed = true;
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
          activeTimeouts.forEach((id) => clearTimeout(id));
          activeTimeouts.clear();
          activeIntervals.forEach((id) => clearInterval(id));
          activeIntervals.clear();
          if (fadeTimer) {
            clearInterval(fadeTimer);
            fadeTimer = null;
          }
          trackedListeners.forEach(([target, type, fn, opts]) => {
            try { target.removeEventListener(type, fn, opts); } catch (_) {}
          });
          trackedListeners.length = 0;
          try {
            isMusicPlaying = false;
            bgMusic.pause();
          } catch (_) {}

          const disposedGeos = new Set();
          const disposedMats = new Set();
          const disposedTexs = new Set();
          const disposeMat = (m) => {
            if (!m || disposedMats.has(m)) return;
            disposedMats.add(m);
            ['map', 'alphaMap', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'normalMap', 'bumpMap'].forEach((k) => {
              const t = m[k];
              if (t && !disposedTexs.has(t) && typeof t.dispose === 'function') {
                disposedTexs.add(t);
                t.dispose();
              }
            });
            if (m.uniforms) {
              Object.keys(m.uniforms).forEach((uk) => {
                const uv = m.uniforms[uk] && m.uniforms[uk].value;
                if (uv && uv.isTexture && !disposedTexs.has(uv) && typeof uv.dispose === 'function') {
                  disposedTexs.add(uv);
                  uv.dispose();
                }
              });
            }
            if (typeof m.dispose === 'function') m.dispose();
          };

          scene.traverse((obj) => {
            if (obj.geometry && !disposedGeos.has(obj.geometry) && typeof obj.geometry.dispose === 'function') {
              disposedGeos.add(obj.geometry);
              obj.geometry.dispose();
            }
            if (Array.isArray(obj.material)) obj.material.forEach(disposeMat);
            else if (obj.material) disposeMat(obj.material);
          });

          voxelPartMatCache.forEach(disposeMat);
          voxelPartMatCache.clear();
          [voxelTex, glowTex, carveTex, vnFlagTex].forEach((t) => {
            if (t && !disposedTexs.has(t) && typeof t.dispose === 'function') {
              disposedTexs.add(t);
              t.dispose();
            }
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
          window.__xmasCopyReady = false;
        }
      };
    }
  };
})();
