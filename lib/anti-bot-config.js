/**
 * Module Anti-Bot pour éviter la détection par Google
 * Compatible Mac, Windows, Linux
 */

import os from 'os';
import path from 'path';

// ============================================
// LOGGING & DEBUG SYSTEM
// ============================================

const DEBUG_LEVELS = {
  NONE: 0,
  ERROR: 1,
  WARN: 2,
  INFO: 3,
  DEBUG: 4,
  TRACE: 5
};

let currentDebugLevel = DEBUG_LEVELS.INFO;

export function setDebugLevel(level) {
  currentDebugLevel = level;
}

export function log(level, category, message, data = null) {
  if (level > currentDebugLevel) return;

  const timestamp = new Date().toISOString();
  const prefix = {
    [DEBUG_LEVELS.ERROR]: '❌',
    [DEBUG_LEVELS.WARN]: '⚠️',
    [DEBUG_LEVELS.INFO]: 'ℹ️',
    [DEBUG_LEVELS.DEBUG]: '🔍',
    [DEBUG_LEVELS.TRACE]: '📝'
  }[level] || 'ℹ️';

  const logMessage = `${prefix} [${timestamp}] [${category}] ${message}`;
  console.log(logMessage);

  if (data) {
    console.log(JSON.stringify(data, null, 2));
  }
}

// ============================================
// USER AGENTS - LARGE POOL
// ============================================

const USER_AGENTS = [
  // Chrome Windows
  {
    ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    platform: "Win32",
    vendor: "Google Inc.",
    brands: [
      { brand: "Google Chrome", version: "131" },
      { brand: "Chromium", version: "131" },
      { brand: "Not_A Brand", version: "24" }
    ]
  },
  {
    ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
    platform: "Win32",
    vendor: "Google Inc.",
    brands: [
      { brand: "Google Chrome", version: "130" },
      { brand: "Chromium", version: "130" },
      { brand: "Not_A Brand", version: "24" }
    ]
  },
  {
    ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36",
    platform: "Win32",
    vendor: "Google Inc.",
    brands: [
      { brand: "Google Chrome", version: "129" },
      { brand: "Chromium", version: "129" },
      { brand: "Not_A Brand", version: "24" }
    ]
  },
  // Chrome Mac
  {
    ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    platform: "MacIntel",
    vendor: "Google Inc.",
    brands: [
      { brand: "Google Chrome", version: "131" },
      { brand: "Chromium", version: "131" },
      { brand: "Not_A Brand", version: "24" }
    ]
  },
  {
    ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
    platform: "MacIntel",
    vendor: "Google Inc.",
    brands: [
      { brand: "Google Chrome", version: "130" },
      { brand: "Chromium", version: "130" },
      { brand: "Not_A Brand", version: "24" }
    ]
  },
  // Safari Mac
  {
    ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15",
    platform: "MacIntel",
    vendor: "Apple Computer, Inc."
  },
  {
    ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7_1) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1.1 Safari/605.1.15",
    platform: "MacIntel",
    vendor: "Apple Computer, Inc."
  },
  {
    ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15",
    platform: "MacIntel",
    vendor: "Apple Computer, Inc."
  },
  // Firefox Windows
  {
    ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:132.0) Gecko/20100101 Firefox/132.0",
    platform: "Win32",
    vendor: ""
  },
  {
    ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:131.0) Gecko/20100101 Firefox/131.0",
    platform: "Win32",
    vendor: ""
  },
  {
    ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:130.0) Gecko/20100101 Firefox/130.0",
    platform: "Win32",
    vendor: ""
  },
  // Firefox Mac
  {
    ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:132.0) Gecko/20100101 Firefox/132.0",
    platform: "MacIntel",
    vendor: ""
  },
  {
    ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:131.0) Gecko/20100101 Firefox/131.0",
    platform: "MacIntel",
    vendor: ""
  },
  // Edge Windows
  {
    ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
    platform: "Win32",
    vendor: "Google Inc.",
    brands: [
      { brand: "Microsoft Edge", version: "131" },
      { brand: "Chromium", version: "131" },
      { brand: "Not_A Brand", version: "24" }
    ]
  },
  {
    ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0",
    platform: "Win32",
    vendor: "Google Inc.",
    brands: [
      { brand: "Microsoft Edge", version: "130" },
      { brand: "Chromium", version: "130" },
      { brand: "Not_A Brand", version: "24" }
    ]
  },
  // Chrome Linux
  {
    ua: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    platform: "Linux x86_64",
    vendor: "Google Inc.",
    brands: [
      { brand: "Google Chrome", version: "131" },
      { brand: "Chromium", version: "131" },
      { brand: "Not_A Brand", version: "24" }
    ]
  },
  {
    ua: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
    platform: "Linux x86_64",
    vendor: "Google Inc.",
    brands: [
      { brand: "Google Chrome", version: "130" },
      { brand: "Chromium", version: "130" },
      { brand: "Not_A Brand", version: "24" }
    ]
  },
  // Firefox Linux
  {
    ua: "Mozilla/5.0 (X11; Linux x86_64; rv:132.0) Gecko/20100101 Firefox/132.0",
    platform: "Linux x86_64",
    vendor: ""
  },
  {
    ua: "Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:131.0) Gecko/20100101 Firefox/131.0",
    platform: "Linux x86_64",
    vendor: ""
  }
];

