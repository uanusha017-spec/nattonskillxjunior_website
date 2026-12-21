import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Blocks,
  BookOpen,
  CheckCircle2,
  Code2,
  Cpu,
  MessageSquare,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PageFaqSection } from '../components/PageFaqSection.tsx';
import { PageHeroCarousel } from '../components/PageHeroCarousel.tsx';
import { PAGE_HERO_SLIDES, SEED_COURSES } from '../data/seedCatalog.ts';
import { fetchPublishedCourses } from '../services/firestoreService.ts';
import type { Course } from '../types/platform.ts';

type PlaygroundLabId = 'rover' | 'prompt' | 'python' | 'educator' | 'quiz';

interface CourseLabMeta {
  courseId: string;
  defaultLab: PlaygroundLabId;
  stageLabel: string;
}

const COURSE_LAB_MAP: Record<string, CourseLabMeta> = {
  course_ai_explorer_creator: {
    courseId: 'course_ai_explorer_creator',
    defaultLab: 'rover',
    stageLabel: 'Stages 1–6 · Blocks, Prompts & Python',
  },
  course_proposed_4_7: {
    courseId: 'course_proposed_4_7',
    defaultLab: 'rover',
    stageLabel: 'Class 4–7 · Visual Logic & Rover Missions',
  },
  course_proposed_8_10: {
    courseId: 'course_proposed_8_10',
    defaultLab: 'prompt',
    stageLabel: 'Class 8–10 · Generative AI Prompts & Python',
  },
  course_proposed_11_12: {
    courseId: 'course_proposed_11_12',
    defaultLab: 'python',
    stageLabel: 'Class 11–12 · ML Logic & Agent Flows',
  },
  course_ai_teachers: {
    courseId: 'course_ai_teachers',
    defaultLab: 'educator',
    stageLabel: 'Educators · NEP 2020 Lesson Studio',
  },
};

const PYTHON_SAMPLES = [
  {
    courseTag: 'Class 4–12 · AI Explorer & Creator',
    label: 'AI Greeting & Sensor Loop',
    code: `# AI Explorer & Creator — Loop & Sensor Lab\nstudent = "Aarav"\nprint("Welcome", student, "to NATTON SkillX Junior!")\nfor step in range(1, 5):\n  print("Autonomous Sensor Scan #", step)`,
  },
  {
    courseTag: 'Class 8–10 · AI & Web Builder',
    label: 'Smart Classroom Alert',
    code: `# Conditional Threshold Check\ntemp = 34\nif temp > 30:\n  print("Classroom ventilation activated automatically!")\nelse:\n  print("Ambient temperature is comfortable.")`,
  },
  {
    courseTag: 'Class 11–12 · AI Engineering & Capstone',
    label: 'Model Confidence Gate',
    code: `# AI Capstone Safety Threshold Check\nconfidence = 88\nif confidence > 80:\n  print("Prediction accepted with high confidence:", confidence)\nelse:\n  print("Route case to human mentor verification.")`,
  },
];

