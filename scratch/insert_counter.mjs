import fs from 'fs';

let idx = fs.readFileSync('index.html', 'utf8');

const OLD = `      function fetchCount() {
        fetch('/api/stats', { cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (data) {
            if (!data || typeof data.count !== 'number') return;
            if (data.count > BASELINE) animateToCount(data.count);
          })
          .catch(function () {});
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', fetchCount);
      } else {
        fetchCount();
      }`;

const NEW = `      var lastCount = BASELINE;

      function fetchCount() {
        fetch('/api/stats', { cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (data) {
            if (!data || typeof data.count !== 'number') return;
            if (data.count > lastCount) {
              lastCount = data.count;
              animateToCount(data.count);
            }
          })
          .catch(function () {});
      }

      // Fetch on load
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', fetchCount);
      } else {
        fetchCount();
      }

      // Re-fetch every 2 minutes while tab is open
      setInterval(fetchCount, 120000);`;

if (!idx.includes(OLD)) { console.error('anchor not found'); process.exit(1); }
idx = idx.replace(OLD, NEW);
fs.writeFileSync('index.html', idx, 'utf8');
console.log('Live polling added:', idx.includes('setInterval(fetchCount, 120000)'));
