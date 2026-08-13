package de.biller.mcMatchMakingPlugin.utils;

import org.bukkit.Location;
import org.bukkit.Material;
import org.bukkit.World;
import org.bukkit.generator.ChunkGenerator;
import org.bukkit.generator.WorldInfo;

import java.util.Random;

public class ArenaTempalteGeneartor extends ChunkGenerator {
        private static final int PLATFORM_Y = -59;
        private static final int MIN = -10;
        private static final int MAX = 10;

        @Override
        public void generateNoise(WorldInfo worldInfo, Random random, int chunkX, int chunkZ, ChunkData chunkData) {
            int baseX = chunkX << 4;
            int baseZ = chunkZ << 4;

            for (int x = 0; x < 16; x++) {
                int worldX = baseX + x;
                if (worldX < MIN || worldX > MAX) continue;

                for (int z = 0; z < 16; z++) {
                    int worldZ = baseZ + z;
                    if (worldZ < MIN || worldZ > MAX) continue;

                    chunkData.setBlock(x, PLATFORM_Y, z, Material.STONE);
                }
            }
        }

        @Override
        public boolean shouldGenerateNoise() { return false; }

        @Override
        public boolean shouldGenerateSurface() { return false; }

        @Override
        public boolean shouldGenerateBedrock() { return false; }

        @Override
        public boolean shouldGenerateCaves() { return false; }

        @Override
        public boolean shouldGenerateDecorations() { return false; }

        @Override
        public boolean shouldGenerateMobs() { return false; }

        @Override
        public boolean shouldGenerateStructures() { return false; }

        @Override
        public Location getFixedSpawnLocation(World world, Random random) {
            return new Location(world, 0, PLATFORM_Y + 1, 0);
        }
}
