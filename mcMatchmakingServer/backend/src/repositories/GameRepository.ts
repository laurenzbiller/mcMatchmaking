import { type Database } from "better-sqlite3";
import type { GameEntity } from "../models/Game.js";

export class GameRepository {
  private readonly stmnts;

  constructor(private db: Database) {
    this.stmnts = {
      findById: db.prepare("SELECT * FROM games WHERE id = ?"),
      findAll: db.prepare("SELECT * FROM games LIMIT ?"),
      findGamesForPlayer: db.prepare("SELECT id FROM GAMES WHERE player1Id = ? AND state = 'finished' OR player2Id = ? LIMIT ?"),
      findActivePlayerGame: db.prepare("SELECT id FROM GAMES WHERE (player1Id = ? OR player2Id = ?) AND (state = 'created' OR state = 'started')"),
      create: db.prepare("INSERT INTO games (player1Id, player2Id, state) VALUES (?, ?, 'created')"),
      updateState: db.prepare("UPDATE games SET state = ? WHERE id = ?"),
      delete: db.prepare("DELETE FROM games WHERE id = ?")
    }
  }

  findGameById(gameId: number): GameEntity | null {
    const result = this.stmnts.findById.get(gameId);
    return (result as GameEntity) ?? null;
  }

  findAllGames(limit = 10): GameEntity[] {
    const results = this.stmnts.findAll.all(limit);
    return results as GameEntity[];
  }

  findGamesForPlayer(playerId: number, limit: number): number[] {
    const results = this.stmnts.findGamesForPlayer.all(playerId, playerId, limit) as { id: number }[];
    return results.map(row => row.id);
  }

  findActivePlayerGame(playerId: number): number | null {
    const result = this.stmnts.findActivePlayerGame.get(playerId, playerId) as { id: number } | undefined;
    return result?.id ?? null;
  }

  createGame(player1Id: number, player2Id: number): number {
    const result = this.stmnts.create.run(player1Id, player2Id);
    return Number(result.lastInsertRowid);
  }

  updateGameState(gameId: number, state: string): void {
    this.stmnts.updateState.run(state, gameId);
  }

  deleteGame(gameId: number): void {
    this.stmnts.delete.run(gameId);
  }
}
