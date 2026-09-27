const http = require('http');

http.get('http://127.0.0.1:9222/json', (res) => {
  let data = '';
  res.on('data', c => data += c);
  res.on('end', async () => {
    const list = JSON.parse(data);
    const target = list.find(t => t.id === '1A25FAADD52D4223D94EE669186B3D7B');
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    ws.onopen = async () => {
      ws.send(JSON.stringify({
        id: 1,
        method: 'Runtime.evaluate',
        params: {
          expression: `(() => {
            const sec = document.querySelector('section');
            const d1 = document.createElement('div');
            d1.className = 'mt-8';
            document.body.appendChild(d1);

            const d2 = document.createElement('div');
            d2.className = 'mt-6';
            document.body.appendChild(d2);

            const res = {
              secClass: sec ? sec.className : null,
              secMarginTop: sec ? window.getComputedStyle(sec).marginTop : null,
              d1MarginTop: window.getComputedStyle(d1).marginTop,
              d2MarginTop: window.getComputedStyle(d2).marginTop,
            };
            d1.remove();
            d2.remove();
            return res;
          })()`,
          returnByValue: true
        }
      }));
    };
    ws.onmessage = (msg) => {
      const r = JSON.parse(msg.data);
      console.log(JSON.stringify(r.result.result.value, null, 2));
      ws.close();
      process.exit(0);
    };
  });
});
