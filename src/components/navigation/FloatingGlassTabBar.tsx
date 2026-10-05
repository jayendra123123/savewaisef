import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Platform,
  Keyboard
} from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';

interface RouteMeta {
  label: string;
  activeIcon: keyof typeof Ionicons.glyphMap;
  inactiveIcon: keyof typeof Ionicons.glyphMap;
  activeColor: string;
  glowColor: string;
  isAi?: boolean;
}

const TAB_CONFIG: Record<string, RouteMeta> = {
  Home: {
    label: 'Home',
    activeIcon: 'home',
    inactiveIcon: 'home-outline',
    activeColor: Colors.green.primary,
    glowColor: 'rgba(16, 185, 129, 0.16)'
  },
  Expenses: {
    label: 'Expenses',
    activeIcon: 'receipt',
    inactiveIcon: 'receipt-outline',
    activeColor: Colors.blue.primary,
    glowColor: 'rgba(59, 130, 246, 0.16)'
  },
  Budget: {
    label: 'Budget',
    activeIcon: 'pie-chart',
    inactiveIcon: 'pie-chart-outline',
    activeColor: Colors.purple.primary,
    glowColor: 'rgba(139, 92, 246, 0.25)'
  },
  Goals: {
    label: 'Goals',
    activeIcon: 'flag',
    inactiveIcon: 'flag-outline',
    activeColor: Colors.green.primary,
    glowColor: 'rgba(16, 185, 129, 0.16)'
  },
  AICoach: {
    label: 'AI Coach',
    activeIcon: 'sparkles',
    inactiveIcon: 'sparkles-outline',
    activeColor: '#C084FC',
    glowColor: 'rgba(168, 85, 247, 0.24)',
    isAi: true
  }
};

interface TabItemProps {
  routeName: string;
  isFocused: boolean;
  onPress: () => void;
  onLongPress: () => void;
  config: RouteMeta;
}

/**
 * Standard Navigation Tab Item (Home, Expenses, Goals, AI Coach)
 */
const FloatingTabItem: React.FC<TabItemProps> = ({
  isFocused,
  onPress,
  onLongPress,
  config
}) => {
  const anim = useRef(new Animated.Value(isFocused ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: isFocused ? 1 : 0,
      friction: 8,
      tension: 65,
      useNativeDriver: true
    }).start();
  }, [isFocused, anim]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -3]
  });

  const scale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.05]
  });

  const pillOpacity = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1]
  });

  const pillScale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.82, 1]
  });

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={`${config.label} tab`}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.75}
      style={styles.tabButton}
    >
      {/* Active Glass Highlight Capsule */}
      <Animated.View
        style={[
          styles.activePill,
          {
            backgroundColor: config.glowColor,
            borderColor: `${config.activeColor}40`,
            opacity: pillOpacity,
            transform: [{ scale: pillScale }]
          },
          config.isAi && styles.aiActivePill
        ]}
      />

      {/* Lifted Animated Content */}
      <Animated.View
        style={[
          styles.tabContent,
          {
            transform: [{ translateY }, { scale }]
          }
        ]}
      >
        <View style={styles.iconContainer}>
          <Ionicons
            name={isFocused ? config.activeIcon : config.inactiveIcon}
            size={20}
            color={isFocused ? config.activeColor : '#64748B'}
          />
          {config.isAi && (
            <View
              style={[
                styles.aiDot,
                isFocused && styles.aiDotActive
              ]}
            />
          )}
        </View>

        <Text
          numberOfLines={1}
          style={[
            styles.tabLabel,
            {
              color: isFocused ? config.activeColor : '#64748B',
              fontWeight: isFocused ? '700' : '500'
            }
          ]}
        >
          {config.label}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
};

/**
 * Center Elevated Budget Button (Floating circular button elevated higher than other tabs)
 */
const ElevatedBudgetTabItem: React.FC<TabItemProps> = ({
  isFocused,
  onPress,
  onLongPress,
  config
}) => {
  const anim = useRef(new Animated.Value(isFocused ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: isFocused ? 1 : 0,
      friction: 8,
      tension: 65,
      useNativeDriver: true
    }).start();
  }, [isFocused, anim]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -3.5]
  });

  const scale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.08]
  });

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel="Budget tab"
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.82}
      style={styles.centerTabButton}
    >
      <Animated.View
        style={[
          styles.centerButtonContent,
          {
            transform: [{ translateY }, { scale }]
          }
        ]}
      >
        {/* Raised Circular Button protruding above the floating bar */}
        <View
          style={[
            styles.centerCircle,
            isFocused ? styles.centerCircleActive : styles.centerCircleInactive
          ]}
        >
          <Ionicons
            name={isFocused ? config.activeIcon : config.inactiveIcon}
            size={22}
            color={isFocused ? '#FFFFFF' : '#E9D5FF'}
          />
        </View>

        {/* Coordinated Budget Label aligned on the exact same baseline */}
        <Text
          numberOfLines={1}
          style={[
            styles.centerLabel,
            {
              color: isFocused ? Colors.purple.light : '#94A3B8',
              fontWeight: isFocused ? '700' : '600'
            }
          ]}
        >
          {config.label}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
};

