document.addEventListener('DOMContentLoaded', function() {
    const scrapButton = document.getElementById('scrap-button');
    const resultContainer = document.getElementById('result-container');

    scrapButton.addEventListener('click', function() {
        chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
            chrome.tabs.sendMessage(tabs[0].id, { action: 'scrapeData' }, function(response) {
                if (response && response.data) {
                    displayResults(response.data);
                } else {
                    resultContainer.innerHTML = 'No data found.';
                }
            });
        });
    });

    function displayResults(data) {
        resultContainer.innerHTML = '';
        data.forEach(item => {
            const div = document.createElement('div');
            div.className = 'result-item';
            div.innerHTML = `
                <h3>${item.name}</h3>
                <p>Rating: ${item.rating}</p>
                <p>Reviews: ${item.reviews}</p>
                <p>Address: ${item.address}</p>
            `;
            resultContainer.appendChild(div);
        });
    }
});

document.addEventListener('DOMContentLoaded', () => {
  const button = document.getElementById('scrap-button');
  const resultsEl = document.getElementById('results');

  if (!button || !resultsEl) return;

  function setStatus(txt) {
    resultsEl.textContent = txt;
  }

  button.addEventListener('click', async () => {
    button.disabled = true;
    button.textContent = 'Scraping… (may take a while)';
    setStatus('Starting full-scan. This can take 10–60s depending on results.');

    try {
      const tabs = await new Promise(resolve => chrome.tabs.query({ active: true, currentWindow: true }, resolve));
      const tab = tabs && tabs[0];
      if (!tab) {
        setStatus('No active tab');
        button.disabled = false;
        button.textContent = 'Scrap';
        return;
      }

      // call page API and await the full-scan result
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: async () => {
          try {
            // prefer the full API exposed by content script
            if (window.__mapsScraperAll) {
              const data = await window.__mapsScraperAll({ maxScroll: 60, wait: 700, stableRounds: 3 });
              return { ok: true, data };
            }
            // fallback: run repeated single-run scroll approach here
            const safeText = (el, sel) => { try { return el?.querySelector(sel)?.textContent?.trim() || ''; } catch { return ''; } };
            const parse = (el) => ({
              name: safeText(el, '.qBF1Pd') || el.getAttribute('aria-label') || '',
              href: el.querySelector('a.hfpxzc')?.href || '',
              rating: safeText(el, '.MW4etd'),
              reviews: (safeText(el, '.UY7F9') || '').replace(/[()]/g,''),
              address: Array.from(el.querySelectorAll('.W4Efsd span')).map(s=>s.textContent.trim()).filter(Boolean).join(' · '),
            });
            const feed = document.querySelector('[role="feed"]') || document.querySelector('.m6QErb[aria-label^="Results"]') || document.scrollingElement || document.documentElement;
            const seen = new Set();
            const results = [];
            for (let i = 0; i < 60; i++) {
              try { if (feed === document.scrollingElement || feed === document.documentElement) window.scrollBy({ top: 2000 }); else feed.scrollTop = feed.scrollHeight; } catch {}
              await new Promise(r => setTimeout(r, 700));
              const articles = Array.from(document.querySelectorAll('[role="article"]'));
              for (const a of articles) {
                const it = parse(a);
                const id = it.href || (it.name + '|' + it.address);
                if (!id) continue;
                if (!seen.has(id)) { seen.add(id); results.push(it); }
              }
              // quick heuristic to stop early
              if (results.length >= 200) break;
            }
            return { ok: true, data: results };
          } catch (e) {
            return { ok: false, error: String(e) };
          }
        }
      }, (results) => {
        try {
          if (chrome.runtime.lastError) {
            setStatus('Error: ' + chrome.runtime.lastError.message);
            return;
          }
          const res = results?.[0]?.result;
          if (!res) {
            setStatus('No data returned');
            return;
          }
          if (!res.ok) {
            setStatus('Page error: ' + (res.error || 'unknown'));
            return;
          }
          const data = res.data || [];
          if (!data.length) {
            setStatus('No items found');
          } else {
            setStatus(`Scraped ${data.length} items`);
            // render list summary and export button
            resultsEl.innerHTML = data.slice(0, 200).map(d => `<div style="padding:6px;border-bottom:1px solid #eee"><strong>${d.name||'—'}</strong><div style="color:#666">Rating: ${d.rating||'—'} · Reviews: ${d.reviews||'—'}</div><div style="font-size:12px;color:#999">${d.address||''}</div></div>`).join('');
            const btn = document.createElement('button');
            btn.textContent = 'Export JSON';
            btn.style.marginTop = '8px';
            btn.addEventListener('click', () => {
              const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'maps-scrape.json';
              a.click();
              URL.revokeObjectURL(url);
            });
            resultsEl.appendChild(btn);
          }
        } finally {
          button.disabled = false;
          button.textContent = 'Scrap';
        }
      });
    } catch (err) {
      setStatus('Unexpected error: ' + String(err));
      button.disabled = false;
      button.textContent = 'Scrap';
    }
  });
});

// paste into Google Maps page console
(async () => {
  const articles = document.querySelectorAll('[role="article"]');
  console.log('articles:', articles.length);
  const items = Array.from(articles).map(el => {
    const name = el.querySelector('.qBF1Pd')?.textContent?.trim() || el.getAttribute('aria-label') || '';
    const href = el.querySelector('a.hfpxzc')?.href || '';
    const rating = el.querySelector('.MW4etd')?.textContent?.trim() || '';
    const reviews = el.querySelector('.UY7F9')?.textContent?.trim().replace(/[()]/g,'') || '';
    const address = Array.from(el.querySelectorAll('.W4Efsd span'))
                         .map(s => s.textContent.trim()).filter(Boolean).join(' · ');
    return { name, href, rating, reviews, address };
  });
  console.log(items);
  return items;
})();