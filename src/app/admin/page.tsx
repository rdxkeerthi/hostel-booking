'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthAndPhase } from '@/context/AuthAndPhaseContext';
import { PhaseController } from '@/components/admin/PhaseController';
import { RoomBuilder } from '@/components/admin/RoomBuilder';
import { GroupManager } from '@/components/admin/GroupManager';
import { OccupancyTable } from '@/components/admin/OccupancyTable';

export default function AdminPage() {
  const { profile, loading } = useAuthAndPhase();
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!profile || profile.role !== 'ADMIN')) {
      router.replace('/admin/login');
    }
  }, [loading, profile, router]);

  if (loading || !profile || profile.role !== 'ADMIN') {
    return <div className="py-16 text-center font-bold">Checking admin permissions...</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900">Admin Control Panel</h1>
      <PhaseController />
      <RoomBuilder />
      <GroupManager />
      <OccupancyTable />
    </div>
  );
}
