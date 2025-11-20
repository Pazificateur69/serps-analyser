import express from "express";
import puppeteer from "puppeteer-extra";
import StealthPlugin from "puppeteer-extra-plugin-stealth";
import fs from "fs";

puppeteer.use(StealthPlugin());

const app = express();
app.use(express.json());

app.post("/scrape", async (req, res) => {
  const { query } = req.body;

  console.log("====================================================");
  console.log("🔎 NOUVELLE REQUÊTE DE SCRAPING :", query);
  console.log("====================================================");

  let browser;

  try {
    console.log("🟦 [DEBUG] Lancement de Chrome via Puppeteer…");

    browser = await puppeteer.launch({
      headless: false,
      executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      dumpio: true, // <--- STREAM DES LOGS INTERNE DU BROWSER
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
        "--disable-infobars",
        "--window-size=1920,1080",
        "--enable-logging",
        "--v=1",
      ],
    });

    console.log("🟩 [DEBUG] Chrome lancé avec succès.");

    // Listener d’erreurs internes
    browser.on("disconnected", () => {
      console.log("❌ [CRASH] Chrome s’est fermé ou a crashé !");
    });

    const page = await browser.newPage();

    page.on("error", (err) => console.log("❌ [PAGE ERROR] :", err));
    page.on("pageerror", (err) => console.log("❌ [BROWSER PAGE ERROR] :", err));
    page.on("console", (msg) => console.log("🟧 [BROWSER CONSOLE] :", msg.text()));

    console.log("🟦 [DEBUG] Ouverture de la page Google…");

    await page.setUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
    );

    const url = `https://www.google.com/search?q=${encodeURIComponent(query)}&hl=fr&gl=fr&num=10`;

    console.log("🌐 [DEBUG] URL =", url);

    try {
      await page.goto(url, {
        waitUntil: "domcontentloaded",
        timeout: 20000,
      });
      console.log("🟩 [DEBUG] Page chargée.");
    } catch (e) {
      console.log("❌ [DEBUG] ERREUR PAGE.goto :", e.toString());
    }

    // Dump du HTML brut
    try {
      const html = await page.content();
      console.log("🟫 [DEBUG] HTML DUMP (0-500 chars) :\n", html.substring(0, 500));
    } catch (e) {
      console.log("❌ [DEBUG] Impossible de récupérer page.content() :", e.toString());
    }

    // Screenshot debug
    try {
      await page.screenshot({ path: "debug_screenshot.png" });
      console.log("📸 [DEBUG] Screenshot enregistré sous debug_screenshot.png");
    } catch (e) {
      console.log("❌ [DEBUG] Screenshot impossible :", e.toString());
    }

    console.log("🔍 [DEBUG] Extraction des résultats…");

    const results = await page.evaluate(() => {
      const SELECTORS = "div.g, div.tF2Cxc, .MjjYud, .hlcw0c";
      const els = document.querySelectorAll(SELECTORS);

      const out = [];
      els.forEach((el, idx) => {
        out.push({
          position: idx + 1,
          title: el.querySelector("h3")?.innerText || "",
          link: el.querySelector("a")?.href || "",
          snippet:
            el.querySelector(".VwiC3b")?.innerText ||
            el.querySelector(".lEBKkf")?.innerText ||
            "",
        });
      });
      return out;
    });

    console.log("📊 [DEBUG] Nombre de résultats extraits :", results.length);

    await browser.close();

    return res.json({
      success: true,
      query,
      results,
    });

  } catch (err) {
    console.log("❌ [ERREUR GLOBALE SCRAPER] :", err);

    if (browser) {
      try {
        await browser.close();
      } catch {}
    }

    return res.status(500).json({
      success: false,
      error: err.toString(),
    });
  }
});

app.listen(4000, () => {
  console.log("🚀 Scraper server is running on http://localhost:4000");
});
