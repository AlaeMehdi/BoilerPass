import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { isAdmin } from "@/server/admin-auth";
import { adminPassword } from "@/server/admin-session";
import { getDb } from "@/server/db";
import {
  getDashboardStats,
  listLeads,
  parseRange,
  rangeStart,
  type DashboardStats,
  type LeadRow,
  type Range,
} from "@/server/modules/analytics/analytics";
import { adminLogout } from "./actions";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Admin · BoilerPass",
  robots: { index: false, follow: false },
};

const RANGE_LABELS: Record<Range, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  all: "All time",
};
const LEADS_SHOWN = 200;

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <div className="min-h-full flex-1 bg-paper text-ink">
      <Suspense fallback={<p className="p-8 text-slate">Loading…</p>}>
        <Gate searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Gate({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  if (!(await isAdmin())) return <SignIn configured={!!adminPassword()} />;
  const range = parseRange((await searchParams).range);
  return <Dashboard range={range} />;
}

function SignIn({ configured }: { configured: boolean }) {
  return (
    <main className="mx-auto max-w-md px-5 py-16 sm:py-24">
      <h1 className="text-5xl font-extrabold text-navy">BoilerPass admin</h1>
      <p className="mt-3 text-slate">
        {configured
          ? "Sign in to see visits, quiz use and the launch list."
          : "Admin access isn’t set up yet. Add an ADMIN_PASSWORD of at least 12 characters to the environment variables, then redeploy."}
      </p>
      <LoginForm configured={configured} />
    </main>
  );
}

async function Dashboard({ range }: { range: Range }) {
  const since = rangeStart(range);
  let stats: DashboardStats;
  let leads: LeadRow[];
  try {
    const db = getDb();
    [stats, leads] = await Promise.all([
      getDashboardStats(db, since),
      listLeads(db, { since, limit: LEADS_SHOWN }),
    ]);
  } catch (e) {
    console.error("[admin] could not load dashboard", e);
    return (
      <>
        <AdminHeader range={range} />
        <main className="mx-auto max-w-6xl px-5 py-10">
          <p
            role="alert"
            className="rounded-sm border-2 border-bad bg-bad-tint p-5 font-bold text-bad"
          >
            The database can&rsquo;t be reached, so there is nothing to show. Check that a database
            is connected to this environment (DATABASE_URL) and redeploy.
          </p>
        </main>
      </>
    );
  }

  const deviceTotal = stats.devices.mobile + stats.devices.desktop;
  const mobileShare = deviceTotal ? Math.round((stats.devices.mobile / deviceTotal) * 100) : null;

  return (
    <>
      <AdminHeader range={range} />
      <main className="mx-auto max-w-6xl space-y-10 px-5 py-8 sm:py-10">
        <section aria-label="Key numbers" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Page views" value={fmt(stats.pageViews)}>
            {mobileShare === null ? "No visits recorded yet" : `${mobileShare}% on phones`}
          </Kpi>
          <Kpi
            label="Quizzes started / finished"
            value={`${fmt(stats.quizStarted)} / ${fmt(stats.quizCompleted)}`}
          >
            {stats.completionRate === null ? (
              "Nobody has started the quiz yet"
            ) : (
              <>
                {stats.completionRate}% finish it
                <br />
                Average score {stats.averageScore === null ? "–" : `${stats.averageScore}%`}
              </>
            )}
          </Kpi>
          <Kpi label="Launch list sign-ups" value={fmt(stats.waitlist.total)} accent>
            $29 plan: {stats.waitlist.$29}
            <br />
            $49 plan: {stats.waitlist.$49}
            <br />
            No plan picked: {stats.waitlist.none}
          </Kpi>
          <Kpi label="Clicks on an offer" value={fmt(stats.pricingClicks.total)}>
            $29 plan: {stats.pricingClicks.$29}
            <br />
            $49 plan: {stats.pricingClicks.$49}
          </Kpi>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
          <Panel title="Where visitors come from">
            {stats.sources.length === 0 ? (
              <Empty>
                No visits yet. Share links like{" "}
                <code>boilerpass.vercel.app/?utm_source=reddit</code> to see each channel here.
              </Empty>
            ) : (
              <SourcesTable sources={stats.sources} />
            )}
          </Panel>
          <Panel title="Phones and computers">
            {deviceTotal === 0 ? (
              <Empty>No visits yet.</Empty>
            ) : (
              <Devices mobile={stats.devices.mobile} desktop={stats.devices.desktop} />
            )}
          </Panel>
        </div>

        <Panel
          title="Launch list"
          action={
            <a
              href="/admin/export"
              download
              className="press rounded-sm bg-orange px-4 py-2.5 font-bold text-navy-deep hover:bg-orange-soft"
            >
              Export CSV
            </a>
          }
        >
          {leads.length === 0 ? (
            <Empty>No sign-ups in this period.</Empty>
          ) : (
            <LeadsTable leads={leads} />
          )}
          {leads.length === LEADS_SHOWN && (
            <p className="mt-3 text-sm text-slate">
              Showing the latest {LEADS_SHOWN}. The CSV export has everyone.
            </p>
          )}
        </Panel>

        <p className="text-sm text-slate">
          Counts come from BoilerPass&rsquo;s own anonymous statistics (no IP addresses, no
          cookies). Ad blockers and visitors without JavaScript don&rsquo;t send page views, so real
          traffic is a little higher. The CSV export always contains the whole list, whatever the
          period.
        </p>
      </main>
    </>
  );
}

function AdminHeader({ range }: { range: Range }) {
  return (
    <header className="bg-navy text-face">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
        <h1 className="font-display text-3xl font-extrabold">BoilerPass admin</h1>
        <nav aria-label="Period" className="flex flex-wrap gap-1">
          {(Object.keys(RANGE_LABELS) as Range[]).map((r) => (
            <Link
              key={r}
              href={`/admin?range=${r}`}
              aria-current={r === range ? "page" : undefined}
              className="rounded-sm px-3 py-1.5 font-bold text-face/75 hover:text-face aria-[current=page]:bg-orange aria-[current=page]:text-navy-deep"
            >
              {RANGE_LABELS[r]}
            </Link>
          ))}
        </nav>
        <form action={adminLogout} className="ml-auto">
          <button
            type="submit"
            className="font-bold text-face/75 underline-offset-4 hover:text-face hover:underline"
          >
            Sign out
          </button>
        </form>
      </div>
    </header>
  );
}

function Kpi({
  label,
  value,
  accent,
  children,
}: {
  label: string;
  value: string;
  accent?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`rounded-md border-2 bg-face p-5 ${accent ? "border-orange" : "border-rule"}`}>
      <h2 className="font-bold text-slate">{label}</h2>
      <p className="mt-1 font-display text-5xl leading-tight font-extrabold text-navy tabular-nums">
        {value}
      </p>
      <p className="mt-2 text-[0.95rem] leading-snug text-slate">{children}</p>
    </div>
  );
}

