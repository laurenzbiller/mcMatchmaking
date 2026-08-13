package de.biller.mcMatchMakingPlugin;

import de.biller.mcMatchMakingPlugin.commands.RegisterMojnagUUIDCoammnd;
import de.biller.mcMatchMakingPlugin.http.SSEHandler;
import de.biller.mcMatchMakingPlugin.listeners.PlayerListener;
import de.biller.mcMatchMakingPlugin.services.PlayerService;
import de.biller.mcMatchMakingPlugin.services.WorldService;
import org.bukkit.Bukkit;
import org.bukkit.plugin.java.JavaPlugin;

public final class Main extends JavaPlugin {

    @Override
    public void onEnable() {
        this.getComponentLogger().info("mcMatchmaking started!");

        getServer().getPluginManager().registerEvents(new PlayerListener(), this);
        getCommand("registerUUID").setExecutor(new RegisterMojnagUUIDCoammnd());

        SSEHandler sseHandler = new SSEHandler();
        sseHandler.connect();

        WorldService.init();
    }

    @Override
    public void onDisable() {
        // Send server status offline for all players that get kicked on server shutdown
        Bukkit.getOnlinePlayers().forEach(player -> {
            PlayerService.sendPlayerActivityUpdate(player.getUniqueId(), PlayerService.PLAYER_ACTIVITY_STATE.OFFLINE);
        });
    }
}
