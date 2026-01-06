document.addEventListener('DOMContentLoaded', function() {
    const scrapButton = document.getElementById('scrap-button');

    scrapButton.addEventListener('click', function() {
        chrome.runtime.sendMessage({ action: 'scrapeData' }, function(response) {
            if (response && response.data) {
                displayData(response.data);
            } else {
                alert('No data found or an error occurred.');
            }
        });
    });

    function displayData(data) {
        const resultContainer = document.getElementById('result-container');
        resultContainer.innerHTML = '';

        data.forEach(item => {
            const itemElement = document.createElement('div');
            itemElement.className = 'result-item';
            itemElement.innerHTML = `
                <h3>${item.name}</h3>
                <p>Rating: ${item.rating}</p>
                <p>Reviews: ${item.reviews}</p>
                <p>Address: ${item.address}</p>
            `;
            resultContainer.appendChild(itemElement);
        });
    }
});

// Removed incorrect DOM handlers that tried to bind popup buttons in page context.
// Instead inject a small script into the page so a page-visible runner exists (window.__mapsScraperRun)
// This makes the runner accessible when executing scripts with world: 'MAIN'.

(function () {
  console.info('maps-scraper (content): loader', { time: new Date().toISOString() });

  const pageRunnerCode = `(() => {
    if (window.__mapsScraperRun) return;
    console.info('page-runner: installed');

    const plusCodeRe = /[A-Z0-9]{1,}\\+[A-Z0-9]{1,}/i;
    const priceRe = /[€£$₹]|\\d+\\s*[–-]\\s*\\d+|\\d+\\s*\\/\\s*person/i;
    const openRe = /\\b(Open|Closed|Opens|Closes|Open 24 hours)\\b/i;

    function safeText(el, sel) { try { return el?.querySelector(sel)?.textContent?.trim() || ''; } catch(e) { return ''; } }

    function collectW4EfsdTexts(el) {
      const nodes = el.querySelectorAll('.W4Efsd');
      const out = [];
      for (const n of nodes) {
        for (const span of n.querySelectorAll('span')) {
          const t = span.textContent?.trim();
          if (t) out.push(t);
        }
      }
      const seen = new Set();
      return out.filter(t => { if (seen.has(t)) return false; seen.add(t); return true; });
    }

    function extractThumbnail(el) { try { return el.querySelector('img')?.src || ''; } catch (e) { return ''; } }

    function parseArticle(el) {
      try {
        const name = safeText(el, '.qBF1Pd') || el.getAttribute('aria-label') || '';
        const href = el.querySelector('a.hfpxzc')?.href || '';
        const rating = safeText(el, '.MW4etd');
        const reviews = (safeText(el, '.UY7F9') || '').replace(/[()]/g,'');
        const thumb = extractThumbnail(el);
        const tokens = collectW4EfsdTexts(el);
        const price = tokens.find(t=>priceRe.test(t)) || '';
        const openStatus = (tokens.find(t=>openRe.test(t)) || '').trim();
        let address = '';
        const addrCandidate = tokens.slice().reverse().find(t => plusCodeRe.test(t) || /,|Road|Rd|Street|St|Unnamed|Service/i.test(t));
        if (addrCandidate) address = addrCandidate;
        else address = tokens.slice().reverse().find(t => !priceRe.test(t) && !openRe.test(t) && t !== rating && t !== reviews) || '';
        const categories = tokens.filter(t => t && t !== price && t !== address && !openRe.test(t) && t !== rating && t !== reviews);
        return { name, href, rating, reviews, price, categories, address, openStatus, thumbnail: thumb };
      } catch (e) {
        console.error('page-runner: parseArticle error', e);
        return null;
      }
    }

    function scrapeOnce() {
      try {
        const articles = Array.from(document.querySelectorAll('[role="article"]'));
        return articles.map((el) => parseArticle(el)).filter(Boolean);
      } catch (e) {
        console.error('page-runner: scrapeOnce failed', e);
        return [];
      }
    }

    // quick single-run
    window.__mapsScraperRun = async function ({ wait = 300 } = {}) {
      await new Promise(r => setTimeout(r, wait));
      return scrapeOnce();
    };

    // full scroll-and-scrape aggregation
    window.__mapsScraperAll = async function ({ maxScroll = 40, wait = 600, stableRounds = 3 } = {}) {
      const safeTextLocal = (el, sel) => { try { return el?.querySelector(sel)?.textContent?.trim() || ''; } catch { return ''; } };
      const parseLocal = (el) => ({
        name: safeTextLocal(el, '.qBF1Pd') || el.getAttribute('aria-label') || '',
        href: el.querySelector('a.hfpxzc')?.href || '',
        rating: safeTextLocal(el, '.MW4etd'),
        reviews: (safeTextLocal(el, '.UY7F9') || '').replace(/[()]/g,''),
        address: Array.from(el.querySelectorAll('.W4Efsd span')).map(s=>s.textContent.trim()).filter(Boolean).join(' · '),
      });

      const feed = document.querySelector('[role="feed"]') || document.querySelector('.m6QErb[aria-label^="Results"]') || document.scrollingElement || document.documentElement;
      if (!feed) throw new Error('feed element not found');

      const seen = new Set();
      const results = [];
      let lastCount = 0, stable = 0;

      for (let i = 0; i < maxScroll; i++) {
        try {
          if (feed === document.scrollingElement || feed === document.documentElement) {
            window.scrollBy({ top: 2000, behavior: 'auto' });
          } else {
            feed.scrollTop = feed.scrollHeight;
          }
        } catch (e) { /* ignore */ }

        await new Promise(r => setTimeout(r, wait));

        const articles = Array.from(document.querySelectorAll('[role="article"]'));
        for (const a of articles) {
          const item = parseLocal(a);
          const id = item.href || (item.name + '|' + item.address);
          if (!id) continue;
          if (!seen.has(id)) {
            seen.add(id);
            results.push(item);
          }
        }

        if (results.length === lastCount) stable++; else stable = 0;
        lastCount = results.length;
        if (stable >= stableRounds) break;
      }

      return results;
    };

    try {
      const feed = document.querySelector('[role="feed"], .m6QErb[aria-label^="Results"]');
      if (feed) {
        const mo = new MutationObserver((mutations) => {
          for (const m of mutations) {
            if (m.addedNodes && m.addedNodes.length) {
              console.debug('page-runner: feed mutation added', m.addedNodes.length);
            }
          }
        });
        mo.observe(feed, { childList: true, subtree: true });
        console.debug('page-runner: attached observer to feed');
      } else {
        console.debug('page-runner: feed node not found');
      }
    } catch (e) {
      console.error('page-runner: observer attach failed', e);
    }
  })();`;

  try {
    const s = document.createElement('script');
    s.textContent = pageRunnerCode;
    (document.head || document.documentElement).appendChild(s);
    s.parentNode.removeChild(s);
    console.debug('maps-scraper (content): injected page runner with full-scan API');
  } catch (e) {
    console.error('maps-scraper (content): injection failed', e);
  }
})();