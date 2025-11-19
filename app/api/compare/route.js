import { NextResponse } from "next/server";

// Fonction pour détecter l'intention de recherche d'une requête
function detectSearchIntent(query, serpResults, serpFeatures) {
  const q = query.toLowerCase();
  const signals = {
    navigational: 0,
    informational: 0,
    transactional: 0,
    commercial: 0,
    local: 0,
  };

  // Mots-clés navigational (marque, site spécifique)
  const brandKeywords = ['facebook', 'google', 'youtube', 'amazon', 'wikipedia', 'linkedin'];
  if (brandKeywords.some(brand => q.includes(brand))) {
    signals.navigational += 30;
  }

  // Mots-clés informational (comment, quoi, pourquoi, définition)
  const infoKeywords = ['comment', 'pourquoi', 'qu\'est-ce', 'definition', 'guide', 'tutoriel', 'apprendre', 'exemple', 'c\'est quoi'];
  if (infoKeywords.some(kw => q.includes(kw))) {
    signals.informational += 40;
  }

  // Mots-clés transactional (acheter, prix, gratuit, télécharger)
  const transKeywords = ['acheter', 'prix', 'gratuit', 'télécharger', 'download', 'acheter', 'commander', 'livraison', 'promo', 'code promo'];
  if (transKeywords.some(kw => q.includes(kw))) {
    signals.transactional += 40;
  }

  // Mots-clés commercial investigation (meilleur, top, comparatif, avis)
  const commercialKeywords = ['meilleur', 'top', 'comparatif', 'vs', 'avis', 'test', 'review', 'pas cher'];
  if (commercialKeywords.some(kw => q.includes(kw))) {
    signals.commercial += 40;
  }

  // Mots-clés local (ville, près de moi, à proximité)
  const localKeywords = ['paris', 'lyon', 'marseille', 'toulouse', 'nice', 'nantes', 'bordeaux', 'lille', 'strasbourg', 'près de moi', 'à proximité', 'couvreur', 'plombier', 'electricien'];
  if (localKeywords.some(kw => q.includes(kw))) {
    signals.local += 40;
  }

  // Analyse des SERP features
  if (serpFeatures) {
    if (serpFeatures.localPack || serpFeatures.maps) {
      signals.local += 30;
    }
    if (serpFeatures.featuredSnippet || serpFeatures.peopleAlsoAsk) {
      signals.informational += 20;
    }
    if (serpFeatures.reviews) {
      signals.commercial += 20;
    }
  }

  // Analyse des URLs dans les résultats
  if (serpResults && serpResults.length > 0) {
    const urls = serpResults.map(r => r.link.toLowerCase());

    // Si beaucoup de pages e-commerce
    const ecommerceUrls = urls.filter(url =>
      url.includes('/produit') ||
      url.includes('/product') ||
      url.includes('/acheter') ||
      url.includes('amazon.') ||
      url.includes('ebay.')
    );
    if (ecommerceUrls.length >= 3) {
      signals.transactional += 20;
    }

    // Si beaucoup de pages blog/info
    const blogUrls = urls.filter(url =>
      url.includes('/blog') ||
      url.includes('/article') ||
      url.includes('/guide') ||
      url.includes('wikipedia.')
    );
    if (blogUrls.length >= 3) {
      signals.informational += 20;
    }
  }

  // Déterminer l'intention dominante
  const maxScore = Math.max(...Object.values(signals));
  const dominantIntents = Object.keys(signals).filter(k => signals[k] === maxScore && maxScore > 0);

  if (dominantIntents.length > 1) {
    return {
      primary: dominantIntents[0],
      secondary: dominantIntents.slice(1),
      type: 'mixed',
      scores: signals,
    };
  }

  return {
    primary: dominantIntents[0] || 'informational',
    secondary: [],
    type: dominantIntents[0] || 'informational',
    scores: signals,
  };
}

