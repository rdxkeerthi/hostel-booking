'use client';

import React from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { OccupancyTable } from '@/components/admin/OccupancyTable';

export default function AdminOccupancyPage() {
  return (
    <AdminShell
      title="Live Room Occupancy & Export"
      subtitle="Click any room to inspect its allocated students, toggle maintenance, or export CSV."
    >
      <OccupancyTable />
    </AdminShell>
  );
}
