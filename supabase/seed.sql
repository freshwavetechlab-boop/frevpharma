-- FrevoPharma demo seed
-- Creates the sample pharmacy ("Sharma Medical Store (Demo)") with
-- 28 sample medicines. All licence, registration, contact and stock values
-- are placeholder demo data, not a real pharmacy.
--
-- Nobody owns this row; it is the example site at /demo.
-- Re-running this file is safe: existing pharmacy and medicine rows are kept.

insert into public.pharmacies (
  id,
  owner_id,
  slug,
  name,
  licence_type,
  in_hospital,
  show_purchase_price,
  show_sale_price,
  licence_number,
  licence_holder,
  licence_valid_until,
  issuing_authority,
  address_line1,
  address_line2,
  city,
  state,
  pincode,
  phone,
  pharmacist_name,
  pharmacist_registration_number,
  pharmacist_qualification,
  pharmacist_photo_url,
  activation,
  is_published,
  is_demo,
  stock_updated_at
)
values (
  '00000000-0000-4000-8000-000000000001',
  null,
  'demo',
  'Sharma Medical Store (Demo)',
  'Retail Sale Licence (20/21)',
  true,
  true,
  true,
  'SAMPLE-UP-LKO-20-0001',
  'Ramesh Kumar Sharma',
  '2028-03-31',
  'Drug Inspector, Lucknow I',
  '12, Hazratganj Main Road',
  'Near GPO, Hazratganj',
  'Lucknow',
  'Uttar Pradesh',
  '226001',
  '9000000000',
  'Anjali Verma',
  'UP-PH-SAMPLE-12345',
  'B.Pharm, Registered Pharmacist',
  '/pharmacist-demo.svg',
  'approved',
  true,
  true,
  now() - interval '20 hours'
)
on conflict do nothing;

