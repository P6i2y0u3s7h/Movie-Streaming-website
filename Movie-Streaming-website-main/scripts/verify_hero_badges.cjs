const http = require('http');
const fs = require('fs');

async function cdpCommand(ws, method, params = {}) {
  return new Promise((resolve) => {
    const id = Math.floor(Math.random() * 100000);
    const handler = (event) => {
      const data = JSON.parse(event.data);
      if (data.id === id) {
        ws.removeEventListener('message', handler);
        resolve(data.result);
      }
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

function getCdpUrl() {
  return new Promise((resolve, reject) => {
    http.get('http://127.0.0.1:9222/json', (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        const list = JSON.parse(data);
        const target = list.find(t => t.id === '1A25FAADD52D4223D94EE669186B3D7B');
        if (target) resolve(target.webSocketDebuggerUrl);
        else reject(new Error('Target not found'));
      });
    }).on('error', reject);
  });
}

async function run() {
  const wsUrl = await getCdpUrl();
  const ws = new WebSocket(wsUrl);

  await new Promise(r => ws.onopen = r);

  const viewports = [
    { name: 'desktop', width: 1440, height: 900, deviceScaleFactor: 1 },
    { name: 'tablet', width: 768, height: 1024, deviceScaleFactor: 1 },
    { name: 'mobile', width: 375, height: 812, deviceScaleFactor: 1 },
  ];

  for (const vp of viewports) {
    console.log(`\n=== Testing Viewport: ${vp.name} (${vp.width}x${vp.height}) ===`);

    await cdpCommand(ws, 'Emulation.setDeviceMetricsOverride', {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: vp.deviceScaleFactor,
      mobile: vp.name === 'mobile',
    });

    await cdpCommand(ws, 'Page.navigate', { url: 'http://localhost:5174/tv' });
    await new Promise(r => setTimeout(r, 2500));

    const metrics = await cdpCommand(ws, 'Runtime.evaluate', {
      expression: `(() => {
        const badgeRow = document.querySelector('.hero-badges-row');
        const ratingBadge = document.querySelector('.hero-badge-rating');
        const yearBadge = document.querySelector('.hero-badge-year');
        const genreBadges = document.querySelectorAll('.hero-badge-genre');
        const title = document.querySelector('.hero-title');
        const desc = document.querySelector('.hero-description');
        const primaryBtn = document.querySelector('#hero-play-btn');

        if (!badgeRow) return { error: 'badgeRow not found' };

        const rowRect = badgeRow.getBoundingClientRect();
        const ratingRect = ratingBadge ? ratingBadge.getBoundingClientRect() : null;
        const yearRect = yearBadge ? yearBadge.getBoundingClientRect() : null;
        const genre0Rect = genreBadges[0] ? genreBadges[0].getBoundingClientRect() : null;
        const genre1Rect = genreBadges[1] ? genreBadges[1].getBoundingClientRect() : null;
        const titleRect = title ? title.getBoundingClientRect() : null;

        // Gap calculations between badges
        const gapRatingToYear = (ratingRect && yearRect) ? Math.round(yearRect.left - ratingRect.right) : null;
        const gapYearToGenre0 = (yearRect && genre0Rect) ? Math.round(genre0Rect.left - yearRect.right) : null;
        const gapGenre0ToGenre1 = (genre0Rect && genre1Rect) ? Math.round(genre1Rect.left - genre0Rect.right) : null;

        // Visual center line alignment (Y center difference between rating and year)
        const ratingCenterY = ratingRect ? (ratingRect.top + ratingRect.bottom) / 2 : null;
        const yearCenterY = yearRect ? (yearRect.top + yearRect.bottom) / 2 : null;
        const genreCenterY = genre0Rect ? (genre0Rect.top + genre0Rect.bottom) / 2 : null;
        const centerYDiff = (ratingCenterY && yearCenterY) ? Math.abs(ratingCenterY - yearCenterY).toFixed(2) : null;

        // Left alignment check: left of rating badge vs left of title
        const leftDiffWithTitle = (ratingRect && titleRect) ? Math.round(ratingRect.left - titleRect.left) : null;

        // Bottom breathing room (badgeRow bottom to title top)
        const bottomBreathingRoom = (titleRect && rowRect) ? Math.round(titleRect.top - rowRect.bottom) : null;

        return {
          windowWidth: window.innerWidth,
          hasHorizontalScroll: document.documentElement.scrollWidth > window.innerWidth,
          badgeRowGap: window.getComputedStyle(badgeRow).gap,
          bottomBreathingRoom,
          ratingBadge: ratingRect ? {
            width: Math.round(ratingRect.width),
            height: Math.round(ratingRect.height),
            paddingLeft: window.getComputedStyle(ratingBadge).paddingLeft,
            paddingRight: window.getComputedStyle(ratingBadge).paddingRight,
            backgroundColor: window.getComputedStyle(ratingBadge).backgroundColor,
            backdropFilter: window.getComputedStyle(ratingBadge).backdropFilter,
          } : null,
          yearBadge: yearRect ? {
            width: Math.round(yearRect.width),
            height: Math.round(yearRect.height),
            paddingLeft: window.getComputedStyle(yearBadge).paddingLeft,
            paddingRight: window.getComputedStyle(yearBadge).paddingRight,
            backgroundColor: window.getComputedStyle(yearBadge).backgroundColor,
          } : null,
          genreBadge: genre0Rect ? {
            width: Math.round(genre0Rect.width),
            height: Math.round(genre0Rect.height),
            paddingLeft: window.getComputedStyle(genreBadges[0]).paddingLeft,
            paddingRight: window.getComputedStyle(genreBadges[0]).paddingRight,
            backgroundColor: window.getComputedStyle(genreBadges[0]).backgroundColor,
          } : null,
          gapRatingToYear,
          gapYearToGenre0,
          gapGenre0ToGenre1,
          centerYDiff,
          leftDiffWithTitle,
        };
      })()`,
      returnByValue: true
    });

    console.log('Hero Badges Metrics:', JSON.stringify(metrics.result.value, null, 2));

    const ss = await cdpCommand(ws, 'Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(`scripts/hero_badges_${vp.name}.png`, Buffer.from(ss.data, 'base64'));
    console.log(`Saved screenshot to scripts/hero_badges_${vp.name}.png`);
  }

  await cdpCommand(ws, 'Emulation.clearDeviceMetricsOverride');
  ws.close();
  process.exit(0);
}

run().catch(console.error);
