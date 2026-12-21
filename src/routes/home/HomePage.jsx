import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  Layers,
  Package,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';

const WHATSAPP_URL =
  'https://wa.me/919421041540?text=Hi%20TabCore%2C%20I%20would%20like%20to%20know%20more%20about%20the%20POS';

const PORTAL_LINKS = [
  { label: 'Owner Portal', href: 'https://owner.tabcore.tech' },
  { label: 'Manager POS', href: 'https://manager.tabcore.tech' },
  { label: 'Waiter App', href: 'https://waiter.tabcore.tech' },
  { label: 'Kitchen KDS', href: 'https://kitchen.tabcore.tech' },
  { label: 'Super Admin', href: 'https://super-admin.tabcore.tech' },
];

const FEATURES = [
  {
    icon: WifiOff,
    title: 'Offline-First POS & Local Hub Sync',
    desc: 'Keep billing, KDS, and table orders running at full speed on your local LAN even when internet drops, with automatic cloud sync.',
    tone: 'text-teal-600 bg-teal-50 border-teal-100',
  },
  {
    icon: QrCode,
    title: 'Branded QR Table Ordering',
    desc: 'Guests scan yourcafe.tabcore.tech/t/... to browse, customize add-ons, and track live order status & GST bills from their phone.',
    tone: 'text-amber-600 bg-amber-50 border-amber-100',
  },
  {
    icon: ChefHat,
    title: 'Real-Time Kitchen Display (KDS)',
    desc: 'Unified, Veg/Non-Veg, or Category-Split kitchen lanes with live prep timers and direct-serve routing for cold drinks.',
    tone: 'text-indigo-600 bg-indigo-50 border-indigo-100',
  },
  {
    icon: Smartphone,
    title: 'Waiter Mobile & Floor Control',
    desc: 'Accept QR orders, manage zoned floor tables, merge/split/transfer bills, and serve ready items in one tap.',
    tone: 'text-emerald-600 bg-emerald-50 border-emerald-100',
  },
  {
    icon: Package,
    title: 'Inventory, Recipes & Expenses',
    desc: 'Auto-deduct raw ingredients per dish sold, log wastage, track supplier dues, and reconcile counter cash shifts.',
    tone: 'text-rose-600 bg-rose-50 border-rose-100',
  },
  {
    icon: BarChart3,
    title: 'Owner Analytics & Loss Prevention',
    desc: 'Live revenue KPIs, 4-digit PIN guards on cancellations/refunds, staff attendance, and immutable audit logs.',
    tone: 'text-slate-700 bg-slate-100 border-slate-200',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Set up your cafe & menu',
    desc: 'Add your zones, tables, menu variants, recipes, and staff roles in minutes from the Owner Portal.',
  },
  {
    step: '02',
    title: 'Print table QR codes',
    desc: 'Generate scannable table tents for yourcafe.tabcore.tech with optional geofence & UPI bill comments.',
  },
  {
    step: '03',
    title: 'Take orders online or offline',
    desc: 'Sync orders between guests, waiters, kitchen KDS, and thermal printers in real time.',
  },
];

