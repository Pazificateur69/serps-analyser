import { NextResponse } from "next/server";

// Convertir les données en CSV
function convertToCSV(data) {
  const { queries, serps, pairs, clusteringScore, intents } = data;

  // Header CSV
  let csv = 'Query,Position,Title,URL,Snippet,Page Type,Intent\n';

  // Résultats par requête
  serps.forEach((serp, serpIndex) => {
    const intent = intents[serpIndex]?.intent?.primary || 'unknown';

    serp.results.forEach(result => {
      const pageType = result.pageType || 'other';
      const row = [
        `"${serp.query}"`,
        result.position,
        `"${result.title.replace(/"/g, '""')}"`,
        `"${result.link}"`,
        `"${(result.snippet || '').replace(/"/g, '""')}"`,
        pageType,
        intent,
      ].join(',');

      csv += row + '\n';
    });
  });

  // Ajouter les métriques de similarité
  csv += '\n\nPairwise Similarity\n';
  csv += 'Query 1,Query 2,Exact Match %,Common URLs %,Common Titles %,Common Snippets %\n';

  pairs.forEach(pair => {
    const row = [
      `"${pair.queries[0]}"`,
      `"${pair.queries[1]}"`,
      pair.similarity.exactPercent,
      pair.similarity.commonPercent,
      pair.similarity.titlesPercent,
      pair.similarity.snippetsPercent,
    ].join(',');

    csv += row + '\n';
  });

  // Ajouter le score de clustering
  if (clusteringScore) {
    csv += '\n\nClustering Score\n';
    csv += `Global Score,${clusteringScore.score}\n`;
    csv += `Cluster Type,${clusteringScore.clusterType}\n`;
  }

  return csv;
}

// Convertir les données en JSON formaté
function convertToJSON(data) {
  return JSON.stringify(data, null, 2);
}

// Handler API
export async function POST(req) {
  try {
    const { data, format = 'json' } = await req.json();

    if (!data) {
      return NextResponse.json({ error: "No data provided" }, { status: 400 });
    }

    if (format === 'csv') {
      const csv = convertToCSV(data);

      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="serp-analysis-${Date.now()}.csv"`,
        },
      });
    } else if (format === 'json') {
      const json = convertToJSON(data);

      return new NextResponse(json, {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="serp-analysis-${Date.now()}.json"`,
        },
      });
    } else {
      return NextResponse.json({ error: "Invalid format. Use 'csv' or 'json'" }, { status: 400 });
    }
  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json({ error: "Export failed", details: error.message }, { status: 500 });
  }
}
