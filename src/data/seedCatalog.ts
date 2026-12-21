import type {
  Batch,
  BlogPost,
  Course,
  FaqItem,
  JuniorEvent,
  MediaFile,
  PricingPlanConfig,
  SeoSettingsConfig,
  SlotConfig,
} from '../types/platform.ts';

export const OFFICIAL_LOGO_URL = '/assets/aistudio/skillx_junior__1__aa8762b5.png';

export const GENERATED_ILLUSTRATIONS = {
  aboutUniverse: '/src/assets/images/about_junior_universe_1796795482841.jpg',
  aiExplorerCreator: '/src/assets/images/track_ai_explorer_1796795484034.jpg',
  aiExplorer: '/src/assets/images/track_ai_explorer_1796795484034.jpg',
  aiCreator: '/src/assets/images/track_ai_creator_1796795484168.jpg',
  aiTeachers: '/src/assets/images/track_ai_teachers_1796795484571.jpg',
  schoolWorkshop: '/src/assets/images/school_workshop_campus_1796795485479.jpg',
  heroLab: '/src/assets/images/hero_cartoon_ai_lab_1796811616055.jpg',
  heroSmartRover: '/src/assets/images/hero_cartoon_robotics_rover_1796811617626.jpg',
  heroStory: '/src/assets/images/hero_cartoon_creative_story_1796811615341.jpg',
  heroCoding: '/src/assets/images/hero_cartoon_coding_future_1796811616338.jpg',
  playgroundArcade: '/src/assets/images/hero_cartoon_playground_arcade_1796812773751.jpg',
  admissionWelcome: '/src/assets/images/hero_cartoon_admission_welcome_1796812772713.jpg',
  eventsStage: '/src/assets/images/hero_cartoon_events_stage_1796812774843.jpg',
  studentShowcase: '/src/assets/images/hero_cartoon_student_showcase_1796812772524.jpg',
  storyLibrary: '/src/assets/images/hero_cartoon_story_library_1796812776038.jpg',
  guidanceCounselor: '/src/assets/images/hero_cartoon_guidance_counselor_1796812774124.jpg',
};

export interface HeroCarouselSlide {
  id: string;
  label: string;
  caption: string;
  imageUrl: string;
  alt: string;
}

const SLIDE_CATALOG: Record<string, HeroCarouselSlide> = {
  aiLab: {
    id: 'slide-ai-lab',
    label: 'AI Companion & Block Logic',
    caption: 'Friendly AI mentors and interactive visual coding puzzle labs for Class 4–12 learners',
    imageUrl: GENERATED_ILLUSTRATIONS.heroLab,
    alt: '3D animated cartoon illustration of school students and a friendly cyan AI robot exploring glowing coding blocks together',
  },
  smartRover: {
    id: 'slide-smart-rover',
    label: 'Hands-On Smart Rover Lab',
    caption: 'Build and program sensor-guided autonomous rovers with tactile AI maker activities',
    imageUrl: GENERATED_ILLUSTRATIONS.heroSmartRover,
    alt: '3D animated cartoon illustration of young Indian students building a yellow wheeled autonomous rover with blue sensors',
  },
  creativeStory: {
    id: 'slide-creative-story',
    label: 'Creative AI Storytelling',
    caption: 'Turn imagination into illustrated digital stories, space worlds, and creative designs',
    imageUrl: GENERATED_ILLUSTRATIONS.heroStory,
    alt: '3D animated cartoon illustration of students with a hovering blue AI bot creating floating rockets and illustrated storybooks',
  },
  codingFuture: {
    id: 'slide-coding-future',
    label: 'Python, Games & Future Tech',
    caption: 'Progress seamlessly from Explorer foundations to building real games and AI capstone projects',
    imageUrl: GENERATED_ILLUSTRATIONS.heroCoding,
    alt: '3D animated cartoon illustration of students high-fiving an educational robot mentor beside a floating arcade coding screen',
  },
  aboutUniverse: {
    id: 'slide-about-universe',
    label: 'Future Tech Discovery Hub',
    caption: 'Age-appropriate classrooms combining curiosity, coding foundations, and safe AI fluency',
    imageUrl: GENERATED_ILLUSTRATIONS.aboutUniverse,
    alt: '3D animated cartoon universe of young learners discovering artificial intelligence and coding tools',
  },
  aiExplorer: {
    id: 'slide-ai-explorer',
    label: 'Explorer Discovery Stage',
    caption: 'Visual block coding, logical puzzles, and guided AI curiosity for school students',
    imageUrl: GENERATED_ILLUSTRATIONS.aiExplorer,
    alt: '3D cartoon illustration of young students learning foundational AI concepts and visual programming',
  },
  aiCreator: {
    id: 'slide-ai-creator',
    label: 'Creator Builder Studio',
    caption: 'Hands-on web creation, Python logic, and creative AI workflows for confident young makers',
    imageUrl: GENERATED_ILLUSTRATIONS.aiCreator,
    alt: '3D cartoon illustration of students building digital apps and creative AI designs together',
  },
  aiTeachers: {
    id: 'slide-ai-teachers',
    label: 'AI for School Educators',
    caption: 'Practical NEP 2020 classroom workflows, lesson planning, and safe AI literacy for teachers',
    imageUrl: GENERATED_ILLUSTRATIONS.aiTeachers,
    alt: '3D animated cartoon illustration of an Indian school teacher presenting AI-assisted lessons on a smart board',
  },
  schoolWorkshop: {
    id: 'slide-school-workshop',
    label: 'On-Campus AI Innovation Labs',
    caption: 'Interactive school awareness workshops and practical AI demonstrations for students',
    imageUrl: GENERATED_ILLUSTRATIONS.schoolWorkshop,
    alt: '3D animated cartoon illustration of an Indian school innovation lab workshop with mentors and students',
  },
  playgroundArcade: {
    id: 'slide-playground-arcade',
    label: 'Interactive Logic Arcade',
    caption: 'Experiment with live logic gates, block programming, and friendly virtual robot challenges',
    imageUrl: GENERATED_ILLUSTRATIONS.playgroundArcade,
    alt: '3D cartoon illustration of students solving glowing logic gate puzzles alongside a friendly mini blue robot',
  },
  admissionWelcome: {
    id: 'slide-admission-welcome',
    label: 'Welcome to SkillX Campus',
    caption: 'Join weekday online or weekend offline cohorts in Hubballi and Bengaluru',
    imageUrl: GENERATED_ILLUSTRATIONS.admissionWelcome,
    alt: '3D cartoon illustration of smiling Indian students arriving at the AI Learning Center greeted by a cyan robot',
  },
  eventsStage: {
    id: 'slide-events-stage',
    label: 'Live Innovation Showcase',
    caption: 'Student seminars, parent info sessions, and on-campus AI awareness stages',
    imageUrl: GENERATED_ILLUSTRATIONS.eventsStage,
    alt: '3D cartoon illustration of students presenting digital projects on an auditorium workshop stage',
  },
  studentShowcase: {
    id: 'slide-student-showcase',
    label: 'Student Maker Expo',
    caption: 'Celebrate creativity with verified student apps, mini-games, and science fair prototypes',
    imageUrl: GENERATED_ILLUSTRATIONS.studentShowcase,
    alt: '3D cartoon illustration of teenagers presenting game controllers and web dashboards at a student expo',
  },
  storyLibrary: {
    id: 'slide-story-library',
    label: 'Digital Reading & AI Guides',
    caption: 'Thoughtful parent guides, NEP 2020 teaching insights, and creative storybooks',
    imageUrl: GENERATED_ILLUSTRATIONS.storyLibrary,
    alt: '3D cartoon illustration of students reading glowing digital tablets and books with a friendly AI helper bot',
  },
  guidanceCounselor: {
    id: 'slide-guidance-counselor',
    label: 'Personal Academic Guidance',
    caption: 'Warm one-on-one counseling for families choosing online or offline learning tracks',
    imageUrl: GENERATED_ILLUSTRATIONS.guidanceCounselor,
    alt: '3D cartoon illustration of Indian parents, a student, and a mentor reviewing an interactive course roadmap',
  },
};

