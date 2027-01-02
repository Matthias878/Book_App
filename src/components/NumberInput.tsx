// path: src/components/NumberInput.tsx
import { useState } from 'react';
import { TextInput, type TextInputProps } from 'react-native';

type NumberInputProps = {
  label: string;
  value: number;
  /** Called with each digit, but not while the input is empty. */
  onChange: (value: number) => void;
} & Omit<TextInputProps, 'value' | 'onChange'>;

/** An input for a whole number, which looks like any other text until it is tapped. */
export function NumberInput({ label, value, onChange, ...input }: NumberInputProps) {
  /** Only while typing, when it can be empty or larger than allowed. */
  const [typed, setTyped] = useState<string | null>(null);

  function handleChange(text: string) {
    const digits = text.replace(/\D/g, '');
    setTyped(digits);
    if (digits) onChange(Number(digits));
  }

  return (
    <TextInput
      accessibilityLabel={label}
      value={typed ?? String(value)}
      onChangeText={handleChange}
      onBlur={() => setTyped(null)}
      keyboardType="number-pad"
      returnKeyType="done"
      selectTextOnFocus
      {...input}
    />
  );
}
