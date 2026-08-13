import { useState, type SubmitEvent } from "react";
import { useAuth } from "./AuthProvider";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [error, setError] = useState('');

  async function handleLogin() {
    if (username.trim() != "" && password.trim() != "") {
      try {
        await login(username.trim(), password.trim());
        navigate("/");
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Ein Fehler ist aufgetreten');
      }
    }
  }

  return <>
    <div className="h-screen flex items-center gap-7 flex-col">
      <div className="mt-24">
        <p className="font-bold mb-1">Login</p>
        <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="username" />
        <input type="password" onChange={(e) => setPassword(e.target.value)} placeholder="password" />
        {error && <p>{error}</p>}
        <a href="javascript:void(0)" onClick={handleLogin}>Login</a>
      </div>
    </div>
  </>
}
