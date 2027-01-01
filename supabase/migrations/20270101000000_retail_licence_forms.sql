-- Forms 20 and 21 are the retail licences; 20B and 21B are wholesale.

alter table public.pharmacies
  alter column licence_type set default 'Retail Sale Licence (20/21)';

update public.pharmacies
   set licence_type = 'Retail Sale Licence (20/21)',
       licence_number = replace(licence_number, 'SAMPLE-UP-LKO-20B-0001', 'SAMPLE-UP-LKO-20-0001')
 where licence_type = 'Retail Sale Licence (20B/21B)';
