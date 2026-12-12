"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = void 0;
const TileOwner_1 = require("./TileOwner");
const defaultGame_1 = require("@civ-clone/core-game/defaultGame");
/** Territory in `game`: who holds each tile, saved and loaded. Which tiles a city comes to hold is a rules package's. */
const register = (game) => {
    game.classes.register(TileOwner_1.default);
};
exports.register = register;
// The plugin loader imports each package for this side effect.
(0, exports.register)(defaultGame_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map