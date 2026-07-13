# American Legion Veterans Cemetery CMS

A simple, lightweight, and community-focused Content Management System (CMS) designed for local American Legion organizations to manage, document, and share veterans' cemetery locations and memorial information.

---

## 🇺🇸 Project Overview

The mission of this application is to allow non-technical Cemetery Administrators and Legion Officers to easily document, update, and publish cemetery records, specific veteran memorial locations (such as plaques, honor walls, monuments), and historical images without developer assistance. Additionally, it provides a highly accessible, patriotic public portal for citizens and families to search, explore, and navigate to local gravesites.

---

## 🏗️ Architecture & Technical Stack

- **Framework:** **Next.js 15 (App Router)** utilizing React 19 Server Components, Server Actions, and client transitions for modern performance.
- **Language:** **TypeScript** with strict type safety.
- **Styling:** **Tailwind CSS (v4)** styled with a proud, patriotic navy blue, gold, and red patriotic theme.
- **Icons:** **Lucide React** for clean, scalable vector iconography.
- **Database:** **SQLite** representing a lightweight, file-based database perfect for local, offline-first execution.
- **ORM:** **Prisma 7** for type-safe database queries.
- **Driver Adapter:** **`@prisma/adapter-better-sqlite3`** + **`better-sqlite3`** for fast native execution in modern serverless and standalone node environments.
- **Authentication:** Custom **Cookie-backed Session Store** backed by database-level session records and cryptographically secure passwords hashed with `bcryptjs`.
- **Role-Based Access Control:** Dual roles with distinct permission tiers:
  - **ADMIN (Legion Officer):** Full access to create, edit, archive, review content, and manage system user accounts.
  - **EDITOR (Cemetery Administrator):** Access to create, edit, and add details/photos to cemeteries and memorials, but forbidden from editing other accounts or permissions.
- **Media Uploads:** Pure-JS direct filesystem pipeline. Uploaded pictures are written to `public/uploads/` on disk, allowing direct static assets serving via Next.js.

---

## 💾 Database Schema

The SQLite schema compiles the following key models:

```prisma
model User {
  id           String    @id @default(uuid())
  username     String    @unique
  passwordHash String
  name         String
  role         String    // "ADMIN" or "EDITOR"
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt
  sessions     Session[]
}

model Session {
  id        String   @id @default(uuid())
  userId    String
  expiresAt DateTime
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model Cemetery {
  id             String     @id @default(uuid())
  name           String
  address        String
  gpsCoordinates String
  description    String
  contactInfo    String
  operatingHours String
  status         String     // "ACTIVE" or "INACTIVE"
  createdAt      DateTime   @default(now())
  updatedAt      DateTime   @updatedAt
  memorials      Memorial[]
  photos         Photo[]
}

model Memorial {
  id                     String   @id @default(uuid())
  cemeteryId             String
  name                   String
  description            String
  locationWithinCemetery String
  historicalNotes        String
  createdAt              DateTime @default(now())
  updatedAt              DateTime @updatedAt
  cemetery               Cemetery @relation(fields: [cemeteryId], references: [id], onDelete: Cascade)
  photos                 Photo[]
}

model Photo {
  id         String    @id @default(uuid())
  url        String
  filename   String
  cemeteryId String?
  memorialId String?
  createdAt  DateTime  @default(now())
  cemetery   Cemetery? @relation(fields: [cemeteryId], references: [id], onDelete: Cascade)
  memorial   Memorial? @relation(fields: [memorialId], references: [id], onDelete: Cascade)
}
```

---

## 🛠️ Getting Started & Setup

Follow these simple steps to run the application locally:

### 1. Install Dependencies
```bash
npm install
```

### 2. Synchronize Schema & Generate Prisma Client
Since we utilize Prisma 7's lightweight runtime architecture, run the db-push command to initialize the SQLite database file (`dev.db` in the repository root) and compile types:
```bash
npx prisma db push
npx prisma generate
```

### 3. Run Database Seeding
We provide a comprehensive database seed script that clears the tables and populates the CMS with default roles and active cemeteries/memorials:
```bash
npx tsx prisma/seed.ts
```

### 4. Default Logins (Created by Seed)
- **Legion Admin Account (ADMIN):**
  - **Username:** `admin`
  - **Password:** `password123`
- **Cemetery Editor Account (EDITOR):**
  - **Username:** `editor`
  - **Password:** `password123`

### 5. Launch Development Server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 🚀 Key Functional Modules

### Public Cemetery Browser (`/`)
- Public visitors are welcomed with a clean hero section and County Veteran Cemetery Search.
- Interactive card grid lists all active cemeteries, including operating hours, physical address, and associated memorials count.
- Visitors can drill down to a cemetery details view (`/cemeteries/[id]`) to view coordinates, historical context, photo galleries, and specific memorial locations.

### Admin CMS Portal (`/admin`)
- Accessible only to authenticated system users. If unauthenticated, they are redirected to `/admin/login`.
- Displays real-time counts, system operational status, and a ledger of recently modified records.

### Cemetery Manager (`/admin/cemeteries`)
- Search and filter cemeteries by status (ALL, ACTIVE, INACTIVE).
- Manage names, physical addresses, operating hours, and historical write-ups.
- Archive old/inactive cemeteries (which hides them from public search but preserves database records for editors).

### Memorial Manager (`/admin/memorials`)
- Add specific monuments, honor walls, or plaque sections.
- Associate each entry with a maintained cemetery.

### Media & Photo Upload Manager
- Integrated seamlessly in cemetery and memorial edit views.
- Administrators can browse files, upload images (safely restricted to image types), and delete unwanted photos.

### Users & Permissions (`/admin/users`)
- **Admin-Only.** Non-administrators are redirected back to the dashboard.
- Officers can create system logins, assign roles (Admin vs Editor), and delete outdated accounts.

---

## 🔒 Security Practices

1. **Password Hashing:** Passwords are never stored as plain text. Secure one-way hashing with salt is executed via `bcryptjs`.
2. **Session Guards:** Secure layout wrappers validate session ID validity and expiration on every navigation inside the administrative dashboard.
3. **Role-Based Guards:** Layouts and server actions strictly enforce permission requirements. Any unauthorized modifications throw errors and reject operations.
