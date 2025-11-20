import { NextResponse } from "next/server";
import * as cheerio from "cheerio";

// Quelques user-agents pour limiter les blocages
const UAS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/118.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
];

function randomUA() {
  return UAS[Math.floor(Math.random() * UAS.length)];
}

// --- Scraping d'une SERP Google pour une requête ---
async function scrapeSerp(query) {
  if (!query) return { query: "", results: [] };

  const q = encodeURIComponent(query);
  const url = `https://www.google.com/search?hl=fr&num=10&q=${q}`;

  const res = await fetch(url, {
    headers: {
      "User-Agent": randomUA(),
      "Accept-Language": "fr-FR,fr;q=0.9",
    },
  });

  const html = await res.text();
  const $ = cheerio.load(html);

  const results = [];

  $("div.g").each((i, el) => {
    const title = $(el).find("h3").text();
    const link = $(el).find("a").attr("href");
    const snippet =
      $(el).find(".VwiC3b").text() ||
      $(el).find(".IsZvec").text() ||
      "";

    if (title && link) {
      results.push({
        position: i + 1,
        title,
        link,
        snippet,
      });
    }
  });

  return { query, results };
}

// -------------------------------
// Comparaison 2 SERPs
// -------------------------------
function compareTwoSerps(serpA, serpB) {
  const urlsA = serpA.map((r) => r.link);
  const urlsB = serpB.map((r) => r.link);

  const n = Math.max(serpA.length, serpB.length, 1);

  let exact = 0;
  for (let i = 0; i < n; i++) {
    if (serpA[i] && serpB[i] && serpA[i].link === serpB[i].link) {
      exact++;
    }
  }
  const exactPercent = Math.round((exact / n) * 100);

  const setB = new Set(urlsB);
  const common = urlsA.filter((u) => setB.has(u)).length;
  const commonPercent = Math.round((common / n) * 100);

  const titlesA = serpA.map((r) => r.title.toLowerCase());
  const titlesB = serpB.map((r) => r.title.toLowerCase());
  const setTitlesB = new Set(titlesB);
  const sharedTitles = titlesA.filter((t) => setTitlesB.has(t)).length;
  const titlesPercent = Math.round(
    (sharedTitles / Math.max(titlesA.length, 1)) * 100
  );

  const snippetsA = serpA.map((r) => r.snippet.toLowerCase());
  const snippetsB = serpB.map((r) => r.snippet.toLowerCase());
  const setSnippetsB = new Set(snippetsB);
  const sharedSnippets = snippetsA.filter((t) =>
    setSnippetsB.has(t)
  ).length;
  const snippetsPercent = Math.round(
    (sharedSnippets / Math.max(snippetsA.length, 1)) * 100
  );

  return {
    exactPercent,
    commonPercent,
    titlesPercent,
    snippetsPercent,
  };
}

// -------------------------------
// URLs communes / uniques
// -------------------------------
function buildUrlStats(serps) {
  const urlMap = new Map();

  serps.forEach((serp, idx) => {
    serp.results.forEach((r) => {
      if (!urlMap.has(r.link)) {
        urlMap.set(r.link, {
          url: r.link,
          queries: new Set(),
          positions: {},
          titles: {},
        });
      }
      const item = urlMap.get(r.link);
      item.queries.add(idx);
      item.positions[idx] = r.position;
    });
  });

  const urlStats = Array.from(urlMap.values()).map((e) => ({
    ...e,
    queries: Array.from(e.queries),
  }));

  const countQueries = serps.length;

  const urlsAll = urlStats.filter(
    (e) => e.queries.length === countQueries && countQueries > 1
  );

  const urlsSharedAtLeastTwo = urlStats.filter(
    (e) => e.queries.length >= 2
  );

  const uniqueByQuery = serps.map(() => []);
  urlStats.forEach((e) => {
    if (e.queries.length === 1) {
      uniqueByQuery[e.queries[0]].push(e);
    }
  });

  return {
    urlsAll,
    urlsSharedAtLeastTwo,
    uniqueByQuery,
  };
}

