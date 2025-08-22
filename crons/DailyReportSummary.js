const { now } = require('../utils/dayjs');
const cron = require('node-cron');
const User = require('../models/User');
const DailyReport = require('../models/DailyReport');
const Notification = require('../models/Notification');

function getRepWordAndVerb(count) {
  if (count === 1) return { word: "مندوب", verb: "لم يرسل" };
  if (count === 2) return { word: "مندوبان", verb: "لم يرسلا" };
  if (count <= 10) return { word: "مندوبين", verb: "لم يرسلوا" };
  return { word: "مندوباً", verb: "لم يرسلوا" };
}

cron.schedule('59 23 * * *', async () => {
  try {
    const currentTime = now();
    const todayStr = currentTime.format('YYYY-MM-DD');
    const dayName = currentTime.format('dddd');
    const weekNumber = Math.ceil(currentTime.date() / 7);

    if (dayName === 'Friday') {
      console.log('⏭️ Friday - no reports generated');
      return;
    }

    console.log(`🌙 Running end-of-day report processing for ${todayStr}`);

    // Get all companies with active reps
    const companies = await User.aggregate([
      { $match: { role: 'sales', isActive: true } },
      { $group: { _id: "$companyId" } }
    ]);

    for (const { _id: companyId } of companies) {
      // Get all data for the company
      const [reps, reports] = await Promise.all([
        User.find({ companyId, role: 'sales', isActive: true }),
        DailyReport.find({ companyId, date: todayStr })
      ]);

      // Identify missing reports
      const missingReps = reps.filter(r => 
        !reports.some(rep => rep.repId.equals(r._id))
      );

      // Create absent reports for missing reps
      for (const rep of missingReps) {
        const absentReport = new DailyReport({
          companyId: rep.companyId,
          repId: rep._id,
          date: todayStr,
          day: dayName,
          status: 'absent',
          visits: [], // Empty visits array
          stats: {
            totalVisits: 0,
            totalVisited: 0,
            totalNotVisited: 0,
            totalExtra: 0
          },
          notes: ''
        });
        await absentReport.save();
        console.log(`📄 Created absent report for ${rep.fullName}`);
      }

      // Prepare notification data
      const { word: repWord, verb } = getRepWordAndVerb(missingReps.length);
      const allRepsCount = reps.length;
      const missingRepsCount = missingReps.length;

      const notificationData = {
        level: 'info',
        actionType: 'daily_report_ready',
        relatedEntity: {
          entityType: 'company',
          entityId: companyId,
          date: todayStr
        },
        metadata: {
          hasExcelExport: true,
          exportDate: todayStr,
          absentReportsCreated: missingRepsCount
        }
      };

      if (missingRepsCount > 0) {
        notificationData.description = 
          `📅 تقرير يوم ${todayStr} (الأسبوع ${weekNumber})\n\n` +
          `⚠️ تم إنشاء ${missingRepsCount} تقارير غياب تلقائية,\n` +
          `${repWord} ${verb} التقارير الأصلية:\n` +
          missingReps.map((r, i) => `${i+1}- ${r.fullName}`).join('\n') +
          `\n\n📊 لمزيد من التفاصيل، اضغط على الزر أدناه لتحميل ملف Excel.`;
      } else {
        notificationData.description = 
          `📅 تقرير يوم ${todayStr} (الأسبوع ${weekNumber})\n\n` +
          `✅ جميع المندوبين (${allRepsCount}) أرسلوا تقاريرهم.\n\n` +
          `📊 اضغط على الزر أدناه لتنزيل ملف Excel يحتوي على التفاصيل الكاملة.`;
      }

      // Send to admins
      const admins = await User.find({
        companyId,
        role: { $in: ['admin', 'owner'] },
        isActive: true
      });

      for (const admin of admins) {
        await Notification.create({
          ...notificationData,
          userId: admin._id,
          targetUsers: [admin._id]
        });
      }
    }

    console.log('✅ End-of-day processing completed');
  } catch (error) {
    console.error('❌ End-of-day processing failed:', error);
  }
});