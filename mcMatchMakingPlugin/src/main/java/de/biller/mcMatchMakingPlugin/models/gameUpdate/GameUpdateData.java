package de.biller.mcMatchMakingPlugin.models.gameUpdate;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

public interface GameUpdateData {
    ObjectMapper MAPPER = new ObjectMapper();

    static String toJsonString(GameUpdateData updateData) {
        try {
            if (updateData instanceof GameStartedGameUpdateData) {
                return "{}";
            } else {
                return MAPPER.writeValueAsString(updateData);
            }
        } catch (JsonProcessingException e) {
            // TODO Error Handling
            return "ERROR";
        }
    }
}