// ============================================
// LANGUAGES & LOCALES
// ============================================

const LANGUAGES = [
  { acceptLanguage: "fr-FR,fr;q=0.9,en;q=0.8", locale: "fr-FR" },
  { acceptLanguage: "en-US,en;q=0.9", locale: "en-US" },
  { acceptLanguage: "en-GB,en;q=0.9", locale: "en-GB" },
  { acceptLanguage: "de-DE,de;q=0.9,en;q=0.8", locale: "de-DE" },
  { acceptLanguage: "es-ES,es;q=0.9,en;q=0.8", locale: "es-ES" },
  { acceptLanguage: "it-IT,it;q=0.9,en;q=0.8", locale: "it-IT" },
  { acceptLanguage: "pt-PT,pt;q=0.9,en;q=0.8", locale: "pt-PT" },
  { acceptLanguage: "nl-NL,nl;q=0.9,en;q=0.8", locale: "nl-NL" }
];

// ============================================
// TIMEZONES
// ============================================

const TIMEZONES = [
  "Europe/Paris",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
  "America/Chicago",
  "Europe/Berlin",
  "Europe/Madrid",
  "Europe/Rome",
  "Europe/Amsterdam",
  "Australia/Sydney"
];

// ============================================
// VIEWPORT SIZES (realistic resolutions)
// ============================================

const VIEWPORTS = [
  { width: 1920, height: 1080 },
  { width: 1366, height: 768 },
  { width: 1536, height: 864 },
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
  { width: 1680, height: 1050 },
  { width: 1600, height: 900 }
];

// ============================================
// HELPER FUNCTIONS
// ============================================

