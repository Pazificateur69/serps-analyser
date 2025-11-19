"use client";

import { useState, useEffect } from "react";
import { saveToCache, getFromCache, saveToHistory, getHistory, deleteFromHistory, clearHistory } from "../lib/cache";

function ProgressBar({ value }) {
  const v = Math.max(0, Math.min(100, value || 0));
  return (
    <div className="w-full h-2 rounded-full bg-slate-800 dark:bg-slate-800 overflow-hidden">
      <div
        className={`h-full bg-emerald-500`}
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

// Composant matrice 3x3
function ComparisonMatrix({ data }) {
  if (!data || !data.queries || data.queries.length < 2) return null;

  const queries = data.queries;
  const matrix = [];

  // Construire la matrice
  for (let i = 0; i < queries.length; i++) {
    matrix[i] = [];
    for (let j = 0; j < queries.length; j++) {
      if (i === j) {
        matrix[i][j] = 100; // Diagonale
      } else {
        // Trouver la paire correspondante
        const pair = data.pairs?.find(
          p => (p.i === i && p.j === j) || (p.i === j && p.j === i)
        );
        matrix[i][j] = pair?.similarity?.commonPercent || 0;
      }
    }
  }

  return (
    <div className="p-5 rounded-2xl bg-slate-900/70 dark:bg-slate-900/70 border border-slate-800 dark:border-slate-800">
      <h3 className="text-sm font-semibold mb-4 text-slate-100 dark:text-slate-100">
        Matrice de similarité croisée
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr>
              <th className="p-2 text-left text-slate-400 dark:text-slate-400"></th>
              {queries.map((q, i) => (
                <th key={i} className="p-2 text-left text-slate-300 dark:text-slate-300 font-medium max-w-[120px] truncate">
                  {q}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {queries.map((q, i) => (
              <tr key={i}>
                <td className="p-2 text-slate-300 dark:text-slate-300 font-medium max-w-[120px] truncate">
                  {q}
                </td>
                {matrix[i].map((score, j) => (
                  <td key={j} className="p-2">
                    <div
                      className={`px-3 py-2 rounded-lg text-center font-semibold ${
                        i === j
                          ? 'bg-slate-800 dark:bg-slate-800 text-slate-400 dark:text-slate-400'
                          : score >= 60
                          ? 'bg-emerald-600/20 text-emerald-300 dark:bg-emerald-600/20 dark:text-emerald-300'
                          : score >= 30
                          ? 'bg-amber-600/20 text-amber-200 dark:bg-amber-600/20 dark:text-amber-200'
                          : 'bg-rose-600/20 text-rose-300 dark:bg-rose-600/20 dark:text-rose-300'
                      }`}
                    >
                      {score}%
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-slate-400 dark:text-slate-400">
        📊 Vert (≥60%) = SERPs très similaires • Orange (30-59%) = Similitudes partielles • Rouge (&lt;30%) = SERPs différentes
      </p>
    </div>
  );
}

// Composant graphe réseau (version simplifiée SVG)
function ClusterGraph({ data }) {
  if (!data || !data.queries || data.queries.length < 2) return null;

  const queries = data.queries;
  const centerX = 200;
  const centerY = 150;
  const radius = 80;

  // Positionner les nodes en cercle
  const nodes = queries.map((q, i) => {
    const angle = (i / queries.length) * 2 * Math.PI - Math.PI / 2;
    return {
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle),
      label: q,
      index: i,
    };
  });

  // Créer les liens
  const links = [];
  data.pairs?.forEach(pair => {
    const source = nodes[pair.i];
    const target = nodes[pair.j];
    const strength = pair.similarity.commonPercent;
    links.push({ source, target, strength });
  });

  return (
    <div className="p-5 rounded-2xl bg-slate-900/70 dark:bg-slate-900/70 border border-slate-800 dark:border-slate-800">
      <h3 className="text-sm font-semibold mb-4 text-slate-100 dark:text-slate-100">
        Graphe de clustering
      </h3>
      <svg width="400" height="300" className="mx-auto">
        {/* Liens */}
        {links.map((link, i) => (
          <line
            key={i}
            x1={link.source.x}
            y1={link.source.y}
            x2={link.target.x}
            y2={link.target.y}
            stroke={
              link.strength >= 60
                ? '#10b981'
                : link.strength >= 30
                ? '#f59e0b'
                : '#f43f5e'
            }
            strokeWidth={Math.max(1, link.strength / 20)}
            opacity={0.6}
          />
        ))}

        {/* Nodes */}
        {nodes.map((node, i) => (
          <g key={i}>
            <circle
              cx={node.x}
              cy={node.y}
              r={20}
              fill="#0f172a"
              stroke="#10b981"
              strokeWidth={2}
            />
            <text
              x={node.x}
              y={node.y + 35}
              textAnchor="middle"
              className="text-[10px] fill-slate-300 dark:fill-slate-300"
              style={{ maxWidth: '80px' }}
            >
              {node.label.substring(0, 15)}...
            </text>
          </g>
        ))}
      </svg>
      <p className="mt-3 text-xs text-slate-400 dark:text-slate-400 text-center">
        🔗 Plus le lien est épais et vert, plus les SERPs sont similaires
      </p>
    </div>
  );
}

// Composant pour afficher les SERP features
function SerpFeaturesDisplay({ serp }) {
  if (!serp.serpFeatures) return null;

  const features = serp.serpFeatures;
  const activeFeatures = Object.entries(features).filter(([_, value]) => value);

  if (activeFeatures.length === 0) return null;

  const featureLabels = {
    peopleAlsoAsk: '❓ People Also Ask',
    localPack: '📍 Local Pack',
    featuredSnippet: '⭐ Featured Snippet',
    videos: '🎥 Vidéos',
    images: '🖼️ Images',
    topStories: '📰 Actualités',
    faq: '💬 FAQ',
    maps: '🗺️ Maps',
    reviews: '⭐ Avis',
    knowledge: '📚 Knowledge Panel',
  };

  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
      {activeFeatures.map(([key, _]) => (
        <span
          key={key}
          className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] bg-blue-600/20 text-blue-300 dark:bg-blue-600/20 dark:text-blue-300 border border-blue-500/30 dark:border-blue-500/30"
        >
          {featureLabels[key] || key}
        </span>
      ))}
    </div>
  );
}

// Composant pour afficher l'intention
function IntentBadge({ intent }) {
  if (!intent) return null;

  const intentColors = {
    navigational: 'bg-purple-600/20 text-purple-300 border-purple-500/30',
    informational: 'bg-blue-600/20 text-blue-300 border-blue-500/30',
    transactional: 'bg-green-600/20 text-green-300 border-green-500/30',
    commercial: 'bg-yellow-600/20 text-yellow-300 border-yellow-500/30',
    local: 'bg-orange-600/20 text-orange-300 border-orange-500/30',
    mixed: 'bg-slate-600/20 text-slate-300 border-slate-500/30',
  };

  const intentLabels = {
    navigational: '🎯 Navigationnel',
    informational: '📖 Informationnel',
    transactional: '🛒 Transactionnel',
    commercial: '💰 Commercial',
    local: '📍 Local',
    mixed: '🔀 Mixte',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs border ${
        intentColors[intent.primary] || intentColors.mixed
      }`}
    >
      {intentLabels[intent.primary] || intent.primary}
    </span>
  );
}

export default function Home() {
  const [q1, setQ1] = useState("");
  const [q2, setQ2] = useState("");
  const [q3, setQ3] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [darkMode, setDarkMode] = useState(true);
  const [mode, setMode] = useState('deep'); // 'fast' ou 'deep'
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    // Charger les préférences
    if (typeof window !== 'undefined') {
      const savedDarkMode = localStorage.getItem('darkMode');
      if (savedDarkMode !== null) {
        setDarkMode(savedDarkMode === 'true');
      }
      setHistory(getHistory());
    }
  }, []);

  useEffect(() => {
    // Sauvegarder les préférences
    if (typeof window !== 'undefined') {
      localStorage.setItem('darkMode', darkMode.toString());
      if (darkMode) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }, [darkMode]);

  const canSubmit =
    [q1, q2, q3].filter((q) => q && q.trim().length > 0).length >= 2;

  const handleCompare = async () => {
    setError("");
    setData(null);
    if (!canSubmit) {
      setError("Il faut au moins 2 requêtes.");
      return;
    }

    const queries = [q1, q2, q3].filter(q => q && q.trim().length > 0);

    // Vérifier le cache
    const cached = getFromCache(queries, mode);
    if (cached) {
      setData(cached);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q1, q2, q3, mode }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Erreur inconnue.");
      } else {
        setData(json);
        // Sauvegarder dans le cache et l'historique
        saveToCache(queries, mode, json);
        saveToHistory(queries, mode, json);
        setHistory(getHistory());
      }
    } catch (e) {
      setError("Erreur réseau.");
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format) => {
    if (!data) return;

    try {
      const res = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data, format }),
      });

      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `serp-analysis-${Date.now()}.${format}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  const getBadgeColor = (type) => {
    switch (type) {
      case "one_page":
        return "bg-emerald-600/20 text-emerald-300 border-emerald-500/40 dark:bg-emerald-600/20 dark:text-emerald-300 dark:border-emerald-500/40";
      case "multiple_pages":
        return "bg-rose-600/20 text-rose-300 border-rose-500/40 dark:bg-rose-600/20 dark:text-rose-300 dark:border-rose-500/40";
      case "mixed":
        return "bg-amber-600/20 text-amber-200 border-amber-500/40 dark:bg-amber-600/20 dark:text-amber-200 dark:border-amber-500/40";
      default:
        return "bg-slate-700 text-slate-200 border-slate-500/40 dark:bg-slate-700 dark:text-slate-200 dark:border-slate-500/40";
    }
  };

  return (
    <main className={`min-h-screen ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className="max-w-6xl mx-auto px-4 py-10">
        {/* HEADER */}
        <header className="mb-10 flex justify-between items-start">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800/70 dark:bg-slate-800/70 text-xs uppercase tracking-wide text-slate-300 dark:text-slate-300 border border-slate-700 dark:border-slate-700">
              <span>Outil SEO Pro</span>
              <span className="w-1 h-1 rounded-full bg-emerald-400" />
              <span>Comparateur SERP Avancé</span>
            </div>
            <h1 className="mt-4 text-3xl md:text-4xl font-bold">
              Analyseur SERP Professionnel :{" "}
              <span className="text-emerald-400 dark:text-emerald-400">
                Intent • Features • Clustering
              </span>
            </h1>
            <p className="mt-3 text-sm md:text-base text-slate-600 dark:text-slate-300 max-w-2xl">
              Analyse avancée des SERPs avec détection d'intention, SERP features, clustering automatique et export des résultats.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2.5 rounded-xl bg-slate-800/70 dark:bg-slate-800/70 hover:bg-slate-700 dark:hover:bg-slate-700 border border-slate-700 dark:border-slate-700 transition"
              title={darkMode ? 'Mode clair' : 'Mode sombre'}
            >
              {darkMode ? '☀️' : '🌙'}
            </button>
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="p-2.5 rounded-xl bg-slate-800/70 dark:bg-slate-800/70 hover:bg-slate-700 dark:hover:bg-slate-700 border border-slate-700 dark:border-slate-700 transition"
              title="Historique"
            >
              📜
            </button>
          </div>
        </header>

        {/* HISTORIQUE */}
        {showHistory && (
          <section className="mb-8 p-5 rounded-2xl bg-slate-900/70 dark:bg-slate-900/70 border border-slate-800 dark:border-slate-800 shadow-xl shadow-black/30">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-semibold">Historique des analyses</h3>
              <button
                onClick={() => {
                  clearHistory();
                  setHistory([]);
                }}
                className="text-xs text-rose-400 hover:text-rose-300 dark:text-rose-400 dark:hover:text-rose-300"
              >
                Effacer tout
              </button>
            </div>
            <div className="space-y-2 max-h-64 overflow-auto">
              {history.length === 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-500">Aucune analyse dans l'historique</p>
              )}
              {history.map((entry) => (
                <div
                  key={entry.id}
                  className="flex justify-between items-center p-2 rounded-lg bg-slate-950/60 dark:bg-slate-950/60 border border-slate-800 dark:border-slate-800 text-xs"
                >
                  <div>
                    <p className="text-slate-300 dark:text-slate-300 font-medium">
                      {entry.queries.join(' • ')}
                    </p>
                    <p className="text-slate-500 dark:text-slate-500 text-[10px]">
                      Score: {entry.clusteringScore}/100 • {entry.recommendation} • {new Date(entry.timestamp).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      deleteFromHistory(entry.id);
                      setHistory(getHistory());
                    }}
                    className="text-rose-400 hover:text-rose-300 dark:text-rose-400 dark:hover:text-rose-300"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* FORM */}
        <section className="mb-8 p-5 rounded-2xl bg-slate-200 dark:bg-slate-900/70 border border-slate-300 dark:border-slate-800 shadow-xl shadow-black/10 dark:shadow-black/30">
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Requête n°1 (obligatoire)
              </label>
              <input
                className="w-full rounded-xl bg-white dark:bg-slate-950/70 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                placeholder="ex : couvreur lyon"
                value={q1}
                onChange={(e) => setQ1(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Requête n°2 (obligatoire)
              </label>
              <input
                className="w-full rounded-xl bg-white dark:bg-slate-950/70 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                placeholder="ex : zingueur lyon"
                value={q2}
                onChange={(e) => setQ2(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Requête n°3 (optionnelle)
              </label>
              <input
                className="w-full rounded-xl bg-white dark:bg-slate-950/70 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                placeholder="ex : couvreur zingueur lyon"
                value={q3}
                onChange={(e) => setQ3(e.target.value)}
              />
            </div>
          </div>

          {/* MODE SELECTION */}
          <div className="mt-4 flex items-center gap-4">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Mode d'analyse :
            </label>
            <button
              onClick={() => setMode('fast')}
              className={`px-3 py-1.5 rounded-lg text-xs transition ${
                mode === 'fast'
                  ? 'bg-emerald-500 text-white'
                  : 'bg-slate-300 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              ⚡ Rapide
            </button>
            <button
              onClick={() => setMode('deep')}
              className={`px-3 py-1.5 rounded-lg text-xs transition ${
                mode === 'deep'
                  ? 'bg-emerald-500 text-white'
                  : 'bg-slate-300 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              🔍 Complet
            </button>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              {mode === 'fast' ? 'Résultats uniquement' : 'Avec SERP features et analyse complète'}
            </span>
          </div>

          {error && (
            <p className="mt-3 text-sm text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-900/20 border border-rose-300 dark:border-rose-700/50 rounded-xl px-3 py-2">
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
                    ? "bg-emerald-500 hover:bg-emerald-400 text-white"
                    : "bg-slate-400 dark:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-not-allowed"
                }`}
            >
              {loading && (
                <span className="w-4 h-4 border-2 border-white dark:border-slate-900 border-t-transparent rounded-full animate-spin" />
              )}
              <span>Lancer l'analyse</span>
            </button>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              ⚠️ Scraping respectueux de Google
            </p>
          </div>
        </section>

        {/* RESULTATS */}
        {data && (
          <section className="space-y-6">
            {/* SCORE GLOBAL + RECO */}
            <div className="grid md:grid-cols-2 gap-5">
              <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-600/20 to-emerald-900/20 border border-emerald-500/40 dark:from-emerald-600/20 dark:to-emerald-900/20 dark:border-emerald-500/40">
                <p className="text-xs uppercase tracking-wide mb-1 text-emerald-300 dark:text-emerald-300">
                  Score de clustering global
                </p>
                <h2 className="text-5xl font-bold mb-2 text-emerald-400 dark:text-emerald-400">
                  {data.clusteringScore?.score || 0}/100
                </h2>
                <p className="text-sm text-slate-100 dark:text-slate-100">
                  {data.clusteringScore?.clusterType === 'unique_cluster'
                    ? '✅ Les requêtes forment un cluster unique'
                    : data.clusteringScore?.clusterType === 'separate_clusters'
                    ? '❌ Les requêtes forment des clusters séparés'
                    : '⚠️ Clustering mixte avec chevauchements'}
                </p>
              </div>

              <div
                className={`p-5 rounded-2xl border ${getBadgeColor(
                  data.recommendation?.type
                )}`}
              >
                <p className="text-xs uppercase tracking-wide mb-1">
                  Recommandation SEO
                </p>
                <h2 className="text-lg font-semibold mb-1">
                  {data.recommendation?.label}
                </h2>
                <p className="text-sm text-slate-100/90 dark:text-slate-100/90">
                  {data.recommendation?.message}
                </p>
              </div>
            </div>

            {/* INTENTIONS ET ENTITÉS */}
            <div className="grid md:grid-cols-2 gap-5">
              <div className="p-5 rounded-2xl bg-slate-200 dark:bg-slate-900/70 border border-slate-300 dark:border-slate-800">
                <h3 className="text-sm font-semibold mb-3 text-slate-900 dark:text-slate-100">
                  Intentions de recherche détectées
                </h3>
                <div className="space-y-2">
                  {data.intents?.map((item, i) => (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 dark:text-slate-300 font-medium">{item.query}</span>
                      <IntentBadge intent={item.intent} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-200 dark:bg-slate-900/70 border border-slate-300 dark:border-slate-800">
                <h3 className="text-sm font-semibold mb-3 text-slate-900 dark:text-slate-100">
                  Mots-clés communs et entités
                </h3>
                <div className="space-y-2 text-xs">
                  {data.commonKeywords && data.commonKeywords.length > 0 && (
                    <div>
                      <p className="text-slate-600 dark:text-slate-400 font-medium mb-1">🔑 Mots-clés fréquents :</p>
                      <div className="flex flex-wrap gap-1">
                        {data.commonKeywords.slice(0, 10).map((kw, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-full bg-blue-600/20 dark:bg-blue-600/20 text-blue-700 dark:text-blue-300 border border-blue-500/30 dark:border-blue-500/30"
                          >
                            {kw.word} ({kw.count})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {data.entities && (
                    <>
                      {data.entities.cities?.length > 0 && (
                        <div>
                          <p className="text-slate-600 dark:text-slate-400 font-medium mb-1">📍 Villes :</p>
                          <p className="text-slate-700 dark:text-slate-300">{data.entities.cities.join(', ')}</p>
                        </div>
                      )}
                      {data.entities.services?.length > 0 && (
                        <div>
                          <p className="text-slate-600 dark:text-slate-400 font-medium mb-1">🛠️ Services :</p>
                          <p className="text-slate-700 dark:text-slate-300">{data.entities.services.join(', ')}</p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* MATRICE ET GRAPHE */}
            <div className="grid lg:grid-cols-2 gap-5">
              <ComparisonMatrix data={data} />
              <ClusterGraph data={data} />
            </div>

            {/* SERP FEATURES ET LOCAL PACK */}
            {mode === 'deep' && data.serps && (
              <div className="p-5 rounded-2xl bg-slate-200 dark:bg-slate-900/70 border border-slate-300 dark:border-slate-800">
                <h3 className="text-sm font-semibold mb-4 text-slate-900 dark:text-slate-100">
                  SERP Features détectées par requête
                </h3>
                <div className="grid md:grid-cols-3 gap-4">
                  {data.serps.map((serp, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-800"
                    >
                      <p className="font-medium text-slate-900 dark:text-slate-100 mb-2 text-xs">
                        {serp.query}
                      </p>
                      <SerpFeaturesDisplay serp={serp} />
                      {serp.localPack && serp.localPack.present && (
                        <div className="mt-3 text-[10px]">
                          <p className="font-semibold text-slate-700 dark:text-slate-300 mb-1">📍 Local Pack :</p>
                          {serp.localPack.businesses.slice(0, 3).map((business, j) => (
                            <p key={j} className="text-slate-600 dark:text-slate-400">
                              • {business.name} {business.rating !== 'N/A' && `(${business.rating})`}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* COMPARAISONS PAR PAIRE */}
            <div className="p-5 rounded-2xl bg-slate-200 dark:bg-slate-900/70 border border-slate-300 dark:border-slate-800">
              <h3 className="text-sm font-semibold mb-4 text-slate-900 dark:text-slate-100">
                Similarité par paire de requêtes
              </h3>
              <div className="space-y-4">
                {data.pairs.map((pair, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-800 px-4 py-3"
                  >
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                      {pair.queries[0]}{" "}
                      <span className="text-slate-500 dark:text-slate-500">vs</span>{" "}
                      {pair.queries[1]}
                    </p>
                    <div className="grid md:grid-cols-2 gap-3 text-xs">
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-slate-700 dark:text-slate-300">Similarité exacte</span>
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {pair.similarity.exactPercent}%
                          </span>
                        </div>
                        <ProgressBar value={pair.similarity.exactPercent} />
                      </div>
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-slate-700 dark:text-slate-300">URLs en commun</span>
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {pair.similarity.commonPercent}%
                          </span>
                        </div>
                        <ProgressBar value={pair.similarity.commonPercent} />
                      </div>
                      <div>
                        <div className="flex justify-between mb-1 mt-2 md:mt-0">
                          <span className="text-slate-700 dark:text-slate-300">Titres en commun</span>
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {pair.similarity.titlesPercent}%
                          </span>
                        </div>
                        <ProgressBar value={pair.similarity.titlesPercent} />
                      </div>
                      <div>
                        <div className="flex justify-between mb-1 mt-2 md:mt-0">
                          <span className="text-slate-700 dark:text-slate-300">Snippets en commun</span>
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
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
              <div className="p-4 rounded-2xl bg-slate-200 dark:bg-slate-900/70 border border-slate-300 dark:border-slate-800">
                <h3 className="text-sm font-semibold mb-2 text-slate-900 dark:text-slate-100">
                  URLs présentes sur toutes les SERPs
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 mb-2">
                  Idéales pour comprendre le cœur de l'intention commune.
                </p>
                <div className="space-y-2 max-h-56 overflow-auto pr-1">
                  {data.urlStats.urlsAll.length === 0 && (
                    <p className="text-xs text-slate-500 dark:text-slate-500">
                      Aucune URL commune à toutes les requêtes.
                    </p>
                  )}
                  {data.urlStats.urlsAll.map((u, i) => (
                    <div
                      key={i}
                      className="text-xs bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-800 rounded-lg px-2 py-1.5"
                    >
                      <a
                        href={u.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block text-emerald-600 dark:text-emerald-300 truncate hover:underline"
                      >
                        {u.url}
                      </a>
                      {u.pageType && (
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                          Type: {u.pageType}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-200 dark:bg-slate-900/70 border border-slate-300 dark:border-slate-800">
                <h3 className="text-sm font-semibold mb-2 text-slate-900 dark:text-slate-100">
                  URLs partagées par au moins 2 requêtes
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 mb-2">
                  Montrent les zones de chevauchement entre vos mots-clés.
                </p>
                <div className="space-y-2 max-h-56 overflow-auto pr-1">
                  {data.urlStats.urlsSharedAtLeastTwo.length === 0 && (
                    <p className="text-xs text-slate-500 dark:text-slate-500">
                      Aucune URL partagée par plusieurs requêtes.
                    </p>
                  )}
                  {data.urlStats.urlsSharedAtLeastTwo.map((u, i) => (
                    <div
                      key={i}
                      className="text-xs bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-800 rounded-lg px-2 py-1.5"
                    >
                      <a
                        href={u.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block text-sky-600 dark:text-sky-300 truncate hover:underline"
                      >
                        {u.url}
                      </a>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Présente sur :{" "}
                        {u.queries
                          .map((idx) => data.queries[idx])
                          .join(" · ")}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-200 dark:bg-slate-900/70 border border-slate-300 dark:border-slate-800">
                <h3 className="text-sm font-semibold mb-2 text-slate-900 dark:text-slate-100">
                  URLs uniques par requête
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 mb-2">
                  Informent sur ce que chaque requête a de vraiment spécifique.
                </p>
                <div className="space-y-3 max-h-56 overflow-auto pr-1">
                  {data.urlStats.uniqueByQuery.map((list, idx) => (
                    <div key={idx}>
                      <p className="text-[11px] font-medium text-slate-700 dark:text-slate-200 mb-1">
                        {data.queries[idx]}
                      </p>
                      {list.length === 0 && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-500 mb-1">
                          Aucune URL exclusivement présente sur cette requête.
                        </p>
                      )}
                      {list.slice(0, 5).map((u, i) => (
                        <a
                          key={i}
                          href={u.url}
                          target="_blank"
                          rel="noreferrer"
                          className="block text-[11px] text-violet-600 dark:text-violet-300 truncate mb-0.5 hover:underline"
                        >
                          {u.url}
                        </a>
                      ))}
                      {list.length > 5 && (
                        <p className="text-[10px] text-slate-500 dark:text-slate-500">
                          + {list.length - 5} autres…
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* EXPORT BUTTONS */}
            <div className="flex justify-center gap-3">
              <button
                onClick={() => handleExport('csv')}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-sm font-medium transition"
              >
                📥 Exporter CSV
              </button>
              <button
                onClick={() => handleExport('json')}
                className="px-4 py-2 rounded-xl bg-blue-500 hover:bg-blue-400 text-white text-sm font-medium transition"
              >
                📥 Exporter JSON
              </button>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