export const HERO_CAROUSEL_SLIDES: HeroCarouselSlide[] = [
  SLIDE_CATALOG.aiLab,
  SLIDE_CATALOG.smartRover,
  SLIDE_CATALOG.creativeStory,
  SLIDE_CATALOG.codingFuture,
];

export const SCHOOL_AND_EDUCATOR_SLIDES: HeroCarouselSlide[] = [
  SLIDE_CATALOG.aiTeachers,
  SLIDE_CATALOG.eventsStage,
  SLIDE_CATALOG.creativeStory,
];

export const PAGE_HERO_SLIDES = {
  about: [SLIDE_CATALOG.aiExplorer, SLIDE_CATALOG.admissionWelcome, SLIDE_CATALOG.guidanceCounselor],
  schools: [SLIDE_CATALOG.aiTeachers, SLIDE_CATALOG.eventsStage, SLIDE_CATALOG.creativeStory],
  courses: [SLIDE_CATALOG.storyLibrary, SLIDE_CATALOG.aiLab, SLIDE_CATALOG.playgroundArcade],
  courseDetailExtras: [SLIDE_CATALOG.guidanceCounselor, SLIDE_CATALOG.admissionWelcome, SLIDE_CATALOG.aboutUniverse],
  events: [SLIDE_CATALOG.schoolWorkshop, SLIDE_CATALOG.creativeStory, SLIDE_CATALOG.admissionWelcome],
  playground: [SLIDE_CATALOG.playgroundArcade, SLIDE_CATALOG.smartRover, SLIDE_CATALOG.codingFuture],
  contact: [SLIDE_CATALOG.guidanceCounselor, SLIDE_CATALOG.schoolWorkshop, SLIDE_CATALOG.aboutUniverse],
  bookDemo: [SLIDE_CATALOG.aiCreator, SLIDE_CATALOG.guidanceCounselor, SLIDE_CATALOG.aiLab],
  admission: [SLIDE_CATALOG.admissionWelcome, SLIDE_CATALOG.aiExplorer, SLIDE_CATALOG.codingFuture],
  blogs: [SLIDE_CATALOG.creativeStory, SLIDE_CATALOG.aiTeachers, SLIDE_CATALOG.aiLab],
  blogDetailPool: [SLIDE_CATALOG.creativeStory, SLIDE_CATALOG.aiTeachers, SLIDE_CATALOG.aboutUniverse, SLIDE_CATALOG.playgroundArcade],
  projects: [SLIDE_CATALOG.studentShowcase, SLIDE_CATALOG.playgroundArcade, SLIDE_CATALOG.codingFuture],
  gallery: [SLIDE_CATALOG.aboutUniverse, SLIDE_CATALOG.eventsStage, SLIDE_CATALOG.storyLibrary],
  brochure: [SLIDE_CATALOG.codingFuture, SLIDE_CATALOG.aiCreator, SLIDE_CATALOG.storyLibrary],
  faqs: [SLIDE_CATALOG.smartRover, SLIDE_CATALOG.guidanceCounselor, SLIDE_CATALOG.aiExplorer],
  verifyCertificate: [SLIDE_CATALOG.eventsStage, SLIDE_CATALOG.studentShowcase, SLIDE_CATALOG.aiTeachers],
  migrationReport: [SLIDE_CATALOG.aiLab, SLIDE_CATALOG.schoolWorkshop, SLIDE_CATALOG.smartRover],
  legalPrivacy: [SLIDE_CATALOG.aboutUniverse, SLIDE_CATALOG.aiTeachers, SLIDE_CATALOG.guidanceCounselor],
  legalSafety: [SLIDE_CATALOG.aiExplorer, SLIDE_CATALOG.storyLibrary, SLIDE_CATALOG.admissionWelcome],
  legalTerms: [SLIDE_CATALOG.schoolWorkshop, SLIDE_CATALOG.codingFuture, SLIDE_CATALOG.eventsStage],
  legalCookies: [SLIDE_CATALOG.guidanceCounselor, SLIDE_CATALOG.aboutUniverse, SLIDE_CATALOG.aiLab],
  login: [SLIDE_CATALOG.aiTeachers, SLIDE_CATALOG.playgroundArcade, SLIDE_CATALOG.admissionWelcome],
  teacherLogin: [SLIDE_CATALOG.aiTeachers, SLIDE_CATALOG.schoolWorkshop, SLIDE_CATALOG.guidanceCounselor],
};

export const BRAND_CONTACT = {
  company: 'Natton Technologies Private Limited',
  brand: 'NATTON SkillX Junior',
  phone: '+91 7795512226',
  email: 'juniornattonskillx@gmail.com',
  website: 'https://nattonskillx.com/junior',
  instagramUrl: 'https://www.instagram.com/nattonskillxjunior/',
  facebookUrl: 'https://www.facebook.com/nattonskillxjunior',
  supportHours: 'Monday to Saturday, 9:00 AM – 6:00 PM IST',
  offices: [
    {
      city: 'Hubballi (Hubli)',
      address: 'Pride Icon Complex, Gokul Road, Hubballi, Karnataka 580030, India',
    },
    {
      city: 'Bengaluru',
      address: '1st Floor, Basavana Temple Road, MTS Colony, T. Dasarahalli, Bengaluru, Karnataka 560057, India',
    },
  ],
};

export const DEFAULT_ANNOUNCEMENT = {
  enabled: true,
  text: 'Free AI Awareness Workshops for Schools, Teachers and Students.',
  ctaLabel: 'Book Slot',
  ctaHref: '/schools',
};

export const DEFAULT_PRICING_PLANS: PricingPlanConfig[] = [
  {
    id: 'weekday-online',
    title: 'Weekday AI Classes',
    days: 'Monday to Friday',
    timing: '6:00 PM to 7:00 PM',
    mode: 'Online',
    feeInr: 1999,
    billingLabel: 'Billing cadence configured by Admin',
    durationNote: '5 live mentor-led sessions per week',
    taxNote: 'Applicable taxes shown at checkout',
    admissionOpen: true,
    discountNote: 'Sibling & school partner scholarships configurable by Admin',
  },
  {
    id: 'weekend-offline',
    title: 'Weekend AI Classes',
    days: 'Saturday and Sunday',
    timing: '6:00 PM to 8:00 PM',
    mode: 'Offline',
    feeInr: 999,
    billingLabel: 'Billing cadence configured by Admin',
    durationNote: 'Hands-on campus sessions (Hubballi & Bengaluru centers)',
    taxNote: 'Applicable taxes shown at checkout',
    admissionOpen: true,
    discountNote: 'Limited center seats per batch',
  },
];

export const DEFAULT_SLOT_CONFIG: SlotConfig = {
  weekdays: [1, 2, 3, 4, 5, 6], // Mon-Sat
  slots: ['10:00 AM', '11:30 AM', '03:30 PM', '05:00 PM', '06:30 PM'],
  holidays: [],
  maxPerSlot: 1,
  appointmentDurationMinutes: 30,
};

export interface CurriculumCategoryItem {
  id: string;
  title: string;
  shortDescription: string;
  accentHex: string;
  isDraftProposal: boolean;
  published: boolean;
  targetSlug: string;
}

