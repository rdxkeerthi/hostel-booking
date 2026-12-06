'use client';

import React from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { GroupManager } from '@/components/admin/GroupManager';

export default function AdminGroupsPage() {
  return (
    <AdminShell
      title="Groups & Student Allocation"
      subtitle="View all student groups, add solo students into groups, or remove members."
    >
      <GroupManager />
    </AdminShell>
  );
}
