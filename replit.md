# KeepMe - Emergency Safety App

## Overview
KeepMe is a bilingual (Korean/English) emergency safety application designed to protect users in critical situations. The app provides voice activation, real-time location sharing, stealth mode for discreet emergency alerts, and automatic alert resending. Its core purpose is to offer a reliable and accessible tool for personal safety with a focus on quick, intuitive emergency activation and contact management. The project aims to deliver a robust, mobile-first solution for critical situations, emphasizing user experience and accessibility.

## Recent Changes
- **November 10, 2025**: Completed comprehensive auto-resend system with opt-in modal, configurable intervals (5/10/15 minutes) and max resends (3/4 times), pre-resend warning toasts with countdown cancellation, visual banner showing progress and controls, manual "Send Now" button, and full stealth mode support (visual-only: modal + banner, no toasts/sounds/vibrations).

## User Preferences
I prefer simple language and clear explanations. I want iterative development with frequent, small updates. Ask before making major architectural changes or introducing new external dependencies. Do not make changes to the `shared/` folder without explicit instruction. Do not modify the core `client/src/lib/queryClient.ts` file.

## System Architecture
The application follows a client-server architecture. The frontend is built with **React 18** and **TypeScript**, utilizing **Wouter** for routing, **Tailwind CSS** with **Shadcn UI** for styling, and **TanStack Query (React Query v5)** for server state management. Form handling is managed by **React Hook Form** with **Zod** validation.

The backend uses **Node.js** with **Express** and connects to a **PostgreSQL** database (specifically Neon) via **Drizzle ORM**. **Zod schemas** are used for API request validation, and **shared TypeScript types** ensure end-to-end type safety.

Key UI/UX decisions include a **bilingual (Korean/English)** interface, **dark mode** support, and a **mobile-first design** with responsive breakpoints. Accessibility is prioritized with high contrast ratios, large touch targets, and ARIA labels. The design system uses a specific color palette (Primary: safety blue, Emergency: alert red), **Inter** and **Noto Sans KR** fonts, and Tailwind's 4px spacing system. Activation methods include a large emergency button, voice activation (Web Speech API), shake detection (DeviceMotion API), rapid clicking, and a stealth mode. Emergency alerts include sound (Web Audio API) and vibration (Vibration API) feedback, with cancellation functionality.

## External Dependencies
- **PostgreSQL (Neon)**: Database for persistent storage.
- **Drizzle ORM**: Object-relational mapper for database interactions.
- **Web Speech API**: For voice command recognition.
- **Browser Geolocation API**: For real-time location tracking.
- **DeviceMotion API**: For shake detection.
- **Vibration API**: For tactile feedback during alerts.
- **Lucide React**: For icons.