const PLANS = [
  {
    name: 'Starter',
    badge: 'Local Hub',
    monthly: '₹999',
    yearly: '₹799',
    desc: 'For single-outlet cafes running on a local PC/LAN with offline reliability.',
    features: [
      'Offline-first Local Hub server',
      'QR Ordering & Waiter/Manager Desk',
      '58mm / 80mm Thermal & A4 Printing',
      'Automated Local Disk Backups',
    ],
    highlight: false,
  },
  {
    name: 'Pro',
    badge: 'Most Popular',
    monthly: '₹1,999',
    yearly: '₹1,599',
    desc: 'Cloud + Local Hybrid with real-time owner analytics, pool timers & inventory.',
    features: [
      'Everything in Starter',
      'Cloud Sync + Remote Owner Console',
      'Pool Timers, Prepaid Wallets & Loyalty',
      'Recipe Inventory & Staff Attendance',
    ],
    highlight: true,
  },
  {
    name: 'Enterprise',
    badge: 'Custom',
    monthly: 'Custom',
    yearly: 'Custom',
    desc: 'Tailored POS workflows, multi-outlet control, and dedicated onboarding.',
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
  const [portalOpen, setPortalOpen] = useState(false);
  const [billingCycle, setBillingCycle] = useState('monthly');
  const [demoOpen, setDemoOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submittingDemo, setSubmittingDemo] = useState(false);
  const [demoError, setDemoError] = useState('');
  const [trialResult, setTrialResult] = useState(null);
  const [form, setForm] = useState({
    cafeName: '',
    slug: '',
    city: '',
    address: '',
    ownerName: '',
    phone: '',
    email: '',
    password: '',
  });

  const handleOpenDemo = () => {
    setSubmitted(false);
    setTrialResult(null);
    setDemoError('');
    setDemoOpen(true);
  };

  const handleDemoSubmit = async (e) => {
    e.preventDefault();
    setDemoError('');
    setSubmittingDemo(true);
    try {
      const res = await axiosClient.post('/public/trial-signup', form);
      setTrialResult(res.data);
      setSubmitted(true);
    } catch (err) {
      setDemoError(err.response?.data?.error || 'Failed to create trial cafe. Please try again.');
    } finally {
      setSubmittingDemo(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-slate-900">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <a href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                TabCore<span className="text-teal-600">.Tech</span>
              </span>
              <p className="hidden text-[11px] font-medium text-slate-500 sm:block">
                Custom POS · Cloud &amp; Local
              </p>
            </div>
          </a>

          <nav className="hidden items-center gap-6 text-sm font-semibold text-slate-600 md:flex">
            <a href="#features" className="hover:text-teal-600 transition">Features</a>
            <a href="#how-it-works" className="hover:text-teal-600 transition">How It Works</a>
            <a href="#pricing" className="hover:text-teal-600 transition">Pricing</a>
            <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="hover:text-teal-600 transition">Contact</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPortalOpen((prev) => !prev)}
              >
                Portal Login
                <ChevronDown className="h-3.5 w-3.5" />
              </Button>
              {portalOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg z-40">
                  {PORTAL_LINKS.map((p) => (
                    <a
                      key={p.href}
                      href={p.href}
                      className="block rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-teal-50 hover:text-teal-700 transition"
                    >
                      {p.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
            <a
              href="https://owner.tabcore.tech"
              className="text-xs font-bold text-teal-700 hover:underline px-2"
            >
              Sign In
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="border-b border-slate-200/80 bg-gradient-to-b from-white via-amber-50/20 to-[#F4F6F9]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-2">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1 text-xs font-bold text-amber-800">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              <span>Offline-First POS · Real-Time KDS · Branded QR</span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl leading-tight">
              Run Cafes, Restaurants &amp; Lounges{' '}
              <span className="text-teal-600">Faster</span>
            </h1>

            <p className="text-base text-slate-600 sm:text-lg leading-relaxed">
              <strong>TabCore.Tech</strong> combines offline-first POS, real-time kitchen screens, branded QR table ordering, and multi-outlet owner analytics—working seamlessly on Cloud and Local Hub.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button size="lg" onClick={handleOpenDemo}>
                Book a Free Demo
                <ArrowRight className="h-4 w-4" />
              </Button>
              <a href="#features">
                <Button variant="secondary" size="lg">
                  Explore Features
                </Button>
              </a>
            </div>
          </div>

          {/* Live Dashboard Mockup Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Live Floor Snapshot
                </p>
                <p className="text-sm font-extrabold text-slate-900">Cue &amp; Brew Cafe</p>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                ● Cloud + Hub Synced
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-slate-50 p-3.5 border border-slate-100">
                <p className="text-xs text-slate-500">Today&apos;s Revenue</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">₹24,850</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3.5 border border-slate-100">
                <p className="text-xs text-slate-500">Active Tables</p>
                <p className="text-2xl font-extrabold text-teal-600 mt-1">9 / 12</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3.5 border border-slate-100">
                <p className="text-xs text-slate-500">Kitchen Queue</p>
                <p className="text-xl font-extrabold text-amber-600 mt-1">4 Preparing</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3.5 border border-slate-100">
                <p className="text-xs text-slate-500">Payment Split</p>
                <p className="text-sm font-bold text-slate-800 mt-1.5">64% UPI · 36% Cash</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Everything Your Floor Needs
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Built for speed, reliability, and complete owner visibility.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:shadow-md space-y-3"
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

      {/* How It Works */}
      <section id="how-it-works" className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Go Live in 3 Simple Steps
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.step} className="rounded-2xl border border-slate-200 bg-[#F4F6F9] p-6 space-y-2.5">
                <span className="inline-block rounded-lg bg-teal-600 px-2.5 py-1 text-xs font-extrabold text-white">
                  Step {s.step}
                </span>
                <h3 className="text-lg font-bold text-slate-900">{s.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-8 text-center space-y-3">
          <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Affordable Plans for Every Stage
          </h2>
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`rounded-lg px-4 py-1.5 transition ${
                billingCycle === 'monthly' ? 'bg-teal-600 text-white' : 'text-slate-600'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('yearly')}
              className={`rounded-lg px-4 py-1.5 transition ${
                billingCycle === 'yearly' ? 'bg-teal-600 text-white' : 'text-slate-600'
              }`}
            >
              Yearly (Save 20%)
            </button>
          </div>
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
                      plan.highlight ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {plan.badge}
                  </span>
                </div>
                <div className="text-2xl font-extrabold text-slate-900">
                  {billingCycle === 'monthly' ? plan.monthly : plan.yearly}
                  {plan.monthly !== 'Custom' && (
                    <span className="text-xs font-medium text-slate-500"> / mo</span>
                  )}
                </div>
                <p className="text-sm text-slate-600">{plan.desc}</p>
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
                Book a Demo
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-10">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:grid-cols-3 sm:px-6 text-xs text-slate-600">
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900">
              <ShieldCheck className="h-4 w-4 text-teal-600" />
              <span>TabCore.Tech</span>
            </div>
            <p>Custom POS software for cafes, pool lounges &amp; restaurants—Cloud &amp; Local.</p>
            <p className="text-slate-400">© {new Date().getFullYear()} TabCore.Tech</p>
          </div>

          <div className="space-y-2">
            <p className="font-bold uppercase tracking-wider text-slate-500">Portal Logins</p>
            <div className="flex flex-col gap-1.5">
              {PORTAL_LINKS.map((p) => (
                <a key={p.href} href={p.href} className="hover:text-teal-600 transition">
                  {p.label}
                </a>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-bold uppercase tracking-wider text-slate-500">Company &amp; Contact</p>
            <div className="flex flex-col gap-1.5">
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-teal-700 hover:underline"
              >
                +91 94210 41540 (WhatsApp only)
              </a>
              <a href="/privacy" className="hover:text-teal-600 transition">Privacy Policy</a>
              <a href="/terms" className="hover:text-teal-600 transition">Terms of Service</a>
            </div>
          </div>
        </div>
      </footer>

      {/* 7-Day Free Trial Signup Modal */}
      <Modal
        open={demoOpen}
        onClose={() => setDemoOpen(false)}
        title="Start Your 7-Day Free Trial Cafe"
        maxWidth="max-w-xl"
      >
        {submitted && trialResult ? (
          <div className="space-y-4 py-2">
            <div className="text-center space-y-2">
              <CheckCircle2 className="mx-auto h-10 w-10 text-teal-600" />
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {trialResult.cafe?.name} is Live!
              </h3>
              <p className="text-xs text-slate-500">
                7-day trial active · Subdomain:{' '}
                <span className="font-mono font-bold text-teal-600">
                  https://{trialResult.cafe?.slug}.tabcore.tech
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1.5">
              <p className="font-bold text-slate-800">
                Owner Login: <span className="font-mono">{trialResult.ownerLogin?.phone}</span> (your chosen password)
              </p>
              <p className="font-semibold text-slate-600 pt-1">
                Generated Staff Logins (password: <span className="font-mono">trial123</span>):
              </p>
              <div className="max-h-36 overflow-y-auto space-y-1">
                {(trialResult.staffLogins || []).map((s) => (
                  <div key={s.loginId} className="flex justify-between font-mono text-[11px]">
                    <span>{s.name} ({s.role})</span>
                    <span className="font-bold">{s.loginId}</span>
                  </div>
                ))}
              </div>
            </div>

            <Button onClick={() => setDemoOpen(false)} className="w-full">
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleDemoSubmit} className="space-y-3">
            <div className="rounded-xl bg-teal-50 border border-teal-100 px-3 py-2 text-xs text-teal-800">
              Includes <strong>1 Owner, 1 Manager, 5 Waiters &amp; 2 Kitchen KDS</strong> accounts for 7 days.
            </div>
            {demoError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                {demoError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Cafe Name *"
                required
                placeholder="e.g. Cue & Brew Cafe"
                value={form.cafeName}
                onChange={(e) => setForm((f) => ({ ...f, cafeName: e.target.value }))}
              />
              <div>
                <Input
                  label="Subdomain Slug *"
                  required
                  placeholder="e.g. cueandbrew"
                  value={form.slug}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-'),
                    }))
                  }
                />
                <p className="mt-0.5 text-[10px] font-mono text-teal-600">
                  https://{form.slug || 'yourcafe'}.tabcore.tech
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Owner Name *"
                required
                placeholder="e.g. Rahul Sharma"
                value={form.ownerName}
                onChange={(e) => setForm((f) => ({ ...f, ownerName: e.target.value }))}
              />
              <Input
                label="Phone Number *"
                type="tel"
                required
                placeholder="e.g. 9876543210"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Email"
                type="email"
                placeholder="owner@cafe.in"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
              <Input
                label="Password *"
                type="password"
                minLength={6}
                required
                placeholder="Min 6 characters"
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="City"
                placeholder="e.g. Pune"
                value={form.city}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
              />
              <Input
                label="Address"
                placeholder="Street / Area"
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setDemoOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submittingDemo}>
                {submittingDemo ? 'Creating Trial...' : 'Create 7-Day Trial Cafe'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
