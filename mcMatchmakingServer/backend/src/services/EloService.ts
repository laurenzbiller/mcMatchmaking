import { BaseError } from "../errors/BaseError.js";
import type { PlayerRepository } from "../repositories/PlayerRepository.js";

export class EloService {
  static K = 30;

  constructor(private playerRepo: PlayerRepository) {}

  // Function to calculate the Probability
  private probability(rating1: number, rating2: number) {
    // Calculate and return the expected score
    return 1 / (1 + Math.pow(10, (rating1 - rating2) / 400));
  }

  // Function to calculate Elo rating
  // K is a constant.
  // outcome determines the outcome: 1 for Player A win, 0 for Player B win, 0.5 for draw.
  updatePlayerElo(
    player1Id: number,
    player2Id: number,
    outcome: number,
  ) {
    let Ra = this.playerRepo.findPlayerById(player1Id)?.rating;
    let Rb = this.playerRepo.findPlayerById(player2Id)?.rating;
    if (Ra == undefined || Rb == undefined)
      throw new BaseError("Rating for playerId not accessable", 500);

    // Calculate the Winning Probability of Player B
    let Pb = this.probability(Ra, Rb);

    // Calculate the Winning Probability of Player A
    let Pa = this.probability(Rb, Ra);

    // Update the Elo Ratings
    Ra = Ra + EloService.K * (outcome - Pa);
    Rb = Rb + EloService.K * (1 - outcome - Pb);

    this.playerRepo.updatePlayerRanking(player1Id, Math.round(Ra));
    this.playerRepo.updatePlayerRanking(player2Id, Math.round(Rb));
  }
}
