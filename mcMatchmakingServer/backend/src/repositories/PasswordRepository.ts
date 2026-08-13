import { type Database } from "better-sqlite3";

export class PasswordRepository {
  private readonly stmnts;

  constructor(private db: Database) {
    this.stmnts = {
      createPassword: db.prepare("INSERT INTO passwords (hash, playerId) VALUES (?, ?)"),
      getPasswordHash: db.prepare("SELECT hash FROM passwords WHERE playerId = ?")
    }
  }

  createPassword(playerId: number, hashedPassword: string): void {
    this.stmnts.createPassword.run(hashedPassword, playerId);
  }

  getPasswordHash(playerId: number): string | undefined {
    const row = this.stmnts.getPasswordHash.get(playerId);
    if (!row)
      return undefined;
    return row.hash as string;
  }
}
