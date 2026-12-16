import React from 'react';
import { StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { Icon } from './Icon';

interface HeaderAction {
  /** Ionicons name, e.g. "share-social-outline" */
  icon: string;
  onPress: () => void;
  color?: string;
  badge?: number;
}

interface HeaderProps {
  title?: string;
  subtitle?: string;
  onBackPress?: () => void;
  /** Single action (kept for older screens) */
  rightAction?: HeaderAction;
  /** One or more actions on the right */
  rightActions?: HeaderAction[];
  showBackButton?: boolean;
  backgroundColor?: string;
  /** Hide the bottom border */
  borderless?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  onBackPress,
  rightAction,
  rightActions,
  showBackButton = false,
  backgroundColor = colors.white,
  borderless = false,
}) => {
  const actions = rightActions ?? (rightAction ? [rightAction] : []);
  const insets = useSafeAreaInsets();
  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor={backgroundColor} />
      <View style={[styles.container, { backgroundColor }, borderless && styles.borderless]}>
        {/* The header sits just below the safe-area padding of its screen. Paint that strip in the
            header's colour so the status bar blends into the header instead of the screen background. */}
        <View
          pointerEvents="none"
          style={[styles.statusCover, { top: -insets.top, height: insets.top, backgroundColor }]}
        />
        <View style={styles.side}>
          {showBackButton && (
            <TouchableOpacity
              onPress={onBackPress}
              style={styles.iconButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel="Go back"
            >
              <Icon name="chevron-back" size={24} color={colors.dark} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.center}>
          {title ? (
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
          ) : null}
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        <View style={[styles.side, styles.right]}>
          {actions.map((a) => (
            <TouchableOpacity
              key={a.icon}
              onPress={a.onPress}
              style={styles.iconButton}
              hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
            >
              <Icon name={a.icon} size={22} color={a.color ?? colors.dark} />
              {a.badge ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{a.badge > 9 ? '9+' : a.badge}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 56,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  borderless: {
    borderBottomWidth: 0,
  },
  statusCover: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  side: {
    width: 80,
    flexDirection: 'row',
    alignItems: 'center',
  },
  right: {
    justifyContent: 'flex-end',
  },
  center: {
    flex: 1,
    alignItems: 'center',
  },
  iconButton: {
    padding: 6,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.dark,
  },
  subtitle: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 1,
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 0,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '700',
  },
});
