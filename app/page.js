"use client";

import { useState } from "react";

function ProgressBar({ value }) {
  const v = Math.max(0, Math.min(100, value || 0));
  return (
    <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
      <div
        className={`h-full bg-emerald-500`}
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

export default function Home() {
  const [q1, setQ1] = useState("");
  const [q2, setQ2] = useState("");
  const [q3, setQ3] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const canSubmit =
    [q1, q2, q3].filter((q) => q && q.trim().length > 0).length >= 2;

  const handleCompare = async () => {
    setError("");
    setData(null);
    if (!canSubmit) {
      setError("Il faut au moins 2 requêtes.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q1, q2, q3 }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Erreur inconnue.");
      } else {
        setData(json);
      }
    } catch (e) {
      setError("Erreur réseau.");
    } finally {
      setLoading(false);
    }
  };

  const getBadgeColor = (type) => {
    switch (type) {
      case "one_page":
        return "bg-emerald-600/20 text-emerald-300 border-emerald-500/40";
      case "multiple_pages":
        return "bg-rose-600/20 text-rose-300 border-rose-500/40";
      case "mixed":
        return "bg-amber-600/20 text-amber-200 border-amber-500/40";
      default:
        return "bg-slate-700 text-slate-200 border-slate-500/40";
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="max-w-5xl mx-auto px-4 py-10">
        {/* HEADER */}
        <header className="mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800/70 text-xs uppercase tracking-wide text-slate-300 border border-slate-700">
            <span>Outil SEO</span>
            <span className="w-1 h-1 rounded-full bg-emerald-400" />
            <span>Comparateur de SERPs</span>
          </div>
          <h1 className="mt-4 text-3xl md:text-4xl font-bold">
            Comparer les SERPs et décider :{" "}
            <span className="text-emerald-400">
              une seule page ou plusieurs ?
            </span>
          </h1>
          <p className="mt-3 text-sm md:text-base text-slate-300 max-w-2xl">
            Saisissez 2 à 3 requêtes (ex :{" "}
            <span className="italic">couvreur lyon</span>,{" "}
            <span className="italic">zingueur lyon</span>) pour analyser la
            similarité des SERPs, les URLs communes/uniques et obtenir une
            recommandation SEO.
          </p>
        </header>

        {/* FORM */}
        <section className="mb-8 p-5 rounded-2xl bg-slate-900/70 border border-slate-800 shadow-xl shadow-black/30">
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Requête n°1 (obligatoire)
              </label>
              <input
                className="w-full rounded-xl bg-slate-950/70 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                placeholder="ex : couvreur lyon"
                value={q1}
                onChange={(e) => setQ1(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Requête n°2 (obligatoire)
              </label>
              <input
                className="w-full rounded-xl bg-slate-950/70 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                placeholder="ex : zingueur lyon"
                value={q2}
                onChange={(e) => setQ2(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Requête n°3 (optionnelle)
              </label>
              <input
                className="w-full rounded-xl bg-slate-950/70 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                placeholder="ex : couvreur zingueur lyon"
                value={q3}
                onChange={(e) => setQ3(e.target.value)}
              />
            </div>
          </div>

          {error && (
            <p className="mt-3 text-sm text-rose-400 bg-rose-900/20 border border-rose-700/50 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <div className="mt-4 flex items-center justify-between gap-3">
            <button
              onClick={handleCompare}
              disabled={!canSubmit || loading}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium transition
                ${
                  canSubmit && !loading
                    ? "bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                    : "bg-slate-700 text-slate-300 cursor-not-allowed"
                }`}
            >
              {loading && (
                <span className="w-4 h-4 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
              )}
              <span>Lancer la comparaison</span>
            </button>
            <p className="text-[11px] text-slate-400">
              ⚠️ Ne pas spammer : Google n’aime pas les scrapers agressifs.
            </p>
          </div>
        </section>

        {/* RESULTATS */}
        {data && (
          <section className="space-y-6">
            {/* RECO */}
            <div
              className={`p-5 rounded-2xl border ${getBadgeColor(
                data.recommendation?.type
              )}`}
            >
              <p className="text-xs uppercase tracking-wide mb-1">
                Recommandation globale
              </p>
              <h2 className="text-lg font-semibold mb-1">
                {data.recommendation?.label}
              </h2>
              <p className="text-sm text-slate-100/90">
                {data.recommendation?.message}
              </p>
            </div>

            {/* COMPARAISONS PAR PAIRE */}
            <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800">
              <h3 className="text-sm font-semibold mb-4 text-slate-100">
                Similarité par paire de requêtes
              </h3>
              <div className="space-y-4">
                {data.pairs.map((pair, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-slate-950/60 border border-slate-800 px-4 py-3"
                  >
                    <p className="text-xs font-medium text-slate-300 mb-2">
                      {pair.queries[0]}{" "}
                      <span className="text-slate-500">vs</span>{" "}
                      {pair.queries[1]}
                    </p>
                    <div className="grid md:grid-cols-2 gap-3 text-xs">
                      <div>
                        <div className="flex justify-between mb-1">
                          <span>Similarité exacte</span>
                          <span className="font-semibold">
                            {pair.similarity.exactPercent}%
                          </span>
                        </div>
                        <ProgressBar value={pair.similarity.exactPercent} />
                      </div>
                      <div>
                        <div className="flex justify-between mb-1">
                          <span>URLs en commun</span>
                          <span className="font-semibold">
                            {pair.similarity.commonPercent}%
                          </span>
                        </div>
                        <ProgressBar value={pair.similarity.commonPercent} />
                      </div>
                      <div>
                        <div className="flex justify-between mb-1 mt-2 md:mt-0">
                          <span>Titres en commun</span>
                          <span className="font-semibold">
                            {pair.similarity.titlesPercent}%
                          </span>
                        </div>
                        <ProgressBar value={pair.similarity.titlesPercent} />
                      </div>
                      <div>
                        <div className="flex justify-between mb-1 mt-2 md:mt-0">
                          <span>Snippets en commun</span>
                          <span className="font-semibold">
                            {pair.similarity.snippetsPercent}%
                          </span>
                        </div>
                        <ProgressBar value={pair.similarity.snippetsPercent} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* LIENS COMMUNS / UNIQUES */}
            <div className="grid lg:grid-cols-3 gap-5">
              {/* URLs sur toutes les SERPs */}
              <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800">
                <h3 className="text-sm font-semibold mb-2">
                  URLs présentes sur toutes les SERPs
                </h3>
                <p className="text-[11px] text-slate-400 mb-2">
                  Idéales pour comprendre le cœur de l’intention commune.
                </p>
                <div className="space-y-2 max-h-56 overflow-auto pr-1">
                  {data.urlStats.urlsAll.length === 0 && (
                    <p className="text-xs text-slate-500">
                      Aucune URL commune à toutes les requêtes.
                    </p>
                  )}
                  {data.urlStats.urlsAll.map((u, i) => (
                    <div
                      key={i}
                      className="text-xs bg-slate-950/60 border border-slate-800 rounded-lg px-2 py-1.5"
                    >
                      <a
                        href={u.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block text-emerald-300 truncate"
                      >
                        {u.url}
                      </a>
                    </div>
                  ))}
                </div>
              </div>

              {/* URLs partagées par ≥ 2 requêtes */}
              <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800">
                <h3 className="text-sm font-semibold mb-2">
                  URLs partagées par au moins 2 requêtes
                </h3>
                <p className="text-[11px] text-slate-400 mb-2">
                  Montrent les zones de chevauchement entre vos mots-clés.
                </p>
                <div className="space-y-2 max-h-56 overflow-auto pr-1">
                  {data.urlStats.urlsSharedAtLeastTwo.length === 0 && (
                    <p className="text-xs text-slate-500">
                      Aucune URL partagée par plusieurs requêtes.
                    </p>
                  )}
                  {data.urlStats.urlsSharedAtLeastTwo.map((u, i) => (
                    <div
                      key={i}
                      className="text-xs bg-slate-950/60 border border-slate-800 rounded-lg px-2 py-1.5"
                    >
                      <a
                        href={u.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block text-sky-300 truncate"
                      >
                        {u.url}
                      </a>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Présente sur :{" "}
                        {u.queries
                          .map((idx) => data.queries[idx])
                          .join(" · ")}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* URLs uniques */}
              <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800">
                <h3 className="text-sm font-semibold mb-2">
                  URLs uniques par requête
                </h3>
                <p className="text-[11px] text-slate-400 mb-2">
                  Informent sur ce que chaque requête a de vraiment spécifique.
                </p>
                <div className="space-y-3 max-h-56 overflow-auto pr-1">
                  {data.urlStats.uniqueByQuery.map((list, idx) => (
                    <div key={idx}>
                      <p className="text-[11px] font-medium text-slate-200 mb-1">
                        {data.queries[idx]}
                      </p>
                      {list.length === 0 && (
                        <p className="text-[11px] text-slate-500 mb-1">
                          Aucune URL exclusivement présente sur cette requête.
                        </p>
                      )}
                      {list.slice(0, 5).map((u, i) => (
                        <a
                          key={i}
                          href={u.url}
                          target="_blank"
                          rel="noreferrer"
                          className="block text-[11px] text-violet-300 truncate mb-0.5"
                        >
                          {u.url}
                        </a>
                      ))}
                      {list.length > 5 && (
                        <p className="text-[10px] text-slate-500">
                          + {list.length - 5} autres…
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* SERP DETAIL (optionnel mais pratique) */}
            <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800">
              <h3 className="text-sm font-semibold mb-4">
                Aperçu des SERPs (Top 10)
              </h3>
              <div className="grid md:grid-cols-3 gap-4 text-xs">
                {data.serps.map((serp, idx) => (
                  <div
                    key={idx}
                    className="bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-3"
                  >
                    <p className="font-medium text-slate-100 mb-2">
                      {serp.query}
                    </p>
                    <div className="space-y-2 max-h-72 overflow-auto pr-1">
                      {serp.results.map((r) => (
                        <div key={r.position}>
                          <p className="text-[10px] text-slate-500">
                            #{r.position}
                          </p>
                          <a
                            href={r.link}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] text-sky-300 font-medium block truncate"
                          >
                            {r.title}
                          </a>
                          {r.snippet && (
                            <p className="text-[11px] text-slate-400 line-clamp-2">
                              {r.snippet}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
