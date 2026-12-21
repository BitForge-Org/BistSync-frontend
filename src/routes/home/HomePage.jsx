import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChefHat,
  Clock,
  Cloud,
  HardDrive,
  Layers,
  Package,
  QrCode,
  ShieldCheck,
  Sparkles,
  Timer,
  Users,
} from 'lucide-react';
import { getRoleHomePath, useAuth } from '../../contexts/AuthContext';
import axiosClient from '../../api/axiosClient';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';

const MODULES = [
  {
    icon: QrCode,
    title: 'QR Table Ordering',
    desc: 'Guests scan, customize dishes, and track live order status & GST bills right from their phone.',
    tone: 'text-teal-600 bg-teal-50 border-teal-100',
  },
  {
    icon: Timer,
    title: 'Pool & Gaming Timers',
    desc: 'Manager-controlled prepaid wallets, postpaid stopwatches, overtime alerts, and unified food + pool billing.',
    tone: 'text-amber-600 bg-amber-50 border-amber-100',
  },
  {
    icon: ChefHat,
    title: '3-Mode Kitchen KDS',
    desc: 'Unified, Veg/Non-Veg, or Category-Split kitchen screens with direct-serve routing for cold drinks.',
    tone: 'text-indigo-600 bg-indigo-50 border-indigo-100',
  },
  {
    icon: Package,
    title: 'Recipe & Stock Control',
    desc: 'Auto-deduct raw ingredients per dish sold, track wastage, and auto-hide out-of-stock items.',
    tone: 'text-emerald-600 bg-emerald-50 border-emerald-100',
  },
  {
    icon: Clock,
    title: 'Attendance & Cash Shifts',
    desc: 'Staff clock-in/out tracking, shift reconciliation, petty cash, and owner red-flag audit feeds.',
    tone: 'text-rose-600 bg-rose-50 border-rose-100',
  },
  {
    icon: ShieldCheck,
    title: 'Multi-Tenant & Secure',
    desc: 'Role-based access, 4-digit PIN guards, IP whitelisting, and 58mm/80mm/A4 thermal printing.',
    tone: 'text-slate-700 bg-slate-100 border-slate-200',
  },
];

const PLANS = [
  {
    name: 'Starter Local',
    badge: 'Local Hub PC',
    desc: 'Ideal for single-outlet cafes & pool lounges running on a local PC/LAN with zero internet dependency.',
    features: [
      'Offline-first Local Hub server',
      'QR Ordering & Waiter/Manager Desk',
      '58mm / 80mm Thermal & A4 Printing',
      'Automated Local Disk Backups',
    ],
    highlight: false,
  },
  {
    name: 'Pro Cloud + Local',
    badge: 'Most Popular',
    desc: 'Best of both worlds: instant local speed on the floor with real-time cloud sync & remote owner dashboard.',
    features: [
      'Everything in Starter Local',
      'Cloud Sync + Remote Owner Console',
      'Pool Timers, Prepaid Wallets & Loyalty',
      'Recipe Inventory & Staff Attendance',
    ],
    highlight: true,
  },
  {
    name: 'Enterprise Custom',
    badge: 'Multi-Outlet',
    desc: 'Tailored POS workflows, custom integrations, and dedicated onboarding for chains & franchises.',
    features: [
      'Custom POS Modules & Branding',
      'Multi-Cafe Super Admin Control',
      'Dedicated Priority Support',
      'Custom Hardware & Printer Setup',
    ],
    highlight: false,
  },
];

