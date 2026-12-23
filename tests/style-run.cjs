'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

global.window = global;
for (const name of ['physics', 'three-r180', 'traces', 'routes', 'race', 'style-run']) {
  const file = path.join(__dirname, '..', 'src', name + '.js');
  vm.runInThisContext(fs.readFileSync(file, 'utf8'), { filename: name + '.js' });
}

const route = RushRoutes.list.find(r => r.id === 'cooke');
function newRace() {
  const run = new Gully.Race('auto', route, () => {});
  run.configure({ weather: 'Rain', traffic: 'Normal', seed: 10 });
  return run;
}

// No credit until the move actually registers, even mid-flight.
const run = newRace();
assert.equal(StyleRun.score(run).points, 0);
run.closePass(0);
run.closePass(0);
assert.equal(StyleRun.score(run).points, 25);
run.launch(run.gaps[0]);
run.jump();
assert.equal(StyleRun.score(run).points, 25);
run.x = 1;
run.d = run.gaps[0] + 93;
run.fly();
assert.equal(StyleRun.score(run).points, 50);
assert.deepEqual(StyleRun.score(run).left, ['clean drift', 'green landing']);

// Only send driver inputs for the full course. Compare the same race with
// scoring enabled and disabled, including times, penalties and rewards.
function drive(hz, trackStyle) {
  const r = newRace();
  const cues = [[2.54, () => r.horn()], [4.5, () => r.fire()], [6.03, () => r.jump()],
    [9.22, () => r.jump()], [11.1, () => r.fire()]];
  let best = 0;
  for (let i = 0; !r.over && i < 150 * hz; i++) {
    if (cues.length && r.t >= cues[0][0]) cues.shift()[1]();
    const braking = r.t > 2.9 && r.t < 3.19;
    const lane = r.flight?.target ?? .79 * Math.sin(r.t * 1.346 - 1);
    r.input.gas = true;
    r.input.brake = braking;
    r.input.analog = braking ? 1 : Gully.clamp((lane - r.x) * 1.95 - r.slideVelocity * .15, -1, 1);
    if (r.flight && r.flight.f < .35 && r.flight.spinAt == null) r.jump();
    r.step(1 / hz);
    if (trackStyle) {
      const {points} = StyleRun.score(r);
      assert.ok(points >= best && points <= 100);
      best = points;
    }
  }
  assert.equal(r.over, 'finish');
  if (trackStyle) assert.equal(best, 100);
  return [r.official, r.penalty, r.rank, r.score, r.coins];
}
for (const hz of [120, 180]) assert.deepEqual(drive(hz, true), drive(hz, false));
assert.equal(StyleRun.score(newRace()).points, 0);
console.log('Style 100 passed: no repeat points, off-target spin, full races at two step rates, unchanged results and restart.');
