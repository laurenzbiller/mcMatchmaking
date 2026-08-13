package de.biller.mcMatchMakingPlugin.http;

import de.biller.mcMatchMakingPlugin.Main;
import de.biller.mcMatchMakingPlugin.services.GameService;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class SSEHandler {

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final HttpClient client = HttpClient.newBuilder()
            .executor(executor)
            .build();

    public void connect() {
        HttpClient client = HttpClient.newHttpClient();
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:3000/api/plugin/eventStream"))
                .header("Accept", "text/event-stream")
                .header("Authorization", System.getenv("SERVER_API_TOKEN"))
                .build();
        client.sendAsync(request, HttpResponse.BodyHandlers.ofLines())
                .thenAccept(response -> response.body().forEach(this::handleIncomingMessage))
                .exceptionally(error -> {
                    Main.getPlugin(Main.class).getComponentLogger().info("Error: " + error.toString());
                    this.connect();
                    return null;
                });
        Main.getPlugin(Main.class).getComponentLogger().info("SSEHandler connected!");
    }

    private void handleIncomingMessage(String message) {
        if (message.startsWith("UPDATE")) {
            String[] messageParts = message.split(":");
            switch (messageParts[1]) {
                case "MATCH_FOUND": {
                    Integer gameId = Integer.parseInt(messageParts[2]);
                    GameService.handleNewGame(gameId);
                    break;
                }
            }
        }
    }
}
