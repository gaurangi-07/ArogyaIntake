import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';
import { InputField } from '../components/InputField';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { loadStoredApiBaseUrl, setApiBaseUrl } from '../services/api';

export const LoginScreen = () => {
  const { login } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverUrl, setServerUrl] = useState('');

  useEffect(() => {
    loadStoredApiBaseUrl().then((url) => setServerUrl(url));
  }, []);

  const handleSaveServerUrl = async () => {
    if (!serverUrl.trim()) return;
    const saved = await setApiBaseUrl(serverUrl);
    setServerUrl(saved);
    setShowServerConfig(false);
    Alert.alert('Server Updated', `API endpoint set to:\n${saved}`);
  };

  const handleLogin = async () => {
    if (!identifier.trim()) {
      setErrorMessage('Please enter your Email or Employee ID');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your Password');
      return;
    }

    setErrorMessage('');
    setLoading(true);

    const result = await login(identifier.trim(), password);
    setLoading(false);

    if (!result.success) {
      setErrorMessage(result.message || 'Login failed. Please verify credentials.');
    }
  };

  const fillDemoCredentials = (role) => {
    setErrorMessage('');
    switch (role) {
      case 'STAFF':
        setIdentifier('staff@hdims.delhi.gov.in');
        setPassword('Password@123');
        break;
      case 'DISTRICT':
        setIdentifier('district@hdims.delhi.gov.in');
        setPassword('Password@123');
        break;
      case 'ADMIN':
        setIdentifier('admin@hdims.delhi.gov.in');
        setPassword('Password@123');
        break;
    }
  };

  const handleForgotPassword = () => {
    Alert.alert(
      'Forgot Password',
      'For official government security, please contact your District Health IT Nodal Officer or email dghs-support@delhi.gov.in to initiate credential reset.',
      [{ text: 'Understood' }]
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardContainer}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Language Switcher Strip */}
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', backgroundColor: COLORS.surface, borderRadius: RADIUS.full, borderWidth: 1, borderColor: COLORS.border, padding: 3 }}>
            <TouchableOpacity
              onPress={() => setLanguage('en')}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 4,
                borderRadius: RADIUS.full,
                backgroundColor: language === 'en' ? COLORS.primary : 'transparent',
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '700', color: language === 'en' ? '#FFF' : COLORS.textSecondary }}>
                English
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setLanguage('hi')}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 4,
                borderRadius: RADIUS.full,
                backgroundColor: language === 'hi' ? COLORS.primary : 'transparent',
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '700', color: language === 'hi' ? '#FFF' : COLORS.textSecondary }}>
                हिंदी
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Header Branding */}
        <View style={styles.header}>
          <View style={styles.logoRow}>
            <View style={styles.iconBadge}>
              <Ionicons name="pulse" size={32} color={COLORS.primary} />
            </View>
            <View style={styles.titleColumn}>
              <Text style={styles.brandTitle}>{t('appName')}</Text>
              <Text style={styles.brandSubtitle}>{t('fullName')}</Text>
            </View>
          </View>
          <View style={styles.govtPill}>
            <Text style={styles.govtPillText}>{t('deptFull')}</Text>
          </View>
        </View>

        {/* Login Form Card */}
        <View style={styles.card}>
          <Text style={styles.welcomeTitle}>{t('welcomeBack')}</Text>
          <Text style={styles.welcomeSubtitle}>
            {t('loginSubtitle')}
          </Text>

          {errorMessage ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={18} color={COLORS.error} style={{ marginRight: 6 }} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          <InputField
            label={t('emailOrIdLabel')}
            value={identifier}
            onChangeText={(txt) => {
              setIdentifier(txt);
              if (errorMessage) setErrorMessage('');
            }}
            placeholder={t('emailOrIdPlaceholder')}
            icon="person-outline"
            required
            autoCapitalize="none"
          />

          <InputField
            label={t('passwordLabel')}
            value={password}
            onChangeText={(txt) => {
              setPassword(txt);
              if (errorMessage) setErrorMessage('');
            }}
            placeholder={t('passwordPlaceholder')}
            icon="lock-closed-outline"
            required
            secureTextEntry={!showPassword}
            rightComponent={
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeButton}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
            }
          />

          <View style={styles.forgotRow}>
            <TouchableOpacity onPress={handleForgotPassword}>
              <Text style={styles.forgotText}>{t('forgotPassword')}</Text>
            </TouchableOpacity>
          </View>

          <Button
            title={t('signInBtn')}
            onPress={handleLogin}
            loading={loading}
            size="large"
            style={styles.loginButton}
          />
        </View>

        {/* Demo Credentials Section */}
        <View style={styles.demoSection}>
          <View style={styles.demoHeaderRow}>
            <Ionicons name="key-outline" size={16} color={COLORS.accent} />
            <Text style={styles.demoHeaderText}>QUICK DEMO ACCOUNTS (DEVELOPMENT MODE)</Text>
          </View>
          <Text style={styles.demoSubtitle}>
            Tap any role to prefill verified demo credentials:
          </Text>

          <View style={styles.demoButtonsContainer}>
            <TouchableOpacity
              style={styles.demoCard}
              onPress={() => fillDemoCredentials('STAFF')}
              activeOpacity={0.7}
            >
              <View style={styles.demoCardTop}>
                <Ionicons name="medkit" size={18} color={COLORS.primary} />
                <Text style={styles.demoRole}>Hospital Staff</Text>
              </View>
              <Text style={styles.demoDesc}>Lok Nayak Hospital (LNJP)</Text>
              <Text style={styles.demoCred}>EMP-HOS-101</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.demoCard}
              onPress={() => fillDemoCredentials('DISTRICT')}
              activeOpacity={0.7}
            >
              <View style={styles.demoCardTop}>
                <Ionicons name="business" size={18} color="#D97706" />
                <Text style={styles.demoRole}>District Officer</Text>
              </View>
              <Text style={styles.demoDesc}>CDMO Central Delhi</Text>
              <Text style={styles.demoCred}>EMP-DIS-201</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.demoCard}
              onPress={() => fillDemoCredentials('ADMIN')}
              activeOpacity={0.7}
            >
              <View style={styles.demoCardTop}>
                <Ionicons name="shield-checkmark" size={18} color="#2563EB" />
                <Text style={styles.demoRole}>Super Admin</Text>
              </View>
              <Text style={styles.demoDesc}>DGHS State / UT Admin</Text>
              <Text style={styles.demoCred}>EMP-ADM-301</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Server URL Configuration (helpful for APK on LAN / Emulator / Tunnel) */}
        <TouchableOpacity
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}
          onPress={() => setShowServerConfig(!showServerConfig)}
        >
          <Ionicons name="server-outline" size={13} color={COLORS.textSecondary} style={{ marginRight: 5 }} />
          <Text style={{ fontSize: 11, color: COLORS.textSecondary, fontWeight: '600' }}>
            {showServerConfig ? 'Hide Server Settings' : `Server: ${serverUrl || 'Default'}`}
          </Text>
        </TouchableOpacity>

        {showServerConfig && (
          <View style={[styles.demoSection, { marginBottom: 16 }]}>
            <InputField
              label="Backend API URL"
              value={serverUrl}
              onChangeText={setServerUrl}
              placeholder="http://11.6.1.156:5001/api"
              icon="globe-outline"
              helperText="Use your Mac LAN IP on Wi-Fi, or http://10.0.2.2:5001/api on Android Emulator."
            />
            <Button title="Save Server URL" size="small" onPress={handleSaveServerUrl} />
          </View>
        )}

        <Text style={styles.footerNote}>
          Authorized Government Healthcare Personnel Only. Unlawful access is strictly prohibited under IT Act 2000.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: 20,
    paddingTop: Platform.OS === 'ios' ? 40 : 24,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.primary,
    marginRight: 12,
  },
  titleColumn: {
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 1.5,
  },
  brandSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  govtPill: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  govtPillText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
    ...SHADOWS.md,
  },
  welcomeTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 4,
  },
  welcomeSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginBottom: 16,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.errorLight,
    padding: 10,
    borderRadius: RADIUS.md,
    marginBottom: 14,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  eyeButton: {
    padding: 6,
  },
  forgotRow: {
    alignItems: 'flex-end',
    marginBottom: 16,
    marginTop: -4,
  },
  forgotText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  loginButton: {
    marginTop: 4,
  },
  demoSection: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
    ...SHADOWS.sm,
  },
  demoHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  demoHeaderText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.accent,
    letterSpacing: 0.5,
    marginLeft: 6,
  },
  demoSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  demoButtonsContainer: {
    gap: 10,
  },
  demoCard: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  demoCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  demoRole: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginLeft: 8,
  },
  demoDesc: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  demoCred: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
    marginTop: 2,
  },
  footerNote: {
    fontSize: 10,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 14,
  },
});
