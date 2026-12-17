import {
  AdditionalDataRegistry,
  instance as additionalDataRegistryInstance,
} from '@civ-clone/core-data-object/AdditionalDataRegistry';
import AdditionalData from '@civ-clone/core-data-object/AdditionalData';
import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import PlayerTile from '@civ-clone/core-player-world/PlayerTile';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { holderOf, tileOwners } from './TileOwner';

/** Where a tile is, as a client is sent it. */
export type TerritoryTile = { x: number; y: number };

/** The tiles `city` holds, by where each is, for a client to draw its borders. */
export const territoryOf = (
  city: City,
  game: Game = defaultGame
): TerritoryTile[] =>
  game
    .extension(tileOwners)
    .tilesOf(city)
    .map((tile) => ({ x: tile.x(), y: tile.y() }));

/**
 * Each city's territory, as `territory`; and with each tile a player knows, the player holding it, or `null`, as
 *  `holder`: so a client can draw the borders of a city its player hasn't seen, without being told of the city.
 */
export const getAdditionalData = (
  game: Game = defaultGame
): AdditionalData[] => [
  new AdditionalData(City, 'territory', (city: City): TerritoryTile[] =>
    territoryOf(city, game)
  ),
  new AdditionalData(
    PlayerTile,
    'holder',
    (playerTile: PlayerTile): Player | null => holderOf(playerTile.tile())
  ),
];

export const register = (
  game: Game = defaultGame,
  additionalDataRegistry: AdditionalDataRegistry = additionalDataRegistryInstance
): void => additionalDataRegistry.register(...getAdditionalData(game));

// The plugin loader imports each package for this side effect.
register();

export default register;
