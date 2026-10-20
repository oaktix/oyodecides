const fs = require('fs');
const path = require('path');

const replacements = [
  {
    from: /https:\/\/images\.unsplash\.com\/photo-1534528741775-53994a69daeb\?[^'"]+/g,
    to: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487655/oyo_election_monitor/field_agent_observer_female.jpg'
  },
  {
    from: /https:\/\/images\.unsplash\.com\/photo-1507003211169-0a1dd7228f2d\?[^'"]+/g,
    to: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487655/oyo_election_monitor/field_agent_observer_male.jpg'
  },
  {
    from: /https:\/\/images\.unsplash\.com\/photo-1568667256549-094345857637\?[^'"]+/g,
    to: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487654/oyo_election_monitor/ec8a_result_sheet_certified.jpg'
  },
  {
    from: /https:\/\/images\.unsplash\.com\/photo-1589829545856-d10d557cf95f\?[^'"]+/g,
    to: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487656/oyo_election_monitor/ec8a_result_sheet_audit_2.jpg'
  },
  {
    from: /https:\/\/images\.unsplash\.com\/photo-1450133064473-71024230f91b\?[^'"]+/g,
    to: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487654/oyo_election_monitor/ec8a_result_sheet_certified.jpg'
  }
];

function processDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== '.next') {
        processDir(fullPath);
      }
    } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
      let content = fs.readFileSync(fullPath, 'utf8');
      let changed = false;
      for (const r of replacements) {
        if (r.from.test(content)) {
          content = content.replace(r.from, r.to);
          changed = true;
        }
      }
      if (changed) {
        fs.writeFileSync(fullPath, content, 'utf8');
        console.log('Migrated to Cloudinary:', fullPath);
      }
    }
  }
}

processDir(path.resolve('./src'));
console.log('Image migration to Cloudinary complete!');
