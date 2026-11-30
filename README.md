# Winera Order Desk - Next.js Full Stack Application

A full-stack Next.js conversion of the Winera Order Desk ERP application for Winera International Pvt. Ltd., built with Next.js (App Router), JavaScript, Tailwind CSS, and a built-in persistent backend API.

## Features

- **Orders Desk**:
  - Grid View & List View with tab-based filtering (`Open`, `In progress`, `Delayed`, `On hold`, `Handed over`, `Cancelled`, `All`).
  - Search by Order No., Client Name, City, Project, or Coordinator.
  - Multi-product line support (Softplay, Arcade, VR, Trampoline, Bowling, Bumper cars, Laser tag, AR, Cricket, Hypergrid, etc.).
  - Mini 9-step pipeline progress indicators and live delay detection.
- **Order Creation & Editing**:
  - Full client, site, itemized equipment breakdown, commercials, GST calculation, special promises, and standard terms attachment.
  - Auto-generated sequential order numbering (`WIN-YYYY-XXX`).
- **9-Step Stage Lifecycle Tracking**:
  1. Deal Closed & Submitted (Sales)
  2. PI Issued (Accounts)
  3. Order Placed with Vendor (Purchase)
  4. Manufacturing Completed (Purchase)
  5. In Transit: Factory to India (Logistics)
  6. Arrived at Warehouse (Logistics)
  7. In Transit to Customer (Logistics)
  8. Installation Ongoing (Installation)
  9. Handover Done (Project)
  - Same-day digital signing, custom dynamic fields per stage, audit trail (who signed, date/time), edit signed steps, mark N/A with reason, reopen steps with reason.
- **Dynamic Timeline & Performance**:
  - Allowed days calculation per step, on-time vs late vs overdue badges.
  - Order-level timeline customization and organization-wide default timelines.
- **Commercials & Payments**:
  - Payment tracking (Advance, Part payment, Dispatch balance, Milestone, Final).
  - Live balance pending calculations and progress bars.
- **Activity & Communications**:
  - Categorized logs: Client communication, Internal notes, Issues / problems, Stage events, Payments.
  - Client WhatsApp / Email status message generator with 1-click copy & log.
  - Printable / Exportable Order File (Internal Master & Client Copy).
- **Performance Analytics Dashboard**:
  - KPIs: Open orders, Delayed orders, Steps on time %, Handed over count.
  - Stage bottleneck queue visualizer.
  - Team & Individual team member performance tables.
- **T&C & Settings Library**:
  - Standard product line terms library with automatic order inheritance.
  - Organization defaults and company profile management.

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS + Custom CSS Variables matching the original UI 1:1
- **Icons**: Custom SVG system directly extracted from the original design
- **Language**: JavaScript (ES6+ / JSX)
- **Backend**: Next.js API Routes (`app/api/...`) with persistent JSON storage engine in `data/db.json`

## Getting Started

### 1. Install dependencies
```bash
npm install
```

### 2. Run the development server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 3. Production build
```bash
npm run build
npm start
```

## Backend API Endpoints

- `GET /api/orders` - List all orders and company config
- `POST /api/orders` - Create a new order file
- `GET /api/orders/[id]` - Retrieve a specific order
- `PATCH /api/orders/[id]` - Update order fields or sign/edit stages
- `DELETE /api/orders/[id]` - Delete an order and its logs
- `GET /api/orders/[id]/logs` - Retrieve activity logs & payment entries
- `POST /api/orders/[id]/logs` - Add a note, payment, or activity log
- `DELETE /api/orders/[id]/logs/[logId]` - Delete a log or payment entry
- `GET /api/config` - Retrieve T&C library and company settings
- `PUT /api/config` - Update T&C library, company details, or default timeline
