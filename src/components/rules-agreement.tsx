import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, spacing } from '@/constants/theme';

const RULES = [
  'Read the Bible passage assigned for each day and record your reading by ticking "I Have Read Today\'s Passage" on the app.',
  'Members who record fewer than three days of reading in a week will be removed from both the BBRC app and the WhatsApp group.',
];

/** The club's Rules of Engagement, with the checkbox a new member must tick before registering. */
export function RulesAgreement({ accepted, onChange }: { accepted: boolean; onChange: (accepted: boolean) => void }) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Rules of Engagement</Text>
      <Text style={styles.intro}>By joining the Brethren Bible Reading Club (BBRC), you agree to the following:</Text>
      {RULES.map((rule, i) => (
        <View key={i} style={styles.rule}>
          <Text style={styles.number}>{i + 1}.</Text>
          <Text style={styles.ruleText}>{rule}</Text>
        </View>
      ))}
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: accepted }}
        onPress={() => onChange(!accepted)}
        hitSlop={spacing.sm}
        style={styles.agree}
      >
        <Ionicons
          name={accepted ? 'checkbox' : 'square-outline'}
          size={24}
          color={accepted ? colors.primary : colors.textMuted}
        />
        <Text style={styles.agreeText}>I have read and agree to the BBRC Rules of Engagement.</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  title: { fontFamily: fonts.serif, fontSize: 18, color: colors.text },
  intro: { fontSize: 14, color: colors.textMuted },
  rule: { flexDirection: 'row', gap: spacing.sm },
  number: { fontSize: 14, color: colors.text, fontWeight: '600' },
  ruleText: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.text },
  agree: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  agreeText: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
});