export default function HomePage() {
  const { user } = useAuth();
  const [demoOpen, setDemoOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submittingDemo, setSubmittingDemo] = useState(false);
  const [demoError, setDemoError] = useState('');
  const [form, setForm] = useState({
    name: '',
    businessName: '',
    phone: '',
    deployment: 'Cloud + Local Hybrid',
  });

  const handleOpenDemo = () => {
    setSubmitted(false);
    setDemoError('');
    setDemoOpen(true);
  };

  const handleDemoSubmit = async (e) => {
    e.preventDefault();
    setDemoError('');
    setSubmittingDemo(true);
    try {
      await axiosClient.post('/public/demo-requests', form);
      setSubmitted(true);
    } catch (err) {
      setDemoError(err.response?.data?.error || 'Failed to submit demo request. Please try again.');
    } finally {
      setSubmittingDemo(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                TabCore<span className="text-teal-600">.Tech</span>
              </span>
              <p className="hidden text-[11px] font-medium text-slate-500 sm:block">
                Custom POS Software · Cloud &amp; Local
              </p>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-sm font-semibold text-slate-600 md:flex">
            <a href="#features" className="hover:text-teal-600 transition">Features</a>
            <a href="#hybrid" className="hover:text-teal-600 transition">Cloud &amp; Local</a>
            <a href="#plans" className="hover:text-teal-600 transition">Plans</a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link to={getRoleHomePath(user.role)}>
                <Button size="sm">
                  Go to Workspace
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <Link to="/login">
                <Button variant="secondary" size="sm">
                  Staff Login
                </Button>
              </Link>
            )}
            <Button size="sm" onClick={handleOpenDemo}>
              Get Free Demo
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-amber-50/30 to-[#F4F6F9]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-3xl text-center space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1 text-xs font-bold text-amber-800">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              <span>Affordable Custom POS · Works on Cloud &amp; Local</span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl leading-tight">
              Run Your Cafe, Pool Lounge &amp; Restaurant{' '}
              <span className="text-teal-600">Without Limits</span>
            </h1>

            <p className="text-base text-slate-600 sm:text-lg leading-relaxed">
              <strong>TabCore.Tech</strong> delivers custom-tailored POS software at an affordable price range—built to run seamlessly on the <strong>Cloud</strong>, on a <strong>Local Hub</strong>, or both together.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button size="lg" onClick={handleOpenDemo}>
                Register for a Free Demo
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Link to="/login">
                <Button variant="secondary" size="lg">
                  <Users className="h-4 w-4" />
                  Staff &amp; Owner Login
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Cloud & Local Hybrid Section */}
      <section id="hybrid" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600 border border-teal-100">
              <Cloud className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">Cloud Mode</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Access your live floor, revenue dashboard, staff attendance, and inventory from anywhere on mobile or laptop with zero local server maintenance.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-100">
              <HardDrive className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">Local Hub + Auto Sync</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Keep billing, KDS, and QR ordering running at lightning speed over your cafe Wi-Fi even if the internet drops—with automatic cloud sync &amp; local backups.
            </p>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Everything Your Floor Needs
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Modular, fast, and customizable for your exact workflow.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-md space-y-3"
              >
                <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${mod.tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">{mod.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{mod.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Plans Section */}
      <section id="plans" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Affordable Plans for Every Stage
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Transparent, custom-fit pricing. Contact us for a tailored quote and a free live demo.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl border bg-white p-6 flex flex-col justify-between space-y-6 ${
                plan.highlight
                  ? 'border-teal-500 ring-2 ring-teal-500/20 shadow-md'
                  : 'border-slate-200 shadow-xs'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-extrabold text-slate-900">{plan.name}</h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      plan.highlight
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {plan.badge}
                  </span>
                </div>
                <p className="text-sm text-slate-600">{plan.desc}</p>
                <div className="pt-2 text-sm font-bold text-teal-700">
                  Contact Us for Pricing
                </div>
                <ul className="space-y-2 pt-2">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-sm text-slate-700">
                      <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Button
                variant={plan.highlight ? 'primary' : 'secondary'}
                className="w-full"
                onClick={handleOpenDemo}
              >
                Get Free Demo
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        <p className="font-semibold text-slate-700">
          TabCore.Tech — Custom POS Software (Cloud &amp; Local)
        </p>
        <p className="mt-1">© {new Date().getFullYear()} TabCore.Tech. All rights reserved.</p>
      </footer>

      {/* Request a Free Demo Modal */}
      <Modal
        open={demoOpen}
        onClose={() => setDemoOpen(false)}
        title="Register for a Free TabCore.Tech Demo"
      >
        {submitted ? (
          <div className="space-y-4 py-3 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-teal-600" />
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Demo Request Received!
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Thank you, <strong>{form.name}</strong>. Our team will reach out on{' '}
              <strong>{form.phone}</strong> shortly to schedule your{' '}
              <strong>{form.deployment}</strong> walkthrough &amp; custom pricing.
            </p>
            <Button onClick={() => setDemoOpen(false)} className="w-full">
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleDemoSubmit} className="space-y-3.5">
            {demoError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                {demoError}
              </div>
            )}
            <Input
              label="Your Name *"
              required
              placeholder="e.g. Rahul Sharma"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <Input
              label="Cafe / Business Name *"
              required
              placeholder="e.g. Cue & Brew Cafe"
              value={form.businessName}
              onChange={(e) => setForm((f) => ({ ...f, businessName: e.target.value }))}
            />
            <Input
              label="Phone / WhatsApp Number *"
              type="tel"
              required
              placeholder="e.g. 9876543210"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Preferred Setup
              </label>
              <select
                value={form.deployment}
                onChange={(e) => setForm((f) => ({ ...f, deployment: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="Cloud + Local Hybrid">Cloud + Local Hybrid</option>
                <option value="Cloud Only">Cloud Only</option>
                <option value="Local Hub PC Only">Local Hub PC Only</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setDemoOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submittingDemo}>
                {submittingDemo ? 'Submitting...' : 'Request Free Demo'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
