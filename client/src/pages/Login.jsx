import { useEffect, useState } from "react";
import { LogIn, Mail, Lock } from "lucide-react";
import { useAuth } from "../lib/auth.jsx";
import { api } from "../lib/api";
import { AuthShell, ErrorText, Field, FooterLink, SubmitButton } from "../components/AuthShell.jsx";

// Ditanyakan ke server; versi lama tanpa endpoint ini dianggap pendaftaran terbuka
export function useAllowRegister() {
  const [allow, setAllow] = useState(true);
  useEffect(() => {
    api
      .authConfig()
      .then((c) => setAllow(c.allow_register !== false))
      .catch(() => {});
  }, []);
  return allow;
}

export default function Login() {
  const { login } = useAuth();
  const allowRegister = useAllowRegister();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      icon={LogIn}
      title="Welcome back"
      subtitle="Log in to your account"
      footer={
        allowRegister ? (
          <>
            Don't have an account? <FooterLink to="/register">Create one</FooterLink>
          </>
        ) : (
          "Belum punya akun? Minta admin untuk membuatkan."
        )
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <ErrorText>{error}</ErrorText>
        <Field
          id="email"
          label="Email"
          icon={Mail}
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoFocus
          autoComplete="username"
        />
        <Field
          id="password"
          label="Password"
          icon={Lock}
          type="password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
        />
        <SubmitButton loading={loading}>{loading ? "Logging in..." : "Log in"}</SubmitButton>
      </form>
    </AuthShell>
  );
}