export const DEFAULT_CURRICULUM_CATEGORIES: CurriculumCategoryItem[] = [
  {
    id: 'cat-ai-genai',
    title: 'Artificial Intelligence and Generative AI',
    shortDescription: 'Understand how smart systems learn, generate ideas, and assist safely in daily life.',
    accentHex: '#35C5E6',
    isDraftProposal: true,
    published: true,
    targetSlug: 'ai-explorer-creator',
  },
  {
    id: 'cat-coding',
    title: 'Coding and Programming',
    shortDescription: 'Build logical thinking from Scratch visual blocks to structured Python programming.',
    accentHex: '#F47B20',
    isDraftProposal: true,
    published: true,
    targetSlug: 'proposed-class-8-10-ai-builder',
  },
  {
    id: 'cat-creativity',
    title: 'AI Creativity and Digital Designing',
    shortDescription: 'Create posters, stories, and multimedia presentations responsibly with creative AI tools.',
    accentHex: '#F5CB36',
    isDraftProposal: true,
    published: true,
    targetSlug: 'ai-explorer-creator',
  },
  {
    id: 'cat-web-game',
    title: 'Website, App and Game Development',
    shortDescription: 'Design interactive web pages, mini-games, and practical student web applications.',
    accentHex: '#F15B40',
    isDraftProposal: true,
    published: true,
    targetSlug: 'proposed-class-8-10-ai-builder',
  },
  {
    id: 'cat-ml-future',
    title: 'Machine Learning and Future Skills',
    shortDescription: 'Learn data patterns, responsible AI ethics, AI agents, and capstone portfolio skills.',
    accentHex: '#086A9D',
    isDraftProposal: true,
    published: true,
    targetSlug: 'ai-explorer-creator',
  },
];

export const SEED_COURSES: Course[] = [
  {
    id: 'course_ai_explorer_creator',
    slug: 'ai-explorer-creator',
    title: 'AI Explorer & Creator (Classes 4–12)',
    program: 'AI Explorer & Creator',
    category: 'Artificial Intelligence and Generative AI',
    level: 'Beginner',
    targetClass: 'Class 4–12',
    mode: 'Online & Offline',
    duration: '12 Weeks (Configurable)',
    feeAmount: 1999,
    billingPeriod: 'Configured by Admin',
    isDraftProposal: false,
    published: true,
    summary:
      'Our unified flagship program for Class 4 to Class 12 students—guiding learners from creative AI discovery, Scratch games, and smart automation rovers (Classes 4–7) through Python programming, Generative AI, web/app creation, machine learning, and capstone portfolios (Classes 8–12).',
    objectives: [
      'Understand how Artificial Intelligence works and spot smart technology safely in everyday life',
      'Build strong logical reasoning starting from visual Scratch blocks into clean Python code',
      'Master digital storytelling, creative design, and responsible prompt writing workflows',
      'Create interactive games, websites, simulated autonomous rovers, and an introductory ML capstone portfolio',
    ],
    syllabus: [
      {
        title: 'Stage 1 (Explorer): Introduction to AI & Everyday Tech',
        topics: ['Introduction to AI', 'AI in everyday life', 'How smart assistants work', 'Online safety & privacy'],
      },
      {
        title: 'Stage 2 (Explorer): Visual Programming & Logic',
        topics: ['Logical thinking puzzles', 'Visual programming blocks', 'Scratch mini-games'],
      },
      {
        title: 'Stage 3 (Explorer): Creative AI & Smart Automation Curiosity',
        topics: ['Creative AI storytelling', 'Guided digital design', 'Sensors & virtual autonomous rover paths'],
      },
      {
        title: 'Stage 4 (Creator): Generative AI & Prompt Craft',
        topics: ['Generative AI foundations', 'Structured prompt writing', 'Responsible AI & verification'],
      },
      {
        title: 'Stage 5 (Creator): Python, Web & Game Development',
        topics: ['Python fundamentals', 'Website development', 'Interactive game development'],
      },
      {
        title: 'Stage 6 (Creator): Machine Learning, Agents & Capstone',
        topics: ['Introduction to machine learning', 'Smart automation simulation', 'AI agents & digital capstone portfolio'],
      },
    ],
    projects: [
      'Interactive Scratch AI Quiz Game & Digital Storybook',
      'Virtual Autonomous Rover Path Challenge',
      'Python Study Companion App & Interactive Web Portfolio',
    ],
    devices: 'Laptop or Desktop (or Tablet for introductory sessions) with stable internet for Online batches',
    certificationCriteria: 'Completion of guided activities, attendance requirement, and reviewed capstone project showcase.',
    instructorName: 'NATTON SkillX Junior Faculty',
    thumbnailUrl: GENERATED_ILLUSTRATIONS.aiExplorerCreator,
  },
  {
    id: 'course_ai_for_teachers',
    slug: 'ai-for-teachers',
    title: 'AI for Teachers (School Educators)',
    program: 'AI for Teachers',
    category: 'AI Creativity and Digital Designing',
    level: 'Beginner',
    targetClass: 'Educators',
    mode: 'Online & Offline',
    duration: '4 Weeks / Workshop Track',
    feeAmount: 0,
    billingPeriod: 'Institutional / Custom Inquiry',
    isDraftProposal: false,
    published: true,
    summary:
      'Practical educator training program aligned with NEP 2020 priorities, equipping school teachers to use AI-assisted lesson planning, worksheet generation, and classroom engagement tools.',
    objectives: [
      'Design structured lesson plans and differentiated worksheets faster',
      'Create engaging classroom quizzes and visual teaching aids',
      'Guide students on safe, academic integrity-first AI practices',
      'Streamline teacher administrative workflows responsibly',
    ],
    syllabus: [
      {
        title: 'Module 1: AI-Assisted Lesson Planning',
        topics: ['NEP 2020 digital pedagogy', 'Curriculum-aligned lesson outlines', 'Bilingual support ideas'],
      },
      {
        title: 'Module 2: Classroom Activities & Quizzes',
        topics: ['Worksheet & rubric drafting', 'Interactive classroom activities', 'Quiz generation'],
      },
      {
        title: 'Module 3: Responsible Classroom AI',
        topics: ['Academic honesty guidelines', 'Student data privacy', 'School workshop readiness'],
      },
    ],
    projects: ['Complete Term Lesson Blueprint', 'Interactive Class Quiz & Worksheet Pack'],
    devices: 'Laptop, Tablet, or School Computer Lab workstation',
    certificationCriteria: 'Participation in educator sessions and submission of one classroom-ready AI lesson plan.',
    instructorName: 'NATTON SkillX Academic Team',
    thumbnailUrl: GENERATED_ILLUSTRATIONS.aiTeachers,
  },
  {
    id: 'course_proposed_4_7',
    slug: 'proposed-class-4-7-foundation',
    title: 'Class 4–7 Proposed Foundation Track',
    program: 'Proposed Track',
    category: 'Artificial Intelligence and Generative AI',
    level: 'Beginner',
    targetClass: 'Class 4–7',
    mode: 'Online & Offline',
    duration: 'Draft Curriculum Proposal',
    feeAmount: 1999,
    billingPeriod: 'Pending Admin Approval',
    isDraftProposal: true,
    published: true,
    summary:
      'Draft curriculum proposal combining visual Scratch logic, creative storytelling, introductory smart automation simulation, and online safety for Classes 4 to 7.',
    objectives: [
      'Build curiosity in AI and smart automation without overwhelming jargon',
      'Practice block-based programming and visual problem solving',
    ],
    syllabus: [
      {
        title: 'Proposed Units (Class 4–7)',
        topics: [
          'Introduction to AI',
          'AI in everyday life',
          'Visual programming',
          'Scratch',
          'Logical thinking',
          'Creative AI activities',
          'Digital storytelling',
          'Introduction to smart automation',
          'Online safety',
        ],
      },
    ],
    projects: ['Scratch Story Animation', 'Safe Internet Poster'],
    devices: 'Laptop or School Computer Lab',
    certificationCriteria: 'Draft proposal — final criteria set upon Admin approval.',
    instructorName: 'Curriculum Committee (Draft)',
    thumbnailUrl: GENERATED_ILLUSTRATIONS.heroSmartRover,
  },
  {
    id: 'course_proposed_8_10',
    slug: 'proposed-class-8-10-ai-builder',
    title: 'Class 8–10 Proposed AI & Web Builder Track',
    program: 'Proposed Track',
    category: 'Website, App and Game Development',
    level: 'Intermediate',
    targetClass: 'Class 8–10',
    mode: 'Online & Offline',
    duration: 'Draft Curriculum Proposal',
    feeAmount: 1999,
    billingPeriod: 'Pending Admin Approval',
    isDraftProposal: true,
    published: true,
    summary:
      'Draft curriculum proposal for Classes 8 to 10 covering Generative AI, prompt writing, Python fundamentals, website & game development, smart technology simulation, and responsible AI.',
    objectives: [
      'Transition from visual coding to Python and web development',
      'Build mini projects in games, websites, and simulated smart automation',
    ],
    syllabus: [
      {
        title: 'Proposed Units (Class 8–10)',
        topics: [
          'Generative AI',
          'Prompt writing',
          'Python fundamentals',
          'Website development',
          'Game development',
          'Smart automation simulation',
          'Introduction to machine learning',
          'Responsible AI',
          'Practical mini projects',
        ],
      },
    ],
    projects: ['Personal Study Website', 'Python Number & Logic Game', 'Simulated Line-Follower Logic'],
    devices: 'Laptop or Desktop',
    certificationCriteria: 'Draft proposal — final criteria set upon Admin approval.',
    instructorName: 'Curriculum Committee (Draft)',
    thumbnailUrl: GENERATED_ILLUSTRATIONS.aiCreator,
  },
  {
    id: 'course_proposed_11_12',
    slug: 'proposed-class-11-12-ai-capstone',
    title: 'Class 11–12 Proposed AI Engineering & Capstone Track',
    program: 'Proposed Track',
    category: 'Coding and Programming',
    level: 'Advanced',
    targetClass: 'Class 11–12',
    mode: 'Online & Offline',
    duration: 'Draft Curriculum Proposal',
    feeAmount: 1999,
    billingPeriod: 'Pending Admin Approval',
    isDraftProposal: true,
    published: true,
    summary:
      'Draft curriculum proposal for Classes 11 and 12 covering Python programming, AI app development, data analysis, ML fundamentals, AI automation, AI agents, and capstone digital portfolios.',
    objectives: [
      'Develop end-to-end Python AI applications and data analysis scripts',
      'Understand AI automation, intro to AI agents, and portfolio presentation',
    ],
    syllabus: [
      {
        title: 'Proposed Units (Class 11–12)',
        topics: [
          'Python programming',
          'AI application development',
          'Data analysis fundamentals',
          'Machine learning fundamentals',
          'Website and application development',
          'AI automation',
          'Introduction to AI agents',
          'Digital portfolios',
          'Capstone projects',
        ],
      },
    ],
    projects: ['AI Study Assistant Prototype', 'Data Analysis Notebook', 'Published Digital Portfolio'],
    devices: 'Laptop or Desktop',
    certificationCriteria: 'Draft proposal — final criteria set upon Admin approval.',
    instructorName: 'Curriculum Committee (Draft)',
    thumbnailUrl: GENERATED_ILLUSTRATIONS.heroCoding,
  },
];

