import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { profileApi } from '../../api/services';
import { formatCurrency } from '../../utils/formatters';
import { Ionicons } from '@expo/vector-icons';

const CURRENCIES = ['₹', '$', '€', '£'];

export const ProfileSettingsScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { user, profile, logout, refreshProfile } = useAuth();
  const { unreadCount } = useNotifications();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [currency, setCurrency] = useState(profile?.currency || '₹');
  const [incomeStr, setIncomeStr] = useState(String(profile?.monthlyIncome || '30000'));
  const [targetStr, setTargetStr] = useState(String(profile?.monthlySavingsTarget || '10000'));
  const [saving, setSaving] = useState(false);

  const handleUpdate = async () => {
    const monthlyIncome = parseFloat(incomeStr);
    const monthlySavingsTarget = parseFloat(targetStr);

    if (isNaN(monthlyIncome) || monthlyIncome < 0) {
      Alert.alert('Invalid Income', 'Please enter a valid monthly income.');
      return;
    }
    if (isNaN(monthlySavingsTarget) || monthlySavingsTarget < 0) {
      Alert.alert('Invalid Target', 'Please enter a valid savings target.');
      return;
    }

    try {
      setSaving(true);
      await profileApi.updateProfile({
        monthlyIncome,
        monthlySavingsTarget,
        currency,
        fullName: fullName.trim() || undefined
      });
      await refreshProfile();
      Alert.alert('Success', 'Profile and financial parameters updated successfully.');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => logout()
      }
    ]);
  };

  const inc = parseFloat(incomeStr) || 0;
  const tar = parseFloat(targetStr) || 0;
  const computedAvailable = Math.max(0, inc - tar);

  return (
    <View style={[styles.container, { paddingTop: insets.top + (Platform.OS === 'android' ? 14 : 8) }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>Settings & Profile</Text>
          <Text style={styles.subtitle}>Manage parameters & core rules</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 90 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* User Card */}
        <Card variant="purple" style={styles.userCard}>
          <View style={styles.avatarCircle}>
            <Ionicons name="person" size={26} color={Colors.purple.primary} />
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.fullName || 'SaveWise Member'}</Text>
            <Text style={styles.userEmail}>{user?.email}</Text>
          </View>
          <View style={styles.planBadge}>
            <Text style={styles.planBadgeText}>SAVER</Text>
          </View>
        </Card>

        {/* Notifications */}
        <Text style={styles.sectionHeading}>Notifications</Text>
        <Card style={styles.navCard}>
          <TouchableOpacity
            style={styles.navItem}
            onPress={() => navigation.navigate('Notifications')}
            activeOpacity={0.7}
          >
            <View style={styles.navItemLeft}>
              <View style={[styles.navIconBox, { backgroundColor: Colors.purple.muted }]}>
                <Ionicons name="notifications-outline" size={20} color={Colors.purple.primary} />
              </View>
              <View>
                <Text style={styles.navItemText}>Notification History</Text>
                <Text style={styles.navItemSub}>
                  {unreadCount > 0 ? `${unreadCount} unread notification(s)` : 'Alerts, reminders & budget warnings'}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.navDivider} />

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => navigation.navigate('NotificationSettings')}
            activeOpacity={0.7}
          >
            <View style={styles.navItemLeft}>
              <View style={[styles.navIconBox, { backgroundColor: Colors.greenMuted }]}>
                <Ionicons name="options-outline" size={20} color={Colors.green.primary} />
              </View>
              <View>
                <Text style={styles.navItemText}>Notification Preferences</Text>
                <Text style={styles.navItemSub}>Push delivery, categories & test push</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
          </TouchableOpacity>
        </Card>

        {/* Quick Links Section */}
        <Text style={styles.sectionHeading}>Financial Analytics</Text>
        <Card style={styles.navCard}>
          <TouchableOpacity
            style={styles.navItem}
            onPress={() => navigation.navigate('Reports')}
            activeOpacity={0.7}
          >
            <View style={styles.navItemLeft}>
              <View style={[styles.navIconBox, { backgroundColor: Colors.blueMuted }]}>
                <Ionicons name="analytics-outline" size={20} color={Colors.blue.primary} />
              </View>
              <View>
                <Text style={styles.navItemText}>Comprehensive Reports</Text>
                <Text style={styles.navItemSub}>Monthly & annual spending breakdown</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.navDivider} />

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => navigation.navigate('Savings')}
            activeOpacity={0.7}
          >
            <View style={styles.navItemLeft}>
              <View style={[styles.navIconBox, { backgroundColor: Colors.primaryMuted }]}>
                <Ionicons name="trending-up-outline" size={20} color={Colors.green.primary} />
              </View>
              <View>
                <Text style={styles.navItemText}>Savings Performance</Text>
                <Text style={styles.navItemSub}>Track historical targets & projections</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
          </TouchableOpacity>
        </Card>

        {/* Financial Rules Config Form */}
        <Text style={styles.sectionHeading}>Financial Engine Parameters</Text>
        <Card style={styles.formCard}>
          <Input
            label="Full Name"
            placeholder="Your Name"
            value={fullName}
            onChangeText={setFullName}
          />

          <Text style={styles.inputLabel}>Preferred Currency</Text>
          <View style={styles.currencyRow}>
            {CURRENCIES.map((c) => {
              const isActive = currency === c;
              return (
                <TouchableOpacity
                  key={c}
                  onPress={() => setCurrency(c)}
                  style={[styles.currPill, isActive && styles.currPillActive]}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.currText, isActive && styles.currTextActive]}>
                    {c}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Input
            label="Monthly Income"
            placeholder="e.g. 30000"
            value={incomeStr}
            onChangeText={setIncomeStr}
            keyboardType="numeric"
          />

          <Input
            label="Monthly Savings Target"
            placeholder="e.g. 10000"
            value={targetStr}
            onChangeText={setTargetStr}
            keyboardType="numeric"
          />

          {/* Computed Available Budget Live Indicator */}
          <View style={styles.calcNotice}>
            <View>
              <Text style={styles.calcLabel}>Available Spending Budget</Text>
              <Text style={styles.calcSub}>Income minus Savings Target</Text>
            </View>
            <Text style={styles.calcVal}>
              {formatCurrency(computedAvailable, currency)}
            </Text>
          </View>

          <Button
            title="Save Financial Changes"
            variant="purple"
            onPress={handleUpdate}
            loading={saving}
            style={{ marginTop: 18, height: 52 }}
          />
        </Card>

        {/* SaveWise AI Philosophy Card */}
        <Card variant="blue" style={styles.philosophyCard}>
          <View style={styles.philoHeader}>
            <Ionicons name="shield-checkmark" size={18} color={Colors.blue.primary} />
            <Text style={styles.philoTitle}>SaveWise AI Philosophy</Text>
          </View>
          <Text style={styles.philoStep}>1. <Text style={styles.philoStepBold}>Income</Text> arrives each month</Text>
          <Text style={styles.philoStep}>2. <Text style={styles.philoStepBold}>Save First</Text> committed savings target</Text>
          <Text style={styles.philoStep}>3. <Text style={styles.philoStepBold}>Control Spending</Text> with category ceilings</Text>
          <Text style={styles.philoStep}>4. <Text style={styles.philoStepBold}>Analyze & Improve</Text> via SaveWise AI coach</Text>
          <Text style={styles.philoStep}>5. <Text style={styles.philoStepBold}>Reach Life Goals</Text> on schedule</Text>
        </Card>

        {/* Sign Out Button */}
        <Button
          title="Sign Out"
          onPress={handleLogout}
          variant="outline"
          style={styles.logoutBtn}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 14
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5
  },
  subtitle: {
    fontSize: 13.5,
    color: Colors.textMuted,
    marginTop: 2
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 4
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    marginBottom: 16
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.purpleMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14
  },
  userInfo: {
    flex: 1
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary
  },
  userEmail: {
    fontSize: 13.5,
    color: Colors.textMuted,
    marginTop: 3
  },
  planBadge: {
    backgroundColor: Colors.purple.muted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.purple.border
  },
  planBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.purple.primary,
    letterSpacing: 0.5
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 14,
    marginBottom: 10,
    marginLeft: 2
  },
  navCard: {
    padding: 0,
    overflow: 'hidden',
    marginBottom: 16
  },
  navItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 18
  },
  navItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14
  },
  navIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  navItemText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  navItemSub: {
    fontSize: 12.5,
    color: Colors.textMuted,
    marginTop: 2
  },
  navDivider: {
    height: 1,
    backgroundColor: Colors.surfaceBorder
  },
  formCard: {
    padding: 22,
    marginBottom: 16
  },
  inputLabel: {
    fontSize: 14.5,
    color: '#1E293B',
    fontWeight: '700',
    marginBottom: 10
  },
  currencyRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14
  },
  currPill: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  currPillActive: {
    backgroundColor: Colors.purple.muted,
    borderColor: Colors.purple.border
  },
  currText: {
    fontSize: 18,
    color: Colors.textSecondary,
    fontWeight: '600'
  },
  currTextActive: {
    color: Colors.purple.primary,
    fontWeight: '800'
  },
  calcNotice: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 16,
    marginTop: 8,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  calcLabel: {
    fontSize: 14.5,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  calcSub: {
    fontSize: 12.5,
    color: Colors.textMuted,
    marginTop: 2
  },
  calcVal: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.greenLight
  },
  philosophyCard: {
    padding: 18,
    marginBottom: 18
  },
  philoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12
  },
  philoTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: Colors.blueLight,
    letterSpacing: 0.5
  },
  philoStep: {
    fontSize: 13.5,
    color: Colors.textSecondary,
    marginVertical: 3,
    lineHeight: 21
  },
  philoStepBold: {
    fontWeight: '700',
    color: Colors.textPrimary
  },
  logoutBtn: {
    marginBottom: 20,
    height: 52
  }
});
