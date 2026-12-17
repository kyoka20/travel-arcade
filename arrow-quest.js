(function () {
  const ASSET_BASE = "./assets/arrow_quest/";
  const AUDIO_BASE = ASSET_BASE + "audio/";

  const ARCHERS = [
    {
      id: "robin",
      name: "ROBIN",
      role: "Swift Bow • Rapid Auto-Fire",
      color: "#4ade80",
      accent: "#15803d",
      hp: 100,
      speed: 198,
      fireRate: 0.34,
      dmg: 18,
      frost: false,
      crit: 0.14,
      sprite: ASSET_BASE + "hero_robin.gif",
      shootSfx: "bow",
      arrowColor: "#fef08a",
      trailColor: "rgba(74, 222, 128, 0.55)",
    },
    {
      id: "sylvia",
      name: "SYLVIA",
      role: "Frost Arrows • Slows Enemies",
      color: "#38bdf8",
      accent: "#1d4ed8",
      hp: 95,
      speed: 192,
      fireRate: 0.39,
      dmg: 17,
      frost: true,
      crit: 0.16,
      sprite: ASSET_BASE + "hero_sylvia.gif",
      shootSfx: "frost_bow",
      arrowColor: "#7dd3fc",
      trailColor: "rgba(56, 189, 248, 0.65)",
    },
    {
      id: "kai",
      name: "KAI",
      role: "Heavy Crossbow • 35% Crit!",
      color: "#fbbf24",
      accent: "#b91c1c",
      hp: 115,
      speed: 178,
      fireRate: 0.48,
      dmg: 28,
      frost: false,
      crit: 0.35,
      sprite: ASSET_BASE + "hero_kai.gif",
      shootSfx: "crossbow",
      arrowColor: "#fb923c",
      trailColor: "rgba(251, 146, 60, 0.65)",
    },
  ];

  const SKILLS = [
    { id: "multi", icon: "🏹", name: "Multishot", desc: "Fire +1 extra arrow per volley", apply: (h) => { h.multishot += 1; } },
    { id: "diag", icon: "🔱", name: "Diagonal Arrows", desc: "Add +2 angled spread arrows", apply: (h) => { h.diag += 1; } },
    { id: "bounce", icon: "⚡", name: "Bouncing Walls", desc: "Arrows ricochet off dungeon walls", apply: (h) => { h.bounce += 1; } },
    { id: "pierce", icon: "🗡️", name: "Piercing Shot", desc: "Arrows pass straight through foes", apply: (h) => { h.pierce = true; } },
    { id: "haste", icon: "💨", name: "Attack Speed+", desc: "+25% faster arrow firing", apply: (h) => { h.fireRate *= 0.78; } },
    { id: "power", icon: "🔥", name: "Power Shot", desc: "+35% arrow damage", apply: (h) => { h.dmg = Math.round(h.dmg * 1.35); } },
    { id: "heal", icon: "❤️", name: "Vitality Boost", desc: "+25 Max HP & heal 45 HP", apply: (h) => { h.maxHp += 25; h.hp = Math.min(h.maxHp, h.hp + 45); } },
  ];

  const THEMES = [
    { name: "Emerald Ruins", bg: ASSET_BASE + "bg_emerald.jpg", wall: "#2dd4bf", glow: "#38bdf8", spark: "#67e8f9" },
    { name: "Crimson Crypt", bg: ASSET_BASE + "bg_crypt.jpg", wall: "#fb7185", glow: "#f43f5e", spark: "#fda4af" },
    { name: "Golden Temple", bg: ASSET_BASE + "bg_temple.jpg", wall: "#facc15", glow: "#f59e0b", spark: "#fef08a" },
  ];

  const SPRITE_URLS = {
    robin_sheet: ASSET_BASE + "hero_robin_sheet.png",
    sylvia_sheet: ASSET_BASE + "hero_sylvia_sheet.png",
    kai_sheet: ASSET_BASE + "hero_kai_sheet.png",
    slime: ASSET_BASE + "enemy_slime.png",
    archer: ASSET_BASE + "enemy_archer.png",
    mage: ASSET_BASE + "enemy_mage.png",
    boss: ASSET_BASE + "enemy_boss.png",
    pillar: ASSET_BASE + "prop_pillar.png",
    bg0: ASSET_BASE + "bg_emerald.jpg",
    bg1: ASSET_BASE + "bg_crypt.jpg",
    bg2: ASSET_BASE + "bg_temple.jpg",
  };

  const IMG = {};
  Object.entries(SPRITE_URLS).forEach(([k, url]) => {
    const im = new Image();
    im.src = url;
    IMG[k] = im;
  });

  // Polyphonic Web Audio SFX + Looping BGM Engine
  const SFX_NAMES = ["bow", "frost_bow", "crossbow", "hit", "crit", "enemy_die", "hurt", "skill", "clear", "boss"];
  let audioCtx = null;
  const sfxBuffers = {};
  let sfxLoaded = false;
  const BGM_FILES = {
    dungeon: AUDIO_BASE + "bgm_dungeon.mp3",
    boss: AUDIO_BASE + "bgm_boss.mp3",
  };
  const bgmTracks = {};
  let activeBgmKey = "dungeon";
  let bgmRunning = false;

  function ensureAudioCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function preloadSfx() {
    if (sfxLoaded) return;
    sfxLoaded = true;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    SFX_NAMES.forEach((name) => {
      fetch(AUDIO_BASE + "sfx_" + name + ".mp3")
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((ab) => (ab ? ctx.decodeAudioData(ab) : null))
        .then((buf) => { if (buf) sfxBuffers[name] = buf; })
        .catch(() => {});
    });
  }

  function playSfx(name, T, vol = 0.72, pitchJitter = 0.05) {
    if (T && T.isMuted()) return;
    const ctx = ensureAudioCtx();
    const buf = sfxBuffers[name];
    if (ctx && buf) {
      try {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        if (pitchJitter > 0) {
          src.playbackRate.value = 1 + (Math.random() * 2 - 1) * pitchJitter;
        }
        const gain = ctx.createGain();
        gain.gain.value = vol;
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start(0);
        return;
      } catch (e) {}
    }
    // Clean fallback if buffer still loading
    if (T) {
      if (name === "hit" || name === "bow" || name === "frost_bow" || name === "crossbow") T.laser();
      else if (name === "crit" || name === "skill") T.star();
      else if (name === "enemy_die") T.explode();
      else if (name === "clear") T.win();
      else if (name === "hurt") T.fail();
    }
  }

  function getBgmEl(key) {
    if (!bgmTracks[key]) {
      const el = new Audio(BGM_FILES[key] || BGM_FILES.dungeon);
      el.loop = true;
      el.volume = key === "boss" ? 0.42 : 0.38;
      el.preload = "auto";
      bgmTracks[key] = el;
    }
    return bgmTracks[key];
  }

  function setBgmTrack(key, T) {
    const nextKey = BGM_FILES[key] ? key : "dungeon";
    if (bgmRunning && activeBgmKey === nextKey) {
      syncMute(T);
      return;
    }
    Object.entries(bgmTracks).forEach(([k, el]) => {
      if (k !== nextKey && el) {
        el.pause();
        if (k === "boss") el.currentTime = 0;
      }
    });
    activeBgmKey = nextKey;
    bgmRunning = true;
    const active = getBgmEl(activeBgmKey);
    if (T && T.isMuted()) {
      active.pause();
      return;
    }
    active.play().catch(() => {});
  }

  function startBgm(T) {
    setBgmTrack("dungeon", T);
  }

  function stopBgm() {
    bgmRunning = false;
    Object.values(bgmTracks).forEach((el) => {
      if (el) {
        el.pause();
        el.currentTime = 0;
      }
    });
  }

  function syncMute(T) {
    if (!bgmRunning) return;
    const active = bgmTracks[activeBgmKey];
    if (!active) return;
    if (T && T.isMuted()) active.pause();
    else active.play().catch(() => {});
  }

  function fitCanvas(canvas) {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.floor(r.width));
    const height = Math.max(1, Math.floor(r.height));
    if ((r.width < 2 || r.height < 2) && !canvas._aqResize) {
      canvas._aqResize = true;
      requestAnimationFrame(() => {
        canvas._aqResize = false;
        window.dispatchEvent(new Event("resize"));
      });
    }
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height, dpr };
  }

  function getPt(canvas, ev) {
    const r = canvas.getBoundingClientRect();
    const t = ev.touches && ev.touches.length ? ev.touches[0] : ev.changedTouches && ev.changedTouches.length ? ev.changedTouches[0] : ev;
    return { x: t.clientX - r.left, y: t.clientY - r.top };
  }

  window.mountArrowQuestHD = function (stageEl, { setHud }, storage, T) {
    stageEl.innerHTML = `
      <div style="flex:1;width:100%;position:relative;min-height:0;">
        <canvas class="game-canvas"></canvas>
      </div>
      <div class="overlay" data-select>
        <div class="modal" style="max-width:356px;padding:18px;">
          <h2 style="margin-bottom:4px;">Arrow Quest 🏹</h2>
          <p style="margin-bottom:12px;font-size:12.5px;">Western Fantasy Pixel Edition • Drag to dodge, stop to shoot!</p>
          <div style="display:flex;flex-direction:column;gap:8px;" data-char-list></div>
        </div>
      </div>
      <div class="overlay hidden" data-draft>
        <div class="modal" style="max-width:350px;">
          <h2>Choose a Skill ✨</h2>
          <p style="margin-bottom:10px;">Upgrade your archer for the next room!</p>
          <div style="display:flex;flex-direction:column;gap:8px;" data-skill-list></div>
        </div>
      </div>
      <div class="overlay hidden" data-overlay>
        <div class="modal">
          <h2 data-title>Run Ended</h2>
          <p data-msg></p>
          <div class="modal-actions">
            <button class="btn btn-secondary" data-change>Archer</button>
            <button class="btn" data-play>New Run</button>
          </div>
        </div>
      </div>
    `;

    const canvas = stageEl.querySelector("canvas");
    const selectEl = stageEl.querySelector("[data-select]");
    const charListEl = stageEl.querySelector("[data-char-list]");
    const draftEl = stageEl.querySelector("[data-draft]");
    const skillListEl = stageEl.querySelector("[data-skill-list]");
    const overEl = stageEl.querySelector("[data-overlay]");
    const titleEl = stageEl.querySelector("[data-title]");
    const msgEl = stageEl.querySelector("[data-msg]");
    const playBtn = stageEl.querySelector("[data-play]");
    const changeBtn = stageEl.querySelector("[data-change]");

    let { ctx, width: W, height: H } = fitCanvas(canvas);
    let chosen = ARCHERS[0];
    let hero = null;
    let enemies = [];
    let arrows = [];
    let eShots = [];
    let pillars = [];
    let particles = [];
    let floaters = [];
    let ambient = Array.from({ length: 18 }, () => ({
      x: Math.random(),
      y: Math.random(),
      s: 1.5 + Math.random() * 2,
      ph: Math.random() * Math.PI * 2,
      vy: 0.015 + Math.random() * 0.02,
    }));

    let room = 1;
    let score = 0;
    let state = "select";
    let shake = 0;
    let joy = { active: false, ox: 0, oy: 0, cx: 0, cy: 0, dx: 0, dy: 0 };
    let lastTs = performance.now();
    let rafId = 0;

    // Watch global mute button clicks so BGM stays synced
    const muteBtn = document.querySelector("[data-mute]");
    const onGlobalMute = () => setTimeout(() => syncMute(T), 10);
    if (muteBtn) muteBtn.addEventListener("click", onGlobalMute);

    ARCHERS.forEach((arc) => {
      const btn = document.createElement("button");
      btn.className = "btn btn-secondary";
      btn.style.cssText = `display:flex;align-items:center;gap:12px;text-align:left;padding:9px 12px;border-left:4px solid ${arc.color};`;
      btn.innerHTML = `
        <img src="${arc.sprite}" alt="${arc.name}" style="width:44px;height:44px;image-rendering:pixelated;border-radius:10px;background:rgba(15,23,42,0.7);border:1px solid rgba(255,255,255,0.12);flex-shrink:0;" />
        <div style="flex:1;min-width:0;">
          <div style="font-size:15px;font-weight:800;color:${arc.color};">${arc.name}</div>
          <div style="font-size:11.5px;color:#cbd5e1;font-weight:500;">${arc.role}</div>
        </div>
        <span style="font-size:12px;color:#94a3b8;font-weight:700;">PLAY ▶</span>
      `;
      btn.addEventListener("click", () => {
        chosen = arc;
        preloadSfx();
        startBgm(T);
        playSfx("skill", T, 0.55, 0);
        selectEl.classList.add("hidden");
        startRun();
      });
      charListEl.appendChild(btn);
    });

    function arenaRect() {
      return { x: 14, y: 18, w: W - 28, h: H - 30 };
    }

    function updateHud() {
      setHud(`Room ${room} • ${score} • Best R${storage.getBest("arrow_quest", 0)}`);
    }

    function spawnParticles(x, y, color, count = 10, speed = 130) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = 35 + Math.random() * speed;
        particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.36, maxLife: 0.36, color, r: 2.2 + Math.random() * 2.6 });
      }
    }

    function startRun() {
      const ar = arenaRect();
      hero = {
        x: ar.x + ar.w / 2,
        y: ar.y + ar.h - 60,
        r: 15,
        hp: chosen.hp,
        maxHp: chosen.hp,
        speed: chosen.speed,
        fireRate: chosen.fireRate,
        dmg: chosen.dmg,
        multishot: 1,
        diag: 0,
        bounce: 0,
        pierce: false,
        fireCd: 0,
        aim: -Math.PI / 2,
        facing: 1,
        walk: 0,
        animT: 0,
        shootAnim: 0,
        moving: false,
        recoil: 0,
        invuln: 0,
      };
      room = 1;
      score = 0;
      overEl.classList.add("hidden");
      loadRoom(1);
    }

    function loadRoom(num) {
      room = num;
      const ar = arenaRect();
      hero.x = ar.x + ar.w / 2;
      hero.y = ar.y + ar.h - 56;
      arrows = [];
      eShots = [];
      particles = [];
      floaters = [];
      pillars = [];

      const layout = num % 4;
      if (layout === 1) {
        pillars.push({ x: ar.x + ar.w * 0.28, y: ar.y + ar.h * 0.48, r: 22 });
        pillars.push({ x: ar.x + ar.w * 0.72, y: ar.y + ar.h * 0.48, r: 22 });
      } else if (layout === 2) {
        pillars.push({ x: ar.x + ar.w * 0.5, y: ar.y + ar.h * 0.46, r: 25 });
      } else if (layout === 3) {
        pillars.push({ x: ar.x + ar.w * 0.25, y: ar.y + ar.h * 0.35, r: 19 });
        pillars.push({ x: ar.x + ar.w * 0.75, y: ar.y + ar.h * 0.35, r: 19 });
        pillars.push({ x: ar.x + ar.w * 0.25, y: ar.y + ar.h * 0.63, r: 19 });
        pillars.push({ x: ar.x + ar.w * 0.75, y: ar.y + ar.h * 0.63, r: 19 });
      }

      enemies = [];
      if (num % 5 === 0) {
        enemies.push({
          x: ar.x + ar.w / 2,
          y: ar.y + 98,
          r: 32,
          hp: 260 + num * 55,
          maxHp: 260 + num * 55,
          kind: "boss",
          speed: 62,
          fireCd: 1.0,
          slow: 0,
          hurt: 0,
          phase: 0,
          facing: 1,
        });
        floaters.push({ text: `BOSS ROOM ${num}! 👑`, x: W / 2, y: H * 0.4, life: 1.6, color: "#facc15", big: true });
        playSfx("boss", T, 0.85, 0);
        setBgmTrack("boss", T);
        shake = 10;
      } else {
        setBgmTrack("dungeon", T);
        const count = Math.min(8, 2 + Math.floor(num * 0.85));
        const kinds = ["slime", "archer", "mage"];
        for (let i = 0; i < count; i++) {
          const kind = kinds[(i + num) % kinds.length];
          enemies.push({
            x: ar.x + 40 + Math.random() * (ar.w - 80),
            y: ar.y + 46 + Math.random() * (ar.h * 0.4),
            r: kind === "slime" ? 17 : 16,
            hp: (kind === "slime" ? 46 : 36) + num * 12,
            maxHp: (kind === "slime" ? 46 : 36) + num * 12,
            kind,
            speed: kind === "slime" ? 76 + num * 3 : 44,
            fireCd: 0.9 + Math.random() * 1.1,
            slow: 0,
            hurt: 0,
            phase: Math.random() * 6,
            facing: 1,
          });
        }
      }
      state = "playing";
      updateHud();
    }

    function openDraft() {
      state = "draft";
      joy.active = false;
      joy.dx = 0;
      joy.dy = 0;
      const picks = [...SKILLS].sort(() => Math.random() - 0.5).slice(0, 3);
      skillListEl.innerHTML = "";
      picks.forEach((sk) => {
        const b = document.createElement("button");
        b.className = "btn btn-secondary";
        b.style.cssText = "display:flex;align-items:center;gap:12px;text-align:left;padding:11px 14px;";
        b.innerHTML = `<span style="font-size:24px;">${sk.icon}</span><div><div style="font-size:14px;font-weight:800;color:#38bdf8;">${sk.name}</div><div style="font-size:11.5px;color:#cbd5e1;font-weight:500;">${sk.desc}</div></div>`;
        b.addEventListener("click", () => {
          sk.apply(hero);
          playSfx("skill", T, 0.78, 0);
          draftEl.classList.add("hidden");
          loadRoom(room + 1);
        });
        skillListEl.appendChild(b);
      });
      draftEl.classList.remove("hidden");
    }

    function fireVolley(angle) {
      playSfx(chosen.shootSfx, T, 0.62, 0.06);
      hero.recoil = 1;
      hero.shootAnim = 0.28;
      const pushArrow = (ang, offset = 0) => {
        arrows.push({
          x: hero.x + Math.cos(ang) * (16 - offset),
          y: hero.y + Math.sin(ang) * (16 - offset),
          vx: Math.cos(ang) * 530,
          vy: Math.sin(ang) * 530,
          bouncesLeft: hero.bounce,
          pierce: hero.pierce,
          hitSet: new Set(),
        });
      };
      for (let i = 0; i < hero.multishot; i++) pushArrow(angle, i * 14);
      for (let i = 1; i <= hero.diag; i++) {
        pushArrow(angle - 0.24 * i);
        pushArrow(angle + 0.24 * i);
      }
    }

    function hurtHero(dmg) {
      hero.hp = Math.max(0, hero.hp - dmg);
      hero.invuln = 0.85;
      shake = 8;
      playSfx("hurt", T, 0.8, 0.04);
      spawnParticles(hero.x, hero.y, "#fb7185", 14, 150);
      if (hero.hp <= 0) {
        state = "over";
        storage.setBest("arrow_quest", room);
        updateHud();
        titleEl.textContent = `Defeated on Room ${room} 🏹`;
        msgEl.textContent = `${chosen.name} • Score: ${score} • Best: Room ${storage.getBest("arrow_quest", 0)}`;
        overEl.classList.remove("hidden");
      }
    }

    function update(dt) {
      if (shake > 0) shake = Math.max(0, shake - dt * 28);
      ambient.forEach((a) => {
        a.y -= a.vy * dt;
        a.ph += dt * 2.2;
        if (a.y < 0) { a.y = 1; a.x = Math.random(); }
      });
      particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
      particles = particles.filter((p) => p.life > 0);
      floaters.forEach((f) => { f.y -= 30 * dt; f.life -= dt; });
      floaters = floaters.filter((f) => f.life > 0);

      if (state !== "playing" || !hero) return;
      const ar = arenaRect();
      if (hero.invuln > 0) hero.invuln -= dt;
      if (hero.fireCd > 0) hero.fireCd -= dt;
      if (hero.recoil > 0) hero.recoil = Math.max(0, hero.recoil - dt * 9);

      const moving = joy.active && Math.hypot(joy.dx, joy.dy) > 0.14;
      hero.moving = moving;
      hero.animT += dt;
      if (hero.shootAnim > 0) hero.shootAnim = Math.max(0, hero.shootAnim - dt);
      if (moving) {
        hero.x += joy.dx * hero.speed * dt;
        hero.y += joy.dy * hero.speed * dt;
        hero.walk += dt * 15;
        hero.aim = Math.atan2(joy.dy, joy.dx);
        if (Math.abs(joy.dx) > 0.1) hero.facing = joy.dx >= 0 ? 1 : -1;
      }

      hero.x = Math.max(ar.x + hero.r + 6, Math.min(ar.x + ar.w - hero.r - 6, hero.x));
      hero.y = Math.max(ar.y + hero.r + 10, Math.min(ar.y + ar.h - hero.r - 8, hero.y));

      pillars.forEach((pl) => {
        const dx = hero.x - pl.x;
        const dy = hero.y - pl.y;
        const d = Math.hypot(dx, dy) || 1;
        const minD = hero.r + pl.r;
        if (d < minD) {
          hero.x = pl.x + (dx / d) * minD;
          hero.y = pl.y + (dy / d) * minD;
        }
      });

      if (!moving && enemies.length > 0) {
        let nearest = null;
        let bestD = Infinity;
        enemies.forEach((en) => {
          const d = Math.hypot(en.x - hero.x, en.y - hero.y);
          if (d < bestD) { bestD = d; nearest = en; }
        });
        if (nearest) {
          hero.aim = Math.atan2(nearest.y - hero.y, nearest.x - hero.x);
          hero.facing = nearest.x >= hero.x ? 1 : -1;
          if (hero.fireCd <= 0) {
            hero.fireCd = hero.fireRate;
            fireVolley(hero.aim);
          }
        }
      }

      for (let i = arrows.length - 1; i >= 0; i--) {
        const a = arrows[i];
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        let dead = false;
        if (a.x < ar.x + 8 || a.x > ar.x + ar.w - 8) {
          if (a.bouncesLeft > 0) { a.vx = -a.vx; a.bouncesLeft--; a.x = Math.max(ar.x + 8, Math.min(ar.x + ar.w - 8, a.x)); }
          else dead = true;
        }
        if (a.y < ar.y + 8 || a.y > ar.y + ar.h - 8) {
          if (a.bouncesLeft > 0) { a.vy = -a.vy; a.bouncesLeft--; a.y = Math.max(ar.y + 8, Math.min(ar.y + ar.h - 8, a.y)); }
          else dead = true;
        }
        if (!dead) {
          for (const pl of pillars) {
            if (Math.hypot(a.x - pl.x, a.y - pl.y) < pl.r) { dead = true; break; }
          }
        }
        if (dead) {
          spawnParticles(a.x, a.y, chosen.arrowColor, 4, 70);
          arrows.splice(i, 1);
          continue;
        }
        for (let j = enemies.length - 1; j >= 0; j--) {
          const en = enemies[j];
          if (!a.hitSet.has(en) && Math.hypot(a.x - en.x, a.y - en.y) < en.r + 9) {
            a.hitSet.add(en);
            const isCrit = Math.random() < chosen.crit;
            const dmg = isCrit ? Math.round(hero.dmg * 1.85) : hero.dmg;
            en.hp -= dmg;
            en.hurt = 0.18;
            if (chosen.frost) en.slow = 2.2;
            spawnParticles(a.x, a.y, isCrit ? "#facc15" : chosen.arrowColor, isCrit ? 10 : 5, isCrit ? 150 : 95);
            floaters.push({ text: isCrit ? `${dmg}!` : `${dmg}`, x: en.x, y: en.y - en.r - 6, life: 0.5, color: isCrit ? "#fde047" : "#fff", big: isCrit });
            if (isCrit) shake = Math.max(shake, 4.5);
            if (en.hp <= 0) {
              score += en.kind === "boss" ? 450 : 60;
              playSfx("enemy_die", T, 0.78, 0.08);
              spawnParticles(en.x, en.y, en.kind === "boss" ? "#facc15" : "#fb7185", en.kind === "boss" ? 28 : 16, 175);
              enemies.splice(j, 1);
              updateHud();
            } else {
              playSfx(isCrit ? "crit" : "hit", T, isCrit ? 0.78 : 0.65, 0.07);
            }
            if (!a.pierce) {
              arrows.splice(i, 1);
              break;
            }
          }
        }
      }

      enemies.forEach((en) => {
        en.phase += dt * (en.kind === "mage" ? 4.5 : 7);
        if (en.hurt > 0) en.hurt -= dt;
        if (en.slow > 0) en.slow -= dt;
        const sm = en.slow > 0 ? 0.48 : 1;
        const dx = hero.x - en.x;
        const dy = hero.y - en.y;
        const d = Math.hypot(dx, dy) || 1;
        en.facing = dx >= 0 ? 1 : -1;
        if (en.kind === "slime" || en.kind === "boss") {
          en.x += (dx / d) * en.speed * sm * dt;
          en.y += (dy / d) * en.speed * sm * dt;
        }
        if (en.kind === "archer" || en.kind === "mage" || en.kind === "boss") {
          en.fireCd -= dt * sm;
          if (en.fireCd <= 0) {
            en.fireCd = en.kind === "boss" ? 1.05 : en.kind === "mage" ? 1.9 : 1.65;
            const ang = Math.atan2(dy, dx);
            if (en.kind === "boss") {
              for (let k = -2; k <= 2; k++) eShots.push({ x: en.x, y: en.y, vx: Math.cos(ang + k * 0.25) * 200, vy: Math.sin(ang + k * 0.25) * 200, color: "#f97316" });
            } else if (en.kind === "mage") {
              for (let k = -1; k <= 1; k++) eShots.push({ x: en.x, y: en.y, vx: Math.cos(ang + k * 0.3) * 168, vy: Math.sin(ang + k * 0.3) * 168, color: "#c084fc" });
            } else {
              eShots.push({ x: en.x, y: en.y, vx: Math.cos(ang) * 215, vy: Math.sin(ang) * 215, color: "#fb7185" });
            }
          }
        }
        if (d < en.r + hero.r - 2 && hero.invuln <= 0) hurtHero(en.kind === "boss" ? 22 : 14);
      });

      for (let i = eShots.length - 1; i >= 0; i--) {
        const s = eShots[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (
          s.x < ar.x + 6 || s.x > ar.x + ar.w - 6 ||
          s.y < ar.y + 6 || s.y > ar.y + ar.h - 6 ||
          pillars.some((pl) => Math.hypot(s.x - pl.x, s.y - pl.y) < pl.r)
        ) {
          eShots.splice(i, 1);
          continue;
        }
        if (Math.hypot(s.x - hero.x, s.y - hero.y) < hero.r + 5 && hero.invuln <= 0) {
          eShots.splice(i, 1);
          hurtHero(14);
        }
      }

      if (enemies.length === 0) {
        const gateX = ar.x + ar.w / 2;
        const gateY = ar.y + 22;
        if (Math.hypot(hero.x - gateX, hero.y - gateY) < 36) {
          storage.setBest("arrow_quest", room);
          playSfx("clear", T, 0.8, 0);
          openDraft();
        }
      }
    }

    function drawSprite(img, x, y, size, facing = 1, bob = 0, flash = false, frost = false, squash = 1) {
      ctx.save();
      ctx.translate(x, y + bob);
      ctx.scale(facing * (2 - squash), squash);
      ctx.imageSmoothingEnabled = false;
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, -size / 2, -size / 2, size, size);
      }
      if (frost) {
        ctx.globalCompositeOperation = "source-atop";
        ctx.fillStyle = "rgba(56, 189, 248, 0.42)";
        ctx.fillRect(-size / 2, -size / 2, size, size);
      }
      if (flash) {
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function render() {
      const themeIdx = Math.floor((room - 1) / 5) % THEMES.length;
      const theme = THEMES[themeIdx];
      const ar = arenaRect();

      ctx.save();
      if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

      ctx.fillStyle = "#070b16";
      ctx.fillRect(0, 0, W, H);

      // Arena Background (Nano Banana Vibrant Western Fantasy Pixel Art)
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(ar.x, ar.y, ar.w, ar.h, 16);
      ctx.clip();
      const bgImg = IMG["bg" + themeIdx];
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(bgImg, ar.x, ar.y, ar.w, ar.h);
        // Subtle dark readability vignette so sprites & shots pop cleanly
        const vig = ctx.createRadialGradient(ar.x + ar.w / 2, ar.y + ar.h / 2, ar.w * 0.25, ar.x + ar.w / 2, ar.y + ar.h / 2, ar.h * 0.72);
        vig.addColorStop(0, "rgba(7, 11, 22, 0.08)");
        vig.addColorStop(1, "rgba(7, 11, 22, 0.42)");
        ctx.fillStyle = vig;
        ctx.fillRect(ar.x, ar.y, ar.w, ar.h);
      } else {
        ctx.fillStyle = "#162436";
        ctx.fillRect(ar.x, ar.y, ar.w, ar.h);
      }

      // Floating magic dust motes
      ambient.forEach((a) => {
        ctx.fillStyle = theme.spark;
        ctx.globalAlpha = 0.22 + 0.28 * Math.sin(a.ph);
        ctx.fillRect(ar.x + a.x * ar.w, ar.y + a.y * ar.h, a.s, a.s);
      });
      ctx.globalAlpha = 1;
      ctx.restore();

      // Ornate border
      ctx.strokeStyle = theme.wall;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(ar.x, ar.y, ar.w, ar.h, 16);
      ctx.stroke();

      // Top Gate Portal
      const gateX = ar.x + ar.w / 2;
      const gateY = ar.y + 8;
      if (enemies.length === 0 && state === "playing") {
        const gGrad = ctx.createRadialGradient(gateX, gateY + 12, 4, gateX, gateY + 12, 46);
        gGrad.addColorStop(0, "rgba(250, 204, 21, 0.7)");
        gGrad.addColorStop(1, "rgba(250, 204, 21, 0)");
        ctx.fillStyle = gGrad;
        ctx.beginPath();
        ctx.arc(gateX, gateY + 12, 46, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.roundRect(gateX - 34, gateY - 4, 68, 22, 9);
        ctx.fill();
        ctx.fillStyle = "#0b1020";
        ctx.font = "900 12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("NEXT ▲", gateX, gateY + 11);
      } else {
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.beginPath();
        ctx.roundRect(gateX - 28, gateY - 3, 56, 14, 6);
        ctx.fill();
      }

      // Depth-sorted entities (pillars + enemies + hero)
      const drawList = [];
      pillars.forEach((pl) => drawList.push({ y: pl.y, type: "pillar", obj: pl }));
      enemies.forEach((en) => drawList.push({ y: en.y, type: "enemy", obj: en }));
      if (hero) drawList.push({ y: hero.y, type: "hero", obj: hero });
      drawList.sort((a, b) => a.y - b.y);

      drawList.forEach((item) => {
        if (item.type === "pillar") {
          const pl = item.obj;
          ctx.fillStyle = "rgba(0,0,0,0.45)";
          ctx.beginPath();
          ctx.ellipse(pl.x, pl.y + pl.r * 0.72, pl.r * 1.15, pl.r * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          drawSprite(IMG.pillar, pl.x, pl.y - 6, pl.r * 2.9, 1, 0, false, false, 1);
        } else if (item.type === "enemy") {
          const en = item.obj;
          const sz = en.kind === "boss" ? 96 : en.kind === "slime" ? 50 : 56;
          const bob = Math.sin(en.phase) * (en.kind === "mage" ? 4.5 : 2.2);
          const squash = en.hurt > 0 ? 0.86 : 1 + Math.sin(en.phase) * 0.04;
          ctx.fillStyle = "rgba(0,0,0,0.45)";
          ctx.beginPath();
          ctx.ellipse(en.x, en.y + sz * 0.34, en.r * 0.95, en.r * 0.38, 0, 0, Math.PI * 2);
          ctx.fill();
          if (en.kind === "boss") {
            const aura = ctx.createRadialGradient(en.x, en.y, 12, en.x, en.y, 58);
            aura.addColorStop(0, "rgba(239, 68, 68, 0.36)");
            aura.addColorStop(1, "rgba(239, 68, 68, 0)");
            ctx.fillStyle = aura;
            ctx.beginPath();
            ctx.arc(en.x, en.y, 58, 0, Math.PI * 2);
            ctx.fill();
          }
          drawSprite(IMG[en.kind], en.x, en.y - 4, sz, en.facing, bob, en.hurt > 0, en.slow > 0, squash);
          // Crisp HP bar
          const bw = en.kind === "boss" ? 72 : 34;
          const by = en.y - sz * 0.52 - 6;
          ctx.fillStyle = "rgba(0,0,0,0.72)";
          ctx.beginPath();
          ctx.roundRect(en.x - bw / 2 - 1, by - 1, bw + 2, 7, 3);
          ctx.fill();
          ctx.fillStyle = en.kind === "boss" ? "#f97316" : "#ef4444";
          ctx.beginPath();
          ctx.roundRect(en.x - bw / 2, by, bw * Math.max(0, en.hp / en.maxHp), 5, 2);
          ctx.fill();
        } else if (item.type === "hero") {
          const h = item.obj;
          const blink = h.invuln > 0 && Math.floor(h.invuln * 18) % 2 === 0;
          ctx.fillStyle = "rgba(0,0,0,0.48)";
          ctx.beginPath();
          ctx.ellipse(h.x, h.y + 22, 16, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          const sheet = IMG[chosen.id + "_sheet"];
          let frame = 0;
          if (h.shootAnim > 0) {
            const p = 1 - h.shootAnim / 0.28;
            frame = 8 + Math.min(3, Math.floor(p * 4));
          } else if (h.moving) {
            frame = 4 + (Math.floor(h.animT * 10) % 4);
          } else {
            frame = Math.floor(h.animT * 4.5) % 4;
          }
          // 8-direction row selection from hero.aim (5 canonical rows + horizontal flip)
          const deg = (((h.aim || 0) * 180) / Math.PI + 360) % 360;
          let dirRow = 1;
          let flipX = 1;
          if (deg >= 67.5 && deg < 112.5) {
            dirRow = 0; flipX = 1; // Down (0°)
          } else if (deg >= 22.5 && deg < 67.5) {
            dirRow = 1; flipX = 1; // Diag-Down-Right (30°)
          } else if (deg >= 112.5 && deg < 157.5) {
            dirRow = 1; flipX = -1; // Diag-Down-Left (30° mirrored)
          } else if (deg < 22.5 || deg >= 337.5) {
            dirRow = 2; flipX = 1; // Right (90°)
          } else if (deg >= 157.5 && deg < 202.5) {
            dirRow = 2; flipX = -1; // Left (90° mirrored)
          } else if (deg >= 292.5 && deg < 337.5) {
            dirRow = 3; flipX = 1; // Diag-Up-Right (30°)
          } else if (deg >= 202.5 && deg < 247.5) {
            dirRow = 3; flipX = -1; // Diag-Up-Left (30° mirrored)
          } else {
            dirRow = 4; flipX = 1; // Up (180°)
          }
          ctx.save();
          ctx.translate(h.x, h.y - 4);
          ctx.scale(flipX, 1);
          ctx.imageSmoothingEnabled = false;
          if (blink) ctx.globalAlpha = 0.55;
          if (sheet && sheet.complete && sheet.naturalWidth > 0) {
            const srcRow = sheet.naturalHeight >= 320 ? dirRow : 0;
            ctx.drawImage(sheet, frame * 64, srcRow * 64, 64, 64, -32, -32, 64, 64);
          }
          ctx.restore();
          // Hero HP bar
          ctx.fillStyle = "rgba(0,0,0,0.75)";
          ctx.beginPath();
          ctx.roundRect(h.x - 23, h.y - 42, 46, 8, 4);
          ctx.fill();
          ctx.fillStyle = h.hp > h.maxHp * 0.35 ? "#4ade80" : "#fb7185";
          ctx.beginPath();
          ctx.roundRect(h.x - 22, h.y - 41, 44 * Math.max(0, h.hp / h.maxHp), 6, 3);
          ctx.fill();
        }
      });

      // Player Arrows with glowing trails
      arrows.forEach((a) => {
        const ang = Math.atan2(a.vy, a.vx);
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(ang);
        ctx.fillStyle = chosen.trailColor;
        ctx.fillRect(-20, -2.5, 16, 5);
        ctx.fillStyle = chosen.arrowColor;
        ctx.fillRect(-10, -2, 20, 4);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.moveTo(13, 0);
        ctx.lineTo(5, -4.5);
        ctx.lineTo(5, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });

      // Enemy Magic Orbs
      eShots.forEach((s) => {
        ctx.save();
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 10;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(s.x, s.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Virtual Joystick
      if (joy.active) {
        ctx.strokeStyle = "rgba(255,255,255,0.34)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(joy.ox, joy.oy, 36, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(56,189,248,0.6)";
        ctx.beginPath();
        ctx.arc(joy.cx, joy.cy, 15, 0, Math.PI * 2);
        ctx.fill();
      }

      // Particles
      particles.forEach((p) => {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r);
      });
      ctx.globalAlpha = 1;

      // Floating Damage / Boss Text
      floaters.forEach((f) => {
        ctx.save();
        ctx.font = f.big ? "900 17px sans-serif" : "800 13px sans-serif";
        ctx.textAlign = "center";
        ctx.strokeStyle = "rgba(0,0,0,0.85)";
        ctx.lineWidth = 3.5;
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      });

      ctx.restore();
    }

    function loop(ts) {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      update(dt);
      render();
      rafId = requestAnimationFrame(loop);
    }

    function onDown(ev) {
      if (state !== "playing") return;
      ensureAudioCtx();
      const pt = getPt(canvas, ev);
      joy = { active: true, ox: pt.x, oy: pt.y, cx: pt.x, cy: pt.y, dx: 0, dy: 0 };
    }
    function onMove(ev) {
      if (!joy.active || state !== "playing") return;
      ev.preventDefault();
      const pt = getPt(canvas, ev);
      const dx = pt.x - joy.ox;
      const dy = pt.y - joy.oy;
      const dist = Math.hypot(dx, dy);
      const maxR = 36;
      const clamped = Math.min(maxR, dist);
      joy.cx = joy.ox + (dist > 0 ? (dx / dist) * clamped : 0);
      joy.cy = joy.oy + (dist > 0 ? (dy / dist) * clamped : 0);
      joy.dx = dist > 4 ? (dx / dist) * (clamped / maxR) : 0;
      joy.dy = dist > 4 ? (dy / dist) * (clamped / maxR) : 0;
    }
    function onUp() {
      joy.active = false;
      joy.dx = 0;
      joy.dy = 0;
    }
    function onResize() {
      ({ ctx, width: W, height: H } = fitCanvas(canvas));
    }

    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("resize", onResize);
    playBtn.addEventListener("click", startRun);
    changeBtn.addEventListener("click", () => {
      overEl.classList.add("hidden");
      selectEl.classList.remove("hidden");
    });

    updateHud();
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      stopBgm();
      if (muteBtn) muteBtn.removeEventListener("click", onGlobalMute);
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("resize", onResize);
    };
  };
})();
