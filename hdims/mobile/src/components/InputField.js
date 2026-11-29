import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../utils/theme';

export const InputField = ({
  label,
  value,
  onChangeText,
  placeholder,
  numeric = false,
  required = false,
  error,
  helperText,
  icon,
  editable = true,
  rightComponent,
  secureTextEntry,
  style,
  autoCapitalize = 'none',
  keyboardType,
}) => {
  return (
    <View style={[styles.container, style]}>
      {label && (
        <View style={styles.labelRow}>
          <Text style={styles.label}>{label}</Text>
          {required && <Text style={styles.requiredStar}> *</Text>}
        </View>
      )}

      <View
        style={[
          styles.inputContainer,
          error && styles.errorInput,
          !editable && styles.disabledInput,
        ]}
      >
        {icon && (
          <Ionicons
            name={icon}
            size={18}
            color={error ? COLORS.error : COLORS.textSecondary}
            style={styles.icon}
          />
        )}

        <TextInput
          style={[styles.input, !editable && styles.disabledText]}
          value={value !== undefined && value !== null ? String(value) : ''}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          keyboardType={keyboardType || (numeric ? 'numeric' : 'default')}
          editable={editable}
          secureTextEntry={secureTextEntry}
          autoCapitalize={autoCapitalize}
        />

        {rightComponent}
      </View>

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : helperText ? (
        <Text style={styles.helperText}>{helperText}</Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 14,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  requiredStar: {
    color: COLORS.error,
    fontWeight: '700',
    fontSize: 14,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  icon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
    paddingVertical: 8,
  },
  errorInput: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.errorLight + '20',
  },
  disabledInput: {
    backgroundColor: COLORS.background,
    borderColor: COLORS.border,
  },
  disabledText: {
    color: COLORS.textSecondary,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 11,
    marginTop: 4,
    fontWeight: '500',
  },
  helperText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
});
