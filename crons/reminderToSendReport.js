const { now } = require('../utils/dayjs');
const cron = require('node-cron');
const User = require('../models/User');
const DailyReport = require('../models/DailyReport');
const Notification = require('../models/Notification');

// Helper function for proper Arabic grammar
function getRepWordAndVerb(count) {
  if (count === 1) {
    return { repWord: 'مندوبٌ', verb: 'لم يرسل' };
  } else if (count === 2) {
    return { repWord: 'مندوبانِ', verb: 'لم يرسلا' };
  } else if (count >= 3 && count <= 10) {
    return { repWord: 'مندوبين', verb: 'لم يرسلوا' };
  }
  // For numbers above 10
  return { repWord: 'مندوباً', verb: 'لم يرسلوا' };
}

// Production schedule - runs at 9 PM daily (21:00)
cron.schedule('0 21 * * *', async () => {
  try {
    const currentTime = now();
    const todayStr = currentTime.format('YYYY-MM-DD');
    const dayOfWeek = currentTime.day(); // 0-6 (Sunday-Saturday)

    // Skip entirely if it's Friday (day 5)
    if (dayOfWeek === 5) {
      console.log('Today is Friday - skipping notifications');
      return;
    }

    console.log('Running 9 PM daily report check...');

    // Get all active sales reps
    const allReps = await User.find({ role: 'sales', isActive: true });

    // If no sales reps exist, skip notifications
    if (allReps.length === 0) {
      console.log('No active sales reps found - skipping notifications');
      return;
    }

    // Get today's reports
    const repIds = allReps.map(r => r._id);
    const todayReports = await DailyReport.find({
      repId: { $in: repIds },
      date: todayStr
    });

    // Identify reps who haven't submitted reports
    const repsWithReport = todayReports.map(r => r.repId.toString());
    const repsNoReport = allReps.filter(r => !repsWithReport.includes(r._id.toString()));

    // Send warnings to non-compliant sales reps
    for (const rep of repsNoReport) {
      const notification = new Notification({
        userId: rep._id,
        targetUsers: [rep._id],
        level: 'warning',
        actionType: 'reminder_to_send_report_sales',
        description: `🚨 عزيزي ${rep.fullName}، لم تقم بإرسال تقريرك اليومي حتى الآن. يرجى إرسال التقرير في أقرب وقت ممكن.`,
      });
      await notification.save();
      console.log(`Sent warning to sales rep: ${rep.fullName}`);
    }

    // Get all active admins
    const admins = await User.find({ 
      role: { $in: ['owner', 'admin'] }, 
      isActive: true 
    });

    // Group data by company
    const companyData = {};
    allReps.forEach(rep => {
      const companyId = rep.companyId.toString();
      if (!companyData[companyId]) {
        companyData[companyId] = {
          reps: [],
          reports: []
        };
      }
      companyData[companyId].reps.push(rep);
    });

    todayReports.forEach(report => {
      const companyId = report.companyId.toString();
      if (companyData[companyId]) {
        companyData[companyId].reports.push(report);
      }
    });

    // Send admin notifications
    for (const admin of admins) {
      const adminCompanyId = admin.companyId.toString();
      const company = companyData[adminCompanyId];

      // Skip if no sales reps in this company
      if (!company || company.reps.length === 0) continue;

      // Find missing reports for this company
      const companyRepsWithReport = company.reports.map(r => r.repId.toString());
      const companyRepsNoReport = company.reps.filter(
        r => !companyRepsWithReport.includes(r._id.toString())
      );

      // Skip if all reps have submitted reports
      if (companyRepsNoReport.length === 0) continue;

      // Create admin notification with proper Arabic grammar
      const { repWord, verb } = getRepWordAndVerb(companyRepsNoReport.length);
      
      const adminNotification = new Notification({
        userId: admin._id,
        targetUsers: [admin._id],
        level: 'warning',
        actionType: 'reminder_to_send_report_admin',
        description: `📢 السيد ${admin.fullName}، نود إعلامك بأن ${companyRepsNoReport.length} من أصل ${company.reps.length} ${repWord} ${verb} تقاريرهم اليومية حتى الآن.\n\nالمندوبون المتأخرون:\n${companyRepsNoReport
          .map((r, index) => `${index + 1}- ${r.fullName}`)
          .join('\n')}`
      });

      await adminNotification.save();
      console.log(`Sent notification to admin: ${admin.fullName}`);
    }

    console.log(`✅ 9 PM report check completed. ${repsNoReport.length} sales reps without reports.`);
  } catch (error) {
    console.error('❌ Error in 9 PM report notification cron job:', error);
  }
});