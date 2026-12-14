// Expo Go TUNNEL QR'ı: çalışan Expo sunucusundan tunnel adresini okur,
// expo-go-qr.png üretir ve ekranda açar. expo-go.ps1 bunu arka planda başlatır.
// Kullanım: node scripts/tunnel-qr.mjs <port>      (QR_NO_OPEN=1 → resmi açma)
//
// Neden tunnel: ev modemi Wi-Fi'daki cihazların birbirini görmesini engelliyor,
// bu yüzden telefon --lan adresine (192.168.x.x) ulaşamıyor. Tunnel internet
// üzerinden bağlar; Expo hesabına giriş (npx expo login) yeterli. Adres her
// açılışta değişir, o yüzden sabit QR olamaz — her seferinde bu betik üretir.
import { exec } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import QRCode from "qrcode";

const PORT = Number(process.argv[2] || 8081);
// Dosya adı uygulamanın adını taşır: birkaç uygulama aynı anda açıkken hangi
// QR penceresinin hangisine ait olduğu başlıktan anlaşılsın ("QR - Işıltı.png").
let appName = "uygulama";
try {
  appName = JSON.parse(readFileSync(new URL("../app.json", import.meta.url), "utf8")).expo.name;
} catch {
  // app.json yoksa genel ad
}
const OUT = fileURLToPath(new URL(`../QR - ${appName.replace(/[<>:"/\\|?*]/g, "")}.png`, import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const isTunnelHost = (h) => /\.(trycloudflare\.com|expo\.app|exp\.direct)$/i.test(h);

// Manifest'teki hostUri, tunnel hazır olunca tunnel adresini verir (öncesinde LAN IP).
async function tunnelInfo() {
  const res = await fetch(`http://127.0.0.1:${PORT}/`, {
    headers: { "expo-platform": "android", accept: "application/expo+json,application/json" },
    signal: AbortSignal.timeout(15000),
  });
  const body = await res.text();
  const m = body.match(/"hostUri"\s*:\s*"([^"]+)"/);
  if (!m || !isTunnelHost(m[1].split(":")[0])) return null;
  const b = body.match(/"launchAsset"\s*:\s*\{[^}]*?"url"\s*:\s*"([^"]+)"/);
  return { host: m[1], bundle: b ? b[1] : null };
}

// Tunnel, 30 sn'de yanıt gelmezse 504 verir; önbelleksiz ilk paket bundan uzun sürer
// ve telefonda "bağlanamadı" hatası çıkar. Bu yüzden QR'ı göstermeden önce Android ve
// iOS paketini yerelden (zaman sınırı yok) bir kez derletiyoruz.
async function warmBundles(bundleUrl) {
  if (!bundleUrl) return;
  const local = new URL(bundleUrl);
  local.protocol = "http:";
  local.host = `127.0.0.1:${PORT}`;
  for (const platform of ["android", "ios"]) {
    local.searchParams.set("platform", platform);
    try {
      const res = await fetch(local, { signal: AbortSignal.timeout(5 * 60_000) });
      await res.arrayBuffer();
      console.log(`${platform} paketi hazır (HTTP ${res.status})`);
    } catch (e) {
      console.error(`${platform} paketi ısıtılamadı: ${e.message}`);
    }
  }
}

const deadline = Date.now() + 5 * 60_000;
while (Date.now() < deadline) {
  let info = null;
  try {
    info = await tunnelInfo();
  } catch {
    // sunucu henüz ayakta değil
  }
  if (info) {
    const { host } = info;
    // Expo Go, https tunnel için "exps", http (ngrok) için "exp" şeması ister.
    const url = `${host.split(":")[0].endsWith(".exp.direct") ? "exp" : "exps"}://${host}`;
    await warmBundles(info.bundle);
    await QRCode.toFile(OUT, url, { width: 480, margin: 2 });
    console.log(`Expo Go adresi: ${url}  (QR: ${OUT})`);
    if (!process.env.QR_NO_OPEN) exec(`start "" "${OUT}"`);
    process.exit(0);
  }
  await sleep(3000);
}
console.error("Tunnel adresi 5 dakikada bulunamadı (Expo hesabına giriş yapılı mı? npx expo login)");
process.exit(1);
