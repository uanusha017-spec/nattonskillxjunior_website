import { useState } from 'react';
import {
  Building2,
  Calendar,
  CreditCard,
  Database,
  Download,
  RefreshCw,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  exportRowsToCsv,
  exportRowsToExcel,
  seedBaselineCatalogToFirestore,
} from '../../services/firestoreService.ts';
import type {
  Admission,
  Appointment,
  Course,
  Enquiry,
  Enrollment,
  JuniorEvent,
  PaymentRecord,
  SchoolPartnership,
} from '../../types/platform.ts';

interface Props {
  admissions: Admission[];
  enrollments: Enrollment[];
  payments: PaymentRecord[];
  appointments: Appointment[];
  enquiries: Enquiry[];
  courses: Course[];
  events: JuniorEvent[];
  partnerships: SchoolPartnership[];
  firebaseLinked: boolean;
  onConnectGoogle: () => Promise<void>;
  onSynced: () => Promise<void>;
}

const PIPELINE_COLORS = ['#35C5E6', '#086A9D', '#A4CF39', '#F5CB36', '#F47B20', '#10B981', '#F15B40'];

export function AdminAnalyticsPanel({
  admissions,
  enrollments,
  payments,
  appointments,
  enquiries,
  courses,
  events,
  partnerships,
  firebaseLinked,
  onConnectGoogle,
  onSynced,
}: Props) {
  const [seeding, setSeeding] = useState(false);
  const [seedNote, setSeedNote] = useState('');
  const [needsGoogleSync, setNeedsGoogleSync] = useState(false);

  const paidRevenue = payments
    .filter((p) => p.status === 'Paid' || p.status === 'Offline Approved')
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  const onlineAdmissions = admissions.filter((a) => a.mode === 'Online').length;
  const offlineAdmissions = admissions.filter((a) => a.mode === 'Offline').length;
  const totalMode = Math.max(onlineAdmissions + offlineAdmissions, 1);

  const pipelineStages = ['New', 'Contacted', 'Interested', 'Demo Booked', 'Follow-up', 'Enrolled', 'Closed'];
  const stageCounts = pipelineStages.map((st) => ({
    stage: st,
    count: enquiries.filter((e) => e.pipelineStage === st).length,
  }));
  const maxStageCount = Math.max(...stageCounts.map((s) => s.count), 1);

  const handleSeed = async () => {
    setSeeding(true);
    setSeedNote('');
    setNeedsGoogleSync(false);
    try {
      await seedBaselineCatalogToFirestore();
      await onSynced();
      setSeedNote('Baseline courses, batches, events, blogs, FAQs, pricing, and slot configuration synced across all devices.');
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      if (raw.includes('Unauthorized') || raw.includes('Forbidden') || raw.includes('Missing or insufficient permissions')) {
        if (!firebaseLinked) setNeedsGoogleSync(true);
        setSeedNote('Sign in as an authorized administrator to sync the baseline catalog.');
      } else {
        setSeedNote(raw || 'Unable to sync catalog.');
      }
    } finally {
      setSeeding(false);
    }
  };

  const kpis = [
    {
      label: 'Total Admissions',
      value: admissions.length,
      sub: `${enrollments.length} active enrollments`,
      topBorder: 'border-t-[#35C5E6]',
      bgTint: 'bg-gradient-to-br from-white to-[#ECFEFF]',
      iconBg: 'bg-[#35C5E6]/20 text-[#086A9D]',
      subColor: 'text-[#086A9D]',
      Icon: UserCheck,
    },
    {
      label: 'Verified Revenue (INR)',
      value: `₹${paidRevenue.toLocaleString('en-IN')}`,
      sub: `${payments.length} payment records`,
      topBorder: 'border-t-[#F47B20]',
      bgTint: 'bg-gradient-to-br from-white to-[#FFF7ED]',
      iconBg: 'bg-[#F47B20]/20 text-[#C2410C]',
      subColor: 'text-[#C2410C]',
      Icon: CreditCard,
    },
    {
      label: 'Lead Enquiries & Bookings',
      value: enquiries.length + appointments.length,
      sub: `${appointments.length} slot appointments`,
      topBorder: 'border-t-[#A4CF39]',
      bgTint: 'bg-gradient-to-br from-white to-[#F7FEE7]',
      iconBg: 'bg-[#A4CF39]/25 text-[#3F6212]',
      subColor: 'text-[#4D7C0F]',
      Icon: Users,
    },
    {
      label: 'Catalog & School Requests',
      value: courses.length,
      sub: `${events.length} events · ${partnerships.length} school requests`,
      topBorder: 'border-t-[#F5CB36]',
      bgTint: 'bg-gradient-to-br from-white to-[#FEFCE8]',
      iconBg: 'bg-[#F5CB36]/30 text-[#B45309]',
      subColor: 'text-[#B45309]',
      Icon: Building2,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Colourful Brand Hero Header */}
      <div className="rounded-3xl bg-gradient-to-r from-[#101641] via-[#086A9D] to-[#F47B20] text-white p-5 sm:p-7 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#35C5E6]">
              <TrendingUp className="w-4 h-4" />
              <span>Command Center · Hubballi &amp; Bengaluru</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold font-['Fredoka',sans-serif] tracking-tight flex flex-wrap items-center gap-2">
              <span>
                natton<span className="text-[#35C5E6]">skillx</span><span className="text-[#F5CB36]">junior</span>
              </span>
              <span className="text-white/90 font-semibold">Analytics &amp; Overview</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-100/90 max-w-2xl">
              Live operational pulse across admissions, fee invoices, demo appointments, educator programs, and curriculum growth.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeed()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#101641] hover:bg-[#ECFEFF] text-xs font-bold shadow-sm disabled:opacity-60 transition-colors"
            >
              {seeding ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5 text-[#086A9D]" />}
              Sync Baseline Catalog to DB
            </button>
            <button
              type="button"
              onClick={() =>
                exportRowsToExcel(
                  'NATTON_SkillX_Junior_Admissions',
                  'Admissions',
                  admissions.map((a) => ({
                    ApplicationId: a.applicationId,
                    Student: a.studentName,
                    Class: a.studentClass,
                    Course: a.courseTitle,
                    Mode: a.mode,
                    Status: a.status,
                    Payment: a.paymentStatus,
                  })),
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export Excel
            </button>
            <button
              type="button"
              onClick={() =>
                exportRowsToCsv(
                  'NATTON_SkillX_Junior_Enquiries',
                  enquiries.map((e) => ({
                    Name: e.name,
                    Email: e.email,
                    Phone: e.phone,
                    Stage: e.pipelineStage,
                    Source: e.source,
                  })),
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export Leads CSV
            </button>
          </div>
        </div>
      </div>

      {seedNote && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
          <span>{seedNote}</span>
          {needsGoogleSync && !firebaseLinked && (
            <button
              type="button"
              onClick={() => void onConnectGoogle()}
              className="px-3 py-1.5 rounded-lg bg-[#086A9D] text-white font-semibold"
            >
              Connect Google Account
            </button>
          )}
        </div>
      )}

      {/* Multi-Color KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(({ label, value, sub, topBorder, bgTint, iconBg, subColor, Icon }) => (
          <div
            key={label}
            className={`rounded-2xl border border-slate-200/90 border-t-4 ${topBorder} ${bgTint} p-5 shadow-xs flex items-start justify-between gap-3`}
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-600 mb-1">{label}</div>
              <div className="text-2xl sm:text-3xl font-bold text-[#101641] tabular-nums truncate">{value}</div>
              <div className={`text-[11px] font-semibold mt-1.5 ${subColor}`}>{sub}</div>
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Vibrant Multi-Color Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-bold text-[#101641] text-sm flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#F47B20]" />
                Enquiry CRM Pipeline Distribution
              </h3>
              <p className="text-[11px] text-slate-500">Color-coded conversion stages from New Lead to Enrolled</p>
            </div>
            <span className="text-xs font-bold text-[#086A9D] tabular-nums">{enquiries.length} total leads</span>
          </div>
          <div className="overflow-x-auto">
            <svg viewBox="0 0 560 205" className="w-full min-w-[440px] h-48">
              {stageCounts.map((item, idx) => {
                const barW = 52;
                const x = 14 + idx * 78;
                const h = Math.max(10, Math.round((item.count / maxStageCount) * 126));
                const y = 156 - h;
                const fillColor = PIPELINE_COLORS[idx % PIPELINE_COLORS.length];
                return (
                  <g key={item.stage}>
                    <rect x={x} y={y} width={barW} height={h} rx={10} fill={fillColor} />
                    <text x={x + barW / 2} y={y - 7} textAnchor="middle" fontSize="11" fontWeight="700" fill="#101641">
                      {item.count}
                    </text>
                    <text x={x + barW / 2} y={180} textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">
                      {item.stage}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="lg:col-span-5 bg-gradient-to-br from-white via-[#F8FAFF] to-[#FFF7ED] rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col justify-between shadow-xs">
          <div>
            <h3 className="font-bold text-[#101641] text-sm flex items-center gap-2 mb-1">
              <Calendar className="w-4 h-4 text-[#35C5E6]" />
              Online vs Offline Admissions Split
            </h3>
            <p className="text-[11px] text-slate-500 mb-4">Weekday online sessions vs Weekend Bengaluru &amp; Hubballi campus cohorts</p>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <svg viewBox="0 0 120 120" className="w-28 h-28 shrink-0">
              <circle cx="60" cy="60" r="44" fill="none" stroke="#F47B20" strokeWidth="16" opacity="0.25" />
              <circle
                cx="60"
                cy="60"
                r="44"
                fill="none"
                stroke="#35C5E6"
                strokeWidth="16"
                strokeDasharray={`${Math.round((onlineAdmissions / totalMode) * 276)} 276`}
                transform="rotate(-90 60 60)"
              />
              <circle
                cx="60"
                cy="60"
                r="44"
                fill="none"
                stroke="#F47B20"
                strokeWidth="16"
                strokeDasharray={`${Math.round((offlineAdmissions / totalMode) * 276)} 276`}
                strokeDashoffset={-Math.round((onlineAdmissions / totalMode) * 276)}
                transform="rotate(-90 60 60)"
              />
              <text x="60" y="65" textAnchor="middle" fontSize="16" fontWeight="700" fill="#101641">
                {admissions.length}
              </text>
            </svg>
            <div className="space-y-3 text-xs flex-1 min-w-[160px]">
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-cyan-100">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-sm bg-[#35C5E6] shrink-0" />
                  <span className="text-slate-700 font-medium">Online Weekday</span>
                </div>
                <strong className="tabular-nums text-[#086A9D] text-sm">{onlineAdmissions}</strong>
              </div>
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-orange-100">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-sm bg-[#F47B20] shrink-0" />
                  <span className="text-slate-700 font-medium">Offline Campus</span>
                </div>
                <strong className="tabular-nums text-[#C2410C] text-sm">{offlineAdmissions}</strong>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-4 mt-4 border-t border-slate-200/70 text-center text-[11px]">
            <div className="p-2 rounded-xl bg-white border border-slate-200/80">
              <div className="font-bold text-[#086A9D] tabular-nums">{events.length}</div>
              <div className="text-slate-500">Live Events</div>
            </div>
            <div className="p-2 rounded-xl bg-white border border-slate-200/80">
              <div className="font-bold text-[#F47B20] tabular-nums">{partnerships.length}</div>
              <div className="text-slate-500">School Leads</div>
            </div>
            <div className="p-2 rounded-xl bg-white border border-slate-200/80">
              <div className="font-bold text-[#4D7C0F] tabular-nums">{appointments.length}</div>
              <div className="text-slate-500">Demo Slots</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

