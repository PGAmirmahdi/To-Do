import { useDeferredValue, useState } from 'react';
import { Autocomplete, Stack, TextField } from '@mui/material';
import { UserAvatar } from 'src/components/user-avatar';
import { useResource } from 'src/lib/use-resource';
import type { Person } from './types';

export function PersonPicker({ label, selected, onChange, options, size }: {
  label: string; selected: Person[]; onChange: (people: Person[]) => void; options?: Person[]; size?: 'small' | 'medium';
}) {
  const [search, setSearch] = useState('');
  const term = useDeferredValue(search);
  return options
    ? <Picker label={label} selected={selected} onChange={onChange} options={options} size={size} />
    : <DirectoryPicker label={label} selected={selected} onChange={onChange} term={term} setSearch={setSearch} size={size} />;
}

function Picker({ label, selected, onChange, options, onSearch, size }: {
  label: string; selected: Person[]; onChange: (people: Person[]) => void; options: Person[]; onSearch?: (term: string) => void; size?: 'small' | 'medium';
}) {
  return <Autocomplete multiple fullWidth size={size} options={options} value={selected} onChange={(_, people) => onChange(people)}
    onInputChange={(_, value, reason) => { if (reason === 'input' || reason === 'clear') onSearch?.(value); }}
    getOptionLabel={(option) => option.name} isOptionEqualToValue={(left, right) => left.id === right.id}
    renderOption={({ key, ...props }, person) => <li key={key} {...props}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
        <UserAvatar name={person.name} avatar_index={person.avatar_index} size={24} />{person.name}
      </Stack>
    </li>}
    noOptionsText="کاربری پیدا نشد" renderInput={(params) => <TextField {...params} label={label} />} />;
}

function DirectoryPicker({ label, selected, onChange, term, setSearch, size }: {
  label: string; selected: Person[]; onChange: (people: Person[]) => void; term: string; setSearch: (value: string) => void; size?: 'small' | 'medium';
}) {
  const { data } = useResource<{ data: Person[] }>('task-board/users?search=' + encodeURIComponent(term));
  const options = [...new Map([...selected, ...(data?.data ?? [])].map((person) => [person.id, person])).values()];
  return <Picker label={label} selected={selected} onChange={onChange} options={options} onSearch={setSearch} size={size} />;
}
