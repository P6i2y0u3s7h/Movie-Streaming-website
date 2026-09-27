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

http.get('http://127.0.0.1:9222/json', (res) => {
  let data = '';
  res.on('data', c => data += c);
  res.on('end', async () => {
    const list = JSON.parse(data);
    const target = list.find(t => t.id === '1A25FAADD52D4223D94EE669186B3D7B');
    if (!target) return console.log('Target not found');

    const ws = new WebSocket(target.webSocketDebuggerUrl);
    ws.onopen = async () => {
      // Evaluate current page info
      const res = await cdpCommand(ws, 'Runtime.evaluate', {
        expression: `(() => {
          const cards = document.querySelectorAll('.movie-card');
          const firstCard = cards[0];
          return {
            url: window.location.href,
            cardCount: cards.length,
            headerHeight: document.querySelector('header')?.offsetHeight,
            firstCardRect: firstCard ? firstCard.getBoundingClientRect() : null,
          };
        })()`,
        returnByValue: true
      });
      console.log('Current page status:', JSON.stringify(res.result.value, null, 2));

      // Click first card to go to detail page
      await cdpCommand(ws, 'Runtime.evaluate', {
        expression: `(() => {
          const firstCard = document.querySelector('.movie-card');
          if (firstCard) firstCard.click();
        })()`
      });

      // Wait 2.5 seconds for detail page to load
      await new Promise(r => setTimeout(r, 2500));

      const detailRes = await cdpCommand(ws, 'Runtime.evaluate', {
        expression: `(() => {
          const header = document.querySelector('header');
          const posterImg = document.querySelector('.aspect-poster img') || document.querySelector('img[alt]');
          const posterContainer = document.querySelector('.aspect-poster')?.parentElement;
          const infoContainer = document.querySelector('.aspect-poster')?.parentElement?.nextElementSibling;
          const title = infoContainer ? infoContainer.querySelector('h1') : null;
          const metaRow = title ? title.nextElementSibling : null;
          const genres = metaRow ? metaRow.nextElementSibling : null;
          const tagline = genres ? genres.nextElementSibling : null;
          const overview = document.querySelector('p.max-w-2xl');
          const buttonsRow = document.querySelector('#details-play-btn')?.parentElement;
          const castSection = document.querySelector('section');
          const castHeading = castSection ? castSection.querySelector('h2') : null;
          const castTrack = castSection ? castSection.querySelector('.overflow-x-auto') : null;
          const firstCastMember = castTrack ? castTrack.firstElementChild : null;
          const castImgContainer = firstCastMember ? firstCastMember.querySelector('.rounded-full') : null;
          const similarRows = document.querySelectorAll('.movie-section-row');
          const footer = document.querySelector('footer');

          return {
            url: window.location.href,
            headerHeight: header ? header.offsetHeight : null,
            posterSize: posterContainer ? { w: posterContainer.offsetWidth, h: posterContainer.offsetHeight } : null,
            titleText: title ? title.innerText : null,
            castHeading: castHeading ? castHeading.innerText : null,
            castImgSize: castImgContainer ? { w: castImgContainer.offsetWidth, h: castImgContainer.offsetHeight } : null,
            similarRowCount: similarRows.length,
            buttonsRowGap: buttonsRow ? window.getComputedStyle(buttonsRow).gap : null,
          };
        })()`,
        returnByValue: true
      });

      console.log('Detail page metrics:', JSON.stringify(detailRes.result.value, null, 2));

      // Take a screenshot of the detail page
      const screenshot = await cdpCommand(ws, 'Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync('scripts/detail_page_screenshot.png', Buffer.from(screenshot.data, 'base64'));
      console.log('Screenshot saved to scripts/detail_page_screenshot.png');

      ws.close();
      process.exit(0);
    };
  });
});
