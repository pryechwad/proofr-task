import { AlertCircle, Check, Lightbulb, Target } from 'lucide-react';
import { SignalBar } from '@/components/ui/score';
import { Badge } from '@/components/ui/primitives';
import type { Match, SignalKey, Weight } from '@/types';

export const DEFAULT_WEIGHTS: Weight[] = [
  { key: 'skills', label: 'Skills overlap', weight: 30 },
  { key: 'experience', label: 'Experience relevance', weight: 15 },
  { key: 'education', label: 'Education', weight: 5 },
  { key: 'industry', label: 'Industry alignment', weight: 15 },
  { key: 'projects', label: 'Project relevance', weight: 15 },
  { key: 'role', label: 'Role compatibility', weight: 10 },
  { key: 'stageLocation', label: 'Stage & location', weight: 10 },
];

export function MatchBreakdown({ match, weights = DEFAULT_WEIGHTS }: { match: Match; weights?: Weight[] }) {
  return (
    <div className="space-y-3">
      {weights.map((w) => (
        <SignalBar key={w.key} label={w.label} value={match.breakdown[w.key as SignalKey] ?? 0} weight={w.weight} />
      ))}
    </div>
  );
}

export function MatchReasons({ match, compact }: { match: Match; compact?: boolean }) {
  const e = match.explanation;
  return (
    <div className="space-y-4 text-[13px]">
      {e.reasons.length > 0 ? (
        <ul className="space-y-1.5">
          {e.reasons.map((r) => (
            <li key={r} className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-accent" /> <span className="text-ink-2">{r}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">No strong overlap found in the data we have.</p>
      )}
      {!compact && (
        <>
          {(e.sharedSkills.length > 0 || e.industryOverlap.length > 0) && (
            <div className="flex flex-wrap gap-1.5">
              {e.sharedSkills.map((s) => (
                <Badge key={s} tone="accent">{s}</Badge>
              ))}
              {e.industryOverlap.map((s) => (
                <Badge key={s} tone="info">{s}</Badge>
              ))}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-md border border-line bg-canvas p-3">
              <div className="mb-1 flex items-center gap-1.5 text-[11.5px] font-medium text-muted">
                <Target className="size-3.5" /> Potential contribution
              </div>
              <p className="text-ink-2">{e.potentialContribution}</p>
            </div>
            <div className="rounded-md border border-accent/15 bg-accent-soft/60 p-3">
              <div className="mb-1 flex items-center gap-1.5 text-[11.5px] font-medium text-accent-ink">
                <Lightbulb className="size-3.5" /> Outreach angle
              </div>
              <p className="text-ink-2">{e.outreachAngle}</p>
            </div>
          </div>
          {e.missingInfo.length > 0 && (
            <div>
              <div className="mb-1 flex items-center gap-1.5 text-[11.5px] font-medium text-muted">
                <AlertCircle className="size-3.5" /> Missing information
              </div>
              <ul className="space-y-0.5 text-[12.5px] text-muted">
                {e.missingInfo.map((m) => (
                  <li key={m}>· {m}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
