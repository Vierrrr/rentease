import React, { useRef } from 'react';
import { Text, StyleSheet, Pressable, Animated, ActivityIndicator, ViewStyle } from 'react-native';
import Colors from '@/constants/colors';

interface ActionButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline';
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export default function ActionButton({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  style,
}: ActionButtonProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, { toValue: 0.96, useNativeDriver: true }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, friction: 3, useNativeDriver: true }).start();
  };

  const bgStyle = variant === 'primary'
    ? styles.bgPrimary
    : variant === 'secondary'
    ? styles.bgSecondary
    : styles.bgOutline;

  const textStyle = variant === 'outline' ? styles.textOutline : styles.textLight;

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled || loading}
    >
      <Animated.View
        style={[
          styles.button,
          bgStyle,
          disabled && styles.disabled,
          { transform: [{ scale: scaleAnim }] },
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={variant === 'outline' ? Colors.primary : Colors.white} />
        ) : (
          <>
            {icon}
            <Text style={[styles.text, textStyle, icon ? { marginLeft: 8 } : null]}>{title}</Text>
          </>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    paddingHorizontal: 24,
    borderRadius: 14,
  },
  bgPrimary: {
    backgroundColor: Colors.primary,
  },
  bgSecondary: {
    backgroundColor: Colors.accent,
  },
  bgOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  disabled: {
    opacity: 0.5,
  },
  text: {
    fontSize: 15,
    fontWeight: '600' as const,
  },
  textLight: {
    color: Colors.white,
  },
  textOutline: {
    color: Colors.primary,
  },
});