// Fonction pour détecter le type de page d'une URL
function detectPageType(url, title, snippet) {
  const lowerUrl = url.toLowerCase();
  const lowerTitle = title.toLowerCase();
  const lowerSnippet = snippet.toLowerCase();

  // Homepage
  if (lowerUrl.match(/^https?:\/\/[^\/]+\/?$/)) {
    return 'homepage';
  }

  // Page service
  if (lowerUrl.includes('/service') ||
      lowerUrl.includes('/prestation') ||
      lowerTitle.includes('service') ||
      lowerTitle.includes('prestation')) {
    return 'service';
  }

  // Page blog
  if (lowerUrl.includes('/blog') ||
      lowerUrl.includes('/article') ||
      lowerUrl.includes('/actualite') ||
      lowerUrl.includes('/news')) {
    return 'blog';
  }

  // Page annuaire
  if (lowerUrl.includes('pagesjaunes') ||
      lowerUrl.includes('yelp') ||
      lowerUrl.includes('google.com/maps') ||
      lowerUrl.includes('justacote') ||
      lowerUrl.includes('annuaire')) {
    return 'annuaire';
  }

  // Page produit/e-commerce
  if (lowerUrl.includes('/produit') ||
      lowerUrl.includes('/product') ||
      lowerUrl.includes('amazon.') ||
      lowerUrl.includes('ebay.')) {
    return 'product';
  }

  // Section (comme "travaux.com/section")
  if (lowerUrl.includes('travaux.com') ||
      lowerUrl.includes('/categorie') ||
      lowerUrl.includes('/section')) {
    return 'section';
  }

  return 'other';
}