// --- Calcul du score de clustering global (0-100) ---
function calculateGlobalClusteringScore(pairs, serps) {
  if (pairs.length === 0) return 0;

  // Moyenne pondérée des scores de similarité
  const avgExact = pairs.reduce((sum, p) => sum + p.similarity.exactPercent, 0) / pairs.length;
  const avgCommon = pairs.reduce((sum, p) => sum + p.similarity.commonPercent, 0) / pairs.length;
  const avgTitles = pairs.reduce((sum, p) => sum + p.similarity.titlesPercent, 0) / pairs.length;
  const avgSnippets = pairs.reduce((sum, p) => sum + p.similarity.snippetsPercent, 0) / pairs.length;

  // Score global pondéré (URLs communes = plus important que exact match)
  const score = Math.round(
    avgCommon * 0.4 +    // 40% pour URLs communes
    avgTitles * 0.3 +    // 30% pour titres communs
    avgExact * 0.2 +     // 20% pour exact match
    avgSnippets * 0.1    // 10% pour snippets
  );

  // Déterminer les groupes
  let clusterType = 'mixed';
  let dominantGroup = [];
  let satelliteGroup = [];

  if (score >= 60) {
    clusterType = 'unique_cluster';
    dominantGroup = serps.map((s, i) => i);
    satelliteGroup = [];
  } else if (score <= 30) {
    clusterType = 'separate_clusters';
    dominantGroup = [0];
    satelliteGroup = serps.slice(1).map((_, i) => i + 1);
  } else {
    clusterType = 'mixed';
    // On met la requête avec le plus de résultats communs en dominant
    dominantGroup = [0];
    satelliteGroup = serps.slice(1).map((_, i) => i + 1);
  }

  return {
    score,
    clusterType,
    dominantGroup,
    satelliteGroup,
    details: {
      avgExact,
      avgCommon,
      avgTitles,
      avgSnippets,
    },
  };
}

// --- Recommandation SEO globale ---
function buildRecommendation(pairs) {
  // pairs = [ { i, j, similarity }, ... ]
  if (pairs.length === 0) {
    return {
      type: "not_enough_data",
      label: "Pas assez de données",
      message: "Il faut au minimum deux requêtes.",
    };
  }

  const avgCommon =
    pairs.reduce((sum, p) => sum + p.similarity.commonPercent, 0) /
    pairs.length;

  const avgTitles =
    pairs.reduce((sum, p) => sum + p.similarity.titlesPercent, 0) /
    pairs.length;

  // ultra simple, à adapter selon ton feeling
  if (avgCommon >= 60 && avgTitles >= 50) {
    return {
      type: "one_page",
      label: "Une seule page ciblée",
      message:
        "Les SERPs sont très proches. Vous pouvez généralement traiter ces requêtes sur une seule page bien structurée (Hn, blocs, FAQ…).",
    };
  }

  if (score <= 30) {
    return {
      type: "multiple_pages",
      label: "Plusieurs pages distinctes",
      message:
        "Les SERPs sont peu communes. Il est recommandé de créer plusieurs pages dédiées, chacune optimisée pour son intention de recherche.",
    };
  }

  return {
    type: "mixed",
    label: "Cas intermédiaire",
    message:
      "Les SERPs présentent des recoupements mais aussi des différences. Une stratégie mixte est à envisager : une page principale + des pages satellites ou sections très différenciées.",
  };
}

// -------------------------------
// 🛠️ HANDLER API Next.js
// -------------------------------
export async function POST(req) {
  try {
    const { q1, q2, q3, mode = 'deep' } = await req.json();

    const queries = [q1, q2, q3].filter((q) => q && q.trim().length > 0);

    if (queries.length < 2) {
      return NextResponse.json(
        { error: "Il faut au moins 2 requêtes." },
        { status: 400 }
      );
    }

    // Scraping en série (tu peux paralléliser si tu veux être plus speed)
    const serps = [];

    for (let i = 0; i < queries.length; i++) {
      const s = await scrapeSerp(queries[i]);
      serps.push(s);
    }

    const pairs = [];
    for (let i = 0; i < serps.length; i++) {
      for (let j = i + 1; j < serps.length; j++) {
        const similarity = compareTwoSerps(
          serps[i].results,
          serps[j].results
        );
        pairs.push({
          i,
          j,
          queries: [serps[i].query, serps[j].query],
          similarity,
        });
      }
    }

    const urlStats = buildUrlStats(serps);
    const clusteringScore = calculateGlobalClusteringScore(pairs, serps);
    const recommendation = buildRecommendation(pairs, clusteringScore);
    const commonKeywords = extractCommonKeywords(serps);
    const entities = extractEntities(serps);

    return NextResponse.json({
      queries,
      serps,
      pairs,
      urlStats,
      recommendation,
      intents,
      pageTypesAnalysis,
      clusteringScore,
      commonKeywords,
      entities,
      mode,
    });
  } catch (error) {
    console.error("❌ API ERROR :", error);
    return NextResponse.json(
      { error: "Erreur lors de l'analyse." },
      { status: 500 }
    );
  }
}
