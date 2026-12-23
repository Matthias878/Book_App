// path: src/components/FormScreen.tsx
import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Appstyles as styles, ThemedText } from '@/styles/theme';

type FormScreenProps = {
  icon: LucideIcon;
  title: string;
  /** The fields of the form. */
  children: ReactNode;
  submitLabel: string;
  canSubmit: boolean;
  onSubmit: () => void;
  loading?: boolean;
  error?: string | null;
};

/** A screen with a title, some fields and one button. */
export function FormScreen({
  icon: Icon,
  title,
  children,
  submitLabel,
  canSubmit,
  onSubmit,
  loading,
  error,
}: FormScreenProps) {
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView behavior="padding" style={local.fill}>
        <ScrollView keyboardShouldPersistTaps="handled">

          <View style={styles.headerContainer}>
            <View style={styles.iconContainer}>
              <Icon size={21} color={Colors.dark.text} strokeWidth={2} />
            </View>

            <ThemedText type="subtitle" style={styles.headerTitle}>
              {title}
            </ThemedText>
          </View>

          {children}

          <Pressable
            disabled={!canSubmit}
            onPress={onSubmit}
            style={({ pressed }) => [
              styles.button,
              pressed && styles.buttonPressed,
              !canSubmit && styles.buttonDisabled,
            ]}
          >
            {loading ? (
              <ActivityIndicator color={Colors.dark.text} />
            ) : (
              <ThemedText style={styles.buttonText}>
                {submitLabel}
              </ThemedText>
            )}
          </Pressable>

          {error && (
            <ThemedText style={local.error}>
              {error}
            </ThemedText>
          )}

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
        placeholderTextColor={Colors.dark.textSecondary}
        returnKeyType="done"
        {...input}
      />
    </View>
  );
}

const local = StyleSheet.create({
  fill: { flex: 1 },
  error: {
    marginTop: 16,
    color: '#E5484D',
  },
});
