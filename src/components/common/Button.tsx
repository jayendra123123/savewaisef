import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle
} from 'react-native';
import { Colors } from '../../theme/colors';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'purple' | 'blue' | 'secondary' | 'outline' | 'danger';
  size?: 'normal' | 'compact';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'normal',
  loading = false,
  disabled = false,
  style,
  textStyle,
  icon
}) => {
  const getContainerStyle = () => {
    switch (variant) {
      case 'purple':
        return styles.purpleContainer;
      case 'blue':
        return styles.blueContainer;
      case 'secondary':
        return styles.secondaryContainer;
      case 'outline':
        return styles.outlineContainer;
      case 'danger':
        return styles.dangerContainer;
      default:
        return styles.primaryContainer;
    }
  };

  const getTextStyle = () => {
    switch (variant) {
      case 'outline':
        return styles.outlineText;
      case 'secondary':
        return styles.secondaryText;
      case 'danger':
        return styles.dangerText;
      case 'purple':
      case 'blue':
        return styles.whiteText;
      default:
        return styles.primaryText;
    }
  };

  const isCompact = size === 'compact';

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.baseContainer,
        isCompact && styles.compactContainer,
        getContainerStyle(),
        disabled && styles.disabled,
        style
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' ? Colors.textOnPrimary : '#FFFFFF'}
        />
      ) : (
        <>
          {icon}
          <Text
            style={[
              styles.baseText,
              isCompact && styles.compactText,
              getTextStyle(),
              textStyle
            ]}
          >
            {title}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  baseContainer: {
    height: 52,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    marginVertical: 6,
    gap: 8
  },
  compactContainer: {
    height: 42,
    paddingHorizontal: 14,
    borderRadius: 12,
    marginVertical: 0,
    gap: 6
  },
  primaryContainer: {
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3
  },
  purpleContainer: {
    backgroundColor: Colors.purple.primary,
    shadowColor: Colors.purple.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 3
  },
  blueContainer: {
    backgroundColor: Colors.blue.primary,
    shadowColor: Colors.blue.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 3
  },
  secondaryContainer: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1.5,
    borderColor: Colors.surfaceBorder
  },
  outlineContainer: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: Colors.purpleBorder
  },
  dangerContainer: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1.5,
    borderColor: 'rgba(239, 68, 68, 0.3)'
  },
  disabled: {
    opacity: 0.5
  },
  baseText: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2
  },
  compactText: {
    fontSize: 13.5,
    fontWeight: '700'
  },
  primaryText: {
    color: Colors.textOnPrimary
  },
  whiteText: {
    color: '#FFFFFF'
  },
  secondaryText: {
    color: Colors.textPrimary
  },
  outlineText: {
    color: Colors.purpleLight
  },
  dangerText: {
    color: Colors.statusOverBudget
  }
});
