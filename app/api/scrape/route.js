import { NextResponse } from "next/server";
import * as cheerio from "cheerio";
import antiBot from "@/lib/anti-bot-config";

// Configuration du niveau de debug
antiBot.setDebugLevel(antiBot.DEBUG_LEVELS.INFO);

// Randomiser le nombre de résultats pour éviter la détection
function randomNum() {
  return Math.floor(Math.random() * 3) + 9; // 9, 10, ou 11
}

// Fonction pour détecter les SERP features
function detectSerpFeatures($) {
  const features = {
    peopleAlsoAsk: false,
    localPack: false,
    featuredSnippet: false,
    videos: false,
    images: false,
    topStories: false,
    faq: false,
    maps: false,
    reviews: false,
    knowledge: false,
  };

  // People Also Ask
  if ($('[jsname="Cpkphb"]').length > 0 || $('.related-question-pair').length > 0 || $('[data-initq]').length > 0) {
    features.peopleAlsoAsk = true;
  }

  // Local Pack / Maps
  if ($('[data-local-attribute]').length > 0 || $('.VkpGBb').length > 0 || $('[role="article"]').find('[data-attrid*="kc:/location"]').length > 0) {
    features.localPack = true;
  }

  // Maps (Google My Business)
  if ($('.LrzXr').length > 0 || $('[data-heap-id*="map"]').length > 0) {
    features.maps = true;
  }

  // Featured Snippet
  if ($('[data-attrid="wa:/description"]').length > 0 || $('.kno-rdesc').length > 0 || $('.xpdopen').length > 0 || $('.IZ6rdc').length > 0) {
    features.featuredSnippet = true;
  }

  // Videos
  if ($('[data-ved][href*="tbm=vid"]').length > 0 || $('.TzHB6b').length > 0 || $('[data-lpage]').find('g-inner-card').length > 0) {
    features.videos = true;
  }

  // Images
  if ($('[href*="tbm=isch"]').length > 0 || $('.zloOqf').length > 0) {
    features.images = true;
  }

  // Top Stories / News
  if ($('[data-hveid][role="article"]').length > 0 || $('.nChh6e').length > 0 || $('[data-header-text*="Actualités"]').length > 0) {
    features.topStories = true;
  }

  // FAQ Rich Results
  if ($('[data-attrid*="faq"]').length > 0 || $('.kno-fiu-expander').length > 0) {
    features.faq = true;
  }

  // Knowledge Panel
  if ($('[data-attrid="kc:/"]').length > 0 || $('.knowledge-panel').length > 0 || $('.osrp-blk').length > 0) {
    features.knowledge = true;
  }

  // Reviews
  if ($('.AJHGre').length > 0 || $('[data-attrid*="review"]').length > 0) {
    features.reviews = true;
  }

  return features;
}

// Fonction pour extraire le Local Pack
function extractLocalPack($) {
  const localPack = {
    present: false,
    businesses: [],
  };

  // Sélecteurs pour le Local Pack
  const localCards = $('.VkpGBb');

  if (localCards.length > 0) {
    localPack.present = true;

    localCards.each((i, card) => {
      const $card = $(card);
      const name = $card.find('.OSrXXb').text().trim() || $card.find('[role="heading"]').text().trim();
      const rating = $card.find('.yi40Hd').text().trim();
      const reviews = $card.find('.RDApEe').text().trim();
      const type = $card.find('.rllt__details > div:first-child').text().trim();

      if (name) {
        localPack.businesses.push({
          name,
          rating: rating || 'N/A',
          reviews: reviews || 'N/A',
          type: type || 'N/A',
        });
      }
    });
  }

  // Alternative selectors
  if (localPack.businesses.length === 0) {
    $('[data-local-attribute]').each((i, card) => {
      const $card = $(card);
      const name = $card.find('span').first().text().trim();
      if (name && i < 5) { // Max 5 businesses
        localPack.present = true;
        localPack.businesses.push({
          name,
          rating: 'N/A',
          reviews: 'N/A',
          type: 'N/A',
        });
      }
    });
  }

  return localPack;
}

// Fonction avec retry et exponential backoff amélioré
async function fetchWithRetry(url, headers, maxRetries = 5) {
  return antiBot.retryWithBackoff(
    async (attempt) => {
      antiBot.log(antiBot.DEBUG_LEVELS.DEBUG, "FETCH", `Fetching ${url}`);

      // Ajouter un délai humain aléatoire avant chaque requête (sauf la première)
      if (attempt > 0) {
        const humanDelay = antiBot.getHumanDelay();
        antiBot.log(antiBot.DEBUG_LEVELS.DEBUG, "DELAY", `Waiting ${humanDelay}ms before retry`);
        await antiBot.sleep(humanDelay);
      }

      const res = await fetch(url, {
        headers,
        // Ajouter timeout de 30 secondes
        signal: AbortSignal.timeout(30000)
      });

      // Vérifier si on est bloqué
      const html = await res.text();

      if (antiBot.detectBlocking(html, url)) {
        antiBot.log(antiBot.DEBUG_LEVELS.ERROR, "BLOCKING", "⛔ Google blocking detected! Rotating identity...");
        throw new Error('BLOCKED_BY_GOOGLE');
      }

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      }

      return { res, html };
    },
    {
      maxRetries,
      initialDelay: 2000,
      maxDelay: 16000,
      factor: 2,
      onRetry: async (attempt, error) => {
        antiBot.log(antiBot.DEBUG_LEVELS.WARN, "RETRY", `Retry ${attempt + 1}/${maxRetries} after error: ${error.message}`);
      }
    }
  );
}

