package de.biller.mcMatchMakingPlugin.services;

import de.biller.mcMatchMakingPlugin.Main;
import de.biller.mcMatchMakingPlugin.http.HTTPHandler;
import de.biller.mcMatchMakingPlugin.models.GameModel;
import de.biller.mcMatchMakingPlugin.models.PlayerModel;
import de.biller.mcMatchMakingPlugin.models.gameUpdate.GameFinishedGameUpdateData;
import de.biller.mcMatchMakingPlugin.models.gameUpdate.GameStartedGameUpdateData;
import de.biller.mcMatchMakingPlugin.models.gameUpdate.GameUpdateData;
import de.biller.mcMatchMakingPlugin.models.gameUpdate.RoundDoneGameUpdateData;
import org.bukkit.Bukkit;
import org.bukkit.GameMode;
import org.bukkit.Server;
import org.bukkit.World;
import org.bukkit.attribute.Attribute;
import org.bukkit.entity.Player;

import java.util.*;

public class GameService {
    public enum GAME_UPDATE_TYPE {
        GAME_STARTED,
        ROUND_DONE,
        GAME_FINISHED,
    }

    private static ArrayList<GameModel> gameList = new ArrayList<>();
    private static Server server = Main.getPlugin(Main.class).getServer();

    public static ArrayList<GameModel> getGameList() {
        return gameList;
    }

    public static GameModel getGameForId(Integer gameId) {
        return HTTPHandler.getGameModelForGameId(gameId);
    }

    public static void handleNewGame(Integer gameId) {
        GameModel game = getGameForId(gameId);
        gameList.add(game);

        PlayerModel playerModel1 = PlayerService.getPlayerModelForId(game.getPlayer1Id());
        PlayerModel playerModel2 = PlayerService.getPlayerModelForId(game.getPlayer2Id());

        // Online check
        Player player1 = server.getPlayer(PlayerService.getMojangUUIDForId(playerModel1.getId()));
        Player player2 = server.getPlayer(PlayerService.getMojangUUIDForId(playerModel2.getId()));
        if (Objects.isNull(player1) || !server.getPlayer(player1.getUniqueId()).isConnected()) {
            // TODO Error Handling
            return;
        }
        if (Objects.isNull(player2) || !server.getPlayer(player2.getUniqueId()).isConnected()) {
            // TODO Error Handling
            return;
        }

        GameService.sendGameUpdate(gameId, GAME_UPDATE_TYPE.GAME_STARTED, new GameStartedGameUpdateData());
        startGame(gameId, player1, player2);
    }

    private static void startGame(Integer gameId, Player player1, Player player2) {
        WorldService.createWorldForGameId(gameId, World -> WorldService.spawnGamePlayersIntoWorld(gameId, player1, player2));
    }

    public static void sendGameUpdate(Integer gameId, GAME_UPDATE_TYPE gameUpdateType, GameUpdateData updateData) {
        HTTPHandler.sendGameUpdate(gameId, gameUpdateType, updateData);
    }

    public static boolean isPlayerUUIDInGame(UUID mojangUUID) {
        return gameList.stream().anyMatch(gameModel -> {
            return Objects.equals(PlayerService.getIdForMojangUUID(mojangUUID), gameModel.getPlayer1Id())
            || Objects.equals(PlayerService.getIdForMojangUUID(mojangUUID), gameModel.getPlayer2Id());
        });
    }

    public static GameModel getGameForMojangUUID(UUID mojangUUID) {
        for (GameModel gameModel : gameList) {
            if (Objects.equals(PlayerService.getIdForMojangUUID(mojangUUID), gameModel.getPlayer1Id())
                    || Objects.equals(PlayerService.getIdForMojangUUID(mojangUUID), gameModel.getPlayer2Id())) {
                return gameModel;
            }
        }
        return null;
    }

    public static void handleRoundWon(Player player) {
        GameModel gameModel = getGameForMojangUUID(player.getUniqueId());

        if (Objects.isNull(gameModel)) {
            // TODO Error Handling
            return;
        }
        WorldService.resetGameWorld(Integer.parseInt(gameModel.getId()));

        GameModel game = getGameForId(Integer.parseInt(gameModel.getId()));
        PlayerModel playerModel1 = PlayerService.getPlayerModelForId(game.getPlayer1Id());
        PlayerModel playerModel2 = PlayerService.getPlayerModelForId(game.getPlayer2Id());

        // Online check
        Player player1 = server.getPlayer(PlayerService.getMojangUUIDForId(playerModel1.getId()));
        Player player2 = server.getPlayer(PlayerService.getMojangUUIDForId(playerModel2.getId()));
        if (Objects.isNull(player1) || !server.getPlayer(player1.getUniqueId()).isConnected()) {
            // TODO Error Handling
            return;
        }
        if (Objects.isNull(player2) || !server.getPlayer(player2.getUniqueId()).isConnected()) {
            // TODO Error Handling
            return;
        }

        if (gameModel.getPlayer1Id().equals(PlayerService.getIdForMojangUUID(player.getUniqueId()))) {
            gameModel.getRounds().add(new GameModel.RoundModel(gameModel.getRounds().size() + 1, gameModel.getPlayer2Id()));
        } else {
            gameModel.getRounds().add(new GameModel.RoundModel(gameModel.getRounds().size() + 1, gameModel.getPlayer1Id()));
        }
        GameService.sendGameUpdate(Integer.parseInt(gameModel.getId()), GAME_UPDATE_TYPE.ROUND_DONE, new RoundDoneGameUpdateData(gameModel.getRounds().size(), gameModel.getRounds().getLast().getRoundWinnderId()));
        if (gameModel.getRounds().size() >= 3) {
            int player1WinRate = (int) gameModel.getRounds().stream().filter(round -> round.getRoundWinnderId().equals(playerModel1.getId())).count();
            if (player1WinRate >= 2) {
                gameModel.setWinnerId(playerModel1.getId());
            } else {
                gameModel.setWinnerId(playerModel2.getId());
            }

            WorldService.teleportToOverworld(player1);
            WorldService.teleportToOverworld(player2);
            WorldService.removeWorldForGameId(Integer.parseInt(gameModel.getId()));

            Bukkit.getServer().sendPlainMessage("Game [" + gameModel.getId() + "] was won by " + PlayerService.getPlayerModelForId(gameModel.getWinnerId()).getUsername());
            GameService.sendGameUpdate(Integer.parseInt(gameModel.getId()), GAME_UPDATE_TYPE.GAME_FINISHED, new GameFinishedGameUpdateData(gameModel.getWinnerId()));
            GameService.getGameList().remove(gameModel);
            return;
        }

        WorldService.spawnGamePlayersIntoWorld(Integer.parseInt(gameModel.getId()), player1, player2);
    }
}
