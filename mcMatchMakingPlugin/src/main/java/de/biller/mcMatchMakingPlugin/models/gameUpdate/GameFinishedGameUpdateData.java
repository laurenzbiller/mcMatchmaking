package de.biller.mcMatchMakingPlugin.models.gameUpdate;

import com.fasterxml.jackson.core.JsonProcessingException;

public class GameFinishedGameUpdateData implements GameUpdateData{
    Integer winnerId;

    public GameFinishedGameUpdateData(Integer winnerId) {
        this.winnerId = winnerId;
    }

    public Integer getWinnerId() {
        return winnerId;
    }
}
