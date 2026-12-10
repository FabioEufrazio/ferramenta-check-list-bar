import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { ClipboardCheck, Mail, Lock, User as UserIcon, ArrowRight, KeyRound, Share2 } from 'lucide-react';
import { auth, googleProvider } from '../services/firebase';

type AuthMode = 'login' | 'register' | 'reset';

interface AuthScreenProps {
  pendingShareModelName?: string | null;
}

function mapAuthError(code: string): string {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-mail ou senha incorretos. Verifique seus dados e tente novamente.';
    case 'auth/email-already-in-use':
      return 'Este e-mail já está cadastrado. Tente entrar ou recuperar sua senha.';
    case 'auth/weak-password':
      return 'A senha deve ter pelo menos 6 caracteres.';
    case 'auth/invalid-email':
      return 'Informe um endereço de e-mail válido.';
    case 'auth/popup-closed-by-user':
      return 'Login com Google cancelado antes da conclusão.';
    case 'auth/popup-blocked':
      return 'O navegador bloqueou a janela do Google. Permita pop-ups para este site.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.';
    default:
      return 'Não foi possível concluir a autenticação. Tente novamente.';
  }
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ pendingShareModelName }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    if (!auth) return;
    setError(null);
    setInfoMessage(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setError(mapAuthError(code));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setError(null);
    setInfoMessage(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else if (mode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) {
          await updateProfile(cred.user, { displayName: name.trim() });
        }
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setInfoMessage('Link de redefinição enviado! Verifique sua caixa de entrada e spam.');
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setError(mapAuthError(code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-paperbg flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        {/* Brand header */}
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-inkmain text-paperbg mb-4 shadow-sm">
            <ClipboardCheck className="w-6 h-6 text-accent-soft" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-inkmain">
            Ferramenta de Checklist
          </h1>
          <p className="text-sm text-inkmuted mt-1">
            Rotinas operacionais de Abertura e Fechamento de Bar em 2 folhas A4.
          </p>
        </div>

        {/* Shared link banner */}
        {pendingShareModelName && (
          <div className="mb-4 rounded-lg border border-accent/30 bg-accent-soft/70 px-4 py-3 text-sm text-inkmain flex items-start gap-2.5">
            <Share2 className="w-4 h-4 text-accent mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-accent-hover">Modelo compartilhado pronto para importar</p>
              <p className="text-xs text-inkmuted mt-0.5">
                Faça login ou crie sua conta para salvar{' '}
                <span className="font-medium text-inkmain">“{pendingShareModelName}”</span> no seu perfil.
              </p>
            </div>
          </div>
        )}

        {/* Auth Card */}
        <div className="bg-white border border-sheetborder rounded-xl shadow-sm p-6 sm:p-7">
          <div className="flex items-center justify-between border-b border-sheetborder pb-3 mb-5">
            <h2 className="text-base font-semibold text-inkmain">
              {mode === 'login' && 'Entrar na sua conta'}
              {mode === 'register' && 'Criar nova conta'}
              {mode === 'reset' && 'Recuperar senha'}
            </h2>
            <span className="font-mono text-[11px] uppercase tracking-wider px-2 py-0.5 rounded bg-accent-soft text-accent font-semibold">
              2 Folhas A4
            </span>
          </div>

          {mode !== 'reset' && (
            <>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2.5 rounded-lg border border-sheetborder bg-white px-4 py-2.5 text-sm font-medium text-inkmain hover:bg-paperbg transition-colors disabled:opacity-60"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.29A7.18 7.18 0 0 1 4.9 12c0-.8.14-1.57.38-2.29V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z"
                  />
                </svg>
                Continuar com Google
              </button>

              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-sheetborder" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-white px-3 text-inkmuted">ou com e-mail e senha</span>
                </div>
              </div>
            </>
          )}

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          {infoMessage && (
            <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
              {infoMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-inkmuted mb-1.5">
                  Nome ou Consultoria
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-inkmuted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex.: Mariana Silva"
                    required
                    className="w-full rounded-lg border border-sheetborder bg-paperbg/40 pl-9 pr-3 py-2.5 text-sm text-inkmain placeholder:text-inkmuted/60 focus:border-accent focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-inkmuted mb-1.5">
                E-mail
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-inkmuted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@seudominio.com"
                  required
                  className="w-full rounded-lg border border-sheetborder bg-paperbg/40 pl-9 pr-3 py-2.5 text-sm text-inkmain placeholder:text-inkmuted/60 focus:border-accent focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wide text-inkmuted">
                    Senha
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setError(null);
                        setInfoMessage(null);
                      }}
                      className="text-xs font-medium text-accent hover:text-accent-hover"
                    >
                      Esqueci minha senha
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-inkmuted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    minLength={6}
                    required
                    className="w-full rounded-lg border border-sheetborder bg-paperbg/40 pl-9 pr-3 py-2.5 text-sm text-inkmain placeholder:text-inkmuted/60 focus:border-accent focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover transition-colors disabled:opacity-60"
            >
              {mode === 'reset' ? (
                <>
                  <KeyRound className="w-4 h-4" />
                  {loading ? 'Enviando...' : 'Enviar link de recuperação'}
                </>
              ) : (
                <>
                  {loading
                    ? 'Aguarde...'
                    : mode === 'login'
                      ? 'Entrar'
                      : 'Criar conta gratuita'}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-sheetborder text-center text-xs text-inkmuted">
            {mode === 'login' && (
              <>
                Ainda não tem conta?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                    setInfoMessage(null);
                  }}
                  className="font-semibold text-accent hover:text-accent-hover"
                >
                  Cadastre-se
                </button>
              </>
            )}
            {mode === 'register' && (
              <>
                Já possui uma conta?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                    setInfoMessage(null);
                  }}
                  className="font-semibold text-accent hover:text-accent-hover"
                >
                  Entrar
                </button>
              </>
            )}
            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setInfoMessage(null);
                }}
                className="font-semibold text-accent hover:text-accent-hover"
              >
                Voltar para o login
              </button>
            )}
          </div>
        </div>

        <p className="text-center text-[11px] text-inkmuted mt-5">
          Novas contas já recebem automaticamente os 2 modelos de consultoria e setores padrão.
        </p>
      </div>
    </div>
  );
};
