import { toGameEntity, type GameEntity } from "../modles/Game";
import type { PlayerEntity } from "../modles/Player";

export class HTTPHandler {
  // GAME
  static async getGameForId(gameId: number): Promise<any | undefined> {
    const resp = await fetch("/api/frontend/getGame/" + gameId.toString(), {
      credentials: 'include'
    });
    if (resp.ok) {
      return await resp.json();
    } else {
      return undefined;
      // TODO Error handling
    }
  }

  static async getActivePlayerGame(): Promise<any | undefined> {
    const resp = await fetch("/api/frontend/activePlayerGame/", {
      credentials: 'include'
    });
    if (resp.ok) {
      const data = await resp.json();
      if (!data.id) {
        return undefined;
      }
      const game = this.getGameForId(data.id);
      return game;
    } else {
      return undefined;
      // TODO Error handling
    }
  }

  static async getLastGameIds(): Promise<number[] | undefined> {
    const resp = await fetch("/api/frontend/getLastGames/5", {
      credentials: 'include'
    });
    if (resp.ok) {
      const data = await resp.json();
      return data;
    } else {
      return undefined;
      // TODO Error handling
    }
  }

  // PLAYER
  static async getPlayerForId(playerId: number): Promise<PlayerEntity | undefined> {
    const resp = await fetch("/api/frontend/getPlayer/" + playerId, {
      credentials: 'include'
    });
    if (resp.ok) {
      const data = await resp.json();
      return data;
    } else {
      return undefined;
      // TODO Error handling
    }
  }

  static async joinQueue() {
    const resp = await fetch("/api/frontend/enterQueue", {
      credentials: 'include',
      method: 'POST'
    });
    if (!resp.ok) {
      // TODO Error handling
    }
  }

  static async createTmpLinkToken(): Promise<string | undefined> {
    const resp = await fetch("/api/frontend/createTmpLinkToken", {
      credentials: 'include'
    });
    if (resp.ok) {
      const data = await resp.json();
      return data.tmpLinkToken;
    } else {
      // TODO Error handling
    }
  }

  static async getPlayerActivity(): Promise<boolean | undefined> {
    const resp = await fetch("/api/frontend/getPlayerActivity", {
      credentials: 'include',
    });
    if (resp.ok) {
      const data = await resp.json();
      return data.online;
    } else {
      // TODO Error handling
    }
  }
}
