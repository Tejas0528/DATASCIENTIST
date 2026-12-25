import React, { useState } from "react";
import { Briefcase, Building2, CheckCircle2, Mail, User } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { extractErrorMessage } from "../services/api";
import { formatDate } from "../utils/formatters";
import Button from "../components/common/Button";
import ErrorMessage from "../components/common/ErrorMessage";
import Input from "../components/common/Input";

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || "",
    company: user?.company || "",
    role: user?.role || "Business Analyst",
  });
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setSaved(false);
    setError("");
    try {
      await updateProfile({
        name: form.name.trim(),
        company: form.company.trim(),
        role: form.role.trim(),
      });
      setSaved(true);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update profile."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className="glass-card h-fit p-6 text-center">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-2xl gradient-primary text-2xl font-extrabold text-white shadow-lg">
          {(user?.name || "U").charAt(0).toUpperCase()}
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">{user?.name}</h2>
        <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
          {user?.role || "Business Analyst"}
        </p>
        <p className="mt-1 text-xs text-slate-500">{user?.email}</p>
        <div className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800">
          Member since {formatDate(user?.created_at)}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="glass-card space-y-5 p-6">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Account Details
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Update your workspace display name, organization, and analytical role.
          </p>
        </div>

        {error && <ErrorMessage message={error} />}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Full Name"
            icon={User}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <Input
            label="Email Address"
            icon={Mail}
            value={user?.email || ""}
            disabled
            className="opacity-70"
          />
          <Input
            label="Company"
            icon={Building2}
            value={form.company}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
          />
          <Input
            label="Role"
            icon={Briefcase}
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
          />
        </div>

        <div className="flex items-center gap-3 pt-2">
          <Button type="submit" loading={busy}>
            Save Profile
          </Button>
          {saved && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={15} /> Profile updated
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
