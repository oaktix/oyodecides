const fs = require('fs');
const src = fs.readFileSync('src/data/review-results.ts', 'utf8');

// Find all result objects: from "  {    id: 'review-res-NNNN'," to the matching "  },"
const results = [];
const regex = /  \{\s*id: 'review-res-(\d+)',[\s\S]*?^  \},/mg;
let match;
while ((match = regex.exec(src)) !== null) {
  results.push(match[0]);
}

console.log('Extracted ' + results.length + ' results');

// Convert TS object literal to JSON
function tsObjToJson(tsStr) {
  let s = tsStr.replace(/,\s*$/, '');
  // Quote unquoted keys
  s = s.replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":');
  // Replace single-quoted strings with double-quoted
  s = s.replace(/'([^']*)'/g, '"$1"');
  // Remove trailing commas before } or ]
  s = s.replace(/,\s*}/g, '}');
  s = s.replace(/,\s*]/g, ']');
  return s;
}

const jsonResults = results.map(r => tsObjToJson(r));
const jsonArray = '[' + jsonResults.join(',') + ']';

// Validate JSON
try {
  JSON.parse(jsonArray);
  console.log('Valid JSON');
} catch(e) {
  console.log('JSON parse error:', e.message);
  process.exit(1);
}

// Escape single quotes for SQL
const jsonEscaped = jsonArray.replace(/'/g, "''");

const sql = `-- ============================================================
-- SEED: Review Results for Reviewer Desk (3 PUs per LGA, 1 overvoting per LGA)
-- Total: 99 results (66 clean + 33 overvoting)
-- Run this in Supabase SQL Editor
-- ============================================================

-- Insert review results into the live_submitted_results setting
INSERT INTO system_settings (
  key,
  value,
  description,
  updated_at
) VALUES (
  'live_submitted_results',
  '${jsonEscaped}'::jsonb,
  'Review seed data: 3 polling units per LGA across all 33 Oyo State LGAs (99 results). 1 of 3 per LGA has over-voting (total_votes_cast > accredited_voters) flagged UNDER_REVIEW for Reviewer Desk.',
  NOW()
)
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  description = EXCLUDED.description,
  updated_at = NOW();

-- Verify the load
SELECT 
  key,
  jsonb_array_length(value) as total_results,
  (SELECT count(*) FROM jsonb_array_elements(value) AS elem WHERE (elem->>'has_mathematical_discrepancy')::boolean = true) as overvoting_results,
  (SELECT count(*) FROM jsonb_array_elements(value) AS elem WHERE (elem->>'has_mathematical_discrepancy')::boolean = false) as clean_results
FROM system_settings
WHERE key = 'live_submitted_results';
`;

fs.writeFileSync('supabase/seed-review-results.sql', sql);
console.log('Written supabase/seed-review-results.sql');
const sizeKB = (fs.statSync('supabase/seed-review-results.sql').size / 1024).toFixed(1);
console.log('File size: ' + sizeKB + ' KB');
