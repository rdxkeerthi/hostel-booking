'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { get, ref, set } from 'firebase/database';
import { auth, db } from '@/lib/firebase';
import { useAuthAndPhase } from '@/context/AuthAndPhaseContext';
import { ShieldCheck } from 'lucide-react';

export default function AdminLoginPage() {
  const { profile, loading } = useAuthAndPhase();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && profile?.role === 'ADMIN') {
      router.replace('/admin');
    }
  }, [loading, profile, router]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const userRef = ref(db, `users/${cred.user.uid}`);
      const userSnap = await get(userRef);

      // Any account pre-created in Firebase Auth (Email/Password) is an Admin
      if (!userSnap.exists() || userSnap.val().role !== 'ADMIN') {
        await set(userRef, {
          name: cred.user.displayName || 'Hostel Admin',
          email: (cred.user.email || email).toLowerCase(),
          rollNumber: 'ADMIN',
          year: 0,
          department: 'ADMINISTRATION',
          mobileNumber: '',
          gender: 'MALE',
          role: 'ADMIN',
          groupId: null,
          allocatedRoomId: null,
          allocatedDoorNumber: null,
        });
      }

      router.replace('/admin');
    } catch (err: any) {
      setError(err.message || 'Invalid admin email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center">
      <form onSubmit={handleAdminLogin} className="bg-white rounded-2xl border p-7 max-w-md w-full shadow-lg space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-amber-100 text-amber-700">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold">Admin Portal Login</h1>
            <p className="text-xs text-slate-500">Sign in with your Admin Email &amp; Password</p>
          </div>
        </div>

        {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold">{error}</div>}

        <input
          className="w-full border rounded-xl px-3.5 py-2.5 text-sm"
          type="email"
          placeholder="Admin Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          className="w-full border rounded-xl px-3.5 py-2.5 text-sm"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm disabled:opacity-50"
        >
          {submitting ? 'Signing in...' : 'Sign In as Admin'}
        </button>

        <div className="text-center pt-2 border-t">
          <Link href="/" className="text-xs font-semibold text-indigo-600 hover:underline">
            ← Back to Student Google Sign-In
          </Link>
        </div>
      </form>
    </div>
  );
}
