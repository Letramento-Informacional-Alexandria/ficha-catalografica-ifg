/**
 * Proxy de IA para o Gerador de Ficha Catalográfica do IFG (Cloudflare Worker).
 *
 * Por que existe: a chave da API não pode ficar no index.html, porque qualquer
 * visitante a veria. O Worker guarda a chave como segredo, monta a pergunta de
 * classificação no servidor (assim ninguém o usa como IA genérica) e devolve só
 * o JSON da CDD.
 *
 * Variáveis do Worker (Settings → Variables and Secrets):
 *   ANTHROPIC_API_KEY  (segredo, obrigatório)  chave criada em console.anthropic.com
 *   ALLOWED_ORIGIN     (texto, obrigatório)    ex.: https://seu-usuario.github.io
 *   MODEL              (texto, opcional)       padrão: claude-haiku-5-5
 */
export default {
  async fetch(request, env) {
    const origin = env.ALLOWED_ORIGIN || '';
    const cors = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'POST') return json({ erro: 'Use POST.' }, 405, cors);
    if (origin && request.headers.get('Origin') !== origin) return json({ erro: 'Origem não permitida.' }, 403, cors);

    let d;
    try { d = await request.json(); } catch { return json({ erro: 'JSON inválido.' }, 400, cors); }
    const t = (v, n) => String(v ?? '').slice(0, n);
    const titulo = t(d.titulo, 400), subtitulo = t(d.subtitulo, 400), resumo = t(d.resumo, 4000), curso = t(d.curso, 200);
    const palavras = Array.isArray(d.palavras) ? d.palavras.slice(0, 5).map(p => t(p, 80)) : [];
    if (!titulo) return json({ erro: 'Informe o título.' }, 400, cors);

    const prompt = `Você é bibliotecário(a) catalogador(a) de uma biblioteca acadêmica brasileira.
Atribua o número da Classificação Decimal de Dewey (CDD, 23ª edição) ao trabalho acadêmico abaixo, conforme o ASSUNTO PRINCIPAL (não apenas o curso).
Use notação com até 3 casas decimais após o ponto, quando houver base para isso. Se o assunto cruzar áreas, priorize o enfoque principal.

Título: ${titulo}${subtitulo ? ' : ' + subtitulo : ''}
Palavras-chave: ${palavras.join('; ') || '(não informadas)'}
Curso: ${curso}
Resumo: ${resumo || '(não informado)'}

Responda SOMENTE com JSON neste formato:
{"cdd":"624.1","classe":"descrição da classe em português","justificativa":"uma ou duas frases","alternativas":[{"cdd":"...","classe":"..."},{"cdd":"...","classe":"..."}]}`;

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: env.MODEL || 'claude-haiku-5-5',
        max_tokens: 600,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!r.ok) return json({ erro: 'Falha na IA.', status: r.status }, 502, cors);
    const out = await r.json();
    const text = (out.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    return json({ text }, 200, cors);
  },
};

function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), { status, headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' } });
}
