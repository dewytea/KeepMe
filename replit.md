# KeepMe - Emergency Safety App

## 🛡️ Overview
KeepMe is a bilingual (Korean/English) emergency safety application designed to protect users in critical situations. The app provides voice activation, real-time location sharing, and stealth mode for discreet emergency alerts.

## ✨ Features

### Core Functionality
- **Emergency Alert System**: Large, prominent emergency button with 3-second countdown for accidental press prevention
- **Voice Activation**: Hands-free emergency triggering using Web Speech API
- **Real-time Location Sharing**: Browser Geolocation API integration for precise location tracking
- **Stealth Mode**: Silent emergency alerts without obvious UI changes for sensitive situations
- **Emergency Contact Management**: Full CRUD operations for managing emergency contacts with priority levels

### User Experience
- **Bilingual Interface**: Seamless Korean/English support throughout the app
- **Dark Mode**: Full dark mode support with smooth transitions
- **Mobile-First Design**: Optimized for mobile devices with responsive breakpoints
- **Accessibility**: High contrast ratios, large touch targets, ARIA labels

## 🏗️ Architecture

### Frontend
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight client-side routing
- **Styling**: Tailwind CSS with Shadcn UI components
- **State Management**: TanStack Query (React Query v5) for server state
- **Form Handling**: React Hook Form with Zod validation
- **Icons**: Lucide React

### Backend
- **Runtime**: Node.js with Express
- **Database**: PostgreSQL (Neon) with Drizzle ORM for persistent storage
- **Validation**: Zod schemas for request validation
- **Type Safety**: Shared TypeScript types between frontend and backend

### Key Technologies
- **Web Speech API**: Voice command recognition
- **Geolocation API**: Real-time location tracking
- **Service Worker**: For potential offline functionality (future enhancement)

## 📁 Project Structure

```
├── client/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── home.tsx          # Main emergency page
│   │   │   ├── contacts.tsx      # Contact management
│   │   │   └── settings.tsx      # App settings
│   │   ├── components/
│   │   │   ├── ui/               # Shadcn UI components
│   │   │   └── bottom-nav.tsx    # Navigation component
│   │   ├── lib/
│   │   │   └── queryClient.ts    # React Query configuration
│   │   └── index.css             # Global styles & design tokens
├── server/
│   ├── db.ts                     # PostgreSQL connection with Drizzle
│   ├── routes.ts                 # API endpoint definitions
│   └── storage.ts                # Data storage interface (DbStorage)
├── shared/
│   └── schema.ts                 # Shared TypeScript types & Zod schemas
└── design_guidelines.md          # Design system documentation
```

## 🎨 Design System

