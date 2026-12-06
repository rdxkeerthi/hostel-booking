'use client';

import React from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { RoomBuilder } from '@/components/admin/RoomBuilder';

export default function AdminRoomsPage() {
  return (
    <AdminShell
      title="Hostel Floors & Door Builder"
      subtitle="Create Boys & Girls hostel floors and bulk-generate room door numbers."
    >
      <RoomBuilder />
    </AdminShell>
  );
}
