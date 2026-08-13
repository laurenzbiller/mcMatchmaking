export interface GameEntity {
  id: string;
  player1Id: number;
  player2Id: number;
  state: 'created' | 'started' | 'finished';
  created_at: string;
}

export interface GameResultEntity {
  id: string;
  gameId: string;
  winnerId: string;
  player1RoundsWon: number;
  player2RoundsWon: number;
  created_at: string;
}
