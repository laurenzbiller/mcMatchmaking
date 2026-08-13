import { type Response } from "express";

export enum FRONTEND_UPDATE_TYPE {
  MATCH_FOUND = "MATCH_FOUND",
  MATCH_STARTED = "MATCH_STARTED",
  MATCH_ROUND_DONE = "MATCH_ROUND_DONE",
  MATCH_FINISHED = "MATCH_FINISHED",
  PLAYER_ONLINE = "PLAYER_ONLINE",
  PLAYER_OFFLINE = "PLAYER_OFFLINE",
  PLAYER_UUID_REGISTERED = "PLAYER_UUID_REGISTERED"
}

export enum PLUGIN_UPDATE_TYPE {
  MATCH_FOUND = "MATCH_FOUND",
}

export class EventService {
  private frontendListenerMap: Map<number, Response> = new Map();
  private pluginListener: Response | undefined;

  // FRONTEND
  registerFrontendEventListener(playerId: number, res: Response) {
    this.frontendListenerMap.set(playerId, res);
  }

  unregisterFrontendEventListener(playerId: number) {
    this.frontendListenerMap.delete(playerId);
  }

  sendFrontendUpdate(playerId: number, update: FRONTEND_UPDATE_TYPE) {
    if (!this.frontendListenerMap.has(playerId)) {
      // TODO Error handling
      return;
    }
    const res = this.frontendListenerMap.get(playerId)!;
    res.write("data: UPDATE:" + update + "\n\n");
  }

  // PLUGIN
  registerPluginEventListener(res: Response) {
    this.pluginListener = res;
  }

  unregisterPluginEventListener() {
    this.pluginListener = undefined;
  }

  sendPluginUpdate(gameId: number, update: PLUGIN_UPDATE_TYPE) {
    if (!this.pluginListener) {
      // TODO Error Handling
      return;
    }
    this.pluginListener.write("UPDATE:" + update + ":" + gameId + "\n\n");
  }
}
