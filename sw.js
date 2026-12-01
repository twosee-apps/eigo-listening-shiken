// 英語リスニング 本体の Service Worker（04_試作\再生試作\sw.js の作りを引き継いだ）。
// - 画面のファイルは入れたときに保存（eigo-shell-<版>）。問題パックはアプリの「保存する」で eigo-pack-<パック>-<版> に入れる。
//   頭の eigo- ＝同じオリジンのほかのアプリ（再生試験の shell-v3 など）と消し合わないための接頭辞。
// - 保存した音声に Range 要求が来たら、保存した全体から切り出して 206 で返す（iPhone の Safari 対策）。
//   ふだんの再生はアプリが保存から Blob を作って流す（app.js の audioUrl）。206 はその手前の受け皿。
// - packs/index.json だけはネットを先に見る（新しい版に気づくため）。つながらなければ保存から。
const SHELL = "eigo-shell-5963077ec9";
const SHELL_FILES = ["./", "index.html", "app.css", "app.js", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
// 画面のファイルごとの中身の sha256（tools\bump_shell.py と公開の写しの道具が書く）。"./" は index.html と同じ中身
const SHELL_SHA = {"index.html":"f851bd360835a9ebeee48bb256d8654bbc0e814f0688555069a8a530e5cc00d7","app.css":"2492a4085faedc7e5251706f431cd304264e889a26a9e9fcf142723247abc638","app.js":"94a2c6ca645bf43a73915bcdbaa812529240a9b13059bf34df549163adf6d9d5","manifest.webmanifest":"57bab0ad8a2e0b5b967bb0c4f162d228b585d49a111769e866ea6141a9ed04cc","icon-192.png":"ddadcf2cb2ac0ef24426f83b53596767ca2dd5018bb8ddc246f7aee1e64e55ed","icon-512.png":"4e985a3261b71ac617bec925e31f28858a4d7922e8476e8eba6aae95fd55dbba"};
const hex = async r => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", await r.arrayBuffer())), x => x.toString(16).padStart(2, "0")).join("");

self.addEventListener("install", e => {
  // ブラウザの HTTP キャッシュを通さずに取る（古い app.css を新しい版の名前で保存してしまわない）
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    await c.addAll(SHELL_FILES.map(u => new Request(u, { cache: "reload" })));
    // 配信側がまだ古い app.js を返している場合は、新しい名前で古い中身を保存せず次の確認で入れ直す
    const js = await (await c.match("app.js")).text();
    if (!js.includes(`const APP_VER = "${SHELL.slice("eigo-shell-".length)}";`)) { await caches.delete(SHELL); throw new Error("app.js の版が SHELL と合わない"); }
    // 画面のファイル一式が、この版の中身と同じか（app.js のほか app.css・index.html なども照合する）
    for (const u of SHELL_FILES) {
      const want = SHELL_SHA[u === "./" ? "index.html" : u], r = await c.match(u);
      if (!want || !r || (await hex(r)) !== want) { await caches.delete(SHELL); throw new Error(u + " の中身が版と合わない"); }
    }
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("eigo-shell-") && k !== SHELL) await caches.delete(k);
  await self.clients.claim();
})()));

// 単一範囲だけを受ける（RFC 9110 §14.1.2）。合わない書式は null＝全体を 200 で返す。
function parseRange(h, size) {
  const m = /^bytes=(\d*)-(\d*)$/i.exec((h || "").trim());
  if (!m || (m[1] === "" && m[2] === "")) return null;
  let start, end;
  if (m[1] === "") {
    const n = parseInt(m[2], 10);
    if (n === 0) return { bad: true };
    start = Math.max(0, size - n); end = size - 1;
  } else {
    start = parseInt(m[1], 10);
    end = m[2] === "" ? size - 1 : Math.min(parseInt(m[2], 10), size - 1);
    if (m[2] !== "" && parseInt(m[2], 10) < start) return null;
  }
  if (start >= size) return { bad: true };
  return { start, end };
}

async function cachedAudio(req, cached) {
  const blob = await cached.blob();
  const size = blob.size;
  const type = cached.headers.get("Content-Type") || "audio/mp4";
  const head = req.method === "HEAD";
  const h = req.headers.get("range");
  const r = h && !head ? parseRange(h, size) : null;   // HEAD は範囲を見ずに 200・本文なし・全体の長さを返す
  if (!r) return new Response(head ? null : blob, { status: 200, headers: { "Content-Type": type, "Content-Length": String(size), "Accept-Ranges": "bytes" } });
  if (r.bad) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  return new Response(head ? null : blob.slice(r.start, r.end + 1, type), {
    status: 206,
    headers: { "Content-Type": type, "Content-Range": `bytes ${r.start}-${r.end}/${size}`, "Content-Length": String(r.end - r.start + 1), "Accept-Ranges": "bytes" },
  });
}

self.addEventListener("message", e => { if (e.data === "ping") e.source && e.source.postMessage({ sw: SHELL }); });

// 問題パックは「保存が済んだ印（packs/index.json）があるキャッシュ」だけから探す。
// 新しい版の保存の途中でも、途中の版を掴まない。済んだものが2つあれば新しいほう（後ろ）を使う。
async function packMatch(url) {
  const names = (await caches.keys()).filter(k => k.startsWith("eigo-pack-")).reverse();
  for (const n of names) {
    const c = await caches.open(n);
    if (!(await c.match(self.location.origin + new URL("packs/index.json", self.registration.scope).pathname))) continue;
    const hit = await c.match(url);
    if (hit) return hit;
  }
  return null;
}

// 名指しの版の保存（済んだ印があるものだけ）から。open は無ければ空の保存を作る＝先に has
async function namedMatch(name, url) {
  if (!(await caches.has(name))) return null;
  const c = await caches.open(name);
  if (!(await c.match(self.location.origin + new URL("packs/index.json", self.registration.scope).pathname))) return null;
  return (await c.match(url)) || null;
}

self.addEventListener("fetch", e => {
  const req = e.request;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.method !== "GET" && req.method !== "HEAD") return;
  if (req.method === "HEAD" && !url.pathname.endsWith(".m4a")) return;
  e.respondWith((async () => {
    if (url.searchParams.has("fresh")) return fetch(req, { cache: "no-store" });   // 保存し直し・補修は保存とHTTPキャッシュを通さない
    const key = url.origin + url.pathname;
    if (url.pathname.includes("/packs/")) {
      if (url.pathname.endsWith(".m4a")) {
        // ?v=<版> があれば、その版の保存からだけ返す（ほかの版の音声へ黙って落ちない）。無ければネット（HTTPキャッシュ回避）へ
        const v = url.searchParams.get("v"), id = (/\/packs\/([^/]+)\//.exec(url.pathname) || [])[1];
        const hit = v ? await namedMatch(`eigo-pack-${id}-${v}`, key) : await packMatch(key);
        return hit ? cachedAudio(req, hit) : fetch(req, v ? { cache: "no-store" } : undefined);
      }
      // index.json と pack.json はネットが先（新しい版に気づく）・つながらなければ済んだ保存から
      try { const r = await fetch(req, { cache: "no-store" }); if (r.ok) return r; } catch (_) {}
      return (await packMatch(key)) || Response.error();
    }
    // 画面のファイルは、いまの版の SHELL からだけ（ほかの版の写しを掴まない）
    const hit = await (await caches.open(SHELL)).match(req, { ignoreSearch: true });
    return hit || fetch(req);
  })());
});
