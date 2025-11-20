import puppeteer from "puppeteer-extra";
import StealthPlugin from "puppeteer-extra-plugin-stealth";
import antiBot from "./anti-bot-config.js";
import os from "os";
import fs from "fs";

// Activation du mode stealth
puppeteer.use(StealthPlugin());

// Configuration du niveau de debug
antiBot.setDebugLevel(antiBot.DEBUG_LEVELS.INFO);

/**
 * Détection cross-platform du chemin Chrome
 */
function getChromePath() {
  const platform = os.platform();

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
      return chromePath;
    }
  }

  return null; // Puppeteer will use default
}

/**
 * Scrape Google SERP avec Puppeteer et anti-détection avancée
 * @param {string} query - La requête de recherche
 * @param {object} options - Options de scraping
 * @returns {Promise<Array>} - Résultats de recherche
 */
export async function scrapeSerpBrowser(query, options = {}) {
  const {
    proxy = null,
    debugLevel = 'INFO',
    headless = false,
    saveScreenshot = false
  } = options;

  const startTime = Date.now();

  // Permettre le changement du niveau de debug
  if (debugLevel) {
    antiBot.setDebugLevel(antiBot.DEBUG_LEVELS[debugLevel] || antiBot.DEBUG_LEVELS.INFO);
  }

  antiBot.log(antiBot.DEBUG_LEVELS.INFO, "SCRAPE_START", `🕵️‍♂️ Starting browser scrape for: "${query}"`);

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
      headless: headless,
      executablePath: getChromePath(),
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-blink-features=AutomationControlled",
        "--disable-features=IsolateOrigins,site-per-process",
        `--window-size=${fingerprint.viewport.width},${fingerprint.viewport.height}`,
        "--disable-infobars",
        "--no-first-run",
        "--no-default-browser-check",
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

    page = await browser.newPage();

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
    });

    // Set Timezone
    await page.emulateTimezone(fingerprint.timezone);

    // Set Locale & Language
    await page.setExtraHTTPHeaders({
      "Accept-Language": fingerprint.language.acceptLanguage,
    });

    // Override navigator properties pour éviter la détection
    await page.evaluateOnNewDocument((fp) => {
      // Override navigator.webdriver
      Object.defineProperty(navigator, 'webdriver', {
        get: () => false,
      });

      // Override navigator.platform
      Object.defineProperty(navigator, 'platform', {
        get: () => fp.platform,
      });

      // Override navigator.vendor
      if (fp.vendor) {
        Object.defineProperty(navigator, 'vendor', {
          get: () => fp.vendor,
        });
      }

      // Override navigator.hardwareConcurrency
      Object.defineProperty(navigator, 'hardwareConcurrency', {
        get: () => fp.hardwareConcurrency,
      });

      // Override navigator.deviceMemory
      Object.defineProperty(navigator, 'deviceMemory', {
        get: () => fp.deviceMemory,
      });

      // Override WebGL
      const getParameter = WebGLRenderingContext.prototype.getParameter;
      WebGLRenderingContext.prototype.getParameter = function(parameter) {
        if (parameter === 37445) return fp.webglVendor;
        if (parameter === 37446) return fp.webglRenderer;
        return getParameter.apply(this, arguments);
      };

      // Override languages
      Object.defineProperty(navigator, 'languages', {
        get: () => [fp.locale, 'en'],
      });

      // Override chrome object
      window.chrome = { runtime: {} };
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

    await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });

    antiBot.log(antiBot.DEBUG_LEVELS.INFO, "NAVIGATION", "✅ Page loaded successfully");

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

    // Debug HTML si demandé
    if (debugLevel === 'DEBUG' || debugLevel === 'TRACE') {
      antiBot.log(antiBot.DEBUG_LEVELS.DEBUG, "HTML", `HTML snippet: ${html.substring(0, 300)}`);
    }

    // Screenshot debug optionnel
    if (saveScreenshot || debugLevel === 'DEBUG' || debugLevel === 'TRACE') {
      const screenshotPath = antiBot.getCrossPlafformPath(
        antiBot.getCrossPlafformTempDir(),
        `debug_${Date.now()}.png`
      );
      await page.screenshot({ path: screenshotPath });
      antiBot.log(antiBot.DEBUG_LEVELS.DEBUG, "SCREENSHOT", `Screenshot saved: ${screenshotPath}`);
    }

    // Attendre les résultats
    await page.waitForSelector("h3", { timeout: 7000 }).catch(() => {
      antiBot.log(antiBot.DEBUG_LEVELS.WARN, "SELECTOR", "⚠️ No h3 elements found");
    });

    // ============================================
    // EXTRACTION DES RÉSULTATS
    // ============================================

    antiBot.log(antiBot.DEBUG_LEVELS.DEBUG, "EXTRACTION", "Extracting search results...");

    const results = await page.evaluate(() => {
      const SEL = "div.g, div.tF2Cxc, .MjjYud, .hlcw0c";
      const els = document.querySelectorAll(SEL);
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

    await browser.close();

    const duration = Date.now() - startTime;

    antiBot.log(antiBot.DEBUG_LEVELS.INFO, "SCRAPE_SUCCESS", `✅ Scrape completed in ${duration}ms`, {
      resultsCount: results.length,
      duration: `${duration}ms`
    });

    return results;

  } catch (error) {
    const duration = Date.now() - startTime;

    antiBot.log(antiBot.DEBUG_LEVELS.ERROR, "SCRAPE_ERROR", `❌ Scrape failed after ${duration}ms`, {
      error: error.message,
      stack: error.stack
    });

    if (browser) {
      try {
        await browser.close();
      } catch (closeErr) {
        antiBot.log(antiBot.DEBUG_LEVELS.ERROR, "BROWSER", `Failed to close browser: ${closeErr.message}`);
      }
    }

    throw error;
  }
}
