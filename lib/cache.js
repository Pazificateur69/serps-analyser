// Système de cache intelligent pour les analyses SERP

const CACHE_PREFIX = 'serps_cache_';
const HISTORY_KEY = 'serps_history';
const DEFAULT_TTL = 2 * 60 * 60 * 1000; // 2 heures par défaut

// Générer une clé de cache à partir des requêtes
export function generateCacheKey(queries, mode = 'deep') {
  const sortedQueries = [...queries].sort().join('|');
  return `${CACHE_PREFIX}${sortedQueries}_${mode}`;
}

// Vérifier si le cache est disponible (browser only)
export function isCacheAvailable() {
  return typeof window !== 'undefined' && window.localStorage;
}

// Sauvegarder dans le cache
export function saveToCache(queries, mode, data, ttl = DEFAULT_TTL) {
  if (!isCacheAvailable()) return false;

  const cacheKey = generateCacheKey(queries, mode);
  const cacheEntry = {
    data,
    timestamp: Date.now(),
    ttl,
    queries,
    mode,
  };

  try {
    localStorage.setItem(cacheKey, JSON.stringify(cacheEntry));
    return true;
  } catch (error) {
    console.error('Failed to save to cache:', error);
    return false;
  }
}

// Récupérer depuis le cache
export function getFromCache(queries, mode) {
  if (!isCacheAvailable()) return null;

  const cacheKey = generateCacheKey(queries, mode);

  try {
    const cached = localStorage.getItem(cacheKey);
    if (!cached) return null;

    const cacheEntry = JSON.parse(cached);
    const now = Date.now();

    // Vérifier si le cache est expiré
    if (now - cacheEntry.timestamp > cacheEntry.ttl) {
      localStorage.removeItem(cacheKey);
      return null;
    }

    return cacheEntry.data;
  } catch (error) {
    console.error('Failed to read from cache:', error);
    return null;
  }
}

// Nettoyer le cache expiré
export function cleanExpiredCache() {
  if (!isCacheAvailable()) return;

  try {
    const keys = Object.keys(localStorage);
    const now = Date.now();

    keys.forEach(key => {
      if (key.startsWith(CACHE_PREFIX)) {
        try {
          const cached = localStorage.getItem(key);
          if (cached) {
            const cacheEntry = JSON.parse(cached);
            if (now - cacheEntry.timestamp > cacheEntry.ttl) {
              localStorage.removeItem(key);
            }
          }
        } catch (e) {
          // Supprimer les entrées corrompues
          localStorage.removeItem(key);
        }
      }
    });
  } catch (error) {
    console.error('Failed to clean cache:', error);
  }
}

// Système d'historique
export function saveToHistory(queries, mode, result) {
  if (!isCacheAvailable()) return false;

  try {
    const history = getHistory();
    const newEntry = {
      id: Date.now(),
      queries,
      mode,
      timestamp: Date.now(),
      clusteringScore: result.clusteringScore?.score || 0,
      recommendation: result.recommendation?.type || 'unknown',
    };

    history.unshift(newEntry);

    // Garder seulement les 50 dernières analyses
    const trimmedHistory = history.slice(0, 50);

    localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmedHistory));
    return true;
  } catch (error) {
    console.error('Failed to save to history:', error);
    return false;
  }
}

// Récupérer l'historique
export function getHistory() {
  if (!isCacheAvailable()) return [];

  try {
    const history = localStorage.getItem(HISTORY_KEY);
    return history ? JSON.parse(history) : [];
  } catch (error) {
    console.error('Failed to read history:', error);
    return [];
  }
}

// Supprimer une entrée de l'historique
export function deleteFromHistory(id) {
  if (!isCacheAvailable()) return false;

  try {
    const history = getHistory();
    const filtered = history.filter(entry => entry.id !== id);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(filtered));
    return true;
  } catch (error) {
    console.error('Failed to delete from history:', error);
    return false;
  }
}

// Nettoyer tout l'historique
export function clearHistory() {
  if (!isCacheAvailable()) return false;

  try {
    localStorage.removeItem(HISTORY_KEY);
    return true;
  } catch (error) {
    console.error('Failed to clear history:', error);
    return false;
  }
}

// Nettoyer tout le cache
export function clearAllCache() {
  if (!isCacheAvailable()) return false;

  try {
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (key.startsWith(CACHE_PREFIX)) {
        localStorage.removeItem(key);
      }
    });
    return true;
  } catch (error) {
    console.error('Failed to clear cache:', error);
    return false;
  }
}

// Obtenir les statistiques du cache
export function getCacheStats() {
  if (!isCacheAvailable()) return { entries: 0, size: 0 };

  try {
    const keys = Object.keys(localStorage);
    const cacheKeys = keys.filter(key => key.startsWith(CACHE_PREFIX));

    let totalSize = 0;
    cacheKeys.forEach(key => {
      const value = localStorage.getItem(key);
      if (value) {
        totalSize += value.length;
      }
    });

    return {
      entries: cacheKeys.length,
      size: totalSize,
      sizeKB: (totalSize / 1024).toFixed(2),
    };
  } catch (error) {
    console.error('Failed to get cache stats:', error);
    return { entries: 0, size: 0 };
  }
}
