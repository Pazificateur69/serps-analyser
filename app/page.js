"use client";

import { useState } from "react";

export default function Home() {
  const [q1, setQ1] = useState("");
  const [q2, setQ2] = useState("");
  const [result, setResult] = useState(null);

  const compare = async () => {
    const res = await fetch("/api/compare", {
      method: "POST",
      body: JSON.stringify({ q1, q2 }),
    });
    setResult(await res.json());
  };

  return (
    <main className="p-10 max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Comparateur de SERPs</h1>

      <input
        className="border p-3 w-full mb-3"
        placeholder="Requête 1"
        value={q1}
        onChange={(e) => setQ1(e.target.value)}
      />

      <input
        className="border p-3 w-full mb-3"
        placeholder="Requête 2"
        value={q2}
        onChange={(e) => setQ2(e.target.value)}
      />

      <button 
        onClick={compare}
        className="bg-blue-600 text-white px-6 py-3 rounded"
      >
        Comparer
      </button>

      {result && (
        <div className="mt-10">
          <h2 className="text-xl font-bold mb-4">Résultats :</h2>
          <p>Similarité exacte : {result.similarity.exactPercent}%</p>
          <p>URLs en commun : {result.similarity.commonPercent}%</p>
          <p>Titres en commun : {result.similarity.titlesPercent}%</p>
          <p>Snippets en commun : {result.similarity.snippetsPercent}%</p>
        </div>
      )}
    </main>
  );
}
