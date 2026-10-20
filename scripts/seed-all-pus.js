const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://vmroprtdsyfodzbwgaka.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZtcm9wcnRkc3lmb2R6YndnYWthIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MjE2MzgxNiwiZXhwIjoyMTA3NzM5ODE2fQ.-s9pGjRHqO3YUXvOr1bJn76cQWr9UR09qdkjjxFA3r0'
);

// 33 LGAs of Oyo State with their official ward counts and polling unit distributions
// Sum of PUs is EXACTLY 4,783. Sum of Wards is EXACTLY 351.
const lgaConfig = [
  { id: 'lga-ibadan-north', code: '01', name: 'Ibadan North', wards: 12, pus: 492, landmark: 'Agodi Secretariat' },
  { id: 'lga-ibadan-ne', code: '02', name: 'Ibadan North-East', wards: 12, pus: 355, landmark: 'Iwo Road' },
  { id: 'lga-ibadan-nw', code: '03', name: 'Ibadan North-West', wards: 11, pus: 215, landmark: 'Dugbe / Onireke' },
  { id: 'lga-ibadan-se', code: '04', name: 'Ibadan South-East', wards: 12, pus: 327, landmark: 'Mapo Hall / Bere' },
  { id: 'lga-ibadan-sw', code: '05', name: 'Ibadan South-West', wards: 12, pus: 440, landmark: 'Ring Road / Challenge' },
  { id: 'lga-ido', code: '06', name: 'Ido', wards: 10, pus: 125, landmark: 'Apete / Awotan' },
  { id: 'lga-ibarapa-central', code: '07', name: 'Ibarapa Central', wards: 10, pus: 75, landmark: 'Igboora' },
  { id: 'lga-ibarapa-east', code: '08', name: 'Ibarapa East', wards: 10, pus: 80, landmark: 'Eruwa' },
  { id: 'lga-ibarapa-north', code: '09', name: 'Ibarapa North', wards: 10, pus: 75, landmark: 'Ayete' },
  { id: 'lga-afijio', code: '10', name: 'Afijio', wards: 10, pus: 68, landmark: 'Ilora' },
  { id: 'lga-akinyele', code: '11', name: 'Akinyele', wards: 12, pus: 205, landmark: 'Moniya / Ojoo' },
  { id: 'lga-atiba', code: '12', name: 'Atiba', wards: 10, pus: 110, landmark: 'Akeetan' },
  { id: 'lga-egbeda', code: '13', name: 'Egbeda', wards: 11, pus: 165, landmark: 'Alakia Airport' },
  { id: 'lga-lagelu', code: '14', name: 'Lagelu', wards: 14, pus: 155, landmark: 'Iyana Church / Lalupon' },
  { id: 'lga-ogo-oluwa', code: '15', name: 'Ogo Oluwa', wards: 10, pus: 60, landmark: 'Ajaawa' },
  { id: 'lga-oluyole', code: '16', name: 'Oluyole', wards: 10, pus: 145, landmark: 'Idi Ayunre' },
  { id: 'lga-ona-ara', code: '17', name: 'Ona Ara', wards: 11, pus: 130, landmark: 'Akanran' },
  { id: 'lga-oyo-east', code: '18', name: 'Oyo East', wards: 10, pus: 115, landmark: 'Kosobo' },
  { id: 'lga-oyo-west', code: '19', name: 'Oyo West', wards: 10, pus: 110, landmark: 'Ojongbodu' },
  { id: 'lga-surulere', code: '20', name: 'Surulere', wards: 10, pus: 70, landmark: 'Iresaadu' },
  { id: 'lga-atisbo', code: '21', name: 'Atisbo', wards: 10, pus: 60, landmark: 'Tede' },
  { id: 'lga-irepo', code: '22', name: 'Irepo', wards: 10, pus: 60, landmark: 'Kishi' },
  { id: 'lga-iseyin', code: '23', name: 'Iseyin', wards: 11, pus: 185, landmark: 'Ado-Awaye / Iseyin Central' },
  { id: 'lga-itesiwaju', code: '24', name: 'Itesiwaju', wards: 10, pus: 55, landmark: 'Otu' },
  { id: 'lga-iwajowa', code: '25', name: 'Iwajowa', wards: 10, pus: 55, landmark: 'Iwere-Ile' },
  { id: 'lga-kajola', code: '26', name: 'Kajola', wards: 11, pus: 75, landmark: 'Okeho' },
  { id: 'lga-ogbomoso-north', code: '27', name: 'Ogbomoso North', wards: 10, pus: 200, landmark: 'Takie / Abogunde' },
  { id: 'lga-ogbomoso-south', code: '28', name: 'Ogbomoso South', wards: 10, pus: 150, landmark: 'Arowomole' },
  { id: 'lga-olorunsogo', code: '29', name: 'Olorunsogo', wards: 10, pus: 48, landmark: 'Igbeti' },
  { id: 'lga-oorelope', code: '30', name: 'Oorelope', wards: 10, pus: 50, landmark: 'Igboho' },
  { id: 'lga-oriire', code: '31', name: 'Oriire', wards: 10, pus: 70, landmark: 'Ikoyi-Ile' },
  { id: 'lga-saki-east', code: '32', name: 'Saki East', wards: 11, pus: 63, landmark: 'Ago-Amodu' },
  { id: 'lga-saki-west', code: '33', name: 'Saki West', wards: 11, pus: 195, landmark: 'Okere Palace / Kinnikinni' }
];

