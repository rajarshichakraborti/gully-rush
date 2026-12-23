// Score completed moves from the race counters. No new clock, inputs or rewards.
(() => {
  'use strict';
  const moves = [
    ['Pass', 'close pass', 'cuts'],
    ['Drift', 'clean drift', 'perfectDrifts'],
    ['Spin', '360° spin', 'spins'],
    ['Land', 'green landing', 'landings']
  ];

  function score(run) {
    const done = moves.map(([, , field]) => run[field] > 0);
    const left = moves.filter((_, i) => !done[i]).map(([, name]) => name);
    return { done, left, points: 100 - left.length * 25 };
  }

  function summary(run) {
    const { left, points } = score(run);
    return 'Style ' + points + '/100 · ' + (left.length ? 'Still to get: ' + left.join(', ') : 'All four in one race!');
  }

  // Four independent stamps, always in the same order. Only repaint on change.
  const previous = new WeakMap();
  function paint(canvas, run) {
    const mask = moves.reduce((bits, [, , field], i) => bits | ((run[field] > 0) << i), 0);
    if (previous.get(canvas) === mask) return;
    const { done, points } = score(run);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    previous.set(canvas, mask);
    canvas.setAttribute('aria-label', summary(run));
    ctx.setTransform(canvas.width / 204, 0, 0, canvas.height / 56, 0, 0);
    ctx.clearRect(0, 0, 204, 56);
    ctx.fillStyle = '#081b35ed';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(0, 0, 204, 56, 10);
    else ctx.rect(0, 0, 204, 56);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = points === 100 ? '#ffe074' : '#ffffff';
    ctx.font = 'italic 900 16px system-ui';
    ctx.fillText(points === 100 ? 'FULL STYLE' : 'STYLE', 10, 20);
    ctx.textAlign = 'right';
    ctx.fillText(points + '/100', 193, 20);
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px system-ui';
    moves.forEach(([name], i) => {
      const x = 7 + 48 * i;
      ctx.fillStyle = done[i] ? '#66f0d1' : '#354968';
      ctx.fillRect(x, 26, 46, 24);
      ctx.fillStyle = done[i] ? '#09263a' : '#eef4ff';
      ctx.fillText(name, x + 23, 43);
      if (done[i]) ctx.fillRect(x + 6, 46, 34, 2);
    });
  }
  window.StyleRun = { score, summary, paint };
})();
