export interface PluginGameUpdateData {
}

export class RoundDonePluginGameUpdateData implements PluginGameUpdateData {
  roundNumber: number;
  roundWinnerId: number;

  constructor(roundNumber: number, roundWinnerId: number) {
    this.roundNumber = roundNumber;
    this.roundWinnerId = roundWinnerId;
  }
}

export class GameFinishedPluginGameUpdateData implements PluginGameUpdateData {
  winnerId: number;

  constructor(winnerId: number) {
    this.winnerId = winnerId;
  }
}
