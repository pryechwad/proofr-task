import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { Bookmark, BookmarkCheck, EyeOff, Eye, KanbanSquare, Mail, MoreHorizontal, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useFounderActions } from '@/hooks/useFounderActions';
import { cn } from '@/lib/utils';

/** Compact action cluster used in founder lists. */
export function FounderRowActions({ id, saved, dismissed, inOutreach }: { id: string; saved: boolean; dismissed: boolean; inOutreach: boolean }) {
  const a = useFounderActions();
  const nav = useNavigate();
  return (
    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
      <Button
        size="icon"
        variant="ghost"
        aria-label={saved ? 'Unsave founder' : 'Save founder'}
        title={saved ? 'Saved' : 'Save'}
        onClick={() => a.save.mutate({ id, saved })}
        disabled={a.save.isPending}
      >
        {saved ? <BookmarkCheck className="text-accent" /> : <Bookmark />}
      </Button>
      <Button size="sm" variant="secondary" onClick={() => a.generate.mutate(id)} loading={a.generate.isPending && a.generate.variables === id}>
        <Mail /> <span className="hidden sm:inline">Email</span>
      </Button>
      <Dropdown.Root>
        <Dropdown.Trigger asChild>
          <Button size="icon" variant="ghost" aria-label="More actions">
            <MoreHorizontal />
          </Button>
        </Dropdown.Trigger>
        <Dropdown.Portal>
          <Dropdown.Content align="end" sideOffset={4} className="z-50 min-w-[200px] rounded-lg border border-line bg-surface p-1 shadow-pop animate-fade-in">
            <Item icon={UserRound} onSelect={() => nav(`/app/founders/${id}`)}>View profile</Item>
            <Item icon={KanbanSquare} onSelect={() => a.addToOutreach.mutate(id)} disabled={inOutreach}>
              {inOutreach ? 'In outreach pipeline' : 'Add to outreach'}
            </Item>
            <Dropdown.Separator className="my-1 h-px bg-line" />
            <Item icon={dismissed ? Eye : EyeOff} onSelect={() => a.dismiss.mutate({ id, dismissed })}>
              {dismissed ? 'Restore to matches' : 'Mark as not relevant'}
            </Item>
          </Dropdown.Content>
        </Dropdown.Portal>
      </Dropdown.Root>
    </div>
  );
}

function Item({ icon: Icon, children, onSelect, disabled }: { icon: typeof Mail; children: React.ReactNode; onSelect: () => void; disabled?: boolean }) {
  return (
    <Dropdown.Item
      disabled={disabled}
      onSelect={onSelect}
      className={cn('flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] outline-none data-[highlighted]:bg-subtle data-[disabled]:cursor-default data-[disabled]:opacity-50')}
    >
      <Icon className="size-4 text-muted" /> {children}
    </Dropdown.Item>
  );
}
