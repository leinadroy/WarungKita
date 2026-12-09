import { useState } from "react";
import { UserPlus, Mail, Lock, User } from "lucide-react";
import { useAuth } from "../lib/auth.jsx";
import { AuthShell, ErrorText, Field, FooterLink, SubmitButton } from "../components/AuthShell.jsx";
import { useAllowRegister } from "./Login.jsx";

export default function Register() {
  const { register } = useAuth();
  const allowRegister = useAllowRegister();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(email, password, fullName);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      backTo="/login"
      icon={UserPlus}
      title="Create an account"
      subtitle="Sign up to get started"
      footer={
        <>
          Already have an account? <FooterLink to="/login">Log in</FooterLink>
        </>
      }
    >
      {!allowRegister ? (
        <p className="text-sm text-neutral-600 text-center">
          Pendaftaran ditutup oleh admin. Minta admin untuk membuatkan akun Anda.
        </p>
      ) : (
      <form onSubmit={onSubmit} className="space-y-4">
        <ErrorText>{error}</ErrorText>
        <Field
          id="name"
          label="Full name"
          icon={User}
          placeholder="Nama Anda"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />
        <Field
          id="email"
          label="Email"
          icon={Mail}
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="username"
        />
        <Field
          id="password"
          label="Password"
          icon={Lock}
          type="password"
          placeholder="Minimal 8 karakter"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
        />
        <SubmitButton loading={loading}>{loading ? "Creating..." : "Create account"}</SubmitButton>
      </form>
      )}
    </AuthShell>
  );
}
