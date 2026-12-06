# SEC Hostel — Serverless High-Concurrency Room Booking System

A 100% serverless, high-concurrency **2-Phase Hostel Room Allocation & Booking Web Application** built with **Next.js 14 (App Router) + TypeScript + Tailwind CSS + Firebase Auth + Firebase Realtime Database (RTDB)**, ready for **Vercel** hosting.

## Key Features
- **Student Google-Only Login (`/`)**: Collects Name, Register Number, Year, Department, Mobile Number, and Gender (`MALE` / `FEMALE`).
- **Separate Admin Login (`/admin/login`)**: Email/Password authentication via Firebase Auth (no self-registration).
- **Phase 1 — Group Formation (`/dashboard`)**: Create group (become Group Leader), join via invite code (same gender enforced), Delete Group (Leader only), or choose **No Group For Me** (solo pool).
- **Phase 2 — RedBus-Style Floor & Door Map (`/book`)**:
  - Gender-filtered hostels (`BOYS` / `GIRLS`) in a `2 + Aisle + 2` bus-deck layout.
  - Instant 10k-safe atomic booking via Firebase RTDB `runTransaction` (`applyLocally: false`) — zero double-booking, no hold timer.
  - Group Leader only booking (supports both complete & incomplete groups).
- **Admin Control Panel (`/admin`)**:
  - Independent **ON / OFF** toggles for Phase 1 & Phase 2.
  - Male & Female Hostel Floor & Bulk Door Number Generator.
  - Auto-fill incomplete groups with `"No Group For Me"` students.
  - Clickable Room & Student Details modal + CSV export.

## Deploy to Vercel
1. Import the GitHub repository into **Vercel**.
2. Add the environment variables from `.env.local.example` in **Vercel → Project Settings → Environment Variables**.
3. In **Firebase Console → Authentication → Settings → Authorized Domains**, add your `*.vercel.app` domain so Google Sign-In works in production.
4. Deploy Firebase RTDB security rules:
   ```bash
   firebase deploy --only database
   ```
