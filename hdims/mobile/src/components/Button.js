import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';

export const Button = ({
  title,
  onPress,
  variant = 'primary', // primary, secondary, outline, danger, accent
  size = 'medium',     // small, medium, large
  icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  style,
  textStyle,
}) => {
  const getVariantStyles = () => {
    switch (variant) {
      case 'secondary':
        return {
          btn: { backgroundColor: COLORS.primaryLight, borderWidth: 0 },
          text: { color: COLORS.primary, fontWeight: '700' },
          spinner: COLORS.primary,
        };
      case 'outline':
        return {
          btn: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: COLORS.primary },
          text: { color: COLORS.primary, fontWeight: '700' },
          spinner: COLORS.primary,
        };
      case 'accent':
        return {
          btn: { backgroundColor: COLORS.accent, borderWidth: 0 },
          text: { color: '#FFFFFF', fontWeight: '700' },
          spinner: '#FFFFFF',
        };
      case 'danger':
        return {
          btn: { backgroundColor: COLORS.error, borderWidth: 0 },
          text: { color: '#FFFFFF', fontWeight: '700' },
          spinner: '#FFFFFF',
        };
      case 'primary':
      default:
        return {
          btn: { backgroundColor: COLORS.primary, borderWidth: 0 },
          text: { color: '#FFFFFF', fontWeight: '700' },
          spinner: '#FFFFFF',
        };
    }
  };

  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          btn: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: RADIUS.md },
          text: { fontSize: 13 },
          iconSize: 16,
        };
      case 'large':
        return {
          btn: { paddingVertical: 14, paddingHorizontal: 20, borderRadius: RADIUS.lg },
          text: { fontSize: 16 },
          iconSize: 20,
        };
      case 'medium':
      default:
        return {
          btn: { paddingVertical: 11, paddingHorizontal: 16, borderRadius: RADIUS.md },
          text: { fontSize: 14 },
          iconSize: 18,
        };
    }
  };

  const vStyle = getVariantStyles();
  const sStyle = getSizeStyles();

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      style={[
        styles.baseButton,
        vStyle.btn,
        sStyle.btn,
        disabled && styles.disabled,
        variant === 'primary' && !disabled && SHADOWS.sm,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={vStyle.spinner} size="small" />
      ) : (
        <View style={styles.contentRow}>
          {icon && iconPosition === 'left' && (
            <Ionicons
              name={icon}
              size={sStyle.iconSize}
              color={vStyle.text.color}
              style={{ marginRight: 6 }}
            />
          )}
          <Text style={[styles.baseText, vStyle.text, sStyle.text, textStyle]}>
            {title}
          </Text>
          {icon && iconPosition === 'right' && (
            <Ionicons
              name={icon}
              size={sStyle.iconSize}
              color={vStyle.text.color}
              style={{ marginLeft: 6 }}
            />
          )}
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  baseButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  baseText: {
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.5,
  },
});
