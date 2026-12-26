/* implant-lot.js — ج4-ج (20/12/2026): ربطُ Lot الزرعة وموادِّ موقعها بالمخزون.
   قرارُ المالك (20/12): ج4 بترتيبها ثم «كمل لتخلص ج٤ بشكل كامل». بلا هجرة — المخزونُ يحمل اللوتَ على الدفعة (M177)
   وحركةُ الاستهلاك تحمل الجلسةَ والدفعة (M169)، فاللوتُ يُقرأ منها:
     • fillFromStock(sb, ownerId, sessionIds): بعد «تأكيد الخصم» (بطاقة المريض · المواعيد) — لكل جلسةٍ خُصمت لها مادةٌ
       من دفعةٍ برقم لوت: جلسةُ خدمة موقع أو «حفاظ سنخ» بلا لوت ⇒ implant_lot؛ جلسةُ زرعةٍ منجزة ⇒ lot_no بسجل زرعة
       السن المفتوح الوحيد (أو سجلٌّ جديد بتاريخ الجلسة إن لم يوجد). يُكتب الفارغُ وحده، ولوتٌ واحدٌ للجلسة وحده —
       لوتان مختلفان (الزرعة ومخدّرٌ برقمه مثلاً) ⇒ لا تخمين، يبقى للطبيب.
     • plan(...) القرارُ نفسُه نقياً (بلا قاعدة) — scripts/prove-implant-lot.js يبرهنه.
     • stockLots(sb, ownerId): الدفعاتُ المفتوحة ذاتُ اللوت لكل صنفٍ فعّال — لمنتقي «📦 من المخزون» بجانب حقول Lot. */
