package de.biller.mcMatchMakingPlugin.http;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import de.biller.mcMatchMakingPlugin.Main;
import de.biller.mcMatchMakingPlugin.models.GameModel;
import de.biller.mcMatchMakingPlugin.models.PlayerModel;
import de.biller.mcMatchMakingPlugin.models.gameUpdate.GameUpdateData;
import de.biller.mcMatchMakingPlugin.services.GameService;
import de.biller.mcMatchMakingPlugin.services.PlayerService;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;

public class HTTPHandler {

    private static final ObjectMapper mapper = new ObjectMapper();

    private static final HttpClient client = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .version(HttpClient.Version.HTTP_2)
        .build();

    public static void sendPlayerActitivityUpdate(Integer playerId, PlayerService.PLAYER_ACTIVITY_STATE state) {
        Map<String, Object> payload = Map.of(
                "state", state.toString(),
                "playerId", playerId
        );
        String json;
        try {
            json = mapper.writeValueAsString(payload);
        } catch (JsonProcessingException e) {
            throw new RuntimeException(e);
        }

        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create("http://localhost:3000/api/plugin/sendPlayerActitivityUpdate"))
            .header("Accept", "application/json")
            .header("Content-Type", "application/json")
            .header("Authorization", System.getenv("SERVER_API_TOKEN"))
            .POST(HttpRequest.BodyPublishers.ofString(json))
            .build();

        try {
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            Main.getPlugin(Main.class).getComponentLogger().info(response.body());
            Main.getPlugin(Main.class).getComponentLogger().info(String.valueOf(response.statusCode()));
        } catch (IOException | InterruptedException e) {
            // TODO Correct Error handling
            Main.getPlugin(Main.class).getComponentLogger().info(e.getMessage());
        }
    }

    public static PlayerModel getPlayerFromMojangUUID(UUID mojangUUID) {
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:3000/api/plugin/getPlayerForMojangUUID/" + mojangUUID.toString()))
                .header("Accept", "application/json")
                .header("Content-Type", "application/json")
                .header("Authorization", System.getenv("SERVER_API_TOKEN"))
                .GET()
                .build();

        try {
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 400) {
                return null;
            } else {
                return mapper.readValue(response.body(), PlayerModel.class);
            }

        } catch (IOException | InterruptedException e) {
            // TODO Correct Error handling
            Main.getPlugin(Main.class).getComponentLogger().info(e.getMessage());
        }
        return null;
    }

    public static void resolveTmpLinkToken(UUID mojangUUID, String tmpLinkToken) {
        Map<String, Object> payload = Map.of(
                "tmpLinkToken", tmpLinkToken,
                "mojangUUID", mojangUUID.toString()
        );
        String json;
        try {
            json = mapper.writeValueAsString(payload);
        } catch (JsonProcessingException e) {
            throw new RuntimeException(e);
        }

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:3000/api/plugin/resolveTmpLinkToken"))
                .header("Accept", "application/json")
                .header("Content-Type", "application/json")
                .header("Authorization", System.getenv("SERVER_API_TOKEN"))
                .POST(HttpRequest.BodyPublishers.ofString(json))
                .build();

        try {
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            Main.getPlugin(Main.class).getComponentLogger().info(response.body());
            Main.getPlugin(Main.class).getComponentLogger().info(String.valueOf(response.statusCode()));
        } catch (IOException | InterruptedException e) {
            // TODO Correct Error handling
            Main.getPlugin(Main.class).getComponentLogger().info(e.getMessage());
        }
    }

    public static GameModel getGameModelForGameId(Integer gameId) {
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:3000/api/plugin/getGame/" + gameId.toString()))
                .header("Accept", "application/json")
                .header("Content-Type", "application/json")
                .header("Authorization", System.getenv("SERVER_API_TOKEN"))
                .GET()
                .build();

        try {
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 400) {
                return null;
            } else {
                return mapper.readValue(response.body(), GameModel.class);
            }

        } catch (IOException | InterruptedException e) {
            // TODO Correct Error handling
            Main.getPlugin(Main.class).getComponentLogger().info(e.getMessage());
        }
        return null;
    }

    public static void sendGameUpdate(Integer gameId, GameService.GAME_UPDATE_TYPE updateType, GameUpdateData updateData) {
        Map<String, Object> payload = Map.of(
                "gameUpdate", updateType.toString(),
                "gameId", gameId,
                "data", GameUpdateData.toJsonString(updateData)
        );
        String json;
        try {
            json = mapper.writeValueAsString(payload);
        } catch (JsonProcessingException e) {
            throw new RuntimeException(e);
        }

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:3000/api/plugin/sendGameUpdate"))
                .header("Accept", "application/json")
                .header("Content-Type", "application/json")
                .header("Authorization", System.getenv("SERVER_API_TOKEN"))
                .POST(HttpRequest.BodyPublishers.ofString(json))
                .build();

        try {
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            Main.getPlugin(Main.class).getComponentLogger().info(response.body());
            Main.getPlugin(Main.class).getComponentLogger().info(String.valueOf(response.statusCode()));
        } catch (IOException | InterruptedException e) {
            // TODO Correct Error handling
            Main.getPlugin(Main.class).getComponentLogger().info(e.getMessage());
        }
    }
}
