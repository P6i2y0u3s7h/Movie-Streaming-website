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

    // 1. Check TV Details Page
    await cdpCommand(ws, 'Page.navigate', { url: 'http://localhost:5174/tv/28913' });
    await new Promise(r => setTimeout(r, 3500));

    const metrics = await cdpCommand(ws, 'Runtime.evaluate', {
      expression: `(() => {
        const header = document.querySelector('header');
        const headerRect = header ? header.getBoundingClientRect() : null;
        const pageContainer = document.querySelector('.cv-container.page-content-padding') || document.querySelector('.cv-container');
        const pageContainerRect = pageContainer ? pageContainer.getBoundingClientRect() : null;
        const posterEl = document.querySelector('.aspect-\\\\[2\\\\/3\\\\]') || document.querySelector('.aspect-poster');
        const posterParent = posterEl ? posterEl.closest('.flex-shrink-0') : null;
        const posterRect = posterEl ? posterEl.getBoundingClientRect() : null;
        const buttons = document.querySelectorAll('#details-play-btn, #trailer-btn, #details-my-list-btn');
        const buttonHeights = Array.from(buttons).map(b => b.offsetHeight);
        const buttonRow = buttons[0]?.parentElement;
        const castSection = document.querySelector('.detail-section-cast') || document.querySelector('section');
        const castHeading = castSection ? castSection.querySelector('h2') : null;
        const castAvatars = document.querySelectorAll('.detail-section-cast .rounded-full') || document.querySelectorAll('section .rounded-full');
        const firstAvatar = castAvatars[0];
        const castItem = firstAvatar ? firstAvatar.closest('.flex-shrink-0') : null;
        const castName = castItem ? castItem.querySelector('p.font-medium') : null;
        const castRole = castItem ? castItem.querySelector('p.text-white\\\\/40') : null;
        const castTrack = castSection ? castSection.querySelector('.overflow-x-auto') : null;
        const similarSec = document.querySelector('.detail-section-similar');
        const similarRow = document.querySelector('.movie-section-row');
        const similarHeading = (similarSec || similarRow)?.querySelector('h2');
        const firstCardInSimilar = (similarSec || similarRow)?.querySelector('.movie-card-wrapper');
        const recSec = document.querySelector('.detail-section-recommended');
        const footer = document.querySelector('footer');
        const footerGrid = footer ? footer.querySelector('.grid') : null;

        // Alignment check
        const headingLeft = similarHeading ? Math.round(similarHeading.getBoundingClientRect().left) : null;
        const firstCardLeft = firstCardInSimilar ? Math.round(firstCardInSimilar.getBoundingClientRect().left) : null;
        const contentLeft = pageContainer ? Math.round(pageContainer.getBoundingClientRect().left) : null;

        // Gap calculations
        const headerBottomToContent = (pageContainerRect && headerRect) ? Math.round(pageContainerRect.top - headerRect.bottom) : null;
        const castHeadingTop = castHeading ? castHeading.getBoundingClientRect().top : null;
        const detailsBottom = (posterRect && buttonRow) ? Math.max(posterRect.bottom, buttonRow.getBoundingClientRect().bottom) : null;
        const detailToCastGap = (castSection && detailsBottom) ? Math.round(castSection.getBoundingClientRect().top - detailsBottom) : null;

        const similarTop = similarSec ? similarSec.getBoundingClientRect().top : null;
        const castBottom = castSection ? castSection.getBoundingClientRect().bottom : null;
        const castToSimilarGap = (similarTop && castBottom) ? Math.round(similarTop - castBottom) : null;

        const recTop = recSec ? recSec.getBoundingClientRect().top : null;
        const similarBottom = similarSec ? similarSec.getBoundingClientRect().bottom : null;
        const similarToRecGap = (recTop && similarBottom) ? Math.round(recTop - similarBottom) : null;

        const footerTop = footer ? footer.getBoundingClientRect().top : null;
        const lastRowBottom = recSec ? recSec.getBoundingClientRect().bottom : (similarSec ? similarSec.getBoundingClientRect().bottom : null);
        const recToFooterGap = (footerTop && lastRowBottom) ? Math.round(footerTop - lastRowBottom) : null;

        // Card width and gap in row
        const cards = similarRow ? similarRow.querySelectorAll('.movie-card-wrapper') : [];
        const cardWidth = cards[0] ? Math.round(cards[0].getBoundingClientRect().width) : null;
        const cardGap = (cards[0] && cards[1]) ? Math.round(cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().right) : null;

        return {
          windowWidth: window.innerWidth,
          hasHorizontalScroll: document.documentElement.scrollWidth > window.innerWidth,
          headerHeight: header ? header.offsetHeight : null,
          headerBottomToContent,
          pageContainerPaddingLeft: pageContainer ? window.getComputedStyle(pageContainer).paddingLeft : null,
          contentLeft,
          headingLeft,
          firstCardLeft,
          leftAlignmentDiff: (headingLeft !== null && firstCardLeft !== null) ? Math.abs(headingLeft - firstCardLeft) : null,
          posterWidth: posterRect ? Math.round(posterRect.width) : null,
          posterHeight: posterRect ? Math.round(posterRect.height) : null,
          posterRatio: posterRect ? (posterRect.width / posterRect.height).toFixed(2) : null,
          buttonHeights,
          buttonRowGap: buttonRow ? window.getComputedStyle(buttonRow).gap : null,
          castAvatarSize: firstAvatar ? { w: firstAvatar.offsetWidth, h: firstAvatar.offsetHeight } : null,
          castTrackGap: castTrack ? window.getComputedStyle(castTrack).gap : null,
          detailToCastGap,
          castToSimilarGap,
          similarToRecGap,
          recToFooterGap,
          cardWidth,
          cardGap,
          footerPadding: footerGrid ? { pt: window.getComputedStyle(footerGrid).paddingTop, pb: window.getComputedStyle(footerGrid).paddingBottom } : null,
          footerGridGap: footerGrid ? window.getComputedStyle(footerGrid).gap : null,
        };
      })()`,
      returnByValue: true
    });

    console.log('Metrics on Detail Page:', JSON.stringify(metrics.result.value, null, 2));

    const ss = await cdpCommand(ws, 'Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(`scripts/detail_${vp.name}.png`, Buffer.from(ss.data, 'base64'));
    console.log(`Saved screenshot to scripts/detail_${vp.name}.png`);

    // 2. Check TV Shows Listing Page
    await cdpCommand(ws, 'Page.navigate', { url: 'http://localhost:5174/tv' });
    await new Promise(r => setTimeout(r, 2000));

    const tvMetrics = await cdpCommand(ws, 'Runtime.evaluate', {
      expression: `(() => {
        const header = document.querySelector('header');
        const container = document.querySelector('.cv-container');
        const firstCard = document.querySelector('.movie-card');
        const cards = document.querySelectorAll('.movie-card');
        const grid = firstCard ? firstCard.closest('.grid') : null;
        const footer = document.querySelector('footer');
        const gridBottom = grid ? grid.getBoundingClientRect().bottom : null;
        const footerTop = footer ? footer.getBoundingClientRect().top : null;

        return {
          windowWidth: window.innerWidth,
          hasHorizontalScroll: document.documentElement.scrollWidth > window.innerWidth,
          headerHeight: header ? header.offsetHeight : null,
          containerPaddingLeft: container ? window.getComputedStyle(container).paddingLeft : null,
          gridGap: grid ? window.getComputedStyle(grid).gap : null,
          firstCardWidth: firstCard ? Math.round(firstCard.getBoundingClientRect().width) : null,
          cardCount: cards.length,
          gridToFooterGap: (footerTop && gridBottom) ? Math.round(footerTop - gridBottom) : null,
        };
      })()`,
      returnByValue: true
    });

    console.log('Metrics on TV Page:', JSON.stringify(tvMetrics.result.value, null, 2));
    const tvSs = await cdpCommand(ws, 'Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(`scripts/tv_${vp.name}.png`, Buffer.from(tvSs.data, 'base64'));
    console.log(`Saved screenshot to scripts/tv_${vp.name}.png`);
  }

  // Restore desktop emulation
  await cdpCommand(ws, 'Emulation.clearDeviceMetricsOverride');
  ws.close();
  process.exit(0);
}

run().catch(console.error);
