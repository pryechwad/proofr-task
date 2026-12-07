import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Product film: a real screen recording of the running app (sign-up → resume → matches →
 * founder → email → dashboard), with camera zooms recorded in. Chapters seek the video.
 */
const CHAPTERS = [
  { at: 0, label: 'Sign up' },
  { at: 12, label: 'Resume' },
  { at: 34, label: 'Matches' },
  { at: 50, label: 'Founder' },
  { at: 58, label: 'Email' },
  { at: 72, label: 'Dashboard' },
];

export function HeroFilm() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(81);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const onTime = () => setT(v.currentTime);
    const onMeta = () => Number.isFinite(v.duration) && setDur(v.duration);
    v.addEventListener('timeupdate', onTime);
    v.addEventListener('loadedmetadata', onMeta);
    return () => {
      v.removeEventListener('timeupdate', onTime);
      v.removeEventListener('loadedmetadata', onMeta);
    };
  }, []);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };
  const seek = (s: number) => {
    const v = ref.current;
    if (!v) return;
    v.currentTime = s;
    void v.play();
    setPlaying(true);
  };
  const active = CHAPTERS.reduce((a, c, i) => (t >= c.at ? i : a), 0);

  return (
    <div className="relative">
      <div className="relative rounded-2xl border border-white/10 bg-white/[0.04] p-2 shadow-[0_40px_120px_-30px_rgb(45_212_191/0.25)] backdrop-blur">
        <div className="flex items-center gap-1.5 px-2 pb-2 pt-0.5">
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="mx-auto rounded-md bg-white/[0.06] px-10 py-0.5 text-[11px] text-white/40">proofr.app · {CHAPTERS[active].label.toLowerCase()}</span>
        </div>
        <div className="group relative overflow-hidden rounded-lg bg-[#f4f4f2]">
          <video
            ref={ref}
            src="/tour/product-tour.webm"
            poster="/tour/poster.png"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            className="block aspect-[16/10] w-full"
            aria-label="Product tour: signing up, uploading a resume, reviewing matches, generating an email and the dashboard"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/45 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          <button
            onClick={toggle}
            className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/20 bg-black/55 py-1.5 pl-2 pr-3 text-[12px] font-medium text-white backdrop-blur transition-all hover:bg-black/70"
            aria-label={playing ? 'Pause product tour' : 'Play product tour'}
          >
            <span className="grid size-6 place-items-center rounded-full bg-white text-black">
              {playing ? <Pause className="size-3" /> : <Play className="size-3 translate-x-px" />}
            </span>
            {playing ? 'Playing product tour' : 'Play product tour'}
          </button>
          <span className="absolute bottom-4 right-4 hidden items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 font-mono text-[11px] text-white/80 backdrop-blur sm:flex">
            {fmt(t)} / {fmt(dur)}
          </span>
        </div>
      </div>

      {/* chapters */}
      <div className="mt-4 grid grid-cols-6 gap-2 sm:gap-3">
        {CHAPTERS.map((c, i) => {
          const end = CHAPTERS[i + 1]?.at ?? dur;
          const pct = t >= end ? 100 : t <= c.at ? 0 : ((t - c.at) / (end - c.at)) * 100;
          return (
            <button key={c.label} onClick={() => seek(c.at)} className="group text-left" aria-label={`Jump to ${c.label}`}>
              <div className="h-[3px] overflow-hidden rounded-full bg-white/10">
                <div className={cn('h-full rounded-full', i === active ? 'bg-white' : 'bg-white/45')} style={{ width: `${pct}%` }} />
              </div>
              <div className={cn('mt-2 hidden text-[12px] transition-colors sm:block', i === active ? 'text-white' : 'text-white/35 group-hover:text-white/65')}>{c.label}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function fmt(s: number) {
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}
