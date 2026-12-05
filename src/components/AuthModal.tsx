import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  LogIn,
  UserPlus,
  Mail,
  User as UserIcon,
  LogOut,
  Phone,
  MapPin,
  FileText,
  Building2,
  Edit3,
  Store,
  Navigation,
  PackageCheck,
  Check,
  ShieldCheck,
  RefreshCw,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react';
import { EmailNotificationPreferences, Order } from '../types';
import { useFirebase } from './FirebaseProvider';
import {
  checkUserIsAdmin,
  extractFirebaseErrorCode,
  formatGoogleAuthError,
  PRIMARY_ADMIN_EMAIL,
} from '../firebase';

export interface AuthUser {
  name: string;
  phone: string;
  documentId: string;
  address: string;
  addressReference?: string;
  city: string;
  province: string;
  postalCode: string;
  email: string;
  accountType: 'cliente' | 'mayorista';
  businessName?: string;
  emailNotifications?: EmailNotificationPreferences;
}

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'login' | 'register';
  onClose: () => void;
  currentUser: AuthUser | null;
  defaultPostalCode: string;
  orders?: Order[];
  onOpenAdmin?: () => void;
  onLogin: (
    user: AuthUser,
    options?: { skipCloudOverwrite?: boolean; isVerifiedAdmin?: boolean }
  ) => void;
  onUpdateProfile?: (user: AuthUser, toastMessage?: string) => void;
  onLogout: () => void;
}

