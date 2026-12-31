import Constants from 'expo-constants';
import { Linking, Platform, StyleSheet, Text } from 'react-native';
import { APP_VERSION } from '@/app-version';
import { AuthScreen } from '@/components/auth-screen';
import { Button } from '@/components/button';
import { colors } from '@/constants/theme';

const androidPackage = Constants.expoConfig?.android?.package;
// Set ios.appStoreUrl in app.json once the app is on the App Store
const appStoreUrl = Constants.expoConfig?.ios?.appStoreUrl;

async function openStore() {
  if (Platform.OS === 'web') {
    window.location.reload();
    return;
  }
  if (Platform.OS === 'android' && androidPackage) {
    // The Play Store app if it's there, else the Play Store website
    try {
      await Linking.openURL(`market://details?id=${androidPackage}`);
    } catch {
      await Linking.openURL(`https://play.google.com/store/apps/details?id=${androidPackage}`);
    }
    return;
  }
  if (appStoreUrl) await Linking.openURL(appStoreUrl);
}

const canOpenStore = Platform.OS === 'web' || (Platform.OS === 'android' && !!androidPackage) || !!appStoreUrl;
const storeName = Platform.OS === 'ios' ? 'the App Store' : 'the Play Store';

/** Shown over everything once the server says this version of the app is too old to use. */
export function UpdateRequiredScreen() {
  const subtitle =
    Platform.OS === 'web'
      ? 'A new version of the BBRC app is available. Reload the page to carry on.'
      : `This version of the BBRC app is no longer supported. Please update it from ${storeName} to carry on.`;
  return (
    <AuthScreen title="Update required" subtitle={subtitle}>
      {canOpenStore ? (
        <Button title={Platform.OS === 'web' ? 'Reload' : 'Update now'} onPress={() => openStore().catch(() => {})} />
      ) : null}
      <Text style={styles.version}>You have version {APP_VERSION}</Text>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  version: { textAlign: 'center', fontSize: 13, color: colors.textMuted },
});
