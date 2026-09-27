const http = require('http');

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
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    ws.onopen = async () => {
      await cdpCommand(ws, 'Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 900,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await cdpCommand(ws, 'Page.navigate', { url: 'http://localhost:5174/tv/28913' });
      await new Promise(r => setTimeout(r, 2000));

      const rects = await cdpCommand(ws, 'Runtime.evaluate', {
        expression: `(() => {
          const poster = document.querySelector('.aspect-\\\\[2\\\\/3\\\\]') || document.querySelector('img[alt="The Three Musketeers"]');
          const posterCol = poster ? poster.closest('.flex-shrink-0') : null;
          const motionDiv = posterCol ? posterCol.parentElement : null;
          const infoCol = posterCol ? posterCol.nextElementSibling : null;
          const castSec = document.querySelector('section');
          const castHeading = castSec ? castSec.querySelector('h2') : null;

          const matched = [];
          for (const sheet of document.styleSheets) {
            try {
              for (const rule of sheet.cssRules) {
                if (rule.selectorText && castSec.matches(rule.selectorText)) {
                  matched.push({ selector: rule.selectorText, css: rule.cssText });
                }
              }
            } catch(e) {}
          }

          const toObj = (r) => r ? ({ top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height), left: Math.round(r.left) }) : null;
          return {
            posterRect: toObj(poster ? poster.getBoundingClientRect() : null),
            posterColRect: toObj(posterCol ? posterCol.getBoundingClientRect() : null),
            motionDivRect: toObj(motionDiv ? motionDiv.getBoundingClientRect() : null),
            infoColRect: toObj(infoCol ? infoCol.getBoundingClientRect() : null),
            castSecRect: toObj(castSec ? castSec.getBoundingClientRect() : null),
            castHeadingRect: toObj(castHeading ? castHeading.getBoundingClientRect() : null),
            castSecMarginTop: castSec ? window.getComputedStyle(castSec).marginTop : null,
            castSecClassName: castSec ? castSec.className : null,
            matchedRules: matched,
            motionDivClasses: motionDiv ? motionDiv.className : null,
          };
        })()`,
        returnByValue: true
      });
      console.log(JSON.stringify(rects.result.value, null, 2));
      ws.close();
      process.exit(0);
    };
  });
});
