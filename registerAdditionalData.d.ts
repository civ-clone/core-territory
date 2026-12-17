import { AdditionalDataRegistry } from '@civ-clone/core-data-object/AdditionalDataRegistry';
import AdditionalData from '@civ-clone/core-data-object/AdditionalData';
import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
/** Where a tile is, as a client is sent it. */
export type TerritoryTile = {
  x: number;
  y: number;
};
/** The tiles `city` holds, by where each is, for a client to draw its borders. */
export declare const territoryOf: (city: City, game?: Game) => TerritoryTile[];
/**
 * Each city's territory, as `territory`; and with each tile a player knows, the player holding it, or `null`, as
 *  `holder`: so a client can draw the borders of a city its player hasn't seen, without being told of the city.
 */
export declare const getAdditionalData: (game?: Game) => AdditionalData[];
export declare const register: (
  game?: Game,
  additionalDataRegistry?: AdditionalDataRegistry
) => void;
export default register;
