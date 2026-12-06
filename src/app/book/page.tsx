'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthAndPhase } from '@/context/AuthAndPhaseContext';
import { FloorMapSelector } from '@/components/FloorMapSelector';
import { AllotmentPass } from '@/components/AllotmentPass';
import { AlertCircle } from 'lucide-react';

export default function BookPage() {
  const { profile, group, soloEntry, systemConfig, loading } = useAuthAndPhase();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !profile) router.replace('/');
  }, [loading, profile, router]);

  if (loading || !profile) return <div className="py-16 text-center font-bold">Loading live booking arena...</div>;

  if (profile.allocatedDoorNumber || group?.status === 'BOOKED') {
    return <AllotmentPass />;
  }

  const p2Open = systemConfig.phase2Open ?? systemConfig.currentPhase === 'PHASE_2';

  if (!p2Open) {
    return (
      <div className="bg-white rounded-2xl border p-10 text-center space-y-3 max-w-lg mx-auto">
        <AlertCircle className="h-10 w-10 text-amber-500 mx-auto" />
        <h2 className="text-lg font-bold">Phase 2 Live Booking is Currently OFF</h2>
        <p className="text-sm text-slate-500">Please wait until the Admin turns Phase 2 ON.</p>
        <Link href="/dashboard" className="inline-block px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  if (!group && !soloEntry) {
    return (
      <div className="bg-white rounded-2xl border p-10 text-center space-y-3 max-w-lg mx-auto">
        <AlertCircle className="h-10 w-10 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold">Create a Group or Select &quot;No Group For Me&quot; First</h2>
        <p className="text-sm text-slate-500">
          Go to your dashboard to either form/join a group or click &quot;No Group For Me&quot;.
        </p>
        <Link href="/dashboard" className="inline-block px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold">
          Go to Dashboard
        </Link>
      </div>
    );
  }

  // Both complete groups, incomplete (FORMING) groups, and soloEntry students can enter Phase 2!
  return <FloorMapSelector />;
}
