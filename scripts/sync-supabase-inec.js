const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const envPath = path.join(__dirname, '..', '.env.local');
const envContent = fs.readFileSync(envPath, 'utf8');
const env = {};
for (const line of envContent.split('\n')) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const eqIdx = trimmed.indexOf('=');
  if (eqIdx !== -1) {
    const k = trimmed.slice(0, eqIdx).trim();
    const v = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
    env[k] = v;
  }
}

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
const hierarchy = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'data', 'oyo-inec-2023-hierarchy.json'), 'utf8'));

// Supabase LGA mapping. `code` is the INEC code (30/LGA); `lgaIndex` is only used inside row IDs
const supabaseLgas = [
  { id: 'lga-ibadan-north', name: 'Ibadan North', code: '30/06', folderNum: '06', lgaIndex: '01' },
  { id: 'lga-ibadan-ne', name: 'Ibadan North-East', code: '30/07', folderNum: '07', lgaIndex: '02' },
  { id: 'lga-ibadan-nw', name: 'Ibadan North-West', code: '30/08', folderNum: '08', lgaIndex: '03' },
  { id: 'lga-ibadan-se', name: 'Ibadan South-East', code: '30/09', folderNum: '09', lgaIndex: '04' },
  { id: 'lga-ibadan-sw', name: 'Ibadan South-West', code: '30/10', folderNum: '10', lgaIndex: '05' },
  { id: 'lga-ido', name: 'Ido', code: '30/14', folderNum: '14', lgaIndex: '06' },
  { id: 'lga-ibarapa-central', name: 'Ibarapa Central', code: '30/11', folderNum: '11', lgaIndex: '07' },
  { id: 'lga-ibarapa-east', name: 'Ibarapa East', code: '30/12', folderNum: '12', lgaIndex: '08' },
  { id: 'lga-ibarapa-north', name: 'Ibarapa North', code: '30/13', folderNum: '13', lgaIndex: '09' },
  { id: 'lga-afijio', name: 'Afijio', code: '30/01', folderNum: '01', lgaIndex: '10' },
  { id: 'lga-akinyele', name: 'Akinyele', code: '30/02', folderNum: '02', lgaIndex: '11' },
  { id: 'lga-atiba', name: 'Atiba', code: '30/03', folderNum: '03', lgaIndex: '12' },
  { id: 'lga-egbeda', name: 'Egbeda', code: '30/05', folderNum: '05', lgaIndex: '13' },
  { id: 'lga-lagelu', name: 'Lagelu', code: '30/20', folderNum: '20', lgaIndex: '14' },
  { id: 'lga-ogo-oluwa', name: 'Ogo Oluwa', code: '30/23', folderNum: '23', lgaIndex: '15' },
  { id: 'lga-oluyole', name: 'Oluyole', code: '30/25', folderNum: '25', lgaIndex: '16' },
  { id: 'lga-ona-ara', name: 'Ona Ara', code: '30/26', folderNum: '26', lgaIndex: '17' },
  { id: 'lga-oyo-east', name: 'Oyo East', code: '30/29', folderNum: '29', lgaIndex: '18' },
  { id: 'lga-oyo-west', name: 'Oyo West', code: '30/30', folderNum: '30', lgaIndex: '19' },
  { id: 'lga-surulere', name: 'Surulere', code: '30/33', folderNum: '33', lgaIndex: '20' },
  { id: 'lga-atisbo', name: 'Atisbo', code: '30/04', folderNum: '04', lgaIndex: '21' },
  { id: 'lga-irepo', name: 'Irepo', code: '30/15', folderNum: '15', lgaIndex: '22' },
  { id: 'lga-iseyin', name: 'Iseyin', code: '30/16', folderNum: '16', lgaIndex: '23' },
  { id: 'lga-itesiwaju', name: 'Itesiwaju', code: '30/17', folderNum: '17', lgaIndex: '24' },
  { id: 'lga-iwajowa', name: 'Iwajowa', code: '30/18', folderNum: '18', lgaIndex: '25' },
  { id: 'lga-kajola', name: 'Kajola', code: '30/19', folderNum: '19', lgaIndex: '26' },
  { id: 'lga-ogbomoso-north', name: 'Ogbomoso North', code: '30/21', folderNum: '21', lgaIndex: '27' },
  { id: 'lga-ogbomoso-south', name: 'Ogbomoso South', code: '30/22', folderNum: '22', lgaIndex: '28' },
  { id: 'lga-olorunsogo', name: 'Olorunsogo', code: '30/24', folderNum: '24', lgaIndex: '29' },
  { id: 'lga-oorelope', name: 'Oorelope', code: '30/27', folderNum: '27', lgaIndex: '30' },
  { id: 'lga-oriire', name: 'Oriire', code: '30/28', folderNum: '28', lgaIndex: '31' },
  { id: 'lga-saki-east', name: 'Saki East', code: '30/31', folderNum: '31', lgaIndex: '32' },
  { id: 'lga-saki-west', name: 'Saki West', code: '30/32', folderNum: '32', lgaIndex: '33' },
];

