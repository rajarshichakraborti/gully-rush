# Gully Rush — Street Feed and local memes
The garage Street Feed (also accessible from Driver profile on short landscape screens) contains 12 original fictional posts in each of the four cities. Bengaluru, Kolkata, Mumbai and Delhi have distinct food, transport, internet humour, weather, slang, cinema and neighbourhood-sports themes. Six new posts per city are shown first, with the earlier six in an expandable archive.

Each of the game's 30 tracks has a unique locally inspired quip, shown in the garage feed, pre-race cinematic and race recap. City Cup variants inherit their parent track's quip. The shared shop textures have 48 city-themed signs across day and evening variants. Twenty new locally inspired audio/commentary variants use the existing on-device speech system; existing audio controls and visual captions are preserved.

The game adds one fictional reaction per supported event in each run: checkpoint, delivery pickup, delivery drop, missed delivery bay, clean drift, nitro, charge, perfect landing and completed race. Race reactions are accessible in results and the most recent completed race's city feed while the game session remains open. They do not affect physics, race time, scores, rewards or telemetry.

Every feed is explicitly fictional. No real tweets, copied social posts, names, handles, profile links, personal data or external social-media calls are included. All copy is original and stays local to the in-memory game session.

Verification: `node tests/culture.cjs`, `node tests/delivery.cjs`, `node build.mjs`.
