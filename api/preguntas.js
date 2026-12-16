export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  const { texto } = req.body;
  if (!texto || texto.length < 50) {
    return res.status(400).json({ error: 'El texto es muy corto' });
  }

  const recorte = texto.slice(0, 30000);

  const prompt = `Sos un tutor que prepara repasos rápidos para un examen.
A partir del siguiente material, armá 10 preguntas de opción múltiple en español.
Cada pregunta tiene 4 opciones, una sola correcta.
Respondé SOLO con JSON válido, sin texto extra, con este formato:
[{"pregunta":"...","opciones":["...","...","...","..."],"correcta":0,"explicacion":"..."}]
Donde "correcta" es el número de la opción correcta (0 a 3).

MATERIAL:
${recorte}`;

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-5',
        max_tokens: 4000,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    const data = await r.json();
    const salida = data.content[0].text;
    const json = salida.slice(salida.indexOf('['), salida.lastIndexOf(']') + 1);
    res.status(200).json(JSON.parse(json));
  } catch (e) {
    res.status(500).json({ error: 'No se pudieron generar las preguntas' });
  }
}
