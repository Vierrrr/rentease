import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Animated, KeyboardAvoidingView, Platform, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Mail, Lock, ChevronRight, User, Eye, EyeOff } from 'lucide-react-native';
import { Image } from 'expo-image';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import InputField from '@/components/InputField';
import ActionButton from '@/components/ActionButton';

export default function LoginScreen() {
  const router = useRouter();
  const { login, signUp, loginDemo, isLoggedIn, role, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const logoAnim = useRef(new Animated.Value(0)).current;
  const formAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;

  useEffect(() => {
    if (isLoggedIn && role) {
      console.log('[Login] Already logged in, redirecting to:', role);
      router.replace(role === 'admin' ? '/admin' : '/tenant');
    }
  }, [isLoggedIn, role]);

  useEffect(() => {
    Animated.sequence([
      Animated.timing(logoAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.timing(formAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  const handleSubmit = async () => {
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Please fill in all fields.');
      return;
    }
    if (isSignUp && !name.trim()) {
      setError('Please enter your name.');
      return;
    }

    setSubmitting(true);
    try {
      if (isSignUp) {
        const result = await signUp(email, password, name);
        if (!result.success) {
          setError(result.error ?? 'Sign up failed');
        } else {
          const loginResult = await login(email, password);
          if (loginResult.success) {
            router.replace(loginResult.role === 'admin' ? '/admin' : '/tenant');
          }
        }
      } else {
        const result = await login(email, password);
        if (result.success) {
          router.replace(result.role === 'admin' ? '/admin' : '/tenant');
        } else {
          setError(result.error ?? 'Login failed');
        }
      }
    } catch (err) {
      console.log('[Login] Error:', err);
      setError('An unexpected error occurred.');
    } finally {
      setSubmitting(false);
    }
  };

  const getPasswordStrength = (value: string) => {
    let score = 0;
    if (value.length >= 8) score += 1;
    if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
    if (/\d/.test(value)) score += 1;
    if (/[^A-Za-z0-9]/.test(value)) score += 1;

    if (score <= 1) return { label: 'Weak', color: Colors.danger, width: '25%' as const };
    if (score === 2) return { label: 'Fair', color: Colors.warning, width: '50%' as const };
    if (score === 3) return { label: 'Good', color: Colors.primary, width: '75%' as const };
    return { label: 'Strong', color: Colors.success, width: '100%' as const };
  };

  const passwordStrength = getPasswordStrength(password);

  if (isLoading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          scrollEnabled={false}
          bounces={false}
        >
          <Animated.View style={[styles.heroSection, { opacity: logoAnim }]}>
            <View style={styles.logoContainer}>
              <Image
                source={require('@/assets/images/rentease-logo-transparent.png')}
                style={styles.logoImage}
                contentFit="contain"
              />
            </View>
          </Animated.View>

          <Animated.View
            style={[
              styles.formSection,
              {
                opacity: formAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <Text style={styles.welcomeText}>{isSignUp ? 'Create Account' : 'Welcome back'}</Text>
            <Text style={styles.subtitle}>
              {isSignUp ? 'Sign up to get started' : 'Sign in to manage your properties'}
            </Text>

            {isSignUp && (
              <InputField
                label="Full Name"
                placeholder="Enter your name"
                value={name}
                onChangeText={setName}
                icon={<User size={18} color={Colors.textTertiary} />}
              />
            )}

            <InputField
              label="Email"
              placeholder="Enter your email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              icon={<Mail size={18} color={Colors.textTertiary} />}
            />

            <InputField
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              icon={<Lock size={18} color={Colors.textTertiary} />}
              rightIcon={showPassword ? <EyeOff size={18} color={Colors.textTertiary} /> : <Eye size={18} color={Colors.textTertiary} />}
              onRightIconPress={() => setShowPassword(prev => !prev)}
            />

            {isSignUp && password.length > 0 && (
              <View style={styles.strengthWrap}>
                <View style={styles.strengthTrack}>
                  <View style={[styles.strengthFill, { width: passwordStrength.width, backgroundColor: passwordStrength.color }]} />
                </View>
                <Text style={[styles.strengthLabel, { color: passwordStrength.color }]}>
                  Password strength: {passwordStrength.label}
                </Text>
              </View>
            )}

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            {!isSignUp && (
              <Pressable style={styles.forgotRow}>
                <Text style={styles.forgotText}>Forgot Password?</Text>
              </Pressable>
            )}

            <ActionButton
              title={isSignUp ? 'Create Account' : 'Sign In'}
              onPress={handleSubmit}
              loading={submitting}
              icon={!submitting ? <ChevronRight size={18} color={Colors.white} /> : undefined}
            />

            <Pressable style={styles.switchRow} onPress={() => { setIsSignUp(!isSignUp); setError(''); }}>
              <Text style={styles.switchText}>
                {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
                <Text style={styles.switchLink}>{isSignUp ? 'Sign In' : 'Sign Up'}</Text>
              </Text>
            </Pressable>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>Demo Access</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.demoRow}>
              <Pressable
                style={styles.demoButton}
                onPress={() => {
                  loginDemo('admin');
                  router.replace('/admin');
                }}
              >
                <Text style={styles.demoButtonText}>Admin Demo</Text>
              </Pressable>
              <Pressable
                style={styles.demoButton}
                onPress={() => {
                  loginDemo('tenant');
                  router.replace('/tenant');
                }}
              >
                <Text style={styles.demoButtonText}>Tenant Demo</Text>
              </Pressable>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  heroSection: {
    alignItems: 'center',
    paddingTop: 80,
    paddingBottom: 14,
  },
  logoContainer: {
    marginBottom: 16,
  },
  logoImage: {
    width: 180,
    height: 180,
  },
  formSection: {
    paddingHorizontal: 24,
    marginTop: -8,
  },
  welcomeText: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textTertiary,
    marginBottom: 24,
  },
  forgotRow: {
    alignSelf: 'flex-end',
    marginBottom: 24,
    marginTop: -8,
  },
  forgotText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '600' as const,
  },
  strengthWrap: {
    marginBottom: 12,
  },
  strengthTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: Colors.borderLight,
    overflow: 'hidden',
  },
  strengthFill: {
    height: '100%',
    borderRadius: 999,
  },
  strengthLabel: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '600' as const,
  },
  errorText: {
    fontSize: 13,
    color: Colors.danger,
    marginBottom: 12,
    textAlign: 'center',
  },
  switchRow: {
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  switchText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  switchLink: {
    color: Colors.primary,
    fontWeight: '600' as const,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    fontSize: 12,
    color: Colors.textTertiary,
    marginHorizontal: 12,
    fontWeight: '500' as const,
  },
  demoRow: {
    flexDirection: 'row',
    gap: 12,
  },
  demoButton: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    backgroundColor: Colors.white,
  },
  demoButtonText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
});
