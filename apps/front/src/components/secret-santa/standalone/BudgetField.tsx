import { cn } from '../../../utils/cn';
import { wholeEurosFormatter } from '../../../utils/currency.utils';
import { TextField } from '../../ui/field';

const SUGGESTIONS = ['10', '20', '30', '50'];

type BudgetFieldProps = {
  value: string;
  onChange: (value: string) => void;
  error?: string;
};

/** Optional budget, in whole euros, with the usual amounts one tap away. */
export const BudgetField = ({ value, onChange, error }: BudgetFieldProps) => (
  <div className="flex flex-col gap-2">
    <TextField
      label="Budget par cadeau"
      inputMode="numeric"
      placeholder="Libre"
      value={value}
      onChange={event => onChange(event.target.value.trim())}
      endAdornment={<span className="pr-2.5">€</span>}
      error={!!error}
      helperText={error}
    />
    <div className="flex flex-wrap gap-2">
      {SUGGESTIONS.map(amount => (
        <button
          key={amount}
          type="button"
          aria-pressed={value === amount}
          onClick={() => onChange(value === amount ? '' : amount)}
          className={cn(
            'h-9 rounded-full border px-3.5 font-medium text-muted-foreground text-sm transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring',
            value === amount && 'border-primary bg-primary text-primary-foreground hover:bg-primary',
          )}
        >
          {wholeEurosFormatter.format(Number(amount))}
        </button>
      ))}
    </div>
  </div>
);
