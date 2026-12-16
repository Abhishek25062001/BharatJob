import React from 'react';
import { StyleProp, TextStyle } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { colors } from '../theme/colors';

export interface IconProps {
  /** Any Ionicons name, e.g. "briefcase", "heart-outline" – see https://ionic.io/ionicons */
  name: string;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
}

/** App-wide icon. Use this instead of emoji for UI icons. */
export const Icon: React.FC<IconProps> = ({ name, size = 20, color = colors.dark, style }) => (
  <Ionicons name={name} size={size} color={color} style={style} />
);
