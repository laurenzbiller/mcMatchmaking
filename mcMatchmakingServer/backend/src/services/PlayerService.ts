import { randomUUID } from "crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import type { GameEntity } from "../models/Game.js";
import type { PlayerEntity } from "../models/Player.js";
import type { GameRepository } from "../repositories/GameRepository.js";
import type { PlayerRepository } from "../repositories/PlayerRepository.js";
import {
  PARAMETER_LOCATION_TYPE,
  ParameterError,
} from "../errors/ParameterError.js";
import { FRONTEND_UPDATE_TYPE, type EventService } from "./EventService.js";
import type { PasswordRepository } from "../repositories/PasswordRepository.js";
import {
  AUTHORIZATION_ERROR_TYPE,
  AuthorizationError,
} from "../errors/AuthorizationError.js";

enum PLAYER_ACTIVITY_STATE {
  OFFLINE = "OFFLINE",
  ONLINE = "ONLINE",
}

export class PlayerService {
  private activePlayerList: Set<number> = new Set();
  private tempLinkTokenMap: Map<number, string> = new Map<number, string>();

  constructor(
    private gameRepo: GameRepository,
    private playerRepo: PlayerRepository,
    private eventService: EventService,
    private passwordRepo: PasswordRepository,
  ) {}

  findActivePlayerGame(playerId: number): number | null {
    return this.gameRepo.findActivePlayerGame(playerId);
  }

  findPlayerByMojangUUID(mojangUUID: string): PlayerEntity | null {
    return this.playerRepo.findPlayerByMojangUUID(mojangUUID) || null;
  }

  findPlayerForId(playerId: number): PlayerEntity | null {
    return this.playerRepo.findPlayerById(playerId);
  }

  updatePlayerActivity(playerId: number, state: string) {
    if (!this.playerRepo.findPlayerById(playerId))
      throw new ParameterError("playerId", PARAMETER_LOCATION_TYPE.BODY, true);

    if (state == PLAYER_ACTIVITY_STATE.OFFLINE) {
      this.activePlayerList.delete(playerId);
      this.eventService.sendFrontendUpdate(
        playerId,
        FRONTEND_UPDATE_TYPE.PLAYER_OFFLINE,
      );
    } else if (state == PLAYER_ACTIVITY_STATE.ONLINE) {
      this.activePlayerList.add(playerId);
      this.eventService.sendFrontendUpdate(
        playerId,
        FRONTEND_UPDATE_TYPE.PLAYER_ONLINE,
      );
    }
  }

  createTmpLinkToekn(playerId: number): string | undefined {
    if (this.findPlayerForId(playerId)?.mojangUUID) return;
    const tmpToken = randomUUID();
    this.tempLinkTokenMap.set(playerId, tmpToken);
    return tmpToken;
  }

  resolveTmpLinkToekn(tmpLinkToken: string, mojangUUID: string): void {
    for (const [key, value] of this.tempLinkTokenMap) {
      if (value == tmpLinkToken) {
        this.playerRepo.updateMojangUUID(key, mojangUUID);
        this.tempLinkTokenMap.delete(key);
        this.eventService.sendFrontendUpdate(key, FRONTEND_UPDATE_TYPE.PLAYER_UUID_REGISTERED);
        break;
      }
    }
  }

  getPlayerActivity(playerId: number): boolean {
    return this.activePlayerList.has(playerId);
  }

  async createPlayer(username: string, password: string) {
    const playerId = this.playerRepo.createPlayer(username);
    const hashedPassword = await bcrypt.hash(password, 10);
    this.passwordRepo.createPassword(playerId, hashedPassword);
  }

  async confirmLogin(username: string, password: string) {
    const player = this.playerRepo.findPlayerByUsername(username);
    if (!player)
      throw new AuthorizationError(AUTHORIZATION_ERROR_TYPE.FRONTEND_USERNAME);

    const hashedPassword = this.passwordRepo.getPasswordHash(player.id);
    if (!hashedPassword)
      throw new AuthorizationError(AUTHORIZATION_ERROR_TYPE.FRONTEND_PASSWORD);

    if (!await bcrypt.compare(password, hashedPassword))
      throw new AuthorizationError(AUTHORIZATION_ERROR_TYPE.FRONTEND_PASSWORD);

    const token = jwt.sign(
      { id: player.id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    return [token, player.id];
  }
}
