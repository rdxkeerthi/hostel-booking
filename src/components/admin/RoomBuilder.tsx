'use client';

import React, { useEffect, useState } from 'react';
import { onValue, orderByChild, query, ref } from 'firebase/database';
import { db } from '@/lib/firebase';
import { bulkGenerateRoomsAction, createFloorAction } from '@/lib/adminActions';
import { Floor, Gender } from '@/types/hostel';
import { DoorOpen, Layers } from 'lucide-react';

export const RoomBuilder: React.FC = () => {
  const [floors, setFloors] = useState<Floor[]>([]);
  const [hostelGender, setHostelGender] = useState<Gender>('MALE');
  const [floorName, setFloorName] = useState('1st Floor');
  const [floorNumber, setFloorNumber] = useState(1);
  const [wing, setWing] = useState('Boys Block A');

  const [selectedFloorId, setSelectedFloorId] = useState('MALE_floor_1');
  const [startDoor, setStartDoor] = useState(101);
  const [endDoor, setEndDoor] = useState(110);
  const [capacity, setCapacity] = useState<2 | 4 | 8>(4);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    return onValue(query(ref(db, 'floors'), orderByChild('floorNumber')), (snap) => {
      const val = snap.val() || {};
      const list: Floor[] = Object.entries(val)
        .map(([id, d]: [string, any]) => ({ id, ...d }))
        .sort((a, b) => a.floorNumber - b.floorNumber);
      setFloors(list);
      if (list.length > 0 && !list.some((f) => f.id === selectedFloorId)) {
        setSelectedFloorId(list[0].id);
      }
    });
  }, [selectedFloorId]);

  const handleAddFloor = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = await createFloorAction(floorName, floorNumber, wing, hostelGender);
    setSelectedFloorId(id);
    setMsg(`${hostelGender === 'MALE' ? 'Male (Boys)' : 'Female (Girls)'} floor "${floorName}" saved.`);
  };

  const handleBulkGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const floorObj = floors.find((f) => f.id === selectedFloorId);
    const targetGender = floorObj?.hostelGender || hostelGender;
    const count = await bulkGenerateRoomsAction({
      floorId: selectedFloorId,
      hostelGender: targetGender,
      startDoor,
      endDoor,
      capacity,
    });
    setMsg(`Generated ${count} ${targetGender} Hostel rooms (Doors ${startDoor}–${endDoor}) on ${selectedFloorId}.`);
  };

  return (
    <div className="bg-white rounded-2xl border p-6 shadow-sm space-y-6">
      <h2 className="text-lg font-bold flex items-center gap-2">
        <Layers className="h-5 w-5 text-indigo-600" /> Male &amp; Female Hostel Floor &amp; Door Generator
      </h2>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">{msg}</div>}

      <form onSubmit={handleAddFloor} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end border-b pb-5">
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">Hostel Type</label>
          <select
            className="w-full border rounded-xl px-3 py-2 text-sm"
            value={hostelGender}
            onChange={(e) => {
              const g = e.target.value as Gender;
              setHostelGender(g);
              setWing(g === 'MALE' ? 'Boys Block A' : 'Girls Block A');
            }}
          >
            <option value="MALE">Male (Boys Hostel)</option>
            <option value="FEMALE">Female (Girls Hostel)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">Floor Name</label>
          <input className="w-full border rounded-xl px-3 py-2 text-sm" value={floorName} onChange={(e) => setFloorName(e.target.value)} required />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">Floor Number</label>
          <input className="w-full border rounded-xl px-3 py-2 text-sm" type="number" value={floorNumber} onChange={(e) => setFloorNumber(Number(e.target.value))} required />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">Wing</label>
          <input className="w-full border rounded-xl px-3 py-2 text-sm" value={wing} onChange={(e) => setWing(e.target.value)} required />
        </div>
        <button className="py-2 px-4 rounded-xl bg-slate-900 text-white text-xs font-bold">Add / Update Floor</button>
      </form>

      <form onSubmit={handleBulkGenerate} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">Target Floor</label>
          <select className="w-full border rounded-xl px-3 py-2 text-sm" value={selectedFloorId} onChange={(e) => setSelectedFloorId(e.target.value)}>
            {floors.map((f) => (
              <option key={f.id} value={f.id}>
                [{f.hostelGender === 'FEMALE' ? 'GIRLS' : 'BOYS'}] {f.name} ({f.wing})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">Start Door #</label>
          <input className="w-full border rounded-xl px-3 py-2 text-sm font-mono" type="number" value={startDoor} onChange={(e) => setStartDoor(Number(e.target.value))} />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">End Door #</label>
          <input className="w-full border rounded-xl px-3 py-2 text-sm font-mono" type="number" value={endDoor} onChange={(e) => setEndDoor(Number(e.target.value))} />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">Sharing Capacity</label>
          <select className="w-full border rounded-xl px-3 py-2 text-sm" value={capacity} onChange={(e) => setCapacity(Number(e.target.value) as 2 | 4 | 8)}>
            <option value={2}>2-Sharing</option>
            <option value={4}>4-Sharing</option>
            <option value={8}>8-Sharing</option>
          </select>
        </div>
        <button className="py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5">
          <DoorOpen className="h-4 w-4" /> Bulk Generate
        </button>
      </form>
    </div>
  );
};
