import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BarChart3, Lock, Mail } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { extractErrorMessage } from "../services/api";
import { isValidEmail } from "../utils/validators";
import Button from "../components/common/Button";
import ErrorMessage from "../components/common/ErrorMessage";
import Input from "../components/common/Input";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!isValidEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Password is required.");
      return;
    }
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate("/dashboard");
    } catch (err) {
      setError(extractErrorMessage(err, "Invalid email or password."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-[#F8FAFC] px-4 py-10 dark:bg-slate-950">
      <div className="glass-card w-full max-w-md p-8">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl gradient-primary text-white">
            <BarChart3 size={20} />
          </div>
          <span className="text-lg font-extrabold">
            LiveBoard <span className="text-indigo-600 dark:text-indigo-400">AI</span>
          </span>
        </Link>

        <h1 className="mt-7 text-2xl font-extrabold text-slate-900 dark:text-white">
          Welcome back
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Sign in to access your dashboards, forecasts, and AI assistant.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && <ErrorMessage title="Sign in failed" message={error} />}

          <Input
            label="Email address"
            type="email"
            autocomplete="email"
            icon={Mail}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            required
          />

          <Input
            label="Password"
            type="password"
            autocomplete="current-password"
            icon={Lock}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />

          <Button type="submit" loading={busy} className="w-full" size="lg">
            Sign in
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          New to LiveBoard AI?{" "}
          <Link to="/register" className="font-bold text-indigo-600 hover:underline dark:text-indigo-400">
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}
