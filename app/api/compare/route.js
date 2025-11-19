import { NextResponse } from "next/server";

// Fonction analyse similarités
function compareSerps(serp1, serp2) {
  const urls1 = serp1.map(r => r.link);
  const urls2 = serp2.map(r => r.link);

  const exact = serp1.filter((r, i) => urls2[i] === r.link).length;
  const exactPercent = Math.round((exact / serp1.length) * 100);

  const common = urls1.filter(u => urls2.includes(u)).length;
  const commonPercent = Math.round((common / serp1.length) * 100);

  const titles1 = serp1.map(r => r.title.toLowerCase());
  const titles2 = serp2.map(r => r.title.toLowerCase());
  const sharedTitles = titles1.filter(t => titles2.includes(t)).length;
  const titlesPercent = Math.round((sharedTitles / serp1.length) * 100);

  const snippets1 = serp1.map(r => r.snippet.toLowerCase());
  const snippets2 = serp2.map(r => r.snippet.toLowerCase());
  const sharedSnippets = snippets1.filter(s => snippets2.includes(s)).length;
  const snippetsPercent = Math.round((sharedSnippets / serp1.length) * 100);

  return {
    exactPercent,
    commonPercent,
    titlesPercent,
    snippetsPercent
  };
}

export async function POST(req) {
  const { q1, q2 } = await req.json();

  const scrape = async (query) => {
    const res = await fetch("http://localhost:3000/api/scrape", {
      method: "POST",
      body: JSON.stringify({ query }),
    });
    return res.json();
  };

  const s1 = await scrape(q1);
  const s2 = await scrape(q2);

  const similarity = compareSerps(s1.results, s2.results);

  return NextResponse.json({
    similarity,
    serp1: s1.results,
    serp2: s2.results
  });
}
