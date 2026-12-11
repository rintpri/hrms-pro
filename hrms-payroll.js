/* ============================================================
   HRM Pro Enterprise — Payroll & Compensation Engine
   Komponen gaji, BPJS, PPh 21, THR, approval, dan slip gaji.
   Semua tarif dibaca dari data.payrollSettings (konfigurabel).
   ============================================================ */
(function () {
  'use strict';
  const H = window.HRMS;
  if (!H) return;

  const DEFAULT_COMPONENTS = [
    { id: 'pc_basic', name: 'Gaji Pokok', type: 'earning', category: 'fixed', amount: 0, source: 'salary', active: true },
    { id: 'pc_position', name: 'Tunjangan Jabatan', type: 'earning', category: 'fixed', amount: 0, source: 'allowance:Tunjangan Jabatan', active: true },
    { id: 'pc_fixed', name: 'Tunjangan Tetap', type: 'earning', category: 'fixed', amount: 0, source: 'allowance:fixed', active: true },
    { id: 'pc_variable', name: 'Tunjangan Variabel', type: 'earning', category: 'variable', amount: 0, source: 'allowance:variable', active: true },
    { id: 'pc_meal', name: 'Uang Makan', type: 'earning', category: 'attendance', amount: 0, source: 'meal', active: true },
    { id: 'pc_transport', name: 'Uang Transport', type: 'earning', category: 'attendance', amount: 0, source: 'transport', active: true },
    { id: 'pc_overtime', name: 'Lembur', type: 'earning', category: 'attendance', amount: 0, source: 'overtime', active: true },
    { id: 'pc_absence', name: 'Potongan Absen', type: 'deduction', category: 'attendance', amount: 0, source: 'absence', active: true },
    { id: 'pc_bpjs_kes', name: 'BPJS Kesehatan', type: 'deduction', category: 'bpjs', amount: 0, source: 'bpjsKesehatan', active: true },
    { id: 'pc_jht', name: 'JHT', type: 'deduction', category: 'bpjs', amount: 0, source: 'jht', active: true },
    { id: 'pc_jp', name: 'Jaminan Pensiun', type: 'deduction', category: 'bpjs', amount: 0, source: 'jp', active: true },
    { id: 'pc_pph21', name: 'PPh 21', type: 'deduction', category: 'tax', amount: 0, source: 'pph21', active: true },
    { id: 'pc_loan', name: 'Pinjaman Karyawan', type: 'deduction', category: 'loan', amount: 0, source: 'loan', active: true }
  ];

  function settings() {
    H.ensureData();
    return data.payrollSettings;
  }

  function ensureComponents() {
    const list = H.db.collection('payrollComponents');
    DEFAULT_COMPONENTS.forEach(def => {
      if (!list.some(c => c.id === def.id)) list.push(H.clone(def));
    });
    return list;
  }

  function activeAllowances(employee, from, to) {
    return data.allowances.filter(a => {
      if (a.employeeId !== employee.id) return false;
      if (String(a.status || 'Aktif').toLowerCase() === 'nonaktif') return false;
      const start = a.start || '';
      return !start || !to || start <= to;
    });
  }

  function attendanceFor(employee, from, to) {
    return data.attendance.filter(a => a.employeeId === employee.id && a.date >= from && a.date <= to);
  }

  function summaryFor(employee, period, from, to) {
    const byNik = H.db.collection('attendanceSummaries').find(s => s.nik === employee.nip &&
      (!period || s.periodStart <= to && s.periodEnd >= from));
    if (byNik) return byNik;
    const att = attendanceFor(employee, from, to);
    const count = code => att.filter(a => a.code === code).length;
    return {
      present: count('H') + count('W') + count('D') + count('C') + count('I'),
      absent: count('A'), sick: count('S'), leave: count('C'),
      overtime: att.filter(a => a.code === 'L' || a.overtime).length,
      mealAllowance: 0, transportAllowance: 0
    };
  }

  function progressiveTax(taxableAnnual, cfg) {
    let tax = 0, lower = 0;
    const brackets = cfg.taxBrackets || [];
    for (const b of brackets) {
      const upper = Number(b.upTo);
      if (taxableAnnual > lower) tax += (Math.min(taxableAnnual, upper) - lower) * Number(b.rate || 0);
      lower = upper;
      if (taxableAnnual <= upper) break;
    }
    return Math.max(0, Math.round(tax));
  }

  function bpjsContribution(base, rateConfig, cfg) {
    const capped = Math.min(base, Number(rateConfig.salaryCap || base));
    return {
      employee: Math.round(capped * Number(rateConfig.employeeRate || 0)),
      employer: Math.round(capped * Number(rateConfig.employerRate || 0))
    };
  }

  function loanInstallment(employee, period) {
    return H.db.collection('loans').filter(l => l.employeeId === employee.id && l.status === 'Aktif')
      .reduce((sum, l) => {
        const start = String(l.startPeriod || '');
        if (start && period && start > period) return sum;
        const paid = Math.max(0, H.int(l.paidInstallments));
        if (paid >= H.int(l.installments)) return sum;
        return sum + Math.min(H.num(l.installment), H.num(l.amount) - paid * H.num(l.installment));
      }, 0);
  }

  H.payroll = {
    ensureComponents,
    settings,
    calculate(employee, opts) {
      const cfg = settings();
      const period = opts.period || H.today().slice(0, 7);
      const from = opts.periodStart || H.monthRange(period)[0];
      const to = opts.periodEnd || H.monthRange(period)[1];
      const comps = ensureComponents().filter(c => c.active !== false);
      const enabled = id => comps.some(c => c.id === id);
      const summary = summaryFor(employee, period, from, to);
      const allowances = activeAllowances(employee, from, to);
      const salary = H.num(employee.salary);
      const earnings = [], deductions = [];
      const push = (arr, name, amount) => { if (amount) arr.push({ name, amount: Math.round(amount) }); };

      const thrMode = opts.type === 'THR';
      let fixedAllowances = 0;
      allowances.forEach(a => {
        const name = a.type || 'Tunjangan';
        const amount = H.num(a.amount);
        if (/jabatan/i.test(name)) push(earnings, name, amount);
        else if (/kinerja|variabel|insentif/i.test(name)) push(earnings, name, amount);
        else { fixedAllowances += amount; push(earnings, name, amount); }
      });
      if (enabled('pc_basic')) push(earnings, 'Gaji Pokok', salary);

      if (enabled('pc_meal')) push(earnings, 'Uang Makan', summary.mealAllowance || summary.present * H.num(cfg.mealRatePerDay));
      if (enabled('pc_transport')) push(earnings, 'Uang Transport', summary.transportAllowance || summary.present * H.num(cfg.transportRatePerDay));
      if (enabled('pc_overtime')) push(earnings, 'Lembur', H.int(summary.overtime) * H.num(cfg.overtimeRatePerDay));

      if (thrMode) {
        const join = employee.joinDate ? new Date(employee.joinDate + 'T00:00:00') : new Date(to);
        const end = new Date(to + 'T00:00:00');
        let months = (end.getFullYear() - join.getFullYear()) * 12 + (end.getMonth() - join.getMonth());
        months = Math.max(1, Math.min(H.int(cfg.thrMonths || 12), months + 1));
        const thrBase = (salary + fixedAllowances) * months / 12;
        earnings.length = 0;
        push(earnings, 'THR', thrBase);
      }

      (data.payrollComponents || []).forEach(c => {
        if (!c.active || c.source && /^(salary|allowance|meal|transport|overtime|absence|bpjs|pph21|loan)$/.test(c.source)) return;
        if (c.type === 'earning') push(earnings, c.name, H.num(c.amount));
        else push(deductions, c.name, H.num(c.amount));
      });

      const gross = earnings.reduce((s, e) => s + e.amount, 0);

      if (enabled('pc_absence') && !thrMode) push(deductions, 'Potongan Absen', H.int(summary.absent) * (salary / Math.max(1, H.num(cfg.workingDaysPerMonth || 30))));

      const bpjsBase = salary + fixedAllowances;
      const kes = bpjsContribution(bpjsBase, cfg.bpjs.kesehatan, cfg);
      const jht = bpjsContribution(bpjsBase, cfg.bpjs.jht, cfg);
      const jp = bpjsContribution(bpjsBase, cfg.bpjs.jp, cfg);
      const jkk = bpjsContribution(bpjsBase, cfg.bpjs.jkk, cfg);
      const jkm = bpjsContribution(bpjsBase, cfg.bpjs.jkm, cfg);
      if (enabled('pc_bpjs_kes') && !thrMode) push(deductions, 'BPJS Kesehatan', kes.employee);
      if (enabled('pc_jht') && !thrMode) push(deductions, 'JHT', jht.employee);
      if (enabled('pc_jp') && !thrMode) push(deductions, 'Jaminan Pensiun', jp.employee);

      const employeeBpjs = kes.employee + jht.employee + jp.employee;
      const ptkpKey = employee.ptkpStatus || employee.taxStatus || 'TK/0';
      const ptkp = H.num(cfg.ptkp[ptkpKey] || cfg.ptkp['TK/0']);
      const taxableBase = Math.max(0, (gross - employeeBpjs) * 12 - ptkp);
      const annualTax = cfg.taxMethod === 'progressive' ? progressiveTax(taxableBase, cfg) : H.num(employee.monthlyTax);
      const monthlyTax = Math.round(annualTax / 12);
      if (enabled('pc_pph21') && !thrMode) push(deductions, 'PPh 21', monthlyTax);

      const installment = loanInstallment(employee, period);
      if (enabled('pc_loan') && !thrMode && installment) push(deductions, 'Pinjaman Karyawan', installment);

      const totalDeduction = deductions.reduce((s, d) => s + d.amount, 0);
      const employerCost = kes.employer + jht.employer + jp.employer + jkk.employer + jkm.employer;

      return {
        employeeId: employee.id, nip: employee.nip, employeeName: employee.name || employee.fullName,
        department: employee.department, period, periodStart: from, periodEnd: to,
        type: opts.type || 'Gaji', earnings, deductions, gross, totalDeduction,
        net: Math.max(0, gross - totalDeduction), employerCost,
        taxableBase, annualTax, monthlyTax, ptkpKey, ptkp,
        attendance: { present: summary.present, absent: summary.absent, sick: summary.sick, leave: summary.leave, overtime: summary.overtime },
        bpjs: { kes, jht, jp, jkk, jkm },
        calculatedAt: new Date().toISOString()
      };
    },

    createRun(opts) {
      const period = String(opts.period || H.today().slice(0, 7));
      const type = opts.type || 'Gaji';
      const existing = H.db.collection('payrollRuns').find(r => r.period === period && r.type === type && r.status !== 'Batal');
      if (existing && !opts.replace) throw new Error('Run payroll periode ini sudah ada. Batalkan atau pilih timpa dengan konfirmasi.');
      if (existing && opts.replace) {
        H.db.collection('payslips').filter(p => p.runId === existing.id).forEach(p => H.db.remove('payslips', p.id));
        H.db.remove('payrollRuns', existing.id);
      }
      const from = opts.periodStart || H.monthRange(period)[0];
      const to = opts.periodEnd || H.monthRange(period)[1];
      const employees = data.employees.filter(e => H.scope.canSeeEmployee(e.id) && String(e.status || 'Aktif') === 'Aktif');
      if (!employees.length) throw new Error('Tidak ada karyawan aktif dalam cakupan Anda.');
      const run = {
        id: H.uid('run'), period, type, periodStart: from, periodEnd: to,
        status: 'Draft', createdAt: new Date().toISOString(), createdBy: (H.auth.current() || {}).username,
        employeeCount: employees.length, note: String(opts.note || '')
      };
      const slips = employees.map(e => ({ id: H.uid('slip'), runId: run.id, ...H.payroll.calculate(e, { period, type, periodStart: from, periodEnd: to }), status: 'Draft' }));
      run.totalGross = slips.reduce((s, p) => s + p.gross, 0);
      run.totalNet = slips.reduce((s, p) => s + p.net, 0);
      run.totalEmployerCost = slips.reduce((s, p) => s + p.employerCost, 0);
      H.db.collection('payrollRuns').unshift(run);
      slips.forEach(s => H.db.collection('payslips').unshift(s));
      H.log('create', 'payroll', run.id, 'Run ' + type + ' periode ' + period + ' — ' + slips.length + ' karyawan');
      return run;
    },

    submitRun(runId) {
      const run = H.db.find('payrollRuns', runId);
      if (!run) throw new Error('Run payroll tidak ditemukan.');
      if (run.status !== 'Draft') throw new Error('Run ini tidak dapat dikirim lagi.');
      run.status = 'Menunggu Persetujuan';
      const approval = H.workflow.start('payroll', run.id, { title: 'Payroll ' + run.type + ' ' + run.period });
      run.approvalId = approval ? approval.id : '';
      H.log('submit', 'payroll', run.id, 'Run dikirim ke workflow');
      return run;
    },

    syncPayslips(runId, status) {
      H.db.collection('payslips').filter(p => p.runId === runId).forEach(p => { p.status = status; });
    },

    markPaid(runId) {
      const run = H.db.find('payrollRuns', runId);
      if (!run || run.status !== 'Disetujui') throw new Error('Run harus disetujui sebelum ditandai dibayar.');
      run.status = 'Dibayar';
      run.paidAt = new Date().toISOString();
      H.payroll.syncPayslips(runId, 'Dibayar');
      H.db.collection('loans').filter(l => l.status === 'Aktif').forEach(l => {
        const slip = H.db.collection('payslips').find(p => p.runId === runId && p.employeeId === l.employeeId);
        if (slip) l.paidInstallments = H.int(l.paidInstallments) + 1;
      });
      H.log('pay', 'payroll', runId, 'Run ditandai dibayar');
      return run;
    },

    bankExport(runId) {
      const run = H.db.find('payrollRuns', runId);
      if (!run) throw new Error('Run tidak ditemukan.');
      const rows = [['NIP', 'Nama Karyawan', 'Bank', 'Nomor Rekening', 'Period', 'Net Salary']];
      H.db.collection('payslips').filter(p => p.runId === runId).forEach(p => {
        const emp = data.employees.find(e => e.id === p.employeeId) || {};
        rows.push([emp.nip || p.nip, emp.name || p.employeeName, emp.bank || '', emp.bankAccount || '', run.period, p.net]);
      });
      H.downloadCSV('transfer_gaji_' + run.period + '.csv', rows);
    },

    payslipsFor(employeeId) {
      return H.db.collection('payslips').filter(p => p.employeeId === employeeId && p.status !== 'Draft');
    },

    recomptableTotals(runId) {
      const slips = H.db.collection('payslips').filter(p => p.runId === runId);
      const run = H.db.find('payrollRuns', runId);
      if (!run) return null;
      run.totalGross = slips.reduce((s, p) => s + p.gross, 0);
      run.totalNet = slips.reduce((s, p) => s + p.net, 0);
      run.totalEmployerCost = slips.reduce((s, p) => s + p.employerCost, 0);
      return run;
    }
  };

  H.payroll.ensureComponents();
})();
