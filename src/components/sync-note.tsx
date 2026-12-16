import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '@/constants/theme';

const SAVED_FOR_MS = 3000;

/**
 * Under a tick box: a clock while the tick is waiting to be sent, then a brief "Saved" tick once the
 * server has it (like WhatsApp). Nothing otherwise.
 */
export function SyncNote({ unsent, hint }: { unsent: boolean; hint?: string }) {
  const [justSaved, setJustSaved] = useState(false);
  const wasUnsent = useRef(unsent);

  useEffect(() => {
    const sent = wasUnsent.current && !unsent;
    wasUnsent.current = unsent;
    if (!sent) return;
    setJustSaved(true);
    const timer = setTimeout(() => setJustSaved(false), SAVED_FOR_MS);
    return () => clearTimeout(timer);
  }, [unsent]);

  if (unsent) {
    return (
      <View style={styles.row} accessibilityLiveRegion="polite">
        <Ionicons name="time-outline" size={15} color={colors.textMuted} />
        <Text style={styles.text}>Waiting to send. It will save when you&apos;re back online.</Text>
      </View>
    );
  }
  if (justSaved) {
    return (
      <View style={styles.row} accessibilityLiveRegion="polite">
        <Ionicons name="checkmark-done" size={16} color={colors.success} />
        <Text style={[styles.text, styles.saved]}>Saved</Text>
      </View>
    );
  }
  return hint ? <Text style={styles.text}>{hint}</Text> : null;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  text: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
  saved: { color: colors.success, fontWeight: '600' },
});