### Colors
- **Primary**: Safety blue (#2E7CF6) - trusted actions
- **Emergency**: Alert red (#EF4444) - emergency actions
- **Success**: Safe green (#16A34A) - confirmations
- **Warning**: Caution yellow (#F59E0B) - warnings

### Typography
- **Font Family**: Inter (Latin), Noto Sans KR (Korean)
- **Weights**: 400 (regular), 600 (semibold), 700 (bold)
- **Scale**: Responsive sizing with mobile-first approach

### Spacing
- **System**: Tailwind's 4px base unit
- **Touch Targets**: Minimum 44x44px, emergency button 128px height
- **Container**: Max-width 28rem (448px) for optimal mobile experience

## 🔌 API Endpoints

### Contacts
- `GET /api/contacts` - Retrieve all emergency contacts
- `POST /api/contacts` - Create new emergency contact
- `PUT /api/contacts/:id` - Update existing contact
- `DELETE /api/contacts/:id` - Delete contact

### Alerts (planned)
- `POST /api/alerts` - Trigger emergency alert
- `GET /api/alerts` - Retrieve alert history

## 📊 Data Models

### Emergency Contact
```typescript
{
  id: string;
  name: string;
  phone: string;
  email?: string;
  relationship?: string;
  priority: "high" | "normal" | "low";
  createdAt: Date;
}
```

### Emergency Alert
```typescript
{
  id: string;
  triggeredAt: Date;
  latitude?: string;
  longitude?: string;
  locationName?: string;
  alertType: string;
  isStealth: boolean;
  contactIds?: string[];
  notes?: string;
}
```

## 🚀 Development

### Running the App
```bash
npm run dev
```
The app runs on port 5000 with Vite HMR for instant updates.

### Tech Stack Benefits
- **Type Safety**: End-to-end TypeScript with shared schemas
- **Performance**: React Query for intelligent caching and state management
- **Developer Experience**: Hot module replacement, TypeScript, ESLint
- **Accessibility**: Shadcn components with built-in ARIA support

## 🔐 Privacy & Security
- All data stored locally in memory (or device storage in production)
- Location shared only during active emergencies
- No third-party tracking or analytics
- Stealth mode for sensitive situations

## 🌐 Browser Support
- Modern browsers with Web Speech API support
- Geolocation API support required
- Mobile browsers (iOS Safari 14+, Chrome Mobile 90+)
- Desktop browsers (Chrome 90+, Firefox 88+, Safari 14+)

## 📱 Future Enhancements
- SMS/Email integration for actual emergency notifications
- Persistent database for emergency contact storage
- Emergency alert history and logs
- Customizable alert messages
- Safety check-in timers
- Audio recording during emergencies
- Offline functionality with Service Workers
- Multi-language support (beyond Korean/English)

## 🎯 User Journey

1. **Setup**: User adds emergency contacts with priority levels
2. **Emergency**: Press emergency button or use voice command
3. **Countdown**: 3-second cancellation window
4. **Alert**: Location shared with selected contacts
5. **Confirmation**: Visual feedback and alert history

## 🏆 Design Excellence
The app follows Material Design 3 principles with safety-critical adaptations:
- Instant recognition of all UI elements
- Touch-first interactions with generous tap targets
- Stress-optimized design with high contrast
- Professional aesthetic conveying trust and reliability

## 📝 Recent Changes (2025-11-08)

### Completed Home Page Features
**Step 1: Emergency Status Messages**
- Staged status progression: 🚨 준비 중 → 📞 발송 중 → ✅ 발송 완료
- Gradient backgrounds for each status step
- Proper timing with 3-second intervals

**Step 2: Contact Management Section**
- Add/delete emergency contacts directly on home page
- Gradient-styled contact cards with priority badges
- Phone number format: continuous digits (01012345678)
- Real-time sync with PostgreSQL database

**Step 3: Location Information Card**
- Auto-fetch location on page load
- Display: latitude, longitude, accuracy, timestamp
- Google Maps link integration
- Refresh button for manual location updates
- Comprehensive error handling (permission denied, timeout, unavailable)
- Loading states with visual feedback

**Step 4: Emergency Activation Methods (2025-11-09) ✅ COMPLETED**

**Implemented 5 Activation Methods:**
1. **Button Click** (Original): Large emergency button with 3-second countdown
2. **Voice Activation**: "도와줘" or "help me" triggers emergency hands-free
3. **Shake Detection**: DeviceMotion API - 3 shakes trigger emergency
4. **Rapid Click**: 5 clicks within 1 second triggers emergency (panic mode)
5. **Stealth Mode**: Silent alerts with purple gradient, no obvious UI changes

**UI Features:**
- Interactive cards for each activation method
- Toggle switches to enable/disable features
- Real-time progress counters (shake count: 0/3, click count: 0/5)
- Visual feedback with badges and icons
- Gradient styling matching design system

**Critical Bug Fixes & Reliability:**
- **Countdown Deadlock Fix**: Mutation errors no longer lock UI indefinitely
  - Solution: Ref-based guards (countdownActiveRef) prevent overlapping activations
  - Error recovery: Immediate cleanup on failure, 3s delay on success
- **Source Attribution Fix**: All activation paths correctly tracked in database
  - Solution: activationSourceRef prevents React batch update race conditions
  - Verified: button, voice, shake, rapidClick, stealth all report correct source
- **User Feedback Preservation**: Success messages remain visible for 3 seconds
  - Solution: Conditional cleanup timing (immediate on error, delayed on success)
  - Status progression: 준비 중 → 발송 중 → 발송 완료 (visible for confirmation)

**Testing & Validation:**
- ✅ E2E testing: All 5 activation paths verified
- ✅ Regression testing: Bug fixes validated
- ✅ Database verification: Correct source tracking (alert_type column)
- ✅ Cancel flow: Immediate recovery without deadlock
- ✅ Error handling: Graceful degradation with toast notifications
- ✅ Production-ready: Architect-approved implementation

**Step 5: Alert History Page Enhancements (2025-11-09) ✅ COMPLETED**

**Filter System:**
- **6 Filter Options**: All, Button, Voice, Shake, Rapid Click, Stealth
- **Count Display**: Each filter button shows number of matching alerts
- **Active State**: Selected filter highlighted with purple gradient
- **Empty State**: Displays message when no alerts match selected filter

**Sort Functionality:**
- **Toggle Sort**: Switch between newest-first and oldest-first chronological order
- **Smart Sorting**: Based on triggered_at timestamp with useMemo optimization
- **Persistent State**: Sort order maintained across filter changes

**UI Improvements:**
- **Activation Method Labels**: Updated to support all 5 activation types
  - button → "버튼 클릭 / Button Click"
  - voice → "음성 활성화 / Voice Activated"
  - shake → "흔들기 감지 / Shake Detection"
  - rapidClick → "연속 클릭 / Rapid Click"
  - stealth → "은밀 모드 / Stealth Mode"
- **Lucide React Icons**: MousePointer, Mic, Smartphone, Zap, EyeOff (no emojis per design guidelines)
- **Timeline Connector Fix**: Correctly uses filteredAndSortedAlerts.length to avoid spurious connectors in filtered views

**Testing & Validation:**
- ✅ E2E testing: Filter/sort functionality verified with all activation types
- ✅ Timeline rendering: Connector properly omitted on last card in filtered views
- ✅ Bilingual labels: Korean/English support verified
- ✅ Database integration: Correct alert retrieval and filtering
- ✅ Production-ready: Architect-approved implementation

### Technical Implementation
- **Styling**: Tailwind CSS classes for gradients (replacing custom CSS)
- **Gradients**: 
  - Background: `bg-gradient-to-br from-[#667eea] to-[#764ba2]`
  - Emergency button: `bg-gradient-to-br from-[#f093fb] to-[#f5576c]`
- **Database**: PostgreSQL with Drizzle ORM for persistent storage
- **Location API**: Browser Geolocation API with high accuracy enabled

### Assets
- CSS reference file saved: `attached_assets/Pasted--location-card-background-white--*.txt`

## 📝 Notes
- Currently using PostgreSQL (Neon) for persistent storage
- Emergency notifications are simulated in MVP
- Production deployment requires SMS/email integration
- Phone numbers stored as continuous digits without separators
