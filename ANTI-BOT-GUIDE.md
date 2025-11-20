# 🛡️ Guide Anti-Bot pour SERP Scraper

## 🎯 Vue d'ensemble

Votre SERP scraper a été considérablement amélioré avec un système anti-détection professionnel qui vous permet de scraper Google **sans vous faire bloquer**. Le système fonctionne sur **Mac, Windows et Linux**.

## ✨ Nouvelles fonctionnalités

### 1. **Fingerprinting aléatoire**
- ✅ 19+ User Agents différents (Chrome, Firefox, Safari, Edge)
- ✅ Viewports aléatoires réalistes (1920x1080, 1366x768, etc.)
- ✅ Timezones aléatoires (Paris, London, New York, etc.)
- ✅ Langues et locales variées
- ✅ WebGL vendor/renderer aléatoire
- ✅ Hardware concurrency & device memory randomisés

### 2. **Headers HTTP ultra-réalistes**
- ✅ sec-ch-ua (Chrome brand headers)
- ✅ sec-ch-ua-platform
- ✅ sec-ch-ua-mobile
- ✅ Sec-Fetch-* headers
- ✅ Accept-Language randomisé
- ✅ Referer support

### 3. **Système de cookies persistants**
- ✅ Sauvegarde automatique des cookies Google
- ✅ Réutilisation entre les requêtes
- ✅ Expiration automatique après 24h

### 4. **Délais humains**
- ✅ Distribution gaussienne (2-8 secondes)
- ✅ Délais aléatoires entre requêtes
- ✅ Exponential backoff intelligent

### 5. **Support des proxies**
- ✅ Proxies rotatifs
- ✅ Support HTTP/HTTPS/SOCKS5
- ✅ Authentification proxy

### 6. **Détection de blocage**
- ✅ Détection automatique des captchas
- ✅ Rotation automatique en cas de blocage
- ✅ Screenshots automatiques des blocages

### 7. **Logging professionnel**
- ✅ 5 niveaux de debug (NONE, ERROR, WARN, INFO, DEBUG, TRACE)
- ✅ Timestamps et catégories
- ✅ Statistiques de performance

### 8. **Cross-platform**
- ✅ Détection automatique de Chrome sur Mac/Windows/Linux
- ✅ Paths cross-platform
- ✅ Temp directory adaptatif

## 🚀 Utilisation

### Mode HTTP (rapide, sans navigateur)

```bash
# Scrape basique
curl -X POST http://localhost:3000/api/scrape \
  -H "Content-Type: application/json" \
  -d '{"query": "best restaurants paris"}'

# Mode deep avec SERP features
curl -X POST http://localhost:3000/api/scrape \
  -H "Content-Type: application/json" \
  -d '{"query": "best restaurants paris", "mode": "deep"}'

# Avec debug level personnalisé
curl -X POST http://localhost:3000/api/scrape \
  -H "Content-Type: application/json" \
  -d '{"query": "best restaurants paris", "debugLevel": "DEBUG"}'
```

### Mode Puppeteer (avec navigateur, plus stealth)

```bash
# Démarrer le serveur scraper
node scraper-server.js

# Scrape avec Puppeteer
curl -X POST http://localhost:4000/scrape \
  -H "Content-Type: application/json" \
  -d '{"query": "best restaurants paris"}'

# Avec debug
curl -X POST http://localhost:4000/scrape \
  -H "Content-Type: application/json" \
  -d '{"query": "best restaurants paris", "debugLevel": "DEBUG"}'

# Avec proxy
curl -X POST http://localhost:4000/scrape \
  -H "Content-Type: application/json" \
  -d '{
    "query": "best restaurants paris",
    "proxy": {
      "host": "proxy.example.com",
      "port": 8080,
      "username": "user",
      "password": "pass",
      "protocol": "http"
    }
  }'

# Health check
curl http://localhost:4000/health
```

## 🔧 Configuration des proxies

### Configuration programmatique

```javascript
import antiBot from './lib/anti-bot-config.js';

// Configurer une liste de proxies
antiBot.setProxies([
  {
    host: "proxy1.example.com",
    port: 8080,
    username: "user1",
    password: "pass1",
    protocol: "http"
  },
  {
    host: "proxy2.example.com",
    port: 1080,
    protocol: "socks5"
  }
]);

// Obtenir le prochain proxy (rotation)
const proxy = antiBot.getNextProxy();

// Obtenir un proxy aléatoire
const randomProxy = antiBot.getRandomProxy();
```

### Configuration des niveaux de debug

