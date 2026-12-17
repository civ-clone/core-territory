import { Game } from '@civ-clone/core-game/Game';
import City from '@civ-clone/core-city/City';
import PlayerTile from '@civ-clone/core-player-world/PlayerTile';
import { TileOwnerRegistry } from '../TileOwner';
import { expect } from 'chai';
import { getAdditionalData } from '../registerAdditionalData';

describe('additional data', (): void => {
  const holder = getAdditionalData(new Game()).find(
    (data) => data.key() === 'holder'
  )!;

  it('should say who holds a tile a player knows, or null for no one', (): void => {
    const owners = new TileOwnerRegistry(),
      player = {},
      city = { player: () => player } as City,
      tile = {} as any,
      known = { tile: () => tile } as PlayerTile;

    expect(holder.type()).to.equal(PlayerTile);
    expect(holder.data(known)).to.equal(null);

    owners.claim(tile, city);

    expect(holder.data(known)).to.equal(player);
  });
});