const PROVINCIAS_ARGENTINA = [
  'Córdoba',
  'Buenos Aires',
  'Ciudad Autónoma de Buenos Aires',
  'Santa Fe',
  'Mendoza',
  'Tucumán',
  'Salta',
  'Entre Ríos',
  'Misiones',
  'Chaco',
  'Corrientes',
  'Santiago del Estero',
  'San Juan',
  'Jujuy',
  'Río Negro',
  'Neuquén',
  'Formosa',
  'Chubut',
  'San Luis',
  'Catamarca',
  'La Rioja',
  'La Pampa',
  'Santa Cruz',
  'Tierra del Fuego',
];

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode,
  onClose,
  currentUser,
  defaultPostalCode,
  orders = [],
  onOpenAdmin,
  onLogin,
  onUpdateProfile,
  onLogout,
}) => {
  const {
    signInWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    sendPasswordReset,
    isAuthActionPending,
    isCloudAdmin,
    userRole,
    redirectAuthEvent,
    clearRedirectAuthEvent,
  } = useFirebase();
  const wasOpenRef = useRef(false);
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [isEditing, setIsEditing] = useState(false);
  const [isEditingContact, setIsEditingContact] = useState(false);
  const [contactError, setContactError] = useState('');
  const [contactSavedMessage, setContactSavedMessage] = useState('');

  // Complete profile / manual registration fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [address, setAddress] = useState('');
  const [addressReference, setAddressReference] = useState('');
  const [city, setCity] = useState('');
  const [province, setProvince] = useState('Córdoba');
  const [postalCode, setPostalCode] = useState(defaultPostalCode || '5000');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [accountType, setAccountType] = useState<'cliente' | 'mayorista'>('cliente');
  const [businessName, setBusinessName] = useState('');

  // Manual email/password login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [resetFeedback, setResetFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;

    if (!isOpen) return;

    if (justOpened) {
      setMode(initialMode);
      setIsEditing(false);
      setIsEditingContact(false);
      setError('');
      setContactError('');
      setContactSavedMessage('');
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setShowConfirmPassword(false);
      setLoginPassword('');
      setShowLoginPassword(false);
      setResetFeedback('');
      if (!currentUser) {
        setName('');
        setPhone('');
        setDocumentId('');
        setAddress('');
        setAddressReference('');
        setCity('');
        setProvince('Córdoba');
        setPostalCode(defaultPostalCode || '5000');
        setEmail('');
        setAccountType('cliente');
        setBusinessName('');
        setLoginEmail('');
      }
    }

    if (currentUser) {
      setName(currentUser.name);
      setPhone(currentUser.phone);
      setDocumentId(currentUser.documentId);
      setAddress(currentUser.address);
      setAddressReference(currentUser.addressReference || '');
      setCity(currentUser.city);
      setProvince(currentUser.province || 'Córdoba');
      setPostalCode(currentUser.postalCode || defaultPostalCode || '5000');
      setEmail(currentUser.email);
      setAccountType(currentUser.accountType);
      setBusinessName(currentUser.businessName || '');
    } else if (justOpened) {
      setPostalCode(defaultPostalCode || '5000');
    }
  }, [isOpen, initialMode, currentUser, defaultPostalCode]);

  useEffect(() => {
    if (!isOpen || !redirectAuthEvent?.errorMessage) return;
    setError(redirectAuthEvent.errorMessage);
    clearRedirectAuthEvent();
  }, [isOpen, redirectAuthEvent, clearRedirectAuthEvent]);

  if (!isOpen) return null;

  const mapFirebaseAuthError = (err: unknown, attemptedEmail?: string): string => {
    const code = extractFirebaseErrorCode(err);
    const msg = err instanceof Error ? err.message : String(err);
    const isAdminAttempt =
      Boolean(attemptedEmail) &&
      attemptedEmail!.trim().toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase();

    if (
      code === 'auth/email-already-in-use' ||
      msg.includes('email-already-in-use')
    ) {
      return isAdminAttempt
        ? 'Esta cuenta de administrador ya existe con Google. Iniciá sesión con el botón "Iniciar sesión con Google".'
        : 'Ya existe una cuenta registrada con este correo electrónico. Probá iniciando sesión.';
    }
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found' ||
      msg.includes('invalid-credential') ||
      msg.includes('wrong-password') ||
      msg.includes('user-not-found')
    ) {
      return isAdminAttempt
        ? 'La cuenta de administrador usa acceso directo con Google. Tocá el botón "Iniciar sesión con Google" de arriba para conectarte.'
        : 'El correo o la contraseña son incorrectos.';
    }
    if (code === 'auth/invalid-email' || msg.includes('invalid-email')) {
      return 'Ingresá un correo electrónico válido.';
    }
    if (code === 'auth/weak-password' || msg.includes('weak-password')) {
      return 'La contraseña debe tener al menos 6 caracteres.';
    }
    if (code === 'auth/too-many-requests' || msg.includes('too-many-requests')) {
      return 'Demasiados intentos. Esperá unos minutos e intentá nuevamente.';
    }
    if (
      code === 'auth/operation-not-allowed' ||
      msg.includes('operation-not-allowed')
    ) {
      return isAdminAttempt
        ? 'El acceso por contraseña no está habilitado; ingresá con el botón "Iniciar sesión con Google" de arriba.'
        : 'El método de correo y contraseña debe habilitarse en Firebase Console (Authentication → Sign-in method).';
    }
    if (
      code === 'auth/network-request-failed' ||
      msg.includes('network-request-failed')
    ) {
      return 'Sin conexión a internet. Verificá tu red e intentá nuevamente.';
    }
    if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
      return formatGoogleAuthError(err);
    }
    return code
      ? `No pudimos completar la autenticación (${code}). Intentá nuevamente.`
      : 'No pudimos completar la autenticación. Intentá nuevamente.';
  };

  const handleGoogleSignIn = async () => {
    if (isAuthActionPending) return;
    setError('');
    setResetFeedback('');
    try {
      const result = await signInWithGoogle('customer');
      if (result.redirected || !result.user) {
        return;
      }

      const fbUser = result.user;
      if (!fbUser.emailVerified) {
        setError('Tu cuenta de Google no tiene el correo electrónico verificado.');
        return;
      }
      const verifiedAdmin = await checkUserIsAdmin(fbUser);
      const userProfile: AuthUser = {
        name:
          fbUser.displayName?.trim() ||
          fbUser.email?.split('@')[0] ||
          'Cliente El Pirata CBA',
        phone: '',
        documentId: '',
        address: '',
        addressReference: '',
        city: 'Córdoba',
        province: 'Córdoba',
        postalCode: defaultPostalCode || '5000',
        email: fbUser.email || '',
        accountType: 'cliente',
      };
      onLogin(userProfile, {
        skipCloudOverwrite: true,
        isVerifiedAdmin: verifiedAdmin,
      });
      onClose();
    } catch (err) {
      setError(formatGoogleAuthError(err));
    }
  };

  const handleManualEmailLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAuthActionPending) return;

    const trimmedEmail = loginEmail.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Ingresá un correo electrónico válido.');
      return;
    }
    if (!loginPassword) {
      setError('Ingresá tu contraseña.');
      return;
    }

    setError('');
    setResetFeedback('');
    try {
      const fbUser = await signInWithEmail(trimmedEmail, loginPassword);
      const verifiedAdmin = await checkUserIsAdmin(fbUser);
      const userProfile: AuthUser = {
        name:
          fbUser.displayName?.trim() ||
          trimmedEmail.split('@')[0] ||
          'Cliente El Pirata CBA',
        phone: '',
        documentId: '',
        address: '',
        addressReference: '',
        city: 'Córdoba',
        province: 'Córdoba',
        postalCode: defaultPostalCode || '5000',
        email: fbUser.email || trimmedEmail,
        accountType: 'cliente',
      };
      onLogin(userProfile, {
        skipCloudOverwrite: true,
        isVerifiedAdmin: verifiedAdmin,
      });
      onClose();
    } catch (err) {
      setError(mapFirebaseAuthError(err, trimmedEmail));
    }
  };

  const handlePasswordReset = async () => {
    if (isAuthActionPending) return;
    const trimmedEmail = loginEmail.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Escribí tu correo electrónico arriba para enviarte el enlace de recuperación.');
      setResetFeedback('');
      return;
    }

    setError('');
    setResetFeedback('');
    try {
      await sendPasswordReset(trimmedEmail);
      setResetFeedback(
        `Te enviamos un correo a ${trimmedEmail} para restablecer tu contraseña.`
      );
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    }
  };

  const handleRegisterOrEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAuthActionPending) return;

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const trimmedDoc = documentId.trim();
    const trimmedAddress = address.trim();
    const trimmedRef = addressReference.trim();
    const trimmedCity = city.trim();
    const trimmedCp = postalCode.trim();
    const trimmedEmail = (currentUser?.email || email).trim();
    const trimmedBusiness = businessName.trim();

    if (trimmedName.length < 2) {
      setError('Ingresá tu nombre completo.');
      return;
    }
    if (trimmedPhone.length < 6) {
      setError('Ingresá un número de teléfono o WhatsApp válido.');
      return;
    }
    if (trimmedAddress.length < 4) {
      setError('Ingresá tu dirección completa (calle, altura, piso/depto).');
      return;
    }
    if (!trimmedCp) {
      setError('Ingresá tu código postal.');
      return;
    }
    if (accountType === 'mayorista' && trimmedBusiness.length < 2) {
      setError('Ingresá el nombre de tu comercio o razón social.');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Ingresá un correo electrónico válido.');
      return;
    }

    const isManualNewAccount = !currentUser && mode === 'register';
    if (isManualNewAccount) {
      if (password.length < 6) {
        setError('La contraseña debe tener al menos 6 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Las contraseñas no coinciden.');
        return;
      }
    }

    const userData: AuthUser = {
      name: trimmedName,
      phone: trimmedPhone,
      documentId: trimmedDoc,
      address: trimmedAddress,
      addressReference: trimmedRef,
      city: trimmedCity || 'Córdoba',
      province,
      postalCode: trimmedCp,
      email: trimmedEmail,
      accountType,
      businessName: accountType === 'mayorista' ? trimmedBusiness : undefined,
      emailNotifications: currentUser?.emailNotifications,
    };

    setError('');
    if (isManualNewAccount) {
      try {
        await signUpWithEmail(trimmedEmail, password, trimmedName);
        onLogin(userData, {
          skipCloudOverwrite: false,
          isVerifiedAdmin: false,
        });
        onClose();
      } catch (err) {
        setError(mapFirebaseAuthError(err, trimmedEmail));
      }
      return;
    }

    if (onUpdateProfile) {
      onUpdateProfile(userData);
    } else {
      onLogin(userData);
    }
    setIsEditing(false);
    setContactSavedMessage('Tus datos fueron actualizados y sincronizados en tu cuenta.');
  };

  const handleSaveContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const trimmedAddress = address.trim();
    const trimmedCity = city.trim();
    const trimmedCp = postalCode.trim() || currentUser.postalCode || defaultPostalCode || '5000';

    if (trimmedName.length < 2) {
      setContactError('Ingresá tu nombre completo (mínimo 2 caracteres).');
      return;
    }
    if (trimmedPhone.length < 6) {
      setContactError('Ingresá un número de teléfono o WhatsApp válido.');
      return;
    }
    if (trimmedAddress.length < 4) {
      setContactError('Ingresá tu dirección completa (calle y altura).');
      return;
    }

    const updatedUser: AuthUser = {
      ...currentUser,
      name: trimmedName,
      phone: trimmedPhone,
      address: trimmedAddress,
      city: trimmedCity || currentUser.city,
      postalCode: trimmedCp,
    };

    try {
      localStorage.setItem('pirata_user', JSON.stringify(updatedUser));
    } catch {}

    setContactError('');
    setIsEditingContact(false);
    setContactSavedMessage('Información de contacto guardada y sincronizada.');
    if (onUpdateProfile) {
      onUpdateProfile(updatedUser, 'Información de contacto actualizada');
    } else {
      onLogin(updatedUser);
    }
  };

  const showProfileSummary = Boolean(currentUser && !isEditing);
  const isCompleteRegisterView = Boolean(
    (currentUser && isEditing) || (!currentUser && mode === 'register')
  );
  const isManualNewRegistration = Boolean(!currentUser && mode === 'register');

  return (
    <div className="fixed inset-0 z-60 overflow-y-auto glass-modal-backdrop flex justify-center items-end sm:items-center p-0 sm:p-4 animate-in fade-in">
      <div
        className={`relative glass-modal-shell w-full rounded-t-3xl sm:rounded-2xl overflow-hidden my-0 sm:my-4 max-h-[92dvh] flex flex-col animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200 ${
          isCompleteRegisterView ? 'sm:max-w-2xl' : 'sm:max-w-md'
        }`}
      >
        {/* Header */}
        <div className="glass-modal-header-brand px-5 py-3.5 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-2 font-bold text-sm">
            {showProfileSummary ? (
              <UserIcon className="w-4 h-4 text-white" />
            ) : isCompleteRegisterView ? (
              <UserPlus className="w-4 h-4 text-white" />
            ) : (
              <LogIn className="w-4 h-4 text-white" />
            )}
            <span>
              {showProfileSummary
                ? 'Mi cuenta en El Pirata CBA'
                : isEditing
                ? 'Actualizar mis datos completos'
                : mode === 'register'
                ? 'Crear cuenta en El Pirata CBA'
                : 'Iniciar sesión en El Pirata CBA'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="glass-btn-overlay min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center text-white cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Auth Mode Tabs when signed out */}
        {!currentUser && (
          <div
            role="tablist"
            aria-label="Opciones de acceso"
            className="grid grid-cols-2 glass-modal-header shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setError('');
                setResetFeedback('');
              }}
              className={`min-h-[44px] flex items-center justify-center gap-1.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'border-[#0284C7] text-[#0284C7] dark:text-sky-400 bg-white dark:bg-slate-900'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span>Iniciar sesión</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setError('');
                setResetFeedback('');
              }}
              className={`min-h-[44px] flex items-center justify-center gap-1.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'border-[#EA580C] text-[#EA580C] dark:text-orange-400 bg-white dark:bg-slate-900'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 shrink-0" />
              <span>Crear cuenta</span>
            </button>
          </div>
        )}

        {/* Body */}
        <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4 text-xs overflow-y-auto flex-1">
          {showProfileSummary && currentUser ? (
            <div className="space-y-4">
              <div className="p-4 bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-900/60 rounded-xs space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-[#0284C7] text-white font-bold text-base flex items-center justify-center shrink-0">
                      {currentUser.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-slate-100 text-sm truncate">
                        {currentUser.name}
                      </p>
                      <p className="text-slate-600 dark:text-slate-300 truncate">{currentUser.email}</p>
                      <p className="text-[#EA580C] dark:text-orange-400 font-semibold mt-0.5">
                        {currentUser.accountType === 'mayorista'
                          ? `Comercio / Mayorista${currentUser.businessName ? ` · ${currentUser.businessName}` : ''}`
                          : 'Comprador Particular'}
                      </p>
                    </div>
                  </div>

                  {!isEditingContact && (
                    <button
                      type="button"
                      onClick={() => {
                        setName(currentUser.name);
                        setPhone(currentUser.phone);
                        setAddress(currentUser.address);
                        setCity(currentUser.city);
                        setPostalCode(currentUser.postalCode || defaultPostalCode || '5000');
                        setContactError('');
                        setContactSavedMessage('');
                        setIsEditingContact(true);
                      }}
                      className="glass-btn-surface inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[#0284C7] dark:text-sky-400 text-[11px] font-bold shrink-0 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Editar contacto</span>
                    </button>
                  )}
                </div>

                {contactSavedMessage && !isEditingContact && (
                  <div className="px-3 py-2 rounded-xs bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 font-semibold text-[11px] flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>{contactSavedMessage}</span>
                  </div>
                )}

                {isEditingContact ? (
                  <form
                    onSubmit={handleSaveContactSubmit}
                    className="pt-3 border-t border-sky-200/80 dark:border-sky-900/60 space-y-3"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#0284C7] dark:text-sky-400">
                      Editar información de contacto
                    </p>

                    <div className="space-y-2.5">
                      <div>
                        <label
                          htmlFor="auth-contact-name"
                          className="block text-slate-700 dark:text-slate-300 font-bold mb-1"
                        >
                          Nombre completo *
                        </label>
                        <div className="relative">
                          <UserIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="auth-contact-name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Tu nombre y apellido"
                            required
                            className="w-full pl-8 pr-3 py-2 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xs text-xs font-medium focus:outline-hidden focus:border-[#0EA5E9]"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="auth-contact-phone"
                          className="block text-slate-700 dark:text-slate-300 font-bold mb-1"
                        >
                          Teléfono / WhatsApp *
                        </label>
                        <div className="relative">
                          <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="auth-contact-phone"
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="Ej: +54 9 351 555-1234"
                            required
                            className="w-full pl-8 pr-3 py-2 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xs text-xs font-medium focus:outline-hidden focus:border-[#0EA5E9]"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="auth-contact-address"
                          className="block text-slate-700 dark:text-slate-300 font-bold mb-1"
                        >
                          Dirección *
                        </label>
                        <div className="relative">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="auth-contact-address"
                            type="text"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            placeholder="Ej: Av. Colón 1450, Piso 2 Depto B"
                            required
                            className="w-full pl-8 pr-3 py-2 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xs text-xs font-medium focus:outline-hidden focus:border-[#0EA5E9]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div className="col-span-2">
                          <label
                            htmlFor="auth-contact-city"
                            className="block text-slate-700 dark:text-slate-300 font-bold mb-1"
                          >
                            Ciudad / Barrio
                          </label>
                          <input
                            id="auth-contact-city"
                            type="text"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder="Ej: Córdoba Capital"
                            className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xs text-xs font-medium focus:outline-hidden focus:border-[#0EA5E9]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="auth-contact-cp"
                            className="block text-slate-700 dark:text-slate-300 font-bold mb-1"
                          >
                            CP
                          </label>
                          <input
                            id="auth-contact-cp"
                            type="text"
                            maxLength={8}
                            value={postalCode}
                            onChange={(e) => setPostalCode(e.target.value)}
                            placeholder="5000"
                            className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xs text-xs font-medium tabular-nums focus:outline-hidden focus:border-[#0EA5E9]"
                          />
                        </div>
                      </div>
                    </div>

                    {contactError && (
                      <p className="text-rose-600 dark:text-rose-400 font-semibold text-[11px]">
                        {contactError}
                      </p>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditingContact(false);
                          setContactError('');
                        }}
                        className="glass-btn-surface min-h-[38px] px-3 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="glass-btn-accent min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-white font-bold cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Guardar contacto</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-sky-200/80 dark:border-sky-900/60 text-slate-700 dark:text-slate-300">
                    <div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Teléfono / WhatsApp</span>
                      <span className="font-semibold">
                        {currentUser.phone || 'Sin completar'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block">DNI / CUIT</span>
                      <span className="font-semibold tabular-nums">
                        {currentUser.documentId || 'Sin completar'}
                      </span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Dirección de entrega</span>
                      <span className="font-semibold">
                        {currentUser.address
                          ? `${currentUser.address}${currentUser.city ? ` · ${currentUser.city}` : ''}, ${currentUser.province || 'Córdoba'} (CP ${currentUser.postalCode})`
                          : `Sin dirección cargada (CP ${currentUser.postalCode})`}
                      </span>
                      {currentUser.addressReference && (
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                          Ref: {currentUser.addressReference}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {isCloudAdmin && userRole === 'admin' && onOpenAdmin && (
                <div className="p-3.5 rounded-xs bg-gradient-to-r from-[#0C4A6E] to-[#0284C7] text-white border border-sky-400/40 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <ShieldCheck className="w-4 h-4 text-orange-300 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="font-bold text-xs text-white">
                        Cuenta Administrador Verificada
                      </p>
                      <p className="text-[11px] text-sky-100 leading-snug">
                        Podés gestionar catálogo, pedidos, plantillas de email y datos del comercio.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAdmin();
                    }}
                    className="glass-btn-accent min-h-[38px] px-3.5 py-2 text-white font-bold text-xs rounded-lg whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>Abrir Panel Admin</span>
                  </button>
                </div>
              )}

              {orders.length > 0 && (
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xs space-y-2.5">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100 text-xs">
                    <PackageCheck className="w-4 h-4 text-[#0284C7] dark:text-sky-400" />
                    <span>Mis pedidos recientes ({orders.length})</span>
                  </div>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {orders.slice(0, 5).map((ord) => (
                      <div
                        key={ord.id}
                        className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xs flex items-center justify-between gap-2 text-[11px]"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 dark:text-slate-100 truncate">
                            #{ord.id} · {ord.status}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400 truncate">
                            Seguimiento: {ord.trackingNumber} · {ord.createdAt}
                          </p>
                        </div>
                        <span className="font-extrabold text-[#0284C7] dark:text-sky-400 tabular-nums shrink-0">
                          ${new Intl.NumberFormat('es-AR').format(ord.total)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {error && (
                <p role="alert" className="text-red-600 dark:text-red-400 font-semibold text-xs">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onLogout();
                      onClose();
                    }}
                    className="glass-btn-danger-outline min-h-[42px] flex items-center gap-1.5 px-3.5 py-2 text-red-600 dark:text-red-400 rounded-lg font-semibold cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Cerrar sesión</span>
                  </button>
                  <button
                    type="button"
                    disabled={isAuthActionPending}
                    onClick={() => void handleGoogleSignIn()}
                    className="glass-btn-surface min-h-[42px] flex items-center gap-1.5 px-3 py-2 text-slate-700 dark:text-slate-200 rounded-lg font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Cambiar Google</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="glass-btn-subtle min-h-[42px] flex items-center gap-1.5 px-3.5 py-2 text-[#0284C7] dark:text-sky-400 rounded-lg font-semibold cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Editar datos</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="glass-btn-primary min-h-[42px] px-5 py-2 text-white font-bold rounded-lg cursor-pointer"
                >
                  Seguir comprando
                </button>
              </div>
            </div>
          ) : isCompleteRegisterView ? (
            /* Complete Registration (Manual or Google) / Profile Edit Form */
            <>
              {isManualNewRegistration && (
                <div className="space-y-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="p-3.5 bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/60 rounded-xs space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <p className="text-slate-700 dark:text-slate-200 font-medium leading-snug">
                        Creá tu cuenta al instante con Google o completá tus datos abajo.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('login');
                          setError('');
                        }}
                        className="text-[#0284C7] dark:text-sky-400 hover:underline font-bold whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                      >
                        Ya tengo cuenta
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={isAuthActionPending}
                      onClick={() => void handleGoogleSignIn()}
                      className="glass-btn-surface w-full min-h-[44px] px-4 py-2 text-slate-900 dark:text-slate-100 font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
                    >
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                        />
                      </svg>
                      <span>
                        {isAuthActionPending ? 'Conectando con Google...' : 'Crear cuenta con Google'}
                      </span>
                    </button>
                  </div>

                  <div className="relative flex items-center py-0.5">
                    <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                    <span className="shrink-0 mx-3 text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                      o ingresá tus datos manualmente
                    </span>
                    <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                  </div>
                </div>
              )}

              <form onSubmit={(e) => void handleRegisterOrEditSubmit(e)} className="space-y-4">
                {/* Section 1: Personal Data */}
                <div className="space-y-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#0284C7] dark:text-sky-400 block">
                    Datos personales y de contacto
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        Nombre y apellido completo *
                      </label>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Ej: Lucas Jesús González"
                          required
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xs text-sm focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:border-[#0EA5E9]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        Teléfono / WhatsApp *
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="Ej: +54 9 351 555-1234"
                          required
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xs text-sm focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:border-[#0EA5E9]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        DNI o CUIT / CUIL *
                      </label>
                      <div className="relative">
                        <FileText className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={documentId}
                          onChange={(e) => setDocumentId(e.target.value)}
                          placeholder="Ej: 34.567.890 o 20-34567890-3"
                          required
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xs text-sm focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:border-[#0EA5E9]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 2: Address & Delivery */}
                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#EA580C] dark:text-orange-400 block">
                    Dirección de envío y facturación
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        Calle, altura, piso y departamento *
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Ej: Av. Colón 1450, Piso 2 Depto B"
                          required
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xs text-sm focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:border-[#0EA5E9]"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        Entre calles o indicaciones para el transporte (opcional)
                      </label>
                      <div className="relative">
                        <Navigation className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={addressReference}
                          onChange={(e) => setAddressReference(e.target.value)}
                          placeholder="Ej: Entre Rodríguez Peña y Fragueiro, portón azul"
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xs text-sm focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:border-[#0EA5E9]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        Barrio / Localidad *
                      </label>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="Ej: Alberdi / Córdoba Capital"
                          required
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xs text-sm focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:border-[#0EA5E9]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-2">
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                          Provincia *
                        </label>
                        <select
                          value={province}
                          onChange={(e) => setProvince(e.target.value)}
                          className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xs text-sm focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:border-[#0EA5E9]"
                        >
                          {PROVINCIAS_ARGENTINA.map((prov) => (
                            <option key={prov} value={prov}>
                              {prov}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                          CP *
                        </label>
                        <input
                          type="text"
                          maxLength={8}
                          value={postalCode}
                          onChange={(e) => setPostalCode(e.target.value)}
                          placeholder="5000"
                          required
                          className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xs text-sm focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:border-[#0EA5E9]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 3: Account Type & Credentials */}
                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#0284C7] dark:text-sky-400 block">
                    Perfil de compra y acceso
                  </span>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setAccountType('cliente')}
                      className={`py-2 px-3 rounded-lg font-semibold cursor-pointer ${
                        accountType === 'cliente'
                          ? 'glass-btn-subtle text-[#0284C7] dark:text-sky-300'
                          : 'glass-btn-surface text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Comprador Particular
                    </button>
                    <button
                      type="button"
                      onClick={() => setAccountType('mayorista')}
                      className={`py-2 px-3 rounded-lg font-semibold cursor-pointer ${
                        accountType === 'mayorista'
                          ? 'glass-btn-subtle-orange text-[#EA580C] dark:text-orange-300'
                          : 'glass-btn-surface text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Comercio / Mayorista
                    </button>
                  </div>

                  {accountType === 'mayorista' && (
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        Nombre del comercio / Razón social *
                      </label>
                      <div className="relative">
                        <Store className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={businessName}
                          onChange={(e) => setBusinessName(e.target.value)}
                          placeholder="Ej: Distribuidora Centro S.R.L."
                          required
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xs text-sm focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:border-[#0EA5E9]"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {isManualNewRegistration
                          ? 'Correo electrónico *'
                          : 'Correo electrónico (cuenta vinculada)'}
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          readOnly={!isManualNewRegistration}
                          required={isManualNewRegistration}
                          autoComplete="email"
                          placeholder="tu@correo.com"
                          className={
                            isManualNewRegistration
                              ? 'w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xs text-sm focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:border-[#0EA5E9]'
                              : 'w-full pl-9 pr-3 py-2 bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700 rounded-xs text-sm cursor-not-allowed'
                          }
                        />
                      </div>
                    </div>

                    {isManualNewRegistration && (
                      <>
                        <div>
                          <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                            Contraseña *
                          </label>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type={showPassword ? 'text' : 'password'}
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="Mínimo 6 caracteres"
                              minLength={6}
                              required
                              autoComplete="new-password"
                              className="w-full pl-9 pr-10 py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xs text-sm focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:border-[#0EA5E9]"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((prev) => !prev)}
                              aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                            >
                              {showPassword ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                            Confirmar contraseña *
                          </label>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type={showConfirmPassword ? 'text' : 'password'}
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              placeholder="Repetí tu contraseña"
                              minLength={6}
                              required
                              autoComplete="new-password"
                              className="w-full pl-9 pr-10 py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xs text-sm focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:border-[#0EA5E9]"
                            />
                            <button
                              type="button"
                              onClick={() => setShowConfirmPassword((prev) => !prev)}
                              aria-label={
                                showConfirmPassword ? 'Ocultar contraseña' : 'Ver contraseña'
                              }
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                            >
                              {showConfirmPassword ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {error && (
                  <p role="alert" className="text-red-600 dark:text-red-400 font-semibold text-xs">
                    {error}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (isEditing) {
                        setIsEditing(false);
                      } else {
                        setMode('login');
                        setError('');
                      }
                    }}
                    className="glass-btn-surface min-h-[44px] px-4 py-2.5 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-lg cursor-pointer"
                  >
                    {isEditing ? 'Cancelar' : 'Volver a ingreso'}
                  </button>
                  <button
                    type="submit"
                    disabled={isAuthActionPending}
                    className="glass-btn-accent flex-1 min-h-[48px] py-2.5 disabled:opacity-60 text-white font-bold text-sm rounded-xl cursor-pointer"
                  >
                    {isAuthActionPending
                      ? isManualNewRegistration
                        ? 'Creando cuenta...'
                        : 'Guardando...'
                      : isManualNewRegistration
                      ? 'Crear cuenta'
                      : 'Guardar cambios'}
                  </button>
                </div>
              </form>
            </>
          ) : (
            /* Sign-In View: Google + Manual Email/Password */
            <>
              <div className="space-y-4">
                <div className="p-3.5 bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/60 rounded-xs space-y-2.5">
                  <p className="text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
                    Iniciá sesión con Google o con tu correo y contraseña para sincronizar tu carrito, favoritos y pedidos.
                  </p>

                  <button
                    type="button"
                    disabled={isAuthActionPending}
                    onClick={() => void handleGoogleSignIn()}
                    className="glass-btn-surface w-full min-h-[46px] px-4 py-2.5 text-slate-900 dark:text-slate-100 font-bold text-sm rounded-xl flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                    <span>
                      {isAuthActionPending ? 'Conectando con Google...' : 'Iniciar sesión con Google'}
                    </span>
                  </button>
                </div>

                <div className="relative flex items-center">
                  <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                  <span className="shrink-0 mx-3 text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    o ingresá con mail y contraseña
                  </span>
                  <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                </div>

                <form onSubmit={(e) => void handleManualEmailLoginSubmit(e)} className="space-y-3">
                  <div>
                    <label
                      htmlFor="auth-login-email"
                      className="block text-slate-700 dark:text-slate-300 font-bold mb-1"
                    >
                      Correo electrónico *
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-login-email"
                        type="email"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="tu@correo.com"
                        required
                        autoComplete="email"
                        className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xs text-sm focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:border-[#0EA5E9]"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label
                        htmlFor="auth-login-password"
                        className="block text-slate-700 dark:text-slate-300 font-bold"
                      >
                        Contraseña *
                      </label>
                      <button
                        type="button"
                        disabled={isAuthActionPending}
                        onClick={() => void handlePasswordReset()}
                        className="text-[11px] font-semibold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer disabled:opacity-60"
                      >
                        ¿Olvidaste tu contraseña?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-login-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Tu contraseña"
                        required
                        autoComplete="current-password"
                        className="w-full pl-9 pr-10 py-2.5 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xs text-sm focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden focus:border-[#0EA5E9]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        aria-label={showLoginPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showLoginPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <p role="alert" className="text-red-600 dark:text-red-400 font-semibold text-xs">
                      {error}
                    </p>
                  )}

                  {resetFeedback && (
                    <p
                      role="status"
                      className="text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-xs px-3 py-2 font-semibold text-[11px]"
                    >
                      {resetFeedback}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isAuthActionPending}
                    className="glass-btn-primary w-full min-h-[46px] py-2.5 disabled:opacity-60 text-white font-bold text-sm rounded-xl cursor-pointer flex items-center justify-center gap-2"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{isAuthActionPending ? 'Ingresando...' : 'Iniciar sesión'}</span>
                  </button>
                </form>

                <p className="text-center text-[11px] text-slate-500 dark:text-slate-400">
                  ¿Todavía no tenés cuenta?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError('');
                      setResetFeedback('');
                    }}
                    className="font-bold text-[#EA580C] dark:text-orange-400 hover:underline cursor-pointer"
                  >
                    Creá tu cuenta ahora
                  </button>
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
