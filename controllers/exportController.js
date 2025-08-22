const DailyReport = require('../models/DailyReport');
const Customer = require('../models/Customer');
const Sample = require('../models/Sample');
const Product = require('../models/Product');
const VisitPlan = require('../models/VisitPlan');
const User = require('../models/User');
const ExcelJS = require('exceljs');
const { now } = require('../utils/dayjs'); 

exports.exportDailyReportById = async (req, res) => {
  try {
    const { id } = req.params;

    const report = await DailyReport.findById(id)
      .populate('repId', 'fullName')
      .populate('visits.customerId', 'fullName city');

    if (!report) {
      return res.status(404).json({ message: 'لم يتم العثور على التقرير' });
    }

    const samples = await Sample.find({ reportId: id }).populate('productId', 'name weight weightUnit unitType');

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('تقرير يومي');

    const headerStyle = {
      font: { bold: true, size: 13 },
      alignment: { vertical: 'middle', horizontal: 'center' },
      fill: {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFDCE6F1' }
      }
    };

    const titleStyle = {
      font: { bold: true, size: 16 },
      alignment: { vertical: 'middle', horizontal: 'center' }
    };

    // ====== عنوان التقرير ======
    sheet.mergeCells('A1', 'H1');
    sheet.getCell('A1').value = '📋 ملخص التقرير اليومي';
    sheet.getCell('A1').style = titleStyle;
    sheet.addRow([]);

    const generalInfo = [
      ['🆔 رقم التقرير', report._id.toString()],
      ['📅 التاريخ', report.date || 'تاريخ غير صالح'],
      ['📆 اليوم', report.day],
      ['👤 اسم المندوب', report.repId?.fullName || 'غير معروف'],
      ['📝 ملاحظات عامة', report.notes || '-']
    ];
    generalInfo.forEach(row => sheet.addRow(row));
    sheet.addRow([]);

    const stats = [
      ['إجمالي الزيارات', report.stats.totalVisits],
      ['الزيارات المنجزة', report.stats.totalVisited],
      ['الزيارات غير المنجزة', report.stats.totalNotVisited],
      ['الزيارات الإضافية', report.stats.totalExtra]
    ];
    stats.forEach(row => sheet.addRow(row));
    sheet.addRow([]);

    // ====== جدول الزيارات ======
    sheet.addRow(['اسم العميل', 'كود العميل', 'المدينة', 'الحالة', 'سبب عدم الزيارة', 'ملاحظات الزيارة', 'المدة (دقيقة)', 'زيارة إضافية'])
      .eachCell(cell => Object.assign(cell.style, headerStyle));

    report.visits.forEach(visit => {
      sheet.addRow([
        visit.customerId?.fullName || '-',
        visit.customerCode || '-',
        visit.customerId?.city || '-',
        visit.status === 'visited' ? 'تمت' : 'لم تتم',
        visit.reason || '-',
        visit.notes || '-',
        visit.duration || 0,
        visit.isExtra ? 'نعم' : 'لا'
      ]);
    });
    sheet.addRow([]);

    // ====== جدول العينات ======
    if (samples.length) {
      sheet.addRow(['نوع المستلم', 'اسم المنتج', 'الكمية', 'الوزن', 'وحدة الوزن', 'نوع الوحدة', 'كود العميل', 'اسم العميل', 'ملاحظات'])
        .eachCell(cell => Object.assign(cell.style, headerStyle));

      samples.forEach(sample => {
        const customer = report.visits.find(v => v._id.equals(sample.visitId))?.customerId;
        sheet.addRow([
          sample.type === 'customer' ? 'عميل' : 'استخدام شخصي',
          sample.productId?.name || '-',
          sample.quantity,
          sample.productId?.weight || '-',
          sample.productId?.weightUnit || '-',
          sample.productId?.unitType || '-',
          customer?.customerCode || '-',
          customer?.fullName || '-',
          sample.notes || '-'
        ]);
      });
    }

    // Auto-size columns
    sheet.columns.forEach(col => {
      let maxLength = 12;
      col.eachCell({ includeEmpty: true }, cell => {
        const len = (cell.value || '').toString().length;
        if (len > maxLength) maxLength = len;
      });
      col.width = maxLength + 2;
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    const fileName = 'report-2025-08-03.xlsx'; // فقط أحرف وأرقام
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error('Export error:', err);
    res.status(500).json({ message: 'فشل في تصدير التقرير' });
  }
};

// Arabic grammar helper for missing reps
function getRepWordAndVerb(count) {
  if (count === 1) return { word: "مندوب", verb: "لم يرسل" };
  if (count === 2) return { word: "مندوبان", verb: "لم يرسلا" };
  if (count <= 10) return { word: "مندوبين", verb: "لم يرسلوا" };
  return { word: "مندوباً", verb: "لم يرسلوا" };
}

exports.exportDailySummary = async (req, res) => {
  try {
    const { date } = req.params;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: 'صيغة التاريخ غير صالحة. يجب أن تكون YYYY-MM-DD' });
    }

    const currentTime = now(date);
    const todayStr = currentTime.format('YYYY-MM-DD');
    const dayName = currentTime.format('dddd');
    const weekNumber = Math.ceil(currentTime.date() / 7);

    if (dayName === 'Friday') {
      return res.status(400).json({ message: 'لا يوجد تقرير ليوم الجمعة' });
    }

    const companies = await User.aggregate([
      { $match: { role: 'sales', isActive: true } },
      { $group: { _id: "$companyId" } }
    ]);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'SalesApp';
    workbook.created = new Date();

    // Styles
    const headerStyle = {
      font: { bold: true, color: { argb: 'FFFFFFFF' } },
      alignment: { horizontal: 'center', vertical: 'middle' },
      fill: { type: 'pattern', pattern:'solid', fgColor: { argb: 'FF4472C4' } },
      border: { top: {style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} }
    };

    const titleStyle = {
      font: { bold: true, size: 16 },
      alignment: { horizontal: 'center', vertical: 'middle' }
    };

    const highlightStyle = {
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFEB9C' } }
    };

    for (const { _id: companyId } of companies) {
      const [reps, visitPlans, reports] = await Promise.all([
        User.find({ companyId, role: 'sales', isActive: true }),
        VisitPlan.find({ companyId }),
        DailyReport.find({ companyId, date: todayStr }).populate('repId', 'fullName')
      ]);

      const plannedVisits = visitPlans.reduce((sum, plan) => {
        const todayPlan = plan.days.find(d => d.day === dayName && d.weekNumber === weekNumber);
        return sum + (todayPlan ? todayPlan.customers.length : 0);
      }, 0);

      let completedVisits = 0, cancelledVisits = 0, extraVisits = 0;
      const repsStats = [];

      for (const rep of reps) {
        const repReport = reports.find(r => r.repId._id.equals(rep._id));
        const repVisits = visitPlans.find(p => p.repId.equals(rep._id))?.days
          .find(d => d.day === dayName && d.weekNumber === weekNumber)?.customers || [];

        const planned = repVisits.length;
        let completed = 0, cancelled = 0, extra = 0;

        if (repReport) {
          repReport.visits.forEach(v => {
            if (!v.isExtra && v.status === 'visited') completed++;
            else if (!v.isExtra && v.status === 'not_visited') cancelled++;
            else if (v.isExtra && v.status === 'visited') extra++;
          });
        }

        completedVisits += completed;
        cancelledVisits += cancelled;
        extraVisits += extra;

        repsStats.push({
          name: rep.fullName,
          submitted: !!repReport,
          planned,
          completed,
          cancelled,
          extra,
          percentage: planned > 0 ? Math.round((completed / planned) * 100) : 0
        });
      }

      const sheet = workbook.addWorksheet(`شركة ${companyId}`);

      // Title
      sheet.mergeCells('A1:F1');
      sheet.getCell('A1').value = `📊 ملخص أداء اليوم - ${todayStr} (${dayName} - الأسبوع ${weekNumber})`;
      sheet.getCell('A1').style = titleStyle;
      sheet.addRow([]);

      // Company Summary Header
      sheet.addRow(['إحصائيات عامة']).eachCell(c => c.style = headerStyle);
      // Company Summary Columns
      sheet.addRow([
        'عدد الزيارات المخطط لها',
        'عدد الزيارات المنجزة',
        'النسبة المئوية من الزيارات المنجزة الى الزيارات المخطط لها',
        'عدد الزيارات الملغاة',
        'عدد الزيارات الإضافية',
        'عدد المندوبين'
      ]).eachCell(c => c.style = headerStyle);

      // Company Summary Data
      const companyPercent = plannedVisits > 0 ? Math.round((completedVisits / plannedVisits) * 100) : 0;
      sheet.addRow([
        plannedVisits,
        completedVisits,
        `${companyPercent}%`,
        cancelledVisits,
        extraVisits,
        repsStats.length
      ]);

      sheet.addRow([]);

      // Reps Performance Header
      sheet.addRow(['أداء المندوبين']).eachCell(c => c.style = headerStyle);

      // Reps Table Header
      sheet.addRow(['اسم المندوب', 'هل قدم التقرير اليومي', 'عدد الزيارات المخطط لها', 'عدد الزيارات المنفذة', 'نسبة المئوية الزيارات التي تم تنفيذها من المخطط لها', 'عدد زيارات الإضافية'])
        .eachCell(c => c.style = headerStyle);

      // Reps Data Rows
      repsStats.forEach(rep => {
        const row = sheet.addRow([
          rep.name,
          rep.submitted ? '✅' : '❌',
          rep.planned,
          rep.completed,
          `${rep.percentage}%`,
          rep.extra
        ]);

        if (!rep.submitted) {
          row.eachCell(c => c.style = highlightStyle);
        }
      });

      sheet.addRow([]);

      // Missing reps section
      const missingReps = reps.filter(r => !reports.some(rep => rep.repId._id.equals(r._id)));
      const { word: repWord, verb } = getRepWordAndVerb(missingReps.length);

      sheet.addRow([`${repWord} ${verb} التقارير:`]);
      if (missingReps.length > 0) {
        missingReps.forEach(r => sheet.addRow([r.fullName]));
      } else {
        sheet.addRow(['جميع المندوبين قدموا تقاريرهم']);
      }

      // Adjust column widths nicely
      sheet.columns.forEach(col => {
        col.width = Math.min(
          Math.max(
            col.values.reduce((max, val) => Math.max(max, val ? val.toString().length : 0), 10) + 2,
            10
          ),
          30
        );
      });

      if (companies.length > 1) workbook.addWorksheet('_spacer');
    }

    // Remove trailing spacer if exists
    if (
      workbook.worksheets.length > 1 &&
      workbook.worksheets[workbook.worksheets.length - 1].name === '_spacer'
    ) {
      workbook.removeWorksheet('_spacer');
    }

    const fileName = `ملخص يوم ${todayStr}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`
    );

    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    console.error('Export summary error:', error);
    res.status(500).json({
      message: 'فشل في تصدير الملخص اليومي',
      error: error.message
    });
  }
};