```javascript
import antiBot from './lib/anti-bot-config.js';

// Changer le niveau de debug
antiBot.setDebugLevel(antiBot.DEBUG_LEVELS.DEBUG);

// Niveaux disponibles:
// - NONE (0): Aucun log
// - ERROR (1): Seulement les erreurs
// - WARN (2): Warnings et erreurs
// - INFO (3): Informations générales (défaut)
// - DEBUG (4): Détails de débogage
// - TRACE (5): Tous les détails
```

## 📊 Réponse API améliorée

```json
{
  "query": "best restaurants paris",
  "results": [
    {
      "position": 1,
      "title": "Les 10 meilleurs restaurants à Paris",
      "link": "https://example.com/restaurants",
      "snippet": "Découvrez les meilleurs restaurants..."
    }
  ],
  "serpFeatures": {
    "peopleAlsoAsk": true,
    "localPack": true,
    "featuredSnippet": false,
    "videos": true,
    "images": true,
    "topStories": false,
    "faq": false,
    "maps": true,
    "reviews": true,
    "knowledge": false
  },
  "metadata": {
    "scrapeDuration": 2341,
    "resultsCount": 10,
    "timestamp": "2025-11-20T15:30:00.000Z",
    "fingerprint": {
      "viewport": "1920x1080",
      "timezone": "Europe/Paris",
      "locale": "fr-FR"
    }
  }
}
```

## 🎮 Exemples d'utilisation avancée

### Exemple 1: Scraping avec retry automatique

```javascript
import antiBot from './lib/anti-bot-config.js';

// Le système retry automatiquement avec exponential backoff
const result = await antiBot.retryWithBackoff(
  async () => {
    // Votre code de scraping
    const response = await fetch(url, { headers });
    return response;
  },
  {
    maxRetries: 5,
    initialDelay: 2000,
    maxDelay: 16000,
    factor: 2,
    onRetry: async (attempt, error) => {
      console.log(`Retry ${attempt + 1}: ${error.message}`);
    }
  }
);
```

### Exemple 2: Gestion des cookies

```javascript
import antiBot from './lib/anti-bot-config.js';

// Sauvegarder des cookies
antiBot.saveCookies('google.com', [
  { name: 'NID', value: '511=abc...' },
  { name: 'CONSENT', value: 'YES+...' }
]);

// Récupérer des cookies
const cookies = antiBot.getCookies('google.com');

// Nettoyer les cookies
antiBot.clearCookies('google.com'); // Un domaine spécifique
antiBot.clearCookies(); // Tous les cookies
```

### Exemple 3: Génération de headers personnalisés

```javascript
import antiBot from './lib/anti-bot-config.js';

// Headers avec user agent aléatoire
const headers = antiBot.generateRealisticHeaders();

// Headers avec user agent spécifique
const userAgent = antiBot.getRandomUserAgent();
const headers2 = antiBot.generateRealisticHeaders(userAgent);

// Headers avec referer
const headers3 = antiBot.generateRealisticHeaders(null, 'https://google.com');
```

## 🔍 Détection de blocage

Le système détecte automatiquement:
- ❌ Captchas (reCAPTCHA, etc.)
- ❌ Messages "unusual traffic"
- ❌ Pages "access denied"
- ❌ Rate limiting
- ❌ Bot detection

En cas de blocage:
1. Screenshot automatique sauvegardé dans le temp directory
2. Rotation automatique de l'identité (nouveau UA, headers, etc.)
3. Retry avec délai exponentiel
4. Logging détaillé de l'erreur

## 📈 Logs et monitoring

### Exemples de logs

```
ℹ️ [2025-11-20T15:30:00.000Z] [SCRAPE_START] Starting scrape for query: "best restaurants paris" (mode: deep)
🔍 [2025-11-20T15:30:00.100Z] [USER_AGENT] Selected: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit...
🔍 [2025-11-20T15:30:00.200Z] [REQUEST] Request details
🔍 [2025-11-20T15:30:00.300Z] [FETCH] Fetching https://www.google.fr/search?...
ℹ️ [2025-11-20T15:30:02.400Z] [SCRAPE_SUCCESS] ✅ Scrape completed in 2341ms
```

### Logs d'erreur

```
❌ [2025-11-20T15:30:00.000Z] [BLOCKING] ⛔ Google blocking detected!
⚠️ [2025-11-20T15:30:00.100Z] [RETRY] Retry 1/5 after error: BLOCKED_BY_GOOGLE
ℹ️ [2025-11-20T15:30:00.200Z] [DELAY] Waiting 3500ms before retry
```

## 🎯 Meilleures pratiques

### ✅ À FAIRE

