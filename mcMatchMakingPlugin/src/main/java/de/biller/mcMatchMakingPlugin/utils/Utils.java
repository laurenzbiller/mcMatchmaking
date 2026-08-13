package de.biller.mcMatchMakingPlugin.utils;

import org.bukkit.Bukkit;
import org.bukkit.Location;
import org.bukkit.World;
import org.bukkit.WorldCreator;
import org.bukkit.block.Block;
import org.bukkit.block.data.BlockData;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.HashMap;
import java.util.Map;
import java.util.stream.Stream;

public class Utils {
    public static Map<Location, BlockData> saveArea(Location corner1, Location corner2) {
        Map<Location, BlockData> savedBlocks = new HashMap<>();
        World world = corner1.getWorld();

        int minX = Math.min(corner1.getBlockX(), corner2.getBlockX());
        int maxX = Math.max(corner1.getBlockX(), corner2.getBlockX());
        int minY = Math.min(corner1.getBlockY(), corner2.getBlockY());
        int maxY = Math.max(corner1.getBlockY(), corner2.getBlockY());
        int minZ = Math.min(corner1.getBlockZ(), corner2.getBlockZ());
        int maxZ = Math.max(corner1.getBlockZ(), corner2.getBlockZ());

        for (int x = minX; x <= maxX; x++) {
            for (int y = minY; y <= maxY; y++) {
                for (int z = minZ; z <= maxZ; z++) {
                    Block block = world.getBlockAt(x, y, z);
                    savedBlocks.put(block.getLocation(), block.getBlockData());
                }
            }
        }

        return savedBlocks;
    }

    public static void restoreArea(World world, Map<Location, BlockData> savedBlocks) {
        for (Map.Entry<Location, BlockData> entry : savedBlocks.entrySet()) {
            world.getBlockAt(entry.getKey()).setBlockData(entry.getValue(), false);
        }
    }
}