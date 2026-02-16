import React, { useState } from 'react';
import { StyleSheet, View, KeyboardAvoidingView, Platform, Keyboard } from 'react-native';
import { Text, TextInput, Button, Snackbar, useTheme } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { ScreenContainer } from '../components';
import { useAuth } from '../hooks/useAuth';
import type { RootStackParamList } from '../types';

type RegisterNavigationProp = StackNavigationProp<RootStackParamList, 'Register'>;

const getPasswordStrength = (pwd: string) => {
  if (!pwd || pwd.length < 6) {
    return { level: 'muito_fraca', color: '#F44336', label: 'Muito fraca', percent: 20 };
  }
  const hasLetters = /[a-zA-Z]/.test(pwd);
  const hasNumbers = /[0-9]/.test(pwd);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd);

  if (hasLetters && hasNumbers && hasSpecial && pwd.length >= 8) {
    return { level: 'forte', color: '#4CAF50', label: 'Forte', percent: 100 };
  }
  if (hasLetters && hasNumbers && pwd.length >= 8) {
    return { level: 'media', color: '#FF9800', label: 'Média', percent: 66 };
  }
  return { level: 'fraca', color: '#F44336', label: 'Fraca', percent: 33 };
};

export const RegisterScreen: React.FC = () => {
  const navigation = useNavigation<RegisterNavigationProp>();
  const theme = useTheme();
  const { signUp } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [secureText, setSecureText] = useState(true);
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({ visible: false, message: '' });
  const [showEmailExistsHint, setShowEmailExistsHint] = useState(false);

  const passwordStrength = getPasswordStrength(password);

  const showError = (message: string) => {
    Keyboard.dismiss();
    setSnackbar({ visible: true, message });
  };

  const validateForm = (): boolean => {
    if (!displayName.trim()) {
      showError('Digite seu nome');
      return false;
    }
    if (!email.trim()) {
      showError('Digite seu email');
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      showError('Digite um email válido (ex: nome@email.com)');
      return false;
    }
    if (password.length < 8) {
      showError('Senha deve ter no mínimo 8 caracteres');
      return false;
    }
    if (passwordStrength.level === 'fraca' || passwordStrength.level === 'muito_fraca') {
      showError('Senha fraca. Use letras e números (mín. 8 caracteres)');
      return false;
    }
    if (password !== confirmPassword) {
      showError('As senhas não conferem');
      return false;
    }
    return true;
  };

  const handleSignUp = async () => {
    if (!validateForm()) return;

    Keyboard.dismiss();
    setLoading(true);
    setShowEmailExistsHint(false);

    const result = await signUp(email.trim(), password, displayName.trim());
    setLoading(false);

    if (result.success) {
      showError(result.message);
      setTimeout(() => {
        navigation.navigate('Login');
      }, 1500);
    } else if (result.message === 'EMAIL_JA_CADASTRADO') {
      setShowEmailExistsHint(true);
      showError('Este email já está cadastrado');
    } else {
      showError(result.message);
    }
  };

  return (
    <ScreenContainer>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.primary }]}>
            Criar Conta
          </Text>
          <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
            Preencha os dados abaixo
          </Text>
        </View>

        <View style={styles.form}>
          <TextInput
            label="Nome"
            value={displayName}
            onChangeText={setDisplayName}
            mode="outlined"
            autoCapitalize="words"
            style={styles.input}
            left={<TextInput.Icon icon="account" />}
          />

          <TextInput
            label="Email"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              setShowEmailExistsHint(false);
            }}
            mode="outlined"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            style={styles.input}
            left={<TextInput.Icon icon="email" />}
          />

          <TextInput
            label="Senha"
            value={password}
            onChangeText={setPassword}
            mode="outlined"
            secureTextEntry={secureText}
            style={styles.inputNoMargin}
            left={<TextInput.Icon icon="lock" />}
            right={
              <TextInput.Icon
                icon={secureText ? 'eye-off' : 'eye'}
                onPress={() => setSecureText(!secureText)}
              />
            }
          />

          {password.length > 0 && (
            <View style={styles.strengthContainer}>
              <View style={styles.strengthBarBg}>
                <View
                  style={[
                    styles.strengthBarFill,
                    {
                      backgroundColor: passwordStrength.color,
                      width: `${passwordStrength.percent}%`,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.strengthLabel, { color: passwordStrength.color }]}>
                {passwordStrength.label}
              </Text>
            </View>
          )}

          <TextInput
            label="Confirmar Senha"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            mode="outlined"
            secureTextEntry={secureText}
            style={styles.input}
            left={<TextInput.Icon icon="lock-check" />}
          />

          <Button
            mode="contained"
            onPress={handleSignUp}
            loading={loading}
            disabled={loading}
            style={styles.button}
            contentStyle={styles.buttonContent}
          >
            Criar Conta
          </Button>

          {showEmailExistsHint && (
            <Button
              mode="outlined"
              onPress={() => navigation.navigate('ForgotPassword')}
              style={styles.resetHintButton}
              icon="lock-reset"
            >
              Esqueceu sua senha? Redefinir
            </Button>
          )}

          <Button
            mode="text"
            onPress={() => navigation.navigate('Login')}
            style={styles.link}
          >
            Já tenho conta
          </Button>
        </View>
      </KeyboardAvoidingView>

      <Snackbar
        visible={snackbar.visible}
        onDismiss={() => setSnackbar({ visible: false, message: '' })}
        duration={3000}
      >
        {snackbar.message}
      </Snackbar>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 16,
    marginTop: 8,
  },
  form: {
    paddingHorizontal: 4,
  },
  input: {
    marginBottom: 16,
  },
  inputNoMargin: {
    marginBottom: 4,
  },
  strengthContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
    paddingHorizontal: 4,
  },
  strengthBarBg: {
    flex: 1,
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  strengthBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  strengthLabel: {
    fontSize: 12,
    fontWeight: '600',
    minWidth: 70,
    textAlign: 'right',
  },
  button: {
    marginTop: 8,
    marginBottom: 16,
  },
  buttonContent: {
    paddingVertical: 6,
  },
  resetHintButton: {
    marginBottom: 8,
  },
  link: {
    marginBottom: 4,
  },
});
