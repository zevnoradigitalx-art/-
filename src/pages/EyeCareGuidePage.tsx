import React, { useState } from 'react';
import {
  AlertCircle,
  Armchair,
  Coffee,
  Eye,
  Monitor,
  Moon,
  Sun,
  Timer,
} from 'lucide-react';
import { getTranslations } from '../modules/i18n';
import { AppLanguage } from '../modules/types';

interface EyeCareGuidePageProps {
  language: AppLanguage;
}

const DESK_IMG_PATH = '/src/assets/images/eye_care_ergonomic_desk_1796745309951.jpg';

const GUIDE_TOPICS = [
  {
    title: '01. The 20-20-20 Rule',
    icon: Timer,
    body: 'Every 20 minutes of near-focus screen work or reading, shift your gaze to an object at least 20 feet (6 meters) away for at least 20 seconds. Relaxing your focusing muscles helps reduce visual fatigue during long study or work blocks.',
  },
  {
    title: '02. Blink Consciously and Often',
    icon: Eye,
    body: 'People blink noticeably less when concentrating on digital screens, which dries out the tear film. Make a gentle habit of full, complete blinks—especially during your 20-second rest intervals.',
  },
  {
    title: '03. Proper Screen Distance',
    icon: Monitor,
    body: 'Position your monitor roughly an arm’s length away (about 50 to 70 cm). For phones or tablets, avoid holding the device close to your face; increase font sizes instead of leaning forward.',
  },
  {
    title: '04. Balanced Screen Brightness',
    icon: Sun,
    body: 'Match your display brightness to your surrounding room lighting. If your screen looks like a bright light source in a dim room, it is too bright; if it looks dull gray, raise it slightly.',
  },
  {
    title: '05. Soft, Glare-Free Room Lighting',
    icon: Sun,
    body: 'Avoid placing screens directly in front of a bright window or under harsh overhead glare. Position windows to the side of your desk and use warm, diffused ambient light.',
  },
  {
    title: '06. Comfortable Reading Posture',
    icon: Armchair,
    body: 'Keep the top edge of your monitor at or slightly below eye level so your neck remains neutral and your eyelids naturally cover a comfortable portion of the eye surface.',
  },
  {
    title: '07. Regular Longer Breaks',
    icon: Coffee,
    body: 'Alongside 20-second micro-breaks, stand up every 1 to 2 hours for a few minutes of movement away from near-focus tasks to reset posture and circulation.',
  },
  {
    title: '08. Adequate Restorative Sleep',
    icon: Moon,
    body: 'Quality sleep gives your eyes uninterrupted recovery time and tear-film restoration. Dim screens in the evening and finish study sessions well before bedtime when possible.',
  },
];

export const EyeCareGuidePage: React.FC<EyeCareGuidePageProps> = ({ language }) => {
  const t = getTranslations(language);
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          {t.nav.guide}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Practical habits for comfortable screen work, reading, and long study days.
        </p>
      </div>

      {/* Hero Ergonomic Showcase */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-5 min-h-[220px] bg-slate-100 dark:bg-slate-800">
          {!imgFailed ? (
            <img
              src={DESK_IMG_PATH}
              alt="Ergonomic study workspace with natural window daylight and arm-length monitor distance"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-6 text-slate-400">
              <Monitor className="w-12 h-12" />
            </div>
          )}
        </div>
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Why the 20-20-20 Routine Works
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Sustained near work keeps your eye’s ciliary focusing muscle contracted. Shifting focus to a distant
            point (20 feet or farther) allows that muscle to relax while reminding you to blink and reset your
            posture.
          </p>
        </div>
      </div>

      {/* 8 Educational Guide Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {GUIDE_TOPICS.map((topic) => {
          const Icon = topic.icon;
          return (
            <article
              key={topic.title}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {topic.title}
                </h3>
              </div>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {topic.body}
              </p>
            </article>
          );
        })}
      </div>

      {/* Medical / Educational Disclaimer */}
      <div className="rounded-2xl bg-slate-100 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-5 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <strong className="text-slate-900 dark:text-slate-100">Important Notice:</strong> Regular reminders and
          healthy visual habits can help reduce everyday digital eye strain, but they do not guarantee protection
          from all eye problems. EyeCare 20:20 does not provide medical diagnosis or treatment—consult an eye care
          professional if you experience persistent discomfort, blurred vision, or headaches.
        </div>
      </div>
    </div>
  );
};
