import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { where, doc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import {
  Award,
  Bell,
  BookOpen,
  Bot,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Download,
  LogOut,
  Send,
  Sparkles,
  Star,
} from 'lucide-react';
import { db } from '../lib/firebase.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { OFFICIAL_LOGO_URL } from '../data/seedCatalog.ts';
import {
  apiFetch,
  downloadCertificatePdf,
  fetchAllAssignmentsForCourse,
  fetchBatches,
  fetchCourseLessons,
  fetchQuizzes,
  fetchScopedDocs,
  makeDocId,
} from '../services/firestoreService.ts';
import type {
  Assignment,
  AssignmentSubmission,
  AttendanceRecord,
  Batch,
  CertificateRecord,
  CourseLesson,
  Enrollment,
  Quiz,
} from '../types/platform.ts';

interface InAppNotification {
  id: string;
  title: string;
  body: string;
  read: boolean;
}

export function StudentPortalPage() {
  const { firebaseUser, account, privateProfile, logout } = useAuth();
  const [tab, setTab] = useState<'learning' | 'assignments' | 'quizzes' | 'tutor' | 'achievements'>('learning');
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedEnrollment, setSelectedEnrollment] = useState<Enrollment | null>(null);
  const [lessons, setLessons] = useState<CourseLesson[]>([]);
  const [activeLesson, setActiveLesson] = useState<CourseLesson | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  // Assignment submission form
  const [submittingAssignmentId, setSubmittingAssignmentId] = useState('');
  const [submissionText, setSubmissionText] = useState('');
  const [projectUrl, setProjectUrl] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Quiz taking state
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizResult, setQuizResult] = useState<{ score: number; total: number } | null>(null);

  // RoboX AI Tutor state
  const [tutorLang, setTutorLang] = useState<'English' | 'Kannada'>('English');
  const [tutorTopic, setTutorTopic] = useState('AI & Coding Basics');
  const [tutorQuestion, setTutorQuestion] = useState('');
  const [tutorHistory, setTutorHistory] = useState<{ q: string; a: string }[]>([]);
  const [tutorBusy, setTutorBusy] = useState(false);

  const loadStudentData = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [enr, bList, subs, att, certs, notifs] = await Promise.all([
        fetchScopedDocs<Enrollment>('enrollments', [where('studentUid', '==', firebaseUser.uid)]),
        fetchBatches(),
        fetchScopedDocs<AssignmentSubmission>('assignment_submissions', [where('studentUid', '==', firebaseUser.uid)]),
        fetchScopedDocs<AttendanceRecord>('attendance', [where('studentUid', '==', firebaseUser.uid)]),
        fetchScopedDocs<CertificateRecord>('certificates', [where('recipientUid', '==', firebaseUser.uid)]),
        fetchScopedDocs<InAppNotification>('notifications', [where('recipientUid', '==', firebaseUser.uid)]),
      ]);
      setEnrollments(enr);
      setBatches(bList);
      setSubmissions(subs);
      setAttendance(att);
      setCertificates(certs);
      setNotifications(notifs);
      if (enr.length > 0) {
        setSelectedEnrollment(enr[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStudentData();
  }, [firebaseUser?.uid]);

  useEffect(() => {
    if (!selectedEnrollment) return;
    void fetchCourseLessons(selectedEnrollment.courseId).then((list) => {
      const pub = list.filter((l) => l.published);
      setLessons(pub);
      if (pub.length > 0) setActiveLesson(pub[0]);
    });
    void fetchAllAssignmentsForCourse(selectedEnrollment.courseId).then((list) =>
      setAssignments(list.filter((a) => a.published)),
    );
    void fetchQuizzes().then((list) =>
      setQuizzes(list.filter((q) => q.published && q.courseId === selectedEnrollment.courseId)),
    );
  }, [selectedEnrollment?.id]);

  const handleMarkLessonComplete = async (lesson: CourseLesson) => {
    if (!selectedEnrollment || selectedEnrollment.status !== 'active') return;
    const prevIds = selectedEnrollment.completedLessonIds || [];
    if (prevIds.includes(lesson.id)) return;
    const nextIds = [...prevIds, lesson.id];
    const totalCount = Math.max(lessons.length, 1);
    const nextProgress = Math.min(100, Math.round((nextIds.length / totalCount) * 100));
    const nextStars = (selectedEnrollment.stars || 0) + 10;
    const nextBadges = Array.from(
      new Set([
        ...(selectedEnrollment.badges || []),
        nextIds.length >= 1 ? 'First Lesson Explorer' : '',
        nextProgress === 100 ? 'Course Milestone Star' : '',
      ].filter(Boolean)),
    );

    await updateDoc(doc(db, 'enrollments', selectedEnrollment.id), {
      completedLessonIds: nextIds,
      progressPercent: nextProgress,
      stars: nextStars,
      badges: nextBadges,
      updatedAt: serverTimestamp(),
    });

    const updated = {
      ...selectedEnrollment,
      completedLessonIds: nextIds,
      progressPercent: nextProgress,
      stars: nextStars,
      badges: nextBadges,
    };
    setSelectedEnrollment(updated);
    setEnrollments((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    setStatusMessage(`Lesson marked complete! +10 learning stars awarded.`);
  };

  const handleSubmitAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !account || !selectedEnrollment || !submittingAssignmentId) return;
    const id = makeDocId('sub');
    await setDoc(doc(db, 'assignment_submissions', id), {
      assignmentId: submittingAssignmentId,
      courseId: selectedEnrollment.courseId,
      studentUid: firebaseUser.uid,
      studentName: account.displayName,
      submissionText: submissionText.trim(),
      projectUrl: projectUrl.trim(),
      status: 'Submitted',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    setSubmissions((prev) => [
      ...prev,
      {
        id,
        assignmentId: submittingAssignmentId,
        courseId: selectedEnrollment.courseId,
        studentUid: firebaseUser.uid,
        studentName: account.displayName,
        submissionText: submissionText.trim(),
        projectUrl: projectUrl.trim(),
        status: 'Submitted',
      },
    ]);
    setSubmittingAssignmentId('');
    setSubmissionText('');
    setProjectUrl('');
    setStatusMessage('Assignment submitted for mentor review!');
  };

  const handleSubmitQuiz = async () => {
    if (!firebaseUser || !activeQuiz) return;
    let score = 0;
    const ansArray: number[] = [];
    activeQuiz.questions.forEach((q, idx) => {
      const chosen = quizAnswers[idx] ?? -1;
      ansArray.push(chosen);
      if (chosen === q.correctIndex) score += 1;
    });
    const attemptId = makeDocId('qatt');
    await setDoc(doc(db, 'quiz_attempts', attemptId), {
      quizId: activeQuiz.id,
      courseId: activeQuiz.courseId,
      studentUid: firebaseUser.uid,
      score,
      totalQuestions: activeQuiz.questions.length,
      answers: ansArray,
      createdAt: serverTimestamp(),
    });
    setQuizResult({ score, total: activeQuiz.questions.length });
  };

  const handleAskTutor = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = tutorQuestion.trim();
    if (!q) return;
    setTutorBusy(true);
    setTutorQuestion('');
    try {
      const res = await apiFetch<{ reply: string }>('/api/ai/tutor', {
        method: 'POST',
        body: JSON.stringify({
          topic: tutorTopic,
          question: q,
          language: tutorLang,
          studentClass: privateProfile?.studentClass || 'Class 4 to 12',
        }),
      });
      setTutorHistory((prev) => [...prev, { q, a: res.reply }]);
    } catch (err) {
      setTutorHistory((prev) => [
        ...prev,
        { q, a: err instanceof Error ? err.message : 'RoboX is currently unavailable.' },
      ]);
    } finally {
      setTutorBusy(false);
    }
  };

  const totalStars = enrollments.reduce((acc, e) => acc + (e.stars || 0), 0);
  const presentCount = attendance.filter((a) => a.status === 'Present' || a.status === 'Late').length;
  const activeBatch = batches.find((b) => b.id === selectedEnrollment?.batchId);

  return (
    <div className="min-h-screen bg-[#F8FAFF] text-[#334155]">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-20 sm:h-24 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link to="/">
              <img src={OFFICIAL_LOGO_URL} alt="NATTON SkillX Junior" className="h-14 sm:h-16 w-auto object-contain" referrerPolicy="no-referrer" />
            </Link>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#086A9D] hidden sm:inline">
              Student Learning Portal
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/playground" className="px-3 py-1.5 rounded-xl bg-[#F47B20]/10 text-[#F47B20] text-xs font-semibold">
              Open Playground
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-[#101641] hover:bg-slate-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        {/* Welcome Banner */}
        <div className="bg-[#101641] text-white rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#35C5E6]/20 border border-[#35C5E6]/40 flex items-center justify-center shrink-0">
              <Bot className="w-8 h-8 text-[#35C5E6]" />
            </div>
            <div>
              <p className="text-xs text-[#35C5E6] font-semibold uppercase tracking-wider mb-1">
                Welcome Back, Young Innovator
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold font-['Fredoka',sans-serif]">
                Hello, {account?.displayName || 'Learner'}!
              </h1>
              <p className="text-sm text-slate-300 mt-1">
                Explore your lessons, practice with RoboX AI Tutor, and earn learning stars at your own pace.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center shrink-0">
            <div className="bg-white/10 rounded-2xl px-4 py-3">
              <div className="text-xl font-bold text-[#F5CB36] tabular-nums">{totalStars}</div>
              <div className="text-[11px] text-slate-300">Learning Stars</div>
            </div>
            <div className="bg-white/10 rounded-2xl px-4 py-3">
              <div className="text-xl font-bold text-[#A4CF39] tabular-nums">{enrollments.length}</div>
              <div className="text-[11px] text-slate-300">Enrolled Tracks</div>
            </div>
            <div className="bg-white/10 rounded-2xl px-4 py-3">
              <div className="text-xl font-bold text-[#35C5E6] tabular-nums">{certificates.length}</div>
              <div className="text-[11px] text-slate-300">Certificates</div>
            </div>
          </div>
        </div>

        {statusMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center justify-between">
            <span>{statusMessage}</span>
            <button type="button" onClick={() => setStatusMessage('')} className="text-xs font-semibold underline">
              Dismiss
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'learning' as const, label: 'Lessons & Schedule', Icon: BookOpen },
            { id: 'assignments' as const, label: 'Assignments', Icon: ClipboardCheck },
            { id: 'quizzes' as const, label: 'Quizzes', Icon: Sparkles },
            { id: 'tutor' as const, label: 'Ask RoboX AI Tutor', Icon: Bot },
            { id: 'achievements' as const, label: 'Badges & Certificates', Icon: Award },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                tab === id
                  ? 'bg-[#086A9D] text-white'
                  : 'bg-white border border-slate-200 text-[#101641] hover:border-[#086A9D]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-600">
            Loading your learning workspace...
          </div>
        ) : enrollments.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 text-center max-w-2xl mx-auto">
            <Code2 className="w-10 h-10 text-[#086A9D] mx-auto mb-3" />
            <h2 className="text-xl font-bold text-[#101641] mb-2">No Active Course Enrollment Yet</h2>
            <p className="text-sm text-slate-600 mb-6">
              Once your admission is approved and activated by a NATTON SkillX Junior coordinator, your lessons, schedule, and assignments will appear here automatically. Meanwhile, try our Playground or Ask RoboX AI Tutor!
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/admission" className="px-5 py-2.5 rounded-xl bg-[#086A9D] text-white text-sm font-semibold">
                Apply for Admission
              </Link>
              <Link to="/playground" className="px-5 py-2.5 rounded-xl border border-slate-300 text-[#101641] text-sm font-semibold">
                Try Coding Playground
              </Link>
            </div>
          </div>
        ) : (
          <>
            {enrollments.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {enrollments.map((enr) => (
                  <button
                    key={enr.id}
                    type="button"
                    onClick={() => setSelectedEnrollment(enr)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold ${
                      selectedEnrollment?.id === enr.id
                        ? 'bg-[#101641] text-white'
                        : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    {enr.courseTitle} ({enr.progressPercent}%)
                  </button>
                ))}
              </div>
            )}

            {tab === 'learning' && selectedEnrollment && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-4 space-y-4">
                  <div className="bg-white rounded-2xl border border-slate-200 p-5">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-[#086A9D]">Course Progress</span>
                      <span className="text-sm font-bold text-[#101641] tabular-nums">
                        {selectedEnrollment.progressPercent}%
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden mb-4">
                      <div
                        className="h-full bg-[#35C5E6] transition-all"
                        style={{ width: `${selectedEnrollment.progressPercent}%` }}
                      />
                    </div>

                    {activeBatch && (
                      <div className="p-3.5 rounded-xl bg-[#F8FAFF] border border-slate-200 text-xs space-y-1">
                        <div className="font-bold text-[#101641] flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#086A9D]" />
                          {activeBatch.name}
                        </div>
                        <div>{activeBatch.scheduleDays} · {activeBatch.scheduleTime}</div>
                        <div>Mode: {activeBatch.mode} {activeBatch.location ? `(${activeBatch.location})` : ''}</div>
                        {activeBatch.meetingLink && (
                          <a
                            href={activeBatch.meetingLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block mt-1 font-semibold text-[#086A9D] underline"
                          >
                            Join Live Class Link →
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                    <h2 className="font-bold text-[#101641] text-sm mb-2">Lessons ({lessons.length})</h2>
                    {lessons.length === 0 ? (
                      <p className="text-xs text-slate-500">Your teacher has not published lessons yet.</p>
                    ) : (
                      lessons.map((l) => {
                        const done = selectedEnrollment.completedLessonIds?.includes(l.id);
                        return (
                          <button
                            key={l.id}
                            type="button"
                            onClick={() => setActiveLesson(l)}
                            className={`w-full text-left p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                              activeLesson?.id === l.id
                                ? 'border-[#086A9D] bg-[#F8FAFF]'
                                : 'border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <div>
                              <div className="text-[11px] text-slate-500">{l.moduleTitle}</div>
                              <div className="font-semibold text-[#101641]">{l.title}</div>
                            </div>
                            {done && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
                  {activeLesson ? (
                    <div className="space-y-4">
                      <div className="text-xs font-semibold uppercase text-[#086A9D]">
                        {activeLesson.moduleTitle} · {activeLesson.contentType}
                      </div>
                      <h2 className="text-2xl font-bold text-[#101641]">{activeLesson.title}</h2>
                      {activeLesson.videoUrl && (
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                          Lesson Resource Link:{' '}
                          <a href={activeLesson.videoUrl} target="_blank" rel="noopener noreferrer" className="text-[#086A9D] font-semibold underline">
                            {activeLesson.videoUrl}
                          </a>
                        </div>
                      )}
                      <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                        {activeLesson.body}
                      </div>
                      <div className="pt-4 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => void handleMarkLessonComplete(activeLesson)}
                          disabled={selectedEnrollment.completedLessonIds?.includes(activeLesson.id)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#086A9D] hover:bg-[#101641] text-white text-sm font-semibold disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          {selectedEnrollment.completedLessonIds?.includes(activeLesson.id)
                            ? 'Completed (+10 Stars Earned)'
                            : 'Mark Lesson Complete'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12 text-slate-500 text-sm">
                      Select a lesson from the left panel to begin studying.
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'assignments' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-4">
                  <h2 className="text-lg font-bold text-[#101641]">Course Assignments</h2>
                  {assignments.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-500">
                      No assignments posted for this course yet.
                    </div>
                  ) : (
                    assignments.map((asg) => {
                      const sub = submissions.find((s) => s.assignmentId === asg.id);
                      return (
                        <div key={asg.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                          <div className="flex items-center justify-between">
                            <h3 className="font-bold text-[#101641]">{asg.title}</h3>
                            <span className="text-xs font-semibold text-[#086A9D]">
                              Due {asg.dueDate} · Max {asg.maxScore}
                            </span>
                          </div>
                          <p className="text-sm text-slate-600 whitespace-pre-line">{asg.instructions}</p>
                          {sub ? (
                            <div className="p-3 rounded-xl bg-[#F8FAFF] border border-slate-200 text-xs space-y-1">
                              <div className="font-semibold text-[#101641]">
                                Status: {sub.status} {sub.score !== undefined ? `· Score: ${sub.score}/${asg.maxScore}` : ''}
                              </div>
                              {sub.feedback && <div className="text-slate-600">Teacher Feedback: {sub.feedback}</div>}
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSubmittingAssignmentId(asg.id)}
                              className="mt-2 px-4 py-2 rounded-xl bg-[#086A9D] text-white text-xs font-semibold"
                            >
                              Submit Work
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="lg:col-span-5">
                  {submittingAssignmentId && (
                    <form onSubmit={handleSubmitAssignment} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                      <h3 className="font-bold text-[#101641]">Submit Assignment Solution</h3>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Your Solution / Summary *</label>
                        <textarea
                          rows={5}
                          required
                          value={submissionText}
                          onChange={(e) => setSubmissionText(e.target.value)}
                          placeholder="Explain what you built or paste your code/notes..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Project Link (Optional)</label>
                        <input
                          type="url"
                          value={projectUrl}
                          onChange={(e) => setProjectUrl(e.target.value)}
                          placeholder="https://..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#086A9D] text-white text-xs font-semibold">
                          Submit to Mentor
                        </button>
                        <button
                          type="button"
                          onClick={() => setSubmittingAssignmentId('')}
                          className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            )}

            {tab === 'quizzes' && (
              <div className="space-y-4">
                {activeQuiz ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-2xl space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold text-[#101641]">{activeQuiz.title}</h2>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveQuiz(null);
                          setQuizResult(null);
                          setQuizAnswers({});
                        }}
                        className="text-xs font-semibold text-[#086A9D]"
                      >
                        ← All Quizzes
                      </button>
                    </div>
                    {activeQuiz.questions.map((q, idx) => (
                      <div key={idx} className="p-4 rounded-xl bg-[#F8FAFF] border border-slate-200 space-y-2">
                        <p className="font-semibold text-sm text-[#101641]">
                          {idx + 1}. {q.prompt}
                        </p>
                        {q.options.map((opt, oIdx) => (
                          <label key={oIdx} className="flex items-center gap-2 text-sm cursor-pointer">
                            <input
                              type="radio"
                              name={`quiz_q_${idx}`}
                              checked={quizAnswers[idx] === oIdx}
                              onChange={() => setQuizAnswers((p) => ({ ...p, [idx]: oIdx }))}
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    ))}
                    {quizResult ? (
                      <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold text-sm">
                        Quiz Submitted! Score: {quizResult.score} / {quizResult.total}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleSubmitQuiz()}
                        className="px-6 py-2.5 rounded-xl bg-[#086A9D] text-white text-sm font-semibold"
                      >
                        Submit Quiz
                      </button>
                    )}
                  </div>
                ) : quizzes.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-500">
                    No quizzes published for this course yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {quizzes.map((qz) => (
                      <div key={qz.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between">
                        <div>
                          <h3 className="font-bold text-[#101641]">{qz.title}</h3>
                          <p className="text-xs text-slate-500">
                            {qz.questions.length} questions · {qz.difficulty || 'Beginner'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveQuiz(qz)}
                          className="px-4 py-2 rounded-xl bg-[#086A9D] text-white text-xs font-semibold"
                        >
                          Start Quiz
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'achievements' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <h2 className="font-bold text-[#101641] flex items-center gap-2">
                    <Star className="w-5 h-5 text-[#F5CB36]" />
                    Personal Learning Milestones & Attendance
                  </h2>
                  <p className="text-xs text-slate-500">
                    For child privacy and joyful learning, progress stars and badges are private to you and your parent/teacher (never publicly ranked against other students).
                  </p>
                  <div className="text-sm">
                    <strong>Attendance Sessions Present:</strong> {presentCount} / {attendance.length}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(selectedEnrollment?.badges || []).length === 0 ? (
                      <span className="text-xs text-slate-500">Complete lessons to unlock learning badges.</span>
                    ) : (
                      selectedEnrollment?.badges?.map((b) => (
                        <span key={b} className="px-3 py-1.5 rounded-xl bg-[#F8FAFF] border border-slate-200 text-xs font-semibold text-[#101641]">
                          {b}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <h2 className="font-bold text-[#101641] flex items-center gap-2">
                    <Award className="w-5 h-5 text-[#086A9D]" />
                    Issued Certificates ({certificates.length})
                  </h2>
                  {certificates.length === 0 ? (
                    <p className="text-xs text-slate-500">Certificates appear here once approved by your instructor.</p>
                  ) : (
                    certificates.map((cert) => (
                      <div key={cert.id} className="p-4 rounded-xl bg-[#F8FAFF] border border-slate-200 flex items-center justify-between gap-4">
                        <div>
                          <div className="font-bold text-sm text-[#101641]">{cert.title}</div>
                          <div className="text-xs text-slate-500">
                            {cert.courseOrEventTitle} · ID: {cert.certificateCode}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => downloadCertificatePdf(cert)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#101641] text-white text-xs font-semibold"
                        >
                          <Download className="w-3.5 h-3.5" />
                          PDF
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* RoboX AI Tutor available anytime for logged-in student */}
        {tab === 'tutor' && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 max-w-3xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[#101641] flex items-center gap-2">
                  <Bot className="w-6 h-6 text-[#086A9D]" />
                  RoboX — AI Learning Assistant
                </h2>
                <p className="text-xs text-slate-500">
                  Ask coding, AI, or smart automation doubts safely in English or Kannada!
                </p>
              </div>
              <div className="flex gap-2">
                {(['English', 'Kannada'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setTutorLang(lang)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
                      tutorLang === lang
                        ? 'bg-[#101641] text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto p-4 rounded-2xl bg-[#F8FAFF] border border-slate-200">
              {tutorHistory.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Try asking: &ldquo;Explain what a neural network is using a school example&rdquo; or &ldquo;How does a loop work in Python?&rdquo;
                </p>
              ) : (
                tutorHistory.map((item, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#101641]">You: {item.q}</div>
                    <div className="text-sm text-slate-700 bg-white p-3 rounded-xl border border-slate-200 whitespace-pre-line">
                      {item.a}
                    </div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAskTutor} className="space-y-3">
              <input
                type="text"
                value={tutorTopic}
                onChange={(e) => setTutorTopic(e.target.value)}
                placeholder="Topic (e.g. Python Loops, Smart Rover Sensors)"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={tutorQuestion}
                  onChange={(e) => setTutorQuestion(e.target.value)}
                  placeholder={`Ask RoboX in ${tutorLang}...`}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <button
                  type="submit"
                  disabled={tutorBusy}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#086A9D] text-white text-sm font-semibold disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  {tutorBusy ? 'Thinking...' : 'Ask'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Notifications Strip */}
        {notifications.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h2 className="text-sm font-bold text-[#101641] flex items-center gap-2 mb-3">
              <Bell className="w-4 h-4 text-[#F47B20]" />
              Recent Notifications
            </h2>
            <div className="space-y-2">
              {notifications.slice(0, 5).map((n) => (
                <div key={n.id} className="flex items-center justify-between gap-4 text-xs p-3 rounded-xl bg-[#F8FAFF]">
                  <div>
                    <div className="font-semibold text-[#101641]">{n.title}</div>
                    <div className="text-slate-600">{n.body}</div>
                  </div>
                  {!n.read && (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateDoc(doc(db, 'notifications', n.id), { read: true });
                        setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
                      }}
                      className="text-[#086A9D] font-semibold shrink-0"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
