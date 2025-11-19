import { NextResponse } from "next/server";
import * as cheerio from "cheerio";

// Quelques user-agents pour éviter les blocs
const UAS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/118.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
];

function randomUA() {
  return UAS[Math.floor(Math.random() * UAS.length)];
}

export async function POST(req) {
  try {
    const { query } = await req.json();
    if (!query) {
      return NextResponse.json({ error: "Missing query" }, { status: 400 });
    }

    // Encodage sécurisé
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
      const snippet = $(el).find(".VwiC3b").text();

      if (title && link) {
        results.push({
          position: i + 1,
          title,
          link,
          snippet,
        });
      }
    });

    return NextResponse.json({ query, results });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Scrape failed" }, { status: 500 });
  }
}
