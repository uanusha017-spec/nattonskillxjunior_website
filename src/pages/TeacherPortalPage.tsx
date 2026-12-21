import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  LogOut,
  Sparkles,
  Users,
} from 'lucide-react';
import { db } from '../lib/firebase.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { OFFICIAL_LOGO_URL } from '../data/seedCatalog.ts';
import {
  apiFetch,
  fetchAllAssignmentsForCourse,
  fetchAllEnrollmentsForStaff,
  fetchAllSubmissions,
  fetchBatches,
  fetchCourseLessons,
  fetchPublishedCourses,
  fetchQuizzes,
  makeDocId,
} from '../services/firestoreService.ts';
import type {
  Assignment,
  AssignmentSubmission,
  Batch,
  Course,
  CourseLesson,
  Enrollment,
  Quiz,
  QuizQuestion,
} from '../types/platform.ts';

export function TeacherPortalPage() {
  const { firebaseUser, firebaseLinked, account, isAdmin, signInWithGoogle, logout } = useAuth();
  const navigate = useNavigate();
  const actorUid = firebaseUser?.uid || account?.uid || 'teacher_session';
  const [tab, setTab] = useState<'batches' | 'lessons' | 'assignments' | 'quizzes' | 'insights'>('batches');
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [lessons, setLessons] = useState<CourseLesson[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [statusMsg, setStatusMsg] = useState('');

  // Lesson form
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonModule, setLessonModule] = useState('Module 1');
  const [lessonBody, setLessonBody] = useState('');
  const [aiLessonBusy, setAiLessonBusy] = useState(false);

  // Assignment form
  const [asgTitle, setAsgTitle] = useState('');
  const [asgInstructions, setAsgInstructions] = useState('');
  const [asgDueDate, setAsgDueDate] = useState(new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10));

  // AI Quiz Draft form (requires explicit approval to publish)
  const [quizTopic, setQuizTopic] = useState('');
  const [quizDifficulty, setQuizDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [draftQuiz, setDraftQuiz] = useState<{ title: string; questions: QuizQuestion[] } | null>(null);
  const [aiQuizBusy, setAiQuizBusy] = useState(false);

  // Attendance form
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().slice(0, 10));

  // Insights
  const [insightsText, setInsightsText] = useState('');
  const [insightsBusy, setInsightsBusy] = useState(false);

  const loadTeacherData = async () => {
    const [cList, bList, eList, subList, qList] = await Promise.all([
      fetchPublishedCourses(true),
      fetchBatches(),
      fetchAllEnrollmentsForStaff(),
      fetchAllSubmissions(),
      fetchQuizzes(),
    ]);
    setCourses(cList);
    const assignedBatches = isAdmin
      ? bList
      : bList.filter((b) => !b.teacherUid || b.teacherUid === firebaseUser?.uid);
    setBatches(assignedBatches);
    setEnrollments(eList);
    setSubmissions(subList);
    setQuizzes(qList);
    if (cList.length > 0 && !selectedCourseId) {
      setSelectedCourseId(cList[0].id);
    }
  };

  useEffect(() => {
    void loadTeacherData();
  }, [firebaseUser?.uid]);

  useEffect(() => {
    if (!selectedCourseId) return;
    void fetchCourseLessons(selectedCourseId).then(setLessons);
    void fetchAllAssignmentsForCourse(selectedCourseId).then(setAssignments);
  }, [selectedCourseId]);

  const handleGenerateLessonAi = async () => {
    if (!lessonTitle.trim()) return;
    setAiLessonBusy(true);
    try {
      const course = courses.find((c) => c.id === selectedCourseId);
      const res = await apiFetch<{ content: string }>('/api/ai/generate-lesson', {
        method: 'POST',
        body: JSON.stringify({ title: lessonTitle, targetClass: course?.targetClass || 'Class 4–12' }),
      });
      setLessonBody(res.content);
      setStatusMsg('Draft lesson generated! Please review and edit before saving.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to generate draft lesson.');
    } finally {
      setAiLessonBusy(false);
    }
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseId) return;
    if (!firebaseUser) {
      setStatusMsg('Connect your invited Google Faculty account above to save live lessons.');
      return;
    }
    const id = makeDocId('les');
    await setDoc(doc(db, 'courses', selectedCourseId, 'lessons', id), {
      courseId: selectedCourseId,
      title: lessonTitle.trim(),
      moduleTitle: lessonModule.trim(),
      orderIndex: lessons.length + 1,
      contentType: 'text',
      body: lessonBody.trim(),
      published: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    setLessonTitle('');
    setLessonBody('');
    setStatusMsg('Lesson saved and published to course!');
    void fetchCourseLessons(selectedCourseId).then(setLessons);
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseId) return;
    if (!firebaseUser) {
      setStatusMsg('Connect your invited Google Faculty account below to save live assignments.');
      return;
    }
    const id = makeDocId('asg');
    await setDoc(doc(db, 'assignments', id), {
      courseId: selectedCourseId,
      teacherUid: actorUid,
      title: asgTitle.trim(),
      instructions: asgInstructions.trim(),
      dueDate: asgDueDate,
      maxScore: 100,
      published: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    setAsgTitle('');
    setAsgInstructions('');
    setStatusMsg('Assignment created!');
    void fetchAllAssignmentsForCourse(selectedCourseId).then(setAssignments);
  };

  const handleGradeSubmission = async (sub: AssignmentSubmission, score: number, feedback: string) => {
    if (!firebaseUser) {
      setStatusMsg('Connect your invited Google Faculty account below to grade live submissions.');
      return;
    }
    await updateDoc(doc(db, 'assignment_submissions', sub.id), {
      status: 'Reviewed',
      score,
      feedback,
      teacherUid: actorUid,
      updatedAt: serverTimestamp(),
    });
    setSubmissions((prev) =>
      prev.map((s) => (s.id === sub.id ? { ...s, status: 'Reviewed', score, feedback } : s)),
    );
    setStatusMsg(`Graded ${sub.studentName}'s submission.`);
  };

  const handleGenerateQuizDraft = async () => {
    if (!quizTopic.trim()) return;
    setAiQuizBusy(true);
    try {
      const res = await apiFetch<{ draft: { title: string; questions: QuizQuestion[] } }>('/api/ai/generate-quiz', {
        method: 'POST',
        body: JSON.stringify({ topic: quizTopic, difficulty: quizDifficulty, count: 4 }),
      });
      setDraftQuiz(res.draft);
      setStatusMsg('AI Draft Quiz generated! Review the questions below before publishing.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Quiz generator unavailable.');
    } finally {
      setAiQuizBusy(false);
    }
  };

  const handlePublishQuizDraft = async () => {
    if (!selectedCourseId || !draftQuiz) return;
    if (!firebaseUser) {
      setStatusMsg('Connect your invited Google Faculty account below to publish live quizzes.');
      return;
    }
    const id = makeDocId('quiz');
    await setDoc(doc(db, 'quizzes', id), {
      courseId: selectedCourseId,
      teacherUid: actorUid,
      title: draftQuiz.title,
      difficulty: quizDifficulty,
      questions: draftQuiz.questions,
      published: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    setDraftQuiz(null);
    setQuizTopic('');
    setStatusMsg('Quiz approved & published to students!');
    void fetchQuizzes().then(setQuizzes);
  };

  const handleMarkAttendance = async (enr: Enrollment, status: 'Present' | 'Absent' | 'Late') => {
    if (!firebaseUser) {
      setStatusMsg('Connect your invited Google Faculty account below to record live attendance.');
      return;
    }
    const id = makeDocId('att');
    await setDoc(doc(db, 'attendance', id), {
      batchId: enr.batchId,
      courseId: enr.courseId,
      studentUid: enr.studentUid,
      studentName: enr.studentName,
      teacherUid: actorUid,
      sessionDate,
      status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    setStatusMsg(`Marked ${enr.studentName} as ${status} for ${sessionDate}.`);
  };

  const handleIssueCertificate = async (enr: Enrollment) => {
    if (!account) return;
    if (!firebaseUser) {
      setStatusMsg('Connect your invited Google Faculty account above to issue live certificates.');
      return;
    }
    const certCode = `NSXJ-CERT-${Math.floor(100000 + Math.random() * 900000)}`;
    await setDoc(doc(db, 'certificates', certCode), {
      certificateCode: certCode,
      recipientUid: enr.studentUid,
      recipientName: enr.studentName,
      title: 'Certificate of Achievement',
      courseOrEventTitle: enr.courseTitle,
      issuedBy: account.displayName,
      issuedDate: new Date().toISOString().slice(0, 10),
      status: 'Issued',
      createdAt: serverTimestamp(),
    });
    setStatusMsg(`Issued verifiable certificate ${certCode} to ${enr.studentName}!`);
  };

  const handleGenerateInsights = async () => {
    setInsightsBusy(true);
    try {
      const avgProgress =
        enrollments.length > 0
          ? Math.round(enrollments.reduce((s, e) => s + e.progressPercent, 0) / enrollments.length)
          : 0;
      const res = await apiFetch<{ insights: string }>('/api/ai/performance-insights', {
        method: 'POST',
        body: JSON.stringify({
          metrics: {
            totalEnrollments: enrollments.length,
            averageProgressPercent: avgProgress,
            totalSubmissions: submissions.length,
            reviewedSubmissions: submissions.filter((s) => s.status === 'Reviewed').length,
          },
        }),
      });
      setInsightsText(res.insights);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to generate insights.');
    } finally {
      setInsightsBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFF] text-[#334155]">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 sm:h-24 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" className="flex items-center shrink-0">
              <img src={OFFICIAL_LOGO_URL} alt="NATTON SkillX Junior" className="h-12 sm:h-16 w-auto object-contain shrink-0" referrerPolicy="no-referrer" />
            </Link>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#086A9D] hidden md:inline shrink-0 border-l border-slate-200 pl-3">
              Teacher Portal
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {isAdmin && (
              <Link to="/admin" className="px-3 py-2 rounded-xl bg-[#101641] text-white text-xs font-semibold">
                Admin Dashboard
              </Link>
            )}
            <button
              type="button"
              onClick={async () => {
                const target = isAdmin ? '/login' : '/teacher-login';
                await logout();
                navigate(target);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-[#101641]"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {!firebaseLinked && (
          <div className="rounded-2xl bg-[#FFF7ED] border border-orange-200 px-4 py-3 text-xs text-[#101641] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span>
              Faculty Portal Session Active ({account?.email}). AI Lesson &amp; Quiz Generators are ready; connect an invited Google account to write live attendance/grades to Firestore.
            </span>
            <button
              type="button"
              onClick={() => void signInWithGoogle().catch((e) => setStatusMsg(e instanceof Error ? e.message : 'Unable to connect Google'))}
              className="px-3.5 py-2 rounded-xl bg-[#F47B20] text-white font-semibold shrink-0"
            >
              Connect Google Faculty
            </button>
          </div>
        )}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200 p-6">
          <div>
            <h1 className="text-2xl font-bold text-[#101641] font-['Fredoka',sans-serif]">
              Mentor Workspace — {account?.displayName}
            </h1>
            <p className="text-xs text-slate-500">
              Manage assigned batches, mark attendance, author lessons, review projects, and issue certificates.
            </p>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Active Course Context</label>
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {statusMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex justify-between">
            <span>{statusMsg}</span>
            <button type="button" onClick={() => setStatusMsg('')} className="text-xs font-semibold underline">
              Close
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'batches' as const, label: 'Batches & Attendance', Icon: Users },
            { id: 'lessons' as const, label: 'Lessons + AI Author', Icon: BookOpen },
            { id: 'assignments' as const, label: 'Assignments & Grading', Icon: ClipboardCheck },
            { id: 'quizzes' as const, label: 'Quizzes + AI Draft', Icon: Sparkles },
            { id: 'insights' as const, label: 'Insights & Certificates', Icon: Award },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold ${
                tab === id
                  ? 'bg-[#086A9D] text-white'
                  : 'bg-white border border-slate-200 text-[#101641]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {tab === 'batches' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
              <h2 className="font-bold text-[#101641] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#086A9D]" />
                Batches ({batches.length})
              </h2>
              {batches.map((b) => (
                <div key={b.id} className="p-3.5 rounded-xl bg-[#F8FAFF] border border-slate-200 text-xs space-y-1">
                  <div className="font-bold text-[#101641]">{b.name}</div>
                  <div>{b.courseTitle} · {b.mode}</div>
                  <div className="text-slate-500">{b.scheduleDays} · {b.scheduleTime}</div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-[#101641]">Student Roster & Attendance</h2>
                <input
                  type="date"
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              {enrollments.length === 0 ? (
                <p className="text-sm text-slate-500">No enrolled students yet.</p>
              ) : (
                enrollments.map((enr) => (
                  <div key={enr.id} className="p-3.5 rounded-xl bg-[#F8FAFF] border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-bold text-[#101641]">{enr.studentName}</div>
                      <div className="text-slate-500">{enr.courseTitle} · Progress: {enr.progressPercent}%</div>
                    </div>
                    <div className="flex gap-1.5">
                      {(['Present', 'Late', 'Absent'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => void handleMarkAttendance(enr, st)}
                          className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:border-[#086A9D] font-semibold"
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'lessons' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleSaveLesson} className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-bold text-[#101641]">Create Course Lesson</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  placeholder="Lesson Title"
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  required
                  value={lessonModule}
                  onChange={(e) => setLessonModule(e.target.value)}
                  placeholder="Module Name"
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={aiLessonBusy || !lessonTitle.trim()}
                  onClick={() => void handleGenerateLessonAi()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#35C5E6]/20 text-[#101641] text-xs font-semibold disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {aiLessonBusy ? 'Generating Draft...' : 'Draft with AI Lesson Generator'}
                </button>
              </div>
              <textarea
                rows={8}
                required
                value={lessonBody}
                onChange={(e) => setLessonBody(e.target.value)}
                placeholder="Lesson explanation, activity steps, and practice questions..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#086A9D] text-white text-sm font-semibold">
                Save & Publish Lesson
              </button>
            </form>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
              <h2 className="font-bold text-[#101641]">Published Lessons ({lessons.length})</h2>
              {lessons.map((l) => (
                <div key={l.id} className="p-3 rounded-xl bg-[#F8FAFF] border border-slate-200 text-xs">
                  <div className="text-slate-500">{l.moduleTitle}</div>
                  <div className="font-bold text-[#101641]">{l.title}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'assignments' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleCreateAssignment} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-bold text-[#101641]">Post New Assignment</h2>
              <input
                type="text"
                required
                value={asgTitle}
                onChange={(e) => setAsgTitle(e.target.value)}
                placeholder="Assignment Title"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="date"
                required
                value={asgDueDate}
                onChange={(e) => setAsgDueDate(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <textarea
                rows={4}
                required
                value={asgInstructions}
                onChange={(e) => setAsgInstructions(e.target.value)}
                placeholder="Clear step-by-step instructions..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#086A9D] text-white text-sm font-semibold">
                Publish Assignment
              </button>
              <div className="pt-3 border-t border-slate-100 text-xs text-slate-500">
                Active assignments in course: {assignments.length}
              </div>
            </form>

            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-bold text-[#101641]">Student Submissions ({submissions.length})</h2>
              {submissions.length === 0 ? (
                <p className="text-sm text-slate-500">No submissions waiting for review.</p>
              ) : (
                submissions.map((sub) => (
                  <div key={sub.id} className="p-4 rounded-xl bg-[#F8FAFF] border border-slate-200 space-y-2 text-xs">
                    <div className="flex justify-between font-bold text-[#101641]">
                      <span>{sub.studentName}</span>
                      <span>{sub.status}</span>
                    </div>
                    <p className="text-slate-700">{sub.submissionText}</p>
                    {sub.projectUrl && (
                      <a href={sub.projectUrl} target="_blank" rel="noopener noreferrer" className="text-[#086A9D] underline block">
                        {sub.projectUrl}
                      </a>
                    )}
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleGradeSubmission(sub, 95, 'Great practical creativity and effort!')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                      >
                        Approve (95/100)
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleGradeSubmission(sub, 75, 'Good attempt — please refine and resubmit.')}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold"
                      >
                        Review (75/100)
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'quizzes' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-bold text-[#101641] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#F47B20]" />
                AI Quiz Draft Generator (Teacher Approval Required)
              </h2>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={quizTopic}
                  onChange={(e) => setQuizTopic(e.target.value)}
                  placeholder="Topic (e.g. Prompt Engineering Basics)"
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <select
                  value={quizDifficulty}
                  onChange={(e) => setQuizDifficulty(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
                <button
                  type="button"
                  disabled={aiQuizBusy || !quizTopic.trim()}
                  onClick={() => void handleGenerateQuizDraft()}
                  className="px-4 py-2 rounded-xl bg-[#086A9D] text-white text-xs font-semibold disabled:opacity-50"
                >
                  {aiQuizBusy ? 'Generating...' : 'Generate Draft'}
                </button>
              </div>

              {draftQuiz && (
                <div className="p-4 rounded-2xl bg-[#F8FAFF] border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-[#101641]">{draftQuiz.title} (Draft)</h3>
                    <button
                      type="button"
                      onClick={() => void handlePublishQuizDraft()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve & Publish Quiz
                    </button>
                  </div>
                  {draftQuiz.questions.map((q, idx) => (
                    <div key={idx} className="text-xs p-3 rounded-xl bg-white border border-slate-200">
                      <div className="font-semibold text-[#101641] mb-1">{idx + 1}. {q.prompt}</div>
                      <div className="text-slate-600">Options: {q.options.join(' | ')} (Correct #{q.correctIndex + 1})</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
              <h2 className="font-bold text-[#101641]">Published Quizzes ({quizzes.length})</h2>
              {quizzes.map((qz) => (
                <div key={qz.id} className="p-3 rounded-xl bg-[#F8FAFF] border border-slate-200 text-xs">
                  <div className="font-bold text-[#101641]">{qz.title}</div>
                  <div className="text-slate-500">{qz.questions.length} questions · {qz.difficulty}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'insights' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-bold text-[#101641]">AI Performance Summary Insights</h2>
              <p className="text-xs text-slate-500">
                Advisory summary based on aggregated batch progress (all grading & certificate decisions remain strictly teacher-controlled).
              </p>
              <button
                type="button"
                disabled={insightsBusy}
                onClick={() => void handleGenerateInsights()}
                className="px-4 py-2 rounded-xl bg-[#086A9D] text-white text-xs font-semibold"
              >
                {insightsBusy ? 'Analyzing...' : 'Generate Insights'}
              </button>
              {insightsText && (
                <div className="p-4 rounded-xl bg-[#F8FAFF] border border-slate-200 text-sm whitespace-pre-line">
                  {insightsText}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
              <h2 className="font-bold text-[#101641]">Certificate Eligibility & Issuance</h2>
              {enrollments.length === 0 ? (
                <p className="text-sm text-slate-500">No enrolled learners yet.</p>
              ) : (
                enrollments.map((enr) => (
                  <div key={enr.id} className="p-3.5 rounded-xl bg-[#F8FAFF] border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-[#101641]">{enr.studentName}</div>
                      <div className="text-slate-500">{enr.courseTitle} · {enr.progressPercent}%</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleIssueCertificate(enr)}
                      className="px-3 py-1.5 rounded-xl bg-[#101641] text-white font-semibold"
                    >
                      Issue Certificate
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
