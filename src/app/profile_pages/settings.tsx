// path: src/app/profile_pages/settings.tsx
import Settings from 'lucide-react-native/icons/settings';
import { useState } from 'react';

import { logOut, saveProfile } from '@/backend/api';
import { FormScreen } from '@/components/FormScreen';
import { ProfileFields } from '@/components/ProfileFields';
import { getProfile } from '@/constants/account';
import { useSubmit } from '@/hooks/use-submit';

/** Only opened while someone is logged in. */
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
      secondary={{ label: 'Log out', onPress: () => submit(logOut) }}
    >
      <ProfileFields profile={{ name, handle }} onChange={setProfile} />
    </FormScreen>
  );
}
