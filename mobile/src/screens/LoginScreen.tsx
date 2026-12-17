import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { signInWithCustomToken } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../lib/firebase';
import { api, API_BASE_URL } from '../lib/api';
import { COLORS, Card } from '../components/UI';

WebBrowser.maybeCompleteAuthSession();

export const LoginScreen: React.FC = () => {
  const [mode, setMode] = useState<'staff' | 'owner'>('staff');
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // The staff code is remembered on this phone, so the next sign-in is only the PIN (owners can sign in this way too).
  useEffect(() => {
    AsyncStorage.getItem('bn-staff-code').then((c) => { if (c) setCode(c); }).catch(() => undefined);
  }, []);

  const handleStaffLogin = async () => {
    setError('');
    if (!isFirebaseConfigured || !auth) {
      return setError('Firebase env vars missing in mobile/.env (EXPO_PUBLIC_FIREBASE_*).');
    }
    if (!code.trim() || !pin.trim()) {
      return setError('Enter your outlet staff code and 4-digit PIN.');
    }
    setBusy(true);
    try {
      const res = await api.staffLogin(code.trim(), pin.trim());
      await signInWithCustomToken(auth, res.token);
      AsyncStorage.setItem('bn-staff-code', code.trim()).catch(() => undefined);
    } catch (err: any) {
      setError(err?.message || 'Invalid staff code or PIN.');
    } finally {
      setBusy(false);
    }
  };

  const handleGooglePress = async () => {
    setError('');
    if (!isFirebaseConfigured || !auth) {
      return setError('Firebase env vars missing in mobile/.env.');
    }
    setBusy(true);
    try {
      const redirectUrl = 'billnexa://auth';
      const authUrl = `${API_BASE_URL}/mobile-auth`;
      const res = await WebBrowser.openAuthSessionAsync(authUrl, redirectUrl);
      if (res.type === 'success' && res.url) {
        const match = res.url.match(/[?&]token=([^&]+)/);
        const token = match ? decodeURIComponent(match[1]) : '';
        if (!token) {
          throw new Error('No login token received from Bill Nexa.');
        }
        await signInWithCustomToken(auth, token);
      } else if (res.type !== 'cancel' && res.type !== 'dismiss') {
        setError('Google sign-in did not complete. Please try again.');
      }
    } catch (err: any) {
      setError(err?.message || 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.brandRow}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>BN</Text>
          </View>
          <View>
            <Text style={styles.brandName}>Bill Nexa</Text>
            <Text style={styles.brandSub}>by Glowvai · Mobile POS</Text>
          </View>
        </View>

        {!isFirebaseConfigured && (
          <Card style={{ backgroundColor: COLORS.amberSoft, borderColor: '#FDE68A', marginBottom: 16 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#92400E' }}>
              Firebase config not set in mobile/.env yet
            </Text>
            <Text style={{ fontSize: 11, color: '#92400E', marginTop: 4 }}>
              Copy mobile/.env.example to mobile/.env and fill EXPO_PUBLIC_FIREBASE_* so the mobile app syncs with your website account in real time.
            </Text>
          </Card>
        )}

        <Card style={styles.authCard}>
          <View style={styles.switchRow}>
            <TouchableOpacity
              onPress={() => { setMode('staff'); setError(''); }}
              style={[styles.switchBtn, mode === 'staff' && styles.switchActive]}
            >
              <Text style={[styles.switchText, mode === 'staff' && styles.switchTextActive]}>Staff PIN Login</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => { setMode('owner'); setError(''); }}
              style={[styles.switchBtn, mode === 'owner' && styles.switchActive]}
            >
              <Text style={[styles.switchText, mode === 'owner' && styles.switchTextActive]}>Owner Google</Text>
            </TouchableOpacity>
          </View>

          {mode === 'staff' ? (
            <View style={{ gap: 12 }}>
              <Text style={styles.helper}>
                Stays inside the app, no browser. Enter the staff code from your outlet&rsquo;s Staff Access page and your 4-digit PIN. Owners can sign in this way too. All bills &amp; stock sync live with the website.
              </Text>
              <View>
                <Text style={styles.label}>Staff Code</Text>
                <TextInput
                  value={code}
                  onChangeText={setCode}
                  placeholder="e.g. a1b2c3d4"
                  autoCapitalize="none"
                  style={styles.input}
                />
              </View>
              <View>
                <Text style={styles.label}>4-Digit PIN</Text>
                <TextInput
                  value={pin}
                  onChangeText={setPin}
                  placeholder="••••"
                  secureTextEntry
                  keyboardType="number-pad"
                  maxLength={6}
                  style={styles.input}
                />
              </View>
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <TouchableOpacity onPress={handleStaffLogin} disabled={busy} style={styles.primaryBtn}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Sign In to Outlet</Text>}
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              <Text style={styles.helper}>
                Sign in with the same Google account you use on the Bill Nexa website to access your entire outlet on mobile.
              </Text>
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <TouchableOpacity
                onPress={handleGooglePress}
                disabled={busy}
                style={styles.primaryBtn}
              >
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Continue with Google</Text>}
              </TouchableOpacity>
            </View>
          )}
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  container: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 24, alignSelf: 'center' },
  badge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 18, fontWeight: '900' },
  brandName: { fontSize: 24, fontWeight: '900', color: COLORS.ink },
  brandSub: { fontSize: 12, color: COLORS.muted, fontWeight: '600' },
  authCard: { padding: 18 },
  switchRow: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  switchBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  switchActive: { backgroundColor: '#FFFFFF' },
  switchText: { fontSize: 12, fontWeight: '700', color: COLORS.muted },
  switchTextActive: { color: COLORS.blue },
  helper: { fontSize: 12, color: COLORS.muted, lineHeight: 18 },
  label: { fontSize: 11, fontWeight: '700', color: '#374151', marginBottom: 5, textTransform: 'uppercase' },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.ink,
    backgroundColor: '#FFFFFF',
  },
  error: { fontSize: 12, color: COLORS.red, fontWeight: '600' },
  primaryBtn: {
    backgroundColor: COLORS.blue,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});
