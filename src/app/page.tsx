'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signInWithPopup, signOut } from 'firebase/auth';
import { get, ref, set } from 'firebase/database';
import { auth, db, googleProvider } from '@/lib/firebase';
import { useAuthAndPhase } from '@/context/AuthAndPhaseContext';
import { Gender } from '@/types/hostel';
import { Building2, ShieldCheck } from 'lucide-react';

export default function HomePage() {
  const { firebaseUser, profile, loading } = useAuthAndPhase();
  const router = useRouter();

  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [name, setName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [year, setYear] = useState<number>(1);
  const [department, setDepartment] = useState('CSE');
  const [mobileNumber, setMobileNumber] = useState('');
  const [gender, setGender] = useState<Gender>('MALE');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (firebaseUser && profile) {
      router.replace(profile.role === 'ADMIN' ? '/admin' : '/dashboard');
    } else if (firebaseUser && !profile) {
      setName(firebaseUser.displayName || '');
      setNeedsOnboarding(true);
    } else {
      setNeedsOnboarding(false);
    }
  }, [loading, firebaseUser, profile, router]);

  const handleGoogleStudentLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const userSnap = await get(ref(db, `users/${cred.user.uid}`));
      if (!userSnap.exists()) {
        setName(cred.user.displayName || '');
        setNeedsOnboarding(true);
      }
    } catch (err: any) {
      setError(err.message || 'Google Sign-In failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteStudentOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (!/^\d{10}$/.test(mobileNumber.trim())) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await set(ref(db, `users/${firebaseUser.uid}`), {
        name: name.trim() || firebaseUser.displayName || 'Student',
        email: (firebaseUser.email || '').toLowerCase(),
        rollNumber: rollNumber.trim().toUpperCase(),
        year,
        department: department.trim().toUpperCase(),
        mobileNumber: mobileNumber.trim(),
        gender,
        role: 'STUDENT',
        groupId: null,
        allocatedRoomId: null,
        allocatedDoorNumber: null,
      });
      setNeedsOnboarding(false);
    } catch (err: any) {
      setError(err.message || 'Could not save student profile.');
    } finally {
      setSubmitting(false);
    }
  };

  if (needsOnboarding && firebaseUser) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <form onSubmit={handleCompleteStudentOnboarding} className="bg-white rounded-2xl border p-7 max-w-lg w-full shadow-lg space-y-4">
          <div>
            <h1 className="text-xl font-extrabold">Complete Student Registration</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Signed in via Google as <strong>{firebaseUser.email}</strong>
            </p>
          </div>

          {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold">{error}</div>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">1. Full Name *</label>
              <input
                className="w-full border rounded-xl px-3 py-2 text-sm"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">2. Register Number *</label>
              <input
                className="w-full border rounded-xl px-3 py-2 text-sm font-mono uppercase"
                placeholder="e.g. 2026CS101"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">3. Year *</label>
              <select
                className="w-full border rounded-xl px-3 py-2 text-sm"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
              >
                <option value={1}>1st Year</option>
                <option value={2}>2nd Year</option>
                <option value={3}>3rd Year</option>
                <option value={4}>4th Year</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">4. Department *</label>
              <input
                className="w-full border rounded-xl px-3 py-2 text-sm uppercase"
                placeholder="e.g. CSE, ECE, IT"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">5. Mobile Number *</label>
              <input
                className="w-full border rounded-xl px-3 py-2 text-sm font-mono"
                placeholder="10-digit mobile"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">6. Gender (Hostel Wing) *</label>
              <select
                className="w-full border rounded-xl px-3 py-2 text-sm"
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
              >
                <option value="MALE">Male (Boys Hostel)</option>
                <option value="FEMALE">Female (Girls Hostel)</option>
              </select>
            </div>
          </div>

          <button disabled={submitting} className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm">
            {submitting ? 'Saving Profile...' : 'Complete Registration'}
          </button>
          <button type="button" onClick={() => signOut(auth)} className="w-full text-xs text-slate-500 font-semibold">
            Cancel &amp; Sign Out
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center">
      <div className="bg-white rounded-2xl border p-7 max-w-md w-full shadow-lg space-y-5">
        <div className="flex items-center gap-2.5">
          <Building2 className="h-7 w-7 text-indigo-600" />
          <div>
            <h1 className="text-xl font-extrabold">SEC Hostel Student Portal</h1>
            <p className="text-xs text-slate-500">Sign in with your Google Account</p>
          </div>
        </div>

        {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold">{error}</div>}

        <button
          type="button"
          disabled={submitting}
          onClick={handleGoogleStudentLogin}
          className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24">
            <path fill="currentColor" d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z" />
          </svg>
          {submitting ? 'Signing in...' : 'Sign in with Google'}
        </button>

        <div className="pt-3 border-t text-center">
          <Link href="/admin/login" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-indigo-600">
            <ShieldCheck className="h-3.5 w-3.5" /> Admin Login →
          </Link>
        </div>
      </div>
    </div>
  );
}
