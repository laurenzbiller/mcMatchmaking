package de.biller.mcMatchMakingPlugin.services;

import de.biller.mcMatchMakingPlugin.Main;
import de.biller.mcMatchMakingPlugin.utils.ArenaTempalteGeneartor;
import de.biller.mcMatchMakingPlugin.utils.Utils;
import org.bukkit.*;
import org.bukkit.attribute.Attribute;
import org.bukkit.block.data.BlockData;
import org.bukkit.entity.Player;
import org.codehaus.plexus.util.FileUtils;

import java.io.File;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.function.Consumer;

public class WorldService {
    private static final Map<Integer, World> gameWorldMap = new HashMap<>();
    private static World arenaTemplateWorld;
    private static Map<Location, BlockData> arenaTemplateSnapshot;

    private static World overworld;

    public static void init() {
        // onEnable is on the primary thread
        World world = new WorldCreator("arena_template")
                .generator(new ArenaTempalteGeneartor())
                .generateStructures(false)
                .createWorld();
        if (world == null) {
            throw new IllegalStateException("Failed to load arena_template world — check the folder exists and is a valid world save.");
        }
        arenaTemplateWorld = world;
        arenaTemplateSnapshot = Utils.saveArea(
                new Location(arenaTemplateWorld, 100, 100, 100),
                new Location(arenaTemplateWorld, -100, -100, -100)
        );

        overworld = Bukkit.getWorld("world");
    }

    public static void createWorldForGameId(Integer gameId, Consumer<World> worldConsumer) {
        if (gameWorldMap.containsKey(gameId)) {
            return;
        }

        Runnable createTask = () -> {
            if (Objects.isNull(arenaTemplateWorld)) {
                //TODO Error Handling
                return;
            }
            WorldCreator worldCreator = new WorldCreator("game_" + gameId).copy(arenaTemplateWorld);

            World world = worldCreator.createWorld();
            gameWorldMap.put(gameId, world);
            worldConsumer.accept(world);
        };

        if (Bukkit.isPrimaryThread()) {
            createTask.run();
        } else {
            Bukkit.getScheduler().runTask(Main.getPlugin(Main.class), createTask);
        }
    }

    public static void removeWorldForGameId(Integer gameId) {
        World world = gameWorldMap.remove(gameId);
        if (world != null) {
            Bukkit.unloadWorld(world, false);
            File worldFolder = new File(Bukkit.getServer().getWorldContainer() + File.separator + world.getName());
            try {
                FileUtils.deleteDirectory(worldFolder);
            } catch (IOException e) {
                // TODO Error Handling
            }
        }
    }

    public static void spawnGamePlayersIntoWorld(Integer gameId, Player player1, Player player2) {
        World world = gameWorldMap.get(gameId);
        if (world == null) {
            Main.getPlugin(Main.class).getServer().sendPlainMessage("No world");
            // TODO Errorhandling
        }

        Location player1Location = new Location(world, 10, -55, 10, 134.6f, 0f);
        Location player2Location = new Location(world, -10, -55, -10, -45.4f, 0f);

        player1.teleport(player1Location);
        player2.teleport(player2Location);

        player1.setHealth(player1.getAttribute(Attribute.MAX_HEALTH).getValue());
        player1.setFoodLevel(20);
        player1.setFireTicks(0);
        player1.setFallDistance(0);

        player2.setHealth(player2.getAttribute(Attribute.MAX_HEALTH).getValue());
        player2.setFoodLevel(20);
        player2.setFireTicks(0);
        player2.setFallDistance(0);
    }

    public static void resetGameWorld(Integer gameId) {
        World world = gameWorldMap.get(gameId);
        if (world == null) {
            Main.getPlugin(Main.class).getServer().sendPlainMessage("No world");
            // TODO Errorhandling
        }
        Utils.restoreArea(world, arenaTemplateSnapshot);
    }

    public static void teleportToOverworld(Player player) {
        player.teleport(overworld.getSpawnLocation());
    }
}
