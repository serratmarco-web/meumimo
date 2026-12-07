# MeuMimo Pet 🐾
PWA simples para as marcações do seu pet (banho, tosa, vacina, vermífugo, consultas). Sem servidor: os dados ficam no aparelho (localStorage). Funciona offline depois da primeira abertura.

## Publicar no GitHub Pages
1. Crie um repositório (ex.: `meupet`) e suba **todos** os arquivos desta pasta na raiz.
2. No repositório: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, branch `main`, pasta `/ (root)`, **Save**.
3. Em ~1 minuto o app abre em `https://SEU-USUARIO.github.io/meupet/`.
4. No celular: abra o link → **Instalar app** (Android/Chrome) ou **Compartilhar → Adicionar à Tela de Início** (iPhone/Safari).

Todos os caminhos são relativos, então funciona em subpasta do github.io.

## Atualizando
Ao mudar arquivos, aumente a versão em `sw.js` (`const V = 'meupet-v2'`) para o app instalado pegar a novidade.

## Telas
- **Agenda:** bloco no topo, próxima marcação, lista, histórico e botão Nova na barra de baixo, em todas as áreas. O bloco do topo é um acordeão (começa fechado) com atrasos, aviso, remédios do dia e Clubinho do pet selecionado; com um item só, ele aparece direto. Cada atraso tem ícones para **Concluir** e **Reagendar**, e **Reagendar** também está nas opções da marcação. No histórico há **Agendar de novo**. Em "Todos", o Clubinho só aparece no aviso quando pede atenção. O backup só aparece quando pede atenção.
- **Saúde:** vacinas, documentos, remédios, peso e ficha para o veterinário.
- **Mais:** Clubinho, gastos, contatos, perfil, novo pet, ajustes e backup.
- Formulários pedem confirmação antes de descartar. O botão Voltar do Android volta ou fecha a tela interna.

## Salvamento e backup
- Se o aparelho não conseguir gravar, um aviso fixo aparece e nenhuma mensagem de sucesso é mostrada.
- O backup só conta como feito quando você confirma que o arquivo está salvo. Backup sem anexos não conta.
- Antes de importar, dá para gerar um backup dos dados atuais.

## Troca de pet
- Toque no nome, no topo, para escolher um pet ou "Todos".
- As observações do pet aparecem em Saúde, no perfil e nos detalhes de cada marcação.

## Dados
- Clubinho: toque no card 👑 para informar plano, mensalidade, usos por mês e data da assinatura; marque cada mensalidade como paga. O "X de N usos" conta só as marcações do Clubinho concluídas no mês; as ainda não concluídas aparecem como "+1 agendada" (barra com contorno) e entram no aviso "acima do plano".
- Perfil → **Exportar backup** gera um `.json`; **Importar** restaura em outro aparelho.
- Carteirinha de vacinação (por pet): vacina, aplicação, próximo reforço, clínica, lote e anexos. Avisa reforço atrasado ou nos próximos 30 dias, e entra no backup.
- Anexos (fotos e PDFs, até 10 MB cada): no cartão **Receitas e documentos** da tela principal (com filtro por tipo) ou em uma marcação (⋮ → **Receitas e anexos**, ou toque no clipe). Ficam no aparelho (IndexedDB), não vão para o GitHub.
- O backup `.json` inclui os anexos. Importar um backup com anexos substitui os atuais; um backup antigo, sem anexos, mantém os atuais.
- Excluir uma marcação mantém os anexos no perfil do pet. Remover o pet apaga os anexos dele.
- Limpar os dados do site apaga tudo. Faça backup de vez em quando.
- Lembrete de backup: aparece se nunca exportou ou após 30 dias. **Depois** adia por 7 dias.
- Importar um backup pede confirmação e recusa arquivos com identificadores ou datas inválidos.
- Ao excluir uma marcação, há 7 segundos para **Desfazer**.
- A Agenda mostra um aviso único, de todos os pets, com reforços (atrasados e em até 30 dias), mensalidades (atrasadas ou a vencer em até 3 dias) e marcações atrasadas, de hoje e de amanhã que não estejam na lista exibida. Com mais de um item, o toque abre a lista "Avisos". Não há mais pop-up na abertura.
- **Gastos:** soma marcações concluídas, Táxi Dog e mensalidades pagas, no mês de referência. Em marcações do Clubinho o valor não soma (vale a mensalidade). Mensalidades pagas antes da v18 usam o valor atual do plano.
- **Busca:** no Histórico, por tipo, local, observação ou data.
- **Repetição:** 2, 3, 6 meses e 1 ano seguem o calendário; as demais contam dias.
- **Remédios:** exporte os lembretes para o calendário. Alterar no app não muda o que já foi salvo lá.
- **Peso:** um registro por dia, com gráfico. Mudar o peso no perfil cria o registro do dia.
- **Ficha vet:** PDF gerado no próprio aparelho, com dados do pet, observações, vacinas e medicamentos em tabelas, gráfico de peso, espaço para anotações do veterinário e rodapé com número de página.
- **Contatos:** ligar ou abrir o WhatsApp (sem "+", números com DDD recebem o 55).
- Cada aparelho/navegador tem seus próprios dados.
