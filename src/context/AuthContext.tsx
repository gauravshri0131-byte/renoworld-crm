import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import { COLLECTIONS } from '../lib/firestoreSync';
import { UserProfile, UserRole } from '../types';
import { ROLE_PERMISSIONS } from '../utils/rbac';

const PREVIEW_ROLE_KEY = 'renoworld_crm_auth_role_v1';
const OWNER_BOOTSTRAP_EMAIL = 'gauravshri0131@gmail.com';

export interface TeamMemberRecord {
  uid: string;
  name: string;
  displayName?: string;
  email: string;
  role: UserRole;
  roleTitle: string;
  avatarText: string;
  provider?: string;
  photoURL?: string;
  isActive?: boolean;
  lastLoginAt?: string;
}

interface AuthContextType {
  firebaseUser: User | null;
  authLoading: boolean;
  isAuthenticated: boolean;
  userProfile: UserProfile;
  assignedRole: UserRole;
  activeRole: UserRole;
  teamMembers: TeamMemberRecord[];
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (
    email: string,
    password: string,
    fullName?: string,
    requestedRole?: Exclude<UserRole, 'SUPER_ADMIN'>
  ) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  switchPreviewRole: (role: UserRole) => void;
  updateTeamMemberRole: (uid: string, role: UserRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function getAvatarLetters(name?: string | null, email?: string | null): string {
  const source = (name || '').trim();
  if (source && source.toLowerCase() !== 'renoworld enterprises') {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase().slice(0, 4);
    }
    return source.slice(0, 3).toUpperCase();
  }
  if (email) {
    return email.slice(0, 2).toUpperCase();
  }
  return 'REN';
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [assignedRole, setAssignedRole] = useState<UserRole>('SUPER_ADMIN');
  const [previewRole, setPreviewRole] = useState<UserRole | null>(() => {
    try {
      const saved = localStorage.getItem(PREVIEW_ROLE_KEY) as UserRole | null;
      if (saved && ROLE_PERMISSIONS[saved]) return saved;
    } catch {
      // ignore
    }
    return null;
  });
  const [teamMembers, setTeamMembers] = useState<TeamMemberRecord[]>([]);

  // Subscribe to Firebase Auth state persistence
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);

      if (!fbUser) {
        setAssignedRole('OPS_MANAGER');
        setTeamMembers([]);
        setAuthLoading(false);
        return;
      }

