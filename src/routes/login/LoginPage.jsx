import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Coffee, Eye, EyeOff, Lock, Phone } from 'lucide-react';
import { getRoleHomePath, useAuth } from '../../contexts/AuthContext';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

const DEMO_PRESETS = [
  { label: 'Owner', phone: '9999999999', hint: 'Cafe Config & Menu' },
  { label: 'Manager', phone: '6666666666', hint: 'Floor, Merge & Takeaway' },
  { label: 'Waiter', phone: '8888888888', hint: 'Table Service & Orders' },
  { label: 'Kitchen', phone: '7777777777', hint: 'KDS Display' },
  { label: 'Super Admin', phone: '9000000000', hint: 'Platform Tenants' },
];

export default function LoginPage() {
  const { user, initializing, login } = useAuth();
  const navigate = useNavigate();

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!initializing && user) {
      navigate(getRoleHomePath(user.role), { replace: true });
    }
  }, [initializing, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedInUser = await login(phone.trim(), password);
      navigate(getRoleHomePath(loggedInUser.role), { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-slate-100 to-slate-200 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white/95 p-6 sm:p-8 shadow-xl backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mb-6 flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand/15 text-brand shadow-inner">
            <Coffee className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              Cafe &amp; Pool POS
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Staff, Manager &amp; Platform Sign In
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Input
              label="Phone Number"
              name="phone"
              type="tel"
              inputMode="numeric"
              placeholder="9999999999"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="pl-9"
              required
            />
            <Phone className="pointer-events-none absolute left-3 top-[35px] h-4 w-4 text-slate-400" />
          </div>

          <div className="relative">
            <Input
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pl-9 pr-10"
              required
            />
            <Lock className="pointer-events-none absolute left-3 top-[35px] h-4 w-4 text-slate-400" />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-[31px] rounded-md p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <Button type="submit" loading={submitting} className="w-full py-2.5" size="lg">
            Sign In
          </Button>
        </form>

        {import.meta.env.DEV && (
          <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Quick Demo Roles (pass: admin123)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DEMO_PRESETS.map((preset) => {
                const isSelected = phone === preset.phone;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setPhone(preset.phone);
                      setPassword('admin123');
                      setError('');
                    }}
                    className={`rounded-xl border px-2.5 py-2 text-left transition ${
                      isSelected
                        ? 'border-brand bg-brand/10 text-slate-900 dark:text-white'
                        : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="text-xs font-bold">{preset.label}</div>
                    <div className="text-[10px] font-mono text-slate-400">{preset.phone}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
