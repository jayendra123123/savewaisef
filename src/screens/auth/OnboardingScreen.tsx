import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency } from '../../utils/formatters';
import { Ionicons } from '@expo/vector-icons';

const CURRENCY_OPTIONS = ['₹', '$', '€', '£'];

export const OnboardingScreen = () => {
  const insets = useSafeAreaInsets();
  const { user, completeOnboarding, logout } = useAuth();
  const [currency, setCurrency] = useState('₹');
  const [incomeStr, setIncomeStr] = useState('30000');
  const [savingsTargetStr, setSavingsTargetStr] = useState('10000');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const income = parseFloat(incomeStr) || 0;
  const savingsTarget = parseFloat(savingsTargetStr) || 0;

  // Real-time deterministic calculation
  const availableSpendingBudget = useMemo(() => {
    return Math.max(0, income - savingsTarget);
  }, [income, savingsTarget]);

  const savingsRate = useMemo(() => {
    if (income <= 0) return 0;
    return Math.round(((savingsTarget / income) * 100) * 10) / 10;
  }, [income, savingsTarget]);

  const handleFinish = async () => {
    if (income <= 0) {
      setError('Please enter a valid monthly income greater than 0.');
      return;
    }
    if (savingsTarget < 0) {
      setError('Savings target cannot be negative.');
      return;
    }
    if (savingsTarget > income) {
      setError('Savings target cannot exceed monthly income.');
      return;
    }

    try {
      setError('');
      setLoading(true);
      await completeOnboarding(income, savingsTarget, currency);
    } catch (err: any) {
      setError(
        err.response?.data?.error || err.message || 'Failed to complete onboarding.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + (Platform.OS === 'android' ? 14 : 8) }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: Math.max(insets.bottom, 24) }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.stepBadge}>
              <Ionicons name="sparkles" size={13} color={Colors.purple.primary} />
              <Text style={styles.stepText}>FINANCIAL SETUP • STEP 1 OF 1</Text>
            </View>
            <Text style={styles.title}>
              Welcome, {user?.fullName || 'Saver'}! 👋
            </Text>
            <Text style={styles.subtitle}>
              Let's establish your foundational "Save First" spending rule.
            </Text>
          </View>

          {/* Currency Selection */}
          <View style={styles.currencySection}>
            <Text style={styles.label}>Choose Currency</Text>
            <View style={styles.currencyRow}>
              {CURRENCY_OPTIONS.map((c) => {
                const isActive = currency === c;
                return (
                  <TouchableOpacity
                    key={c}
                    onPress={() => setCurrency(c)}
                    style={[
                      styles.currencyPill,
                      isActive && styles.currencyPillActive
                    ]}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.currencyPillText,
                        isActive && styles.currencyPillTextActive
                      ]}
                    >
                      {c}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Inputs */}
          <Input
            label="Monthly Income / Salary"
            placeholder="e.g. 30000"
            value={incomeStr}
            onChangeText={setIncomeStr}
            keyboardType="numeric"
          />

          <Input
            label="Monthly Savings Target (Save First!)"
            placeholder="e.g. 10000"
            value={savingsTargetStr}
            onChangeText={setSavingsTargetStr}
            keyboardType="numeric"
          />

          {error ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color={Colors.statusOverBudget} />
              <View style={styles.errorBannerTextCol}>
                <Text style={styles.errorBannerText}>{error}</Text>
                {error.toLowerCase().includes('token') ||
                error.toLowerCase().includes('authentication') ||
                error.toLowerCase().includes('user not found') ? (
                  <TouchableOpacity
                    onPress={logout}
                    style={styles.reLoginBtn}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.reLoginBtnText}>
                      Session expired. Tap here to sign in or create an account →
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          ) : null}

          {/* Dynamic Budget Calculation Preview Card */}
          <Card variant="purple" style={styles.previewCard}>
            <View style={styles.previewHeader}>
              <View style={styles.calcIconBox}>
                <Ionicons name="calculator-outline" size={20} color={Colors.purple.primary} />
              </View>
              <Text style={styles.previewTitle}>Live Budget Breakdown</Text>
            </View>

            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>Monthly Income</Text>
              <Text style={styles.previewValue}>
                {formatCurrency(income, currency)}
              </Text>
            </View>

            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>Committed Savings ({savingsRate}%)</Text>
              <Text style={[styles.previewValue, { color: Colors.greenLight }]}>
                - {formatCurrency(savingsTarget, currency)}
              </Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.budgetHeroRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.budgetHeroLabel}>Available Spending Budget</Text>
                <Text style={styles.budgetHeroSub}>Maximum you can spend this month</Text>
              </View>
              <Text style={styles.budgetHeroValue}>
                {formatCurrency(availableSpendingBudget, currency)}
              </Text>
            </View>
          </Card>

          {/* Philosophy Note */}
          <View style={styles.philosophyContainer}>
            <Ionicons name="shield-checkmark" size={18} color={Colors.purple.primary} />
            <Text style={styles.philosophyText}>
              Income → Save First → Control Spending → Reach Goals
            </Text>
          </View>

          <Button
            title="Complete Setup & Launch Dashboard"
            variant="purple"
            onPress={handleFinish}
            loading={loading}
            style={styles.finishBtn}
          />

          <TouchableOpacity
            style={styles.switchAccountBtn}
            onPress={logout}
            activeOpacity={0.7}
          >
            <Ionicons name="log-out-outline" size={17} color={Colors.textMuted} />
            <Text style={styles.switchAccountText}>Sign out or switch account</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background
  },
  keyboardView: {
    flex: 1
  },
  scroll: {
    paddingHorizontal: 22,
    paddingVertical: 14,
    flexGrow: 1
  },
  header: {
    marginBottom: 24
  },
  stepBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.purpleMuted,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginBottom: 12
  },
  stepText: {
    color: Colors.purple.primary,
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.5
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5
  },
  subtitle: {
    fontSize: 14.5,
    color: Colors.textSecondary,
    marginTop: 6,
    lineHeight: 21
  },
  currencySection: {
    marginVertical: 10
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 14.5,
    fontWeight: '700',
    marginBottom: 10
  },
  currencyRow: {
    flexDirection: 'row',
    gap: 10
  },
  currencyPill: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0'
  },
  currencyPillActive: {
    backgroundColor: '#FAF5FF',
    borderColor: Colors.purple.primary
  },
  currencyPillText: {
    color: '#475569',
    fontSize: 18,
    fontWeight: '600'
  },
  currencyPillTextActive: {
    color: Colors.purple.primary,
    fontWeight: '800'
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FEF2F2',
    padding: 14,
    borderRadius: 14,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: '#FECACA'
  },
  errorBannerText: {
    color: '#DC2626',
    fontSize: 13.5,
    fontWeight: '500',
    flex: 1
  },
  previewCard: {
    marginVertical: 16,
    padding: 22
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16
  },
  calcIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.purpleMuted,
    alignItems: 'center',
    justifyContent: 'center'
  },
  previewTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textPrimary
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 6
  },
  previewLabel: {
    color: Colors.textSecondary,
    fontSize: 14.5
  },
  previewValue: {
    color: Colors.textPrimary,
    fontSize: 15.5,
    fontWeight: '700'
  },
  divider: {
    height: 1,
    backgroundColor: Colors.surfaceBorder,
    marginVertical: 14
  },
  budgetHeroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10
  },
  budgetHeroLabel: {
    color: Colors.textPrimary,
    fontSize: 15.5,
    fontWeight: '700'
  },
  budgetHeroSub: {
    color: Colors.textMuted,
    fontSize: 12.5,
    marginTop: 2
  },
  budgetHeroValue: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.green.primary
  },
  philosophyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginVertical: 14
  },
  philosophyText: {
    color: Colors.textMuted,
    fontSize: 13,
    fontWeight: '600'
  },
  finishBtn: {
    marginTop: 8,
    marginBottom: 14,
    height: 52
  },
  errorBannerTextCol: {
    flex: 1
  },
  reLoginBtn: {
    marginTop: 6
  },
  reLoginBtnText: {
    color: Colors.purple.light,
    fontSize: 13,
    fontWeight: '700'
  },
  switchAccountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    marginBottom: 18
  },
  switchAccountText: {
    color: Colors.textMuted,
    fontSize: 14,
    fontWeight: '600'
  }
});