export const FloatingGlassTabBar: React.FC<BottomTabBarProps> = ({
  state,
  navigation
}) => {
  const insets = useSafeAreaInsets();
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Gracefully avoid jumping over keyboard during active data entry
  if (keyboardVisible) {
    return null;
  }

  const bottomPosition = Math.max(insets.bottom, Platform.OS === 'android' ? 12 : 16) + 4;

  return (
    <View style={[styles.floatingWrapper, { bottom: bottomPosition }]}>
      <View style={styles.floatingContainer}>
        {/* Ambient Top Glass Reflection Highlight */}
        <View style={styles.glassReflection} pointerEvents="none" />

        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const config = TAB_CONFIG[route.name] || {
            label: route.name,
            activeIcon: 'ellipse',
            inactiveIcon: 'ellipse-outline',
            activeColor: Colors.purple.primary,
            glowColor: 'rgba(139, 92, 246, 0.16)'
          };

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key
            });
          };

          // Center tab (Budget) gets the elevated circular protruding button treatment
          if (route.name === 'Budget') {
            return (
              <ElevatedBudgetTabItem
                key={route.key}
                routeName={route.name}
                isFocused={isFocused}
                onPress={onPress}
                onLongPress={onLongPress}
                config={config}
              />
            );
          }

          return (
            <FloatingTabItem
              key={route.key}
              routeName={route.name}
              isFocused={isFocused}
              onPress={onPress}
              onLongPress={onLongPress}
              config={config}
            />
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  floatingWrapper: {
    position: 'absolute',
    left: 14,
    right: 14,
    alignItems: 'center',
    zIndex: 100,
    elevation: 20,
    overflow: 'visible'
  },
  floatingContainer: {
    width: '100%',
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(12, 17, 30, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 4,
    // Soft ambient shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 20,
    position: 'relative',
    overflow: 'visible'
  },
  glassReflection: {
    position: 'absolute',
    top: 0,
    left: 28,
    right: 28,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.20)',
    borderRadius: 1
  },
  tabButton: {
    flex: 1,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginHorizontal: 1
  },
  activePill: {
    position: 'absolute',
    top: 8,
    bottom: 8,
    left: 2,
    right: 2,
    borderRadius: 24,
    borderWidth: 1
  },
  aiActivePill: {
    borderColor: 'rgba(192, 132, 252, 0.45)',
    borderWidth: 1.2
  },
  tabContent: {
    alignItems: 'center',
    justifyContent: 'center'
  },
  iconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2
  },
  aiDot: {
    position: 'absolute',
    top: -2,
    right: -4,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#8B5CF6',
    opacity: 0.7
  },
  aiDotActive: {
    backgroundColor: '#C084FC',
    opacity: 1,
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 4
  },
  tabLabel: {
    fontSize: 10.5,
    letterSpacing: 0.15,
    lineHeight: 14
  },
  // Center Elevated Budget Tab Styles
  centerTabButton: {
    flex: 1,
    height: 64,
    alignItems: 'center',
    justifyContent: 'flex-start',
    position: 'relative',
    overflow: 'visible',
    zIndex: 10
  },
  centerButtonContent: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    overflow: 'visible'
  },
  centerCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginTop: -16, // Protrudes 16px above the top border of the bar
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    shadowColor: Colors.purple.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.55,
    shadowRadius: 10,
    elevation: 16
  },
  centerCircleActive: {
    backgroundColor: Colors.purple.primary,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    shadowOpacity: 0.75,
    shadowRadius: 14
  },
  centerCircleInactive: {
    backgroundColor: '#20163B',
    borderColor: 'rgba(139, 92, 246, 0.45)',
    shadowOpacity: 0.35,
    shadowRadius: 6
  },
  centerLabel: {
    fontSize: 10.5,
    letterSpacing: 0.15,
    lineHeight: 14,
    marginTop: 5
  }
});
