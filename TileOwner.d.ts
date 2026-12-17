import City from '@civ-clone/core-city/City';
import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
/**
 * A tile held by a city, and so by the city's player: its territory. Whoever holds the city holds the tile, so a city
 *  taken takes its territory with it.
 */
export declare class TileOwner extends DataObject {
  private _city;
  private _tile;
  constructor(tile: Tile, city: City);
  city(): City;
  player(): Player;
  tile(): Tile;
}
/**
 * Every tile held, by its tile and by its city, so asking who holds a tile is a lookup. `changed` is told of each tile
 *  that comes to be held, or no longer is.
 */
export declare class TileOwnerRegistry extends EntityRegistry<TileOwner> {
  private _byCity;
  private _byTile;
  private _changed;
  constructor(changed?: (tile: Tile) => void);
  /** `city` holds `tile`, unless another city does already. Returns whether it now does. */
  claim(tile: Tile, city: City): boolean;
  /** The city holding `tile`, if any does. */
  cityOf(tile: Tile): City | null;
  /** The player holding `tile`, through one of their cities, if any does. */
  ownerOf(tile: Tile): Player | null;
  /**
   * Each holding, unless it's registered already, which is skipped as any registry skips it. One for a tile another
   *  holding has already is refused: a tile has one holder.
   */
  register(...owners: TileOwner[]): void;
  /** `tile` is no longer held, by any city. */
  release(tile: Tile): void;
  /** Every tile `city` holds. */
  releaseCity(city: City): void;
  /** The tiles `city` holds, in the order it came to hold them. */
  tilesOf(city: City): Tile[];
  unregister(...owners: TileOwner[]): void;
  private holding;
}
/**
 * The player holding `tile`, in whichever game it is held, or `null` where it isn't: in a game without territory,
 *  always. A lookup, for the rules that ask it of every square a route crosses.
 */
export declare const holderOf: (tile: Tile) => Player | null;
/**
 * The tiles `city` holds, or `null` in a game without territory, so a rule can fall back to the area the city works.
 *  A city in a game with territory always holds its own tile.
 */
export declare const heldBy: (city: City) => Tile[] | null;
/**
 * Who holds each tile, saved with the game. The game's engine emits `territory:changed`, with the tile, as each comes to
 *  be held or no longer is. A city that changes hands takes its tiles with it, which changes none of these: whoever
 *  makes the rules of territory emits it for them.
 */
export declare const tileOwners: import('@civ-clone/core-game/Extension').Extension<TileOwnerRegistry>;
export default TileOwner;
