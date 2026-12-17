const CACHE = "travel-arcade-v7";
const ASSETS = [
  "./",
  "./index.html",
  "./arrow-quest.js",
  "./manifest.json",
  "./icon.svg",
  "./assets/arrow_quest/hero_robin.gif",
  "./assets/arrow_quest/hero_sylvia.gif",
  "./assets/arrow_quest/hero_kai.gif",
  "./assets/arrow_quest/hero_robin_sheet.png",
  "./assets/arrow_quest/hero_sylvia_sheet.png",
  "./assets/arrow_quest/hero_kai_sheet.png",
  "./assets/arrow_quest/enemy_slime.png",
  "./assets/arrow_quest/enemy_archer.png",
  "./assets/arrow_quest/enemy_mage.png",
  "./assets/arrow_quest/enemy_boss.png",
  "./assets/arrow_quest/prop_pillar.png",
  "./assets/arrow_quest/bg_emerald.jpg",
  "./assets/arrow_quest/bg_crypt.jpg",
  "./assets/arrow_quest/bg_temple.jpg",
  "./assets/arrow_quest/audio/bgm_dungeon.mp3",
  "./assets/arrow_quest/audio/bgm_boss.mp3",
  "./assets/arrow_quest/audio/sfx_bow.mp3",
  "./assets/arrow_quest/audio/sfx_frost_bow.mp3",
  "./assets/arrow_quest/audio/sfx_crossbow.mp3",
  "./assets/arrow_quest/audio/sfx_hit.mp3",
  "./assets/arrow_quest/audio/sfx_crit.mp3",
  "./assets/arrow_quest/audio/sfx_enemy_die.mp3",
  "./assets/arrow_quest/audio/sfx_hurt.mp3",
  "./assets/arrow_quest/audio/sfx_skill.mp3",
  "./assets/arrow_quest/audio/sfx_clear.mp3",
  "./assets/arrow_quest/audio/sfx_boss.mp3"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request).then((cached) =>
      cached || fetch(e.request).then((res) => {
        if (res && res.status === 200 && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      }).catch(() => caches.match("./index.html"))
    )
  );
});
