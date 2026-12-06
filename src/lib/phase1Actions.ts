import { get, push, ref, remove, runTransaction, set, update } from 'firebase/database';
import { db } from './firebase';
import { HostelGroup, HostelUser } from '@/types/hostel';

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'HSTL-';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export async function createGroupAction(
  user: HostelUser,
  groupName: string,
  capacity: 2 | 4 | 8
): Promise<string> {
  if (user.groupId) throw new Error('You already belong to an active group.');

  const groupRef = push(ref(db, 'groups'));
  const groupId = groupRef.key!;
  const inviteCode = generateInviteCode();

  const groupPayload = {
    groupName: groupName.trim(),
    leaderUid: user.uid,
    gender: user.gender || 'MALE',
    capacity,
    inviteCode,
    status: 'FORMING',
    bookedRoomId: null,
    bookedDoorNumber: null,
    createdAt: Date.now(),
    members: {
      [user.uid]: {
        name: user.name || 'Student',
        rollNumber: user.rollNumber || 'N/A',
        isLeader: true,
      },
    },
  };

  const updates: Record<string, unknown> = {
    [`groups/${groupId}`]: groupPayload,
    [`inviteCodes/${inviteCode}`]: groupId,
    [`users/${user.uid}/groupId`]: groupId,
    [`soloPool/${user.uid}`]: null,
  };

  await update(ref(db), updates);
  return groupId;
}

export async function joinGroupAction(user: HostelUser, rawCode: string): Promise<string> {
  if (user.groupId) throw new Error('You can only belong to one active group.');

  const code = rawCode.trim().toUpperCase();
  const codeSnap = await get(ref(db, `inviteCodes/${code}`));
  if (!codeSnap.exists()) throw new Error('Invalid invite code.');

  const groupId = codeSnap.val() as string;

  const txResult = await runTransaction(
    ref(db, `groups/${groupId}`),
    (current) => {
      if (!current) return current;
      if (current.gender && current.gender !== user.gender) return; // Same gender only
      if (current.status !== 'FORMING') return; // Abort
      const members = current.members || {};
      if (members[user.uid]) return current;
      if (Object.keys(members).length >= current.capacity) return; // Abort

      members[user.uid] = {
        name: user.name || 'Student',
        rollNumber: user.rollNumber || 'N/A',
        isLeader: false,
      };
      current.members = members;

      if (Object.keys(members).length === current.capacity) {
        current.status = 'READY';
      }
      return current;
    },
    false
  );

  if (!txResult.committed) {
    throw new Error('Cannot join: group is full, locked, or belongs to a different gender hostel.');
  }

  await update(ref(db), {
    [`users/${user.uid}/groupId`]: groupId,
    [`soloPool/${user.uid}`]: null,
  });

  return groupId;
}

export async function leaveOrDeleteGroupAction(user: HostelUser, group: HostelGroup): Promise<void> {
  if (group.status === 'BOOKED') {
    throw new Error('Cannot leave or delete a group that already booked a room.');
  }

  if (group.leaderUid === user.uid) {
    const updates: Record<string, unknown> = {
      [`groups/${group.id}`]: null,
      [`inviteCodes/${group.inviteCode}`]: null,
    };
    for (const memberUid of Object.keys(group.members || {})) {
      updates[`users/${memberUid}/groupId`] = null;
    }
    await update(ref(db), updates);
    return;
  }

  await runTransaction(
    ref(db, `groups/${group.id}`),
    (current) => {
      if (!current || current.status === 'BOOKED') return;
      if (current.members && current.members[user.uid]) {
        delete current.members[user.uid];
        current.status = 'FORMING';
      }
      return current;
    },
    false
  );

  await update(ref(db), { [`users/${user.uid}/groupId`]: null });
}

export async function joinSoloPoolAction(user: HostelUser, preferredCapacity: 2 | 4 | 8): Promise<void> {
  if (user.groupId) throw new Error('Leave or delete your current group first.');
  await set(ref(db, `soloPool/${user.uid}`), {
    uid: user.uid,
    name: user.name,
    rollNumber: user.rollNumber,
    gender: user.gender,
    preferredCapacity,
    joinedAt: Date.now(),
  });
}

export async function leaveSoloPoolAction(uid: string): Promise<void> {
  await remove(ref(db, `soloPool/${uid}`));
}
