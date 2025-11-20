/**
 * Exemples d'utilisation du SERP Scraper amélioré avec anti-détection
 * Compatible Mac, Windows, Linux
 */

import antiBot from '../lib/anti-bot-config.js';
import { scrapeSerpBrowser } from '../lib/scrape-serp-browser.js';

// ============================================
// EXEMPLE 1: Configuration des proxies
// ============================================

export function example1_configureProxies() {
  console.log("\n=== EXEMPLE 1: Configuration des proxies ===\n");

  // Configurer une liste de proxies
  antiBot.setProxies([
    {
      host: "proxy1.example.com",
      port: 8080,
      username: "user1",
      password: "pass1",
      protocol: "http"
    },
    {
      host: "proxy2.example.com",
      port: 1080,
      protocol: "socks5"
    },
    {
      host: "proxy3.example.com",
      port: 3128,
      username: "user3",
      password: "pass3",
      protocol: "https"
    }
  ]);

  // Obtenir le prochain proxy (rotation automatique)
  const proxy1 = antiBot.getNextProxy();
  console.log("Proxy 1 (next):", proxy1);

  const proxy2 = antiBot.getNextProxy();
  console.log("Proxy 2 (next):", proxy2);

  // Obtenir un proxy aléatoire
  const randomProxy = antiBot.getRandomProxy();
  console.log("Proxy aléatoire:", randomProxy);

  // Formater pour Puppeteer
  const puppeteerProxy = antiBot.formatProxyForPuppeteer(proxy1);
  console.log("Format Puppeteer:", puppeteerProxy);

  // Formater pour Fetch
  const fetchProxy = antiBot.formatProxyForFetch(proxy1);
  console.log("Format Fetch:", fetchProxy);
}

// ============================================
// EXEMPLE 2: Niveaux de debug
// ============================================

export function example2_debugLevels() {
  console.log("\n=== EXEMPLE 2: Niveaux de debug ===\n");

  // Test de tous les niveaux de debug
  const levels = ['NONE', 'ERROR', 'WARN', 'INFO', 'DEBUG', 'TRACE'];

  levels.forEach(level => {
    console.log(`\n--- Testing ${level} level ---`);
    antiBot.setDebugLevel(antiBot.DEBUG_LEVELS[level]);

    // Simuler des logs à différents niveaux
    antiBot.log(antiBot.DEBUG_LEVELS.ERROR, "TEST", "This is an ERROR message");
    antiBot.log(antiBot.DEBUG_LEVELS.WARN, "TEST", "This is a WARN message");
    antiBot.log(antiBot.DEBUG_LEVELS.INFO, "TEST", "This is an INFO message");
    antiBot.log(antiBot.DEBUG_LEVELS.DEBUG, "TEST", "This is a DEBUG message");
    antiBot.log(antiBot.DEBUG_LEVELS.TRACE, "TEST", "This is a TRACE message");
  });

  // Remettre à INFO
  antiBot.setDebugLevel(antiBot.DEBUG_LEVELS.INFO);
}

// ============================================
// EXEMPLE 3: Génération de fingerprints
// ============================================

export function example3_fingerprints() {
  console.log("\n=== EXEMPLE 3: Génération de fingerprints ===\n");

  // Générer 5 fingerprints différents
  for (let i = 1; i <= 5; i++) {
    console.log(`\n--- Fingerprint ${i} ---`);
    const fp = antiBot.generateFingerprint();

    console.log("User Agent:", fp.userAgent.ua.substring(0, 60) + "...");
    console.log("Platform:", fp.userAgent.platform);
    console.log("Viewport:", `${fp.viewport.width}x${fp.viewport.height}`);
    console.log("Timezone:", fp.timezone);
    console.log("Language:", fp.language.locale);
    console.log("Hardware Concurrency:", fp.hardwareConcurrency);
    console.log("Device Memory:", fp.deviceMemory, "GB");
    console.log("WebGL Vendor:", fp.webgl.vendor);
    console.log("WebGL Renderer:", fp.webgl.renderer);
  }
}

// ============================================
// EXEMPLE 4: Headers HTTP réalistes
// ============================================

