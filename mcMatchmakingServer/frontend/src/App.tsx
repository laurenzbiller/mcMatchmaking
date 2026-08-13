import { useAuth } from "./AuthProvider";
import Dashboard from "./Dashboard";
import LoginSignup from "./LoginSignup";

export default function App() {
  const { player, loading } = useAuth();

  if (loading) return <p>Loading ...</p>;
  if (!player) return <LoginSignup />;

  return <Dashboard />;
}
