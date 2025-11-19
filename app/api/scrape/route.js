import { NextResponse } from "next/server";
import * as cheerio from "cheerio";

// User-agents étendus pour éviter les blocs
const UAS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:132.0) Gecko/20100101 Firefox/132.0",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Mozilla/5.0 (X11; Linux x86_64; rv:132.0) Gecko/20100101 Firefox/132.0",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7_1) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1.1 Safari/605.1.15",
];

function randomUA() {
  return UAS[Math.floor(Math.random() * UAS.length)];
}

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

// Fonction avec retry et exponential backoff
async function fetchWithRetry(url, headers, maxRetries = 4) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(url, { headers });
      if (res.ok) return res;

      // Si erreur serveur, retry
      if (res.status >= 500 && attempt < maxRetries) {
        const delay = Math.pow(2, attempt) * 1000; // 1s, 2s, 4s, 8s
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }

      return res;
    } catch (error) {
      if (attempt < maxRetries) {
        const delay = Math.pow(2, attempt) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
}

export async function POST(req) {
  try {
    const { query, mode = 'deep' } = await req.json();
    if (!query) {
      return NextResponse.json({ error: "Missing query" }, { status: 400 });
    }

    // Encodage sécurisé
    const q = encodeURIComponent(query);
    const num = randomNum();

    // Construction URL avec paramètres anti-détection
    let url = `https://www.google.fr/search?hl=fr&gl=fr&num=${num}&q=${q}`;

    const headers = {
      "User-Agent": randomUA(),
      "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8",
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
      "Accept-Encoding": "gzip, deflate, br",
      "DNT": "1",
      "Connection": "keep-alive",
      "Upgrade-Insecure-Requests": "1",
    };

    let res = await fetchWithRetry(url, headers);
    let html = await res.text();

    // Fallback vers .com si échec sur .fr
    if (!res.ok || html.includes('unusual traffic')) {
      url = url.replace('google.fr', 'google.com');
      res = await fetchWithRetry(url, headers);
      html = await res.text();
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

    return NextResponse.json({
      query,
      results,
      serpFeatures: mode === 'deep' ? serpFeatures : undefined,
      localPack: mode === 'deep' ? localPack : undefined,
      mode,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Scrape failed", details: err.message }, { status: 500 });
  }
}