export const SEED_BATCHES: Batch[] = [
  {
    id: 'batch_weekday_online_1',
    name: 'Weekday Online Evening Batch',
    courseId: 'course_ai_explorer_creator',
    courseTitle: 'AI Explorer & Creator (Classes 4–12)',
    teacherName: 'Assigned Junior Mentor',
    scheduleDays: 'Monday to Friday',
    scheduleTime: '6:00 PM to 7:00 PM IST',
    mode: 'Online',
    location: 'Live Interactive Classroom',
    capacity: 25,
    enrolledCount: 0,
    status: 'Open',
    startDate: 'Rolling / Admin Configurable',
  },
  {
    id: 'batch_weekend_hubballi_1',
    name: 'Weekend Hubballi Campus Batch',
    courseId: 'course_ai_explorer_creator',
    courseTitle: 'AI Explorer & Creator (Classes 4–12)',
    teacherName: 'Assigned Junior Mentor',
    scheduleDays: 'Saturday and Sunday',
    scheduleTime: '6:00 PM to 8:00 PM IST',
    mode: 'Offline',
    location: 'Pride Icon Complex, Gokul Road, Hubballi',
    capacity: 20,
    enrolledCount: 0,
    status: 'Open',
    startDate: 'Rolling / Admin Configurable',
  },
  {
    id: 'batch_weekend_bengaluru_1',
    name: 'Weekend Bengaluru Campus Batch',
    courseId: 'course_ai_explorer_creator',
    courseTitle: 'AI Explorer & Creator (Classes 4–12)',
    teacherName: 'Assigned Junior Mentor',
    scheduleDays: 'Saturday and Sunday',
    scheduleTime: '6:00 PM to 8:00 PM IST',
    mode: 'Offline',
    location: 'MTS Colony, T. Dasarahalli, Bengaluru',
    capacity: 20,
    enrolledCount: 0,
    status: 'Open',
    startDate: 'Rolling / Admin Configurable',
  },
];

export const SEED_EVENTS: JuniorEvent[] = [
  {
    id: 'event_school_ai_awareness',
    slug: 'free-school-ai-awareness-workshop',
    title: 'Free AI Awareness Workshop for Schools, Teachers & Students',
    description:
      'An interactive introductory session helping school students (Class 4–12) and educators understand how Artificial Intelligence works, safe classroom usage, and hands-on future technology paths aligned with NEP 2020.',
    eventType: 'School AI Awareness Session',
    location: 'Hubballi, Bengaluru & Partner Schools (On-Campus / Online)',
    mode: 'Hybrid',
    startDateTime: 'Upcoming — Schedule Configurable by Admin',
    registrationFee: 0,
    capacity: 100,
    registeredCount: 0,
    published: true,
    featuredImageUrl: GENERATED_ILLUSTRATIONS.eventsStage,
  },
  {
    id: 'event_junior_demo_day',
    slug: 'junior-ai-explorer-creator-trial-webinar',
    title: 'Live Junior AI Explorer & Creator Trial Session',
    description:
      'Parents and students can join a live guided session to experience visual coding, Python & smart automation activities, and ask questions about our Weekday Online and Weekend Offline batches.',
    eventType: 'Online Workshop & Demo',
    location: 'Live Online Classroom',
    mode: 'Online',
    startDateTime: 'Upcoming Weekend — 6:00 PM IST',
    registrationFee: 0,
    capacity: 50,
    registeredCount: 0,
    published: true,
    featuredImageUrl: GENERATED_ILLUSTRATIONS.studentShowcase,
  },
];