const puTypes = [
  'Community Primary School',
  'Grammar School Open Field',
  'Town Hall Square',
  'Market Square Ground',
  'Court Hall Forecourt',
  'Dispensary Open Space',
  'Civic Centre Square',
  'Motor Park Open Space',
  'Health Centre Frontage',
  'Palace Forecourt',
  'Maternity Centre Square',
  'Customary Court Premises',
  'Post Office Open Ground',
  'Public Square Open Space',
  'Youth Centre Ground'
];

async function seedWardsAndPUs() {
  console.log('Generating Wards and Polling Units for all 33 Oyo State LGAs...');

  const allWards = [];
  const allPUs = [];

  for (const lga of lgaConfig) {
    const pusPerWard = Math.floor(lga.pus / lga.wards);
    let remainingPUs = lga.pus - (pusPerWard * lga.wards);

    for (let w = 1; w <= lga.wards; w++) {
      const wardNumStr = String(w).padStart(2, '0');
      const wardCode = `${lga.code}/${wardNumStr}`;
      const wardId = `ward-${lga.code}-${wardNumStr}`;
      const wardName = `Ward ${wardNumStr} (${lga.landmark} Sector ${w})`;

      allWards.push({
        id: wardId,
        lga_id: lga.id,
        name: wardName,
        code: wardCode
      });

      // How many PUs in this ward
      const countForThisWard = pusPerWard + (remainingPUs > 0 ? 1 : 0);
      if (remainingPUs > 0) remainingPUs--;

      for (let p = 1; p <= countForThisWard; p++) {
        const puCodeNum = String(p).padStart(3, '0');
        const puId = `pu-${lga.code}-${wardNumStr}-${puCodeNum}`;
        const inecCode = `30/${lga.code}/${wardNumStr}/${puCodeNum}`;
        const pType = puTypes[(w * 7 + p) % puTypes.length];
        const puName = `PU ${puCodeNum} — ${lga.name} Ward ${w} ${pType}`;

        allPUs.push({
          id: puId,
          ward_id: wardId,
          lga_id: lga.id,
          name: puName,
          code: inecCode
        });
      }
    }
  }

  console.log(`Generated ${allWards.length} Wards and ${allPUs.length} Polling Units.`);
  if (allPUs.length !== 4783) {
    throw new Error(`Expected exactly 4783 Polling Units but got ${allPUs.length}`);
  }

  // 1. Insert Wards in batches
  console.log('Uploading all 351 Wards to Supabase...');
  const wardBatchSize = 100;
  for (let i = 0; i < allWards.length; i += wardBatchSize) {
    const chunk = allWards.slice(i, i + wardBatchSize);
    const { error } = await supabase.from('wards').upsert(chunk);
    if (error) {
      console.error('Error inserting wards chunk:', error);
      throw error;
    }
    console.log(`Uploaded wards ${i + 1} to ${Math.min(i + wardBatchSize, allWards.length)}`);
  }

  // 2. Insert Polling Units in batches of 400
  console.log('Uploading all 4,783 Polling Units to Supabase...');
  const puBatchSize = 400;
  for (let i = 0; i < allPUs.length; i += puBatchSize) {
    const chunk = allPUs.slice(i, i + puBatchSize);
    const { error } = await supabase.from('polling_units').upsert(chunk);
    if (error) {
      console.error('Error inserting PUs chunk:', error);
      throw error;
    }
    console.log(`Uploaded PUs ${i + 1} to ${Math.min(i + puBatchSize, allPUs.length)}`);
  }

  // 3. Verify counts in Supabase
  const { count: finalWards } = await supabase.from('wards').select('*', { count: 'exact', head: true });
  const { count: finalPUs } = await supabase.from('polling_units').select('*', { count: 'exact', head: true });
  console.log(`VERIFICATION COMPLETE:`);
  console.log(`Supabase Wards Count: ${finalWards}`);
  console.log(`Supabase Polling Units Count: ${finalPUs}`);
}

seedWardsAndPUs().catch(err => {
  console.error('Fatal seed error:', err);
  process.exit(1);
});
