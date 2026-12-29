// path: src/app/profile_pages/settings.tsx
import { router } from 'expo-router';
import { useState } from 'react';

import { saveProfile } from '@/backend/api';
import { FormScreen } from '@/components/FormScreen';
import { ProfileFields } from '@/components/ProfileFields';
import { getAccount, getProfile } from '@/constants/account';
import { useSubmit } from '@/hooks/use-submit';
import { leaveAccount } from '@/utils/sync';

export default function SettingsScreen() {
  const [{ name, handle }, setProfile] = useState(getProfile);
  const { loading, error, submit } = useSubmit();

  return (
    <FormScreen
      icon="settings"
      title="Settings"
      submitLabel="Save"
      canSubmit={!loading && !!name.trim() && !!handle}
      onSubmit={() => submit(() => saveProfile({ name: name.trim(), handle }))}
      loading={loading}
      error={error}
      secondary={getAccount()
        ? { label: 'Log out', onPress: () => submit(leaveAccount) }
        : { label: 'Log in', onPress: () => router.replace('/profile_pages/log_in') }}
    >
      <ProfileFields profile={{ name, handle }} onChange={setProfile} />
    </FormScreen>
  );
}
