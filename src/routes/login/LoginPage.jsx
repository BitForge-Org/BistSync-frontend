import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Layers, Lock, Phone } from 'lucide-react';
import { getRoleHomePath, useAuth } from '../../contexts/AuthContext';
import { getTenantContext } from '../../utils/tenant';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import PageLoader from '../../components/ui/PageLoader';

const ROLE_ORIGINS = {
  SUPER_ADMIN: 'https://super-admin.tabcore.tech',
  OWNER: 'https://owner.tabcore.tech',
  MANAGER: 'https://manager.tabcore.tech',
  WAITER: 'https://waiter.tabcore.tech',
  KITCHEN: 'https://kitchen.tabcore.tech',
};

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
      const { mode } = getTenantContext();
      const targetOrigin = ROLE_ORIGINS[user.role];
      if (mode !== 'LOCAL_HUB' && targetOrigin && targetOrigin !== window.location.origin) {
        window.location.replace(`${targetOrigin}/`);
        return;
      }
      navigate(mode === 'LOCAL_HUB' ? getRoleHomePath(user.role) : '/', { replace: true });
    }
  }, [initializing, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedInUser = await login(phone.trim(), password);
      const { mode } = getTenantContext();
      const targetOrigin = ROLE_ORIGINS[loggedInUser.role];
      if (mode !== 'LOCAL_HUB' && targetOrigin && targetOrigin !== window.location.origin) {
        window.location.replace(`${targetOrigin}/`);
        return;
      }
      navigate(mode === 'LOCAL_HUB' ? getRoleHomePath(loggedInUser.role) : '/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  if (initializing) {
    return <PageLoader />;
  }

  if (user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] text-sm font-semibold text-slate-600">
        Redirecting to workspace...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-slate-100 to-slate-200 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white/95 p-6 sm:p-8 shadow-xl backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mb-5 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-teal-600 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>TabCore.Tech Home</span>
          </Link>
          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-700 border border-teal-100">
            Cloud &amp; Local POS
          </span>
        </div>

        <div className="mb-6 flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-sm">
            <Layers className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              TabCore<span className="text-teal-600">.Tech</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Staff, Manager &amp; Owner Sign In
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
      </div>
    </div>
  );
}