export const SEED_BLOGS: BlogPost[] = [
  {
    id: 'blog_why_kids_learn_ai',
    slug: 'why-school-students-class-4-to-12-should-learn-ai-safely',
    title: 'Why School Students (Class 4–12) Should Learn AI Safely & Creatively',
    excerpt:
      'Artificial Intelligence is already part of everyday school life. Learn how age-appropriate, mentor-guided AI education builds critical thinking instead of passive screen time.',
    content:
      '## Moving From Passive Screen Time to Active Creation\n\nChildren today interact with recommendation systems, voice assistants, and smart learning apps every day. When students from Class 4 to Class 12 learn how these technologies actually work through hands-on projects, they shift from passive consumers to thoughtful creators.\n\n## What Age-Appropriate AI Learning Looks Like\n\n- **Classes 4 to 7 (Explorer Stage):** Visual block coding, logic puzzles, creative digital storytelling, and interactive smart rover simulations.\n- **Classes 8 to 12 (Creator Stage):** Structured Python programming, prompt verification, mini-games, web applications, and introductory machine learning.\n\n> "When children learn to question how an AI answer was generated, they build lifelong critical thinking rather than relying blindly on shortcuts."\n\n---\n\n### Safe Mentor-Guided Classrooms in Karnataka & Online\n\nAt NATTON SkillX Junior, our unified **AI Explorer & Creator (Class 4–12)** journey emphasizes logical reasoning, safe and ethical AI use, and practical portfolio projects in Hubballi, Bengaluru, and live online batches.',
    category: 'Parent Guide',
    tags: ['AI for Kids', 'Class 4–12', 'Safe AI', 'Parent Guide'],
    featured: true,
    authorName: 'NATTON SkillX Junior Academic Team',
    authorBio: 'Curriculum mentors and child-safe AI educators across Hubballi, Bengaluru, and online cohorts.',
    readingTime: '4 min read',
    featuredImageUrl: GENERATED_ILLUSTRATIONS.storyLibrary,
    status: 'published',
    seoTitle: 'Why School Students Should Learn AI Safely | NATTON SkillX Junior',
    metaDescription: 'Parent-friendly guide to safe, creative AI education and coding foundations for Class 4 to 12 students in Hubballi, Bengaluru, and Online.',
    focusKeyword: 'safe AI education for school students',
    publishedAt: '2026-12-01',
  },
  {
    id: 'blog_ai_for_teachers_nep',
    slug: 'how-ai-helps-school-teachers-save-planning-time',
    title: 'How AI Helps School Teachers Save Planning Time Under NEP 2020',
    excerpt:
      'Discover practical ways educators use AI tools to draft differentiated worksheets, design interactive quizzes, and focus more energy on mentoring students.',
    content:
      '## Reclaiming Hours Every Week for Student Mentoring\n\nTeachers spend hours preparing lesson outlines, practice worksheets, and multi-level classroom activities. Through NATTON SkillX Junior’s **AI for Teachers** track, educators learn practical, classroom-ready workflows aligned with **NEP 2020**.\n\n### Three Practical Classroom AI Workflows\n\n- **Differentiated Worksheets:** Draft practice questions tailored for multiple learning paces in minutes while preserving teacher review.\n- **Concept Analogies & Visuals:** Turn abstract science or math ideas into engaging classroom examples.\n- **Academic Integrity Guidelines:** Teach students how to verify facts, cite sources, and use AI responsibly.\n\n> "AI supports the educator—it never replaces human empathy, classroom warmth, or teacher judgement."',
    category: 'Educator Insights',
    tags: ['AI for Teachers', 'NEP 2020', 'Classroom AI', 'Educators'],
    featured: false,
    authorName: 'NATTON SkillX Junior Academic Team',
    authorBio: 'Academic pedagogy & NEP 2020 faculty supporting partner schools across Karnataka.',
    readingTime: '5 min read',
    featuredImageUrl: GENERATED_ILLUSTRATIONS.guidanceCounselor,
    status: 'published',
    seoTitle: 'AI for Teachers & NEP 2020 Lesson Planning | NATTON SkillX Junior',
    metaDescription: 'How school teachers use AI responsibly for lesson planning, differentiated worksheets, and NEP 2020 classroom engagement.',
    focusKeyword: 'AI for school teachers NEP 2020',
    publishedAt: '2026-12-03',
  },
];

export const DEFAULT_SEO_SETTINGS: SeoSettingsConfig = {
  siteName: 'NATTON SkillX Junior',
  titleTemplate: '{title} | NATTON SkillX Junior',
  defaultTitle: 'NATTON SkillX Junior | AI, Coding & Future Tech (Class 4–12)',
  defaultDescription:
    'Hands-on Artificial Intelligence, coding, and creative future technology programs for Class 4 to Class 12 students and educators in Hubballi, Bengaluru, and Online.',
  defaultKeywords:
    'AI classes for kids, AI courses for school students, coding classes for children, Python classes in Hubballi, AI education in Bengaluru, NEP 2020 AI for teachers',
  canonicalBaseUrl: 'https://nattonskillx.com/junior',
  defaultOgImageUrl: GENERATED_ILLUSTRATIONS.heroLab,
  twitterCard: 'summary_large_image',
  twitterHandle: '@nattonskillx',
  robotsIndex: true,
  googleSiteVerification: '',
  schemaOrgEnabled: true,
  schemaOrgName: 'NATTON SkillX Junior',
  schemaOrgDescription:
    'Artificial Intelligence, coding, and future technology education for students from Class 4 to Class 12 and school educators.',
  schemaOrgPhone: '+91-7795512226',
  schemaOrgEmail: 'juniornattonskillx@gmail.com',
  pages: [
    {
      routePath: '/',
      label: 'Home Page',
      title: 'NATTON SkillX Junior | AI, Coding & Future Tech (Class 4–12)',
      description:
        'Explore mentor-guided AI, coding, creative design, and smart automation courses for Class 4–12 students and educators in Hubballi, Bengaluru & Online.',
      keywords: 'AI classes for Class 4 to 12, coding for kids Karnataka, NATTON SkillX Junior',
      ogImageUrl: GENERATED_ILLUSTRATIONS.heroLab,
    },
    {
      routePath: '/courses',
      label: 'All Courses & Tracks',
      title: 'All AI & Coding Courses (Class 4–12 & Teachers) | NATTON SkillX Junior',
      description:
        'Compare our unified AI Explorer & Creator track for Class 4–12 students, AI for Teachers, and future skills curriculum options.',
      keywords: 'AI Explorer and Creator, AI for Teachers, student coding tracks',
      ogImageUrl: GENERATED_ILLUSTRATIONS.aiExplorerCreator,
    },
    {
      routePath: '/about',
      label: 'About Us & Centers',
      title: 'About NATTON SkillX Junior | Hubballi & Bengaluru AI Centers',
      description:
        'Learn about our child-safe AI mission, academic mentors, and hands-on learning centers in Hubballi, Bengaluru, and live online classrooms.',
      keywords: 'about NATTON SkillX Junior, Hubballi AI center, Bengaluru AI institute for kids',
      ogImageUrl: GENERATED_ILLUSTRATIONS.aboutUniverse,
    },
    {
      routePath: '/schools',
      label: 'School Partnerships',
      title: 'School AI Workshops & NEP 2020 Partnerships | NATTON SkillX Junior',
      description:
        'Partner with NATTON SkillX Junior for school AI awareness workshops, teacher training, and full-year student AI innovation programs.',
      keywords: 'school AI workshop Karnataka, NEP 2020 school AI program, teacher AI training',
      ogImageUrl: GENERATED_ILLUSTRATIONS.schoolWorkshop,
    },
    {
      routePath: '/resources/blogs',
      label: 'Blogs & Guides',
      title: 'AI Education Blog & Parent Guides | NATTON SkillX Junior',
      description:
        'Read practical guides for parents, students, and educators on safe AI learning, coding projects, and NEP 2020 classroom tools.',
      keywords: 'AI blog for parents, safe AI guide for students, NEP 2020 AI teaching articles',
      ogImageUrl: GENERATED_ILLUSTRATIONS.storyLibrary,
    },
    {
      routePath: '/playground',
      label: 'Interactive Playground',
      title: 'Interactive AI & Coding Playground | NATTON SkillX Junior',
      description:
        'Try hands-on prompt crafting, Scratch-style logic labs, Python mini-challenges, and smart rover simulations right in your browser.',
      keywords: 'kids AI playground, student coding simulator, interactive AI lab',
      ogImageUrl: GENERATED_ILLUSTRATIONS.playgroundArcade,
    },
    {
      routePath: '/admission',
      label: 'Online Admission',
      title: 'Online Admission Form (Class 4–12) | NATTON SkillX Junior',
      description:
        'Apply online for Weekday Online or Weekend Offline AI Explorer & Creator batches with instant Application ID and guardian consent.',
      keywords: 'NATTON SkillX Junior admission, enroll in AI classes for kids',
      ogImageUrl: GENERATED_ILLUSTRATIONS.admissionWelcome,
    },
    {
      routePath: '/book-demo',
      label: 'Book Free Demo',
      title: 'Book a Free Live AI Demo & Consultation | NATTON SkillX Junior',
      description:
        'Reserve an open 30-minute consultation or free AI trial class online or at our Hubballi & Bengaluru centers.',
      keywords: 'free AI demo class for kids, book coding trial Hubballi Bengaluru',
      ogImageUrl: GENERATED_ILLUSTRATIONS.guidanceCounselor,
    },
    {
      routePath: '/contact',
      label: 'Contact Us',
      title: 'Contact Us | Hubballi, Bengaluru & Admissions Support',
      description:
        'Reach NATTON SkillX Junior academic counsellors by phone, WhatsApp, email, or visit our Hubballi and Bengaluru centers.',
      keywords: 'contact NATTON SkillX Junior, Hubballi Bengaluru AI classes phone',
      ogImageUrl: GENERATED_ILLUSTRATIONS.guidanceCounselor,
    },
    {
      routePath: '/legal/privacy',
      label: 'Privacy Policy',
      title: 'Privacy Policy | NATTON SkillX Junior',
      description:
        'Learn how NATTON SkillX Junior protects student and parent privacy with strict data isolation and zero behavioral ads.',
      keywords: 'NATTON SkillX Junior privacy policy, student data protection',
      ogImageUrl: GENERATED_ILLUSTRATIONS.aboutUniverse,
    },
    {
      routePath: '/legal/terms',
      label: 'Terms & Conditions',
      title: 'Terms & Conditions | NATTON SkillX Junior',
      description:
        'Read the terms of service, enrollment policies, fee guidelines, and certificate standards for NATTON SkillX Junior.',
      keywords: 'NATTON SkillX Junior terms of use, terms and conditions',
      ogImageUrl: GENERATED_ILLUSTRATIONS.schoolWorkshop,
    },
    {
      routePath: '/legal/cookies',
      label: 'Cookie Policy',
      title: 'Cookie Policy | NATTON SkillX Junior',
      description:
        'Understand how NATTON SkillX Junior uses essential session storage and functional cookies without third-party tracking ads.',
      keywords: 'NATTON SkillX Junior cookie policy, essential cookies',
      ogImageUrl: GENERATED_ILLUSTRATIONS.guidanceCounselor,
    },
  ],
};

