export type SystemPhase = 'PHASE_1' | 'PHASE_2' | 'CLOSED';
export type UserRole = 'STUDENT' | 'ADMIN';
export type Gender = 'MALE' | 'FEMALE';
export type GroupStatus = 'FORMING' | 'READY' | 'BOOKED';
export type RoomStatus = 'AVAILABLE' | 'HELD' | 'BOOKED' | 'MAINTENANCE';

export interface SystemConfig {
  currentPhase: SystemPhase;
  phase1Open?: boolean;
  phase2Open?: boolean;
  phaseTitle: string;
  phaseEndTime: number;
  holdDurationSeconds: number;
}

export interface HostelUser {
  uid: string;
  name: string;
  email: string;
  rollNumber: string;
  year: number;
  department: string;
  mobileNumber: string;
  gender: Gender;
  role: UserRole;
  groupId: string | null;
  allocatedRoomId: string | null;
  allocatedDoorNumber: string | null;
}

export interface GroupMember {
  name: string;
  rollNumber: string;
  isLeader: boolean;
}

export interface HostelGroup {
  id: string;
  groupName: string;
  leaderUid: string;
  gender: Gender;
  capacity: 2 | 4 | 8;
  inviteCode: string;
  status: GroupStatus;
  bookedRoomId: string | null;
  bookedDoorNumber: string | null;
  createdAt: number;
  members: Record<string, GroupMember>;
}

export interface Floor {
  id: string;
  name: string;
  floorNumber: number;
  wing: string;
  hostelGender: Gender;
}

export interface Room {
  id: string;
  floorId: string;
  hostelGender: Gender;
  doorNumber: string;
  capacity: 2 | 4 | 8;
  status: RoomStatus;
  heldByGroupId: string | null;
  heldByLeaderUid: string | null;
  holdExpiresAt: number | null;
  bookedByGroupId: string | null;
  bookedByLeaderUid: string | null;
  bookedAt: number | null;
}

export interface SoloPoolEntry {
  uid: string;
  name: string;
  rollNumber: string;
  gender: Gender;
  preferredCapacity: 2 | 4 | 8;
  joinedAt: number;
}
