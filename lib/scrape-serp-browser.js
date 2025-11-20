import puppeteer from "puppeteer-extra";
import StealthPlugin from "puppeteer-extra-plugin-stealth";

// Activation du mode stealth
puppeteer.use(StealthPlugin());

export async function scrapeSerpBrowser(query) {
  console.log("🕵️‍♂️ [STEALTH] Scraping :", query);

  // Lancement Chrome réel (pas headless)
  const browser = await puppeteer.launch({
    headless: false,        // 🚀 IMPORTANT : Google ne peut plus détecter le bot
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--window-size=1920,1080",
    ],
  });

  const page = await browser.newPage();

  await page.setUserAgent(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
  );

  const url = `https://www.google.com/search?q=${encodeURIComponent(
    query
  )}&hl=fr&gl=fr&num=10&safe=active`;

  console.log("🌐 URL →", url);

  await page.goto(url, { waitUntil: "domcontentloaded" });

  // Debug HTML
  const html = await page.content();
  console.log("🧩 [DEBUG HTML 0-300 chars] :\n", html.slice(0, 300));

  // Attente des résultats web
  await page.waitForSelector("h3", { timeout: 7000 }).catch(() => {
    console.log("⚠️ Aucun h3 trouvé.");
  });

  // Extraction
  const results = await page.evaluate(() => {
    const SEL = "div.g, div.tF2Cxc, .MjjYud, .hlcw0c";
    const els = document.querySelectorAll(SEL);
    const out = [];

    els.forEach((el, idx) => {
      const title = el.querySelector("h3")?.innerText || "";
      const link = el.querySelector("a")?.href || "";
      const snippet =
        el.querySelector(".VwiC3b")?.innerText ||
        el.querySelector(".lEBKkf")?.innerText ||
        "";

      if (title && link) {
        out.push({
          position: idx + 1,
          title,
          link,
          snippet,
        });
      }
    });

    return out;
  });

  console.log("📊 Nombre de résultats :", results.length);

  await browser.close();
  return results;
}
