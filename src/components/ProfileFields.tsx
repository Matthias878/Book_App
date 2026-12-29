// path: src/components/ProfileFields.tsx
import { FormField } from '@/components/FormScreen';
import { toHandle, type Profile } from '@/constants/account';

type ProfileFieldsProps = {
  profile: Profile;
  onChange: (profile: Profile) => void;
};

/** The fields for everything others can see of the user. */
export function ProfileFields({ profile, onChange }: ProfileFieldsProps) {
  return (
    <>
      <FormField
        label="NAME"
        placeholder="Scheherazade"
        value={profile.name}
        onChangeText={name => onChange({ ...profile, name })}
        autoCapitalize="words"
        autoComplete="name"
      />

      <FormField
        label="HANDLE"
        placeholder="scheherazade"
        value={profile.handle}
        onChangeText={text => onChange({ ...profile, handle: toHandle(text) })}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username-new"
      />
    </>
  );
}
