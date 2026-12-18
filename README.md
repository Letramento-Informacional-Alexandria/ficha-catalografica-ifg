# Gerador de Ficha Catalográfica – IFG

Gerador de ficha catalográfica para trabalhos acadêmicos do Instituto Federal de Goiás, no padrão AACR2 / NBR 14724 e com classificação CDD. Ele inclui os cursos presenciais de todos os câmpus e os cursos EaD ofertados em parceria com a Universidade Aberta do Brasil (UAB).

- **Cutter automático:** usa a tabela Cutter-Sanborn de três algarismos (12.329 entradas). O código é a inicial do sobrenome, o número da tabela e a 1ª letra do título sem artigo. Exemplo: Silva + "Mobilidade urbana…" = **S586m**.
- **CDD somente pelo assunto, com IA:** não há CDD automática por curso. A IA lê título, subtítulo, resumo e palavras-chave (com o curso só como contexto) e sugere o número da CDD (23ª ed.), com justificativa e alternativas. A pessoa também pode digitar o número.
- **PDF e Word (.docx)** em A4, com a ficha no quadro de 12,5 × 7,5 cm no pé da página, gerados no próprio navegador (jsPDF e JSZip, via cdnjs). No Word, todo o texto da ficha continua editável.

> Ferramenta não oficial. A CDD sugerida e o código Cutter devem ser conferidos pela biblioteca do câmpus.

## Arquivos

| Arquivo | Para quê |
|---|---|
| `index.html` | a página inteira (formulário, ficha, PDF) |
| `cutter.csv` | tabela Cutter-Sanborn (precisa ficar na mesma pasta do `index.html`) |
| `worker.js` | proxy opcional para a IA (Cloudflare Worker), veja abaixo |
| `LICENSE-cutter-table.txt` | licença MIT da tabela Cutter |

## 1. Publicar no GitHub Pages

1. Crie um repositório no GitHub, por exemplo `ficha-catalografica-ifg`.
2. Envie `index.html`, `cutter.csv`, `README.md` e `LICENSE-cutter-table.txt` para a raiz, pelo botão **Add file → Upload files**. O `worker.js` não precisa ir para o site.
3. Abra **Settings → Pages**. Em **Source**, escolha **Deploy from a branch**, depois a branch `main` e a pasta `/ (root)`, e clique em **Save**.
4. Em um ou dois minutos o site estará em `https://SEU-USUARIO.github.io/ficha-catalografica-ifg/`.

Abrir o `index.html` direto do computador (dando dois cliques) não carrega a tabela Cutter, porque o navegador bloqueia a leitura de arquivos locais. Publicado no GitHub Pages ou em outro servidor, funciona normalmente.

## 2. Ligar a IA para a CDD (opcional)

O site funciona **sem configurar nada**. Nesse modo, o botão "Sugerir CDD com IA" mostra os botões **Abrir no Claude**, **Abrir no ChatGPT** e **Copiar pergunta**, com a pergunta já montada. A pessoa vê a resposta na IA e cola o número no campo CDD. Não há custo para quem hospeda.

Para que a sugestão apareça **direto na página**, é preciso um intermediário que guarde a chave da API. A chave **nunca** pode ficar no `index.html`, porque qualquer visitante a veria. O `worker.js` faz esse papel no Cloudflare Workers, que tem plano gratuito:

1. Crie uma chave de API em <https://console.anthropic.com>. O uso é cobrado por consulta, em valores baixos com o modelo Haiku.
2. No painel da Cloudflare, abra **Workers & Pages → Create → Worker**, cole o conteúdo de `worker.js` e publique.
3. No Worker, abra **Settings → Variables and Secrets** e crie:
   - `ANTHROPIC_API_KEY` (tipo **Secret**): a sua chave;
   - `ALLOWED_ORIGIN`: o endereço do seu site, ex.: `https://seu-usuario.github.io` (sem barra no final);
   - `MODEL` (opcional): padrão `claude-haiku-5-5`.
4. Copie o endereço do Worker (ex.: `https://ficha-ia.seu-usuario.workers.dev`) e coloque no início do script do `index.html`:
   ```js
   const IA_ENDPOINT='https://ficha-ia.seu-usuario.workers.dev';
   ```
5. Envie o `index.html` atualizado para o GitHub.

O Worker monta a pergunta no servidor e aceita só os campos do trabalho. Assim ele não pode ser usado como IA genérica por terceiros. Para um limite extra de gasto, defina um teto mensal no console da Anthropic.

## 3. Atualizar os dados

Tudo fica no `<script>` no final do `index.html`:

| O quê | Onde | Formato |
|---|---|---|
| Endereço da IA | `const IA_ENDPOINT` | URL do Worker, ou `''` |
| Cursos presenciais | `const RAW` | `NÍVEL\|Câmpus\|Curso 1;Curso 2` |
| Cursos EaD / UAB | `const EAD` | `NÍVEL\|Curso\|1` (1 = parceria UAB) |
| Polos EaD | `const POLOS` | lista de nomes |
| Cidades com nome diferente do câmpus | `const CITY` | `'Câmpus':'Cidade'` |

Códigos de nível: `TI` técnico integrado, `EJA` técnico integrado EJA, `TS` subsequente, `QP` qualificação profissional, `T` tecnologia, `L` licenciatura, `B` bacharelado, `E` especialização, `MP` mestrado profissional, `MA` mestrado acadêmico, `DP` doutorado profissional.

## Como o Cutter é calculado

1. Usa o último sobrenome do autor principal, ignorando Filho, Júnior, Neto e Sobrinho. Acentos são removidos.
2. Procura na tabela a última entrada menor ou igual a "Sobrenome, Prenome", que é o método Cutter-Sanborn.
3. Junta a inicial do sobrenome, o número e a 1ª letra do título (ignorando os artigos iniciais o, a, os, as, um, uma…).

Exemplos conferidos: Alves = A474, Rabelo = R114, Silva = S586, Borges = B732, Dickens = D548.

## Créditos e fontes

- Tabela Cutter-Sanborn: [veralvx/cutter-sanborn-table](https://github.com/veralvx/cutter-sanborn-table), licença MIT (veja `LICENSE-cutter-table.txt`).
- Lista de cursos: Guia de Cursos do IFG (cursos.ifg.edu.br) e editais EaD/UAB publicados em selecao.ifg.edu.br.
- Geração de PDF: [jsPDF](https://github.com/parallax/jsPDF), licença MIT.
- Geração do Word: [JSZip](https://github.com/Stuk/jszip), licença MIT ou GPLv3.
