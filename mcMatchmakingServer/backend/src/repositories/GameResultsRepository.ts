import { type Database } from "better-sqlite3";
import type { GameResultEntity } from "../models/Game.js";

export class GameResultsRepository {
  private readonly stmnts;

  constructor(private db: Database) {
    this.stmnts = {
      findById: db.prepare("SELECT * FROM gameResults WHERE id = ?"),
      findByGameId: db.prepare("SELECT * FROM gameResults WHERE gameId = ?"),
      create: db.prepare("INSERT INTO gameResults (gameId) VALUES (?)"),
      getPlayer1RoundsWonByGameId: db.prepare("SELECT player1RoundsWon FROM gameResults WHERE gameId = ?"),
      updatePlayer1RoundsWon: db.prepare("UPDATE gameResults SET player1RoundsWon=? WHERE gameId = ?"),
      getPlayer2RoundsWonByGameId: db.prepare("SELECT player2RoundsWon FROM gameResults WHERE gameId = ?"),
      updatePlayer2RoundsWon: db.prepare("UPDATE gameResults SET player2RoundsWon=? WHERE gameId = ?"),
      updateWinnerId: db.prepare("UPDATE gameResults SET winnerId=? WHERE gameId = ?"),
      delete: db.prepare("DELETE FROM gameResults WHERE id = ?")
    }
  }

  findResultsById(resultsId: number) {
    return this.stmnts.findById.get(resultsId);
  }

  findResultsByGameId(gameId: number): GameResultEntity | undefined  {
    return this.stmnts.findByGameId.get(gameId) as GameResultEntity;
  }

  createGameResult(gameId: number) {
    this.stmnts.create.run(gameId);
  }

  getPlayer1RoundsWon(gameId: number) {
    return this.stmnts.getPlayer1RoundsWonByGameId.get(gameId);
  }

  updatePlayer1RoundsWon(gameId: number, roundsWon: number) {
    this.stmnts.updatePlayer1RoundsWon.run(roundsWon, gameId)
  }

  getPlayer2RoundsWon(gameId: number) {
    return this.stmnts.getPlayer2RoundsWonByGameId.get(gameId);
  }

  updatePlayer2RoundsWon(gameId: number, roundsWon: number) {
    this.stmnts.updatePlayer2RoundsWon.run(roundsWon, gameId)
  }

  updateWinnerId(gameId: number, winnerId: number) {
    this.stmnts.updateWinnerId.run(winnerId, gameId);
  }
}
