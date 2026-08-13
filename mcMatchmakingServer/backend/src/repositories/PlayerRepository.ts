import { type Database } from "better-sqlite3";
import type { PlayerEntity } from "../models/Player.js";

export class PlayerRepository {
  private readonly stmnts;

  constructor(private db: Database) {
    this.stmnts = {
      findById: db.prepare("SELECT * FROM players WHERE id = ?"),
      findByUsername: db.prepare("SELECT * FROM players WHERE username = ?"),
      findByMojangUUID: db.prepare("SELECT * FROM players WHERE mojangUUID = ?"),
      findAll: db.prepare("SELECT * FROM players LIMIT ?"),
      create: db.prepare("INSERT INTO players (username, rating) VALUES (?, 400) RETURNING id"),
      updateRankkng: db.prepare("UPDATE players SET rating = ? WHERE id = ?"),
      updateMojangUUID: db.prepare("UPDATE players SET mojangUUID = ? WHERE id = ?"),
      delete: db.prepare("DELETE FROM players WHERE id = ?")
    }
  }

  findPlayerById(playerId: number): PlayerEntity | null {
    const result = this.stmnts.findById.get(playerId);
    return (result as PlayerEntity) ?? null;
  }

  findPlayerByUsername(username: string): PlayerEntity | null {
    const result = this.stmnts.findByUsername.get(username);
    return (result as PlayerEntity) ?? null;
  }

  findPlayerByMojangUUID(mojangUUID: string): PlayerEntity | null {
    const result = this.stmnts.findByMojangUUID.get(mojangUUID);
    return (result as PlayerEntity) ?? null;
  }

  findAllPlayers(limit = 10): PlayerEntity[] {
    const results = this.stmnts.findAll.all(limit);
    return results as PlayerEntity[];
  }

  createPlayer(username: string): number {
    const result = this.stmnts.create.get(username);
    return result.id as number;
  }

  updatePlayerRanking(playerId: number, ranking: number): void {
    this.stmnts.updateRankkng.run(ranking, playerId);
  }

  updateMojangUUID(playerId: number, mojangUUID: string): void {
    this.stmnts.updateMojangUUID.run(mojangUUID, playerId);
  }

  deletePlayer(playerId: number): void {
    this.stmnts.delete.run(playerId);
  }
}
