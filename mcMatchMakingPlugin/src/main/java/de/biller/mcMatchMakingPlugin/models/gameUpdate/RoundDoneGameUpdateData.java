package de.biller.mcMatchMakingPlugin.models.gameUpdate;

import com.fasterxml.jackson.core.JsonProcessingException;

public class RoundDoneGameUpdateData implements GameUpdateData {
    Integer roundNumber;
    Integer roundWinnerId;

    public RoundDoneGameUpdateData(Integer roundNumber, Integer roundWinnerId) {
        this.roundNumber = roundNumber;
        this.roundWinnerId = roundWinnerId;
    }

    public Integer getRoundNumber() {
        return roundNumber;
    }

    public Integer getRoundWinnerId() {
        return roundWinnerId;
    }
}