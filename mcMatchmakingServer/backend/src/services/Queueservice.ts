import { BaseError } from "../errors/BaseError.js";
import type { GameRepository } from "../repositories/GameRepository.js";
import { FRONTEND_UPDATE_TYPE, PLUGIN_UPDATE_TYPE, type EventService } from "./EventService.js";
import { PlayerService } from "./PlayerService.js";

export class QueueService {
  private queue: Set<number> = new Set();
  private isQueueJobRunning: boolean = false;

  constructor(private gameRepo: GameRepository, private eventService: EventService, private playerService: PlayerService) {}

  pushIntoQueue(playerId: number) {
    if (!this.playerService.findPlayerForId(playerId)?.mojangUUID) {
      throw new BaseError("Player does not have a MonajgUUID!", 500);
    }
    if (this.playerService.findActivePlayerGame(playerId)) {
      throw new BaseError("Already in an active Game!", 500);
    }
    this.queue.add(playerId);
  }

  removeFromQueue(playerId: number) {
    this.queue.delete(playerId);
  }

  async queueJobIntervaltick() {
    if (this.isQueueJobRunning) return;
    this.isQueueJobRunning = true;
    try {
      await this.queueJob();
    } finally {
      this.isQueueJobRunning = false;
    }
  }

  async queueJob() {
    if (this.queue.size < 2) return;

    const queueArray: number[] = Array.from(this.queue);
    let matchedPlayerIds: Set<number> = new Set<number>();

    for (let i = 0; i < queueArray.length; i++) {
      if (!queueArray[i]) continue;
      if (matchedPlayerIds.has(queueArray[i]!)) continue;

      for (let j = i + 1; j < queueArray.length; j++) {
        if (!queueArray[j]) continue;
        if (matchedPlayerIds.has(queueArray[j]!)) continue;

        //let ratingDiff = Math.abs(queue[i]?.rating - queue[j]?.rating);
        matchedPlayerIds.add(queueArray[i]!);
        matchedPlayerIds.add(queueArray[j]!);
        const gameId = this.gameRepo.createGame(queueArray[i]!, queueArray[j]!);

        console.log(
          "=> MATCHED " + queueArray[i] + " und " + queueArray[j],
        );
        // Inform Plugin
        this.eventService.sendPluginUpdate(gameId, PLUGIN_UPDATE_TYPE.MATCH_FOUND);

        // Inform Player 1 Forntend
        this.eventService.sendFrontendUpdate(queueArray[i]!, FRONTEND_UPDATE_TYPE.MATCH_FOUND);

        // Inform Player 2 Forntend
        this.eventService.sendFrontendUpdate(queueArray[j]!, FRONTEND_UPDATE_TYPE.MATCH_FOUND);
        break;
      }
    }

    matchedPlayerIds.forEach(id => this.queue.delete(id));
  }
}