export const PAGE_FAQ_CATEGORIES = [
  'Course Eligibility',
  'Coding Experience',
  'Fees & Timings',
  'Trial Classes',
  'Learning Devices',
  'AI Safety',
  'Missed Classes',
  'Certification',
  'About & Centers',
  'School Workshops',
  'Courses & Curriculum',
  'Events & Webinars',
  'Playground & Labs',
  'Admissions & Fees',
  'Demo & Consultation',
  'Contact & Support',
  'Blogs & Resources',
  'Projects & Showcase',
  'Media Gallery',
  'Brochure & Program',
  'Certificate Verification',
] as const;

export const SEED_FAQS: FaqItem[] = [
  {
    id: 'faq_eligibility',
    question: 'Who can join NATTON SkillX Junior programs?',
    answer:
      'Our flagship student program, AI Explorer & Creator, is designed for school learners from Class 4 to Class 12 (including PU levels), adapting smoothly from beginner visual coding up to Python and capstone projects. We also offer an AI for Teachers track for school educators.',
    category: 'Course Eligibility',
    orderIndex: 1,
    published: true,
  },
  {
    id: 'faq_coding_exp',
    question: 'Does my child need prior coding experience?',
    answer:
      'No prior coding experience is required. Younger learners start with visual block programming and creative AI activities, while Class 8–12 learners are guided step by step from fundamentals.',
    category: 'Coding Experience',
    orderIndex: 2,
    published: true,
  },
  {
    id: 'faq_modes_fees',
    question: 'What are the class timings, modes, and fees?',
    answer:
      'We offer Weekday Online AI Classes (Monday to Friday, 6:00 PM to 7:00 PM, ₹1,999) and Weekend Offline AI Classes at our Hubballi and Bengaluru centers (Saturday & Sunday, 6:00 PM to 8:00 PM, ₹999). Billing cadence and batch availability are configured by our academic administration.',
    category: 'Fees & Timings',
    orderIndex: 3,
    published: true,
  },
  {
    id: 'faq_trial',
    question: 'Can we book a free trial class or parent consultation before enrolling?',
    answer:
      'Yes! You can book a free AI consultation, online demo, offline demo, or trial class directly through our Book Free Demo calendar.',
    category: 'Trial Classes',
    orderIndex: 4,
    published: true,
  },
  {
    id: 'faq_devices',
    question: 'What learning device does my child need?',
    answer:
      'A standard laptop or desktop computer with a modern web browser and internet connection is recommended for hands-on coding and AI projects. Our offline centers also provide guided lab support.',
    category: 'Learning Devices',
    orderIndex: 5,
    published: true,
  },
  {
    id: 'faq_safety',
    question: 'How do you ensure AI safety and child privacy?',
    answer:
      'All student accounts require guardian consent and privacy acknowledgement. We publish zero personal student details publicly, avoid targeted ads or open stranger chat, and teach responsible AI habits in every module.',
    category: 'AI Safety',
    orderIndex: 6,
    published: true,
  },
  {
    id: 'faq_missed_classes',
    question: 'What happens if a student misses a scheduled class?',
    answer:
      'Students can review lesson notes, assignments, and teacher-shared resources inside the Student LMS portal, and coordinate catch-up guidance with their assigned mentor.',
    category: 'Missed Classes',
    orderIndex: 7,
    published: true,
  },
  {
    id: 'faq_certification',
    question: 'Do students receive certificates?',
    answer:
      'Completion certificates are issued where applicable once course milestones, attendance, and project requirements are reviewed and approved by the instructor.',
    category: 'Certification',
    orderIndex: 8,
    published: true,
  },
  {
    id: 'faq_about_natton',
    question: 'Who operates NATTON SkillX Junior and where are your physical campuses?',
    answer:
      'NATTON SkillX Junior is the K–12 and educator education division of Natton Technologies Private Limited, with physical learning centers at Gokul Road (Hubballi) and T. Dasarahalli (Bengaluru) alongside live interactive online cohorts.',
    category: 'About & Centers',
    orderIndex: 9,
    published: true,
  },
  {
    id: 'faq_about_nep',
    question: 'How does the curriculum align with NEP 2020 priorities?',
    answer:
      'Our lessons emphasize experiential computation, hands-on mini-projects, creative problem solving, and responsible AI literacy rather than rote memorization, directly supporting NEP 2020 skills benchmarks.',
    category: 'About & Centers',
    orderIndex: 10,
    published: true,
  },
  {
    id: 'faq_about_parents_visit',
    question: 'Can parents visit the Hubballi or Bengaluru centers in person?',
    answer:
      'Yes, families are welcome Monday to Saturday between 9:00 AM and 6:00 PM IST. Booking an offline consultation slot ensures an academic mentor is ready to walk you through the lab.',
    category: 'About & Centers',
    orderIndex: 11,
    published: true,
  },
  {
    id: 'faq_schools',
    question: 'How can schools organize a Free AI Awareness Workshop?',
    answer:
      'School principals and coordinators can submit a workshop or teacher-training request on our Schools page or call +91 7795512226.',
    category: 'School Workshops',
    orderIndex: 12,
    published: true,
  },
  {
    id: 'faq_schools_cost',
    question: 'Is there any charge for the introductory School AI Awareness Seminar?',
    answer:
      'Introductory AI Awareness Workshops for partner schools (covering Classes 4–12 students and educators) are conducted free of charge subject to mentor calendar availability.',
    category: 'School Workshops',
    orderIndex: 13,
    published: true,
  },
  {
    id: 'faq_schools_teachers',
    question: 'Do you also conduct faculty-only AI training sessions on campus?',
    answer:
      'Yes, our AI for Teachers workshops help school faculty build NEP 2020-aligned lesson blueprints, classroom quizzes, and safe AI classroom policies.',
    category: 'School Workshops',
    orderIndex: 14,
    published: true,
  },
  {
    id: 'faq_courses_unified',
    question: 'How does the unified AI Explorer & Creator track adapt from Class 4 to Class 12?',
    answer:
      'Students progress seamlessly across six stages—starting from visual Scratch games and storytelling for Classes 4–7 and advancing into Python, web/app creation, machine learning, and capstone portfolios for Classes 8–12.',
    category: 'Courses & Curriculum',
    orderIndex: 15,
    published: true,
  },
  {
    id: 'faq_courses_draft',
    question: 'What does "Draft Curriculum Proposal" mean on certain tracks?',
    answer:
      'Draft Curriculum Proposal labels show upcoming class-band syllabi currently open for academic preview while batch dates and final milestones are finalized by Administration.',
    category: 'Courses & Curriculum',
    orderIndex: 16,
    published: true,
  },
  {
    id: 'faq_courses_switch',
    question: 'Can a student switch between Weekday Online and Weekend Offline batches?',
    answer:
      'Batch transfers between online and offline modes are supported based on seat capacity—just reach out to our coordinator team or mention it during your consultation.',
    category: 'Courses & Curriculum',
    orderIndex: 17,
    published: true,
  },
  {
    id: 'faq_events_free',
    question: 'How do free trial webinars and on-campus workshops handle seat limits?',
    answer:
      'Each live session enforces its real remaining seat capacity automatically. Once seats fill up, registrations transition cleanly to Waitlisted status.',
    category: 'Events & Webinars',
    orderIndex: 18,
    published: true,
  },
  {
    id: 'faq_events_cert',
    question: 'Do participants receive certificates for attending workshops?',
    answer:
      'Verified attendees of full interactive workshops can be marked Attended by our staff and issued downloadable digital participation certificates with public verification IDs.',
    category: 'Events & Webinars',
    orderIndex: 19,
    published: true,
  },
  {
    id: 'faq_playground_install',
    question: 'Does the Interactive Playground require installing Python or extra software?',
    answer:
      'No downloads or installations are needed. All interactive labs—visual rover blocks, prompt craft studio, Python logic runner, and educator planner—run safely inside your browser sandbox.',
    category: 'Playground & Labs',
    orderIndex: 20,
    published: true,
  },
  {
    id: 'faq_playground_courses',
    question: 'How do the Playground labs connect to real NATTON SkillX Junior courses?',
    answer:
      'Every activity maps directly to a live module: Block Logic & Rover simulates Class 4–7 Explorer autonomous paths, Prompt Craft & Python align with Class 8–12 Creator modules, and the Lesson Planner previews AI for Teachers.',
    category: 'Playground & Labs',
    orderIndex: 21,
    published: true,
  },
  {
    id: 'faq_admission_process',
    question: 'What happens immediately after submitting the online admission form?',
    answer:
      'You receive a unique Application ID right away. Our admissions coordinator verifies guardian consent, confirms batch timing (Weekday Online or Weekend Offline), and shares payment instructions.',
    category: 'Admissions & Fees',
    orderIndex: 22,
    published: true,
  },
  {
    id: 'faq_admission_consent',
    question: 'Why is parent/guardian consent mandatory for student enrollment?',
    answer:
      'We prioritize child privacy and guardian oversight for learners under 18, ensuring parents explicitly approve course participation and never expose student personal info publicly.',
    category: 'Admissions & Fees',
    orderIndex: 23,
    published: true,
  },
  {
    id: 'faq_demo_lock',
    question: 'How does real-time demo slot booking prevent double booking?',
    answer:
      'Selecting an open time slot creates an atomic slot reservation lock in Firestore for your chosen date and mode, ensuring mentors dedicate uninterrupted time to your family.',
    category: 'Demo & Consultation',
    orderIndex: 24,
    published: true,
  },
  {
    id: 'faq_demo_reschedule',
    question: 'Can we reschedule a booked consultation or trial class?',
    answer:
      'Yes, call +91 7795512226 or message us through the Contact page with your booking reference and our coordinator will release and update your slot.',
    category: 'Demo & Consultation',
    orderIndex: 25,
    published: true,
  },
  {
    id: 'faq_contact_hours',
    question: 'What are the official phone and WhatsApp response hours?',
    answer:
      'Our academic team responds Monday to Saturday between 9:00 AM and 6:00 PM IST on +91 7795512226 and juniornattonskillx@gmail.com.',
    category: 'Contact & Support',
    orderIndex: 26,
    published: true,
  },
  {
    id: 'faq_contact_offline',
    question: 'Can parents enquire about school partnerships through the Contact form?',
    answer:
      'Yes! Select School Workshop Enquiry as your subject or submit directly via the dedicated Schools page for faster coordination with campus coordinators.',
    category: 'Contact & Support',
    orderIndex: 27,
    published: true,
  },
  {
    id: 'faq_blogs_audience',
    question: 'Who writes the parent and teacher guides in Junior Resources?',
    answer:
      'Every guide is authored and reviewed by the NATTON SkillX Junior Academic Team, combining K–12 classroom pedagogy with practical responsible-AI guidance.',
    category: 'Blogs & Resources',
    orderIndex: 28,
    published: true,
  },
  {
    id: 'faq_projects_privacy',
    question: 'How is child safety protected in the Student Projects Showcase?',
    answer:
      'Only projects with verified guardian consent and faculty review appear publicly, and only the student’s first name and class level are ever shared.',
    category: 'Projects & Showcase',
    orderIndex: 29,
    published: true,
  },
  {
    id: 'faq_gallery_labels',
    question: 'Why does the Media Gallery label illustrations separately from Session Photos?',
    answer:
      'For full transparency, 3D concept illustrations are clearly marked separately from real classroom photographs, which appear only after institutional and guardian consent verification.',
    category: 'Media Gallery',
    orderIndex: 30,
    published: true,
  },
  {
    id: 'faq_brochure_live',
    question: 'Does the downloadable PDF brochure reflect the latest pricing and courses?',
    answer:
      'Yes, the PDF generator reads live published courses and pricing plans directly from the platform catalog at the moment you click Download.',
    category: 'Brochure & Program',
    orderIndex: 31,
    published: true,
  },
  {
    id: 'faq_verify_lookup',
    question: 'Where can I find the Certificate ID needed for verification?',
    answer:
      'The unique alphanumeric Certificate ID (for example NSXJ-EVT-...) is printed at the bottom of every issued NATTON SkillX Junior completion or workshop certificate.',
    category: 'Certificate Verification',
    orderIndex: 32,
    published: true,
  },
];

