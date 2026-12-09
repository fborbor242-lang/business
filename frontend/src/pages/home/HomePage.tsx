import { Link } from 'react-router-dom';
import { useMeta } from '../../lib/useMeta';
import {
  ShoppingCart, Package, Users, BarChart3, DollarSign,
  ClipboardList, RefreshCcw, Clock, ChevronRight, Phone,
  MapPin, CheckCircle,
} from 'lucide-react';

const FEATURES = [
  {
    icon: ShoppingCart,
    title: 'Point of Sale',
    desc: 'Fast retail and wholesale checkout for water (plastic/sack, cold/hot) and Kool-Aid products. Supports both Liberian Dollar and US Dollar in the same transaction.',
  },
  {
    icon: Package,
    title: 'Inventory Management',
    desc: 'Real-time stock levels with weighted average costing. Low-stock alerts, full movement ledger, and manual adjustment tools.',
  },
  {
    icon: ClipboardList,
    title: 'Kool-Aid Production',
    desc: 'Track raw carton purchases, run production batches that yield bottles and sachets simultaneously, and monitor finished goods inventory separately.',
  },
  {
    icon: Users,
    title: 'Customers & Credit',
    desc: 'Record credit sales, accept partial payments, view full customer statements, and track outstanding balances in LRD and USD.',
  },
  {
    icon: DollarSign,
    title: 'Dual-Currency Finance',
    desc: 'LRD and USD are always tracked separately. Exchange rates are recorded historically so reports stay accurate even after rate changes.',
  },
  {
    icon: BarChart3,
    title: 'Reports & Dashboard',
    desc: 'Sales, profit, inventory valuation, Kool-Aid performance, customer debts, and cashier reports — all built from live database data.',
  },
  {
    icon: RefreshCcw,
    title: 'Refunds & Approvals',
    desc: 'Cashiers request refunds; administrators review and approve them, with optional selective restocking of returned items.',
  },
  {
    icon: Clock,
    title: 'Cashier Shifts',
    desc: 'Open and close shifts with cash reconciliation. LRD and USD float tracked independently, with full discrepancy reporting.',
  },
];

const FAQS = [
  {
    q: 'What is Hamazalo Enterprise?',
    a: 'Hamazalo Enterprise is a web-based business management system built for a retail and wholesale beverage shop in Liberia. It covers point of sale, inventory, Kool-Aid production tracking, customer credit, supplier purchases, cashier shifts, and financial reporting.',
  },
  {
    q: 'Does it support two currencies at once?',
    a: 'Yes. The system tracks Liberian Dollars (LRD) and US Dollars (USD) independently throughout every module. They are never automatically mixed — conversions require an explicit exchange rate entry, and the rate history is preserved for accurate historical reports.',
  },
  {
    q: 'How does Kool-Aid production tracking work?',
    a: 'You record raw carton purchases from suppliers, then run a production batch that specifies how many bottles and sachets were produced. The system deducts raw stock and adds the finished products to inventory in one step.',
  },
  {
    q: 'Can cashiers use it without seeing financial data?',
    a: 'Yes. The system has two roles: Administrator and Cashier. Cashiers can access the POS, their own sales, refund requests, and shift management. Financial reports, inventory management, and user settings are restricted to administrators.',
  },
  {
    q: 'What happens when a cashier ends their shift?',
    a: 'The cashier counts their LRD and USD cash separately and submits the totals. The system compares those against expected amounts from recorded sales and flags any discrepancy.',
  },
  {
    q: 'Is the system online-only?',
    a: 'Yes, it is a fully online system. All data is stored in a central PostgreSQL database and accessed through a web browser — no local installation required.',
  },
  {
    q: 'Who built this system?',
    a: 'Hamazalo Enterprise was designed and built for Hamazalo Enterprise, a beverage retailer and wholesaler located at Neezoe Chinese Cold Storage Junction, Liberia.',
  },
];