// Safe client-only educational mini-interpreter (no eval, no network, bounded steps)
function runSafeMiniPython(source: string): string[] {
  const lines = source.split('\n');
  const vars: Record<string, string | number> = {};
  const output: string[] = [];
  let steps = 0;

  const evalExpr = (raw: string): string | number => {
    const trimmed = raw.trim();
    if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
      return trimmed.slice(1, -1);
    }
    if (!Number.isNaN(Number(trimmed)) && trimmed !== '') {
      return Number(trimmed);
    }
    if (trimmed in vars) return vars[trimmed];
    return trimmed;
  };

  const execSimpleLine = (line: string) => {
    if (++steps > 200) throw new Error('Execution step limit reached (safety bound).');
    const clean = line.trim();
    if (!clean || clean.startsWith('#')) return;
    if (clean.startsWith('print(') && clean.endsWith(')')) {
      const inner = clean.slice(6, -1);
      const parts: string[] = [];
      let cur = '';
      let inQuote: string | null = null;
      for (const ch of inner) {
        if ((ch === '"' || ch === "'") && !inQuote) inQuote = ch;
        else if (ch === inQuote) inQuote = null;
        if (ch === ',' && !inQuote) {
          parts.push(String(evalExpr(cur)));
          cur = '';
        } else {
          cur += ch;
        }
      }
      if (cur.trim()) parts.push(String(evalExpr(cur)));
      output.push(parts.join(' '));
      return;
    }
    const assignMatch = clean.match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    if (assignMatch) {
      vars[assignMatch[1]] = evalExpr(assignMatch[2]);
    }
  };

  let i = 0;
  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      i += 1;
      continue;
    }

    const forMatch = trimmed.match(/^for\s+([a-zA-Z_]\w*)\s+in\s+range\((\d+),\s*(\d+)\):$/);
    if (forMatch) {
      const varName = forMatch[1];
      const start = Number(forMatch[2]);
      const end = Math.min(Number(forMatch[3]), start + 25);
      const body: string[] = [];
      let j = i + 1;
      while (j < lines.length && (lines[j].startsWith('  ') || lines[j].startsWith('\t'))) {
        body.push(lines[j]);
        j += 1;
      }
      for (let v = start; v < end; v += 1) {
        vars[varName] = v;
        for (const b of body) execSimpleLine(b);
      }
      i = j;
      continue;
    }

    const ifMatch = trimmed.match(/^if\s+([a-zA-Z_]\w*)\s*(>|<|==)\s*(\d+):$/);
    if (ifMatch) {
      const left = Number(vars[ifMatch[1]] ?? 0);
      const op = ifMatch[2];
      const right = Number(ifMatch[3]);
      const cond = op === '>' ? left > right : op === '<' ? left < right : left === right;
      const ifBody: string[] = [];
      const elseBody: string[] = [];
      let j = i + 1;
      while (j < lines.length && (lines[j].startsWith('  ') || lines[j].startsWith('\t'))) {
        ifBody.push(lines[j]);
        j += 1;
      }
      if (j < lines.length && lines[j].trim() === 'else:') {
        j += 1;
        while (j < lines.length && (lines[j].startsWith('  ') || lines[j].startsWith('\t'))) {
          elseBody.push(lines[j]);
          j += 1;
        }
      }
      for (const line of cond ? ifBody : elseBody) execSimpleLine(line);
      i = j;
      continue;
    }

    execSimpleLine(trimmed);
    i += 1;
  }

  return output.length > 0 ? output : ['(Program finished with no print output)'];
}

interface BlockCmd {
  id: string;
  label: string;
  type: 'move' | 'turn_right' | 'turn_left' | 'scan' | 'beep';
}

const BLOCK_PALETTE: Omit<BlockCmd, 'id'>[] = [
  { label: 'Move Forward 1 Tile', type: 'move' },
  { label: 'Turn Right 90°', type: 'turn_right' },
  { label: 'Turn Left 90°', type: 'turn_left' },
  { label: 'Scan Obstacle Sensor', type: 'scan' },
  { label: 'AI Beacon Signal', type: 'beep' },
];

