import { useState } from 'react';
import { acceptRules } from '@/api/auth';
import { errorMessage } from '@/api/client';
import { useSession } from '@/auth/session';
import { AuthScreen } from '@/components/auth-screen';
import { Button } from '@/components/button';
import { FormError } from '@/components/form-error';
import { RulesAgreement } from '@/components/rules-agreement';

/** For members who joined before the Rules of Engagement existed: they accept them before using the app. */
export function AcceptRulesScreen() {
  const { setUser, signOut } = useSession();
  const [accepted, setAccepted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  async function submit() {
    setError(undefined);
    setSaving(true);
    try {
      setUser(await acceptRules());
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <AuthScreen
      title="Before you continue"
      subtitle="We have added Rules of Engagement for all members. Please read and accept them to keep using the app.">
      <RulesAgreement accepted={accepted} onChange={setAccepted} />
      <FormError message={error} />
      <Button title="Accept and continue" onPress={submit} loading={saving} disabled={!accepted} />
      <Button title="Sign out" variant="link" onPress={() => signOut().catch(() => {})} disabled={saving} />
    </AuthScreen>
  );
}
