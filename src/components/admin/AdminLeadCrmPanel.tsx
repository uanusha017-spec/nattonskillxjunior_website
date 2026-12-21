import { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Edit3,
  LayoutGrid,
  List,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type { Enquiry, PipelineStage } from '../../types/platform.ts';

interface LeadFormInput {
  name: string;
  phone: string;
  email: string;
  studentClass: string;
  source: string;
  subject: string;
  message: string;
}

interface EditLeadInput {
  name: string;
  phone: string;
  email: string;
  studentClass: string;
  subject: string;
  message: string;
  followUpDate: string;
  internalNotes: string;
}

interface Props {
  enquiries: Enquiry[];
  globalSearch: string;
  isAdmin: boolean;
  onCreateLead: (data: LeadFormInput) => Promise<void>;
  onStageChange: (enq: Enquiry, nextStage: PipelineStage) => Promise<void>;
  onSaveEdit: (enq: Enquiry, updates: EditLeadInput) => Promise<void>;
  onDeleteLead: (enq: Enquiry) => Promise<void>;
}

const PIPELINE_STAGES: PipelineStage[] = [
  'New',
  'Contacted',
  'Interested',
  'Demo Booked',
  'Follow-up',
  'Enrolled',
  'Closed',
];

const STAGE_STYLES: Record<
  PipelineStage,
  { badge: string; border: string; accent: string; dot: string }
> = {
  New: {
    badge: 'bg-sky-100 text-sky-900 border-sky-200',
    border: 'border-l-[#35C5E6]',
    accent: '#35C5E6',
    dot: 'bg-[#35C5E6]',
  },
  Contacted: {
    badge: 'bg-indigo-100 text-indigo-900 border-indigo-200',
    border: 'border-l-indigo-500',
    accent: '#6366F1',
    dot: 'bg-indigo-500',
  },
  Interested: {
    badge: 'bg-amber-100 text-amber-900 border-amber-200',
    border: 'border-l-[#F5CB36]',
    accent: '#F5CB36',
    dot: 'bg-[#F5CB36]',
  },
  'Demo Booked': {
    badge: 'bg-orange-100 text-orange-900 border-orange-200',
    border: 'border-l-[#F47B20]',
    accent: '#F47B20',
    dot: 'bg-[#F47B20]',
  },
  'Follow-up': {
    badge: 'bg-purple-100 text-purple-900 border-purple-200',
    border: 'border-l-purple-500',
    accent: '#A855F7',
    dot: 'bg-purple-500',
  },
  Enrolled: {
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    border: 'border-l-emerald-500',
    accent: '#10B981',
    dot: 'bg-emerald-500',
  },
  Closed: {
    badge: 'bg-slate-200 text-slate-700 border-slate-300',
    border: 'border-l-slate-400',
    accent: '#94A3B8',
    dot: 'bg-slate-400',
  },
};

function getInitials(name: string): string {
  const parts = (name || 'L').trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'L';
}

function toWhatsAppHref(phone: string, leadName: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const text = encodeURIComponent(
    `Hello ${leadName}, thank you for contacting NATTON SkillX Junior! How can our academic team assist you today?`,
  );
  return `https://wa.me/${normalized}?text=${text}`;
}

export function AdminLeadCrmPanel({
  enquiries,
  globalSearch,
  isAdmin,
  onCreateLead,
  onStageChange,
  onSaveEdit,
  onDeleteLead,
}: Props) {
  const [stageFilter, setStageFilter] = useState<'All' | PipelineStage>('All');
  const [sourceFilter, setSourceFilter] = useState<string>('All');
  const [localSearch, setLocalSearch] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [showCreate, setShowCreate] = useState(false);

  const [createForm, setCreateForm] = useState<LeadFormInput>({
    name: '',
    phone: '',
    email: '',
    studentClass: 'Class 7',
    source: 'Phone Call / Direct',
    subject: 'Course Enquiry',
    message: '',
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditLeadInput>({
    name: '',
    phone: '',
    email: '',
    studentClass: '',
    subject: '',
    message: '',
    followUpDate: '',
    internalNotes: '',
  });

  const sources = useMemo(
    () => ['All', ...Array.from(new Set(enquiries.map((e) => e.source || 'Website').filter(Boolean)))],
    [enquiries],
  );

  const countsByStage = useMemo(() => {
    const map: Record<PipelineStage, number> = {
      New: 0,
      Contacted: 0,
      Interested: 0,
      'Demo Booked': 0,
      'Follow-up': 0,
      Enrolled: 0,
      Closed: 0,
    };
    for (const item of enquiries) {
      if (item.pipelineStage in map) {
        map[item.pipelineStage] += 1;
      }
    }
    return map;
  }, [enquiries]);

  const filtered = useMemo(() => {
    const q = `${globalSearch} ${localSearch}`.trim().toLowerCase();
    return enquiries.filter((item) => {
      if (stageFilter !== 'All' && item.pipelineStage !== stageFilter) return false;
      if (sourceFilter !== 'All' && (item.source || 'Website') !== sourceFilter) return false;
      if (!q) return true;
      const hay = `${item.name} ${item.email} ${item.phone} ${item.subject || ''} ${item.source} ${item.studentClass || ''} ${item.message} ${item.pipelineStage} ${item.internalNotes || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [enquiries, stageFilter, sourceFilter, globalSearch, localSearch]);

  const conversionRate = enquiries.length
    ? Math.round((countsByStage.Enrolled / enquiries.length) * 100)
    : 0;

  const todayIso = new Date().toISOString().slice(0, 10);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onCreateLead(createForm);
    setCreateForm({
      name: '',
      phone: '',
      email: '',
      studentClass: 'Class 7',
      source: 'Phone Call / Direct',
      subject: 'Course Enquiry',
      message: '',
    });
    setShowCreate(false);
  };

  return (
    <div className="space-y-5">
      {/* CRM Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between shadow-xs">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Total Incoming Leads</div>
            <div className="text-2xl font-bold text-[#101641] mt-1 tabular-nums">{enquiries.length}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#086A9D]/10 text-[#086A9D] flex items-center justify-center">
            <MessageSquare className="w-5 h-5" />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setStageFilter(stageFilter === 'New' ? 'All' : 'New')}
          className={`rounded-2xl bg-white border p-4 flex items-center justify-between text-left transition-all shadow-xs ${
            stageFilter === 'New' ? 'border-[#35C5E6] ring-2 ring-[#35C5E6]/25' : 'border-slate-200 hover:border-[#35C5E6]'
          }`}
        >
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-700">New / Needs Call</div>
            <div className="text-2xl font-bold text-[#101641] mt-1 tabular-nums">{countsByStage.New}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStageFilter(stageFilter === 'Demo Booked' ? 'All' : 'Demo Booked')}
          className={`rounded-2xl bg-white border p-4 flex items-center justify-between text-left transition-all shadow-xs ${
            stageFilter === 'Demo Booked'
              ? 'border-[#F47B20] ring-2 ring-[#F47B20]/25'
              : 'border-slate-200 hover:border-[#F47B20]'
          }`}
        >
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-orange-700">Demo Booked / Active</div>
            <div className="text-2xl font-bold text-[#101641] mt-1 tabular-nums">
              {countsByStage['Demo Booked'] + countsByStage.Interested + countsByStage['Follow-up']}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-orange-100 text-[#F47B20] flex items-center justify-center">
            <CalendarClock className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStageFilter(stageFilter === 'Enrolled' ? 'All' : 'Enrolled')}
          className={`rounded-2xl bg-white border p-4 flex items-center justify-between text-left transition-all shadow-xs ${
            stageFilter === 'Enrolled'
              ? 'border-emerald-500 ring-2 ring-emerald-500/20'
              : 'border-slate-200 hover:border-emerald-400'
          }`}
        >
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
              Enrolled ({conversionRate}%)
            </div>
            <div className="text-2xl font-bold text-[#101641] mt-1 tabular-nums">{countsByStage.Enrolled}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
        </button>
      </div>

      {/* Main CRM Control & Pipeline Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
        {/* Top Action & Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-[#101641] text-base sm:text-lg">
              Lead &amp; Enquiry CRM Pipeline ({filtered.length})
            </h2>
            <p className="text-xs text-slate-500">
              Instant view of website contact forms, teacher enquiries, and counsellor leads synced across all devices.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-[#F8FAFF] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  viewMode === 'cards' ? 'bg-[#101641] text-white' : 'text-slate-600'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  viewMode === 'table' ? 'bg-[#101641] text-white' : 'text-slate-600'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                Table
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowCreate((p) => !p)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#086A9D] hover:bg-[#101641] text-white text-xs font-semibold transition-colors"
            >
              {showCreate ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {showCreate ? 'Close Form' : 'Add Lead'}
            </button>
          </div>
        </div>

        {/* Create Lead Drawer */}
        {showCreate && (
          <form
            onSubmit={handleCreateSubmit}
            className="p-4 sm:p-5 rounded-2xl bg-[#F8FAFF] border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs"
          >
            <input
              type="text"
              required
              value={createForm.name}
              onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Parent / Contact Name *"
              className="px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
            />
            <input
              type="text"
              required
              value={createForm.phone}
              onChange={(e) => setCreateForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="Phone / WhatsApp Number *"
              className="px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
            />
            <input
              type="email"
              required
              value={createForm.email}
              onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="Email Address *"
              className="px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
            />
            <input
              type="text"
              value={createForm.studentClass}
              onChange={(e) => setCreateForm((p) => ({ ...p, studentClass: e.target.value }))}
              placeholder="Student Class / Educator Role"
              className="px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
            />
            <input
              type="text"
              required
              value={createForm.source}
              onChange={(e) => setCreateForm((p) => ({ ...p, source: e.target.value }))}
              placeholder="Lead Source (e.g. Phone Call, Website)"
              className="px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
            />
            <input
              type="text"
              value={createForm.subject}
              onChange={(e) => setCreateForm((p) => ({ ...p, subject: e.target.value }))}
              placeholder="Subject (e.g. AI Explorer, AI for Teachers)"
              className="px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
            />
            <textarea
              rows={2}
              required
              value={createForm.message}
              onChange={(e) => setCreateForm((p) => ({ ...p, message: e.target.value }))}
              placeholder="Lead Notes / Requirement *"
              className="md:col-span-3 px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
            />
            <div className="md:col-span-3 flex gap-2">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#086A9D] hover:bg-[#101641] text-white font-semibold"
              >
                Save New Lead
              </button>
            </div>
          </form>
        )}

        {/* Stage Pills + Source & Search Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1 border-t border-slate-100">
          <div className="flex flex-wrap gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setStageFilter('All')}
              className={`px-3 py-1.5 rounded-xl font-semibold border transition-colors ${
                stageFilter === 'All'
                  ? 'bg-[#101641] text-white border-[#101641]'
                  : 'bg-[#F8FAFF] text-slate-700 border-slate-200 hover:border-[#086A9D]'
              }`}
            >
              All ({enquiries.length})
            </button>
            {PIPELINE_STAGES.map((st) => {
              const active = stageFilter === st;
              const style = STAGE_STYLES[st];
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStageFilter(st)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold border transition-colors ${
                    active
                      ? 'bg-[#086A9D] text-white border-[#086A9D]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-[#F8FAFF]'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${active ? 'bg-white' : style.dot}`} />
                  <span>{st}</span>
                  <span className="opacity-75 tabular-nums">({countsByStage[st]})</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-[#101641]"
            >
              {sources.map((src) => (
                <option key={src} value={src}>
                  {src === 'All' ? 'All Sources' : src}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Filter leads, phone, notes..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Lead List: Empty State, Cards View, or Compact Table View */}
        {filtered.length === 0 ? (
          <div className="p-10 rounded-2xl bg-[#F8FAFF] border border-dashed border-slate-300 text-center space-y-2">
            <MessageSquare className="w-8 h-8 text-slate-400 mx-auto" />
            <div className="text-sm font-bold text-[#101641]">No leads match your current filter</div>
            <p className="text-xs text-slate-500">
              Try switching to All Stages or add a lead directly from the button above.
            </p>
          </div>
        ) : viewMode === 'table' ? (
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFF] border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-3">Lead / Contact</th>
                  <th className="px-4 py-3">Class &amp; Source</th>
                  <th className="px-4 py-3">Requirement &amp; Notes</th>
                  <th className="px-4 py-3">Follow-up</th>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtered.map((enq) => {
                  const stStyle = STAGE_STYLES[enq.pipelineStage] || STAGE_STYLES.New;
                  const waHref = toWhatsAppHref(enq.phone, enq.name);
                  return (
                    <tr key={enq.id} className="hover:bg-[#F8FAFF]/80 transition-colors align-top">
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-[#101641] text-sm">{enq.name}</div>
                        <div className="text-slate-600 mt-0.5">{enq.phone}</div>
                        <div className="text-slate-500">{enq.email}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 text-[#101641] font-semibold">
                          {enq.studentClass || 'Class N/A'}
                        </span>
                        <div className="text-[#086A9D] font-semibold mt-1">{enq.source}</div>
                        {enq.subject && <div className="text-slate-500">{enq.subject}</div>}
                      </td>
                      <td className="px-4 py-3.5 max-w-xs">
                        <p className="text-slate-700 line-clamp-2">{enq.message}</p>
                        {enq.internalNotes && (
                          <p className="text-[11px] text-indigo-700 mt-1 font-medium">
                            Note: {enq.internalNotes}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {enq.followUpDate ? (
                          <span
                            className={`px-2 py-1 rounded-lg font-semibold ${
                              enq.followUpDate <= todayIso
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {enq.followUpDate}
                          </span>
                        ) : (
                          <span className="text-slate-400">Not set</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          value={enq.pipelineStage}
                          onChange={(e) => void onStageChange(enq, e.target.value as PipelineStage)}
                          className={`px-2.5 py-1.5 rounded-xl border font-semibold ${stStyle.badge}`}
                        >
                          {PIPELINE_STAGES.map((st) => (
                            <option key={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {enq.phone && (
                            <a
                              href={`tel:${enq.phone}`}
                              className="p-1.5 rounded-lg border border-slate-200 bg-white text-[#086A9D] hover:bg-slate-50"
                              title="Call Lead"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {waHref && (
                            <a
                              href={waHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              title="WhatsApp Lead"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setViewMode('cards');
                              setEditingId(enq.id);
                              setEditForm({
                                name: enq.name,
                                phone: enq.phone,
                                email: enq.email,
                                studentClass: enq.studentClass || '',
                                subject: enq.subject || '',
                                message: enq.message,
                                followUpDate: enq.followUpDate || '',
                                internalNotes: enq.internalNotes || '',
                              });
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-[#101641]"
                            title="Edit Lead"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => void onDeleteLead(enq)}
                              className="p-1.5 rounded-lg border border-rose-200 text-rose-700 bg-white"
                              title="Delete Lead"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {filtered.map((enq) => {
              const stStyle = STAGE_STYLES[enq.pipelineStage] || STAGE_STYLES.New;
              const waHref = toWhatsAppHref(enq.phone, enq.name);
              const followDue = Boolean(enq.followUpDate && enq.followUpDate <= todayIso && enq.pipelineStage !== 'Enrolled' && enq.pipelineStage !== 'Closed');

              return (
                <div
                  key={enq.id}
                  className={`rounded-2xl bg-[#F8FAFF] border border-slate-200 border-l-4 ${stStyle.border} p-4 sm:p-5 space-y-3.5 text-xs shadow-2xs`}
                >
                  {editingId === enq.id ? (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        await onSaveEdit(enq, editForm);
                        setEditingId(null);
                      }}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                    >
                      <input
                        type="text"
                        required
                        value={editForm.name}
                        onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder="Name"
                        className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                      <input
                        type="text"
                        required
                        value={editForm.phone}
                        onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))}
                        placeholder="Phone"
                        className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                      <input
                        type="email"
                        required
                        value={editForm.email}
                        onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
                        placeholder="Email"
                        className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                      <input
                        type="text"
                        value={editForm.studentClass}
                        onChange={(e) => setEditForm((p) => ({ ...p, studentClass: e.target.value }))}
                        placeholder="Student Class"
                        className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                      <input
                        type="text"
                        value={editForm.subject}
                        onChange={(e) => setEditForm((p) => ({ ...p, subject: e.target.value }))}
                        placeholder="Subject"
                        className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                      <input
                        type="date"
                        value={editForm.followUpDate}
                        onChange={(e) => setEditForm((p) => ({ ...p, followUpDate: e.target.value }))}
                        className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                      <textarea
                        rows={2}
                        required
                        value={editForm.message}
                        onChange={(e) => setEditForm((p) => ({ ...p, message: e.target.value }))}
                        placeholder="Enquiry Message"
                        className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                      <input
                        type="text"
                        value={editForm.internalNotes}
                        onChange={(e) => setEditForm((p) => ({ ...p, internalNotes: e.target.value }))}
                        placeholder="Internal Counsellor Notes"
                        className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                      <div className="sm:col-span-2 flex gap-2">
                        <button type="submit" className="px-4 py-2 rounded-xl bg-[#086A9D] text-white font-semibold">
                          Save Lead
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-4 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      {/* Card Header */}
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className="w-10 h-10 rounded-xl text-white font-bold flex items-center justify-center shrink-0 text-sm"
                            style={{ backgroundColor: stStyle.accent }}
                          >
                            {getInitials(enq.name)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="font-bold text-sm text-[#101641] truncate">{enq.name}</h3>
                              <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[#086A9D] font-semibold text-[10px]">
                                {enq.source}
                              </span>
                              {enq.studentClass && (
                                <span className="px-2 py-0.5 rounded-md bg-slate-200/70 text-[#101641] font-semibold text-[10px]">
                                  {enq.studentClass}
                                </span>
                              )}
                            </div>
                            {enq.subject && (
                              <div className="text-[11px] font-medium text-slate-600 mt-0.5">{enq.subject}</div>
                            )}
                          </div>
                        </div>

                        <select
                          value={enq.pipelineStage}
                          onChange={(e) => void onStageChange(enq, e.target.value as PipelineStage)}
                          className={`px-3 py-1.5 rounded-xl border font-bold text-xs cursor-pointer ${stStyle.badge}`}
                        >
                          {PIPELINE_STAGES.map((st) => (
                            <option key={st}>{st}</option>
                          ))}
                        </select>
                      </div>

                      {/* Contact Quick Links */}
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        {enq.phone && (
                          <a
                            href={`tel:${enq.phone}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[#101641] hover:border-[#086A9D] font-semibold"
                          >
                            <Phone className="w-3 h-3 text-[#086A9D]" />
                            {enq.phone}
                          </a>
                        )}
                        {enq.email && (
                          <a
                            href={`mailto:${enq.email}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-[#086A9D]"
                          >
                            <Mail className="w-3 h-3 text-[#086A9D]" />
                            {enq.email}
                          </a>
                        )}
                        {enq.followUpDate && (
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold ${
                              followDue
                                ? 'bg-amber-100 text-amber-900 border border-amber-200'
                                : 'bg-white border border-slate-200 text-slate-600'
                            }`}
                          >
                            <CalendarClock className="w-3 h-3" />
                            Follow-up: {enq.followUpDate}
                          </span>
                        )}
                      </div>

                      {/* Lead Requirement & Notes */}
                      <div className="p-3 rounded-xl bg-white border border-slate-200/90 space-y-1.5">
                        <p className="text-slate-700 leading-relaxed">{enq.message}</p>
                        {enq.internalNotes && (
                          <div className="pt-1.5 border-t border-slate-100 text-[11px] text-indigo-800 font-medium flex items-start gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                            <span>Counsellor Note: {enq.internalNotes}</span>
                          </div>
                        )}
                      </div>

                      {/* Footer Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {waHref && (
                            <a
                              href={waHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              WhatsApp
                            </a>
                          )}
                          <a
                            href={`mailto:${enq.email}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#101641] font-semibold"
                          >
                            <Mail className="w-3.5 h-3.5 text-[#086A9D]" />
                            Email
                          </a>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(enq.id);
                              setEditForm({
                                name: enq.name,
                                phone: enq.phone,
                                email: enq.email,
                                studentClass: enq.studentClass || '',
                                subject: enq.subject || '',
                                message: enq.message,
                                followUpDate: enq.followUpDate || '',
                                internalNotes: enq.internalNotes || '',
                              });
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:border-[#086A9D] font-semibold text-[#101641]"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-[#086A9D]" />
                            Edit / Note
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => void onDeleteLead(enq)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-rose-200 text-rose-700 bg-white hover:bg-rose-50 font-semibold"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
