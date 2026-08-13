import { useEffect, useState } from "react";
import "./App.css";
import type { GameEntity } from "./modles/Game";
import { GameService } from "./services/GameService";
import { PlayerService } from "./services/PlayerService";
import type { PlayerEntity } from "./modles/Player";
import { SSEStreamService } from "./services/SSEStreamService";
import { useAuth } from "./AuthProvider";
import { useNavigate } from "react-router-dom";

const FIND_GAME_BUTTON_TEXT = {
  FIND_GAME: "Find Game",
  SEARCHING: "Searching ...",
  GAME_FOUND: "Game found",
  GAME_STARTED: "Game started",
} as const;
type FindGameButtonText =
  (typeof FIND_GAME_BUTTON_TEXT)[keyof typeof FIND_GAME_BUTTON_TEXT];

function Dashboard() {
  const { player, reloadPlayer, logout } = useAuth();
  const navigate = useNavigate();
  const [lastGames, setLastGames] = useState<GameEntity[]>([]);
  const [findGameButtonText, setFindGameButtonText] =
    useState<FindGameButtonText>(FIND_GAME_BUTTON_TEXT.FIND_GAME);
  const [currentPlayerGame, setCurrentPlayerGame] = useState<
    GameEntity | null
  >(null);
  const [clientCachedPlayers, setClientCachedPlayers] = useState<
    Map<number, PlayerEntity>
  >(new Map());
  const [playerOnline, setPlayerOnline] = useState<boolean>(false);
  const [tmpLinkToken, setTmpLinkToken] = useState<string | undefined>(
    undefined,
  );

  if (!player) {
    navigate("/");
  }

  useEffect(() => {
    async function loadLastGames() {
      // Load History
      const games = await GameService.getLastGames();
      if (!games) return;
      setLastGames(games.reverse());

      // Cache Players on client
      const playerIds: Set<number> = new Set<number>();
      games.forEach((game: GameEntity) => {
        playerIds.add(game.player1Id);
        playerIds.add(game.player2Id);
      });
      const playersMap: Map<number, PlayerEntity> = new Map();
      await Promise.all(
        Array.from(playerIds).map(async (playerId: number) => {
          if (!playerId) console.log("LAST GAMES");
          const player = await PlayerService.getPlayerForId(playerId);
          if (player) playersMap.set(playerId, player);
        }),
      );
      setClientCachedPlayers(playersMap);
    }
    async function startSSEStream() {
      SSEStreamService.connect({
        onPlayerOffline: () => setPlayerOnline(false),
        onPlayerOnline: () => setPlayerOnline(true),
        onMatchFound: async () => {
          const game = await GameService.getActivePlayerGame();
          setCurrentPlayerGame(game);
          setFindGameButtonText(FIND_GAME_BUTTON_TEXT.GAME_FOUND);
        },
        onMatchStarted: () => {
          setFindGameButtonText(FIND_GAME_BUTTON_TEXT.GAME_STARTED);
        },
        onMatchFinished: () => {
          setFindGameButtonText(FIND_GAME_BUTTON_TEXT.FIND_GAME);
          setCurrentPlayerGame(null);
          loadLastGames();
          reloadPlayer();
        },
        onPlayerUUIDRegistered: () => {
          reloadPlayer();
        },
        onMatchRoundDone: async () => {
          const game = await GameService.getActivePlayerGame();
          setCurrentPlayerGame(game);
        },
      });
    }
    async function getPlayerActivity() {
      const playerOnline = await PlayerService.getPlayerActivity();
      if (playerOnline) setPlayerOnline(playerOnline);

      const activePlayerGame = await PlayerService.getActivePlayerGame();
      if (activePlayerGame) {
        setCurrentPlayerGame(activePlayerGame);
        setFindGameButtonText(FIND_GAME_BUTTON_TEXT.GAME_STARTED);
      }
    }
    loadLastGames();
    startSSEStream();
    getPlayerActivity();
  }, []);

  useEffect(() => {
    async function checkPlayerMojangUUID() {
      if (!player.mojangUUID) {
        const tmpLinkToken = await PlayerService.createTmpLinkToken();
        setTmpLinkToken(tmpLinkToken);
      } else {
        setTmpLinkToken(undefined);
      }
    }
    checkPlayerMojangUUID();
  }, [player?.mojangUUID]);

  function getPlayerName(playerId: number): string {
    return clientCachedPlayers.get(playerId)?.username ?? "Player " + playerId;
  }

  async function handleFindGame() {
    await PlayerService.enterQueue();
    setFindGameButtonText(FIND_GAME_BUTTON_TEXT.SEARCHING);
  }

  async function handleSignOut() {
    await logout();
    navigate("/");
  }

  return (
    <div className="h-screen flex items-center gap-7 flex-col">
      <div className="mt-24">
        <p className="font-bold">Profile</p>
        <p>{player.username}</p>
        <p>{player.rating} Elo</p>
        <a href="javascript:void(0)" onClick={() => handleSignOut()}>
          SignOut
        </a>
      </div>
      <div>
        <p className="font-bold">Matchmaking</p>
        {/* <p>Players Online: {onlinePlayerCount}</p> */}
        {findGameButtonText == FIND_GAME_BUTTON_TEXT.FIND_GAME ? (
          <a href="javascript:void(0)" onClick={() => handleFindGame()}>
            {findGameButtonText}
          </a>
        ) : (
          <p>{findGameButtonText}</p>
        )}
        {currentPlayerGame ? (
          <p>
            {player.username} ({player.id == currentPlayerGame.player1Id ? currentPlayerGame.player1RoundsWon : currentPlayerGame.player2RoundsWon}) vs{" "}
            {player.id == currentPlayerGame.player1Id
              ? getPlayerName(currentPlayerGame.player2Id)
              : getPlayerName(currentPlayerGame.player1Id)}
            ({player.id == currentPlayerGame.player1Id ? currentPlayerGame.player2RoundsWon : currentPlayerGame.player1RoundsWon})
          </p>
        ) : (
          <p>{player.username} vs ...</p>
        )}
      </div>
      <div>
        <p className="font-bold">History</p>
        {lastGames.length <= 0 ? <p>No games played yet!</p> : null}
        {lastGames.map((gameModel: GameEntity, index: number) => {
          if (gameModel.player1Id == player.id) {
            if (gameModel.winnerId == player.id) {
              return (
                <p key={index}>
                  [{gameModel.id}] {player.username} vs{" "}
                  {getPlayerName(gameModel.player2Id)} (
                  {gameModel.player1RoundsWon}:{gameModel.player2RoundsWon}) [
                  <span className="text-green-400">Won</span>]
                </p>
              );
            } else {
              return (
                <p key={index}>
                  [{gameModel.id}] {player.username} vs{" "}
                  {getPlayerName(gameModel.player2Id)} (
                  {gameModel.player1RoundsWon}:{gameModel.player2RoundsWon}) [
                  <span className="text-red-400">Lose</span>]
                </p>
              );
            }
          } else if (gameModel.player2Id == player.id) {
            if (gameModel.winnerId == player.id) {
              return (
                <p key={index}>
                  [{gameModel.id}] {player.username} vs{" "}
                  {getPlayerName(gameModel.player1Id)} (
                  {gameModel.player2RoundsWon}:{gameModel.player1RoundsWon}) [
                  <span className="text-green-400">Won</span>]
                </p>
              );
            } else {
              return (
                <p key={index}>
                  [{gameModel.id}] {player.username} vs{" "}
                  {getPlayerName(gameModel.player1Id)} (
                  {gameModel.player2RoundsWon}:{gameModel.player1RoundsWon}) [
                  <span className="text-red-400">Lose</span>]
                </p>
              );
            }
          }
        })}
      </div>
      {/*       <div>
        <p className="font-bold">Friends</p>
        <div className='flex flex-row gap-2'><input placeholder='Username'/><a href='javascript:void(0)'>Add Friend</a></div>
        <p>
          [<span className="text-green-400">Online</span>] testUser{" "}
          <a href="javascript:void(0)">Invite</a> |{" "}
          <a href="javascript:void(0)">Join</a>
        </p>
        <p>
          [<span className="text-red-400">Offline</span>] test34
        </p>
      </div> */}
      <div>
        <p className="font-bold">Mc Client</p>
        {tmpLinkToken != undefined ? (
          <div>
            <p>/registeruuid {tmpLinkToken}</p>
            <a
              href="javascript:void(0)"
              onClick={() =>
                navigator.clipboard.writeText("/registeruuid " + tmpLinkToken)
              }
            >
              Copy
            </a>
          </div>
        ) : (
          <p>
            [
            <span className={playerOnline ? "text-green-400" : "text-red-400"}>
              {playerOnline ? "Online" : "Offline"}
            </span>
            ]
          </p>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
