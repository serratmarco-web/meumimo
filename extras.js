/* MeuMimo Pet — gastos, medicamentos, peso, ficha para o veterinário e contatos. */
window.MMExtras = function (c) {
  'use strict';
  const { esc, I, uid, today, pad, fshort, nz, save, toast } = c;
  /* Exclui com opção de desfazer; reabre a lista só se ela ainda estiver na tela. */
  const removeUndo = (arr, item, msg, listFn, title, after = () => { }) => {
    const i = arr.indexOf(item); if (i < 0) return; arr.splice(i, 1); after(); save(); c.render(); listFn();
    toast(msg, () => { if (!arr.includes(item)) arr.splice(i, 0, item); after(); save(); c.render(); c.reopen(listFn, title); toast('Restaurado.'); });
  };
  const q = (s, sel) => s.querySelector(sel);
  const on = (s, sel, fn) => s.querySelectorAll(sel).forEach(b => b.addEventListener('click', e => { e.stopPropagation(); fn(b); }));
  const back = (label = 'Fechar') => `<button type="button" class="btn soft block ax-back" data-x="back">${label}</button>`;
  const row = (attr, ic, title, subs) => `<button type="button" class="orow" ${attr}><span class="oi">${ic}</span><span class="grow">${esc(title)}${subs.filter(Boolean).map(t => `<small class="ax-sub">${esc(t)}</small>`).join('')}</span>${I.chev}</button>`;
  const list = (rows, empty) => rows.length ? `<div class="olist">${rows.join('')}</div>` : `<p class="hint ax-empty">${empty}</p>`;
  const field = (label, name, value, extra = '') => `<label class="field"><span>${label}</span><input name="${name}" value="${esc(value || '')}" ${extra}></label>`;
  const formFoot = `<div class="foot"><button type="button" class="btn soft" data-x="cancel">Cancelar</button><button class="btn primary">${I.check} Salvar</button></div>`;
  const delBtn = `<button type="button" class="btn danger block ax-back" data-x="del"><span>Excluir</span></button>`;
  /* Exclusão em dois toques */
  const twoTap = (s, fn) => { let armed = false; on(s, '[data-x=del]', b => { if (!armed) { armed = true; q(b, 'span').textContent = 'Toque de novo para confirmar'; return; } fn(); }); };

  /* ---------- Gastos ---------- */
  function num(v) {
    let t = String(v || '').replace(/R\$|\s/g, '');
    if (!t) return 0;
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
  }
  const brl = n => 'R$ ' + n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  /* Regra: só marcações concluídas. No Clubinho vale a mensalidade paga (o valor da marcação não soma); o táxi soma à parte. */
  function spend(month, petId) {
    const db = c.db(), pets = db.pets.filter(p => !petId || p.id === petId), by = {}; let skipped = 0, bad = 0;
    const add = (cat, p, raw) => { const n = num(raw); if (isNaN(n)) { bad++; return; } if (!n) return; const k = by[cat] || (by[cat] = { total: 0, pets: {} }); k.total += n; k.pets[p.id] = (k.pets[p.id] || 0) + n; };
    pets.forEach(p => {
      db.items.filter(a => a.petId === p.id && a.done && a.date.slice(0, 7) === month).forEach(a => {
        if (a.club) { if (num(a.price) > 0) skipped++; } else add(a.type, p, a.price);
        if (a.taxi) add('Táxi Dog', p, a.taxiPrice);
      });
      if (p.club.paid[month]) { const v = (p.club.paidValue || {})[month]; add('Mensalidade do Clubinho', p, v === undefined ? p.club.price : v); }
    });
    return { by, skipped, bad, pets, total: Object.values(by).reduce((n, k) => n + k.total, 0) };
  }
  function expenses(month = today().slice(0, 7), petId) {
    const db = c.db(); if (petId === undefined) petId = c.viewPet();
    const months = Array.from(new Set([today().slice(0, 7), month].concat(db.items.filter(a => a.done).map(a => a.date.slice(0, 7)), ...db.pets.map(p => Object.keys(p.club.paid))))).sort().reverse();
    const r = spend(month, petId), cats = Object.entries(r.by).sort((a, b) => b[1].total - a[1].total);
    const perPet = r.pets.map(p => [p, cats.reduce((n, [, k]) => n + (k.pets[p.id] || 0), 0)]).filter(x => x[1]);
    const bar = (label, v) => `<div class="xbar"><div><span>${esc(label)}</span><b>${brl(v)}</b></div><i style="width:${r.total ? Math.max(2, v / r.total * 100) : 0}%"></i></div>`;
    const s = c.sheet(`<h3>Gastos</h3><div class="row2 xfilters"><label class="field"><span>Mês</span><select id="xm">${months.map(m => `<option value="${m}" ${m === month ? 'selected' : ''}>${c.mlabel(m)}</option>`).join('')}</select></label>
      <label class="field"><span>Pet</span><select id="xp"><option value="">Todos</option>${db.pets.map(p => `<option value="${p.id}" ${p.id === petId ? 'selected' : ''}>${esc(p.name || 'Pet')}</option>`).join('')}</select></label></div>
      <div class="xtotal"><small>Total do mês</small><b>${brl(r.total)}</b></div>
      ${cats.length ? `<div class="sec">Por tipo</div>${cats.map(([n, k]) => bar(n, k.total)).join('')}` : '<p class="hint ax-empty">Nenhum gasto neste mês.</p>'}
      ${!petId && perPet.length > 1 ? `<div class="sec">Por pet</div>${perPet.map(([p, v]) => bar(p.name || 'Pet', v)).join('')}` : ''}
      <p class="hint xnote">Conta marcações concluídas, Táxi Dog e mensalidades marcadas como pagas, no mês de referência.${r.skipped ? ` ${r.skipped} valor(es) em marcações do Clubinho não somam, para não contar duas vezes.` : ''}${r.bad ? ` ${r.bad} valor(es) não reconhecido(s) ficaram de fora.` : ''}</p>${back()}`);
    q(s, '#xm').addEventListener('change', e => expenses(e.target.value, petId));
    q(s, '#xp').addEventListener('change', e => expenses(month, e.target.value));
    on(s, '[data-x=back]', c.close);
  }

  /* ---------- Medicamentos ---------- */
  const FREQ = [[1, 'Todos os dias'], [2, 'A cada 2 dias'], [7, 'A cada 7 dias'], [15, 'A cada 15 dias'], [30, 'A cada 30 dias']];
  const freqLabel = n => (FREQ.find(f => f[0] === n) || [0, `A cada ${n} dias`])[1];
  const medState = m => m.end && m.end < today() ? 'Encerrado' : m.start > today() ? 'Começa em ' + fshort(m.start) : m.end ? 'Até ' + fshort(m.end) : 'Uso contínuo';
  function meds() {
    const p = c.pet(), l = p.meds.slice().sort((a, b) => (medState(a) === 'Encerrado') - (medState(b) === 'Encerrado') || b.start.localeCompare(a.start));
    const s = c.sheet(`<h3>Medicamentos</h3><p class="hint">${esc(p.name || 'Pet')}</p><button type="button" class="btn primary block lg" data-x="new">${I.plus} Adicionar medicamento</button>
      ${list(l.map(m => row(`data-id="${esc(m.id)}"`, I.pill, m.name, [[m.dose, m.times.join(', ')].filter(Boolean).join(' · '), freqLabel(m.every) + ' · ' + medState(m)])), 'Nenhum medicamento registrado.')}${back()}`);
    on(s, '[data-x=new]', () => medForm()); on(s, '[data-id]', b => medView(b.dataset.id)); on(s, '[data-x=back]', c.close);
  }
  function medView(id) {
    const m = c.pet().meds.find(x => x.id === id); if (!m) return meds();
    const info = [['Dose', m.dose], ['Horários', m.times.join(', ')], ['Frequência', freqLabel(m.every)], ['Início', fshort(m.start)], ['Fim', m.end ? fshort(m.end) : 'Uso contínuo'], ['Observações', m.note]].filter(x => x[1]);
    const n = c.ax.ofItem(m.id).length;
    const s = c.sheet(`<h3>${esc(m.name)}</h3><dl class="v-info">${info.map(x => `<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl>
      <div class="olist">${row('data-x="files"', I.clip, 'Anexos' + (n ? ` (${n})` : ''), [])}${row('data-x="edit"', I.edit, 'Editar', [])}${m.times.length && (!m.end || m.end >= today()) ? row('data-x="ics"', I.cal, 'Lembretes no calendário', []) : ''}</div>
      <p class="hint xnote">Mudanças feitas aqui não alteram lembretes já salvos no calendário. Atualize ou apague por lá.</p>${delBtn}${back('Voltar')}`);
    on(s, '[data-x=files]', () => c.ax.show({ petId: c.pet().id, itemId: m.id, title: m.name, back: () => medView(id) }));
    on(s, '[data-x=edit]', () => medForm(m)); on(s, '[data-x=back]', meds); on(s, '[data-x=ics]', () => medIcs(m));
    twoTap(s, () => removeUndo(c.pet().meds, m, 'Medicamento excluído.', meds, 'Medicamentos'));
  }
  function medForm(m) {
    const p = c.pet(), x = m || { name: '', dose: '', times: [], every: 1, start: today(), end: '', note: '' };
    const s = c.sheet(`<h3>${m ? 'Editar medicamento' : 'Novo medicamento'}</h3><p class="hint">Preencha conforme a receita do veterinário.</p><form id="mf" novalidate>
      ${field('Medicamento', 'name', x.name, 'autocomplete="off"')}${field('Dose', 'dose', x.dose, 'placeholder="Como está na receita"')}
      <div class="field"><span>Horários (até 4)</span><div class="row2">${[0, 1, 2, 3].map(i => `<input type="time" name="t${i}" value="${esc(x.times[i] || '')}" aria-label="Horário ${i + 1}">`).join('')}</div></div>
      <label class="field"><span>Frequência</span><select name="every">${FREQ.map(([v, l]) => `<option value="${v}" ${v === x.every ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <div class="row2">${field('Início', 'start', x.start, 'type="date"')}${field('Fim (opcional)', 'end', x.end, 'type="date"')}</div>
      <label class="field"><span>Observações</span><textarea name="note" rows="2">${esc(x.note)}</textarea></label>${formFoot}</form>`);
    q(s, '#mf').addEventListener('submit', e => {
      e.preventDefault(); const f = e.target.elements;
      const o = { name: f.name.value.trim(), dose: f.dose.value.trim(), times: Array.from(new Set([0, 1, 2, 3].map(i => f['t' + i].value).filter(Boolean))).sort(), every: Number(f.every.value), start: f.start.value, end: f.end.value, note: f.note.value.trim() };
      if (!o.name) return toast('Informe o medicamento.');
      if (!o.start) return toast('Informe a data de início.');
      if (o.end && o.end < o.start) return toast('O fim não pode ser antes do início.');
      if (m) Object.assign(m, o); else p.meds.push(Object.assign({ id: uid() }, o));
      save(); meds(); toast('Medicamento salvo.');
    });
    on(s, '[data-x=cancel]', () => m ? medView(m.id) : meds());
  }
  const icsText = t => String(t).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
  function medIcs(m) {
    const d = s => s.replace(/-/g, ''), stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MeuMimo Pet//PT'];
    m.times.forEach((t, i) => L.push('BEGIN:VEVENT', `UID:${m.id}-${i}@meupet`, `DTSTAMP:${stamp}`, `DTSTART:${d(m.start)}T${t.slice(0, 5).replace(':', '')}00`, 'DURATION:PT15M',
      `RRULE:FREQ=DAILY;INTERVAL=${m.every}${m.end ? `;UNTIL=${d(m.end)}T235959` : ''}`, `SUMMARY:${icsText(`${m.name} — ${c.pet().name}`)}`, `DESCRIPTION:${icsText([m.dose, m.note].filter(Boolean).join('\n') || 'Medicamento')}`,
      'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:Medicamento', 'END:VALARM', 'END:VEVENT'));
    L.push('END:VCALENDAR');
    c.download(`medicamento-${nz(m.name).replace(/\W+/g, '-')}.ics`, L.join('\r\n'), 'text/calendar');
    if (!c.demo) toast('Arquivo de lembretes gerado. Abra-o e confira no calendário.');
  }

  /* ---------- Peso ---------- */
  const kgText = n => String(n).replace('.', ',') + ' kg';
  const wSorted = p => p.weights.slice().sort((a, b) => a.date.localeCompare(b.date));
  const kgNum = v => { const n = Number(String(v || '').replace(/kg/i, '').trim().replace(',', '.')); return n > 0 && n < 2000 ? Math.round(n * 1000) / 1000 : 0; };
  /* Um registro por dia; o mais recente vira o peso do perfil. */
  function setWeight(p, date, kg) {
    const w = p.weights.find(x => x.date === date); if (w) w.kg = kg; else p.weights.push({ id: uid(), date, kg });
    p.weight = String(wSorted(p).pop().kg).replace('.', ',');
  }
  function chart(l) {
    if (l.length < 2) return '<p class="hint ax-empty">O gráfico aparece a partir de dois registros.</p>';
    const t = l.map(w => Date.parse(w.date)), v = l.map(w => w.kg), min = Math.min(...v), max = Math.max(...v), span = max - min || 1;
    const x = i => 8 + (t[i] - t[0]) / (t[t.length - 1] - t[0]) * 304, y = i => max === min ? 60 : 100 - (v[i] - min) / span * 80;
    return `<figure class="xchart"><svg viewBox="0 0 320 120" role="img" aria-label="Peso de ${kgText(v[0])} para ${kgText(v[v.length - 1])}"><polyline points="${l.map((_, i) => x(i).toFixed(1) + ',' + y(i).toFixed(1)).join(' ')}"/>${l.map((_, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(i).toFixed(1)}" r="3.5"/>`).join('')}</svg><figcaption><span>${fshort(l[0].date)}</span><span>mín. ${kgText(min)} · máx. ${kgText(max)}</span><span>${fshort(l[l.length - 1].date)}</span></figcaption></figure>`;
  }
  function weight() {
    const p = c.pet(), l = wSorted(p);
    const s = c.sheet(`<h3>Histórico de peso</h3><p class="hint">${esc(p.name || 'Pet')}${p.weight ? ' · atual no perfil: ' + esc(p.weight) + ' kg' : ''}</p>${chart(l)}
      <form id="wf" novalidate><div class="row2">${field('Data', 'date', today(), `type="date" max="${today()}"`)}${field('Peso (kg)', 'kg', '', 'inputmode="decimal" placeholder="Ex.: 7,5"')}</div><button class="btn primary block">${I.plus} Registrar peso</button></form>
      <div class="sec">Registros</div>${list(l.slice().reverse().map(w => row(`data-id="${esc(w.id)}"`, I.scale, kgText(w.kg), [fshort(w.date), 'Toque para excluir'])), 'Nenhum registro ainda.')}${back()}`);
    q(s, '#wf').addEventListener('submit', e => {
      e.preventDefault(); const f = e.target.elements, kg = kgNum(f.kg.value);
      if (!f.date.value || f.date.value > today()) return toast('Confira a data.');
      if (!kg) return toast('Informe um peso válido.');
      setWeight(p, f.date.value, kg); save(); c.render(); weight(); toast('Peso registrado.');
    });
    let armed = '';
    on(s, '[data-id]', b => {
      if (armed !== b.dataset.id) { armed = b.dataset.id; b.querySelectorAll('.ax-sub')[1].textContent = 'Toque de novo para excluir'; return; }
      const w = p.weights.find(r => r.id === armed), previous = p.weight;
      let removedNow = false;
      // O peso do perfil acompanha o registro mais recente, na exclusão e no desfazer.
      removeUndo(p.weights, w, 'Registro excluído.', weight, 'Histórico de peso', () => { if (!removedNow) { removedNow = true; if (p.weights.length) p.weight = String(wSorted(p).pop().kg).replace('.', ','); } else p.weight = previous; });
    });
    on(s, '[data-x=back]', c.close);
  }

  /* ---------- Contatos ---------- */
  const CKINDS = ['Veterinário', 'Pet shop', 'Táxi Dog', 'Outro'];
  /* Número brasileiro (DDD + número) recebe o 55; com "+" é usado como foi escrito. */
  function wa(phone) {
    const d = phone.replace(/\D/g, '');
    if (phone.trim().startsWith('+')) return d.length >= 8 ? d : '';
    if (d.length === 10 || d.length === 11) return '55' + d;
    return (d.length === 12 || d.length === 13) && d.startsWith('55') ? d : '';
  }
  function contacts() {
    const l = c.db().contacts.slice().sort((a, b) => CKINDS.indexOf(a.kind) - CKINDS.indexOf(b.kind) || a.name.localeCompare(b.name));
    const s = c.sheet(`<h3>Contatos úteis</h3><p class="hint">Valem para todos os pets.</p><button type="button" class="btn primary block lg" data-x="new">${I.plus} Adicionar contato</button>
      ${l.length ? l.map(k => `<div class="xcontact"><button type="button" class="xc-main" data-id="${esc(k.id)}"><b>${esc(k.name)}</b><small>${esc([k.kind, k.phone, k.note].filter(Boolean).join(' · '))}</small>${I.edit}</button><div class="foot"><a class="btn soft" href="tel:${esc(k.phone.replace(/[^\d+*#]/g, ''))}">Ligar</a>${wa(k.phone) ? `<a class="btn soft" href="https://wa.me/${wa(k.phone)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</div></div>`).join('') : '<p class="hint ax-empty">Nenhum contato salvo.</p>'}${back()}`);
    on(s, '[data-x=new]', () => contactForm()); on(s, '[data-id]', b => contactForm(c.db().contacts.find(k => k.id === b.dataset.id))); on(s, '[data-x=back]', c.close);
  }
  function contactForm(k) {
    const x = k || { kind: 'Veterinário', name: '', phone: '', note: '' };
    const s = c.sheet(`<h3>${k ? 'Editar contato' : 'Novo contato'}</h3><form id="kf" novalidate><label class="field"><span>Tipo</span><select name="kind">${CKINDS.map(t => `<option ${t === x.kind ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      ${field('Nome', 'name', x.name)}${field('Telefone com DDD', 'phone', x.phone, 'type="tel" inputmode="tel"')}${field('Observações (opcional)', 'note', x.note)}${formFoot}</form>${k ? delBtn : ''}`);
    q(s, '#kf').addEventListener('submit', e => {
      e.preventDefault(); const f = e.target.elements, o = { kind: f.kind.value, name: f.name.value.trim(), phone: f.phone.value.trim(), note: f.note.value.trim() };
      if (!o.name || o.phone.replace(/\D/g, '').length < 3) return toast('Informe nome e telefone.');
      if (k) Object.assign(k, o); else c.db().contacts.push(Object.assign({ id: uid() }, o));
      save(); contacts(); toast('Contato salvo.');
    });
    on(s, '[data-x=cancel]', contacts);
    if (k) twoTap(s, () => removeUndo(c.db().contacts, k, 'Contato excluído.', contacts, 'Contatos úteis'));
  }

  /* ---------- Ficha para o veterinário (PDF gerado no aparelho, funciona offline) ---------- */
  /* Desenha a página direto em comandos PDF: faixa de título, grade de dados, quadro de cuidados,
     tabelas, gráfico de peso, espaço para anotações e rodapé com "Página X de Y". Só fontes padrão (Helvetica). */
  function pdf(p) {
    const W = 595, H = 842, M = 40, CW = W - 2 * M, LIM = H - 74, ctx = document.createElement('canvas').getContext('2d');
    const INK = '#25322B', MUTED = '#6B786F', GREEN = '#3B7255', DEEP = '#244C3C', LINE = '#E1E8E2', RED = '#A93434';
    const clean = t => String(t == null ? '' : t).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[^\x20-\x7e\xa0-\xff\n]/gu, '?');
    const rgb = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ');
    const pages = [[]]; let pi = 0, y = M;
    const ops = () => pages[pi], fy = v => (H - v).toFixed(1), n1 = v => v.toFixed(1);
    const newPage = () => { pages.push([]); pi = pages.length - 1; y = M; };
    const need = h => { if (y + h > LIM) newPage(); };
    // A medida usa a fonte do navegador; 2% de folga cobre pequenas diferenças para a Helvetica do PDF.
    const wid = (t, size, bold) => { ctx.font = `${bold ? 'bold ' : ''}${size}px Helvetica, Arial, sans-serif`; return ctx.measureText(t).width * 1.02; };
    const rect = (x, top, w, h, color) => ops().push(`${rgb(color)} rg ${n1(x)} ${fy(top + h)} ${n1(w)} ${n1(h)} re f`);
    const hline = (x1, x2, top, color, lw = .6) => ops().push(`${rgb(color)} RG ${lw} w ${n1(x1)} ${fy(top)} m ${n1(x2)} ${fy(top)} l S`);
    const txt = (x, base, t, size, bold, color = INK) => ops().push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb(color)} rg ${n1(x)} ${fy(base)} Td (${clean(t).replace(/[\\()]/g, '\\$&')}) Tj ET`);
    const dot = (cx, cy, r, color) => { const k = r * .5523, X = n1(cx), Y = v => fy(v); ops().push(`${rgb(color)} rg ${n1(cx + r)} ${Y(cy)} m ${n1(cx + r)} ${Y(cy - k)} ${n1(cx + k)} ${Y(cy - r)} ${X} ${Y(cy - r)} c ${n1(cx - k)} ${Y(cy - r)} ${n1(cx - r)} ${Y(cy - k)} ${n1(cx - r)} ${Y(cy)} c ${n1(cx - r)} ${Y(cy + k)} ${n1(cx - k)} ${Y(cy + r)} ${X} ${Y(cy + r)} c ${n1(cx + k)} ${Y(cy + r)} ${n1(cx + r)} ${Y(cy + k)} ${n1(cx + r)} ${Y(cy)} c f`); };
    const wrap = (t, max, size, bold) => {
      const out = [];
      clean(t).split('\n').forEach(par => {
        let line = '';
        par.split(' ').forEach(word => {
          if (line && wid(line + ' ' + word, size, bold) > max) { out.push(line); line = ''; }
          line = line ? line + ' ' + word : word;
          while (wid(line, size, bold) > max) { let n = line.length - 1; while (n > 1 && wid(line.slice(0, n), size, bold) > max) n--; out.push(line.slice(0, n)); line = line.slice(n); }
        });
        out.push(line);
      });
      return out;
    };
    const fit = (t, max, size, bold) => { t = clean(t); if (wid(t, size, bold) <= max) return t; while (t.length > 1 && wid(t + '...', size, bold) > max) t = t.slice(0, -1); return t + '...'; };

    /* Faixa de título (só na primeira página) */
    rect(0, 0, W, 80, DEEP);
    txt(M, 28, 'FICHA PARA O VETERINÁRIO', 8.5, true, '#A9CDB5');
    const gen = 'Gerada em ' + fshort(today()), sub = [p.species, p.breed].filter(Boolean).join(' · ');
    txt(W - M - wid(gen, 9.5), 28, gen, 9.5, false, '#CFE6D8');
    let ns = 26; while (ns > 15 && wid(p.name || 'Pet', ns, true) > CW * .62) ns--;
    txt(M, 62, fit(p.name || 'Pet', CW * .62, ns, true), ns, true, '#FFFFFF');
    if (sub) { const s = fit(sub, CW * .34, 11, false); txt(W - M - wid(s, 11), 62, s, 11, false, '#FFFFFF'); }
    y = 80 + 14;

    const section = (title, keep = 40) => { need(30 + keep); y += 6; txt(M, y + 10, title.toUpperCase(), 9.5, true, GREEN); hline(M, W - M, y + 16, '#A9CDB5', .8); y += 24; };
    const none = t => { txt(M, y + 10, t, 10, false, MUTED); y += 22; };
    /* Quadro com fundo e barra lateral; parte em várias páginas se for longo. */
    const box = (lines, bg, bar, size = 10.5) => {
      const lh = size * 1.42; let i = 0;
      while (i < lines.length) {
        let avail = Math.floor((LIM - y - 14) / lh);
        if (avail < 2) { newPage(); avail = Math.floor((LIM - y - 14) / lh); }
        const part = lines.slice(i, i + avail), h = part.length * lh + 14;
        rect(M, y, CW, h, bg); rect(M, y, 3, h, bar);
        part.forEach((l, k) => txt(M + 14, y + 7 + lh * (k + .76), l, size, false));
        y += h; i += part.length;
      }
      y += 4;
    };
    /* Tabela com cabeçalho repetido nas páginas seguintes. Célula: texto, ou lista de { t, b, c }. */
    const table = (cols, rows) => {
      const xs = []; let acc = M; cols.forEach(c => { xs.push(acc); acc += c[1] * CW; });
      const size = 9.5, lh = 12.6, pad = 7;
      const cellLines = (cell, i) => (Array.isArray(cell) ? cell : [cell]).flatMap(part => { const o = typeof part === 'object' ? part : { t: part }; return wrap(o.t || '', cols[i][1] * CW - 2 * pad, size, o.b).map(l => ({ t: l, b: o.b, c: o.c || INK })); });
      const head = () => { rect(M, y, CW, 20, '#E6F1E9'); cols.forEach((c, i) => txt(xs[i] + pad, y + 13.5, c[0], 8.5, true, DEEP)); y += 20; };
      need(20 + 34); head();
      rows.forEach(r => {
        const cells = r.map(cellLines), h = Math.max(1, ...cells.map(c => c.length)) * lh + 10;
        if (y + h > LIM) { newPage(); head(); }
        cells.forEach((lines, i) => lines.forEach((l, k) => txt(xs[i] + pad, y + 5 + lh * (k + .8), l.t, size, l.b, l.c)));
        y += h; hline(M, W - M, y, LINE);
      });
      y += 6;
    };

    /* Dados */
    section('Dados do pet', 44);
    const facts = [['Tipo', p.species], ['Raça', p.breed], ['Idade', p.age], ['Sexo', p.sex], ['Porte', p.size], ['Peso', p.weight && p.weight + ' kg'], ['Cor / pelagem', p.color], ['Castrado(a)', p.neutered ? 'Sim' : 'Não informado']].filter(x => x[1]);
    if (!facts.length) none('Sem dados.');
    for (let i = 0; i < facts.length; i += 4) {
      const row = facts.slice(i, i + 4), cw = CW / 4, vals = row.map(f => wrap(f[1], cw - 10, 11, true)), h = 16 + Math.max(...vals.map(v => v.length)) * 14 + 6;
      need(h);
      row.forEach((f, k) => { txt(M + cw * k, y + 9, f[0], 8.5, false, MUTED); vals[k].forEach((l, j) => txt(M + cw * k, y + 24 + 14 * j, l, 11, true)); });
      y += h;
    }
    /* Cuidados e observações */
    section('Observações e cuidados', 50);
    if (p.notes) box(wrap(p.notes, CW - 28, 10.5), '#FDF3E1', '#E9A23B'); else none('Nenhuma.');
    /* Vacinas */
    section('Vacinas', 54);
    const vacs = p.vaccines.slice().sort((a, b) => b.date.localeCompare(a.date));
    if (!vacs.length) none('Nenhuma registrada.');
    else table([['Vacina', .26], ['Aplicada em', .15], ['Reforço', .2], ['Clínica / lote / obs.', .39]], vacs.map(v => [
      { t: v.name, b: true }, fshort(v.date),
      v.next ? (v.next < today() ? [{ t: fshort(v.next) }, { t: 'Atrasado', b: true, c: RED }] : fshort(v.next)) : { t: '-', c: MUTED },
      [v.vet, v.lot && 'Lote ' + v.lot, v.note].filter(Boolean).join('\n') || { t: '-', c: MUTED }]));
    /* Medicamentos */
    section('Medicamentos (atuais e futuros)', 54);
    const meds = p.meds.filter(m => !m.end || m.end >= today());
    if (!meds.length) none('Nenhum registrado.');
    else table([['Medicamento', .27], ['Dose', .18], ['Horários', .15], ['Frequência', .18], ['Período', .22]], meds.map(m => [
      [{ t: m.name, b: true }].concat(m.note ? [{ t: m.note, c: MUTED }] : []), m.dose || { t: '-', c: MUTED }, m.times.join(', ') || { t: '-', c: MUTED }, freqLabel(m.every),
      'Desde ' + fshort(m.start) + '\n' + (m.end ? 'até ' + fshort(m.end) : 'uso contínuo')]));
    /* Peso */
    section('Peso', 110);
    const ws = wSorted(p).slice(-12);
    if (!ws.length) none('Sem histórico.');
    else {
      if (ws.length > 1) {
        const h = 78; need(h + 22); const top = y + 2, left = M + 40, w = CW - 52, t = ws.map(r => Date.parse(r.date)), v = ws.map(r => r.kg), min = Math.min(...v), max = Math.max(...v), span = max - min;
        rect(M, top, CW, h, '#F1F7F2');
        const px = i => left + (t[i] - t[0]) / ((t[t.length - 1] - t[0]) || 1) * w, py = i => top + 12 + (span ? (1 - (v[i] - min) / span) * (h - 24) : (h - 24) / 2);
        [[max, top + 12], [min, top + h - 12]].forEach(([val, ty]) => { if (span) { hline(left - 4, M + CW - 8, ty, '#D5E2D8', .5); txt(M + 6, ty + 3, kgText(val), 8, false, MUTED); } });
        if (!span) txt(M + 6, top + h / 2 + 3, kgText(max), 8, false, MUTED);
        ops().push(`${rgb(GREEN)} RG 1.5 w ${v.map((_, i) => `${n1(px(i))} ${fy(py(i))} ${i ? 'l' : 'm'}`).join(' ')} S`);
        v.forEach((_, i) => dot(px(i), py(i), 2.6, GREEN));
        const a = fshort(ws[0].date), b = fshort(ws[ws.length - 1].date);
        txt(left - 4, top + h + 11, a, 8.5, false, MUTED); txt(M + CW - 8 - wid(b, 8.5), top + h + 11, b, 8.5, false, MUTED);
        y = top + h + 20;
      }
      const last = wSorted(p).slice(-8).reverse(), all = wSorted(p);
      table([['Data', .3], ['Peso', .3], ['Variação', .4]], last.map(r => {
        const i = all.indexOf(r), d = i > 0 ? Math.round((r.kg - all[i - 1].kg) * 1000) / 1000 : null;
        return [fshort(r.date), { t: kgText(r.kg), b: true }, d === null ? { t: '-', c: MUTED } : d === 0 ? 'igual' : { t: (d > 0 ? '+' : '-') + kgText(Math.abs(d)).replace(' kg', '') + ' kg', c: INK }];
      }));
    }
    /* Espaço para o veterinário */
    section('Anotações do veterinário', 130);
    txt(M, y + 8, 'Data da consulta: ____ / ____ / ________', 10, false, MUTED); txt(M + CW / 2 + 20, y + 8, 'Peso na consulta: ________ kg', 10, false, MUTED); y += 22;
    for (let i = 0; i < 6; i++) { y += 24; hline(M, W - M, y, '#C9D6CD', .6); }
    y += 6;

    /* Rodapé e cabeçalho corrente, com o total de páginas já conhecido */
    pages.forEach((_, i) => {
      pi = i;
      hline(M, W - M, H - 38, LINE);
      txt(M, H - 24, 'MeuMimo Pet · Dados informados pelo tutor. Não substitui a carteirinha de vacinação assinada.', 7.5, false, MUTED);
      const pg = `Página ${i + 1} de ${pages.length}`; txt(W - M - wid(pg, 8), H - 24, pg, 8, false, MUTED);
      if (i) txt(M, 24, `Ficha do pet - ${p.name || 'Pet'}`, 8.5, false, MUTED);
    });

    const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '', ...['Helvetica', 'Helvetica-Bold'].map(f => `<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`)], kids = [];
    pages.forEach(list => {
      const body = list.join('\n'), n = objs.length + 1; kids.push(`${n} 0 R`);
      objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${n + 1} 0 R >>`, `<< /Length ${body.length} >>\nstream\n${body}\nendstream`);
    });
    objs[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
    let out = '%PDF-1.4\n'; const off = objs.map((o, i) => { const at = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return at; });
    const xref = out.length;
    out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new Blob([Uint8Array.from(out, ch => ch.charCodeAt(0))], { type: 'application/pdf' });
  }
  function vetCard() {
    const p = c.pet(), name = `ficha-${nz(p.name || 'pet').replace(/\W+/g, '-')}.pdf`, blob = pdf(p);
    const file = new File([blob], name, { type: 'application/pdf' }), canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
    const s = c.sheet(`<h3>Ficha para o veterinário</h3><p class="hint">${esc(p.name || 'Pet')}</p><p class="xnote">PDF com os dados do pet, observações, vacinas, medicamentos atuais e futuros e os últimos pesos. Confira as observações antes de enviar.</p>
      <div class="actions">${canShare ? `<button type="button" class="btn primary" data-x="share">${I.up} Compartilhar PDF</button>` : ''}<button type="button" class="btn soft" data-x="down">${I.down} Baixar PDF</button></div>${back()}`);
    on(s, '[data-x=share]', () => navigator.share({ files: [file] }).catch(() => { }));
    on(s, '[data-x=down]', () => c.download(name, blob, 'application/pdf')); on(s, '[data-x=back]', c.close);
  }

  const label = id => { for (const p of c.db().pets) { const m = p.meds.find(x => x.id === id); if (m) return 'Medicamento ' + m.name; } return ''; };
  return { expenses, meds, weight, contacts, vetCard, setWeight, kgNum, label };
};
