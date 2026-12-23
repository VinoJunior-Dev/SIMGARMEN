# SIMGARMEN ERP

Garment manufacturing ERP foundation built with Next.js, TypeScript, Supabase, Tailwind CSS, Recharts, and TanStack libraries.

## Setup

1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
   Set `SUPABASE_SERVICE_ROLE_KEY` for administrator invitations and private document storage. Keep it server-only and never expose or commit it.
3. Apply migrations in order:
   - `supabase/migrations/202612230001_foundation.sql`
   - `supabase/migrations/202612230002_erp_expansion.sql`
   - `supabase/migrations/202612230003_seed.sql`
   - `supabase/migrations/202612230004_security_workflows.sql`
   - `supabase/migrations/202612230005_hidden_bug_fixes.sql`
4. Create the first account in Supabase Authentication, then create its active company profile in the SQL editor (replace the example values):

```sql
insert into public.user_profiles (id, company_id, full_name, role)
select '<auth-user-uuid>'::uuid, id, '<administrator-name>', 'super_admin'
from public.companies
where code = 'SGR';
```

The profile UUID must match the Auth user's UUID. This bootstrap step is required before application login can access ERP data.
5. Install dependencies and run the app:

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`.

## Included Foundation

- Responsive ERP shell and operational dashboard
- Supabase SSR authentication utilities and login page
- Company, branch, RBAC, customer, supplier, product, material, sales order, work order, inventory, QC, notification, and audit-log schema
- Expanded procurement, HR, payroll, production, shipping, finance, documents, and approval schema
- Row Level Security for company and permission isolation
- Server-side filtered and paginated module lists
- Purchase-order receiving with inventory ledger updates, shipment packing lists and status synchronization, approval workflows for sales orders/purchase orders/payroll, and atomic payroll payment recording
- Maintenance scheduling and history linked to company-owned machines, with status checks and last-service dates
- Customer contract records with date validation and company-scoped customer links
- Private document upload, atomic version numbering, and signed downloads
- Filterable operational report previews and CSV, Excel, and PDF exports for sales, procurement, inventory balances, payroll, and trial balance
- Balanced, multi-line general-journal entries with company-scoped accounts and immutable posted lines

## Operational Notes

- Database features are unavailable until all four migrations have been applied successfully to the connected Supabase project.
- Approval actions require the relevant module update permission; approval decisions require approval update permission.
- The ERP foundations and workflows above do not yet constitute a complete production ERP. Features such as full financial statements, bulk payroll-period processing with attendance-derived calculations, carrier integration, and end-to-end operational acceptance still need implementation and testing. Journal entries created through the new workflow are balanced and immutable; pre-existing entries are not automatically reconciled or corrected.
