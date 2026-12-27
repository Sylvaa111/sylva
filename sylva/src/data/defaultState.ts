import { NotebookBook, NotebookSpread, PlannerState } from '../types';
import { getDefaultNeetSyllabus } from './neetSyllabus';

function formatIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDefaultNotebooks(todayIso: string, plus2Iso: string, plus5Iso: string): NotebookBook[] {
  const plannerPage: NotebookSpread = {
    id: 'pg-plan-1',
    title: 'Daily Study Spread',
    tabLabel: 'Today',
    date: todayIso,
    layout: 'planner',
    paperStyle: 'lined',
    pageTint: 'cream',
    bookmarked: true,
    leftTitle: 'Morning Intentions',
    leftBody:
      'Keep the morning unhurried. Review formulas for 15 minutes, then dive into Physics numericals before checking messages.\nSmall steady steps beat rushing every time.',
    leftChecklist: [
      { id: 'cl-1', text: 'Write three calm priorities', done: true },
      { id: 'cl-2', text: 'Complete Laws of Motion DPP', done: false },
      { id: 'cl-3', text: 'Revise Periodic Trends notes', done: false },
      { id: 'cl-4', text: 'Log mistakes in Formula notebook', done: false },
    ],
    rightTitle: 'Time-Blocked Flow',
    rightBody: 'Leave breathing room between study blocks for water and short eye rests.',
    rightSchedule: [
      { id: 'ts-1', time: '08:00', text: 'Formula scan & morning tea' },
      { id: 'ts-2', time: '09:30', text: 'Physics lecture + DPP solving' },
      { id: 'ts-3', time: '12:30', text: 'Lunch, walk & pause outside' },
      { id: 'ts-4', time: '14:30', text: 'Chemistry NCERT & module' },
      { id: 'ts-5', time: '18:00', text: 'Revision 1 + mistake review' },
    ],
    mood: 'Focused',
    gratitude: 'A calm desk and clear study plan for the day.',
    accentColor: '#587447',
    stickers: [{ id: 'st-1', kind: 'leaf', x: 85, y: 8, scale: 0.95, rotate: 14 }],
    images: [],
    shapes: [],
    inkStrokes: [],
  };

  const studyVisualPage: NotebookSpread = {
    id: 'pg-study-1',
    title: 'Laws of Motion — Visual Notes',
    tabLabel: 'Physics',
    date: todayIso,
    layout: 'kilonotes',
    paperStyle: 'dots',
    pageTint: 'pink',
    bookmarked: true,
    leftTitle: 'Key Concepts',
    leftBody:
      'Newton’s 2nd Law: F_net = m · a (vector sum of all external forces on the body).\nStatic friction adjusts automatically up to f_s(max) = μ_s · N.\nKinetic friction opposes relative sliding motion: f_k = μ_k · N.',
    leftChecklist: [],
    rightTitle: 'Diagrams & Highlights',
    rightBody:
      'Add diagrams from your laptop, draw free-body arrows with your stylus, or highlight definitions with the favorite pens on the right rail!',
    rightSchedule: [],
    mood: 'Inspired',
    gratitude: 'Clean visual notes make Physics click fast.',
    accentColor: '#c26c82',
    stickers: [{ id: 'st-3', kind: 'star', x: 88, y: 10, scale: 0.9, rotate: 6 }],
    images: [],
    shapes: [
      {
        id: 'shp-1',
        kind: 'rounded',
        color: '#e8a2b3',
        label: 'Key Law: F = ma',
        x: 56,
        y: 52,
        w: 24,
        h: 48,
      },
    ],
    inkStrokes: [],
  };

  const cornellPage: NotebookSpread = {
    id: 'pg-study-2',
    title: 'Chemical Bonding Lecture',
    tabLabel: 'Cornell',
    date: plus2Iso,
    layout: 'cornell',
    paperStyle: 'lined',
    pageTint: 'white',
    leftTitle: 'Main Lecture Notes',
    leftBody:
      'VSEPR predicts molecular geometry by minimizing electron pair repulsion around the central atom.\nLone pair–lone pair > lone pair–bond pair > bond pair–bond pair.\nSteric number = sigma bonds + lone pairs.',
    leftChecklist: [],
    rightTitle: 'Key Questions',
    rightBody: '',
    rightSchedule: [],
    cueNotes: '• Order of repulsion?\n• Steric number rule?\n• Bond angles in CH4, NH3, H2O?',
    summaryNotes:
      'Lone pair repulsion compresses bond angles: CH4 (109.5°) > NH3 (107°) > H2O (104.5°).',
    mood: 'Focused',
    gratitude: 'Clear lecture summaries save hours before tests.',
    accentColor: '#4c746e',
    stickers: [],
    images: [],
    shapes: [],
    inkStrokes: [],
  };

  const formulaPage: NotebookSpread = {
    id: 'pg-form-1',
    title: 'Formula & Mistake Log',
    tabLabel: 'Formulas',
    date: plus5Iso,
    layout: 'formula',
    paperStyle: 'grid',
    pageTint: 'blue',
    bookmarked: true,
    leftTitle: 'Must-Remember Formulas',
    leftBody: 'v = u + at\ns = ut + 1/2 at²\nv² = u² + 2as (check sign!)\nPV = nRT\nΔG = ΔH - TΔS',
    leftChecklist: [
      { id: 'cl-f1', text: 'Check SI units before substituting', done: true },
      { id: 'cl-f2', text: 'Watch sign convention in Thermodynamics', done: false },
    ],
    rightTitle: 'Mistakes to Avoid',
    rightBody:
      '1. Mixing up isothermal vs adiabatic work signs.\n2. Forgetting to convert cm to m in Optics.\n3. Confusing limiting reagent with excess reagent.',
    rightSchedule: [],
    mood: 'Focused',
    gratitude: 'Every mistake caught now is marks saved on exam day.',
    accentColor: '#4e739e',
    stickers: [],
    images: [],
    shapes: [],
    inkStrokes: [],
  };

  const diaryPage: NotebookSpread = {
    id: 'pg-diary-1',
    title: 'Quiet Evening Thoughts',
    tabLabel: 'Entry 1',
    date: todayIso,
    layout: 'kilonotes',
    paperStyle: 'lined',
    pageTint: 'butter',
    leftTitle: 'Dear Diary',
    leftBody:
      'Today felt lighter once I broke down my Physics chapters into tiny checkboxes. Taking a short tea break outside helped reset my focus completely.',
    leftChecklist: [],
    rightTitle: 'Little Wins',
    rightBody: '• Finished reading summary notes without rushing\n• Stayed hydrated\n• Kept desk neat',
    rightSchedule: [],
    mood: 'Peaceful',
    gratitude: 'A quiet room and warm light at sunset.',
    accentColor: '#c48c2d',
    stickers: [{ id: 'st-d1', kind: 'cup', x: 84, y: 12, scale: 0.9, rotate: -6 }],
    images: [],
    shapes: [],
    inkStrokes: [],
  };

  const gratitudePage: NotebookSpread = {
    id: 'pg-grat-1',
    title: 'Three Soft Things Today',
    tabLabel: 'Day 1',
    date: todayIso,
    layout: 'kilonotes',
    paperStyle: 'dots',
    pageTint: 'lavender',
    leftTitle: 'Grateful For',
    leftBody:
      '1. Crisp morning air through the window.\n2. Making steady progress toward my NEET dream.\n3. Supportive family and good warm tea.',
    leftChecklist: [],
    rightTitle: 'Affirmations & Notes',
    rightBody: 'I learn deeply when I stay calm and consistent.\nSmall daily steps add up to huge results.',
    rightSchedule: [],
    mood: 'Grateful',
    gratitude: 'Always moving forward gently.',
    accentColor: '#685b8a',
    stickers: [{ id: 'st-g1', kind: 'moon', x: 84, y: 74, scale: 0.95, rotate: 10 }],
    images: [],
    shapes: [],
    inkStrokes: [],
  };

  return [
    {
      id: 'nb-planner',
      title: 'Daily Planner',
      subtitle: 'Schedules & goals',
      category: 'Planner',
      coverColor: '#3f5a44',
      coverPattern: 'linen',
      coverEmblem: 'leaf',
      defaultLayout: 'planner',
      defaultPaper: 'lined',
      defaultTint: 'cream',
      pages: [plannerPage],
    },
    {
      id: 'nb-study',
      title: 'NEET Study Notes',
      subtitle: 'Physics & Chemistry',
      category: 'Study',
      coverColor: '#8c5b65',
      coverPattern: 'leather',
      coverEmblem: 'book',
      defaultLayout: 'kilonotes',
      defaultPaper: 'dots',
      defaultTint: 'white',
      pages: [studyVisualPage, cornellPage],
    },
    {
      id: 'nb-formulas',
      title: 'Formulas & Errors',
      subtitle: 'Mistakes & PYQs',
      category: 'Study',
      coverColor: '#3b4e66',
      coverPattern: 'linen',
      coverEmblem: 'cloud',
      defaultLayout: 'formula',
      defaultPaper: 'grid',
      defaultTint: 'blue',
      pages: [formulaPage],
    },
    {
      id: 'nb-diary',
      title: 'My Diary',
      subtitle: 'Evening reflections',
      category: 'Diary',
      coverColor: '#8f6c47',
      coverPattern: 'leather',
      coverEmblem: 'star',
      defaultLayout: 'kilonotes',
      defaultPaper: 'lined',
      defaultTint: 'butter',
      pages: [diaryPage],
    },
    {
      id: 'nb-gratitude',
      title: 'Gratitude',
      subtitle: 'Ideas & soft notes',
      category: 'Ideas',
      coverColor: '#5c5070',
      coverPattern: 'linen',
      coverEmblem: 'moon',
      defaultLayout: 'kilonotes',
      defaultPaper: 'dots',
      defaultTint: 'lavender',
      pages: [gratitudePage],
    },
  ];
}