function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-md border-2 border-rule bg-face p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl font-extrabold text-navy">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-slate">{children}</p>;
}

function SourcesTable({ sources }: { sources: DashboardStats["sources"] }) {
  const max = Math.max(...sources.map((s) => s.pageViews), 1);
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b-2 border-rule text-slate">
            <th className="py-2 pr-4 font-bold">Source</th>
            <th className="py-2 pr-4 font-bold">Page views</th>
            <th className="py-2 pr-4 text-right font-bold">Sign-ups</th>
            <th className="py-2 text-right font-bold">Sign-up rate</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-rule">
          {sources.map((s) => (
            <tr key={s.source}>
              <td className="py-2.5 pr-4 font-bold">{s.source}</td>
              <td className="py-2.5 pr-4">
                <div className="flex items-center gap-3">
                  <span className="w-12 tabular-nums">{fmt(s.pageViews)}</span>
                  <span
                    aria-hidden
                    className="h-2.5 rounded-full bg-navy"
                    style={{
                      width: `${Math.max((s.pageViews / max) * 100, s.pageViews ? 3 : 0)}%`,
                      maxWidth: "12rem",
                    }}
                  />
                </div>
              </td>
              <td className="py-2.5 pr-4 text-right tabular-nums">{fmt(s.signups)}</td>
              <td className="py-2.5 text-right tabular-nums">
                {s.pageViews ? `${((s.signups / s.pageViews) * 100).toFixed(1)}%` : "–"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Devices({ mobile, desktop }: { mobile: number; desktop: number }) {
  const total = mobile + desktop;
  const mobilePct = Math.round((mobile / total) * 100);
  return (
    <div>
      <div className="flex h-5 overflow-hidden rounded-full bg-paper" aria-hidden>
        <span className="bg-orange" style={{ width: `${mobilePct}%` }} />
        <span className="flex-1 bg-navy" />
      </div>
      <dl className="mt-4 space-y-2">
        <div className="flex items-center justify-between gap-3">
          <dt className="flex items-center gap-2 font-bold">
            <span aria-hidden className="h-3 w-3 rounded-full bg-orange" /> Phones and tablets
          </dt>
          <dd className="tabular-nums">
            {fmt(mobile)} ({mobilePct}%)
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="flex items-center gap-2 font-bold">
            <span aria-hidden className="h-3 w-3 rounded-full bg-navy" /> Computers
          </dt>
          <dd className="tabular-nums">
            {fmt(desktop)} ({100 - mobilePct}%)
          </dd>
        </div>
      </dl>
    </div>
  );
}

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/New_York",
});

function LeadsTable({ leads }: { leads: LeadRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b-2 border-rule text-slate">
            <th className="py-2 pr-4 font-bold">Signed up (New York time)</th>
            <th className="py-2 pr-4 font-bold">Email</th>
            <th className="py-2 pr-4 font-bold">Plan</th>
            <th className="py-2 pr-4 font-bold">Source</th>
            <th className="py-2 font-bold">Took the quiz</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-rule">
          {leads.map((l) => (
            <tr key={l.email} className={l.unsubscribedAt ? "text-slate line-through" : undefined}>
              <td className="py-2.5 pr-4 whitespace-nowrap tabular-nums">
                {dateFormat.format(l.createdAt)}
              </td>
              <td className="py-2.5 pr-4 font-bold break-all">{l.email}</td>
              <td className="py-2.5 pr-4">{l.plan === "none" ? "–" : l.plan}</td>
              <td className="py-2.5 pr-4">{l.source}</td>
              <td className="py-2.5">{l.tookQuiz ? "Yes" : "No"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function fmt(n: number) {
  return n.toLocaleString("en-US");
}
