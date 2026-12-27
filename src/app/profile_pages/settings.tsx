// path: src/app/profile_pages/settings.tsx
import { router } from 'expo-router';
import Settings from 'lucide-react-native/icons/settings';
import { useState } from 'react';

import { logOut, saveProfile } from '@/backend/api';
import { FormScreen } from '@/components/FormScreen';
import { ProfileFields } from '@/components/ProfileFields';
import { getAccount, getProfile } from '@/constants/account';
import { useSubmit } from '@/hooks/use-submit';

export default function SettingsScreen() {
  const [{ name, handle }, setProfile] = useState(getProfile);
  const { loading, error, submit } = useSubmit();

  return (
    <FormScreen
      icon={Settings}
      title="Settings"
      submitLabel="Save"
      canSubmit={!loading && !!name.trim() && !!handle}
      onSubmit={() => submit(() => saveProfile({ name: name.trim(), handle }))}
      loading={loading}
      error={error}
      secondary={getAccount()
        ? { label: 'Log out', onPress: () => submit(logOut) }
        : { label: 'Log in', onPress: () => router.replace('/profile_pages/log_in') }}
    >
      <ProfileFields profile={{ name, handle }} onChange={setProfile} />
    </FormScreen>
  );
}
