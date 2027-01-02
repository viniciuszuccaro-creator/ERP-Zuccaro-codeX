import React, { createContext, useState, useContext, useEffect, useCallback, useRef } from 'react';
import { base44, isApiKeyMode, isHttpBackendMode, isLocalOnlyMode } from '@/api/base44Client';
import { appParams } from '@/lib/app-params';
import { createAxiosClient } from '@base44/sdk/dist/utils/axios-client';
import { assertInteractiveAuthAllowed } from '@/api/localAuthSessionPolicy';
import {
  buildHttpSessionUser,
  clearErpHttpSession,
  ensureHttpTenantLocalMirror,
  loginErpHttpSession,
  readErpHttpSession,
  refreshErpHttpSessionFromServer,
} from '@/api/erpHttpSession';

const AuthContext = createContext(undefined);
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isLoadingPublicSettings, setIsLoadingPublicSettings] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [appPublicSettings, setAppPublicSettings] = useState(null);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState(null);
  const authVersion = useRef(0);
  const checkVersion = useRef(0);
  const loginVersion = useRef(0);
  const bootstrapComplete = useRef(false);

  const applyHttpSession = useCallback(async (session) => {
    const version = ++authVersion.current;
    const current = () => version === authVersion.current;
    const sameToken = () => session?.token && readErpHttpSession()?.token === session.token;
    if (!session?.token || !session?.groupId || !session?.actorId) {
      if (!current()) return false;
      if (readErpHttpSession()?.token) return false;
      if (session?.token && sameToken()) clearErpHttpSession();
      setUser(null);
      setIsAuthenticated(false);
      setAuthError({ type: 'auth_required', message: 'Authentication required' });
      return false;
    }
    if (session.expiresAt) {
      const expiresMs = Date.parse(String(session.expiresAt));
      if (!Number.isFinite(expiresMs) || expiresMs <= Date.now()) {
        if (!current()) return false;
        if (sameToken()) clearErpHttpSession();
        setUser(null);
        setIsAuthenticated(false);
        setAuthError({ type: 'auth_required', message: 'Authentication required' });
        return false;
      }
    }
    // Sempre revalida no servidor, exceto login acabou de devolver perfil+empresas+permissoes.
    // Nunca confiar em role/empresas fabricados só no localStorage.
    const loginFresh = session._serverValidated === true
      && session.permissoes
      && typeof session.permissoes === 'object'
      && Array.isArray(session.empresas);
    let trusted = session;
    if (!loginFresh) {
      trusted = await refreshErpHttpSessionFromServer({
        preferredActorId: session.actorId,
        preferredGroupId: session.groupId,
        preferredEmpresaId: session.empresaId,
      });
      if (!trusted?.token) {
        if (!current()) return false;
        // Token novo (login concorrente) permanece; só limpa se ainda for o mesmo.
        if (readErpHttpSession()?.token && !sameToken()) return false;
        if (sameToken()) clearErpHttpSession();
        setUser(null);
        setIsAuthenticated(false);
        setAuthError({ type: 'auth_required', message: 'Authentication required' });
        return false;
      }
    }
    try {
      await ensureHttpTenantLocalMirror({
        token: trusted.token,
        actorId: trusted.actorId,
        groupId: trusted.groupId,
        empresaId: trusted.empresaId,
        groupName: trusted.groupName,
        empresas: trusted.empresas,
        perfilAcessoId: `http_perfil_${trusted.actorId}`,
        permissoes: trusted.permissoes || {},
        perfilNome: trusted.fullName || trusted.email || 'Perfil HTTP',
        base44Client: base44,
      });
    } catch (error) {
      console.warn('[Auth] espelho local Grupo/Empresa falhou; seguindo com sessão.', error);
    }
    const sessionUser = buildHttpSessionUser(trusted);
    if (!current()) return false;
    const active = readErpHttpSession();
    if (!active || active.token !== trusted.token
      || active.actorId !== trusted.actorId
      || active.groupId !== trusted.groupId
      || (active.empresaId ?? null) !== (trusted.empresaId ?? null)
      || (trusted.scopeType && active.scopeType !== trusted.scopeType)) return false;
    if (!sessionUser) {
      if (sameToken()) clearErpHttpSession();
      setUser(null);
      setIsAuthenticated(false);
      setAuthError({ type: 'auth_required', message: 'Authentication required' });
      return false;
    }
    setUser(sessionUser);
    setIsAuthenticated(true);
    setAuthError(null);
    return true;
  }, []);

  const checkUserAuth = useCallback(async ({ background = false } = {}) => {
    const version = ++checkVersion.current;
    const current = () => version === checkVersion.current;
    try {
      if (!background) setIsLoadingAuth(true);
      if (isHttpBackendMode) {
        const session = readErpHttpSession();
        const ok = await applyHttpSession(session);
        if (!current()) return false;
        if (!background) {
          setIsLoadingAuth(false);
          bootstrapComplete.current = true;
        }
        setAuthChecked(true);
        return ok;
      }
      const currentUser = await base44.auth.me();
      const authenticated = await base44.auth.isAuthenticated();
      if (!current()) return false;
      setUser(authenticated ? currentUser : null);
      setIsAuthenticated(Boolean(authenticated));
      setAuthError(authenticated ? null : { type: 'auth_required', message: 'Authentication required' });
      if (!background) {
        setIsLoadingAuth(false);
        bootstrapComplete.current = true;
      }
      setAuthChecked(true);
      return Boolean(authenticated);
    } catch (error) {
      if (!current()) return false;
      console.error('User auth check failed:', error);
      setUser(null);
      setIsAuthenticated(false);
      if (!background) {
        setIsLoadingAuth(false);
        bootstrapComplete.current = true;
      }
      setAuthChecked(true);
      setAuthError({
        type: error?.authType || (error?.status === 401 || error?.status === 403 ? 'auth_required' : 'unknown'),
        message: error?.message || 'Authentication required',
      });
      return false;
    }
  }, [applyHttpSession]);

  const checkAppState = useCallback(async () => {
    setAuthChecked(false);
    setLoginError(null);

    if (isHttpBackendMode) {
      setAppPublicSettings({ id: appParams.appId || 'erp-http', public_settings: { auth: 'supabase_user' } });
      setIsLoadingPublicSettings(false);
      await checkUserAuth();
      return;
    }

    if (isLocalOnlyMode) {
      await checkUserAuth();
      setAppPublicSettings({ id: appParams.appId, public_settings: {} });
      setIsLoadingPublicSettings(false);
      return;
    }

    const interactive = assertInteractiveAuthAllowed({
      isLocalOnlyMode: false,
      hasApiKey: Boolean(import.meta.env.VITE_BASE44_API_KEY),
      hasUserToken: Boolean(appParams.token),
    });

    // API key sozinha nao autentica UI interativa (fail-closed Gate 1)
    if (isApiKeyMode && !interactive.allowed) {
      setUser(null);
      setIsAuthenticated(false);
      setAuthError({
        type: 'auth_required',
        message: 'API key nao autentica sessao interativa. Faca login com token de usuario.',
      });
      setAppPublicSettings({ id: appParams.appId, public_settings: {} });
      setIsLoadingPublicSettings(false);
      setIsLoadingAuth(false);
      setAuthChecked(true);
      return;
    }

    try {
      setIsLoadingPublicSettings(true);
      setAuthError(null);

      const appClient = createAxiosClient({
        baseURL: `${appParams.serverUrl}/api/apps/public`,
        headers: {
          'X-App-Id': appParams.appId
        },
        token: appParams.token,
        interceptResponses: true
      });

      try {
        const publicSettings = await appClient.get(`/prod/public-settings/by-id/${appParams.appId}`);
        setAppPublicSettings(publicSettings);

        if (appParams.token) {
          await checkUserAuth();
        } else {
          setIsLoadingAuth(false);
          setIsAuthenticated(false);
          setAuthChecked(true);
        }
        setIsLoadingPublicSettings(false);
      } catch (appError) {
        console.error('App state check failed:', appError);

        if (appError.status === 403 && appError.data?.extra_data?.reason) {
          const reason = appError.data.extra_data.reason;
          if (reason === 'auth_required') {
            setAuthError({ type: 'auth_required', message: 'Authentication required' });
          } else if (reason === 'user_not_registered') {
            setAuthError({ type: 'user_not_registered', message: 'User not registered for this app' });
          } else {
            setAuthError({ type: reason, message: appError.message });
          }
        } else {
          setAuthError({
            type: 'unknown',
            message: appError.message || 'Failed to load app'
          });
        }
        setIsLoadingPublicSettings(false);
        setIsLoadingAuth(false);
        setAuthChecked(true);
      }
    } catch (error) {
      console.error('Unexpected error:', error);
      setAuthError({
        type: 'unknown',
        message: error.message || 'An unexpected error occurred'
      });
      setIsLoadingPublicSettings(false);
      setIsLoadingAuth(false);
      setAuthChecked(true);
    }
  }, [checkUserAuth]);

  useEffect(() => {
    checkAppState();
  }, [checkAppState]);

  useEffect(() => {
    if (!isHttpBackendMode || typeof window === 'undefined') return undefined;
    const onContextChange = () => { void checkUserAuth({ background: bootstrapComplete.current }); };
    window.addEventListener('erp-http-context-changed', onContextChange);
    return () => {
      window.removeEventListener('erp-http-context-changed', onContextChange);
      checkVersion.current += 1;
      authVersion.current += 1;
    };
  }, [checkUserAuth]);

  const loginWithPassword = useCallback(async ({ email, password }) => {
    if (!isHttpBackendMode) {
      setLoginError('Login por senha disponível apenas no modo HTTP/supabase_user.');
      return false;
    }
    const attempt = ++loginVersion.current;
    let loginToken = null;
    setLoginBusy(true);
    setLoginError(null);
    try {
      const session = await loginErpHttpSession({
        email,
        password,
        shouldAccept: () => attempt === loginVersion.current,
      });
      if (attempt !== loginVersion.current) return false;
      loginToken = session.accessToken;
      const accepted = await applyHttpSession({
        token: session.accessToken,
        groupId: session.groupId,
        empresaId: session.empresaId,
        actorId: session.actorId,
        email: session.email,
        role: session.role,
        fullName: session.fullName,
        groupName: session.groupName,
        empresas: Array.isArray(session.empresas) ? session.empresas : [],
        expiresAt: session.expiresAt,
        permissoes: session.permissoes || {},
        _serverValidated: true,
      });
      if (attempt !== loginVersion.current || !accepted) return false;
      setAuthChecked(true);
      setIsLoadingAuth(false);
      bootstrapComplete.current = true;
      return true;
    } catch (error) {
      if (attempt !== loginVersion.current) return false;
      // Só limpa se o token persistido ainda for desta tentativa (não apaga login mais novo).
      if (loginToken && readErpHttpSession()?.token === loginToken) clearErpHttpSession();
      setUser(null);
      setIsAuthenticated(false);
      setAuthError({ type: 'auth_required', message: 'Authentication required' });
      setLoginError(error?.message || 'Falha no login');
      return false;
    } finally {
      if (attempt === loginVersion.current) setLoginBusy(false);
    }
  }, [applyHttpSession]);

  const logout = (shouldRedirect = true) => {
    loginVersion.current += 1;
    authVersion.current += 1;
    checkVersion.current += 1;
    setUser(null);
    setIsAuthenticated(false);
    setAuthChecked(true);
    setAuthError({ type: 'auth_required', message: 'Authentication required' });
    setLoginError(null);

    if (isHttpBackendMode) {
      clearErpHttpSession();
      // Recarrega para desmontar layout bloqueado e mostrar o formulário de login.
      if (shouldRedirect && typeof window !== 'undefined') {
        window.location.assign('/');
      }
      return;
    }

    if (shouldRedirect) {
      base44.auth.logout(window.location.href);
    } else {
      base44.auth.logout();
    }
  };

  const navigateToLogin = () => {
    if (isHttpBackendMode) {
      // Formulário de login é renderizado na própria tela de sessão inválida.
      setAuthError({ type: 'auth_required', message: 'Authentication required' });
      return true;
    }
    base44.auth.redirectToLogin(window.location.href);
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated,
      isLoadingAuth,
      isLoadingPublicSettings,
      authChecked,
      authError,
      appPublicSettings,
      loginBusy,
      loginError,
      loginWithPassword,
      supportsPasswordLogin: isHttpBackendMode,
      logout,
      navigateToLogin,
      checkAppState,
      checkUserAuth,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