export const SEED_MEDIA: MediaFile[] = [
  {
    id: 'media_ai_creator_studio',
    title: 'AI Explorer & Creator Builder Studio (Class 4–12)',
    category: 'Illustration',
    url: GENERATED_ILLUSTRATIONS.aiCreator,
    altText: '3D cartoon illustration of students creating apps and creative AI designs together',
    consentVerified: true,
    published: true,
  },
  {
    id: 'media_playground_arcade',
    title: 'Interactive Logic Gate & Coding Arcade Lab',
    category: 'Illustration',
    url: GENERATED_ILLUSTRATIONS.playgroundArcade,
    altText: '3D cartoon illustration of school learners solving interactive glowing logic blocks with a helper robot',
    consentVerified: true,
    published: true,
  },
  {
    id: 'media_campus_welcome',
    title: 'Hubballi & Bengaluru Junior Learning Hub',
    category: 'Illustration',
    url: GENERATED_ILLUSTRATIONS.admissionWelcome,
    altText: '3D animated cartoon illustration of students greeted by an AI companion outside the learning hub',
    consentVerified: true,
    published: true,
  },
  {
    id: 'media_school_workshop',
    title: 'School AI & Innovation Workshop Illustration',
    category: 'Illustration',
    url: GENERATED_ILLUSTRATIONS.schoolWorkshop,
    altText: '3D editorial illustration of an Indian school innovation lab workshop with mentors and students',
    consentVerified: true,
    published: true,
  },
  {
    id: 'media_student_expo',
    title: 'Student Maker & Capstone Expo Showcase',
    category: 'Illustration',
    url: GENERATED_ILLUSTRATIONS.studentShowcase,
    altText: '3D cartoon illustration of teenagers demonstrating games and software at a student expo',
    consentVerified: true,
    published: true,
  },
];

