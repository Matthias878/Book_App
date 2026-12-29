// path: src/app/profile_pages/log_in.tsx
import { useState } from 'react';

import { logIn, signUp } from '@/backend/api';
import { FormField, FormScreen } from '@/components/FormScreen';
import { ProfileFields } from '@/components/ProfileFields';
import { getProfile } from '@/constants/account';
import { useSubmit } from '@/hooks/use-submit';
import { syncAccount } from '@/utils/sync';

/** Logs in, or creates an account first. */
export default function LogInScreen() {
  const [isNew, setIsNew] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profile, setProfile] = useState(getProfile);
  const { loading, error, clearError, submit } = useSubmit();

  const address = email.trim();
  const name = profile.name.trim();
  const canSubmit = !loading && !!address && !!password && (!isNew || (!!name && !!profile.handle));

  function handleSubmit() {
    if (!canSubmit) return;

    submit(async () => {
      await (isNew ? signUp(address, password, { ...profile, name }) : logIn(address, password));
      // The user is logged in now, even if this fails. It is tried again later.
      await syncAccount().catch(() => {});
    });
  }

  function handleSwitch() {
    setIsNew(!isNew);
    clearError();
  }

  return (
    <FormScreen
      icon="log-in"
      title={isNew ? 'Create account' : 'Log in'}
      submitLabel={isNew ? 'Create account' : 'Log in'}
      canSubmit={canSubmit}
      onSubmit={handleSubmit}
      loading={loading}
      error={error}
      secondary={{
        label: isNew ? 'I already have an account' : 'I have no account yet',
        onPress: handleSwitch,
      }}
    >
      {isNew && <ProfileFields profile={profile} onChange={setProfile} />}

      <FormField
        label="EMAIL"
        placeholder="scheherazade@example.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
      />

      <FormField
        label="PASSWORD"
        placeholder="Open sesame"
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={handleSubmit}
        secureTextEntry
        autoCapitalize="none"
        autoComplete={isNew ? 'new-password' : 'current-password'}
      />
    </FormScreen>
  );
}
