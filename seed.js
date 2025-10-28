// seed.js — simple CSV importer for resources.csv
const fs = require('fs');
const parse = require('csv-parse/lib/sync');
require('dotenv').config();
const { Pool } = require('pg');


(async () => {
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const csvPath = './resources.csv';


if (!fs.existsSync(csvPath)) {
console.error('Missing resources.csv in backend folder. Place CSV with headers: name,category,description,address,city,phone,email,website,tags');
process.exit(1);
}


const csv = fs.readFileSync(csvPath);
const rows = parse(csv, { columns: true, skip_empty_lines: true });


for (const r of rows) {
const tagsArr = r.tags ? r.tags.split('|').map(t => t.trim()).filter(Boolean) : null;
try {
await pool.query(
`INSERT INTO resources (name, category, description, address, city, phone, email, website, tags) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
[r.name, r.category, r.description || null, r.address || null, r.city || 'Ottawa', r.phone || null, r.email || null, r.website || null, tagsArr]
);
} catch (e) {
console.error('failed to insert row', r.name, e.message);
}
}


console.log('seeded');
process.exit(0);
})();