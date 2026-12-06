'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { onValue, ref } from 'firebase/database';
import { auth, db } from '@/lib/firebase';
import { HostelGroup, HostelUser, SoloPoolEntry, SystemConfig } from '@/types/hostel';

interface AuthAndPhaseContextValue {
  firebaseUser: User | null;
  profile: HostelUser | null;
  group: HostelGroup | null;
  soloEntry: SoloPoolEntry | null;
  systemConfig: SystemConfig;
  loading: boolean;
  isLeader: boolean;
  logout: () => Promise<void>;
}

const defaultConfig: SystemConfig = {
  currentPhase: 'PHASE_1',
  phase1Open: true,
  phase2Open: false,
  phaseTitle: 'Phase 1: Group Formation',
  phaseEndTime: Date.now() + 86_400_000,
  holdDurationSeconds: 180,
};

const AuthAndPhaseContext = createContext<AuthAndPhaseContextValue>({
  firebaseUser: null,
  profile: null,
  group: null,
  soloEntry: null,
  systemConfig: defaultConfig,
  loading: true,
  isLeader: false,
  logout: async () => {},
});

export const AuthAndPhaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<HostelUser | null>(null);
  const [group, setGroup] = useState<HostelGroup | null>(null);
  const [soloEntry, setSoloEntry] = useState<SoloPoolEntry | null>(null);
  const [systemConfig, setSystemConfig] = useState<SystemConfig>(defaultConfig);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubConfig = onValue(ref(db, 'systemConfig'), (snap) => {
      if (snap.exists()) {
        setSystemConfig(snap.val());
      }
    });

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setGroup(null);
        setSoloEntry(null);
        setLoading(false);
        return;
      }

      onValue(ref(db, `users/${user.uid}`), (snap) => {
        if (snap.exists()) {
          setProfile({ uid: user.uid, ...snap.val() });
        }
        setLoading(false);
      });

      onValue(ref(db, `soloPool/${user.uid}`), (snap) => {
        setSoloEntry(snap.exists() ? snap.val() : null);
      });
    });

    return () => {
      unsubConfig();
      unsubAuth();
    };
  }, []);

  useEffect(() => {
    if (!profile?.groupId) {
      setGroup(null);
      return;
    }
    const unsubGroup = onValue(ref(db, `groups/${profile.groupId}`), (snap) => {
      if (snap.exists()) {
        setGroup({ id: profile.groupId!, ...snap.val() });
      } else {
        setGroup(null);
      }
    });
    return () => unsubGroup();
  }, [profile?.groupId]);

  const isLeader = Boolean(profile && group && group.leaderUid === profile.uid);

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthAndPhaseContext.Provider
      value={{
        firebaseUser,
        profile,
        group,
        soloEntry,
        systemConfig,
        loading,
        isLeader,
        logout,
      }}
    >
      {children}
    </AuthAndPhaseContext.Provider>
  );
};

export const useAuthAndPhase = () => useContext(AuthAndPhaseContext);
