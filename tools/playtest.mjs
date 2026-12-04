// playtest.mjs — drives LAST LETTER in headless Chrome over CDP and fails loudly
// on anything wrong: starts a duel, plays valid chained words (preferring trap
// endings), watches the HUD / combo flame / Lexibot mood word, forces game over,
// and reports any console error or uncaught exception.
//
// Run: node tools/playtest.mjs [game-port]
// Chrome must already be running headless with --remote-debugging-port=9223,
// e.g. chrome --headless=new --remote-debugging-port=9223 --no-sandbox about:blank

const PORT = Number(process.argv[2] || 8080);
const CDP = 'http://127.0.0.1:9223';
const GAME = `http://127.0.0.1:${PORT}/`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const targets = await (await fetch(`${CDP}/json/list`)).json();
  const page = targets.find((t) => t.type === 'page');
  if (!page) throw new Error('no CDP page target — is Chrome running with --remote-debugging-port=9223?');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = () => reject(new Error('CDP websocket failed'));
  });
  let nextId = 1;
  const pending = new Map();
  const consoleErrors = [];
  const exceptions = [];
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      exceptions.push(msg.params.exceptionDetails?.exception?.description || JSON.stringify(msg.params.exceptionDetails));
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    }
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
      consoleErrors.push(`${msg.params.entry.source}: ${msg.params.entry.text} ${msg.params.entry.url || ''}`);
    }
  };
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId;
    nextId += 1;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalJs = async (expression) => {
    const outer = await call('Runtime.evaluate', {
      expression, awaitPromise: true, returnByValue: true,
    });
    if (outer.exceptionDetails) throw new Error(`page eval failed: ${JSON.stringify(outer.exceptionDetails)}`);
    return outer.result.value;
  };

  await call('Runtime.enable');
  await call('Log.enable');
  await call('Page.enable');
  await call('Page.navigate', { url: GAME });
  await sleep(1500);

  const hasLL = await evalJs('!!window.LL');
  if (!hasLL) throw new Error('window.LL missing — main.js did not load');
  console.log('game loaded, LL handle present');

  await evalJs('window.LL.start()');
  await sleep(1500);
  let state = await evalJs('window.LL.state()');
  console.log('duel started:', JSON.stringify(state));
  if (state.screen !== 'duel' || state.chain.length < 1) throw new Error('duel did not start');

  let maxCombo = 1;
  let flameSeen = false;
  let moodsSeen = new Set();
  let turns = 0;
  for (let round = 0; round < 24; round += 1) {
    state = await evalJs('window.LL.state()');
    if (state.screen !== 'duel') break;
    const before = state.chain.length;
    const word = await evalJs(`(async () => {
      const wb = await import('/src/word-bank.js');
      const st = window.LL.state();
      const used = new Set(st.chain);
      const pool = wb.poolFor(st.required, used);
      if (pool.length === 0) return null;
      const hard = pool.filter((w) => /[qxzjv]$/.test(w)).sort((a, b) => b.length - a.length);
      return hard[0] || pool.sort((a, b) => b.length - a.length)[0];
    })()`);
    if (!word) { console.log('pool empty — chain dead-end'); break; }
    const ok = await evalJs(`window.LL.submit(${JSON.stringify(word)})`);
    if (!ok) throw new Error(`submit rejected for ${word} (required ${state.required})`);
    turns += 1;
    // Wait for the bot to answer (chain grows again) or stall (4 s cap: the
    // bot's think + stall path tops out around 3.1 s, then it is our turn).
    state = await evalJs('window.LL.state()');
    const afterSubmit = state.chain.length;
    let waited = 0;
    while (waited < 4000) {
      await sleep(250);
      waited += 250;
      state = await evalJs('window.LL.state()');
      if (state.screen !== 'duel' || state.chain.length > afterSubmit) break;
    }
    // The bot's word lands 450 ms before playerTurn clears the busy flag.
    await sleep(600);
    const hud = await evalJs(`({
      combo: document.getElementById('combo').textContent,
      flameHidden: document.getElementById('flame').hidden,
      mood: document.getElementById('bot-mood').textContent,
      score: document.getElementById('score').textContent,
    })`);
    const comboN = Number(hud.combo.replace('x', ''));
    maxCombo = Math.max(maxCombo, comboN);
    if (!hud.flameHidden) flameSeen = true;
    moodsSeen.add(hud.mood);
    console.log(`turn ${turns}: played ${word}, chain=${state.chain.length} score=${hud.score} combo=${hud.combo} mood=${hud.mood} flame=${hud.flameHidden ? 'off' : 'ON'}`);
    if (state.chain.length <= before) throw new Error('chain did not advance after a valid submit');
  }
  console.log(`played ${turns} turns, max combo x${maxCombo}, flame seen: ${flameSeen}, moods seen: ${[...moodsSeen].join('/')}`);

  // Force game over with three invalid words (each costs a life).
  for (let i = 0; i < 3; i += 1) {
    await evalJs(`window.LL.submit('zzzzzz')`);
    await sleep(1200);
    state = await evalJs('window.LL.state()');
    if (state.screen === 'over') break;
  }
  await sleep(1200);
  state = await evalJs('window.LL.state()');
  if (state.screen !== 'over') throw new Error(`expected game over, screen is ${state.screen}`);
  const over = await evalJs(`({
    hidden: document.getElementById('screen-over').hidden,
    score: document.querySelector('[data-stat="score"]').textContent,
    chain: document.querySelector('[data-stat="chain"]').textContent,
    combo: document.querySelector('[data-stat="combo"]').textContent,
    flameHidden: document.querySelector('[data-flame]').hidden,
    flameText: document.querySelector('[data-flame]').textContent,
  })`);
  console.log('game over:', JSON.stringify(over));
  if (over.hidden) throw new Error('game-over overlay still hidden');
  if (maxCombo >= 2 && over.flameHidden) throw new Error('flame badge missing on game over despite combo >= 2');

  // Direct check of the feedback helpers in the real page.
  const flameCheck = await evalJs(`(async () => {
    const fb = await import('/src/feedback.js');
    const el = document.getElementById('flame');
    fb.setFlame(el, 3);
    const shown = !el.hidden && el.textContent === '🔥🔥';
    fb.setFlame(el, 0);
    const hiddenAgain = el.hidden;
    return { shown, hiddenAgain };
  })()`);
  console.log('setFlame direct check:', JSON.stringify(flameCheck));
  if (!flameCheck.shown || !flameCheck.hiddenAgain) throw new Error('setFlame did not toggle the badge');

  const moodCheck = await evalJs(`(async () => {
    const { botMood } = await import('/src/lexibot.js');
    return [botMood(21).word, botMood(5).word, botMood(2).word, botMood(0).word].join('/');
  })()`);
  console.log('botMood ladder:', moodCheck);
  if (moodCheck !== 'CALM/WORRIED/PANICKED/STUMPED') throw new Error('botMood ladder wrong');

  if (exceptions.length > 0) throw new Error(`uncaught exceptions: ${exceptions.join(' | ')}`);
  if (consoleErrors.length > 0) throw new Error(`console errors: ${consoleErrors.join(' | ')}`);
  console.log('PLAYTEST PASS: no console errors, no exceptions');
  ws.close();
  process.exit(0);
}

main().catch((err) => {
  console.error(`PLAYTEST FAIL: ${err.message}`);
  process.exit(1);
});
