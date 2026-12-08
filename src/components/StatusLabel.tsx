import { AlertCircle, AlertTriangle, ArrowDownRight, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { StatusTone } from '../utils/healthMetrics';

interface StatusLabelProps {
  label: string;
  tone: StatusTone;
  direction?: 'up' | 'down' | 'none';
}

const TONE_CLASSES: Record<StatusTone, string> = {
  normal: 'text-emerald-700 dark:text-emerald-400',
  elevated: 'text-amber-700 dark:text-amber-400',
  warning: 'text-orange-700 dark:text-orange-400',
  alert: 'text-rose-700 dark:text-rose-400',
};

export function StatusLabel({ label, tone, direction = 'none' }: StatusLabelProps) {
  const renderIcon = () => {
    if (direction === 'up') {
      return <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    }
    if (direction === 'down') {
      return <ArrowDownRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    }
    switch (tone) {
      case 'normal':
        return <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
      case 'elevated':
        return <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
      case 'warning':
        return <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
      case 'alert':
        return <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    }
  };

  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap ${TONE_CLASSES[tone]}`}>
      {renderIcon()}
      <span>{label}</span>
    </span>
  );
}
