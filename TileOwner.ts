import City from '@civ-clone/core-city/City';
import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
import { defineExtension } from '@civ-clone/core-game/Extension';

/**
 * A tile held by a city, and so by the city's player: its territory. Whoever holds the city holds the tile, so a city
 *  taken takes its territory with it.
 */
export class TileOwner extends DataObject {
  private _city: City;
  private _tile: Tile;

  constructor(tile: Tile, city: City) {
    super();

    this._city = city;
    this._tile = tile;

    this.addKey('city', 'tile');
  }

  city(): City {
    return this._city;
  }

  player(): Player {
    return this._city.player();
  }

  tile(): Tile {
    return this._tile;
  }
}

// Who holds each tile and which registry holds each city's tiles, across games, so a rule can ask without a game to ask
//  (`holderOf`, `heldBy`). Weak, so a finished game's world isn't kept, and filled only by a registry, which a game makes
//  only when a plugin that gives cities territory asks for one: in a game without territory these stay empty, and
//  asking makes nothing a save would record.
const holders = new WeakMap<Tile, TileOwner>(),
  registryOfCity = new WeakMap<City, TileOwnerRegistry>();

/**
 * Every tile held, by its tile and by its city, so asking who holds a tile is a lookup. `changed` is told of each tile
 *  that comes to be held, or no longer is.
 */
export class TileOwnerRegistry extends EntityRegistry<TileOwner> {
  // A holding's tile and city never change (a tile changing hands is released and claimed again), so nothing needs
  //  re-filing.
  private _byCity = this.index((owner: TileOwner): City => owner.city());
  private _byTile = this.index((owner: TileOwner): Tile => owner.tile());

  private _changed: (tile: Tile) => void;

  constructor(changed: (tile: Tile) => void = (): void => {}) {
    super(TileOwner);

    this._changed = changed;
  }

  /** `city` holds `tile`, unless another city does already. Returns whether it now does. */
  claim(tile: Tile, city: City): boolean {
    const existing = this.holding(tile);

    if (existing !== null) {
      return existing.city() === city;
    }

    this.register(new TileOwner(tile, city));

    return true;
  }

  /** The city holding `tile`, if any does. */
  cityOf(tile: Tile): City | null {
    return this.holding(tile)?.city() ?? null;
  }

  /** The player holding `tile`, through one of their cities, if any does. */
  ownerOf(tile: Tile): Player | null {
    return this.holding(tile)?.player() ?? null;
  }

  /**
   * Each holding, unless it's registered already, which is skipped as any registry skips it. One for a tile another
   *  holding has already is refused: a tile has one holder.
   */
  register(...owners: TileOwner[]): void {
    owners.forEach((owner) => {
      if (this.includes(owner)) {
        return;
      }

      if (this.holding(owner.tile()) !== null) {
        throw new TypeError(
          `Tile ${owner.tile().x()}, ${owner.tile().y()} is already held.`
        );
      }

      super.register(owner);

      holders.set(owner.tile(), owner);
      registryOfCity.set(owner.city(), this);

      this._changed(owner.tile());
    });
  }

  /** `tile` is no longer held, by any city. */
  release(tile: Tile): void {
    const existing = this.holding(tile);

    if (existing !== null) {
      this.unregister(existing);
    }
  }

  /** Every tile `city` holds. */
  releaseCity(city: City): void {
    this.unregister(...this._byCity.get(city));
  }

  /** The tiles `city` holds, in the order it came to hold them. */
  tilesOf(city: City): Tile[] {
    return this._byCity.get(city).map((owner) => owner.tile());
  }

  unregister(...owners: TileOwner[]): void {
    owners.forEach((owner) => {
      if (!this.includes(owner)) {
        return;
      }

      super.unregister(owner);

      if (holders.get(owner.tile()) === owner) {
        holders.delete(owner.tile());
      }

      this._changed(owner.tile());
    });
  }

  // The holding of `tile`, if it has one.
  //  Asked of every tile a sweep looks at, so without copying the index's bucket (`RegistryIndex#get` copies): the
  //  holding this registry filed for the tile in `holders` is checked as its own, and only a tile another game's
  //  registry filed there last falls back to the index.
  private holding(tile: Tile): TileOwner | null {
    const owner = holders.get(tile);

    if (owner !== undefined && this.includes(owner)) {
      return owner;
    }

    return this._byTile.has(tile) ? this._byTile.get(tile)[0] : null;
  }
}

/**
 * The player holding `tile`, in whichever game it is held, or `null` where it isn't: in a game without territory,
 *  always. A lookup, for the rules that ask it of every square a route crosses.
 */
export const holderOf = (tile: Tile): Player | null =>
  holders.get(tile)?.player() ?? null;

/**
 * The tiles `city` holds, or `null` in a game without territory, so a rule can fall back to the area the city works.
 *  A city in a game with territory always holds its own tile.
 */
export const heldBy = (city: City): Tile[] | null => {
  const tiles = registryOfCity.get(city)?.tilesOf(city) ?? [];

  return tiles.length > 0 ? tiles : null;
};

/**
 * Who holds each tile, saved with the game. The game's engine emits `territory:changed`, with the tile, as each comes to
 *  be held or no longer is. A city that changes hands takes its tiles with it, which changes none of these: whoever
 *  makes the rules of territory emits it for them.
 */
export const tileOwners = defineExtension('core-territory:owners', {
  create: (game) =>
    new TileOwnerRegistry((tile: Tile): void => {
      game.engine.emit('territory:changed', tile);
    }),
  disposition: 'state',
});

export default TileOwner;
