import {
  TileOwner,
  TileOwnerRegistry,
  heldBy,
  holderOf,
  tileOwners,
} from '../TileOwner';
import City from '@civ-clone/core-city/City';
import { Game } from '@civ-clone/core-game/Game';
import Tile from '@civ-clone/core-world/Tile';
import { expect } from 'chai';

// Only what the registry asks of them: a city its player, a tile where it is.
const tileAt = (x: number, y: number): Tile =>
    ({ x: () => x, y: () => y } as unknown as Tile),
  cityOf = (player: object): City => ({ player: () => player } as City);

describe('TileOwnerRegistry', (): void => {
  it('should be one per game, made when first asked for', (): void => {
    const game = new Game();

    expect(game.extension(tileOwners)).to.be.instanceOf(TileOwnerRegistry);
    expect(game.extension(tileOwners)).to.equal(game.extension(tileOwners));
  });

  it("should tell a tile's city and player, and a city's tiles", (): void => {
    const owners = new TileOwnerRegistry(),
      player = {},
      city = cityOf(player),
      [a, b, c] = [tileAt(0, 0), tileAt(1, 0), tileAt(2, 0)];

    expect(owners.claim(a, city)).to.equal(true);
    expect(owners.claim(b, city)).to.equal(true);

    expect(owners.cityOf(a)).to.equal(city);
    expect(owners.ownerOf(b)).to.equal(player);
    expect(owners.ownerOf(c)).to.equal(null);
    expect(owners.tilesOf(city)).to.eql([a, b]);
  });

  it('should follow the city: whoever holds it holds its tiles', (): void => {
    const owners = new TileOwnerRegistry(),
      city = { player: () => first } as unknown as City,
      first = {},
      second = {},
      tile = tileAt(0, 0);

    owners.claim(tile, city);
    (city as unknown as { player: () => object }).player = () => second;

    expect(owners.ownerOf(tile)).to.equal(second);
  });

  it('should have the engine say `territory:changed` of each tile held or no longer held, once', (): void => {
    const game = new Game(),
      told: Tile[] = [],
      owners = game.extension(tileOwners),
      [first, second] = [cityOf({}), cityOf({})],
      [a, b] = [tileAt(0, 0), tileAt(1, 0)];

    game.engine.on('territory:changed', (tile: Tile) => told.push(tile));

    owners.claim(a, first);
    // Held already: nothing changes.
    owners.claim(a, first);
    owners.claim(a, second);
    owners.claim(b, first);

    expect(told).to.eql([a, b]);

    owners.releaseCity(first);
    owners.release(a);

    expect(told).to.eql([a, b, a, b]);
  });

  it('should leave a tile held by another city as it is', (): void => {
    const owners = new TileOwnerRegistry(),
      [first, second] = [cityOf({}), cityOf({})],
      tile = tileAt(0, 0);

    owners.claim(tile, first);

    expect(owners.claim(tile, second)).to.equal(false);
    expect(owners.claim(tile, first)).to.equal(true);
    expect(owners.cityOf(tile)).to.equal(first);
    expect(owners.entries()).to.have.length(1);
  });

  it('should skip a holding registered again, as any registry does, and refuse another for a held tile', (): void => {
    const owners = new TileOwnerRegistry(),
      [first, second] = [cityOf({}), cityOf({})],
      tile = tileAt(0, 0);

    owners.claim(tile, first);

    const [holding] = owners.entries();

    expect(() => owners.register(holding)).not.to.throw();
    expect(owners.entries()).to.have.length(1);
    expect(owners.tilesOf(first)).to.eql([tile]);
    expect(() => owners.register(new TileOwner(tile, second))).to.throw(
      TypeError
    );
    expect(owners.cityOf(tile)).to.equal(first);
  });

  it("should release a tile, and all of a city's", (): void => {
    const owners = new TileOwnerRegistry(),
      [first, second] = [cityOf({}), cityOf({})],
      [a, b, c] = [tileAt(0, 0), tileAt(1, 0), tileAt(2, 0)];

    owners.claim(a, first);
    owners.claim(b, first);
    owners.claim(c, second);
    owners.release(a);

    expect(owners.cityOf(a)).to.equal(null);
    expect(owners.tilesOf(first)).to.eql([b]);

    owners.releaseCity(first);

    expect(owners.tilesOf(first)).to.eql([]);
    expect(owners.cityOf(b)).to.equal(null);
    expect(owners.tilesOf(second)).to.eql([c]);
    expect(owners.entries()).to.have.length(1);
  });
});

describe('holderOf and heldBy', (): void => {
  it("should answer from any game's registry, and with null where no tile or city is held", (): void => {
    const owners = new TileOwnerRegistry(),
      player = {},
      city = cityOf(player),
      other = cityOf({}),
      [held, free] = [tileAt(20, 0), tileAt(21, 0)];

    expect(holderOf(held)).to.equal(null);
    expect(heldBy(city)).to.equal(null);

    owners.claim(held, city);

    expect(holderOf(held)).to.equal(player);
    expect(holderOf(free)).to.equal(null);
    expect(heldBy(city)).to.deep.equal([held]);
    expect(heldBy(other)).to.equal(null);

    owners.release(held);

    expect(holderOf(held)).to.equal(null);
    expect(heldBy(city)).to.equal(null);
  });
});

describe('holderOf and heldBy, as a registry changes', (): void => {
  it('should follow a tile released and claimed by another city, and a city released whole', (): void => {
    const owners = new TileOwnerRegistry(),
      [mine, yours] = [{}, {}],
      [first, second] = [cityOf(mine), cityOf(yours)],
      [a, b] = [tileAt(30, 0), tileAt(31, 0)];

    owners.claim(a, first);
    owners.claim(b, first);
    owners.release(a);
    owners.claim(a, second);

    expect(holderOf(a)).to.equal(yours);
    expect(heldBy(first)).to.deep.equal([b]);
    expect(heldBy(second)).to.deep.equal([a]);

    owners.releaseCity(first);

    expect(holderOf(b)).to.equal(null);
    expect(heldBy(first)).to.equal(null);
    expect(holderOf(a)).to.equal(yours);
  });

  it('should tell the holder from its own registry where another registry holds the same tile', (): void => {
    const [one, two] = [new TileOwnerRegistry(), new TileOwnerRegistry()],
      [first, second] = [cityOf({}), cityOf({})],
      tile = tileAt(0, 0);

    one.claim(tile, first);
    two.claim(tile, second);

    expect(one.cityOf(tile)).to.equal(first);
    expect(two.cityOf(tile)).to.equal(second);

    two.release(tile);

    expect(one.cityOf(tile)).to.equal(first);
    expect(two.cityOf(tile)).to.equal(null);
    expect(one.claim(tile, second)).to.equal(false);
  });

  it("should answer from each game's own registry", (): void => {
    const [one, two] = [new TileOwnerRegistry(), new TileOwnerRegistry()],
      [mine, yours] = [{}, {}],
      [first, second] = [cityOf(mine), cityOf(yours)],
      [a, b] = [tileAt(40, 0), tileAt(40, 0)];

    one.claim(a, first);
    two.claim(b, second);

    expect(holderOf(a)).to.equal(mine);
    expect(holderOf(b)).to.equal(yours);
    expect(heldBy(first)).to.deep.equal([a]);
    expect(heldBy(second)).to.deep.equal([b]);
  });
});