export function example4_realisticHeaders() {
  console.log("\n=== EXEMPLE 4: Headers HTTP réalistes ===\n");

  // Headers de base
  console.log("\n--- Headers basiques ---");
  const headers1 = antiBot.generateRealisticHeaders();
  console.log(JSON.stringify(headers1, null, 2));

  // Headers avec User Agent spécifique
  console.log("\n--- Headers avec UA spécifique ---");
  const ua = antiBot.getRandomUserAgent();
  const headers2 = antiBot.generateRealisticHeaders(ua);
  console.log(JSON.stringify(headers2, null, 2));

  // Headers avec Referer
  console.log("\n--- Headers avec Referer ---");
  const headers3 = antiBot.generateRealisticHeaders(null, "https://www.google.com");
  console.log(JSON.stringify(headers3, null, 2));
}

// ============================================
// EXEMPLE 5: Délais humains
// ============================================

export async function example5_humanDelays() {
  console.log("\n=== EXEMPLE 5: Délais humains ===\n");

  console.log("Génération de 10 délais humains (distribution gaussienne):");
  for (let i = 1; i <= 10; i++) {
    const delay = antiBot.getHumanDelay();
    console.log(`Délai ${i}: ${delay}ms`);
  }

  console.log("\nGénération de 10 délais aléatoires (1-3 secondes):");
  for (let i = 1; i <= 10; i++) {
    const delay = antiBot.getRandomDelay(1000, 3000);
    console.log(`Délai ${i}: ${delay}ms`);
  }

  console.log("\nTest de sleep (attente de 2 secondes)...");
  const start = Date.now();
  await antiBot.sleep(2000);
  const duration = Date.now() - start;
  console.log(`✅ Attendu 2000ms, réel: ${duration}ms`);
}

// ============================================
// EXEMPLE 6: Gestion des cookies
// ============================================

export function example6_cookieManagement() {
  console.log("\n=== EXEMPLE 6: Gestion des cookies ===\n");

  // Sauvegarder des cookies
  const cookies = [
    { name: "NID", value: "511=abc123def456" },
    { name: "CONSENT", value: "YES+FR.fr+V14+BX" },
    { name: "1P_JAR", value: "2025-11-20-15" }
  ];

  antiBot.saveCookies('google.com', cookies);
  console.log("✅ Cookies sauvegardés");

  // Récupérer les cookies
  const retrieved = antiBot.getCookies('google.com');
  console.log("\nCookies récupérés:", retrieved);

  // Vérifier l'expiration (simuler 25h plus tard)
  console.log("\nTest d'expiration (simulation)...");
  // Les cookies expirent après 24h

  // Nettoyer un domaine
  antiBot.clearCookies('google.com');
  console.log("\n✅ Cookies de google.com nettoyés");

  const afterClear = antiBot.getCookies('google.com');
  console.log("Après nettoyage:", afterClear);
}

// ============================================
// EXEMPLE 7: Détection de blocage
// ============================================

export function example7_blockDetection() {
  console.log("\n=== EXEMPLE 7: Détection de blocage ===\n");

  // Tester différents types de blocage
  const testCases = [
    {
      name: "Page normale",
      html: "<html><body><h1>Normal content</h1></body></html>",
      url: "https://google.com"
    },
    {
      name: "Captcha",
      html: "<html><body>Sorry, we have detected unusual traffic from your network</body></html>",
      url: "https://google.com"
    },
    {
      name: "reCAPTCHA",
      html: "<html><body><div class='recaptcha'>Please verify you are human</div></body></html>",
      url: "https://google.com"
    },
    {
      name: "Access Denied",
      html: "<html><body><h1>403 Forbidden - Access Denied</h1></body></html>",
      url: "https://google.com"
    },
    {
      name: "Rate Limited",
      html: "<html><body>Too many requests. Please try again later.</body></html>",
      url: "https://google.com"
    }
  ];

  testCases.forEach(testCase => {
    const isBlocked = antiBot.detectBlocking(testCase.html, testCase.url);
    console.log(`${testCase.name}: ${isBlocked ? '🔴 BLOCKED' : '✅ OK'}`);
  });
}

// ============================================
// EXEMPLE 8: Retry avec exponential backoff
// ============================================

