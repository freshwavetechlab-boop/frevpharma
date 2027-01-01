-- Owners can only upload the documents on this list. Keep it the same as
-- DOCUMENT_TYPES in src/lib/constants.ts (a test compares them).
alter table public.pharmacy_files drop constraint if exists known_document_types;
alter table public.pharmacy_files add constraint known_document_types check (
  kind <> 'licence'
  or label in (
    'Drug licence, Form 20',
    'Drug licence, Form 21',
    'Drug licence, Form 20F (Schedule X)',
    'Drug licence retention receipt',
    'Pharmacist registration certificate',
    'GST registration certificate',
    'Shop registration certificate',
    'FSSAI licence'
  )
);
