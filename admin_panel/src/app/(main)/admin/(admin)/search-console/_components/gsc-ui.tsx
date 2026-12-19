import * as React from 'react';

import { Button as BaseButton } from '@/components/ui/button';
import {
  Card as BaseCard,
  CardContent as BaseCardContent,
  CardDescription as BaseCardDescription,
  CardHeader as BaseCardHeader,
  CardTitle as BaseCardTitle,
} from '@/components/ui/card';
import { Input as BaseInput } from '@/components/ui/input';
import { SelectTrigger as BaseSelectTrigger } from '@/components/ui/select';
import { cn } from '@/lib/utils';

// The Search Console uses the same surfaces and controls as the Users admin page.
export function Card({ className, ...props }: React.ComponentProps<typeof BaseCard>) {
  return <BaseCard className={cn('min-w-0 overflow-hidden rounded-[32px] border-gm-border-soft bg-gm-surface/20 shadow-xl backdrop-blur-sm [&_table]:w-full [&_thead]:bg-gm-surface/40 [&_th]:py-5 [&_th]:text-[10px] [&_th]:font-bold [&_th]:uppercase [&_th]:tracking-widest [&_th]:text-gm-muted [&_tbody_tr]:border-gm-border-soft [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-gm-primary/[0.03] [&_tbody_td]:py-4', className)} {...props} />;
}

export function CardHeader({ className, ...props }: React.ComponentProps<typeof BaseCardHeader>) {
  return <BaseCardHeader className={cn('border-b border-gm-border-soft bg-gm-surface/40 px-6 py-5 md:px-8', className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.ComponentProps<typeof BaseCardTitle>) {
  return <BaseCardTitle className={cn('font-serif text-xl font-normal text-gm-text', className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.ComponentProps<typeof BaseCardDescription>) {
  return <BaseCardDescription className={cn('font-serif text-sm italic text-gm-muted', className)} {...props} />;
}

export function CardContent({ className, ...props }: React.ComponentProps<typeof BaseCardContent>) {
  return <BaseCardContent className={cn('px-6 md:px-8', className)} {...props} />;
}

export function Button({ className, ...props }: React.ComponentProps<typeof BaseButton>) {
  return <BaseButton className={cn('h-10 rounded-full px-5 text-[10px] font-bold uppercase tracking-widest transition-all', className)} {...props} />;
}

export function Input({ className, ...props }: React.ComponentProps<typeof BaseInput>) {
  return <BaseInput className={cn('h-11 rounded-2xl border-gm-border-soft bg-gm-surface/40 text-sm focus-visible:ring-gm-gold/50', className)} {...props} />;
}

export function SelectTrigger({ className, ...props }: React.ComponentProps<typeof BaseSelectTrigger>) {
  return <BaseSelectTrigger className={cn('h-11 rounded-2xl border-gm-border-soft bg-gm-surface/40 text-sm focus-visible:ring-gm-gold/50', className)} {...props} />;
}
