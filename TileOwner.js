"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tileOwners = exports.heldBy = exports.holderOf = exports.TileOwnerRegistry = exports.TileOwner = void 0;
const DataObject_1 = require("@civ-clone/core-data-object/DataObject");
const EntityRegistry_1 = require("@civ-clone/core-registry/EntityRegistry");
const Extension_1 = require("@civ-clone/core-game/Extension");
/**
 * A tile held by a city, and so by the city's player: its territory. Whoever holds the city holds the tile, so a city
 *  taken takes its territory with it.
 */
class TileOwner extends DataObject_1.DataObject {
    constructor(tile, city) {
        super();
        this._city = city;
        this._tile = tile;
        this.addKey('city', 'tile');
    }
    city() {
        return this._city;
    }
    player() {
        return this._city.player();
    }
    tile() {
        return this._tile;
    }
}
exports.TileOwner = TileOwner;
// Every registry made, so a rule can ask who holds a tile without a game to ask (`holderOf`): a game makes one only when
//  a plugin that gives cities territory asks for it, so in a game without territory this is empty, and asking makes
//  nothing a save would record.
const registries = new Set();
/** Every tile held, by its tile and by its city, so asking who holds a tile is a lookup. */
class TileOwnerRegistry extends EntityRegistry_1.EntityRegistry {
    constructor() {
        super(TileOwner);
        this._byCity = new Map();
        this._byTile = new Map();
        registries.add(this);
    }
    /** `city` holds `tile`, unless another city does already. Returns whether it now does. */
    claim(tile, city) {
        const existing = this._byTile.get(tile);
        if (existing !== undefined) {
            return existing.city() === city;
        }
        this.register(new TileOwner(tile, city));
        return true;
    }
    /** The city holding `tile`, if any does. */
    cityOf(tile) {
        var _a, _b;
        return (_b = (_a = this._byTile.get(tile)) === null || _a === void 0 ? void 0 : _a.city()) !== null && _b !== void 0 ? _b : null;
    }
    /** The player holding `tile`, through one of their cities, if any does. */
    ownerOf(tile) {
        var _a, _b;
        return (_b = (_a = this._byTile.get(tile)) === null || _a === void 0 ? void 0 : _a.player()) !== null && _b !== void 0 ? _b : null;
    }
    register(...owners) {
        owners.forEach((owner) => {
            var _a;
            if (this._byTile.has(owner.tile())) {
                throw new TypeError(`Tile ${owner.tile().x()}, ${owner.tile().y()} is already held.`);
            }
            super.register(owner);
            this._byTile.set(owner.tile(), owner);
            const ofCity = (_a = this._byCity.get(owner.city())) !== null && _a !== void 0 ? _a : [];
            ofCity.push(owner);
            this._byCity.set(owner.city(), ofCity);
        });
    }
    /** `tile` is no longer held, by any city. */
    release(tile) {
        const existing = this._byTile.get(tile);
        if (existing !== undefined) {
            this.unregister(existing);
        }
    }
    /** Every tile `city` holds. */
    releaseCity(city) {
        var _a;
        this.unregister(...((_a = this._byCity.get(city)) !== null && _a !== void 0 ? _a : []));
    }
    /** The tiles `city` holds, in the order it came to hold them. */
    tilesOf(city) {
        var _a;
        return ((_a = this._byCity.get(city)) !== null && _a !== void 0 ? _a : []).map((owner) => owner.tile());
    }
    unregister(...owners) {
        owners.forEach((owner) => {
            var _a;
            if (this._byTile.get(owner.tile()) !== owner) {
                return;
            }
            super.unregister(owner);
            this._byTile.delete(owner.tile());
            const ofCity = ((_a = this._byCity.get(owner.city())) !== null && _a !== void 0 ? _a : []).filter((candidate) => candidate !== owner);
            if (ofCity.length > 0) {
                this._byCity.set(owner.city(), ofCity);
            }
            else {
                this._byCity.delete(owner.city());
            }
        });
    }
}
exports.TileOwnerRegistry = TileOwnerRegistry;
/**
 * The player holding `tile`, in whichever game it is held, or `null` where it isn't: in a game without territory,
 *  always. A lookup, for the rules that ask it of every square a route crosses.
 */
const holderOf = (tile) => {
    for (const registry of registries) {
        const holder = registry.ownerOf(tile);
        if (holder !== null) {
            return holder;
        }
    }
    return null;
};
exports.holderOf = holderOf;
/**
 * The tiles `city` holds, or `null` in a game without territory, so a rule can fall back to the area the city works.
 *  A city in a game with territory always holds its own tile.
 */
const heldBy = (city) => {
    for (const registry of registries) {
        const tiles = registry.tilesOf(city);
        if (tiles.length > 0) {
            return tiles;
        }
    }
    return null;
};
exports.heldBy = heldBy;
/** Who holds each tile, saved with the game. */
exports.tileOwners = (0, Extension_1.defineExtension)('core-territory:owners', {
    create: () => new TileOwnerRegistry(),
    disposition: 'state',
});
exports.default = TileOwner;
//# sourceMappingURL=TileOwner.js.map