package de.biller.mcMatchMakingPlugin.models;

import java.util.ArrayList;

public class GameModel {
    public enum GAME_STATE {
        created,
        started,
        finished
    }

    public static class RoundModel {
        Integer roundNumber;
        Integer roundWinnderId;

        public RoundModel(Integer roundNumber, Integer roundWinnderId) {
            this.roundNumber = roundNumber;
            this.roundWinnderId = roundWinnderId;
        }

        public Integer getRoundNumber() {
            return roundNumber;
        }

        public void setRoundNumber(Integer roundNumber) {
            this.roundNumber = roundNumber;
        }

        public Integer getRoundWinnderId() {
            return roundWinnderId;
        }

        public void setRoundWinnderId(Integer roundWinnderId) {
            this.roundWinnderId = roundWinnderId;
        }
    }

    // Server Fileds
    String id;
    Integer player1Id;
    Integer player2Id;
    GAME_STATE state;
    String created_at;

    // Extra Fields
    Integer winnerId = null;
    ArrayList<RoundModel> rounds = new ArrayList<>();

    public String  getId() {
        return id;
    }

    public Integer getPlayer1Id() {
        return player1Id;
    }

    public Integer getPlayer2Id() {
        return player2Id;
    }

    public GAME_STATE getState() {
        return state;
    }

    public String getCreated_at() {
        return created_at;
    }

    public Integer getWinnerId() {
        return winnerId;
    }

    public void setWinnerId(Integer winnerId) {
        this.winnerId = winnerId;
    }

    public ArrayList<RoundModel> getRounds() {
        return rounds;
    }

    public void setRounds(ArrayList<RoundModel> rounds) {
        this.rounds = rounds;
    }
}
