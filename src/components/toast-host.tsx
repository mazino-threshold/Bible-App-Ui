import { useEffect } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '@/constants/theme';
import { hideToast, useToast } from '@/lib/toast';

const SHOW_FOR_MS = 5000;

/** Shows messages from showToast() at the bottom of the screen for a few seconds. Tap to dismiss. */
export function ToastHost() {
  const toast = useToast();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => hideToast(toast.id), SHOW_FOR_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;

  return (
    <Pressable
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      onPress={() => hideToast(toast.id)}
      style={[styles.toast, { bottom: insets.bottom + 72 }]}>
      <Text style={styles.text}>{toast.message}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    maxWidth: 560,
    alignSelf: 'center',
    backgroundColor: colors.text,
    borderRadius: radius.md,
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  text: { color: colors.surface, fontSize: 15, lineHeight: 21, textAlign: 'center' },
});