      try {
        await ensureUserProfileDoc(fbUser);
      } catch (err) {
        console.error('Failed to sync Firebase user profile:', err);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Live team roster & current user role listener
  useEffect(() => {
    if (!firebaseUser) return;

    const usersRef = collection(db, COLLECTIONS.USERS);
    const unsubUsers = onSnapshot(
      usersRef,
      (snapshot) => {
        const list: TeamMemberRecord[] = snapshot.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          const role = (data.role as UserRole) || 'OPS_MANAGER';
          const validRole: UserRole = ROLE_PERMISSIONS[role] ? role : 'OPS_MANAGER';
          return {
            uid: d.id,
            name: (data.name as string) || (data.displayName as string) || 'Renoworld Enterprises',
            displayName: data.displayName as string | undefined,
            email: (data.email as string) || '',
            role: validRole,
            roleTitle: ROLE_PERMISSIONS[validRole].title,
            avatarText: (data.avatarText as string) || getAvatarLetters(data.name as string, data.email as string),
            provider: data.provider as string | undefined,
            photoURL: data.photoURL as string | undefined,
            isActive: data.isActive !== false,
            lastLoginAt: data.lastLoginAt as string | undefined,
          };
        });
        setTeamMembers(list);

        const me = list.find((m) => m.uid === firebaseUser.uid);
        if (me) {
          setAssignedRole(me.role);
        }
      },
      (err) => {
        console.warn('crm_users snapshot warning:', err);
      }
    );

    return () => unsubUsers();
  }, [firebaseUser]);

  async function ensureUserProfileDoc(
    fbUser: User,
    requestedName?: string,
    requestedRole?: Exclude<UserRole, 'SUPER_ADMIN'>
  ) {
    const userRef = doc(db, COLLECTIONS.USERS, fbUser.uid);
    const existingSnap = await getDoc(userRef);
    const nowIso = new Date().toISOString();
    const providerId = fbUser.providerData[0]?.providerId || 'password';

    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as Record<string, unknown>;
      const existingRole = (existingData.role as UserRole) || 'OPS_MANAGER';
      const validExistingRole = ROLE_PERMISSIONS[existingRole] ? existingRole : 'OPS_MANAGER';
      setAssignedRole(validExistingRole);

      const updatePayload: Record<string, unknown> = {
        lastLoginAt: nowIso,
        updatedAt: nowIso,
        provider: providerId.slice(0, 40),
      };
      if (fbUser.email) updatePayload.email = fbUser.email.slice(0, 254);
      if (fbUser.photoURL) updatePayload.photoURL = fbUser.photoURL.slice(0, 1024);

      await updateDoc(userRef, updatePayload);
      return;
    }

    // Determine initial role cleanly on first login
    let initialRole: UserRole = requestedRole || 'OPS_MANAGER';
    const isBootstrapOwner =
      (fbUser.email || '').trim().toLowerCase() === OWNER_BOOTSTRAP_EMAIL;

    if (isBootstrapOwner) {
      initialRole = 'SUPER_ADMIN';
    } else {
      try {
        const allUsers = await getDocs(collection(db, COLLECTIONS.USERS));
        const hasAdmin = allUsers.docs.some((d) => d.data()?.role === 'SUPER_ADMIN');
        if (!hasAdmin) {
          initialRole = 'SUPER_ADMIN';
        }
      } catch {
        // Fallback safely
      }
    }

    const displayName =
      (requestedName || fbUser.displayName || '').trim().slice(0, 120) ||
      'Renoworld Enterprises';

    const profilePayload: Record<string, unknown> = {
      uid: fbUser.uid,
      id: fbUser.uid,
      name: displayName,
      displayName,
      email: (fbUser.email || '').slice(0, 254),
      role: initialRole,
      roleTitle: ROLE_PERMISSIONS[initialRole].title.slice(0, 100),
      avatarText: getAvatarLetters(displayName, fbUser.email).slice(0, 16),
      provider: providerId.slice(0, 40),
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso,
      lastLoginAt: nowIso,
    };
    if (fbUser.photoURL) {
      profilePayload.photoURL = fbUser.photoURL.slice(0, 1024);
    }

    await setDoc(userRef, profilePayload);
    setAssignedRole(initialRole);
  }

  const signInWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const signUpWithEmail = async (
    email: string,
    password: string,
    fullName?: string,
    requestedRole: Exclude<UserRole, 'SUPER_ADMIN'> = 'OPS_MANAGER'
  ) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const cleanName = fullName?.trim() || 'Renoworld Enterprises';
    if (cred.user) {
      try {
        await updateProfile(cred.user, { displayName: cleanName });
      } catch {
        // optional
      }
      await ensureUserProfileDoc(cred.user, cleanName, requestedRole);
    }
  };

  const signInWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    if (cred.user) {
      await ensureUserProfileDoc(cred.user);
    }
  };

  const sendResetEmail = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const logout = async () => {
    await signOut(auth);
    try {
      localStorage.removeItem(PREVIEW_ROLE_KEY);
    } catch {
      // ignore
    }
    setPreviewRole(null);
  };

  // Super Admin can preview lower roles; non-admins stay strictly scoped to their Firebase-assigned role
  const activeRole: UserRole =
    assignedRole === 'SUPER_ADMIN' && previewRole && ROLE_PERMISSIONS[previewRole]
      ? previewRole
      : assignedRole;

  const switchPreviewRole = (newRole: UserRole) => {
    if (assignedRole !== 'SUPER_ADMIN') {
      return;
    }
    setPreviewRole(newRole);
    try {
      localStorage.setItem(PREVIEW_ROLE_KEY, newRole);
    } catch {
      // ignore
    }
  };

  const updateTeamMemberRole = async (uid: string, role: UserRole) => {
    await updateDoc(doc(db, COLLECTIONS.USERS, uid), {
      role,
      roleTitle: ROLE_PERMISSIONS[role].title.slice(0, 100),
      updatedAt: new Date().toISOString(),
    });
  };

  const userProfile: UserProfile = useMemo(() => {
    const myDoc = firebaseUser
      ? teamMembers.find((m) => m.uid === firebaseUser.uid)
      : undefined;
    const roleInfo = ROLE_PERMISSIONS[activeRole] || ROLE_PERMISSIONS.OPS_MANAGER;
    const name =
      myDoc?.name ||
      firebaseUser?.displayName ||
      'Renoworld Enterprises';
    const email = myDoc?.email || firebaseUser?.email || '';
    return {
      id: firebaseUser?.uid || 'ANON',
      name,
      email,
      role: activeRole,
      roleTitle: roleInfo.title,
      avatarText: getAvatarLetters(name, email),
    };
  }, [firebaseUser, teamMembers, activeRole]);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        authLoading,
        isAuthenticated: Boolean(firebaseUser),
        userProfile,
        assignedRole,
        activeRole,
        teamMembers,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        sendResetEmail,
        logout,
        switchPreviewRole,
        updateTeamMemberRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