function randomChoice(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ============================================
// HUMAN-LIKE TIMING
// ============================================

export function getRandomDelay(min = 1000, max = 3000) {
  return randomInt(min, max);
}

export function getHumanDelay() {
  // Human-like delays between 2-8 seconds with gaussian distribution
  const delays = [2000, 2500, 3000, 3500, 4000, 4500, 5000, 5500, 6000, 7000, 8000];
  // Weight towards middle values (more realistic)
  const weights = [5, 10, 15, 20, 25, 20, 15, 10, 5, 3, 2];

  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let random = Math.random() * totalWeight;

  for (let i = 0; i < delays.length; i++) {
    random -= weights[i];
    if (random <= 0) return delays[i];
  }

  return delays[delays.length - 1];
}

export async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ============================================
// USER AGENT GENERATION
// ============================================

export function getRandomUserAgent() {
  const agent = randomChoice(USER_AGENTS);
  log(DEBUG_LEVELS.DEBUG, "USER_AGENT", `Selected: ${agent.ua.substring(0, 50)}...`);
  return agent;
}

// ============================================
// HEADERS GENERATION
// ============================================

export function generateRealisticHeaders(userAgent = null, referer = null) {
  const agent = userAgent || getRandomUserAgent();
  const language = randomChoice(LANGUAGES);

  const headers = {
    "User-Agent": agent.ua,
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
    "Accept-Language": language.acceptLanguage,
    "Accept-Encoding": "gzip, deflate, br, zstd",
    "DNT": "1",
    "Connection": "keep-alive",
    "Upgrade-Insecure-Requests": "1",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": referer ? "same-origin" : "none",
    "Sec-Fetch-User": "?1",
    "Cache-Control": "max-age=0",
    "TE": "trailers"
  };

  // Add Chrome-specific headers
  if (agent.brands && agent.brands.length > 0) {
    const brandsString = agent.brands.map(b => `"${b.brand}";v="${b.version}"`).join(", ");
    headers["sec-ch-ua"] = brandsString;
    headers["sec-ch-ua-mobile"] = "?0";
    headers["sec-ch-ua-platform"] = `"${agent.platform.includes("Win") ? "Windows" : agent.platform.includes("Mac") ? "macOS" : "Linux"}"`;
  }

  if (referer) {
    headers["Referer"] = referer;
  }

  log(DEBUG_LEVELS.TRACE, "HEADERS", "Generated realistic headers", headers);
  return headers;
}

// ============================================
// FINGERPRINT GENERATION FOR PUPPETEER
// ============================================

export function generateFingerprint() {
  const agent = getRandomUserAgent();
  const language = randomChoice(LANGUAGES);
  const timezone = randomChoice(TIMEZONES);
  const viewport = randomChoice(VIEWPORTS);

  const fingerprint = {
    userAgent: agent,
    language: language,
    timezone: timezone,
    viewport: viewport,
    webgl: {
      vendor: randomChoice(["Intel Inc.", "NVIDIA Corporation", "AMD", "Apple Inc."]),
      renderer: randomChoice([
        "Intel Iris OpenGL Engine",
        "ANGLE (NVIDIA GeForce GTX 1080 Direct3D11 vs_5_0 ps_5_0)",
        "ANGLE (AMD Radeon RX 580 Series Direct3D11 vs_5_0 ps_5_0)",
        "Apple M1"
      ])
    },
    hardwareConcurrency: randomChoice([4, 8, 12, 16]),
    deviceMemory: randomChoice([4, 8, 16, 32]),
    canvas: Math.random().toString(36).substring(7)
  };

  log(DEBUG_LEVELS.DEBUG, "FINGERPRINT", "Generated browser fingerprint", {
    browser: agent.ua.includes("Chrome") ? "Chrome" : agent.ua.includes("Firefox") ? "Firefox" : "Safari",
    viewport: `${viewport.width}x${viewport.height}`,
    timezone: timezone
  });

  return fingerprint;
}

// ============================================
// PROXY MANAGEMENT
// ============================================

let proxyList = [];
let currentProxyIndex = 0;

export function setProxies(proxies) {
  proxyList = proxies;
  currentProxyIndex = 0;
  log(DEBUG_LEVELS.INFO, "PROXY", `Loaded ${proxies.length} proxies`);
}

export function getNextProxy() {
  if (proxyList.length === 0) {
    log(DEBUG_LEVELS.WARN, "PROXY", "No proxies configured, using direct connection");
    return null;
  }

  const proxy = proxyList[currentProxyIndex];
  currentProxyIndex = (currentProxyIndex + 1) % proxyList.length;

  log(DEBUG_LEVELS.DEBUG, "PROXY", `Using proxy: ${proxy.host}:${proxy.port}`);
  return proxy;
}

export function getRandomProxy() {
  if (proxyList.length === 0) return null;

  const proxy = randomChoice(proxyList);
  log(DEBUG_LEVELS.DEBUG, "PROXY", `Using random proxy: ${proxy.host}:${proxy.port}`);
  return proxy;
}

// Format proxy for Puppeteer
export function formatProxyForPuppeteer(proxy) {
  if (!proxy) return null;
  return `${proxy.protocol || 'http'}://${proxy.host}:${proxy.port}`;
}

// Format proxy for fetch/axios
export function formatProxyForFetch(proxy) {
  if (!proxy) return null;

  let auth = '';
  if (proxy.username && proxy.password) {
    auth = `${proxy.username}:${proxy.password}@`;
  }

  return {
    host: proxy.host,
    port: proxy.port,
    auth: auth ? { username: proxy.username, password: proxy.password } : undefined,
    protocol: proxy.protocol || 'http'
  };
}

// ============================================
// CAPTCHA & BLOCK DETECTION
// ============================================

export function detectBlocking(html, url) {
  const blockIndicators = [
    /unusual traffic/i,
    /captcha/i,
    /recaptcha/i,
    /automated queries/i,
    /blocked/i,
    /access denied/i,
    /bot detected/i,
    /too many requests/i,
    /rate limit/i,
    /403 forbidden/i,
    /you have been blocked/i
  ];

  const isBlocked = blockIndicators.some(pattern => pattern.test(html));

  if (isBlocked) {
    log(DEBUG_LEVELS.ERROR, "BLOCK_DETECTION", `⛔ Blocking detected on ${url}`);
    log(DEBUG_LEVELS.DEBUG, "BLOCK_DETECTION", `HTML snippet: ${html.substring(0, 500)}`);
  }

  return isBlocked;
}

// ============================================
// COOKIE MANAGEMENT
// ============================================

let cookieStore = {};

export function saveCookies(domain, cookies) {
  cookieStore[domain] = {
    cookies: cookies,
    timestamp: Date.now()
  };
  log(DEBUG_LEVELS.DEBUG, "COOKIES", `Saved ${cookies.length} cookies for ${domain}`);
}

export function getCookies(domain) {
  const stored = cookieStore[domain];

  if (!stored) {
    log(DEBUG_LEVELS.DEBUG, "COOKIES", `No cookies found for ${domain}`);
    return null;
  }

  // Expire cookies after 24 hours
  if (Date.now() - stored.timestamp > 24 * 60 * 60 * 1000) {
    log(DEBUG_LEVELS.DEBUG, "COOKIES", `Cookies expired for ${domain}`);
    delete cookieStore[domain];
    return null;
  }

  log(DEBUG_LEVELS.DEBUG, "COOKIES", `Retrieved ${stored.cookies.length} cookies for ${domain}`);
  return stored.cookies;
}

export function clearCookies(domain = null) {
  if (domain) {
    delete cookieStore[domain];
    log(DEBUG_LEVELS.INFO, "COOKIES", `Cleared cookies for ${domain}`);
  } else {
    cookieStore = {};
    log(DEBUG_LEVELS.INFO, "COOKIES", "Cleared all cookies");
  }
}

// ============================================
// CROSS-PLATFORM UTILITIES
// ============================================

export function getCrossPlafformTempDir() {
  return os.tmpdir();
}

export function getCrossPlafformPath(...paths) {
  return path.join(...paths);
}

export function getPlatformInfo() {
  const platform = os.platform();
  const release = os.release();
  const arch = os.arch();

  log(DEBUG_LEVELS.INFO, "PLATFORM", `Running on ${platform} ${release} (${arch})`);

  return { platform, release, arch };
}

// ============================================
// RETRY LOGIC WITH EXPONENTIAL BACKOFF
// ============================================

export async function retryWithBackoff(fn, options = {}) {
  const {
    maxRetries = 5,
    initialDelay = 1000,
    maxDelay = 32000,
    factor = 2,
    onRetry = null
  } = options;

  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      log(DEBUG_LEVELS.DEBUG, "RETRY", `Attempt ${attempt + 1}/${maxRetries + 1}`);
      return await fn(attempt);
    } catch (error) {
      lastError = error;

      if (attempt < maxRetries) {
        const delay = Math.min(initialDelay * Math.pow(factor, attempt), maxDelay);
        log(DEBUG_LEVELS.WARN, "RETRY", `Failed, retrying in ${delay}ms...`, { error: error.message });

        if (onRetry) {
          await onRetry(attempt, error);
        }

        await sleep(delay);
      }
    }
  }

  log(DEBUG_LEVELS.ERROR, "RETRY", `All ${maxRetries + 1} attempts failed`, { error: lastError.message });
  throw lastError;
}

// ============================================
// EXPORTS
// ============================================

export default {
  // Logging
  DEBUG_LEVELS,
  setDebugLevel,
  log,

  // User Agents & Headers
  getRandomUserAgent,
  generateRealisticHeaders,

  // Fingerprinting
  generateFingerprint,

  // Timing
  getRandomDelay,
  getHumanDelay,
  sleep,

  // Proxy
  setProxies,
  getNextProxy,
  getRandomProxy,
  formatProxyForPuppeteer,
  formatProxyForFetch,

  // Detection
  detectBlocking,

  // Cookies
  saveCookies,
  getCookies,
  clearCookies,

  // Platform
  getCrossPlafformTempDir,
  getCrossPlafformPath,
  getPlatformInfo,

  // Retry
  retryWithBackoff
};