const QUIZ_CHALLENGES = [
  {
    courseId: 'course_ai_explorer_creator',
    courseLabel: 'AI Explorer & Creator (Class 4–12)',
    q: 'Which learning habit makes AI tools safer for school students?',
    options: [
      'Sharing personal phone numbers in prompts',
      'Double-checking AI outputs against textbooks and teacher guidance',
      'Submitting unverified responses without reading them',
    ],
    ans: 1,
    explanation: 'Verification and protecting personal data are core pillars of NATTON SkillX Junior safe AI literacy.',
  },
  {
    courseId: 'course_proposed_4_7',
    courseLabel: 'Class 4–7 Proposed Foundation Track',
    q: 'Why do Class 4–7 learners begin smart rover navigation using visual command blocks?',
    options: [
      'To master step-by-step sequencing, loops, and debugging without syntax typos',
      'Because web browsers cannot display plain text',
      'To avoid ever learning conditional logic',
    ],
    ans: 0,
    explanation: 'Block logic isolates algorithmic sequencing and debugging cleanly before introducing typed code.',
  },
  {
    courseId: 'course_proposed_8_10',
    courseLabel: 'Class 8–10 Proposed AI & Web Builder Track',
    q: 'What makes a Generative AI prompt structured and reliable for class projects?',
    options: [
      'Writing one ambiguous word with no context',
      'Specifying role, clear task, audience grade level, and output constraints',
      'Including private home addresses for personalization',
    ],
    ans: 1,
    explanation: 'Role + Task + Audience + Guardrails produces accurate, focused outputs tailored to the learner.',
  },
  {
    courseId: 'course_proposed_11_12',
    courseLabel: 'Class 11–12 Proposed AI Engineering & Capstone',
    q: 'Before deploying a student ML/AI prototype, why check confidence thresholds?',
    options: [
      'So uncertain predictions escalate to human review rather than failing silently',
      'To reduce battery usage on the school router',
      'To remove all training validation tests',
    ],
    ans: 0,
    explanation: 'Confidence gating and evaluation metrics ensure responsible AI capstone design.',
  },
  {
    courseId: 'course_ai_teachers',
    courseLabel: 'AI for Teachers (NEP 2020)',
    q: 'Under NEP 2020, how should teachers integrate AI in lesson preparation?',
    options: [
      'Generate differentiated activity drafts while reviewing factual accuracy for their students',
      'Replace all human classroom feedback with automated grades',
      'Prohibit students from discussing how AI works',
    ],
    ans: 0,
    explanation: 'Educators use AI to save planning time while keeping pedagogy, accuracy checks, and mentoring human-led.',
  },
];