async function syncSupabase() {
  console.log('--- 1. PREPARING AUTHENTIC WARDS & POLLING UNITS ---');

  const wardsToUpsert = [];
  const pusToInsert = [];

  for (const slga of supabaseLgas) {
    const hLga = hierarchy.find(h => h.code === slga.folderNum);
    if (!hLga) {
      console.error(`Missing hierarchy for ${slga.folderNum}`);
      continue;
    }

    for (let wIdx = 0; wIdx < hLga.wards.length; wIdx++) {
      const hWard = hLga.wards[wIdx];
      const wardCodePad = String(wIdx + 1).padStart(2, '0');
      const wardId = `ward-${slga.lgaIndex}-${wardCodePad}`;

      wardsToUpsert.push({
        id: wardId,
        lga_id: slga.id,
        name: hWard.name,
        code: `30/${slga.folderNum}/${hWard.code}`,
        created_at: new Date().toISOString()
      });

      for (const hPu of hWard.pollingUnits) {
        pusToInsert.push({
          id: `pu-${slga.lgaIndex}-${wardCodePad}-${hPu.code}`,
          ward_id: wardId,
          lga_id: slga.id,
          name: hPu.name,
          code: `30/${slga.folderNum}/${hWard.code}/${hPu.code}`,
          created_at: new Date().toISOString()
        });
      }
    }
  }

  console.log(`Prepared ${wardsToUpsert.length} Wards and ${pusToInsert.length} Polling Units.`);

  console.log('--- 2. UPDATING WARDS IN SUPABASE ---');
  // Upsert in batches of 50
  for (let i = 0; i < wardsToUpsert.length; i += 50) {
    const batch = wardsToUpsert.slice(i, i + 50);
    const { error } = await supabase.from('wards').upsert(batch, { onConflict: 'id' });
    if (error) {
      console.error(`Error upserting wards batch ${i}:`, error);
      process.exit(1);
    }
  }
  console.log('All 351 Wards updated successfully in Supabase!');

  console.log('--- 3. CLEARING OLD POLLING UNITS IN SUPABASE ---');
  const { error: delErr } = await supabase.from('polling_units').delete().neq('id', '___non_existent___');
  if (delErr) {
    console.error('Error clearing old polling units:', delErr);
    process.exit(1);
  }
  console.log('Old polling units cleared.');

  console.log('--- 4. INSERTING AUTHENTIC POLLING UNITS IN SUPABASE ---');
  const chunkSize = 500;
  for (let i = 0; i < pusToInsert.length; i += chunkSize) {
    const chunk = pusToInsert.slice(i, i + chunkSize);
    const { error: insErr } = await supabase.from('polling_units').insert(chunk);
    if (insErr) {
      console.error(`Error inserting polling units chunk ${i} - ${i + chunk.length}:`, insErr);
      process.exit(1);
    }
    console.log(`Inserted ${Math.min(i + chunkSize, pusToInsert.length)} / ${pusToInsert.length} Polling Units...`);
  }

  console.log('--- 5. VERIFYING SUPABASE FINAL COUNTS ---');
  const { count: finalWardCount } = await supabase.from('wards').select('*', { count: 'exact', head: true });
  const { count: finalPuCount } = await supabase.from('polling_units').select('*', { count: 'exact', head: true });

  console.log(`Verified in Supabase: Wards = ${finalWardCount}, Polling Units = ${finalPuCount}`);
}

syncSupabase();