export function getDefaultState(): PlannerState {
  const today = new Date();
  const todayIso = formatIso(today);
  const plus2 = new Date(today);
  plus2.setDate(today.getDate() + 2);
  const plus5 = new Date(today);
  plus5.setDate(today.getDate() + 5);
  const minus2 = new Date(today);
  minus2.setDate(today.getDate() - 2);
  const month = today.getMonth();
  const season =
    month >= 2 && month <= 4
      ? 'Spring'
      : month >= 5 && month <= 7
        ? 'Summer'
        : month >= 8 && month <= 10
          ? 'Autumn'
          : 'Winter';

  return {
    settings: {
      plannerName: 'Sylva',
      plannerLabel: 'Planner',
      welcomeTitle: 'Welcome back!',
      welcomeSubtitle: "Here's an overview of your Sylva Study Planner",
      plannerCode: 'NEET-2026',
      userName: 'Robin',
      userAvatar: 'ranger',
      userAvatarUrl: undefined,
      theme: 'ocean',
      spiralFinish: 'silver',
      homeBanner: undefined,
      season,
      rating: 4,
      defaultPaper: 'lined',
      tipOfDay: 'Open your Notebooks shelf to keep Daily Planner, NEET Study Notes, Formulas, and Diary cleanly separated.',
      featuredSnapshotId: 'snap-1',
      featuredTrackerId: 'trk-1',
      aiProvider: 'gemini',
    },
    tasks: [
      {
        id: 'task-1',
        title: 'Finish Laws of Motion DPP',
        category: 'Physics',
        icon: 'star',
        current: 4,
        target: 5,
        completed: false,
        priority: 'High',
        dueDate: todayIso,
        notes: 'Focus on friction and pulley free-body diagrams.',
      },
      {
        id: 'task-2',
        title: 'Solve 100 Chemistry MCQs',
        category: 'Chemistry',
        icon: 'leaf',
        current: 68,
        target: 100,
        completed: false,
        priority: 'High',
        dueDate: formatIso(plus2),
      },
      {
        id: 'task-3',
        title: 'Review formula mistake notebook',
        category: 'Revision',
        icon: 'book',
        current: 14,
        target: 25,
        completed: false,
        priority: 'Medium',
        dueDate: formatIso(plus5),
      },
      {
        id: 'task-4',
        title: 'Drink 8 glasses of water daily',
        category: 'Wellness',
        icon: 'coffee',
        current: 5,
        target: 8,
        completed: false,
        priority: 'Medium',
        dueDate: todayIso,
      },
      {
        id: 'task-5',
        title: 'Complete mock test error analysis',
        category: 'Practice',
        icon: 'sun',
        current: 3,
        target: 5,
        completed: false,
        priority: 'Medium',
        dueDate: formatIso(plus5),
      },
    ],
    events: [
      {
        id: 'evt-1',
        date: todayIso,
        time: '18:00',
        title: 'Physics numerical practice block',
        category: 'Focus',
        location: 'Study desk',
        notes: 'Work through Laws of Motion DPP questions inside the notebook.',
      },
      {
        id: 'evt-2',
        date: formatIso(plus2),
        time: '10:30',
        title: 'Chemistry Bonding revision',
        category: 'Focus',
        location: 'Study desk',
      },
      {
        id: 'evt-3',
        date: formatIso(plus5),
        time: '15:00',
        title: 'Weekly NEET part test',
        category: 'Focus',
        location: 'Home mock setup',
      },
      {
        id: 'evt-4',
        date: formatIso(minus2),
        time: '09:00',
        title: 'Deep focus desk reset',
        category: 'Personal',
        location: 'Home studio',
      },
    ],
    trackers: [
      {
        id: 'trk-1',
        name: 'PYQ Sets',
        icon: 'book',
        current: 12,
        target: 24,
        subtitle: 'Past-year question papers completed',
        items: [
          { id: 'ti-1', name: 'NEET 2024 Physics', done: true },
          { id: 'ti-2', name: 'NEET 2024 Chemistry', done: true },
          { id: 'ti-3', name: 'NEET 2023 Physics', done: false },
          { id: 'ti-4', name: 'NEET 2023 Chemistry', done: false },
        ],
      },
      {
        id: 'trk-2',
        name: 'Habits',
        icon: 'leaf',
        current: 18,
        target: 30,
        subtitle: 'Daily study check-ins this month',
        items: [
          { id: 'ti-6', name: 'Morning formula scan', done: true },
          { id: 'ti-7', name: 'Evening stretch', done: true },
          { id: 'ti-8', name: 'Night mistake review', done: false },
        ],
      },
      {
        id: 'trk-3',
        name: 'Mock Tests',
        icon: 'spark',
        current: 6,
        target: 20,
        subtitle: 'Full & part syllabus mocks',
        items: [
          { id: 'ti-9', name: 'Part Test 1 — Mechanics', done: true },
          { id: 'ti-10', name: 'Part Test 2 — Physical Chem', done: false },
        ],
      },
      {
        id: 'trk-4',
        name: 'Breaks',
        icon: 'cup',
        current: 7,
        target: 12,
        subtitle: 'Calm offline walks & tea breaks',
        items: [
          { id: 'ti-12', name: 'Evening walk', done: true },
          { id: 'ti-13', name: 'Stretching pause', done: false },
        ],
      },
      {
        id: 'trk-5',
        name: 'Doubts',
        icon: 'heart',
        current: 21,
        target: 50,
        subtitle: 'Tricky concepts cleared',
        items: [
          { id: 'ti-14', name: 'Rolling friction direction', done: true },
          { id: 'ti-15', name: 'VSEPR lone-pair repulsion', done: false },
        ],
      },
    ],
    syllabus: getDefaultNeetSyllabus(),
    snapshots: [
      {
        id: 'snap-1',
        title: 'My little forest trail',
        date: todayIso,
        caption: 'Golden afternoon light crossing the wooden footbridge.',
        scene: 'bridge',
      },
      {
        id: 'snap-2',
        title: 'Morning camp by the lake',
        date: formatIso(minus2),
        caption: 'Warm kettle steaming while the fog lifted from the water.',
        scene: 'camp',
      },
      {
        id: 'snap-3',
        title: 'Wildflower meadow notes',
        date: formatIso(minus2),
        caption: 'Sketched three new page divider motifs for revision.',
        scene: 'meadow',
      },
      {
        id: 'snap-4',
        title: 'Cozy reading cabin',
        date: formatIso(minus2),
        caption: 'Stack of NCERT chapters waiting for a quiet Sunday.',
        scene: 'cabin',
      },
    ],
    notes: [
      {
        id: 'note-1',
        title: 'Revision Ideas',
        content: '• Keep a dedicated Formula & Mistake Log notebook\n• Revise Organic reaction reagents every Sunday morning',
        category: 'Study',
        tint: 'parchment',
        pinned: true,
        updatedAt: todayIso,
        icon: 'leaf',
      },
      {
        id: 'note-2',
        title: 'Weak Topics to Fix',
        content: 'Rotational inertia theorems, Equilibrium ICE tables, and Ray Optics sign convention.',
        category: 'NEET',
        tint: 'honey',
        pinned: true,
        updatedAt: todayIso,
        icon: 'bag',
      },
      {
        id: 'note-3',
        title: 'Daily Reminder',
        content: 'Steady calm focus beats panic cramming. One clean chapter and DPP at a time.',
        category: 'Mindset',
        tint: 'rose',
        pinned: true,
        updatedAt: todayIso,
        icon: 'feather',
      },
    ],
    customStickers: [],
    studyLogs: [],
    mockTests: [
      {
        id: 'mt-starter',
        title: 'NEET Mini Diagnostic',
        description: 'Quick starter CBT test — upload your own sheets anytime to build custom mocks with AI.',
        durationMinutes: 10,
        positiveMarks: 4,
        negativeMarks: 1,
        createdAt: todayIso,
        sourceLabel: 'Starter set',
        questions: [
          {
            id: 'q-1',
            subject: 'Physics',
            question: 'A particle starts from rest with uniform acceleration a. The distance covered in the nth second is proportional to:',
            options: ['2n - 1', 'n²', '2n + 1', 'n'],
            correctIndex: 0,
            explanation: 'sₙ = u + (a/2)(2n - 1). Since u = 0, sₙ is directly proportional to (2n - 1).',
          },
          {
            id: 'q-2',
            subject: 'Chemistry',
            question: 'According to VSEPR theory, which molecule has a trigonal pyramidal shape?',
            options: ['BF₃', 'NH₃', 'CO₂', 'CH₄'],
            correctIndex: 1,
            explanation: 'NH₃ has 3 bond pairs and 1 lone pair on nitrogen (sp³ hybridized), resulting in a trigonal pyramidal geometry.',
          },
          {
            id: 'q-3',
            subject: 'Biology',
            question: 'Which cell organelle is known as the site of ATP synthesis via oxidative phosphorylation?',
            options: ['Golgi apparatus', 'Lysosome', 'Mitochondria', 'Peroxisome'],
            correctIndex: 2,
            explanation: 'The inner mitochondrial membrane houses the electron transport chain and ATP synthase for oxidative phosphorylation.',
          },
          {
            id: 'q-4',
            subject: 'Physics',
            question: 'Which kinematic equation connects final velocity v, initial velocity u, acceleration a, and displacement s?',
            options: ['v = u + as', 'v² = u² + 2as', 's = vt + ½at²', 'v² = u + 2as'],
            correctIndex: 1,
            explanation: 'The standard velocity-displacement relation for constant acceleration is v² = u² + 2as.',
          },
        ],
        attempts: [],
      },
    ],
    notebooks: getDefaultNotebooks(todayIso, formatIso(plus2), formatIso(plus5)),
  };
}

export const COZY_TIPS = [
  'Open your Notebooks shelf to keep Daily Planner, NEET Study Notes, Formulas, and Diary cleanly separated.',
  'Use the favorite pens on the right rail inside any notebook to switch between writing and highlighting in one tap.',
  'Try changing inside page tints to blush pink, cloud blue, mint, or cream from the Page Settings drawer on the left rail.',
  'Tap the Pomodoro timer on the left rail while solving Physics DPPs to keep your study sessions calm and focused.',
  'Click the pencil icon on any notebook cover to customize its pattern, emblem, pastel color, or upload your own cover image.',
  'Enjoy 10 cozy theme palettes inside Design—from Sylva Pine to Strawberry Milk, Matcha Latte, and Midnight Ink!',
];