// Fonction pour extraire les mots-clés communs de plusieurs textes
function extractCommonKeywords(serps) {
  const allTexts = serps.flatMap(serp =>
    serp.results.map(r => `${r.title} ${r.snippet}`.toLowerCase())
  );

  // Tokenization simple (à améliorer avec une vraie lib NLP si besoin)
  const wordCounts = new Map();

  // Stopwords français
  const stopwords = new Set([
    'le', 'la', 'les', 'un', 'une', 'des', 'de', 'du', 'et', 'ou', 'mais',
    'donc', 'car', 'pour', 'sur', 'dans', 'avec', 'sans', 'par', 'en',
    'à', 'au', 'aux', 'ce', 'ces', 'cet', 'cette', 'son', 'sa', 'ses',
    'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'notre', 'nos', 'votre', 'vos',
    'qui', 'que', 'quoi', 'dont', 'où', 'si', 'plus', 'moins', 'très',
    'tout', 'tous', 'toute', 'toutes', 'être', 'avoir', 'faire', 'dire',
    'aller', 'voir', 'savoir', 'pouvoir', 'falloir', 'vouloir', 'devoir',
    'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles', 'je', 'tu',
    'est', 'sont', 'était', 'été', 'a', 'ont', 'ai', 'as', 'avons', 'avez',
  ]);

  allTexts.forEach(text => {
    const words = text.match(/\b[a-zàâçéèêëîïôûùüÿñæœ]{3,}\b/gi) || [];
    words.forEach(word => {
      const w = word.toLowerCase();
      if (!stopwords.has(w)) {
        wordCounts.set(w, (wordCounts.get(w) || 0) + 1);
      }
    });
  });

  // Garder seulement les mots qui apparaissent dans au moins 2 textes
  const commonWords = Array.from(wordCounts.entries())
    .filter(([_, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([word, count]) => ({ word, count }));

  return commonWords;
}

// Fonction pour extraire les entités (villes, marques, services)
function extractEntities(serps) {
  const allTexts = serps.flatMap(serp =>
    serp.results.map(r => `${r.title} ${r.snippet}`)
  );

  // Listes de référence (à étendre)
  const cities = ['Paris', 'Lyon', 'Marseille', 'Toulouse', 'Nice', 'Nantes', 'Bordeaux', 'Lille', 'Strasbourg', 'Montpellier'];
  const services = ['couverture', 'toiture', 'plomberie', 'électricité', 'chauffage', 'climatisation', 'ravalement', 'isolation'];
  const brands = ['Google', 'Facebook', 'Amazon', 'Apple', 'Microsoft', 'Netflix', 'YouTube'];

  const foundEntities = {
    cities: new Set(),
    services: new Set(),
    brands: new Set(),
  };

  allTexts.forEach(text => {
    cities.forEach(city => {
      if (new RegExp(`\\b${city}\\b`, 'i').test(text)) {
        foundEntities.cities.add(city);
      }
    });
    services.forEach(service => {
      if (new RegExp(`\\b${service}\\b`, 'i').test(text)) {
        foundEntities.services.add(service);
      }
    });
    brands.forEach(brand => {
      if (new RegExp(`\\b${brand}\\b`, 'i').test(text)) {
        foundEntities.brands.add(brand);
      }
    });
  });

  return {
    cities: Array.from(foundEntities.cities),
    services: Array.from(foundEntities.services),
    brands: Array.from(foundEntities.brands),
  };
}

// --- Similarité entre 2 SERPs ---
function compareTwoSerps(serpA, serpB) {
  const urlsA = serpA.map((r) => r.link);
  const urlsB = serpB.map((r) => r.link);

  const n = Math.max(serpA.length, serpB.length, 1);

  // Même URL à la même position
  let exact = 0;
  for (let i = 0; i < n; i++) {
    if (serpA[i] && serpB[i] && serpA[i].link === serpB[i].link) {
      exact++;
    }
  }
  const exactPercent = Math.round((exact / n) * 100);

  // URLs en commun (peu importe la position)
  const setB = new Set(urlsB);
  const common = urlsA.filter((u) => setB.has(u)).length;
  const commonPercent = Math.round((common / n) * 100);

  // Titres en commun
  const titlesA = serpA.map((r) => r.title.toLowerCase());
  const titlesB = serpB.map((r) => r.title.toLowerCase());
  const setTitlesB = new Set(titlesB);
  const sharedTitles = titlesA.filter((t) => setTitlesB.has(t)).length;
  const titlesPercent = Math.round(
    (sharedTitles / Math.max(titlesA.length, 1)) * 100
  );

  // Snippets en commun
  const snippetsA = serpA.map((r) => r.snippet.toLowerCase());
  const snippetsB = serpB.map((r) => r.snippet.toLowerCase());
  const setSnippetsB = new Set(snippetsB);
  const sharedSnippets = snippetsA.filter((s) => setSnippetsB.has(s)).length;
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

// --- Construction des stats globales (liens uniques / communs) ---
function buildUrlStats(serps) {
  // serps = [ {query, results}, ... ]
  const urlMap = new Map(); // url -> { url, queries: [index], positions: {index: pos}}

  serps.forEach((serp, idx) => {
    serp.results.forEach((r) => {
      if (!urlMap.has(r.link)) {
        urlMap.set(r.link, {
          url: r.link,
          queries: new Set(),
          positions: {},
          titles: {},
          pageType: detectPageType(r.link, r.title, r.snippet),
        });
      }
      const entry = urlMap.get(r.link);
      entry.queries.add(idx);
      entry.positions[idx] = r.position;
      entry.titles[idx] = r.title;
    });
  });

  const urlStats = Array.from(urlMap.values()).map((e) => ({
    ...e,
    queries: Array.from(e.queries),
  }));

  const countQueries = serps.length;

  // URLs présentes sur TOUTES les SERPs
  const urlsAll = urlStats.filter(
    (e) => e.queries.length === countQueries && countQueries > 1
  );

  // URLs présentes sur au moins 2 SERPs
  const urlsSharedAtLeastTwo = urlStats.filter((e) => e.queries.length >= 2);

  // URLs uniques par requête
  const uniqueByQuery = serps.map(() => []);
  urlStats.forEach((e) => {
    if (e.queries.length === 1) {
      const idx = e.queries[0];
      uniqueByQuery[idx].push(e);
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
function buildRecommendation(pairs, clusteringScore) {
  if (pairs.length === 0) {
    return {
      type: "not_enough_data",
      label: "Pas assez de données",
      message: "Il faut au minimum deux requêtes avec des SERPs valides.",
    };
  }

  const score = clusteringScore.score;

  if (score >= 60) {
    return {
      type: "one_page",
      label: "Une seule page ciblée",
      message:
        `Les SERPs sont très proches (score: ${score}/100). Vous pouvez généralement traiter ces requêtes sur une seule page bien structurée (Hn, blocs, FAQ…).`,
    };
  }

  if (score <= 30) {
    return {
      type: "multiple_pages",
      label: "Plusieurs pages distinctes",
      message:
        `Les SERPs sont peu communes (score: ${score}/100). Il est recommandé de créer plusieurs pages dédiées, chacune optimisée pour son intention de recherche.`,
    };
  }

  return {
    type: "mixed",
    label: "Cas intermédiaire",
    message:
      `Les SERPs présentent des recoupements mais aussi des différences (score: ${score}/100). Une stratégie mixte est à envisager : une page principale + des pages satellites ou sections très différenciées.`,
  };
}

// --- Handler API ---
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

    // Appel à l'API /api/scrape pour chaque requête
    const serps = [];
    for (let i = 0; i < queries.length; i++) {
      const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/scrape`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: queries[i], mode }),
      });

      if (!response.ok) {
        throw new Error(`Failed to scrape query: ${queries[i]}`);
      }

      const data = await response.json();
      serps.push(data);
    }

    // Analyse de l'intention pour chaque requête
    const intents = serps.map((serp, i) => ({
      query: serp.query,
      intent: detectSearchIntent(serp.query, serp.results, serp.serpFeatures),
    }));

    // Analyse des types de pages
    const pageTypesAnalysis = serps.map(serp => ({
      query: serp.query,
      types: serp.results.map(r => detectPageType(r.link, r.title, r.snippet)),
    }));

    // Comparaisons par paire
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
      queries: serps.map((s) => s.query),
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
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Erreur lors de l'analyse.", details: e.message },
      { status: 500 }
    );
  }
}
