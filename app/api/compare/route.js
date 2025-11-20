import { NextResponse } from "next/server";

// --- Scraper externe sur port 4000 ---
async function scrapeSerp(query) {
  const res = await fetch("http://localhost:4000/scrape", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query })
  });

  if (!res.ok) {
    console.error("❌ Erreur scraper externe :", res.status);
    return { query, results: [] };
  }

  const data = await res.json();
  return { query, results: data.results || [] };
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

// -------------------------------
// Recommandation SEO
// -------------------------------
function buildRecommendation(pairs) {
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

  if (avgCommon >= 60 && avgTitles >= 50) {
    return {
      type: "one_page",
      label: "Une seule page ciblée",
      message:
        "Les SERPs sont très proches. Une seule page optimisée suffit.",
    };
  }

  if (avgCommon <= 30 && avgTitles <= 30) {
    return {
      type: "multiple_pages",
      label: "Plusieurs pages distinctes",
      message:
        "Les SERPs sont très différentes. Créez plusieurs pages dédiées.",
    };
  }

  return {
    type: "mixed",
    label: "Cas intermédiaire",
    message:
      "Les SERPs sont mixtes. Envisagez une page principale + pages satellites.",
  };
}

// -------------------------------
// 🛠️ HANDLER API Next.js
// -------------------------------
export async function POST(req) {
  try {
    const { q1, q2, q3 } = await req.json();

    const queries = [q1, q2, q3].filter((q) => q && q.trim().length > 0);

    if (queries.length < 2) {
      return NextResponse.json(
        { error: "Il faut au moins 2 requêtes." },
        { status: 400 }
      );
    }

    console.log("🔍 Appel au scraper externe (Node.js + Puppeteer Stealth)...");
    const serps = [];

    for (let i = 0; i < queries.length; i++) {
      console.log(" → Scraping :", queries[i]);
      const data = await scrapeSerp(queries[i]);
      serps.push(data);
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
    const recommendation = buildRecommendation(pairs);

    return NextResponse.json({
      queries,
      serps,
      pairs,
      urlStats,
      recommendation,
    });
  } catch (error) {
    console.error("❌ API ERROR :", error);
    return NextResponse.json(
      { error: "Erreur serveur : " + error.message },
      { status: 500 }
    );
  }
}
