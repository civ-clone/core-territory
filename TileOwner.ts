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

// Every registry made, so a rule can ask who holds a tile without a game to ask (`holderOf`): a game makes one only when
//  a plugin that gives cities territory asks for it, so in a game without territory this is empty, and asking makes
//  nothing a save would record.
const registries = new Set<TileOwnerRegistry>();

/** Every tile held, by its tile and by its city, so asking who holds a tile is a lookup. */
export class TileOwnerRegistry extends EntityRegistry<TileOwner> {
  private _byCity = new Map<City, TileOwner[]>();
  private _byTile = new Map<Tile, TileOwner>();

  constructor() {
    super(TileOwner);

    registries.add(this);
  }

  /** `city` holds `tile`, unless another city does already. Returns whether it now does. */
  claim(tile: Tile, city: City): boolean {
    const existing = this._byTile.get(tile);

    if (existing !== undefined) {
      return existing.city() === city;
    }

    this.register(new TileOwner(tile, city));

    return true;
  }

  /** The city holding `tile`, if any does. */
  cityOf(tile: Tile): City | null {
    return this._byTile.get(tile)?.city() ?? null;
  }

  /** The player holding `tile`, through one of their cities, if any does. */
  ownerOf(tile: Tile): Player | null {
    return this._byTile.get(tile)?.player() ?? null;
  }

  register(...owners: TileOwner[]): void {
    owners.forEach((owner) => {
      if (this._byTile.has(owner.tile())) {
        throw new TypeError(
          `Tile ${owner.tile().x()}, ${owner.tile().y()} is already held.`
        );
      }

      super.register(owner);

      this._byTile.set(owner.tile(), owner);

      const ofCity = this._byCity.get(owner.city()) ?? [];

      ofCity.push(owner);
      this._byCity.set(owner.city(), ofCity);
    });
  }

  /** `tile` is no longer held, by any city. */
  release(tile: Tile): void {
    const existing = this._byTile.get(tile);

    if (existing !== undefined) {
      this.unregister(existing);
    }
  }

  /** Every tile `city` holds. */
  releaseCity(city: City): void {
    this.unregister(...(this._byCity.get(city) ?? []));
  }

  /** The tiles `city` holds, in the order it came to hold them. */
  tilesOf(city: City): Tile[] {
    return (this._byCity.get(city) ?? []).map((owner) => owner.tile());
  }

  unregister(...owners: TileOwner[]): void {
    owners.forEach((owner) => {
      if (this._byTile.get(owner.tile()) !== owner) {
        return;
      }

      super.unregister(owner);

      this._byTile.delete(owner.tile());

      const ofCity = (this._byCity.get(owner.city()) ?? []).filter(
        (candidate) => candidate !== owner
      );

      if (ofCity.length > 0) {
        this._byCity.set(owner.city(), ofCity);
      } else {
        this._byCity.delete(owner.city());
      }
    });
  }
}

/**
 * The player holding `tile`, in whichever game it is held, or `null` where it isn't: in a game without territory,
 *  always. A lookup, for the rules that ask it of every square a route crosses.
 */
export const holderOf = (tile: Tile): Player | null => {
  for (const registry of registries) {
    const holder = registry.ownerOf(tile);

    if (holder !== null) {
      return holder;
    }
  }

  return null;
};

/**
 * The tiles `city` holds, or `null` in a game without territory, so a rule can fall back to the area the city works.
 *  A city in a game with territory always holds its own tile.
 */
export const heldBy = (city: City): Tile[] | null => {
  for (const registry of registries) {
    const tiles = registry.tilesOf(city);

    if (tiles.length > 0) {
      return tiles;
    }
  }

  return null;
};

/** Who holds each tile, saved with the game. */
export const tileOwners = defineExtension('core-territory:owners', {
  create: () => new TileOwnerRegistry(),
  disposition: 'state',
});

export default TileOwner;
