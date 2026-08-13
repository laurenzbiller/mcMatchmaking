package de.biller.mcMatchMakingPlugin.commands;

import de.biller.mcMatchMakingPlugin.services.PlayerService;
import org.bukkit.command.Command;
import org.bukkit.command.CommandExecutor;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;
import org.jetbrains.annotations.NotNull;

public class RegisterMojnagUUIDCoammnd implements CommandExecutor {

    @Override
    public boolean onCommand(@NotNull CommandSender sender, @NotNull Command command, @NotNull String label, @NotNull String @NotNull [] args) {
        if (args.length != 1) { return false; }
        String tmpLinkToken = args[0];
        if (sender instanceof Player player) {
            PlayerService.resolveTmpLinkToken(player.getUniqueId(), tmpLinkToken);
            PlayerService.sendPlayerActivityUpdate(player.getUniqueId(), PlayerService.PLAYER_ACTIVITY_STATE.ONLINE);
            return true;
        }
        return false;
    }
}