1. **Utiliser des délais humains**
   ```javascript
   await antiBot.sleep(antiBot.getHumanDelay());
   ```

2. **Varier les requêtes**
   - Ne pas scraper la même query en boucle
   - Varier les paramètres (num, hl, gl)
   - Utiliser différentes locales

3. **Utiliser des proxies**
   - Proxies résidentiels (meilleurs)
   - Rotation automatique
   - Plusieurs localisations géographiques

4. **Monitorer les logs**
   - Surveiller les erreurs de blocage
   - Analyser les temps de réponse
   - Vérifier la qualité des résultats

5. **Respecter les limites**
   - Max 10-20 requêtes/minute sans proxy
   - Max 100-200 requêtes/jour sans proxy
   - Avec proxies: beaucoup plus

### ❌ À ÉVITER

1. **Ne pas** scraper sans délais
2. **Ne pas** utiliser le même User Agent en boucle
3. **Ne pas** ignorer les erreurs de blocage
4. **Ne pas** faire trop de requêtes depuis la même IP
5. **Ne pas** scraper en headless mode (moins stealth)

## 🔐 Sécurité et légalité

⚠️ **Important**:
- Respectez les Terms of Service de Google
- Utilisez ce scraper uniquement pour des recherches légitimes
- Ne surchargez pas les serveurs de Google
- Considérez l'utilisation de l'API officielle Google Custom Search pour un usage commercial

## 🐛 Troubleshooting

### Problème: "Chrome not found"

**Solution Mac:**
```bash
# Installer Chrome
brew install --cask google-chrome
```

**Solution Windows:**
```powershell
# Télécharger et installer depuis:
# https://www.google.com/chrome/
```

**Solution Linux:**
```bash
# Ubuntu/Debian
sudo apt install google-chrome-stable

# Fedora
sudo dnf install google-chrome-stable

# Arch
yay -S google-chrome
```

### Problème: "BLOCKED_BY_GOOGLE"

**Solutions:**
1. Utiliser des proxies résidentiels
2. Augmenter les délais entre requêtes
3. Varier les User Agents et fingerprints
4. Utiliser le mode Puppeteer (plus stealth)
5. Attendre quelques heures avant de réessayer

### Problème: Screenshots ne se sauvent pas

**Solution:**
```bash
# Vérifier les permissions du temp directory
ls -la $(node -e "console.log(require('os').tmpdir())")

# Sur Windows
dir %TEMP%
```

## 📚 API Reference

### antiBot.setDebugLevel(level)
Configure le niveau de logging.

**Paramètres:**
- `level` (number): DEBUG_LEVELS.NONE | ERROR | WARN | INFO | DEBUG | TRACE

### antiBot.getRandomUserAgent()
Retourne un User Agent aléatoire avec métadonnées.

**Retour:**
```javascript
{
  ua: "Mozilla/5.0...",
  platform: "Win32",
  vendor: "Google Inc.",
  brands: [...]
}
```

### antiBot.generateRealisticHeaders(userAgent?, referer?)
Génère des headers HTTP réalistes.

**Paramètres:**
- `userAgent` (object, optional): User Agent object
- `referer` (string, optional): URL de référence

**Retour:** Object avec headers HTTP

### antiBot.generateFingerprint()
Génère un fingerprint complet pour Puppeteer.

**Retour:**
```javascript
{
  userAgent: {...},
  language: {...},
  timezone: "Europe/Paris",
  viewport: { width: 1920, height: 1080 },
  webgl: {...},
  hardwareConcurrency: 8,
  deviceMemory: 16
}
```

### antiBot.getHumanDelay()
Retourne un délai humain aléatoire (2-8s avec distribution gaussienne).

**Retour:** number (millisecondes)

### antiBot.sleep(ms)
Fonction sleep async.

**Paramètres:**
- `ms` (number): Durée en millisecondes

### antiBot.detectBlocking(html, url)
Détecte si Google bloque la requête.

**Paramètres:**
- `html` (string): Contenu HTML
- `url` (string): URL de la requête

**Retour:** boolean

### antiBot.saveCookies(domain, cookies)
Sauvegarde les cookies pour un domaine.

### antiBot.getCookies(domain)
Récupère les cookies sauvegardés.

### antiBot.retryWithBackoff(fn, options)
Exécute une fonction avec retry et exponential backoff.

## 🎉 Conclusion

Votre SERP scraper est maintenant **professionnel** et **résistant aux blocages**. Avec toutes ces améliorations, vous devriez pouvoir scraper Google **sans problème** sur Mac, Windows et Linux.

**Bon scraping ! 🚀**
