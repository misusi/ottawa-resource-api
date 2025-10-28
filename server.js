require('dotenv').config();
base += ` ORDER BY name LIMIT $${params.length - 1} OFFSET $${params.length}`;


const { rows } = await query(base, params);
res.json(rows);
} catch (err) {
console.error(err);
res.status(500).json({ error: 'internal' });
}
});


// GET /resources/:id
app.get('/resources/:id', async (req, res) => {
try {
const { rows } = await query('SELECT * FROM resources WHERE id=$1', [req.params.id]);
if (!rows[0]) return res.status(404).json({ error: 'not found' });
res.json(rows[0]);
} catch (err) {
console.error(err);
res.status(500).json({ error: 'internal' });
}
});


// Optional: get or generate one-line summary (cached in summary column)
app.get('/resources/:id/summary', async (req, res) => {
try {
const id = req.params.id;
const { rows } = await query('SELECT id, name, description, summary FROM resources WHERE id=$1', [id]);
if (!rows[0]) return res.status(404).json({ error: 'not found' });
const resource = rows[0];
if (resource.summary) return res.json({ summary: resource.summary, cached: true });


if (!process.env.OPENAI_API_KEY) return res.status(400).json({ error: 'openai_api_key_missing' });


const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const text = resource.description || resource.name;
const prompt = `Summarize this resource in one concise sentence for a busy social worker:\n\n${text}`;


const resp = await client.chat.completions.create({
model: 'gpt-4o-mini',
messages: [{ role: 'user', content: prompt }],
max_tokens: 80
});


const summary = resp.choices?.[0]?.message?.content?.trim();
if (summary) {
// cache it (best-effort)
try {
await query('UPDATE resources SET summary=$1 WHERE id=$2', [summary, id]);
} catch (e) {
console.warn('failed to write summary cache', e);
}
}


res.json({ summary, cached: false });
} catch (err) {
console.error(err);
res.status(500).json({ error: 'internal' });
}
});


const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`api listening on ${port}`));