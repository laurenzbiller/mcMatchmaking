package de.biller.mcMatchMakingPlugin.listeners;

import de.biller.mcMatchMakingPlugin.Main;
import de.biller.mcMatchMakingPlugin.services.GameService;
import de.biller.mcMatchMakingPlugin.services.PlayerService;
import org.bukkit.Bukkit;
import org.bukkit.attribute.Attribute;
import org.bukkit.entity.EntityType;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.Listener;
import org.bukkit.event.entity.EntityDamageEvent;
import org.bukkit.event.player.PlayerJoinEvent;
import org.bukkit.event.player.PlayerQuitEvent;

public class PlayerListener implements Listener {

    @EventHandler
    public void onPlayerJoin(PlayerJoinEvent e) {
        Player player = e.getPlayer();
        PlayerService.sendPlayerActivityUpdate(player.getUniqueId(), PlayerService.PLAYER_ACTIVITY_STATE.ONLINE);
    }

    @EventHandler
    public void onPlayerQuit(PlayerQuitEvent e) {
        Player player = e.getPlayer();
        PlayerService.sendPlayerActivityUpdate(player.getUniqueId(), PlayerService.PLAYER_ACTIVITY_STATE.OFFLINE);
    }

    @EventHandler
    public void onPlayerDamage(EntityDamageEvent e) {
        if (e.getEntityType() == EntityType.PLAYER) {
            Player player = (Player) e.getEntity();

            if (GameService.isPlayerUUIDInGame(player.getUniqueId())) {
                double resultingHealth = player.getHealth() - e.getFinalDamage();
                if (resultingHealth <= 0) {
                    e.setCancelled(true);
                    GameService.handleRoundWon(player);
                }
            } else {
                e.setCancelled(true);
            }
        }
    }
}
