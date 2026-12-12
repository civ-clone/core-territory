"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = exports.getAdditionalData = exports.territoryOf = void 0;
const AdditionalDataRegistry_1 = require("@civ-clone/core-data-object/AdditionalDataRegistry");
const AdditionalData_1 = require("@civ-clone/core-data-object/AdditionalData");
const City_1 = require("@civ-clone/core-city/City");
const defaultGame_1 = require("@civ-clone/core-game/defaultGame");
const TileOwner_1 = require("./TileOwner");
/** The tiles `city` holds, by where each is, for a client to draw its borders. */
const territoryOf = (city, game = defaultGame_1.defaultGame) => game
    .extension(TileOwner_1.tileOwners)
    .tilesOf(city)
    .map((tile) => ({ x: tile.x(), y: tile.y() }));
exports.territoryOf = territoryOf;
/** Each city's territory, as `territory`. */
const getAdditionalData = (game = defaultGame_1.defaultGame) => [
    new AdditionalData_1.default(City_1.default, 'territory', (city) => (0, exports.territoryOf)(city, game)),
];
exports.getAdditionalData = getAdditionalData;
const register = (game = defaultGame_1.defaultGame, additionalDataRegistry = AdditionalDataRegistry_1.instance) => additionalDataRegistry.register(...(0, exports.getAdditionalData)(game));
exports.register = register;
// The plugin loader imports each package for this side effect.
(0, exports.register)();
exports.default = exports.register;
//# sourceMappingURL=registerAdditionalData.js.map