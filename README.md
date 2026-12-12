# @civ-clone/core-territory

Which city, and so which player, holds each tile: a game's territory, saved with it.

- `tileOwners`: the game extension (`core-territory:owners`), a `TileOwnerRegistry` made the first time a game is asked
  for it. `claim`, `release`, `releaseCity`, `cityOf`, `ownerOf` and `tilesOf` are lookups.
- `holderOf(tile)` and `heldBy(city)`: the same answers for a rule that has no game to hand, `null` where nothing is
  held. In a game no plugin gives territory to, they are always `null`, and asking makes nothing that a save records.
- `territoryOf(city)` and the `territory` additional data on `City`: each city's tiles, for a client to draw borders.

Which tiles a city comes to hold, and what holding one means, is a rules package's (the Culture plugin,
[civ-clone/plugin-culture](https://github.com/civ-clone/plugin-culture)).
