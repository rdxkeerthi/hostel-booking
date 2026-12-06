'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthAndPhase } from '@/context/AuthAndPhaseContext';
import { DoorOpen, LayoutDashboard, Layers, ShieldCheck, Users } from 'lucide-react';

interface AdminShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

const navItems = [
  { href: '/admin', label: 'Overview & Phases', icon: LayoutDashboard },
  { href: '/admin/rooms', label: 'Floors & Doors', icon: Layers },
  { href: '/admin/groups', label: 'Groups & Students', icon: Users },
  { href: '/admin/occupancy', label: 'Occupancy & Export', icon: DoorOpen },
];

export const AdminShell: React.FC<AdminShellProps> = ({ title, subtitle, children }) => {
  const { profile, loading } = useAuthAndPhase();
  const pathname = usePathname();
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
    <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 items-start">
      {/* Modern Dark Admin Sidebar */}
      <aside className="bg-slate-950 text-white rounded-2xl p-4 shadow-xl border border-slate-800 lg:sticky lg:top-20 space-y-4">
        <div className="flex items-center gap-2.5 px-2 pb-3 border-b border-slate-800">
          <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-extrabold">Admin Console</div>
            <div className="text-[11px] text-slate-400 truncate max-w-[160px]">{profile.email}</div>
          </div>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/40'
                    : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <section className="space-y-6 min-w-0">
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-lg border border-slate-800">
          <h1 className="text-2xl font-extrabold">{title}</h1>
          <p className="text-xs text-slate-300 mt-1">{subtitle}</p>
        </div>
        {children}
      </section>
    </div>
  );
};
