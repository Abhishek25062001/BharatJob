import React from 'react';
import {
  ActivityIndicator,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { colors } from '../theme/colors';
import { Icon } from './Icon';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'large' | 'medium' | 'small';
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  /** Optional Ionicons name shown before the title */
  icon?: string;
  style?: StyleProp<ViewStyle>;
}

const VARIANTS = {
  primary: { bg: colors.primary, border: colors.primary, text: colors.white },
  secondary: { bg: colors.primaryLight, border: colors.primaryLight, text: colors.primary },
  outline: { bg: colors.white, border: colors.border, text: colors.dark },
  ghost: { bg: 'transparent', border: 'transparent', text: colors.primary },
  danger: { bg: colors.errorLight, border: colors.errorLight, text: colors.error },
} as const;

const SIZES = {
  large: { paddingVertical: 15, paddingHorizontal: 24, fontSize: 16, icon: 20 },
  medium: { paddingVertical: 11, paddingHorizontal: 16, fontSize: 14, icon: 18 },
  small: { paddingVertical: 7, paddingHorizontal: 12, fontSize: 13, icon: 16 },
} as const;

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'large',
  loading = false,
  disabled = false,
  fullWidth = false,
  icon,
  style,
}) => {
  const v = VARIANTS[variant];
  const s = SIZES[size];
  return (
    <TouchableOpacity
      style={[
        styles.button,
        {
          backgroundColor: v.bg,
          borderColor: v.border,
          paddingVertical: s.paddingVertical,
          paddingHorizontal: s.paddingHorizontal,
        },
        fullWidth && styles.fullWidth,
        (disabled || loading) && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.75}
      accessibilityRole="button"
    >
      {loading ? (
        <ActivityIndicator color={v.text} />
      ) : (
        <View style={styles.row}>
          {icon ? <Icon name={icon} size={s.icon} color={v.text} style={styles.icon} /> : null}
          <Text style={[styles.text, { color: v.text, fontSize: s.fontSize }]}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginRight: 8,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.55,
  },
  text: {
    fontWeight: '700',
  },
});
