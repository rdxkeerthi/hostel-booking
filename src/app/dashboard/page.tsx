'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthAndPhase } from '@/context/AuthAndPhaseContext';
import { StudentProfileCard } from '@/components/StudentProfileCard';
import { Phase1Lobby } from '@/components/Phase1Lobby';
import { AllotmentPass } from '@/components/AllotmentPass';

export default function DashboardPage() {
  const { profile, loading } = useAuthAndPhase();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !profile) router.replace('/');
    if (!loading && profile?.role === 'ADMIN') router.replace('/admin');
  }, [loading, profile, router]);

  if (loading || !profile) return <div className="py-16 text-center font-bold">Loading dashboard...</div>;

  return (
    <div className="space-y-6">
      <StudentProfileCard />
      {profile.allocatedDoorNumber ? <AllotmentPass /> : <Phase1Lobby />}
    </div>
  );
}
