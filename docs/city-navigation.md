# City navigation — December 29, 2026
The race HUD now derives compass bearings, upcoming turn directions and distances from the playable course geometry. Named route checkpoints and existing local-language names appear as drivers approach them. North-up course maps contain a next-bend marker and existing OpenStreetMap attribution. Unmapped routes are identified as arcade layouts. These are game cues, not real-world driving directions; scenery and physics remain stylized.

Test: node tests/navigation.cjs (32 routes, 3,210 navigation samples).