export async function example8_retryBackoff() {
  console.log("\n=== EXEMPLE 8: Retry avec exponential backoff ===\n");

  let attemptCount = 0;

  try {
    const result = await antiBot.retryWithBackoff(
      async (attempt) => {
        attemptCount++;
        console.log(`Tentative ${attempt + 1}...`);

        // Simuler un échec pour les 3 premières tentatives
        if (attempt < 3) {
          throw new Error(`Simulated failure ${attempt + 1}`);
        }

        return { success: true, data: "Success!" };
      },
      {
        maxRetries: 5,
        initialDelay: 500,
        maxDelay: 8000,
        factor: 2,
        onRetry: async (attempt, error) => {
          console.log(`  → Retry callback: attempt ${attempt + 1}, error: ${error.message}`);
        }
      }
    );

    console.log("\n✅ Success:", result);
    console.log(`Total attempts: ${attemptCount}`);
  } catch (error) {
    console.log("\n❌ Failed after all retries:", error.message);
  }
}

// ============================================
// EXEMPLE 9: Informations cross-platform
// ============================================

export function example9_platformInfo() {
  console.log("\n=== EXEMPLE 9: Informations cross-platform ===\n");

  const platformInfo = antiBot.getPlatformInfo();
  console.log("Platform:", platformInfo);

  const tempDir = antiBot.getCrossPlafformTempDir();
  console.log("\nTemp Directory:", tempDir);

  const testPath = antiBot.getCrossPlafformPath(tempDir, "test", "screenshot.png");
  console.log("Test Path:", testPath);
}

// ============================================
// EXEMPLE 10: Scraping avec Puppeteer
// ============================================

export async function example10_puppeteerScraping() {
  console.log("\n=== EXEMPLE 10: Scraping avec Puppeteer ===\n");

  try {
    // Scraping basique
    console.log("\n--- Scraping basique ---");
    const results1 = await scrapeSerpBrowser("best restaurants paris", {
      debugLevel: 'INFO',
      headless: false,
      saveScreenshot: false
    });
    console.log(`✅ Found ${results1.length} results`);
    console.log("First result:", results1[0]);

    // Avec screenshot
    console.log("\n--- Scraping avec screenshot ---");
    const results2 = await scrapeSerpBrowser("hotels london", {
      debugLevel: 'DEBUG',
      headless: false,
      saveScreenshot: true
    });
    console.log(`✅ Found ${results2.length} results (screenshot saved)`);

    // Avec proxy (exemple, nécessite un vrai proxy)
    console.log("\n--- Scraping avec proxy ---");
    // Décommenter si vous avez un proxy réel
    /*
    const results3 = await scrapeSerpBrowser("flights paris new york", {
      debugLevel: 'INFO',
      proxy: {
        host: "proxy.example.com",
        port: 8080,
        username: "user",
        password: "pass"
      }
    });
    console.log(`✅ Found ${results3.length} results (with proxy)`);
    */

  } catch (error) {
    console.error("❌ Scraping error:", error.message);
  }
}

// ============================================
// EXEMPLE 11: Scraping HTTP (sans navigateur)
// ============================================

export async function example11_httpScraping() {
  console.log("\n=== EXEMPLE 11: Scraping HTTP (sans navigateur) ===\n");

  try {
    // Scraping via l'API HTTP
    const response = await fetch('http://localhost:3000/api/scrape', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        query: 'best sushi tokyo',
        mode: 'deep',
        debugLevel: 'INFO'
      })
    });

    const data = await response.json();
    console.log("✅ Results:", data.results.length);
    console.log("SERP Features:", data.serpFeatures);
    console.log("Metadata:", data.metadata);

  } catch (error) {
    console.error("❌ HTTP scraping error:", error.message);
  }
}

// ============================================
// RUNNER: Exécuter tous les exemples
// ============================================

export async function runAllExamples() {
  console.log("\n");
  console.log("=".repeat(60));
  console.log("  EXEMPLES D'UTILISATION DU SERP SCRAPER ANTI-BOT");
  console.log("=".repeat(60));

  // Exemples synchrones
  example1_configureProxies();
  example2_debugLevels();
  example3_fingerprints();
  example4_realisticHeaders();
  example6_cookieManagement();
  example7_blockDetection();
  example9_platformInfo();

  // Exemples asynchrones
  await example5_humanDelays();
  await example8_retryBackoff();

  // Exemples de scraping (commentés par défaut)
  // Décommenter pour tester le scraping réel
  /*
  await example10_puppeteerScraping();
  await example11_httpScraping();
  */

  console.log("\n");
  console.log("=".repeat(60));
  console.log("  ✅ TOUS LES EXEMPLES TERMINÉS");
  console.log("=".repeat(60));
  console.log("\n");
}

// Exécuter si appelé directement
if (import.meta.url === `file://${process.argv[1]}`) {
  runAllExamples().catch(console.error);
}
