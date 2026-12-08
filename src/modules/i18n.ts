import { AppLanguage } from './types';

export interface TranslationBundle {
  appTitle: string;
  nav: {
    dashboard: string;
    session: string;
    dailyReports: string;
    history: string;
    analytics: string;
    guide: string;
    settings: string;
    more: string;
  };
  greetings: {
    morning: string;
    afternoon: string;
    evening: string;
  };
  timer: {
    ready: string;
    focusPhase: string;
    eyeRestPhase: string;
    focusMessage: string;
    eyeRestMessage: string;
    eyeRestInstruction: string;
    start: string;
    pause: string;
    resume: string;
    stop: string;
    remaining: string;
    cyclesCompleted: string;
    activeTime: string;
    pausedTime: string;
  };
  modes: {
    screen: string;
    study: string;
    custom: string;
  };
  dashboard: {
    totalScreenTime: string;
    totalStudyTime: string;
    completedEyeBreaks: string;
    totalSessions: string;
    dailyFocusGoal: string;
    goalCompletion: string;
    totalActive: string;
    totalPaused: string;
    quickStart: string;
  };
  trackerNotice: string;
}

const EN: TranslationBundle = {
  appTitle: 'EyeCare 20:20',
  nav: {
    dashboard: 'Dashboard',
    session: 'Start Session',
    dailyReports: 'Daily Reports',
    history: 'History',
    analytics: 'Analytics',
    guide: 'Eye Care Guide',
    settings: 'Settings',
    more: 'More',
  },
  greetings: {
    morning: 'Good morning, protect your vision today',
    afternoon: 'Good afternoon, keep a balanced pace',
    evening: 'Good evening, give your eyes gentle rest',
  },
  timer: {
    ready: 'Ready to begin',
    focusPhase: 'Focus Phase',
    eyeRestPhase: 'Eye Rest Phase',
    focusMessage: 'Focus on your work or study.',
    eyeRestMessage: 'Look at an object at least 20 feet away.',
    eyeRestInstruction: 'Relax your shoulders, blink naturally, and let your gaze rest on a distant point.',
    start: 'Start',
    pause: 'Pause',
    resume: 'Resume',
    stop: 'Stop',
    remaining: 'Remaining',
    cyclesCompleted: 'Cycles completed',
    activeTime: 'Active time',
    pausedTime: 'Paused time',
  },
  modes: {
    screen: 'Screen Mode',
    study: 'Study Mode',
    custom: 'Custom Mode',
  },
  dashboard: {
    totalScreenTime: 'Total Screen Time',
    totalStudyTime: 'Total Study Time',
    completedEyeBreaks: 'Completed Eye Breaks',
    totalSessions: 'Total Sessions',
    dailyFocusGoal: 'Daily Focus Goal',
    goalCompletion: 'Goal completion',
    totalActive: 'Total active time',
    totalPaused: 'Total paused time',
    quickStart: 'Quick Start Session',
  },
  trackerNotice: 'Tracks only sessions you start inside EyeCare 20:20. PWAs cannot monitor device-wide OS screen usage.',
};

const BN: TranslationBundle = {
  appTitle: 'EyeCare 20:20',
  nav: {
    dashboard: 'ড্যাশবোর্ড',
    session: 'সেশন শুরু',
    dailyReports: 'দৈনিক রিপোর্ট',
    history: 'ইতিহাস',
    analytics: 'অ্যানালিটিক্স',
    guide: 'চোখের যত্ন গাইড',
    settings: 'সেটিংস',
    more: 'আরও',
  },
  greetings: {
    morning: 'সুপ্রভাত, আজ আপনার চোখের যত্ন নিন',
    afternoon: 'শুভ অপরাহ্ণ, সুস্থ গতিতে কাজ করুন',
    evening: 'শুভ সন্ধ্যা, চোখকে নিয়মিত বিশ্রাম দিন',
  },
  timer: {
    ready: 'শুরু করার জন্য প্রস্তুত',
    focusPhase: 'ফোকাস পর্ব',
    eyeRestPhase: 'চোখের বিশ্রাম পর্ব',
    focusMessage: 'আপনার কাজ বা পড়াশোনায় মনোযোগ দিন।',
    eyeRestMessage: 'কমপক্ষে ২০ ফুট দূরের কোনো বস্তুর দিকে তাকান।',
    eyeRestInstruction: 'কাঁধ শিথিল করুন, স্বাভাবিকভাবে পলক ফেলুন এবং দূরের দৃশ্যে চোখ রাখুন।',
    start: 'শুরু করুন',
    pause: 'বিরতি',
    resume: 'পুনরায় শুরু',
    stop: 'থামান',
    remaining: 'বাকি সময়',
    cyclesCompleted: 'সম্পন্ন চক্র',
    activeTime: 'সক্রিয় সময়',
    pausedTime: 'বিরতির সময়',
  },
  modes: {
    screen: 'স্ক্রিন মোড',
    study: 'স্টাডি মোড',
    custom: 'কাস্টম মোড',
  },
  dashboard: {
    totalScreenTime: 'মোট স্ক্রিন সময়',
    totalStudyTime: 'মোট পড়াশোনার সময়',
    completedEyeBreaks: 'সম্পন্ন চোখের বিশ্রাম',
    totalSessions: 'মোট সেশন',
    dailyFocusGoal: 'দৈনিক ফোকাস লক্ষ্য',
    goalCompletion: 'লক্ষ্য অর্জন',
    totalActive: 'মোট সক্রিয় সময়',
    totalPaused: 'মোট বিরতির সময়',
    quickStart: 'দ্রুত সেশন শুরু করুন',
  },
  trackerNotice: 'এই অ্যাপে আপনি যে সেশনগুলো শুরু করবেন শুধু সেগুলোই হিসাব করা হয়।',
};

export function getTranslations(lang: AppLanguage): TranslationBundle {
  return lang === 'bn' ? BN : EN;
}
