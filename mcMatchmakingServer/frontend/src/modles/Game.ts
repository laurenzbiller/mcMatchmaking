export interface GameEntity {
  id: number;
  player1Id: number;
  player2Id: number;
  state: 'created' | 'started' | 'finished';
  winnerId: number;
  player1RoundsWon: number;
  player2RoundsWon: number;
  created_at: string;
}

interface RawGame {
  id: number;
  player1Id: number;
  player2Id: number;
  state: 'created' | 'started' | 'finished';
  created_at: string;
}

interface RawGameResult {
  id: number;
  gameId: number;
  winnerId: number | null;
  player1RoundsWon: number;
  player2RoundsWon: number;
  created_at: string;
}

export function toGameEntity(game: RawGame, gameResult: RawGameResult): GameEntity {
  return {
    id: game.id,
    player1Id: game.player1Id,
    player2Id: game.player2Id,
    state: game.state,
    winnerId: gameResult?.winnerId,
    player1RoundsWon: gameResult?.player1RoundsWon,
    player2RoundsWon: gameResult?.player2RoundsWon,
    created_at: game.created_at,
  };
}
