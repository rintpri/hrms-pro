/* ============================================================
   HRM Pro Enterprise — Analytics & Reports
   KPI, analitik explainable, dan laporan operational/strategis.
   ============================================================ */
(function () {
  'use strict';
  const H = window.HRMS;
  if (!H) return;

  function matchEmployee(e, filters) {
    filters = filters || {};
    if (filters.division && e.department !== filters.division) return false;
    if (filters.position && String(e.position || '').trim() !== filters.position) return false;
    if (filters.location && e.workLocation !== filters.location) return false;
    if (filters.status && e.status !== filters.status) return false;
    if (!H.scope.canSeeEmployee(e.id)) return false;
    return true;
  }

  function employees(filters) { return data.employees.filter(e => matchEmployee(e, filters)); }

  function periodRange(filters) {
    const period = filters && filters.period;
    if (period && /^\d{4}-\d{2}$/.test(period)) return H.monthRange(period);
    if (period && /^\d{4}-\d{2}-\d{2}$/.test(period)) return [period, period];
    return ['0000-00-00', '9999-12-31'];
  }

  H.analytics = {
    snapshot(filters) {
      const list = employees(filters);
      const [from, to] = periodRange(filters);
      const active = list.filter(e => String(e.status || 'Aktif') === 'Aktif');
      const newEmployees = list.filter(e => e.joinDate && e.joinDate >= from && e.joinDate <= to).length;
      const resigned = list.filter(e => e.resignDate && e.resignDate >= from && e.resignDate <= to).length;
      const avgHeadcount = Math.max(1, (active.length + list.length) / 2);
      const att = data.attendance.filter(a => a.date >= from && a.date <= to && list.some(e => e.id === a.employeeId));
      const present = att.filter(a => ['H', 'W', 'D', 'C', 'I'].includes(a.code)).length;
      const absent = att.filter(a => a.code === 'A').length;
      const overtime = att.filter(a => a.code === 'L' || a.overtime).length;
      const approvedLeaves = data.leaves.filter(l => l.status === 'Disetujui' && l.start >= from && l.start <= to && H.scope.canSeeEmployee(l.employeeId));
      const pendingApprovals = H.db.collection('approvals').filter(a => a.status === 'Pending').length;
      const payrollRows = H.db.collection('payslips').filter(p => p.period === String(filters && filters.period || '').slice(0, 7) && p.status !== 'Draft' && H.scope.canSeeEmployee(p.employeeId));
      const appraisals = H.db.collection('appraisals').filter(a => H.scope.canSeeEmployee(a.employeeId) && (!filters || !filters.period || a.period === String(filters.period).slice(0, 7)));
      const score = appraisals.length ? Math.round(appraisals.reduce((s, a) => s + H.num(a.score), 0) / appraisals.length) : null;
      const divisions = {};
      active.forEach(e => { const d = e.department || 'Tanpa divisi'; divisions[d] = (divisions[d] || 0) + 1; });
      const positions = {};
      active.forEach(e => { const p = String(e.position || '').trim() || 'Belum diisi'; positions[p] = (positions[p] || 0) + 1; });
      const genders = {};
      active.forEach(e => { const g = e.gender || 'Tidak diisi'; genders[g] = (genders[g] || 0) + 1; });
      const ages = { '<25': 0, '25-34': 0, '35-44': 0, '45-54': 0, '55+': 0, 'Belum diisi': 0 };
      const educations = {};
      const religions = {};
      active.forEach(e => {
        const a = H.age(e.birthDate);
        if (a == null) ages['Belum diisi']++;
        else if (a < 25) ages['<25']++;
        else if (a < 35) ages['25-34']++;
        else if (a < 45) ages['35-44']++;
        else if (a < 55) ages['45-54']++;
        else ages['55+']++;
        const edu = String(e.education || '').trim() || 'Belum diisi';
        educations[edu] = (educations[edu] || 0) + 1;
        const rel = String(e.religion || '').trim() || 'Belum diisi';
        religions[rel] = (religions[rel] || 0) + 1;
      });

      return {
        total: list.length, active: active.length, newEmployees, resigned,
        turnover: avgHeadcount ? +(resigned / avgHeadcount * 100).toFixed(1) : 0,
        attendanceRate: att.length ? +(present / att.length * 100).toFixed(1) : 0,
        absenteeism: att.length ? +(absent / att.length * 100).toFixed(1) : 0,
        overtimeDays: overtime,
        leaveApproved: approvedLeaves.length,
        pendingApprovals,
        payrollGross: payrollRows.reduce((s, p) => s + p.gross, 0),
        payrollNet: payrollRows.reduce((s, p) => s + p.net, 0),
        laborCost: payrollRows.reduce((s, p) => s + p.gross + p.employerCost, 0),
        performanceScore: score,
        trainingCount: data.trainings.filter(t => H.scope.canSeeEmployee(t.employeeId)).length,
        recruitmentOpen: H.db.collection('requisitions').filter(r => r.status === 'Open' || r.status === 'Dibuka').length,
        divisions, positions, genders, ages, educations, religions
      };
    },

    barChart(labels, values, max) {
      const peak = max || Math.max(1, ...values.map(v => H.num(v)));
      return '<div class="ent-bars">' + labels.map((label, i) => {
        const value = H.num(values[i]);
        const width = Math.min(100, Math.round(value / peak * 100));
        return '<div class="ent-bar-row"><span class="ent-bar-label">' + H.esc(label) + '</span>' +
          '<div class="ent-bar-track"><div class="ent-bar-fill" style="width:' + width + '%"></div></div>' +
          '<strong>' + H.esc(value.toLocaleString('id-ID')) + '</strong></div>';
      }).join('') + '</div>';
    },

    donut(parts) {
      let acc = 0;
      const total = parts.reduce((s, p) => s + H.num(p.value), 0) || 1;
      const stops = parts.map(p => {
        const start = acc / total * 360;
        acc += H.num(p.value);
        return p.color + ' ' + start.toFixed(1) + 'deg ' + (acc / total * 360).toFixed(1) + 'deg';
      }).join(', ');
      return '<div class="ent-donut-wrap"><div class="ent-donut" style="background:conic-gradient(' + stops + ')"><span>' + total.toLocaleString('id-ID') + '</span></div>' +
        '<div class="ent-legend">' + parts.map(p => '<span><i style="background:' + p.color + '"></i>' + H.esc(p.label) + ' <b>' + H.num(p.value) + '</b></span>').join('') + '</div></div>';
    },

    recommendations(filters) {
      const s = H.analytics.snapshot(filters);
      const out = [];
      const evidence = (label, value) => label + ': ' + value;
      if (s.turnover > 10) out.push({
        title: 'Tingkat turnover di atas ambang 10%',
        finding: 'Turnover periode ini sebesar ' + s.turnover + '%.',
        reason: 'Perbandingan jumlah resign dengan rata-rata headcount pada periode terpilih.',
        recommendation: 'Lakukan exit interview terstruktur, tinjau kompensasi divisi dengan resign tertinggi, dan perbarui rencana suksesi.',
        evidence: [evidence('Resign', s.resigned), evidence('Rata-rata headcount', Math.round((s.active + s.total) / 2))],
        severity: 'high'
      });
      if (s.absenteeism > 5) out.push({
        title: 'Absenteeism perlu perhatian',
        finding: 'Proporsi alpa sebesar ' + s.absenteeism + '% dari catatan kehadiran.',
        reason: 'Dihitung dari kode A dibanding seluruh catatan absensi pada periode.',
        recommendation: 'Verifikasi kode absen dengan HR dan tindak lanjuti sesuai prosedur disiplin yang berlaku.',
        evidence: [evidence('Alpa', H.db.collection('attendance').filter(a => a.code === 'A').length)],
        severity: 'medium'
      });
      if (s.overtimeDays > s.active * 2) out.push({
        title: 'Beban lembur tinggi',
        finding: 'Tercatat ' + s.overtimeDays + ' hari lembur untuk ' + s.active + ' karyawan aktif.',
        reason: 'Jumlah catatan lembur dibanding jumlah karyawan aktif.',
        recommendation: 'Tinjau beban kerja dan rotasi shift sebelum menyetujui lembur berikutnya.',
        evidence: [evidence('Hari lembur', s.overtimeDays)],
        severity: 'medium'
      });
      const noTraining = data.employees.filter(e => !data.trainings.some(t => t.employeeId === e.id)).length;
      if (noTraining > 0) out.push({
        title: 'Kesenjangan pelatihan',
        finding: noTraining + ' karyawan belum memiliki catatan pelatihan.',
        reason: 'Perbandingan daftar karyawan dengan data riwayat training.',
        recommendation: 'Susun training needs analysis dan prioritas karyawan baru atau berisiko.',
        evidence: [evidence('Tanpa training', noTraining)],
        severity: 'low'
      });
      if (s.performanceScore != null && s.performanceScore < 75) out.push({
        title: 'Rata-rata kinerja di bawah target',
        finding: 'Skor rata-rata ' + s.performanceScore + '.',
        reason: 'Rata-rata seluruh penilaian kinerja pada periode.',
        recommendation: 'Aktifkan performance improvement plan untuk karyawan dengan skor di bawah 70.',
        evidence: [evidence('Skor', s.performanceScore)],
        severity: 'medium'
      });
      if (!out.length) out.push({
        title: 'Tidak ada anomali signifikan',
        finding: 'Indikator utama berada dalam rentang normal.',
        reason: 'Pemeriksaan aturan turnover, absenteeism, lembur, training, dan kinerja.',
        recommendation: 'Pertahankan praktik saat ini dan lanjutkan monitoring bulanan.',
        evidence: [evidence('Turnover', s.turnover + '%'), evidence('Kehadiran', s.attendanceRate + '%')],
        severity: 'info'
      });
      return out.map(r => Object.assign(r, { explainable: true, humanReviewRequired: true }));
    }
  };

  function moneyRows(rows, keys) {
    return rows.map(r => {
      const o = {};
      Object.keys(r).forEach(k => { o[k] = keys.indexOf(k) >= 0 ? H.money(r[k]) : r[k]; });
      return o;
    });
  }

  H.reports = {
    definitions: {
      employee_master: {
        title: 'Data Induk Karyawan', columns: ['NIP', 'Nama', 'Divisi', 'Jabatan', 'Status', 'Join Date', 'No. HP', 'Email'],
        rows: f => employees(f).map(e => ({ 'NIP': e.nip, 'Nama': e.name || e.fullName, 'Divisi': e.department, 'Jabatan': e.position || '', 'Status': e.status, 'Join Date': e.joinDate || '', 'No. HP': e.phone || '', 'Email': e.email || '' }))
      },
      employee_movement: {
        title: 'Mutasi Karyawan', columns: ['Tanggal', 'NIP', 'Nama', 'Jenis', 'Keterangan'],
        rows: f => data.histories.filter(h => H.scope.canSeeEmployee(h.employeeId)).map(h => {
          const e = data.employees.find(x => x.id === h.employeeId) || {};
          return { 'Tanggal': h.date, 'NIP': e.nip || '', 'Nama': e.name || '', 'Jenis': h.type, 'Keterangan': h.title };
        })
      },
      headcount: {
        title: 'Headcount per Divisi', columns: ['Divisi', 'Aktif', 'Total'],
        rows: f => {
          const list = employees(f);
          const keys = Array.from(new Set(list.map(e => e.department || 'Tanpa divisi')));
          return keys.map(k => ({ 'Divisi': k, 'Aktif': list.filter(e => e.department === k && e.status === 'Aktif').length, 'Total': list.filter(e => e.department === k).length }));
        }
      },
      attendance: {
        title: 'Rekap Kehadiran', columns: ['NIP', 'Nama', 'Hadir', 'Alpa', 'Izin', 'Sakit', 'WFH', 'Cuti', 'Lembur'],
        rows: f => {
          const [from, to] = periodRange(f);
          return employees(f).map(e => {
            const att = data.attendance.filter(a => a.employeeId === e.id && a.date >= from && a.date <= to);
            const c = k => att.filter(a => a.code === k || k === 'Lembur' && (a.code === 'L' || a.overtime)).length;
            return { 'NIP': e.nip, 'Nama': e.name || e.fullName, 'Hadir': c('H'), 'Alpa': c('A'), 'Izin': c('I'), 'Sakit': c('S'), 'WFH': c('W'), 'Cuti': c('C'), 'Lembur': c('Lembur') };
          });
        }
      },
      overtime: {
        title: 'Laporan Lembur', columns: ['Tanggal', 'NIP', 'Nama', 'Kode', 'Keterangan'],
        rows: f => {
          const [from, to] = periodRange(f);
          return data.attendance.filter(a => a.date >= from && a.date <= to && (a.code === 'L' || a.overtime) && H.scope.canSeeEmployee(a.employeeId)).map(a => {
            const e = data.employees.find(x => x.id === a.employeeId) || {};
            return { 'Tanggal': a.date, 'NIP': e.nip || '', 'Nama': e.name || '', 'Kode': a.code, 'Keterangan': a.note || 'Lembur' };
          });
        }
      },
      leave: {
        title: 'Laporan Cuti & Izin', columns: ['NIP', 'Nama', 'Jenis', 'Mulai', 'Selesai', 'Status', 'Alasan'],
        rows: f => data.leaves.filter(l => H.scope.canSeeEmployee(l.employeeId)).map(l => {
          const e = data.employees.find(x => x.id === l.employeeId) || {};
          return { 'NIP': e.nip || '', 'Nama': e.name || '', 'Jenis': l.type, 'Mulai': l.start, 'Selesai': l.end, 'Status': l.status, 'Alasan': l.reason || '' };
        })
      },
      payroll: {
        title: 'Rekap Payroll', columns: ['Periode', 'NIP', 'Nama', 'Gross', 'Potongan', 'Net', 'Status'],
        rows: f => moneyRows(H.db.collection('payslips').filter(p => H.scope.canSeeEmployee(p.employeeId)).map(p => ({
          'Periode': p.period, 'NIP': p.nip, 'Nama': p.employeeName, 'Gross': p.gross,
          'Potongan': p.totalDeduction, 'Net': p.net, 'Status': p.status
        })), ['Gross', 'Potongan', 'Net'])
      },
      recruitment: {
        title: 'Rekrutmen', columns: ['Kode', 'Posisi', 'Divisi', 'Kandidat', 'Status'],
        rows: () => H.db.collection('requisitions').map(r => ({ 'Kode': r.code || r.id, 'Posisi': r.position, 'Divisi': r.department, 'Kandidat': r.candidateName || '', 'Status': r.status }))
      },
      training: {
        title: 'Pelatihan', columns: ['Nama Karyawan', 'Pelatihan', 'Penyedia', 'Mulai', 'Selesai', 'Jam', 'Status'],
        rows: f => data.trainings.filter(t => H.scope.canSeeEmployee(t.employeeId)).map(t => {
          const e = data.employees.find(x => x.id === t.employeeId) || {};
          return { 'Nama Karyawan': e.name || '', 'Pelatihan': t.name, 'Penyedia': t.provider || '', 'Mulai': t.start, 'Selesai': t.end, 'Jam': t.hours || 0, 'Status': t.status };
        })
      },
      performance: {
        title: 'Kinerja', columns: ['NIP', 'Nama', 'Periode', 'Kategori', 'Skor', 'Status'],
        rows: f => H.db.collection('appraisals').filter(a => H.scope.canSeeEmployee(a.employeeId)).map(a => {
          const e = data.employees.find(x => x.id === a.employeeId) || {};
          return { 'NIP': e.nip || '', 'Nama': e.name || '', 'Periode': a.period, 'Kategori': a.category || '', 'Skor': a.score, 'Status': a.status };
        })
      },
      turnover: {
        title: 'Turnover', columns: ['Periode', 'Karyawan', 'Resign', 'Turnover (%)'],
        rows: f => [Object.assign({ 'Periode': String(f && f.period || H.today().slice(0, 7)) }, (() => {
          const s = H.analytics.snapshot(f);
          return { 'Karyawan': s.active, 'Resign': s.resigned, 'Turnover (%)': s.turnover };
        })())]
      },
      absenteeism: {
        title: 'Absenteeism', columns: ['Periode', 'Total Catatan', 'Alpa', 'Absenteeism (%)'],
        rows: f => {
          const [from, to] = periodRange(f);
          const att = data.attendance.filter(a => a.date >= from && a.date <= to && H.scope.canSeeEmployee(a.employeeId));
          return [{ 'Periode': String(f && f.period || '-'), 'Total Catatan': att.length, 'Alpa': att.filter(a => a.code === 'A').length, 'Absenteeism (%)': att.length ? +(att.filter(a => a.code === 'A').length / att.length * 100).toFixed(1) : 0 }];
        }
      },
      labor_cost: {
        title: 'Biaya Tenaga Kerja', columns: ['Periode', 'Gross', 'Employer Cost', 'Total'],
        rows: f => {
          const s = H.analytics.snapshot(f);
          return [{ 'Periode': String(f && f.period || '-'), 'Gross': H.money(s.payrollGross, false), 'Employer Cost': H.money(s.laborCost - s.payrollGross, false), 'Total': H.money(s.laborCost, false) }];
        }
      },
      productivity: {
        title: 'Produktivitas', columns: ['Nama', 'Divisi', 'Skor Kinerja', 'Hadir', 'Training'],
        rows: f => employees(f).map(e => {
          const scores = H.db.collection('appraisals').filter(a => a.employeeId === e.id).map(a => H.num(a.score));
          return { 'Nama': e.name || e.fullName, 'Divisi': e.department,
            'Skor Kinerja': scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0,
            'Hadir': data.attendance.filter(a => a.employeeId === e.id && a.code === 'H').length,
            'Training': data.trainings.filter(t => t.employeeId === e.id).length };
        })
      },
      workforce_planning: {
        title: 'Perencanaan Tenaga Kerja', columns: ['Divisi', 'Headcount', 'Rencana', 'Selisih'],
        rows: f => {
          const plans = H.db.collection('headcountPlans');
          const keys = Array.from(new Set(plans.map(p => p.department).concat(employees(f).map(e => e.department))));
          return keys.map(k => {
            const actual = employees(f).filter(e => e.department === k && e.status === 'Aktif').length;
            const plan = plans.filter(p => p.department === k).reduce((s, p) => s + H.int(p.planned), 0);
            return { 'Divisi': k, 'Headcount': actual, 'Rencana': plan, 'Selisih': plan - actual };
          });
        }
      }
    },
    run(key, filters) {
      const def = H.reports.definitions[key];
      if (!def) throw new Error('Laporan tidak ditemukan.');
      const rows = def.rows(filters || {});
      const columns = def.columns.filter(c => rows.length === 0 || Object.keys(rows[0]).indexOf(c) >= 0);
      return { title: def.title, columns, rows };
    }
  };
})();
