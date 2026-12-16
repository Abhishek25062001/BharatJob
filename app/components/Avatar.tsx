import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors } from '../theme/colors';
import { initials } from '../utils/format';

const PALETTE = ['#0066FF', '#7C3AED', '#DB2777', '#EA580C', '#059669', '#0891B2', '#CA8A04', '#334155'];

const colorFor = (name: string) => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) % 1000003;
  return PALETTE[Math.abs(hash) % PALETTE.length];
};

interface AvatarProps {
  name: string;
  size?: number;
  /** Override the generated colour */
  color?: string;
  online?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Initials avatar for people (users, recruiters). */
export const Avatar: React.FC<AvatarProps> = ({ name, size = 44, color, online, style }) => {
  const bg = color ?? colorFor(name);
  return (
    <View style={[{ width: size, height: size }, style]}>
      <View
        style={[
          styles.circle,
          { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
        ]}
      >
        <Text style={[styles.text, { fontSize: size * 0.38 }]}>{initials(name)}</Text>
      </View>
      {online !== undefined && online && (
        <View
          style={[
            styles.online,
            { width: size * 0.28, height: size * 0.28, borderRadius: size * 0.14 },
          ]}
        />
      )}
    </View>
  );
};

interface CompanyLogoProps {
  company: string;
  color: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/** Rounded-square letter tile used as a company logo. */
export const CompanyLogo: React.FC<CompanyLogoProps> = ({ company, color, size = 48, style }) => (
  <View
    style={[
      styles.logo,
      {
        width: size,
        height: size,
        borderRadius: size * 0.28,
        backgroundColor: color + '1A', // ~10% tint
        borderColor: color + '33',
      },
      style,
    ]}
  >
    <Text style={[styles.logoText, { color, fontSize: size * 0.42 }]}>
      {company.trim().charAt(0).toUpperCase()}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: colors.white,
    fontWeight: '700',
  },
  online: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.white,
  },
  logo: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  logoText: {
    fontWeight: '800',
  },
});
