package de.biller.mcMatchMakingPlugin.services;

import de.biller.mcMatchMakingPlugin.Main;
import de.biller.mcMatchMakingPlugin.http.HTTPHandler;
import de.biller.mcMatchMakingPlugin.models.GameModel;
import de.biller.mcMatchMakingPlugin.models.PlayerModel;

import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

public class PlayerService {
    private static final Map<UUID, PlayerModel> mojangUUIDServerIdMap = new HashMap<>();

    public enum PLAYER_ACTIVITY_STATE {
        OFFLINE,
        ONLINE
    }

    public static void sendPlayerActivityUpdate(UUID mojangUUID, PLAYER_ACTIVITY_STATE state) {
        if (mojangUUIDServerIdMap.containsKey(mojangUUID)) {
            HTTPHandler.sendPlayerActitivityUpdate(mojangUUIDServerIdMap.get(mojangUUID).getId(), state);
            Main.getPlugin(Main.class).getServer().getPlayer(mojangUUID).sendMessage("Hi, " + mojangUUIDServerIdMap.get(mojangUUID).getUsername());
        } else {
            PlayerModel playerModel = HTTPHandler.getPlayerFromMojangUUID(mojangUUID);
            if (playerModel == null) {
                Main.getPlugin(Main.class).getServer().getPlayer(mojangUUID).sendMessage("You are no registered User!");
            } else {
                mojangUUIDServerIdMap.put(mojangUUID, playerModel);
                Main.getPlugin(Main.class).getServer().getPlayer(mojangUUID).sendMessage("Hi, " + mojangUUIDServerIdMap.get(mojangUUID).getUsername());
            }
        }
    }

    public static void resolveTmpLinkToken(UUID mojangUUID, String tmpLinkToken) {
        HTTPHandler.resolveTmpLinkToken(mojangUUID, tmpLinkToken);
    }

    public static PlayerModel getPlayerModelForId(Integer playerId) {
        PlayerModel returnPlayerModel = null;
        for (PlayerModel playerModel : mojangUUIDServerIdMap.values()) {
            if (Objects.equals(playerModel.getId(), playerId)) {
                returnPlayerModel = playerModel;
            }
        };
        return returnPlayerModel;
    }

    public static UUID getMojangUUIDForId(Integer playerId) {
        UUID returnMojangUUID = null;
        for (Map.Entry<UUID, PlayerModel> entry : mojangUUIDServerIdMap.entrySet()) {
            if (Objects.equals(entry.getValue().getId(), playerId)) {
                returnMojangUUID = entry.getKey();
            }
        };
        return returnMojangUUID;
    }

    public static Integer getIdForMojangUUID(UUID mojangUUID) {
        return mojangUUIDServerIdMap.get(mojangUUID).getId();
    }
}
