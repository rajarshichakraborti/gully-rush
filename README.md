# Gully Rush

**[Play in the browser](https://gully-rush-india.netlify.app/) · [How I vibe coded the games with Astra](https://medium.com/@the_Bong_one/i-vibe-coded-three-browser-games-with-astra-why-did-227-km-h-feel-so-slow-4b081705b307)**

Take an auto through Cooke Town, jump an unfinished flyover and see if a friend can beat your time. Gully Rush is an arcade racer across Bengaluru, Kolkata, Delhi and Mumbai. The hosted game is an earlier release. This repository contains the V1000 build shown below.

![A green and yellow auto hits nitro beneath a Bengaluru Metro train in Cooke Town](docs/gameplay.jpg)

**Build notes** · [The four words that gave Gully Rush a finish line](docs/build-notes.md)

## Why I built it

I wanted to settle a very Bengaluru question. Can a delivery bike doing 227 km/h still feel slow? I vibe coded this game with Astra. I chose the routes and mechanics, played the builds and gave feedback on steering, traffic and the sense of speed. Astra wrote and revised the JavaScript.

Quick Play gives everyone the same three sprints each day, with a fixed vehicle, route, weather and traffic pattern. Upgrades stay out of the competition. The courses rotate at midnight in India, and personal bests stay on the device.

## Run a local race

Use Node.js 22 and Python 3. The solo build and tests use Node’s built-in modules.

```sh
node build.mjs
node tests/quick-play.cjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory public
```

Open [localhost:8080](http://localhost:8080/) and choose **Quick Play**. Hold **W** for speed, steer with **A/D**, brake with **S** while turning to drift, jump with **J**, and hit **Space** for nitro. Touch controls appear on phones.

The static build supports local races. Online matchmaking, leaderboards and cloud saves require Netlify Functions and Blobs. For that setup, run `npm ci` and use [netlify.toml](netlify.toml). The private metrics report stays disabled unless the host configures `GULLY_METRICS_TOKEN_SHA256` in the function environment.

## Inside the game

- [Route geometry](src/routes.js) feeds the map and [race simulation](src/race.js) from the same road points, sampled by distance.
- [Quick Play](src/quick.js) cuts 2.5, 3 and 3.5 km segments from mapped routes. The [regression test](tests/quick-play.cjs) checks 360 sprint selections, simulates three finishes and verifies streaks across midnight.
- [Three.js racing](src/three-race.js) and [Web Audio](src/audio.js) turn steering, drift and throttle inputs into visible and audible feedback.
- [The build](build.mjs) bundles the startup scripts, computes content security hashes and prepares the [offline cache](src/sw.js). Rebuild after changing files in `src/`. Host the generated `public/` at the site root.

Mapped routes use data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), routed with [OSRM](https://project-osrm.org/). Some courses are fictional. Engine, drift and boost samples come from [ElevenLabs](https://elevenlabs.io/). [Three.js license](src/three-license.txt).
