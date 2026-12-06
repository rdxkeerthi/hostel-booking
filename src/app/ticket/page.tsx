'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthAndPhase } from '@/context/AuthAndPhaseContext';
import { AllotmentPass } from '@/components/AllotmentPass';

export default function TicketPage() {
  const { profile, loading } = useAuthAndPhase();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !profile) router.replace('/');
  }, [loading, profile, router]);

  if (loading || !profile) return <div className="py-16 text-center font-bold">Loading allotment ticket...</div>;

  if (!profile.allocatedDoorNumber) {
    return (
      <div className="bg-white rounded-2xl border p-10 text-center space-y-3 max-w-md mx-auto">
        <h2 className="text-lg font-bold">No Room Allocated Yet</h2>
        <Link href="/dashboard" className="inline-block px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold">
          Go to Dashboard
        </Link>
      </div>
    );
  }

  return <AllotmentPass />;
}