export function PlaygroundPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState<Course[]>(SEED_COURSES);
  const paramCourse = searchParams.get('course') || 'all';

  const [selectedCourseId, setSelectedCourseId] = useState<string>(paramCourse);
  const [tab, setTab] = useState<PlaygroundLabId>(() => {
    const meta = COURSE_LAB_MAP[paramCourse];
    return meta ? meta.defaultLab : 'rover';
  });

  useEffect(() => {
    void fetchPublishedCourses(false).then((list) => {
      if (list.length > 0) setCourses(list);
    });
  }, []);

  useEffect(() => {
    if (paramCourse && paramCourse !== selectedCourseId) {
      setSelectedCourseId(paramCourse);
      const meta = COURSE_LAB_MAP[paramCourse];
      if (meta) setTab(meta.defaultLab);
    }
  }, [paramCourse]);

  const handleSelectCourse = (cid: string) => {
    setSelectedCourseId(cid);
    if (cid === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ course: cid });
      const meta = COURSE_LAB_MAP[cid];
      if (meta) setTab(meta.defaultLab);
    }
  };

  const activeCourse =
    selectedCourseId === 'all' ? null : courses.find((c) => c.id === selectedCourseId) || null;

  // Rover + Visual Blocks unified state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rover, setRover] = useState({ x: 1, y: 4, dir: 0 });
  const [roverLog, setRoverLog] = useState<string>(
    'Rover ready at Start (1, 4). Steer manually or run your Visual Block Sequence to reach the Green Goal Pad (4, 1)!',
  );
  const obstacles = [
    { x: 2, y: 3 },
    { x: 3, y: 3 },
    { x: 2, y: 1 },
  ];
  const goal = { x: 4, y: 1 };
  const [blocks, setBlocks] = useState<BlockCmd[]>([
    { id: 'b1', label: 'Move Forward 1 Tile', type: 'move' },
    { id: 'b2', label: 'Scan Obstacle Sensor', type: 'scan' },
    { id: 'b3', label: 'Turn Left 90°', type: 'turn_left' },
    { id: 'b4', label: 'Move Forward 1 Tile', type: 'move' },
  ]);
  const [blockLog, setBlockLog] = useState<string[]>([]);

  // Safe Prompt Studio state
  const [promptRole, setPromptRole] = useState('Friendly Class 8 Science Mentor');
  const [promptTask, setPromptTask] = useState('Explain how solar panels convert sunlight into electricity');
  const [promptContext, setPromptContext] = useState('Include one 5-minute household observation activity and zero technical jargon');
  const [promptGuardrail, setPromptGuardrail] = useState('Do not include unsafe wiring steps; ask two check-for-understanding questions');

  const promptClarityScore = [promptRole, promptTask, promptContext, promptGuardrail].reduce(
    (acc, field) => acc + (field.trim().length >= 12 ? 25 : field.trim().length > 0 ? 15 : 0),
    0,
  );

  // Python Sandbox state
  const [pyCode, setPyCode] = useState(PYTHON_SAMPLES[0].code);
  const [pyOutput, setPyOutput] = useState<string[]>([]);

  // Educator NEP 2020 Lesson Studio state
  const [edGrade, setEdGrade] = useState('Class 7');
  const [edSubject, setEdSubject] = useState('Science · Renewable Energy');
  const [edActivity, setEdActivity] = useState<'Interactive Worksheet' | 'Group Debate' | 'Quick Concept Quiz'>('Interactive Worksheet');

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizChecked, setQuizChecked] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || tab !== 'rover') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 340;
    const cells = 6;
    const cell = size / cells;
    ctx.clearRect(0, 0, size, size);

    ctx.fillStyle = '#F8FAFF';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1;
    for (let i = 0; i <= cells; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * cell, 0);
      ctx.lineTo(i * cell, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cell);
      ctx.lineTo(size, i * cell);
      ctx.stroke();
    }

    ctx.fillStyle = '#A4CF39';
    ctx.fillRect(goal.x * cell + 8, goal.y * cell + 8, cell - 16, cell - 16);
    ctx.fillStyle = '#101641';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('GOAL', goal.x * cell + 12, goal.y * cell + 33);

    for (const ob of obstacles) {
      ctx.fillStyle = '#086A9D';
      ctx.fillRect(ob.x * cell + 6, ob.y * cell + 6, cell - 12, cell - 12);
    }

    const cx = rover.x * cell + cell / 2;
    const cy = rover.y * cell + cell / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((rover.dir * Math.PI) / 2);
    ctx.fillStyle = '#F47B20';
    ctx.beginPath();
    ctx.roundRect(-16, -14, 32, 28, 7);
    ctx.fill();
    ctx.fillStyle = '#35C5E6';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(5, -8);
    ctx.lineTo(5, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, [rover, tab]);

  const moveRover = (action: 'forward' | 'left' | 'right' | 'reset') => {
    if (action === 'reset') {
      setRover({ x: 1, y: 4, dir: 0 });
      setRoverLog('Rover reset to Start (1, 4).');
      return;
    }
    if (action === 'left') {
      setRover((r) => ({ ...r, dir: (r.dir + 3) % 4 }));
      setRoverLog('Turned left 90°.');
      return;
    }
    if (action === 'right') {
      setRover((r) => ({ ...r, dir: (r.dir + 1) % 4 }));
      setRoverLog('Turned right 90°.');
      return;
    }
    const dx = [1, 0, -1, 0][rover.dir];
    const dy = [0, 1, 0, -1][rover.dir];
    const nx = rover.x + dx;
    const ny = rover.y + dy;
    if (nx < 0 || nx >= 6 || ny < 0 || ny >= 6) {
      setRoverLog('Boundary sensor triggered: Cannot move outside arena!');
      return;
    }
    if (obstacles.some((o) => o.x === nx && o.y === ny)) {
      setRoverLog('Ultrasonic sensor detected an obstacle ahead! Turn to avoid.');
      return;
    }
    setRover({ ...rover, x: nx, y: ny });
    if (nx === goal.x && ny === goal.y) {
      setRoverLog('Mission Complete! Rover reached the Green Goal Pad safely!');
    } else {
      setRoverLog(`Moved forward to tile (${nx}, ${ny}).`);
    }
  };

  const runBlocksSequence = () => {
    let x = 1;
    let y = 4;
    let dir = 0;
    const logs: string[] = [];
    for (const b of blocks) {
      if (b.type === 'move') {
        const dx = [1, 0, -1, 0][dir];
        const dy = [0, 1, 0, -1][dir];
        const nx = Math.max(0, Math.min(5, x + dx));
        const ny = Math.max(0, Math.min(5, y + dy));
        if (obstacles.some((o) => o.x === nx && o.y === ny)) {
          logs.push(`Blocked at (${nx}, ${ny}) — obstacle detected!`);
        } else {
          x = nx;
          y = ny;
          logs.push(`Moved to (${x}, ${y})`);
        }
      } else if (b.type === 'turn_right') {
        dir = (dir + 1) % 4;
        logs.push('Turned Right 90°');
      } else if (b.type === 'turn_left') {
        dir = (dir + 3) % 4;
        logs.push('Turned Left 90°');
      } else if (b.type === 'scan') {
        logs.push(`Sensor Scan from (${x}, ${y}): Path clear`);
      } else {
        logs.push('AI Beacon Signal emitted!');
      }
    }
    setRover({ x, y, dir });
    if (x === goal.x && y === goal.y) {
      logs.push('MISSION COMPLETE: Goal Pad reached!');
    }
    setBlockLog(logs);
  };

  const visibleQuiz =
    selectedCourseId === 'all'
      ? QUIZ_CHALLENGES
      : [
          ...QUIZ_CHALLENGES.filter((q) => q.courseId === selectedCourseId),
          ...QUIZ_CHALLENGES.filter((q) => q.courseId !== selectedCourseId).slice(0, 2),
        ];

  return (
    <div className="bg-[#F8FAFF] min-h-screen">
      <PageHeroCarousel
        eyebrow="Course-Connected Browser Labs"
        title="NATTON SkillX Junior Interactive Playground"
        subtitle="Pick any course track below to explore hands-on labs mapped directly to its syllabus—visual rover blocks, safe prompt craft, Python logic, and NEP 2020 educator lesson planning."
        slides={PAGE_HERO_SLIDES.playground}
        initialSlideIndex={0}
      />

      <div className="max-w-7xl mx-auto px-6 py-12 space-y-8">
        {/* Course Track Selector Strip */}
        <section className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#086A9D]">
                Step 1 · Align Labs With a Course Track
              </p>
              <h2 className="text-lg font-bold text-[#101641]">
                Choose a NATTON SkillX Junior Course
              </h2>
            </div>
            {activeCourse && (
              <Link
                to={`/courses/${activeCourse.slug}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F47B20] hover:text-[#101641]"
              >
                <span>Open Full Syllabus: {activeCourse.title}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
            <button
              type="button"
              onClick={() => handleSelectCourse('all')}
              className={`p-3 rounded-xl border text-left transition-colors ${
                selectedCourseId === 'all'
                  ? 'bg-[#101641] text-white border-[#101641]'
                  : 'bg-[#F8FAFF] text-[#101641] border-slate-200 hover:border-[#086A9D]'
              }`}
            >
              <div className="text-[11px] font-semibold opacity-75">All Tracks</div>
              <div className="text-xs font-bold mt-0.5">Full Playground</div>
            </button>

            {courses.slice(0, 5).map((course) => {
              const isSelected = selectedCourseId === course.id;
              return (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => handleSelectCourse(course.id)}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    isSelected
                      ? 'bg-[#101641] text-white border-[#101641]'
                      : 'bg-[#F8FAFF] text-[#101641] border-slate-200 hover:border-[#086A9D]'
                  }`}
                >
                  <div className={`text-[11px] font-semibold ${isSelected ? 'text-[#35C5E6]' : 'text-[#086A9D]'}`}>
                    {course.targetClass}
                  </div>
                  <div className="text-xs font-bold mt-0.5 line-clamp-2">{course.title}</div>
                </button>
              );
            })}
          </div>

          {activeCourse && (
            <div className="rounded-2xl bg-[#FFFBF2] border border-amber-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
              <div>
                <span className="font-bold text-[#101641]">Active Track Alignment:</span>{' '}
                <span className="text-slate-700">{activeCourse.summary}</span>
              </div>
              {activeCourse.program === 'AI for Teachers' || activeCourse.slug === 'ai-for-teachers' ? (
                <Link
                  to="/contact?subject=AI+for+Teachers+Program"
                  className="px-4 py-2 rounded-xl bg-[#F47B20] text-white font-semibold whitespace-nowrap shrink-0"
                >
                  Contact Us
                </Link>
              ) : (
                <Link
                  to={`/admission?course=${activeCourse.id}`}
                  className="px-4 py-2 rounded-xl bg-[#F47B20] text-white font-semibold whitespace-nowrap shrink-0"
                >
                  Enroll in Track
                </Link>
              )}
            </div>
          )}
        </section>

        {/* Interactive Lab Selector */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'rover' as const, label: 'Block Logic & Rover Arena', courseTag: 'Class 4–7', Icon: Blocks },
            { id: 'prompt' as const, label: 'Safe Prompt Craft Studio', courseTag: 'Class 4–12', Icon: MessageSquare },
            { id: 'python' as const, label: 'Python & Agent Sandbox', courseTag: 'Class 8–12', Icon: Code2 },
            { id: 'educator' as const, label: 'NEP 2020 Lesson Studio', courseTag: 'AI for Teachers', Icon: BookOpen },
            { id: 'quiz' as const, label: 'Course Concept Check', courseTag: 'All Tracks', Icon: Cpu },
          ].map(({ id, label, courseTag, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                tab === id
                  ? 'bg-[#101641] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-[#086A9D]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
              <span className={`text-[11px] font-normal ${tab === id ? 'text-[#35C5E6]' : 'text-slate-500'}`}>
                · {courseTag}
              </span>
            </button>
          ))}
        </div>

        {/* Lab Workspace */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          {tab === 'rover' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div>
                  <div className="text-xs font-semibold text-[#F47B20]">
                    Mapped Course: AI Explorer &amp; Creator · Class 4–7 Proposed Foundation
                  </div>
                  <h3 className="text-xl font-bold text-[#101641]">
                    Visual Block Sequence &amp; Autonomous Rover Arena
                  </h3>
                </div>
                <Link to="/courses/ai-explorer-creator" className="text-xs font-semibold text-[#086A9D] hover:underline">
                  View Curriculum →
                </Link>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-5 flex flex-col items-center space-y-4 w-full">
                  <canvas
                    ref={canvasRef}
                    width={340}
                    height={340}
                    className="rounded-2xl border border-slate-300 shadow-inner w-full max-w-[340px] aspect-square"
                  />
                  <p className="text-xs text-slate-600 text-center min-h-[2rem]">{roverLog}</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full">
                    <button type="button" onClick={() => moveRover('forward')} className="py-2 px-2.5 rounded-xl bg-[#086A9D] text-white text-xs font-semibold">
                      Forward
                    </button>
                    <button type="button" onClick={() => moveRover('left')} className="py-2 px-2.5 rounded-xl border border-slate-300 text-[#101641] text-xs font-semibold">
                      Left 90°
                    </button>
                    <button type="button" onClick={() => moveRover('right')} className="py-2 px-2.5 rounded-xl border border-slate-300 text-[#101641] text-xs font-semibold">
                      Right 90°
                    </button>
                    <button type="button" onClick={() => moveRover('reset')} className="py-2 px-2.5 rounded-xl border border-slate-300 text-slate-600 text-xs font-semibold inline-flex items-center justify-center gap-1">
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-2.5">
                    <h4 className="text-sm font-bold text-[#101641]">Command Block Palette</h4>
                    {BLOCK_PALETTE.map((blk) => (
                      <button
                        key={blk.type}
                        type="button"
                        onClick={() => setBlocks((prev) => [...prev, { ...blk, id: `${Date.now()}_${Math.random()}` }])}
                        className="w-full text-left px-3.5 py-2.5 rounded-xl bg-[#F8FAFF] border border-slate-200 hover:border-[#086A9D] text-xs font-semibold text-[#101641] flex items-center justify-between"
                      >
                        <span>{blk.label}</span>
                        <span className="text-[#086A9D]">+ Add</span>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-[#101641] tabular-nums">Program ({blocks.length})</h4>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setBlocks([])} className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600">
                          Clear
                        </button>
                        <button type="button" onClick={runBlocksSequence} className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#F47B20] text-white text-xs font-semibold">
                          <Play className="w-3.5 h-3.5" />
                          Run
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1.5 min-h-[150px] p-3 rounded-2xl bg-slate-50 border border-slate-200">
                      {blocks.length === 0 && <p className="text-xs text-slate-500">Click command blocks to build an autonomous sequence.</p>}
                      {blocks.map((b, idx) => (
                        <div key={b.id} className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-[#101641]">
                          <span className="tabular-nums">{idx + 1}. {b.label}</span>
                          <button type="button" onClick={() => setBlocks((prev) => prev.filter((item) => item.id !== b.id))} className="text-rose-600 hover:underline">
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                    {blockLog.length > 0 && (
                      <div className="p-3 rounded-xl bg-[#101641] text-cyan-200 font-mono text-[11px] space-y-0.5 max-h-32 overflow-y-auto">
                        {blockLog.map((l, i) => (
                          <div key={i}>&gt; {l}</div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'prompt' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div>
                  <div className="text-xs font-semibold text-[#F47B20]">
                    Mapped Course: AI Explorer &amp; Creator · Class 8–10 Proposed AI &amp; Web Builder
                  </div>
                  <h3 className="text-xl font-bold text-[#101641]">
                    Safe Prompt Engineering &amp; Guardrail Composer
                  </h3>
                </div>
                <Link to="/courses/proposed-class-8-10-ai-builder" className="text-xs font-semibold text-[#086A9D] hover:underline">
                  View Curriculum →
                </Link>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-6 space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">1. Persona / Role</label>
                    <input type="text" value={promptRole} onChange={(e) => setPromptRole(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">2. Core Learning Task</label>
                    <input type="text" value={promptTask} onChange={(e) => setPromptTask(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">3. Classroom Context &amp; Constraints</label>
                    <input type="text" value={promptContext} onChange={(e) => setPromptContext(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">4. Safety &amp; Verification Guardrail</label>
                    <input type="text" value={promptGuardrail} onChange={(e) => setPromptGuardrail(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
                  </div>
                </div>

                <div className="lg:col-span-6 rounded-2xl bg-[#101641] text-white p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#35C5E6] uppercase">Assembled Structured Prompt</span>
                    <span className="font-mono text-xs font-bold text-[#A4CF39] tabular-nums">
                      Clarity Score: {promptClarityScore}/100
                    </span>
                  </div>
                  <div className="p-4 rounded-xl bg-white/10 text-xs leading-relaxed text-slate-100 space-y-1.5">
                    <p><strong>Act as:</strong> {promptRole || '(specify role)'}</p>
                    <p><strong>Task:</strong> {promptTask || '(specify task)'}</p>
                    <p><strong>Context:</strong> {promptContext || '(add grade & constraints)'}</p>
                    <p><strong>Guardrail:</strong> {promptGuardrail || '(add safety guardrail)'}</p>
                  </div>
                  <div className="flex items-start gap-2 text-xs text-slate-300">
                    <ShieldCheck className="w-4 h-4 text-[#A4CF39] shrink-0 mt-0.5" />
                    <span>
                      Privacy Reminder: Never include real student full names, phone numbers, or addresses inside prompts.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'python' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <div className="text-xs font-semibold text-[#F47B20]">
                    Mapped Course: Class 8–10 AI &amp; Web Builder · Class 11–12 AI Engineering &amp; Capstone
                  </div>
                  <h3 className="text-xl font-bold text-[#101641]">Sandboxed Python Logic Practice</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {PYTHON_SAMPLES.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => setPyCode(s.code)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#086A9D] hover:bg-slate-50"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={7}
                value={pyCode}
                onChange={(e) => setPyCode(e.target.value)}
                className="w-full p-4 rounded-2xl bg-[#101641] text-white font-mono text-sm focus:outline-none"
                spellCheck={false}
              />
              <button
                type="button"
                onClick={() => {
                  try {
                    setPyOutput(runSafeMiniPython(pyCode));
                  } catch (err) {
                    setPyOutput([`Error: ${err instanceof Error ? err.message : 'Invalid syntax'}`]);
                  }
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#086A9D] hover:bg-[#101641] text-white text-sm font-semibold"
              >
                <Play className="w-4 h-4" />
                Run in Browser Sandbox
              </button>
              <div className="p-4 rounded-2xl bg-slate-900 text-emerald-300 font-mono text-xs min-h-[84px] space-y-1">
                {pyOutput.length === 0 ? '// Output will appear here' : pyOutput.map((line, i) => <div key={i}>{line}</div>)}
              </div>
            </div>
          )}

          {tab === 'educator' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div>
                  <div className="text-xs font-semibold text-[#086A9D]">
                    Mapped Course: AI for Teachers (NEP 2020 Faculty Track)
                  </div>
                  <h3 className="text-xl font-bold text-[#101641]">
                    NEP 2020 Lesson Blueprint &amp; Classroom Activity Planner
                  </h3>
                </div>
                <Link to="/courses/ai-for-teachers" className="text-xs font-semibold text-[#086A9D] hover:underline">
                  View Educator Track →
                </Link>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Grade Level</label>
                    <select value={edGrade} onChange={(e) => setEdGrade(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                      {['Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11–12'].map((g) => (
                        <option key={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Subject &amp; Topic</label>
                    <input type="text" value={edSubject} onChange={(e) => setEdSubject(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Activity Format</label>
                    <select value={edActivity} onChange={(e) => setEdActivity(e.target.value as typeof edActivity)} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                      <option value="Interactive Worksheet">Interactive Worksheet</option>
                      <option value="Group Debate">Group Debate</option>
                      <option value="Quick Concept Quiz">Quick Concept Quiz</option>
                    </select>
                  </div>
                </div>

                <div className="lg:col-span-7 rounded-2xl bg-[#FFFBF2] border border-amber-200/80 p-6 space-y-3 text-sm">
                  <div className="text-xs font-bold text-[#F47B20] uppercase">Live NEP 2020 Teaching Blueprint</div>
                  <h4 className="font-bold text-[#101641] text-base">
                    {edGrade}: {edSubject || 'Classroom Topic'} ({edActivity})
                  </h4>
                  <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                    <li><strong>1. Warm-up Hook (5 min):</strong> Pose one real-world everyday question linking {edSubject || 'the lesson'} to students&apos; daily school life.</li>
                    <li><strong>2. Hands-On {edActivity} (20 min):</strong> Pair students to build/compare solutions and critique an AI-drafted summary for accuracy.</li>
                    <li><strong>3. Teacher Verification Check (10 min):</strong> Assess conceptual clarity rather than rote memorization using a 3-point observation rubric.</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {tab === 'quiz' && (
            <div className="space-y-6 max-w-3xl">
              <h3 className="text-lg font-bold text-[#101641] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#F47B20]" />
                Course-Mapped Concept Readiness Check
              </h3>
              {visibleQuiz.map((item, qIdx) => (
                <div key={item.q} className="p-5 rounded-2xl bg-[#F8FAFF] border border-slate-200 space-y-3">
                  <div className="text-[11px] font-semibold text-[#086A9D]">{item.courseLabel}</div>
                  <p className="font-semibold text-sm text-[#101641]">
                    {qIdx + 1}. {item.q}
                  </p>
                  <div className="space-y-2">
                    {item.options.map((opt, oIdx) => (
                      <label key={oIdx} className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                        <input
                          type="radio"
                          name={`q_${qIdx}`}
                          checked={quizAnswers[qIdx] === oIdx}
                          onChange={() => setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                  {quizChecked && (
                    <div className={`text-xs font-semibold ${quizAnswers[qIdx] === item.ans ? 'text-emerald-700' : 'text-rose-600'}`}>
                      {quizAnswers[qIdx] === item.ans
                        ? `Correct! ${item.explanation}`
                        : `Correct answer: ${item.options[item.ans]} — ${item.explanation}`}
                    </div>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => setQuizChecked(true)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#086A9D] text-white text-sm font-semibold"
              >
                <CheckCircle2 className="w-4 h-4" />
                Check My Answers
              </button>
            </div>
          )}
        </div>
      </div>

      <PageFaqSection
        categories={['Playground & Labs']}
        eyebrow="Playground & Labs FAQ"
        heading="How Browser Sandbox Labs Connect to Your Track"
        description="Learn what runs directly in your browser and which track matches your grade level."
        variant="dark-blueprint"
        ctaLabel="Explore Full Course Catalog"
        ctaTo="/courses"
      />
    </div>
  );
}
