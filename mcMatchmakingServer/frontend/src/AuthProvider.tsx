import { createContext, useEffect, useState, useContext } from "react";
import type { PlayerEntity } from "./modles/Player";
import { PlayerService } from "./services/PlayerService";

interface AuthContextType {
  player: PlayerEntity | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  signUp: (username: string, password: string) => Promise<void>;
  reloadPlayer: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export default function AuthProvier({ children }) {
  const [player, setPlayer] = useState<PlayerEntity | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    checkAuth();
  }, []);

  async function reloadPlayer() {
    await checkAuth();
  }

  async function checkAuth() {
    try {
      const resp = await fetch("/api/frontend/me", { credentials: "include" });
      if (resp.ok) {
        const data = await resp.json();
        if (!data.id) console.log("checkAuth");
        const player = await PlayerService.getPlayerForId(data.id, true);
        setPlayer(player);
      } else {
        setPlayer(null);
      }
    } catch (err) {
      setPlayer(null);
    } finally {
      setLoading(false);
    }
  }

  async function login(username: string, password: string) {
    const resp = await fetch("/api/frontend/login", {
      body: JSON.stringify({ username, password }),
      credentials: "include",
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    if (resp.ok) {
      const data = await resp.json();
      if (!data.id) console.log("login");
      const player = await PlayerService.getPlayerForId(data.id);
      setPlayer(player);
    } else {
      setPlayer(null);
    }
  }

  async function logout() {
    await fetch("/api/frontend/logout", {
      method: "POST",
      credentials: "include",
    });
    setPlayer(null);
  }

  async function signUp(username: string, password: string) {
    const resp = await fetch("/api/frontend/signUp", {
      body: JSON.stringify({ username, password }),
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    if (resp.ok) {
      await login(username, password);
    }
  }

  return (
    <>
      <AuthContext.Provider value={{ player, loading, login, logout, signUp, reloadPlayer }}>
        {children}
      </AuthContext.Provider>
    </>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
