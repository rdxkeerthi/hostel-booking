import { ref, runTransaction, serverTimestamp, update } from 'firebase/database';
import { db } from './firebase';
import { HostelGroup, HostelUser, Room } from '@/types/hostel';

/**
 * 10k+ Concurrent User Atomic Booking (No Hold Timer):
 * Uses Firebase RTDB server-side serialized `runTransaction` (applyLocally: false).
 * If 10,000 Group Leaders click the exact same room at the same millisecond,
 * ONLY ONE transaction commits; the other 9,999 abort immediately with zero double-booking.
 */
export async function instantBookRoomAction(
  user: HostelUser,
  group: HostelGroup,
  roomId: string
): Promise<Room> {
  if (group.leaderUid !== user.uid) {
    throw new Error('Only the Group Leader can book a room.');
  }
  if (group.status === 'BOOKED') {
    throw new Error('Your group has already booked a room.');
  }

  let abortReason = '';
  const tx = await runTransaction(
    ref(db, `rooms/${roomId}`),
    (room) => {
      if (!room) return room;
      if (room.hostelGender && group.gender && room.hostelGender !== group.gender) {
        abortReason = `Hostel gender mismatch (${room.hostelGender} vs ${group.gender}).`;
        return;
      }
      if (room.capacity !== group.capacity) {
        abortReason = `Room capacity (${room.capacity}) does not match group (${group.capacity}).`;
        return;
      }
      if (room.status !== 'AVAILABLE') {
        abortReason = `Room ${room.doorNumber} was just booked by another group!`;
        return;
      }

      room.status = 'BOOKED';
      room.heldByGroupId = null;
      room.heldByLeaderUid = null;
      room.holdExpiresAt = null;
      room.bookedByGroupId = group.id;
      room.bookedByLeaderUid = user.uid;
      room.bookedAt = Date.now();
      return room;
    },
    false
  );

  if (!tx.committed) {
    throw new Error(abortReason || 'Room was just booked by another group!');
  }

  const bookedRoom = { id: roomId, ...tx.snapshot.val() } as Room;

  const updates: Record<string, unknown> = {
    [`groups/${group.id}/status`]: 'BOOKED',
    [`groups/${group.id}/bookedRoomId`]: roomId,
    [`groups/${group.id}/bookedDoorNumber`]: bookedRoom.doorNumber,
    [`rooms/${roomId}/bookedAt`]: serverTimestamp(),
  };

  for (const memberUid of Object.keys(group.members || {})) {
    updates[`users/${memberUid}/allocatedRoomId`] = roomId;
    updates[`users/${memberUid}/allocatedDoorNumber`] = bookedRoom.doorNumber;
  }

  await update(ref(db), updates);
  return bookedRoom;
}
