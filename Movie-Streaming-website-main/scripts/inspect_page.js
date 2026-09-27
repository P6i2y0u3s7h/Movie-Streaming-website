const http = require('http');
const fs = require('fs');
const path = require('path');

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
      console.log('Current page status:', res.result.value);

      // Now let's navigate to a detail page if cards exist or by clicking first card
      await cdpCommand(ws, 'Runtime.evaluate', {
        expression: `(() => {
          const firstCard = document.querySelector('.movie-card');
          if (firstCard) firstCard.click();
        })()`
      });

      // Wait 2 seconds for detail page to load
      await new Promise(r => setTimeout(r, 2000));

      const detailRes = await cdpCommand(ws, 'Runtime.evaluate', {
        expression: `(() => {
          const header = document.querySelector('header');
          const poster = document.querySelector('.aspect-poster') || document.querySelector('img[alt]');
          const posterContainer = poster ? poster.closest('.flex-shrink-0') : null;
          const castSection = document.querySelector('section');
          const castHeading = castSection ? castSection.querySelector('h2') : null;
          const castTrack = castSection ? castSection.querySelector('.overflow-x-auto') : null;
          const firstCastMember = castTrack ? castTrack.firstElementChild : null;
          const castImg = firstCastMember ? firstCastMember.querySelector('img') : null;
          const castImgContainer = castImg ? castImg.parentElement : null;
          const similarRow = document.querySelector('.movie-section-row');
          const footer = document.querySelector('footer');

          return {
            url: window.location.href,
            headerHeight: header ? header.offsetHeight : null,
            posterWidth: posterContainer ? posterContainer.offsetWidth : null,
            posterHeight: posterContainer ? posterContainer.offsetHeight : null,
            castHeading: castHeading ? castHeading.innerText : null,
            castImgSize: castImgContainer ? { w: castImgContainer.offsetWidth, h: castImgContainer.offsetHeight } : null,
            hasSimilar: !!similarRow,
            footerOffsetTop: footer ? footer.offsetTop : null,
          };
        })()`,
        returnByValue: true
      });

      console.log('Detail page metrics:', detailRes.result.value);
      ws.close();
      process.exit(0);
    };
  });
});