export async function POST(req) {
  const startTime = Date.now();

  try {
    const { query, mode = 'deep', debugLevel } = await req.json();

    // Permettre le changement du niveau de debug à la volée
    if (debugLevel) {
      antiBot.setDebugLevel(antiBot.DEBUG_LEVELS[debugLevel] || antiBot.DEBUG_LEVELS.INFO);
    }

    if (!query) {
      return NextResponse.json({ error: "Missing query" }, { status: 400 });
    }

    antiBot.log(antiBot.DEBUG_LEVELS.INFO, "SCRAPE_START", `Starting scrape for query: "${query}" (mode: ${mode})`);

    // Encodage sécurisé
    const q = encodeURIComponent(query);
    const num = randomNum();

    // Construction URL avec paramètres anti-détection
    let url = `https://www.google.fr/search?hl=fr&gl=fr&num=${num}&q=${q}`;

    // Générer des headers réalistes avec le nouveau module
    const userAgent = antiBot.getRandomUserAgent();
    const headers = antiBot.generateRealisticHeaders(userAgent);

    antiBot.log(antiBot.DEBUG_LEVELS.DEBUG, "REQUEST", "Request details", {
      url,
      userAgent: userAgent.ua.substring(0, 60) + '...',
      numResults: num
    });

    // Récupérer les cookies précédents si disponibles
    const storedCookies = antiBot.getCookies('google.fr');
    if (storedCookies) {
      headers['Cookie'] = storedCookies.map(c => `${c.name}=${c.value}`).join('; ');
      antiBot.log(antiBot.DEBUG_LEVELS.DEBUG, "COOKIES", `Using ${storedCookies.length} stored cookies`);
    }

    let result;
    let html;

    try {
      result = await fetchWithRetry(url, headers);
      html = result.html;
    } catch (error) {
      // Fallback vers .com si échec sur .fr
      if (error.message === 'BLOCKED_BY_GOOGLE' || html?.includes('unusual traffic')) {
        antiBot.log(antiBot.DEBUG_LEVELS.WARN, "FALLBACK", "Switching from google.fr to google.com");
        url = url.replace('google.fr', 'google.com');

        // Régénérer des headers complètement différents
        const newUserAgent = antiBot.getRandomUserAgent();
        const newHeaders = antiBot.generateRealisticHeaders(newUserAgent);

        // Attendre un délai humain avant de réessayer
        const humanDelay = antiBot.getHumanDelay();
        antiBot.log(antiBot.DEBUG_LEVELS.INFO, "DELAY", `Waiting ${humanDelay}ms before fallback request`);
        await antiBot.sleep(humanDelay);

        result = await fetchWithRetry(url, newHeaders);
        html = result.html;
      } else {
        throw error;
      }
    }

    // Sauvegarder les nouveaux cookies
    const setCookieHeaders = result.res.headers.get('set-cookie');
    if (setCookieHeaders) {
      const cookies = setCookieHeaders.split(',').map(c => {
        const [nameValue] = c.split(';');
        const [name, value] = nameValue.split('=');
        return { name: name.trim(), value: value.trim() };
      });
      antiBot.saveCookies('google.fr', cookies);
    }

    const $ = cheerio.load(html);

    // Extraction des résultats organiques
    const results = [];
    $("div.g").each((i, el) => {
      const title = $(el).find("h3").text();
      const link = $(el).find("a").attr("href");
      const snippet = $(el).find(".VwiC3b").text() || $(el).find(".IsZvec").text();

      if (title && link) {
        results.push({
          position: i + 1,
          title,
          link,
          snippet,
        });
      }
    });

    // Mode deep : extraction des SERP features
    let serpFeatures = {};
    let localPack = {};

    if (mode === 'deep') {
      serpFeatures = detectSerpFeatures($);
      localPack = extractLocalPack($);
    }

    const duration = Date.now() - startTime;

    antiBot.log(antiBot.DEBUG_LEVELS.INFO, "SCRAPE_SUCCESS", `✅ Scrape completed in ${duration}ms`, {
      resultsFound: results.length,
      mode,
      hasSerpFeatures: mode === 'deep',
      duration: `${duration}ms`
    });

    return NextResponse.json({
      query,
      results,
      serpFeatures: mode === 'deep' ? serpFeatures : undefined,
      localPack: mode === 'deep' ? localPack : undefined,
      mode,
      metadata: {
        scrapeDuration: duration,
        resultsCount: results.length,
        timestamp: new Date().toISOString()
      }
    });
  } catch (err) {
    const duration = Date.now() - startTime;

    antiBot.log(antiBot.DEBUG_LEVELS.ERROR, "SCRAPE_ERROR", `❌ Scrape failed after ${duration}ms`, {
      error: err.message,
      stack: err.stack
    });

    return NextResponse.json({
      error: "Scrape failed",
      details: err.message,
      metadata: {
        failedAfter: duration,
        timestamp: new Date().toISOString()
      }
    }, { status: 500 });
  }
}
