const VERSION = "v6"; // 機能追加ごとに上げる
const CACHE_STATIC = `thai-static-${VERSION}`;
const CACHE_RUNTIME = `thai-runtime-${VERSION}`;

const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./sw.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-512-maskable.png",

  // images (44)
  "./images/to_patak_spear.png",
  "./images/to_tao_turtle.png",
  "./images/wo_waen_ring.png",
  "./images/yo_yak_giant.png",
  "./images/yo_ying_woman.png",
  "./images/bo_baimai_leaf.png",
  "./images/cho_chang_elephant.png",
  "./images/cho_ching_cymbals.png",
  "./images/cho_choe_tree.png",
  "./images/do_chada_crown.png",
  "./images/do_dek_child.png",
  "./images/fo_faa_lid.png",
  "./images/fo_fan_tooth.png",
  "./images/ho_hip_box.png",
  "./images/ho_nokhuk_owl.png",
  "./images/jo_jan_plate.png",
  "./images/kho_khai_egg.png",
  "./images/kho_khon_person.png",
  "./images/kho_khuat_bottle.png",
  "./images/kho_khwai_buffalo.png",
  "./images/kho_rakhang_bell.png",
  "./images/ko_kai_chicken.png",
  "./images/lo_chula_kite.png",
  "./images/lo_ling_monkey.png",
  "./images/mo_ma_horse.png",
  "./images/ngo_ngu_snake.png",
  "./images/no_nen_monk.png",
  "./images/no_nu_mouse.png",
  "./images/o_ang_bowl.png",
  "./images/pho_phan_tray.png",
  "./images/pho_phueng_bee.png",
  "./images/pho_samphao_ship.png",
  "./images/po_pla_fish.png",
  "./images/ro_ruea_boat.png",
  "./images/so_ruesi_hermit.png",
  "./images/so_sala_pavilion.png",
  "./images/so_so_chain.png",
  "./images/so_suea_tiger.png",
  "./images/tho_montho_princess.png",
  "./images/tho_phuthao_oldman.png",
  "./images/tho_thahan_soldier.png",
  "./images/tho_than_pedestal.png",
  "./images/tho_thong_flag.png",
  "./images/tho_thung_bag.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_STATIC);
    await cache.addAll(PRECACHE);
    self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.map((k) => {
        if (![CACHE_STATIC, CACHE_RUNTIME].includes(k)) {
          return caches.delete(k);
        }
      })
    );
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

function isHTML(req) {
  return req.mode === "navigate" ||
    (req.headers.get("accept") || "").includes("text/html");
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // 同一オリジンのみ
  if (url.origin !== self.location.origin) return;

  // GET以外は触らない
  if (req.method !== "GET") return;

  // HTML：ネット優先（更新が反映されやすい）＋ オフライン時は確実に index.html に落とす
  if (isHTML(req)) {
    event.respondWith((async () => {
      try {
        // HTML：ネット優先（更新が反映されやすい）＋ エラー応答はキャッシュへフォールバック
if (isHTML(req)) {
  event.respondWith((async () => {
    try {
      const fresh = await fetch(req);

      // ★重要：ERR_NGROK_3200 など「応答は返るが失敗」をオフライン扱いにする
      if (!fresh.ok) throw new Error("Bad HTTP status: " + fresh.status);

      const cache = await caches.open(CACHE_RUNTIME);
      await cache.put(req, fresh.clone());
      return fresh;
    } catch {
      const cached = await caches.match(req);
      if (cached) return cached;
      const fallback = await caches.match("./index.html");
      return fallback || new Response("Offline", { status: 503 });
    }
  })());
  return;
}

      } catch {
        const cached = await caches.match(req);
        if (cached) return cached;
        const fallback = await caches.match("./index.html");
        return fallback || new Response("Offline", { status: 503 });
      }
    })());
    return;
  }

  // 画像・JS・CSS：キャッシュ優先 + オフライン時に落ちないように try/catch
  event.respondWith((async () => {
    const cached = await caches.match(req);
    if (cached) return cached;

    try {
      const res = await fetch(req);
      const cache = await caches.open(CACHE_RUNTIME);
      await cache.put(req, res.clone());
      return res;
    } catch {
      // ここで「画像のオフライン代替」を返したいなら追加できる
      // const fallbackImg = await caches.match("./images/offline.png");
      // if (fallbackImg) return fallbackImg;

      return new Response("Offline", { status: 503 });
    }
  })());
});
