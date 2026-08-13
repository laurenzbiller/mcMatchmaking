import { HTTPHandler } from "../handler/HTTPHandler";
import type { GameEntity } from "../modles/Game";
import type { PlayerEntity } from "../modles/Player";

export class PlayerService {
  private static serverCachedPlayers: Map<number, PlayerEntity> = new Map();

  static async getPlayerForId(
    playerId: number,
    updatePlayer: boolean = false,
  ): Promise<PlayerEntity | undefined> {
    if (!updatePlayer) {
      if (this.serverCachedPlayers.has(playerId)) {
        return this.serverCachedPlayers.get(playerId);
      }
    }
    const playerData = await HTTPHandler.getPlayerForId(playerId);
    if (!playerData) {
      return undefined;
    }
    this.serverCachedPlayers.set(playerId, playerData);
    return playerData;
  }

  static async createTmpLinkToken(): Promise<string | undefined> {
    return await HTTPHandler.createTmpLinkToken();
  }

  static async enterQueue() {
    await HTTPHandler.joinQueue();
  }

  static async getPlayerActivity(): Promise<boolean | undefined> {
    return await HTTPHandler.getPlayerActivity();
  }

  static async getActivePlayerGame(): Promise<GameEntity | undefined> {
    return await HTTPHandler.getActivePlayerGame();
  }
}