(function () {
  'use strict';
  var MAXLOT = 60;
  function str(v) { return v == null ? '' : String(v).trim(); }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function tooth(v) { var n = parseInt(v, 10); return (String(n) === str(v) && n >= 11 && n <= 48 && n % 10 >= 1 && n % 10 <= 8) ? n : 0; }

  /* sessions: صفوفُ ledger_sessions · lots: [{session_id, lot, item_name}] من حركات الاستهلاك ذاتِ الدفعة ·
     implantKeys: {key: true} · logs: صفوفُ implant_log لمرضى هذه الجلسات ⇒ [{op, …}] */
  function plan(sessions, lots, implantKeys, logs) {
    var bySess = {};
    (lots || []).forEach(function (l) {
      var lot = str(l && l.lot).slice(0, MAXLOT);
      if (!l || !l.session_id || !lot) return;
      var e = bySess[l.session_id] = bySess[l.session_id] || { lots: {}, item: '' };
      if (!e.lots[lot]) e.lots[lot] = str(l.item_name);
    });
    var out = [], seenTooth = {};
    (sessions || []).forEach(function (s) {
      var e = s && bySess[s.id];
      if (!e || s.parent_id) return;
      var keys = Object.keys(e.lots);
      if (keys.length !== 1) { if (keys.length > 1) out.push({ op: 'ambiguous', session_id: s.id }); return; }
      var lot = keys[0], item = e.lots[lot];
      var site = tooth(s.implant_site), own = tooth(s.tooth_num);
      if (site || (own && s.treatment_key === 'socket-graft')) {
        if (!str(s.implant_lot)) out.push({ op: 'session', session_id: s.id, lot: lot, tooth: site || own });
        return;
      }
      if (!own || !implantKeys[s.treatment_key] || (s.status || 'completed') !== 'completed') return;
      var k = s.patient_id + ':' + own;
      if (seenTooth[k]) return;   /* جلستا زرعةٍ للسن نفسه بدفعةٍ واحدة: الأولى وحدها */
      seenTooth[k] = 1;
      var open = (logs || []).filter(function (r) { return r && r.patient_id === s.patient_id && String(r.tooth_num) === String(own) && !r.removed_at; });
      if (open.length > 1) { out.push({ op: 'ambiguous', session_id: s.id }); return; }
      if (open.length === 1) {
        if (str(open[0].lot_no)) return;
        out.push({ op: 'logUpdate', id: open[0].id, patient_id: s.patient_id, lot: lot, brand: str(open[0].brand) ? null : (item || null), tooth: own });
        return;
      }
      out.push({ op: 'logInsert', patient_id: s.patient_id, tooth: own, lot: lot, brand: item || null, placed_at: str(s.date).slice(0, 10) || null });
    });
    return out;
  }

  async function fillFromStock(sb, ownerId, sessionIds) {
    var res = { filled: [], ambiguous: 0 };
    var ids = (sessionIds || []).filter(Boolean).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 200);
    if (!sb || !ownerId || !ids.length) return res;
    try {
      var mv = await sb.from('inventory_movements').select('session_id, item_id, batch_id')
        .eq('owner_id', ownerId).eq('reason', 'consume').in('session_id', ids).not('batch_id', 'is', null);
      if (mv.error || !mv.data || !mv.data.length) return res;
      var bIds = mv.data.map(function (m) { return m.batch_id; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; });
      var bt = await sb.from('inventory_batches').select('id, item_id, lot').eq('owner_id', ownerId).in('id', bIds);
      if (bt.error || !bt.data) return res;
      var lotOf = {}, itemIds = [];
      bt.data.forEach(function (b) { if (str(b.lot)) { lotOf[b.id] = b; if (itemIds.indexOf(b.item_id) < 0) itemIds.push(b.item_id); } });
      if (!itemIds.length) return res;
      var it = await sb.from('inventory_items').select('id, name').eq('owner_id', ownerId).in('id', itemIds);
      var nameOf = {};
      ((it && it.data) || []).forEach(function (x) { nameOf[x.id] = str(x.name); });
      var lots = mv.data.filter(function (m) { return lotOf[m.batch_id]; })
        .map(function (m) { var b = lotOf[m.batch_id]; return { session_id: m.session_id, lot: b.lot, item_name: nameOf[b.item_id] || '' }; });
      if (!lots.length) return res;
      var ss = await sb.from('ledger_sessions').select('id, patient_id, tooth_num, treatment_key, implant_site, implant_lot, date, status, parent_id')
        .eq('doctor_id', ownerId).in('id', ids);
      if (ss.error || !ss.data) return res;
      var keys = ss.data.map(function (s) { return s.treatment_key; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; });
      var implantKeys = { implant: true };
      if (keys.length) {
        var tr = await sb.from('treatments').select('treatment_key, target_part').eq('doctor_id', ownerId).in('treatment_key', keys);
        ((tr && tr.data) || []).forEach(function (t) { if (t.target_part === 'implant') implantKeys[t.treatment_key] = true; });
      }
      var pids = ss.data.filter(function (s) { return implantKeys[s.treatment_key]; }).map(function (s) { return s.patient_id; })
        .filter(function (v, i, a) { return v && a.indexOf(v) === i; });
      var logs = [];
      if (pids.length) {
        var lg = await sb.from('implant_log').select('id, patient_id, tooth_num, lot_no, brand, removed_at').eq('owner_id', ownerId).in('patient_id', pids);
        if (lg.error) return res;
        logs = lg.data || [];
      }
      var steps = plan(ss.data, lots, implantKeys, logs);
      for (var i = 0; i < steps.length; i++) {
        var p = steps[i], r = null;
        if (p.op === 'ambiguous') { res.ambiguous++; continue; }
        if (p.op === 'session') {
          r = await sb.from('ledger_sessions').update({ implant_lot: p.lot }).eq('id', p.session_id).eq('doctor_id', ownerId).is('implant_lot', null).select('id');
        } else if (p.op === 'logUpdate') {
          var body = { lot_no: p.lot }; if (p.brand) body.brand = p.brand;
          r = await sb.from('implant_log').update(body).eq('id', p.id).eq('owner_id', ownerId).eq('patient_id', p.patient_id).select('id');
        } else if (p.op === 'logInsert') {
          r = await sb.from('implant_log').insert({ owner_id: ownerId, patient_id: p.patient_id, tooth_num: String(p.tooth), lot_no: p.lot, brand: p.brand, placed_at: p.placed_at });
        }
        /* تحديثٌ لم يمسّ صفاً (كُتب اللوتُ يدوياً بينهما) ليس تعبئة */
        if (p.op !== 'logInsert' && r && !r.error && !(r.data && r.data.length)) continue;
        if (r && !r.error && typeof window !== 'undefined' && window.logAudit) {
          var _pid = p.patient_id || (ss.data.find(function (s) { return s.id === p.session_id; }) || {}).patient_id || null;
          var _pn = (typeof getPatientName === 'function' && getPatientName(_pid)) || (typeof patient !== 'undefined' && patient && patient.id === _pid && patient.name) || null;
          window.logAudit(p.op === 'session' ? 'session.update' : p.op === 'logInsert' ? 'implant_log.create' : 'implant_log.update', { entityId: p.op === 'session' ? p.session_id : (p.id || null), patientId: _pid, patientName: _pn,
            description: 'رقم الدفعة (Lot) من المخزون: السن ' + p.tooth + ' — ' + p.lot + (p.brand ? ' · ' + p.brand : ''), newValue: { lot: p.lot } });
        }
        if (r && !r.error) res.filled.push({ op: p.op, tooth: p.tooth, lot: p.lot, session_id: p.session_id || null });
      }
    } catch (e) { console.warn('implant lot from stock:', e); }
    return res;
  }

  /* نصُّ سطر التوست: «📦 Lot من المخزون: السن 36 (KX9)» — فارغٌ بلا تعبئة */
  function note(res) {
    if (!res || !res.filled || !res.filled.length) return '';
    var seen = {}, parts = [];
    res.filled.forEach(function (f) { var t = 'السن ' + f.tooth + ' (' + f.lot + ')'; if (!seen[t]) { seen[t] = 1; parts.push(t); } });
    return '📦 Lot من المخزون: ' + parts.join('، ');
  }

  /* منتقي «📦 من المخزون»: الدفعاتُ المفتوحة ذاتُ اللوت والمتبقّي لكل صنفٍ فعّال، مرتّبةً بالاسم ثم الأقرب انتهاءً */
  async function stockLots(sb, ownerId) {
    if (!sb || !ownerId) return [];
    try {
      var b = await sb.from('inventory_batches').select('id, item_id, lot, quantity, expiry_date')
        .eq('owner_id', ownerId).eq('is_finished', false).not('lot', 'is', null);
      if (b.error || !b.data || !b.data.length) return [];
      var rows = b.data.filter(function (x) { return str(x.lot) && num(x.quantity) > 0; });
      var iIds = rows.map(function (x) { return x.item_id; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
      if (!iIds.length) return [];
      var it = await sb.from('inventory_items').select('id, name, is_active').eq('owner_id', ownerId).in('id', iIds);
      var nm = {};
      ((it && it.data) || []).forEach(function (x) { if (x.is_active !== false) nm[x.id] = str(x.name); });
      return rows.filter(function (x) { return nm[x.item_id]; })
        .map(function (x) { return { id: x.id, item: nm[x.item_id], lot: str(x.lot).slice(0, MAXLOT), qty: num(x.quantity), exp: str(x.expiry_date).slice(0, 10) }; })
        .sort(function (a, c) { return a.item.localeCompare(c.item, 'ar') || (a.exp || '9999') .localeCompare(c.exp || '9999') || a.lot.localeCompare(c.lot); });
    } catch (e) { return []; }
  }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dmy(v) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || '')); return m ? (m[3] + '/' + m[2] + '/' + m[1]) : ''; }
  function optionsHtml(list) {
    var h = '<option value="">📦 من المخزون…</option>';
    (list || []).forEach(function (x, i) {
      h += '<option value="' + i + '">' + esc(x.item) + ' — Lot ' + esc(x.lot) + ' · المتبقّي ' + esc(Math.round(x.qty * 100) / 100) + (x.exp ? ' · ' + esc(dmy(x.exp)) : '') + '</option>';
    });
    return h;
  }

  window.SyImplantLot = { plan: plan, fillFromStock: fillFromStock, note: note, stockLots: stockLots, optionsHtml: optionsHtml, MAXLOT: MAXLOT };
})();
