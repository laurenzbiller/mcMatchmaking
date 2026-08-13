import type { GameEntity, GameResultEntity } from "../models/Game.js";
import {
  PARAMETER_LOCATION_TYPE,
  ParameterError,
} from "../errors/ParameterError.js";
import type { GameRepository } from "../repositories/GameRepository.js";
import { FRONTEND_UPDATE_TYPE, type EventService } from "./EventService.js";
import {
  GameFinishedPluginGameUpdateData,
  RoundDonePluginGameUpdateData,
  type PluginGameUpdateData,
} from "../models/UpdateData/PluginGameUpdateData.js";
import { GameResultsRepository } from "../repositories/GameResultsRepository.js";
import { BaseError } from "../errors/BaseError.js";
import { EloService } from "./EloService.js";
import { PlayerService } from "./PlayerService.js";

enum GAME_UPDATE_TYPE {
  GAME_STARTED = "GAME_STARTED",
  ROUND_DONE = "ROUND_DONE",
  GAME_FINISHED = "GAME_FINISHED",
}

export class GameService {
  constructor(
    private gameRepo: GameRepository,
    private eventService: EventService,
    private gameResultsRepo: GameResultsRepository,
    private eloService: EloService,
  ) {}

  getGameById(gameId: number): GameEntity | null {
    return this.gameRepo.findGameById(gameId);
  }

  getGameResultByGameId(gameId: number): GameResultEntity | undefined {
    return this.gameResultsRepo.findResultsByGameId(gameId);
  }

  getLastGames(playerId: number, limit: number) {
    return this.gameRepo.findGamesForPlayer(playerId, limit);
  }

  processGameUpdate(
    gameId: number,
    gameUpdate: GAME_UPDATE_TYPE,
    data: PluginGameUpdateData,
  ) {
    const game = this.gameRepo.findGameById(gameId);
    if (!game)
      throw new ParameterError("gameId", PARAMETER_LOCATION_TYPE.BODY, true);

    switch (gameUpdate) {
      case GAME_UPDATE_TYPE.GAME_STARTED:
        // Update Frontend
        this.eventService.sendFrontendUpdate(
          game.player1Id,
          FRONTEND_UPDATE_TYPE.MATCH_STARTED,
        );
        this.eventService.sendFrontendUpdate(
          game.player2Id,
          FRONTEND_UPDATE_TYPE.MATCH_STARTED,
        );

        // Update Game State
        this.gameRepo.updateGameState(gameId, "started");
        break;
      case GAME_UPDATE_TYPE.ROUND_DONE:
        const roundDoneUpdateData: RoundDonePluginGameUpdateData =
          data as RoundDonePluginGameUpdateData;
        if (!roundDoneUpdateData.roundNumber)
          throw new ParameterError(
            "data.roundNumber",
            PARAMETER_LOCATION_TYPE.BODY,
          );
        if (!roundDoneUpdateData.roundWinnerId)
          throw new ParameterError(
            "data.roundWinnerId",
            PARAMETER_LOCATION_TYPE.BODY,
          );

        // Get gameResult and if not exitst create for gameiD
        let gameResult: GameResultEntity | undefined =
          this.gameResultsRepo.findResultsByGameId(gameId);
        if (!gameResult) {
          this.gameResultsRepo.createGameResult(gameId);
          gameResult = this.gameResultsRepo.findResultsByGameId(gameId);
        }

        // Check which Player is Round roundWinner and update db
        if (game.player1Id == roundDoneUpdateData.roundWinnerId) {
          this.gameResultsRepo.updatePlayer1RoundsWon(
            gameId,
            gameResult!.player1RoundsWon + 1,
          );
        } else if (game.player2Id == roundDoneUpdateData.roundWinnerId) {
          this.gameResultsRepo.updatePlayer2RoundsWon(
            gameId,
            gameResult!.player2RoundsWon + 1,
          );
        } else {
          throw new ParameterError(
            "data.roundWinnerId",
            PARAMETER_LOCATION_TYPE.BODY,
            true,
          );
        }

        // Update Frontend
        this.eventService.sendFrontendUpdate(
          game.player1Id,
          FRONTEND_UPDATE_TYPE.MATCH_ROUND_DONE,
        );
        this.eventService.sendFrontendUpdate(
          game.player2Id,
          FRONTEND_UPDATE_TYPE.MATCH_ROUND_DONE,
        );

        break;
      case GAME_UPDATE_TYPE.GAME_FINISHED:
        const gameFinishedUpdateData: GameFinishedPluginGameUpdateData =
          data as GameFinishedPluginGameUpdateData;
        if (!gameFinishedUpdateData.winnerId)
          throw new ParameterError(
            "data.winnerId",
            PARAMETER_LOCATION_TYPE.BODY,
          );

        // Updating Game
        this.gameResultsRepo.updateWinnerId(
          gameId,
          gameFinishedUpdateData.winnerId,
        );
        this.gameRepo.updateGameState(gameId, "finished");

        // Update Frontend
        this.eventService.sendFrontendUpdate(
          game.player1Id,
          FRONTEND_UPDATE_TYPE.MATCH_FINISHED,
        );
        this.eventService.sendFrontendUpdate(
          game.player2Id,
          FRONTEND_UPDATE_TYPE.MATCH_FINISHED,
        );

        // Get gameResult
        let gameFinishedResult: GameResultEntity | undefined =
          this.gameResultsRepo.findResultsByGameId(gameId);
        if (!gameFinishedResult) {
          throw new BaseError("No GameResult for Game", 500);
        }

        // Calcualte Elo Loss / Win
        let outcome;
        if (game.player1Id == gameFinishedUpdateData.winnerId) {
          outcome = 1;
        } else if (game.player2Id == gameFinishedUpdateData.winnerId) {
          outcome = 0;
        } else {
          throw new BaseError("No correct winnerId set for Game", 500);
        }
        this.eloService.updatePlayerElo(
          game.player1Id,
          game.player2Id,
          outcome,
        );

        break;
    }
  }
}
