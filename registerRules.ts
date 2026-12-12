import Game from '@civ-clone/core-game/Game';
import TileOwner from './TileOwner';
import { defaultGame } from '@civ-clone/core-game/defaultGame';

/** Territory in `game`: who holds each tile, saved and loaded. Which tiles a city comes to hold is a rules package's. */
export const register = (game: Game): void => {
  game.classes.register(TileOwner);
};

// The plugin loader imports each package for this side effect.
register(defaultGame);

export default register;