insert into public.medicines (
  id,
  pharmacy_id,
  name,
  generic_name,
  manufacturer,
  pack_size,
  category,
  status,
  quantity,
  prescription_required,
  purchase_price,
  sale_price,
  sort_order
)
values
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'Dolo 650', 'Paracetamol 650 mg', 'Micro Labs Ltd', '15 tablets', 'Fever & Pain', 'in_stock', 120, false, 24.50, 32.00, 0),
  ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'Combiflam', 'Ibuprofen 400 mg + Paracetamol 325 mg', 'Sanofi India', '20 tablets', 'Fever & Pain', 'in_stock', 64, true, 34.00, 44.50, 1),
  ('00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', 'Crocin Advance 500', 'Paracetamol 500 mg', 'GSK Consumer Healthcare', '15 tablets', 'Fever & Pain', 'in_stock', 6, false, 16.00, 21.50, 2),
  ('00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', 'Glycomet GP 1', 'Metformin 500 mg + Glimepiride 1 mg', 'USV Pvt Ltd', '15 tablets', 'Diabetes Care', 'in_stock', 48, true, 92.00, 121.00, 3),
  ('00000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000001', 'Januvia 100', 'Sitagliptin 100 mg', 'MSD Pharmaceuticals', '7 tablets', 'Diabetes Care', 'in_stock', 3, true, 235.00, 305.00, 4),
  ('00000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000001', 'Lantus SoloStar', 'Insulin Glargine 100 IU/mL', 'Sanofi India', '3 mL prefilled pen', 'Diabetes Care', 'in_stock', 12, true, 590.00, 742.00, 5),
  ('00000000-0000-4000-8000-000000000007', '00000000-0000-4000-8000-000000000001', 'Telma 40', 'Telmisartan 40 mg', 'Glenmark Pharmaceuticals', '15 tablets', 'Heart Care', 'in_stock', 90, true, 86.00, 112.00, 6),
  ('00000000-0000-4000-8000-000000000008', '00000000-0000-4000-8000-000000000001', 'Rosuvas 10', 'Rosuvastatin 10 mg', 'Sun Pharma', '15 tablets', 'Heart Care', 'in_stock', 55, true, 205.00, 268.00, 7),
  ('00000000-0000-4000-8000-000000000009', '00000000-0000-4000-8000-000000000001', 'Amlopres 5', 'Amlodipine 5 mg', 'Cipla Ltd', '15 tablets', 'Heart Care', 'out_of_stock', null, true, 32.00, 42.00, 8),
  ('00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000001', 'Ecosprin 75', 'Aspirin 75 mg', 'USV Pvt Ltd', '14 tablets', 'Heart Care', 'in_stock', 24, true, 4.00, 5.50, 9),
  ('00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000001', 'Azithral 500', 'Azithromycin 500 mg', 'Alembic Pharmaceuticals', '5 tablets', 'Antibiotics', 'in_stock', 70, true, 92.00, 119.50, 10),
  ('00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000001', 'Augmentin 625 Duo', 'Amoxicillin 500 mg + Clavulanic Acid 125 mg', 'GlaxoSmithKline', '10 tablets', 'Antibiotics', 'in_stock', 5, true, 158.00, 204.00, 11),
  ('00000000-0000-4000-8000-000000000013', '00000000-0000-4000-8000-000000000001', 'Taxim-O 200', 'Cefixime 200 mg', 'Alkem Laboratories', '10 tablets', 'Antibiotics', 'in_stock', 42, true, 84.00, 109.00, 12),
  ('00000000-0000-4000-8000-000000000014', '00000000-0000-4000-8000-000000000001', 'Asthalin Inhaler', 'Salbutamol 100 mcg', 'Cipla Ltd', '200 metered doses', 'Respiratory', 'in_stock', 36, true, 118.00, 154.00, 13),
  ('00000000-0000-4000-8000-000000000015', '00000000-0000-4000-8000-000000000001', 'Montair-LC', 'Montelukast 10 mg + Levocetirizine 5 mg', 'Cipla Ltd', '15 tablets', 'Respiratory', 'in_stock', 18, true, 168.00, 218.00, 14),
  ('00000000-0000-4000-8000-000000000016', '00000000-0000-4000-8000-000000000001', 'Ascoril LS Syrup', 'Levosalbutamol + Ambroxol + Guaiphenesin', 'Glenmark Pharmaceuticals', '100 mL bottle', 'Respiratory', 'in_stock', 4, true, 92.00, 120.00, 15),
  ('00000000-0000-4000-8000-000000000017', '00000000-0000-4000-8000-000000000001', 'Pan 40', 'Pantoprazole 40 mg', 'Alkem Laboratories', '15 tablets', 'Digestive Care', 'in_stock', 60, true, 118.00, 153.00, 16),
  ('00000000-0000-4000-8000-000000000018', '00000000-0000-4000-8000-000000000001', 'Digene Gel', 'Antacid (Magnesium + Aluminium + Simethicone)', 'Abbott India', '170 mL bottle', 'Digestive Care', 'in_stock', 33, false, 108.00, 142.00, 17),
  ('00000000-0000-4000-8000-000000000019', '00000000-0000-4000-8000-000000000001', 'Econorm Sachet', 'Saccharomyces boulardii 250 mg', 'Dr. Reddy''s Laboratories', '10 sachets', 'Digestive Care', 'out_of_stock', null, false, 290.00, 375.00, 18),
  ('00000000-0000-4000-8000-000000000020', '00000000-0000-4000-8000-000000000001', 'Becosules', 'B-Complex vitamins + Vitamin C', 'Pfizer Ltd', '20 capsules', 'Vitamins & Supplements', 'in_stock', 85, false, 38.00, 49.50, 19),
  ('00000000-0000-4000-8000-000000000021', '00000000-0000-4000-8000-000000000001', 'Shelcal 500', 'Calcium Carbonate 500 mg + Vitamin D3', 'Torrent Pharmaceuticals', '15 tablets', 'Vitamins & Supplements', 'in_stock', 40, false, 98.00, 128.00, 20),
  ('00000000-0000-4000-8000-000000000022', '00000000-0000-4000-8000-000000000001', 'Uprise-D3 60K', 'Cholecalciferol 60,000 IU', 'Alkem Laboratories', '4 capsules', 'Vitamins & Supplements', 'in_stock', 8, false, 112.00, 146.00, 21),
  ('00000000-0000-4000-8000-000000000023', '00000000-0000-4000-8000-000000000001', 'Calpol 250 Suspension', 'Paracetamol 250 mg/5 mL', 'GlaxoSmithKline', '60 mL bottle', 'Baby & Mother Care', 'in_stock', 52, false, 34.00, 44.00, 22),
  ('00000000-0000-4000-8000-000000000024', '00000000-0000-4000-8000-000000000001', 'Zincovit Syrup', 'Multivitamin + Zinc', 'Apex Laboratories', '200 mL bottle', 'Baby & Mother Care', 'in_stock', 30, false, 112.00, 147.00, 23),
  ('00000000-0000-4000-8000-000000000025', '00000000-0000-4000-8000-000000000001', 'Candid B Cream', 'Clotrimazole 1% + Beclometasone 0.025%', 'Glenmark Pharmaceuticals', '20 g tube', 'Skin Care', 'in_stock', 22, true, 96.00, 125.00, 24),
  ('00000000-0000-4000-8000-000000000026', '00000000-0000-4000-8000-000000000001', 'Moisturex Cream', 'Emollient cream', 'Zuventus Healthcare', '100 g tube', 'Skin Care', 'out_of_stock', null, false, 235.00, 310.00, 25),
  ('00000000-0000-4000-8000-000000000027', '00000000-0000-4000-8000-000000000001', 'Accu-Chek Active Test Strips', 'Blood glucose test strips', 'Roche Diabetes Care', '50 strips', 'Devices & First Aid', 'in_stock', 7, false, 820.00, 1049.00, 26),
  ('00000000-0000-4000-8000-000000000028', '00000000-0000-4000-8000-000000000001', 'Dr. Morepen Digital Thermometer', 'Digital thermometer', 'Dr. Morepen', '1 unit', 'Devices & First Aid', 'in_stock', 10, false, 145.00, 199.00, 27)
on conflict (id) do nothing;

-- Seed inserts fire the stock timestamp trigger. Restore the sample "20 hours
-- ago" timestamp only while the pharmacy is still unclaimed so re-running seed
-- never overwrites a real owner's stock date.
update public.pharmacies
   set stock_updated_at = now() - interval '20 hours'
 where id = '00000000-0000-4000-8000-000000000001'
   and owner_id is null;
