-- Aligns LGA, ward and LGA election codes with the INEC polling unit codes (30/LGA/WARD/PU).
-- Example: Saki East OY/32 -> 30/31, its ward 32/09 -> 30/31/09.
-- Only labels change. IDs, polling units, agents and results are not touched. Safe to re-run.
BEGIN;

UPDATE lgas l SET code = p.code
FROM (SELECT lga_id, MIN(LEFT(code, 5)) AS code FROM polling_units GROUP BY lga_id) p
WHERE p.lga_id = l.id;

UPDATE wards w SET code = p.code
FROM (SELECT ward_id, MIN(LEFT(code, 8)) AS code FROM polling_units GROUP BY ward_id) p
WHERE p.ward_id = w.id;

UPDATE elections SET constituency_code = '30/06' WHERE id = 'elec-oyo-lg-ibadan-north-2027';
UPDATE elections SET constituency_code = '30/31' WHERE id = 'elec-oyo-lg-saki-east-2027';

COMMIT;
