# The four words that gave Gully Rush a finish line

“Remove the endless part.”

That was my 21st message in the opening Gully Rush conversation. I was vibe coding with Astra. I’d already asked for different vehicles, faster traffic and more spectacular jumps. What I wanted next was much simpler. I wanted to send someone a time they could beat.

![An auto heading through Cooke Town at speed](gameplay.jpg)

## What makes two runs comparable?

If I get an empty flyover on a bike and you get a bus in the rain, we can both have fun. The stopwatch tells us very little about who drove better.

In [Quick Play](../src/quick.js), each day has three sprints. The game fixes the route segment, vehicle, weather and traffic pattern for each slot. Garage upgrades stay out. The sections are 2.5, 3 and 3.5 kilometres long.

That led to a second question. What happens if I start just before midnight in Bengaluru and finish just after it? I don’t want yesterday’s ride to count as today’s first sprint.

## How I’d check the promise

> Give two people the same challenge. Change one player’s garage upgrades. Start a race before midnight in India, finish after midnight and tell me which day got the result.

Run `node tests/quick-play.cjs` from the repository root. The [test](../tests/quick-play.cjs) samples 120 days of three sprints, checks the day boundary and drives three races to the finish without drawing the scene.

It can tell me if a race is repeatable. It can’t tell me whether I’d actually send a friend my time. That’s the part I still have to play.

[Read the full story on Medium](https://medium.com/@the_Bong_one/i-vibe-coded-three-browser-games-with-astra-why-did-227-km-h-feel-so-slow-4b081705b307) · [Back to the game](../README.md)
