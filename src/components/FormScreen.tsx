// path: src/components/FormScreen.tsx
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, TextInput, View, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Colors, Appstyles as styles, ThemedText } from '@/styles/theme';
import type { IconName } from '@/utils/search-icons';

type FormScreenProps = {
  icon: IconName;
  title: string;
  /** The fields of the form. */
  children: ReactNode;
  submitLabel: string;
  canSubmit: boolean;
  onSubmit: () => void;
  loading?: boolean;
  error?: string | null;
  /** A second, quiet button below everything else. */
  secondary?: { label: string; onPress: () => void };
};

/** A screen with a title, some fields and a button. */
export function FormScreen({
  icon,
  title,
  children,
  submitLabel,
  canSubmit,
  onSubmit,
  loading,
  error,
  secondary,
}: FormScreenProps) {
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <ScrollView keyboardShouldPersistTaps="handled">
          <ScreenHeader icon={icon} title={title} />

          {children}

          <Button label={submitLabel} disabled={!canSubmit} loading={loading} onPress={onSubmit} />

          {error && <ThemedText style={styles.error}>{error}</ThemedText>}

          {secondary && <Button {...secondary} quiet disabled={loading} style={styles.secondaryButton} />}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function FormField({ label, ...input }: TextInputProps & { label: string }) {
  return (
    <View style={styles.inputGroup}>
      <ThemedText style={styles.label}>
        {label}
      </ThemedText>

      <TextInput
        style={styles.input}
        placeholderTextColor={Colors.textSecondary}
        returnKeyType="done"
        {...input}
      />
    </View>
  );
}
