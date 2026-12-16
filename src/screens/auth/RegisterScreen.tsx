import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  Image,
  Keyboard
} from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { useAuth } from '../../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';

export const RegisterScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { register } = useAuth();
  const scrollViewRef = useRef<ScrollViewInstance>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setKeyboardVisible(true);
        setKeyboardHeight(e.endCoordinates.height);
      }
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardVisible(false);
        setKeyboardHeight(0);
      }
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const scrollToInput = (offset?: number) => {
    setTimeout(() => {
      if (offset !== undefined) {
        scrollViewRef.current?.scrollTo({ y: offset, animated: true });
      } else {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }
    }, 120);
  };

  const handleRegister = async () => {
    if (!fullName || !email || !password) {
      setError('Please fill in all fields.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    try {
      setError('');
      setLoading(true);
      await register(email, password, fullName);
    } catch (err: any) {
      setError(
        err.response?.data?.error || err.message || 'Registration failed. Try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={[
            styles.scroll,
            keyboardVisible && styles.scrollKeyboardOpen,
            {
              paddingBottom: keyboardVisible
                ? Math.max(keyboardHeight + 30, 240)
                : Math.max(insets.bottom + 24, 40)
            }
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
        >
          {/* Brand Header: Collapses cleanly when keyboard is visible to maximize screen space */}
          {keyboardVisible ? (
            <View style={styles.brandContainerCompact}>
              <Image
                source={require('../../../assets/icon.png')}
                style={styles.logoImageCompact}
                resizeMode="cover"
              />
              <Text style={styles.appTitleCompact}>SaveWise AI</Text>
            </View>
          ) : (
            <View style={styles.brandContainer}>
              <View style={styles.logoShadowWrapper}>
                <Image
                  source={require('../../../assets/icon.png')}
                  style={styles.logoImage}
                  resizeMode="cover"
                />
              </View>
              <Text style={styles.appTitle}>SaveWise AI</Text>
              <Text style={styles.tagline}>
                Save First. Spend Smarter. Reach Your Goals.
              </Text>
              <View style={styles.badgeRow}>
                <View style={[styles.pillBadge, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }]}>
                  <Ionicons name="trending-up" size={13} color={Colors.green.primary} style={{ marginRight: 5 }} />
                  <Text style={[styles.pillBadgeText, { color: Colors.green.primary }]}>SMART SAVINGS</Text>
                </View>
                <View style={[styles.pillBadge, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}>
                  <Ionicons name="sparkles" size={13} color={Colors.blue.primary} style={{ marginRight: 5 }} />
                  <Text style={[styles.pillBadgeText, { color: Colors.blue.primary }]}>INSTANT INSIGHTS</Text>
                </View>
              </View>
            </View>
          )}

          {/* Form Card */}
          <Card style={styles.formCard}>
            <Text style={styles.formTitle}>Create Account</Text>
            <Text style={styles.formSubtitle}>
              Take control of your financial destiny
            </Text>

            {error ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={18} color={Colors.statusOverBudget} />
                <Text style={styles.errorBannerText}>{error}</Text>
              </View>
            ) : null}

            <Input
              label="Full Name"
              placeholder="e.g. Alex Johnson"
              value={fullName}
              onChangeText={(text) => {
                setFullName(text);
                if (error) setError('');
              }}
              leftIcon="person-outline"
            />

            <Input
              label="Email Address"
              placeholder="e.g. alex@savewise.app"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (error) setError('');
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              leftIcon="mail-outline"
              onFocus={() => scrollToInput(100)}
            />

            <Input
              label="Password (min 6 characters)"
              placeholder="Create a strong password"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (error) setError('');
              }}
              isPassword={true}
              leftIcon="lock-closed-outline"
              onFocus={() => scrollToInput()}
            />

            <Button
              title="Create Free Account"
              variant="primary"
              onPress={handleRegister}
              loading={loading}
              style={styles.submitBtn}
            />

            <View style={styles.switchRow}>
              <Text style={styles.switchText}>Already have an account? </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Login')}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Text style={styles.switchAction}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC'
  },
  keyboardView: {
    flex: 1
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20
  },
  scrollKeyboardOpen: {
    justifyContent: 'flex-start',
    paddingTop: 8
  },
  brandContainerCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 12,
    marginTop: 4
  },
  logoImageCompact: {
    width: 34,
    height: 34,
    borderRadius: 9
  },
  appTitleCompact: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: 24
  },
  logoShadowWrapper: {
    shadowColor: Colors.green.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 8,
    marginBottom: 16,
    borderRadius: 22,
    backgroundColor: '#FFFFFF'
  },
  logoImage: {
    width: 74,
    height: 74,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden'
  },
  appTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5
  },
  tagline: {
    fontSize: 14.5,
    color: '#475569',
    marginTop: 6,
    textAlign: 'center'
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14
  },
  pillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1
  },
  pillBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.5
  },
  formCard: {
    padding: 24,
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
    borderRadius: 24,
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4
  },
  formTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A'
  },
  formSubtitle: {
    fontSize: 14.5,
    color: '#64748B',
    marginTop: 4,
    marginBottom: 18
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FEF2F2',
    padding: 14,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FECACA'
  },
  errorBannerText: {
    color: '#DC2626',
    fontSize: 13.5,
    fontWeight: '500',
    flex: 1
  },
  submitBtn: {
    marginTop: 18,
    height: 52,
    borderRadius: 16
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 22
  },
  switchText: {
    color: '#64748B',
    fontSize: 14.5
  },
  switchAction: {
    color: Colors.green.primary,
    fontSize: 14.5,
    fontWeight: '700'
  }
});
