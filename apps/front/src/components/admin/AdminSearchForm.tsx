import type { FormEvent } from 'react';

import { Search } from 'lucide-react';

import { Button } from '../ui/button';
import { TextField } from '../ui/field';

type AdminSearchFormProps = {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
};

export const AdminSearchForm = ({ label, placeholder, value, onChange, onSubmit }: AdminSearchFormProps) => (
  <form noValidate onSubmit={onSubmit} className="mb-4 flex shrink-0 items-center gap-2">
    <TextField
      type="search"
      aria-label={label}
      placeholder={placeholder}
      startAdornment={<Search />}
      value={value}
      onChange={event => onChange(event.target.value)}
    />
    <Button type="submit" variant="outline">
      Rechercher
    </Button>
  </form>
);
