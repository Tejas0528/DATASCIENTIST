import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BarChart3, Building2, Lock, Mail, User } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { extractErrorMessage } from "../services/api";
import { isValidEmail, validatePassword } from "../utils/validators";
import Button from "../components/common/Button";
import ErrorMessage from "../components/common/ErrorMessage";
import Input from "../components/common/Input";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    company: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.name.trim().length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }
    if (!isValidEmail(form.email)) {
      setError("Please enter a valid email address.");
      return;
    }
    const pwErr = validatePassword(form.password);
    if (pwErr) {
      setError(pwErr);
      return;
    }

    setBusy(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        company: form.company.trim(),
      });
      navigate("/dashboard");
    } catch (err) {
      setError(extractErrorMessage(err, "Registration failed."));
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
          Create your workspace
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Start turning raw spreadsheets into intelligent business decisions.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && <ErrorMessage title="Registration failed" message={error} />}

          <Input
            label="Full name"
            autocomplete="name"
            icon={User}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Alex Morgan"
            required
          />

          <Input
            label="Work email"
            type="email"
            autocomplete="email"
            icon={Mail}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="alex@company.com"
            required
          />

          <Input
            label="Company (optional)"
            autocomplete="organization"
            icon={Building2}
            value={form.company}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
            placeholder="Acme Retail"
          />

          <Input
            label="Password"
            type="password"
            autocomplete="new-password"
            icon={Lock}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            hint="At least 8 characters with 1 letter and 1 number."
            placeholder="Create a strong password"
            required
          />

          <Button type="submit" loading={busy} className="w-full" size="lg">
            Create account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          Already have an account?{" "}
          <Link to="/login" className="font-bold text-indigo-600 hover:underline dark:text-indigo-400">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
