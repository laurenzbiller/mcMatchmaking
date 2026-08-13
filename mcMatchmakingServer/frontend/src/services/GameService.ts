import { HTTPHandler } from "../handler/HTTPHandler";
import { toGameEntity, type GameEntity } from "../modles/Game";

export class GameService {
  static async getGameForId(gameId: number): Promise<GameEntity | undefined> {
    const rawGameData = await HTTPHandler.getGameForId(gameId);
    if (!rawGameData) return undefined;
    return toGameEntity(rawGameData.game, rawGameData.gameResult);
  }

  static async getLastGames(): Promise<GameEntity[] | undefined> {
    const gameIdList = await HTTPHandler.getLastGameIds();
    if (!gameIdList) return undefined;
    const games = await Promise.all(
      gameIdList.map((gameId: number) => this.getGameForId(gameId)),
    );

    // getGameForId kann `undefined` zurückgeben -> rausfiltern
    return games.filter((g): g is GameEntity => g !== undefined);
  }

  static async getActivePlayerGame(): Promise<GameEntity | undefined> {
    const rawGameData = await HTTPHandler.getActivePlayerGame();
    return toGameEntity(rawGameData.game, rawGameData.gameResult);
  }
}
