export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  const { texto } = req.body;
  if (!texto || texto.length < 50) {
    return res.status(400).json({ error: 'El texto es muy corto' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'Falta la variable GEMINI_API_KEY en Vercel' });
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
    const modelo = 'gemini-flash-lite-latest';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`;

    const r = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' }
      })
    });

    const data = await r.json();

    if (!r.ok) {
      const detalle = data && data.error && data.error.message ? data.error.message : 'sin detalle';
      return res.status(500).json({ error: 'Google dijo (' + r.status + '): ' + detalle });
    }

    const salida = data.candidates[0].content.parts[0].text;
    const json = salida.slice(salida.indexOf('['), salida.lastIndexOf(']') + 1);
    res.status(200).json(JSON.parse(json));
  } catch (e) {
    res.status(500).json({ error: 'Falló el servidor: ' + e.message });
  }
}