export interface MigrationReportRow {
  sourceUrl: string;
  contentMigrated: string;
  status: 'Migrated' | 'Excluded (Pro/Adult)' | 'Pending Admin Upload';
  notes: string;
}

export const CONTENT_MIGRATION_REPORT: MigrationReportRow[] = [
  {
    sourceUrl: 'https://nattonskillx.com/junior',
    contentMigrated: 'AI Explorer & Creator (Class 4–12 unified track), AI for Teachers, NEP 2020 alignment, Guardian consent policy',
    status: 'Migrated',
    notes: 'Combined into unified student progression and parent-friendly copy; editable in Admin CMS.',
  },
  {
    sourceUrl: 'https://nattonskillx.com/',
    contentMigrated: 'Natton Technologies Pvt Ltd identity, Hubballi & Bengaluru office addresses, support hours, free school awareness workshops, Junior blogs',
    status: 'Migrated',
    notes: 'Excluded SkillX Pro, CareerX, AI Placement Hub, and AI for Entrepreneurs.',
  },
  {
    sourceUrl: 'Business Pricing & Contact Spec',
    contentMigrated: 'Weekday Online (Mon–Fri, 6–7 PM, ₹1,999), Weekend Offline (Sat–Sun, 6–8 PM, ₹999), +91 7795512226, juniornattonskillx@gmail.com',
    status: 'Migrated',
    notes: 'Billing cadence, taxes, and batch seats configurable in Admin Pricing & Batch settings.',
  },
  {
    sourceUrl: 'https://nattonskillx.com/junior (Media, Testimonials & Projects)',
    contentMigrated: 'Real classroom session photographs, verified parent testimonials, consent-approved student projects, downloadable PDF brochure',
    status: 'Pending Admin Upload',
    notes: 'Not fabricated. Admin can upload consent-verified photos, approve genuine testimonials, and publish approved student projects in Admin CMS.',
  },
];

export interface WebsiteDirectoryItem {
  label: string;
  path: string;
  group: string;
  keywords: string;
}

export const WEBSITE_PAGE_DIRECTORY: WebsiteDirectoryItem[] = [
  { label: 'Home', path: '/', group: 'Main', keywords: 'home hero programs classes batches overview' },
  { label: 'About Us', path: '/about', group: 'Main', keywords: 'about company natton hubballi bengaluru nep 2020' },
  { label: 'All Courses & Tracks', path: '/courses', group: 'Courses', keywords: 'courses curriculum catalog tracks ai class 4 12' },
  { label: 'AI Explorer & Creator (Class 4–12)', path: '/courses/ai-explorer-creator', group: 'Courses', keywords: 'explorer creator scratch python generative ai game web ml' },
  { label: 'AI for Teachers', path: '/courses/ai-for-teachers', group: 'Courses', keywords: 'teachers educators faculty nep 2020 classroom workshop contact' },
  { label: 'Class 4–7 Proposed Foundation Track', path: '/courses/proposed-class-4-7-foundation', group: 'Courses', keywords: 'class 4 5 6 7 foundation scratch storytelling' },
  { label: 'Class 8–10 Proposed AI & Web Builder', path: '/courses/proposed-class-8-10-ai-builder', group: 'Courses', keywords: 'class 8 9 10 python web website game prompt' },
  { label: 'Class 11–12 Proposed AI Engineering', path: '/courses/proposed-class-11-12-ai-capstone', group: 'Courses', keywords: 'class 11 12 pu capstone data agents ml' },
  { label: 'Schools & Free AI Workshops', path: '/schools', group: 'Programs', keywords: 'schools campus awareness seminar workshop partnership' },
  { label: 'Events & Webinars', path: '/events', group: 'Programs', keywords: 'events webinars live trial workshop registration' },
  { label: 'Interactive Playground', path: '/playground', group: 'Labs', keywords: 'playground interactive lab block rover prompt python educator quiz' },
  { label: 'Online Admission', path: '/admission', group: 'Admissions', keywords: 'admission enroll join apply student registration' },
  { label: 'Book Free Demo', path: '/book-demo', group: 'Admissions', keywords: 'book free demo trial class consultation slot' },
  { label: 'Contact Us', path: '/contact', group: 'Support', keywords: 'contact phone whatsapp address hubballi bengaluru teachers enquiry' },
  { label: 'Blogs & Resources', path: '/resources/blogs', group: 'Resources', keywords: 'blogs articles parent guides educator insights' },
  { label: 'Student Projects Showcase', path: '/resources/projects', group: 'Resources', keywords: 'student projects showcase maker portfolio' },
  { label: 'Media Gallery', path: '/resources/gallery', group: 'Resources', keywords: 'media gallery illustrations photos' },
  { label: 'Download Brochure', path: '/resources/brochure', group: 'Resources', keywords: 'brochure pdf syllabus fee catalog download' },
  { label: 'FAQs', path: '/resources/faqs', group: 'Resources', keywords: 'faqs help questions answers fees timings eligibility' },
  { label: 'Verify Certificate', path: '/verify-certificate', group: 'Resources', keywords: 'verify certificate id authenticity check' },
  { label: 'Content Migration Report', path: '/migration-report', group: 'Resources', keywords: 'migration report content catalog' },
  { label: 'Privacy Policy', path: '/legal/privacy', group: 'Legal', keywords: 'privacy policy data protection' },
  { label: 'Child Safety & Consent', path: '/legal/child-safety', group: 'Legal', keywords: 'child safety guardian consent' },
  { label: 'Terms & Conditions', path: '/legal/terms', group: 'Legal', keywords: 'terms conditions service agreement' },
  { label: 'Cookie Policy', path: '/legal/cookies', group: 'Legal', keywords: 'cookies cookie policy browser storage consent' },
  { label: 'Teacher Portal Login', path: '/teacher-login', group: 'Portals', keywords: 'teacher login faculty portal assignments attendance quizzes' },
  { label: 'Admin Console Login', path: '/login', group: 'Portals', keywords: 'admin login console super admin' },
];

