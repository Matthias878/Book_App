// path: src/app/feed_pages/add_friend.tsx
import { router } from 'expo-router';
import { useState } from 'react';

import { FormField, FormScreen } from '@/components/FormScreen';
import { toHandle } from '@/constants/account';
import { useSubmit } from '@/hooks/use-submit';
import { setFriend } from '@/utils/friends';

/** Adds the user with this handle as a friend, then shows their profile. */
export default function AddFriendScreen() {
  const [handle, setHandle] = useState('');
  const { loading, error, submit } = useSubmit();
  const canSubmit = !loading && !!handle;

  function handleSubmit() {
    if (!canSubmit) return;

    submit(
      () => setFriend(handle, true),
      () => router.replace({ pathname: '/profile_screen', params: { handle } }),
    );
  }

  return (
    <FormScreen
      icon="user-plus"
      title="Add friend"
      submitLabel="Add friend"
      canSubmit={canSubmit}
      onSubmit={handleSubmit}
      loading={loading}
      error={error}
    >
      <FormField
        label="HANDLE"
        placeholder="@scheherazade"
        value={handle && `@${handle}`}
        onChangeText={text => setHandle(toHandle(text))}
        onSubmitEditing={handleSubmit}
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
      />
    </FormScreen>
  );
}
