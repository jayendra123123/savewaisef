import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TextInputProps,
  ViewStyle,
  TouchableOpacity
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: ViewStyle;
  isPassword?: boolean;
  leftIcon?: keyof typeof Ionicons.glyphMap;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  containerStyle,
  style,
  isPassword,
  secureTextEntry,
  leftIcon,
  onFocus,
  onBlur,
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const isPasswordField = isPassword || secureTextEntry;
  const [showPassword, setShowPassword] = useState(false);

  return (
    <View style={[styles.container, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View
        style={[
          styles.inputWrapper,
          isFocused && styles.inputWrapperFocused,
          error ? styles.inputWrapperError : null
        ]}
      >
        {leftIcon ? (
          <View style={styles.leftIconBox}>
            <Ionicons
              name={leftIcon}
              size={22}
              color={isFocused ? Colors.purple.primary : Colors.textMuted}
            />
          </View>
        ) : null}

        <TextInput
          placeholderTextColor={Colors.textMuted}
          style={[
            styles.input,
            leftIcon ? styles.inputWithLeftIcon : null,
            isPasswordField ? styles.inputWithRightIcon : null,
            style
          ]}
          secureTextEntry={isPasswordField ? !showPassword : false}
          onFocus={(e) => {
            setIsFocused(true);
            if (onFocus) onFocus(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            if (onBlur) onBlur(e);
          }}
          {...props}
        />

        {isPasswordField ? (
          <TouchableOpacity
            style={styles.rightIconButton}
            onPress={() => setShowPassword(!showPassword)}
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={22}
              color={showPassword ? Colors.purple.primary : '#475569'}
            />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8
  },
  label: {
    color: '#1E293B', // Slate 800 - crisp, high contrast
    fontSize: 14.5,
    fontWeight: '700',
    marginBottom: 8,
    letterSpacing: 0.1
  },
  inputWrapper: {
    height: 54,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1
  },
  inputWrapperFocused: {
    borderColor: Colors.purple.primary,
    backgroundColor: '#FAF5FF',
    shadowColor: Colors.purple.primary,
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2
  },
  inputWrapperError: {
    borderColor: Colors.statusOverBudget,
    backgroundColor: '#FEF2F2'
  },
  leftIconBox: {
    paddingLeft: 16,
    paddingRight: 6,
    alignItems: 'center',
    justifyContent: 'center'
  },
  input: {
    flex: 1,
    height: '100%',
    color: '#0F172A',
    paddingHorizontal: 16,
    fontSize: 16,
    fontWeight: '500'
  },
  inputWithLeftIcon: {
    paddingLeft: 8
  },
  inputWithRightIcon: {
    paddingRight: 48
  },
  rightIconButton: {
    position: 'absolute',
    right: 16,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center'
  },
  errorText: {
    color: Colors.statusOverBudget,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 5,
    marginLeft: 2
  }
});