export default function HomePage() {
  useMeta({
    title: 'Business Management System for Liberia',
    description:
      'Hamazalo Enterprise is an online business management system for retail and wholesale beverage shops in Liberia. POS, inventory, Kool-Aid production, dual LRD/USD currency, customer credit, and financial reports.',
    path: '/',
  });

  return (
    <div className="min-h-screen bg-white font-sans">
      {/* ── Nav ── */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-brand-500 flex items-center justify-center shadow">
              <span className="text-white text-sm font-bold">HE</span>
            </div>
            <span className="font-bold text-navy-900 text-lg leading-tight">
              Hamazalo<br className="hidden sm:block" />
              <span className="text-brand-500 text-sm font-medium"> Enterprise</span>
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-brand-600 transition-colors">Features</a>
            <a href="#faq" className="hover:text-brand-600 transition-colors">FAQ</a>
            <a href="#contact" className="hover:text-brand-600 transition-colors">Contact</a>
          </nav>
          <Link
            to="/login"
            className="btn-primary text-sm px-4 py-2 rounded-lg inline-flex items-center gap-1.5"
          >
            Sign In <ChevronRight size={15} />
          </Link>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="bg-gradient-to-br from-brand-900 via-navy-900 to-cyan-900 text-white py-24 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <span className="inline-block bg-cyan-500/20 text-cyan-300 text-xs font-semibold px-3 py-1 rounded-full mb-6 tracking-wide uppercase">
            Liberia · Retail &amp; Wholesale Beverages
          </span>
          <h1 className="text-4xl sm:text-5xl font-bold leading-tight mb-6">
            Business Management<br />
            Built for <span className="text-cyan-400">Hamazalo Enterprise</span>
          </h1>
          <p className="text-brand-200 text-lg sm:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            POS, inventory, Kool-Aid production tracking, customer credit, cashier shifts,
            and dual LRD/USD financial reporting — all in one online system.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-white font-semibold px-8 py-3 rounded-xl transition-colors shadow-lg"
            >
              Go to Dashboard <ChevronRight size={18} />
            </Link>
            <a
              href="#features"
              className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white font-medium px-8 py-3 rounded-xl transition-colors"
            >
              See Features
            </a>
          </div>
        </div>
      </section>

      {/* ── Stats strip ── */}
      <section className="bg-brand-50 border-y border-brand-100 py-10 px-4">
        <div className="max-w-5xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-6 text-center">
          {[
            { label: 'POS Modules', value: '3' },
            { label: 'Report Types', value: '7+' },
            { label: 'Currencies', value: 'LRD & USD' },
            { label: 'User Roles', value: '2' },
          ].map(({ label, value }) => (
            <div key={label}>
              <div className="text-3xl font-bold text-brand-700">{value}</div>
              <div className="text-sm text-slate-500 mt-1">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="py-24 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-navy-900 mb-3">Everything in one place</h2>
            <p className="text-slate-500 text-lg max-w-xl mx-auto">
              Every module is connected — a sale updates inventory, a purchase updates supplier balance,
              a production batch moves raw stock to finished goods.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-xl border-2 border-cyan-100 bg-white p-5 hover:border-cyan-400 hover:shadow-md transition-all"
              >
                <div className="w-10 h-10 bg-brand-50 rounded-lg flex items-center justify-center mb-4">
                  <Icon size={20} className="text-brand-600" />
                </div>
                <h3 className="font-semibold text-navy-900 mb-2">{title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" className="py-24 px-4 bg-slate-50">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-navy-900 mb-3">Frequently Asked Questions</h2>
            <p className="text-slate-500 text-lg">Common questions about Hamazalo Enterprise.</p>
          </div>

          {/* JSON-LD FAQPage schema rendered as a script tag via useEffect in useMeta,
              but we also output it inline here for static crawlers */}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'FAQPage',
                mainEntity: FAQS.map(({ q, a }) => ({
                  '@type': 'Question',
                  name: q,
                  acceptedAnswer: { '@type': 'Answer', text: a },
                })),
              }),
            }}
          />

          <div className="space-y-4">
            {FAQS.map(({ q, a }) => (
              <details
                key={q}
                className="group bg-white rounded-xl border-2 border-slate-200 open:border-cyan-400 transition-colors"
              >
                <summary className="flex items-center justify-between gap-4 px-6 py-4 cursor-pointer list-none font-medium text-navy-900 select-none">
                  {q}
                  <CheckCircle
                    size={18}
                    className="text-slate-300 group-open:text-cyan-500 shrink-0 transition-colors"
                  />
                </summary>
                <p className="px-6 pb-5 text-slate-600 text-sm leading-relaxed border-t border-slate-100 pt-4">
                  {a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Contact ── */}
      <section id="contact" className="py-20 px-4 bg-gradient-to-br from-brand-900 via-navy-900 to-cyan-900 text-white">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">Get in touch</h2>
          <p className="text-brand-200 mb-10 text-lg">
            Hamazalo Enterprise is a beverage retailer and wholesaler based in Liberia.
          </p>
          <div className="flex flex-col sm:flex-row gap-6 justify-center text-sm">
            <a
              href="tel:+231886369536"
              className="flex items-center gap-3 bg-white/10 hover:bg-white/20 px-6 py-4 rounded-xl transition-colors"
            >
              <Phone size={18} className="text-cyan-400" />
              <span>+231 886 369 536</span>
            </a>
            <div className="flex items-center gap-3 bg-white/10 px-6 py-4 rounded-xl">
              <MapPin size={18} className="text-cyan-400" />
              <span>Neezoe Chinese Cold Storage Junction, Liberia</span>
            </div>
          </div>
          <div className="mt-10">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-white font-semibold px-8 py-3 rounded-xl transition-colors shadow-lg"
            >
              Sign in to the system <ChevronRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-navy-900 text-slate-400 py-8 px-4 text-sm">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <span>© {new Date().getFullYear()} Hamazalo Enterprise · Liberia</span>
          <div className="flex gap-6">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
            <Link to="/login" className="hover:text-white transition-colors">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
