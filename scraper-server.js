import express from "express";
import puppeteer from "puppeteer-extra";
import StealthPlugin from "puppeteer-extra-plugin-stealth";
import fs from "fs";
import path from "path";
import os from "os";
import antiBot from "./lib/anti-bot-config.js";

// Configuration anti-détection Stealth
puppeteer.use(StealthPlugin());

// Configuration du niveau de debug
antiBot.setDebugLevel(antiBot.DEBUG_LEVELS.INFO);

const app = express();
app.use(express.json());

// ============================================
// DÉTECTION CROSS-PLATFORM DU CHROME
// ============================================

function getChromePath() {
  const platform = os.platform();

  antiBot.log(antiBot.DEBUG_LEVELS.DEBUG, "CHROME_PATH", `Detecting Chrome on platform: ${platform}`);

  const paths = {
    darwin: [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Chromium.app/Contents/MacOS/Chromium",
      `${process.env.HOME}/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`,
    ],
    win32: [
      "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
      "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
      `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
      `${process.env.PROGRAMFILES}\\Google\\Chrome\\Application\\chrome.exe`,
    ],
    linux: [
      "/usr/bin/google-chrome",
      "/usr/bin/google-chrome-stable",
      "/usr/bin/chromium",
      "/usr/bin/chromium-browser",
      "/snap/bin/chromium",
    ],
  };

  const platformPaths = paths[platform] || [];

  for (const chromePath of platformPaths) {
    if (fs.existsSync(chromePath)) {
      antiBot.log(antiBot.DEBUG_LEVELS.INFO, "CHROME_PATH", `✅ Found Chrome at: ${chromePath}`);
      return chromePath;
    }
  }

  antiBot.log(antiBot.DEBUG_LEVELS.WARN, "CHROME_PATH", "No Chrome path found, using system default");
  return null; // Puppeteer will use default
}

// ============================================
// ENDPOINT SCRAPING
// ============================================

app.post("/scrape", async (req, res) => {
  const startTime = Date.now();
  const { query, debugLevel, proxy } = req.body;

  // Permettre le changement du niveau de debug à la volée
  if (debugLevel) {
    antiBot.setDebugLevel(antiBot.DEBUG_LEVELS[debugLevel] || antiBot.DEBUG_LEVELS.INFO);
  }

  antiBot.log(antiBot.DEBUG_LEVELS.INFO, "SCRAPE_START", `🔎 Starting Puppeteer scrape for: "${query}"`);

  let browser;
  let page;

  try {
    // Générer un fingerprint aléatoire réaliste
    const fingerprint = antiBot.generateFingerprint();

    antiBot.log(antiBot.DEBUG_LEVELS.DEBUG, "FINGERPRINT", "Generated browser fingerprint", {
      viewport: `${fingerprint.viewport.width}x${fingerprint.viewport.height}`,
      timezone: fingerprint.timezone,
      platform: fingerprint.userAgent.platform
    });

    // Configuration du lancement de Chrome
    const launchOptions = {
      headless: false, // headless=false est plus difficile à détecter
      executablePath: getChromePath(),
      dumpio: false, // Désactiver pour réduire le bruit
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-blink-features=AutomationControlled",
        "--disable-features=IsolateOrigins,site-per-process",
        `--window-size=${fingerprint.viewport.width},${fingerprint.viewport.height}`,
        "--disable-infobars",
        "--disable-web-security",
        "--disable-features=VizDisplayCompositor",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-popup-blocking",
        // Langue aléatoire
        `--lang=${fingerprint.language.locale}`,
      ],
    };

    // Ajouter proxy si fourni
    if (proxy) {
      const proxyUrl = antiBot.formatProxyForPuppeteer(proxy);
      if (proxyUrl) {
        launchOptions.args.push(`--proxy-server=${proxyUrl}`);
        antiBot.log(antiBot.DEBUG_LEVELS.INFO, "PROXY", `Using proxy: ${proxyUrl}`);
      }
    }

    antiBot.log(antiBot.DEBUG_LEVELS.DEBUG, "BROWSER", "Launching Chrome with stealth mode...");
    browser = await puppeteer.launch(launchOptions);

    // Listener d'erreurs internes
    browser.on("disconnected", () => {
      antiBot.log(antiBot.DEBUG_LEVELS.ERROR, "BROWSER", "❌ Chrome disconnected or crashed!");
    });

    page = await browser.newPage();

    // Écouter les erreurs de la page
    page.on("error", (err) => {
      antiBot.log(antiBot.DEBUG_LEVELS.ERROR, "PAGE_ERROR", `Page error: ${err.message}`);
    });

    page.on("pageerror", (err) => {
      antiBot.log(antiBot.DEBUG_LEVELS.ERROR, "PAGE_ERROR", `Browser error: ${err.message}`);
    });

    // ============================================
    // APPLICATION DU FINGERPRINT
    // ============================================

    // Set User Agent
    await page.setUserAgent(fingerprint.userAgent.ua);

    // Set Viewport
    await page.setViewport({
      width: fingerprint.viewport.width,
      height: fingerprint.viewport.height,
      deviceScaleFactor: 1,
      hasTouch: false,
      isLandscape: fingerprint.viewport.width > fingerprint.viewport.height,
      isMobile: false,
    });

    // Set Timezone
    await page.emulateTimezone(fingerprint.timezone);

    // Set Locale & Language
    await page.setExtraHTTPHeaders({
      "Accept-Language": fingerprint.language.acceptLanguage,
    });

    // Override navigator properties pour éviter la détection
    await page.evaluateOnNewDocument((fingerprint) => {
      // Override navigator.webdriver
      Object.defineProperty(navigator, 'webdriver', {
        get: () => false,
      });

      // Override navigator.platform
      Object.defineProperty(navigator, 'platform', {
        get: () => fingerprint.platform,
      });

      // Override navigator.vendor
      if (fingerprint.vendor) {
        Object.defineProperty(navigator, 'vendor', {
          get: () => fingerprint.vendor,
        });
      }

      // Override navigator.hardwareConcurrency
      Object.defineProperty(navigator, 'hardwareConcurrency', {
        get: () => fingerprint.hardwareConcurrency,
      });

      // Override navigator.deviceMemory
      Object.defineProperty(navigator, 'deviceMemory', {
        get: () => fingerprint.deviceMemory,
      });

      // Override WebGL vendor & renderer
      const getParameter = WebGLRenderingContext.prototype.getParameter;
      WebGLRenderingContext.prototype.getParameter = function(parameter) {
        if (parameter === 37445) {
          return fingerprint.webglVendor;
        }
        if (parameter === 37446) {
          return fingerprint.webglRenderer;
        }
        return getParameter.apply(this, arguments);
      };

      // Override languages
      Object.defineProperty(navigator, 'languages', {
        get: () => [fingerprint.locale, 'en'],
      });

      // Override plugins (fake some common plugins)
      Object.defineProperty(navigator, 'plugins', {
        get: () => [
          {
            0: { type: "application/x-google-chrome-pdf", suffixes: "pdf", description: "Portable Document Format" },
            description: "Portable Document Format",
            filename: "internal-pdf-viewer",
            length: 1,
            name: "Chrome PDF Plugin"
          },
          {
            0: { type: "application/pdf", suffixes: "pdf", description: "Portable Document Format" },
            description: "Portable Document Format",
            filename: "mhjfbmdgcfjbbpaeojofohoefgiehjai",
            length: 1,
            name: "Chrome PDF Viewer"
          }
        ],
      });

      // Override permissions
      const originalQuery = window.navigator.permissions.query;
      window.navigator.permissions.query = (parameters) => (
        parameters.name === 'notifications' ?
          Promise.resolve({ state: Notification.permission }) :
          originalQuery(parameters)
      );

      // Override chrome object
      window.chrome = {
        runtime: {},
      };
    }, {
      platform: fingerprint.userAgent.platform,
      vendor: fingerprint.userAgent.vendor,
      hardwareConcurrency: fingerprint.hardwareConcurrency,
      deviceMemory: fingerprint.deviceMemory,
      webglVendor: fingerprint.webgl.vendor,
      webglRenderer: fingerprint.webgl.renderer,
      locale: fingerprint.language.locale
    });

    // Charger les cookies précédents si disponibles
    const storedCookies = antiBot.getCookies('google.com');
    if (storedCookies) {
      await page.setCookie(...storedCookies.map(c => ({
        name: c.name,
        value: c.value,
        domain: '.google.com'
      })));
      antiBot.log(antiBot.DEBUG_LEVELS.DEBUG, "COOKIES", `Loaded ${storedCookies.length} cookies`);
    }

    // ============================================
    // NAVIGATION VERS GOOGLE
    // ============================================

    const num = Math.floor(Math.random() * 3) + 9; // 9-11 résultats
    const url = `https://www.google.com/search?q=${encodeURIComponent(query)}&hl=fr&gl=fr&num=${num}`;

    antiBot.log(antiBot.DEBUG_LEVELS.DEBUG, "NAVIGATION", `Navigating to: ${url}`);

    // Ajouter un délai humain avant la navigation
    await antiBot.sleep(antiBot.getRandomDelay(500, 1500));

    try {
      await page.goto(url, {
        waitUntil: "domcontentloaded",
        timeout: 30000,
      });
      antiBot.log(antiBot.DEBUG_LEVELS.INFO, "NAVIGATION", "✅ Page loaded successfully");
    } catch (e) {
      antiBot.log(antiBot.DEBUG_LEVELS.ERROR, "NAVIGATION", `Navigation error: ${e.message}`);
      throw e;
    }

    // Attendre un délai humain pour que la page se stabilise
    await antiBot.sleep(antiBot.getRandomDelay(1000, 2000));

    // ============================================
    // VÉRIFICATION DE BLOCAGE
    // ============================================

    const html = await page.content();

    if (antiBot.detectBlocking(html, url)) {
      antiBot.log(antiBot.DEBUG_LEVELS.ERROR, "BLOCKING", "⛔ Google blocking detected!");

      // Sauvegarder screenshot du blocage
      const screenshotPath = antiBot.getCrossPlafformPath(
        antiBot.getCrossPlafformTempDir(),
        `blocked_${Date.now()}.png`
      );
      await page.screenshot({ path: screenshotPath, fullPage: true });
      antiBot.log(antiBot.DEBUG_LEVELS.INFO, "SCREENSHOT", `Blocking screenshot saved: ${screenshotPath}`);

      throw new Error('BLOCKED_BY_GOOGLE');
    }

    // Screenshot debug optionnel
    if (debugLevel === 'DEBUG' || debugLevel === 'TRACE') {
      const screenshotPath = antiBot.getCrossPlafformPath(
        antiBot.getCrossPlafformTempDir(),
        `debug_${Date.now()}.png`
      );
      await page.screenshot({ path: screenshotPath, fullPage: false });
      antiBot.log(antiBot.DEBUG_LEVELS.DEBUG, "SCREENSHOT", `Debug screenshot saved: ${screenshotPath}`);
    }

    // ============================================
    // EXTRACTION DES RÉSULTATS
    // ============================================

    antiBot.log(antiBot.DEBUG_LEVELS.DEBUG, "EXTRACTION", "Extracting search results...");

    const results = await page.evaluate(() => {
      const SELECTORS = "div.g, div.tF2Cxc, .MjjYud, .hlcw0c";
      const els = document.querySelectorAll(SELECTORS);

      const out = [];
      els.forEach((el, idx) => {
        const titleEl = el.querySelector("h3");
        const linkEl = el.querySelector("a");
        const snippetEl = el.querySelector(".VwiC3b") || el.querySelector(".lEBKkf");

        if (titleEl && linkEl) {
          out.push({
            position: idx + 1,
            title: titleEl.innerText || "",
            link: linkEl.href || "",
            snippet: snippetEl?.innerText || "",
          });
        }
      });

      return out;
    });

    antiBot.log(antiBot.DEBUG_LEVELS.INFO, "EXTRACTION", `✅ Extracted ${results.length} results`);

    // Sauvegarder les cookies
    const cookies = await page.cookies();
    antiBot.saveCookies('google.com', cookies);

    // Fermer le navigateur
    await browser.close();

    const duration = Date.now() - startTime;

    antiBot.log(antiBot.DEBUG_LEVELS.INFO, "SCRAPE_SUCCESS", `✅ Scrape completed in ${duration}ms`, {
      resultsCount: results.length,
      duration: `${duration}ms`
    });

    return res.json({
      success: true,
      query,
      results,
      metadata: {
        scrapeDuration: duration,
        resultsCount: results.length,
        timestamp: new Date().toISOString(),
        fingerprint: {
          viewport: `${fingerprint.viewport.width}x${fingerprint.viewport.height}`,
          timezone: fingerprint.timezone,
          locale: fingerprint.language.locale
        }
      }
    });

  } catch (err) {
    const duration = Date.now() - startTime;

    antiBot.log(antiBot.DEBUG_LEVELS.ERROR, "SCRAPE_ERROR", `❌ Scrape failed after ${duration}ms`, {
      error: err.message,
      stack: err.stack
    });

    if (browser) {
      try {
        await browser.close();
      } catch (closeErr) {
        antiBot.log(antiBot.DEBUG_LEVELS.ERROR, "BROWSER", `Failed to close browser: ${closeErr.message}`);
      }
    }

    return res.status(500).json({
      success: false,
      error: err.message,
      metadata: {
        failedAfter: duration,
        timestamp: new Date().toISOString()
      }
    });
  }
});

// ============================================
// ENDPOINT HEALTH CHECK
// ============================================

app.get("/health", (req, res) => {
  const platformInfo = antiBot.getPlatformInfo();
  res.json({
    status: "ok",
    platform: platformInfo.platform,
    chromePath: getChromePath(),
    timestamp: new Date().toISOString()
  });
});

// ============================================
// DÉMARRAGE DU SERVEUR
// ============================================

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  antiBot.log(antiBot.DEBUG_LEVELS.INFO, "SERVER", `🚀 Scraper server running on http://localhost:${PORT}`);
  antiBot.getPlatformInfo();
  antiBot.log(antiBot.DEBUG_LEVELS.INFO, "CHROME", `Chrome executable: ${getChromePath() || "system default"}`);
});
