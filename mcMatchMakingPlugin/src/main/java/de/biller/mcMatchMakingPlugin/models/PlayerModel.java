package de.biller.mcMatchMakingPlugin.models;

import java.util.UUID;

public class PlayerModel {
    Integer id;
    String username;
    Integer rating;
    UUID mojangUUID;
    String created_at;

    public Integer getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public Integer getRating() {
        return rating;
    }

    public UUID getMojangUUID() {
        return mojangUUID;
    }

    public String getCreated_at() {
        return created_at;
    }
}
