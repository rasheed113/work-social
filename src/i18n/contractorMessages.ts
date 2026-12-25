import type { Language } from './types';

const contractorUrdu: Record<string, string> = {
  "WORK SOCIAL": "ورک سوشل",
  "CONTRACTOR · OPERATIONAL COMMAND CENTER": "کنٹریکٹر · آپریشنل کمانڈ سینٹر",
  "Personal Dashboard": "ذاتی ڈیش بورڈ",
  "CONTRACTOR · DASHBOARD": "کنٹریکٹر · ڈیش بورڈ",
  "Operational Dashboard": "آپریشنل ڈیش بورڈ",
  "A quick operational snapshot of your owned teams, production and outstanding work.": "آپ کی اپنی ٹیموں، پیداوار اور باقی کام کی مختصر صورتحال۔",
  "Add Team": "ٹیم شامل کریں",
  "Add Entry": "اندراج شامل کریں",
  "Open detailed Overview": "تفصیلی جائزہ کھولیں",
  "Open Finance": "مالیات کھولیں",
  "Loading live Contractor metrics…": "کنٹریکٹر کے تازہ اعداد و شمار لوڈ ہو رہے ہیں…",
  "Contractor dashboard could not be loaded.": "کنٹریکٹر ڈیش بورڈ لوڈ نہیں ہو سکا۔",
  "Dashboard unavailable": "ڈیش بورڈ دستیاب نہیں",
  "TAKEN PIECES": "لیے گئے عدد",
  "COMPLETED PIECES": "مکمل عدد",
  "REMAINING PIECES": "باقی عدد",
  "Across your teams": "آپ کی تمام ٹیموں میں",
  "owned teams": "اپنی ٹیمیں",
  "Production progress": "پیداوار کی پیش رفت",
  "Completed pieces compared with the taken-work baseline.": "مکمل عدد کا موازنہ لیے گئے کام کی مجموعی مقدار سے۔",
  "Your Teams": "آپ کی ٹیمیں",
  "TOTAL": "کل",
  "active workers": "فعال کارکن",
  "DONE": "مکمل",
  "LEFT": "باقی",
  "Open Team Dashboard": "ٹیم ڈیش بورڈ کھولیں",
  "No owned teams are available yet. Create a team from the detailed Overview page.": "ابھی آپ کی کوئی ٹیم دستیاب نہیں۔ تفصیلی جائزے کے صفحے سے ٹیم بنائیں۔",
  "＋ Create Team": "＋ ٹیم بنائیں",
  "Create Team": "ٹیم بنائیں",
  "My Teams": "میری ٹیمیں",
  "CONTRACTOR OVERVIEW": "کنٹریکٹر کا جائزہ",
  "Work, in one view.": "کام، ایک ہی نظر میں۔",
  "overall complete": "مجموعی تکمیل",
  "TAKEN": "لیا گیا کام",
  "COMPLETED": "مکمل کام",
  "REMAINING WORK": "باقی کام",
  "pieces remaining": "عدد باقی",
  "No taken work baseline is available yet.": "ابھی لیے گئے کام کا بنیادی ریکارڈ دستیاب نہیں۔",
  "Team deleted successfully": "ٹیم کامیابی سے حذف ہو گئی",
  "has been permanently removed.": "مستقل طور پر ہٹا دی گئی ہے۔",
  "Dismiss": "بند کریں",
  "Overview unavailable": "جائزہ دستیاب نہیں",
  "We could not load your contractor overview. Please try again.": "کنٹریکٹر کا جائزہ لوڈ نہیں ہو سکا۔ دوبارہ کوشش کریں۔",
  "Retry": "دوبارہ کوشش کریں",
  "OPERATIONAL SUMMARY": "آپریشنل خلاصہ",
  "TEAMS IN PROGRESS": "جاری ٹیمیں",
  "COMPLETED TEAMS": "مکمل ٹیمیں",
  "TEAM WORKERS": "ٹیم کے کارکن",
  "NO TEAMS": "کوئی ٹیم نہیں",
  "NONE ACTIVE": "کوئی فعال نہیں",
  "CURRENT TEAM MEMBERS": "موجودہ ٹیم کے ارکان",
  "NEEDS ATTENTION": "توجہ درکار",
  "PRIORITY TEAM": "ترجیحی ٹیم",
  "View Team": "ٹیم دیکھیں",
  "No pending team work": "ٹیم کا کوئی کام باقی نہیں",
  "TEAM OPERATIONS": "ٹیم آپریشنز",
  "workers": "کارکن",
  "Your Work": "آپ کا کام",
  "Team Workspace": "ٹیم ورک اسپیس",
  "No teams yet": "ابھی کوئی ٹیم نہیں",
  "COMPLETE": "مکمل",
  "IN PROGRESS": "جاری",
  "NO WORK": "کوئی کام نہیں",
  "SMART ATTENTION · COMMAND CENTER": "اسمارٹ توجہ · کمانڈ سینٹر",
  "What needs attention now.": "اس وقت کس چیز پر توجہ ضروری ہے؟",
  "LIVE SIGNALS": "براہِ راست اشارے",
  "FINANCE PRESSURE": "مالی دباؤ",
  "WORKLOAD": "کام کا بوجھ",
  "No open pieces": "کوئی کھلا کام نہیں",
  "FINANCE": "مالیات",
  "Covered": "ادائیگی مکمل",
  "Reading…": "پڑھا جا رہا ہے…",
  "OPERATIONS": "آپریشنز",
  "in progress": "جاری",
  "active team workers": "فعال ٹیم کارکن",
  "REAL DATA ONLY": "صرف حقیقی ڈیٹا",
  "SERVER-AUTHORITATIVE SIGNALS": "سرور سے تصدیق شدہ اشارے",
  "WORK INTELLIGENCE": "کام کی صورتحال",
  "How work is actually moving.": "کام حقیقت میں کس طرح آگے بڑھ رہا ہے۔",
  "Today": "آج",
  "7 Days": "7 دن",
  "30 Days": "30 دن",
  "INSUFFICIENT HISTORY": "ریکارڈ ناکافی ہے",
  "Work volume": "کام کی مقدار",
  "Completed movement": "مکمل شدہ کام",
  "Current pressure": "موجودہ باقی کام",
  "WORK MOMENTUM": "کام کی رفتار",
  "NO BASELINE": "بنیادی ریکارڈ موجود نہیں",
  "COMPLETION BASELINE": "تکمیل کا بنیادی ریکارڈ",
  "NO PRIOR COMPLETION": "پہلی تکمیل کا ریکارڈ نہیں",
  "TEAM INTELLIGENCE": "ٹیم کی صورتحال",
  "Where the business is moving.": "کاروبار کس سمت آگے بڑھ رہا ہے۔",
  "MOST ACTIVE": "سب سے زیادہ فعال",
  "completed pieces": "مکمل تعداد",
  "REMAINING": "باقی",
  "7D ACTIVITY": "7 دن کی سرگرمی",
  "WORKERS": "کارکن",
  "Progress": "پیش رفت",
  "NO ACTIVE WORKERS": "کوئی فعال کارکن نہیں",
  "REAL DATA · 7-DAY MOVEMENT WINDOW": "حقیقی ڈیٹا · گزشتہ 7 دن کی پیش رفت",
  "FINANCE INTELLIGENCE": "مالی صورتحال",
  "FINANCE INTELLIGENCE · ALL TEAMS": "مالی صورتحال · تمام ٹیمیں",
  "Financial health": "مالی حالت",
  "INSUFFICIENT DATA": "ڈیٹا ناکافی ہے",
  "DUAL EXPOSURE": "دوہرا مالی دباؤ",
  "COLLECTION PRESSURE": "وصولی کا دباؤ",
  "WORKER EXPOSURE": "کارکنوں کی واجبات",
  "CASH POSITIVE": "مثبت نقد بہاؤ",
  "BALANCED": "متوازن",
  "COLLECTION COVERAGE": "وصولی کی شرح",
  "BUSINESS SIGNAL": "کاروباری اشارہ",
  "CASH IN": "نقد آمد",
  "CASH OUT": "نقد ادائیگی",
  "RECEIVABLE DUE": "وصولی باقی",
  "WORKER DUE": "کارکنوں کی واجبات",
  "WORKER COVERAGE": "کارکن ادائیگی کی شرح",
  "ADVANCE": "ایڈوانس",
  "NET CASH FLOW": "خالص نقد بہاؤ",
  "CONTRACTOR WORKSPACE": "کنٹریکٹر ورک اسپیس",
  "Create a Team": "ٹیم بنائیں",
  "Build a dedicated team for your work operations.": "اپنے کام کے انتظام کے لیے ایک مخصوص ٹیم بنائیں۔",
  "Close": "بند کریں",
  "Team Name": "ٹیم کا نام",
  "Team Purpose": "ٹیم کا مقصد",
  "Creating Team…": "ٹیم بنائی جا رہی ہے…",
  "Team created successfully": "ٹیم کامیابی سے بن گئی",
  "Team ID": "ٹیم آئی ڈی",
  "Copy Team ID": "ٹیم آئی ڈی کاپی کریں",
  "Done": "مکمل",
  "PERMANENT ACTION": "مستقل کارروائی",
  "Keep Team": "ٹیم برقرار رکھیں",
  "Deleting…": "حذف ہو رہی ہے…",
  "Delete Permanently": "مستقل حذف کریں",
  "LIVE": "براہِ راست",
  "CLEAR": "صاف موسم",
  "CLOUDY": "ابر آلود",
  "FOG": "دھند",
  "DRIZZLE": "بوندا باندی",
  "RAIN": "بارش",
  "STORM": "طوفان",
  "WEATHER": "موسم",
  "LOCAL": "مقامی",
  "OPEN": "باقی",
  "EXPOSURE": "مالی دباؤ",
  "WITH REMAINING WORK": "کا کام باقی ہے",
  "team with remaining work": "ٹیم کا کام باقی ہے",
  "teams with remaining work": "ٹیموں کا کام باقی ہے",
  "WORK PRESSURE": "کام کا دباؤ",
  "OPERATING CLEAR": "آپریشن معمول کے مطابق",
  "MOVING UP": "بہتری کی طرف",
  "SLOWING DOWN": "رفتار میں کمی",
  "STEADY": "مستحکم",
  "No completed-output distribution yet.": "مکمل پیداوار کی تقسیم کا ریکارڈ ابھی موجود نہیں۔",
  "Open team workload is still present.": "ٹیموں کا کچھ کام ابھی باقی ہے۔",
  "Current real records do not identify an outstanding command-center condition.": "موجودہ حقیقی ریکارڈ میں کمانڈ سینٹر کے لیے کوئی زیرِ توجہ مسئلہ سامنے نہیں آیا۔",
  "Server-authoritative finance signal": "سرور سے تصدیق شدہ مالی اشارہ",
  "Financial intelligence is not available yet.": "مالی صورتحال کا ریکارڈ ابھی دستیاب نہیں۔",
  "No financial baseline is available yet.": "مالی حساب کا بنیادی ریکارڈ ابھی موجود نہیں۔",
  "Receivables are covered and current cash flow is positive.": "تمام وصولیاں پوری ہیں اور موجودہ نقد بہاؤ مثبت ہے۔",
  "Current receivables and worker obligations are covered.": "موجودہ وصولیاں اور کارکنوں کی واجبات پوری ہیں۔",
  "Cash generation is ahead of worker outflow": "نقد آمد، کارکنوں کو کی گئی ادائیگی سے زیادہ ہے۔",
  "Completion comparison baseline state": "تکمیل کے موازنے کی بنیادی حالت",
  "Work momentum comparison": "کام کی رفتار کا موازنہ",
  "Live ticker": "براہِ راست معلومات کی پٹی",
  "COLLECTION": "وصولی",
  "WORKER": "کارکن",
  "We could not load the current financial intelligence. Please try again.": "موجودہ مالی صورتحال لوڈ نہیں ہو سکی۔ دوبارہ کوشش کریں۔",
  "See what remains, where it sits, how work is moving, and which teams are producing real output.": "دیکھیں کتنا کام باقی ہے، کہاں موجود ہے، کام کس رفتار سے آگے بڑھ رہا ہے اور کون سی ٹیم حقیقی پیداوار دے رہی ہے۔",
  "All teams with a taken-work baseline are complete, or there is no remaining team work to prioritize.": "بنیادی ریکارڈ والی تمام ٹیموں کا کام مکمل ہے، یا ترجیح دینے کے لیے کوئی کام باقی نہیں۔",
  "No contractor-side taken baseline for this team.": "اس ٹیم کے لیے کنٹریکٹر کی جانب سے لیے گئے کام کا بنیادی ریکارڈ موجود نہیں۔",
  "Your contractor account does not have an owned team to operate yet.": "آپ کے کنٹریکٹر اکاؤنٹ میں ابھی انتظام کے لیے کوئی اپنی ٹیم موجود نہیں۔",
  "Deterministic signals from the existing Work and Finance records. No invented alerts, scores, or history.": "موجودہ کام اور مالی ریکارڈ سے حاصل شدہ حقیقی اشارے۔ کوئی فرضی الرٹ، اسکور یا تاریخ شامل نہیں۔",
  "Real taken work and real completed output, bucketed only where records exist. No synthetic history fills the surface.": "صرف حقیقی لیے گئے کام اور مکمل پیداوار دکھائی جاتی ہے، اور صرف انہی مدتوں میں جہاں ریکارڈ موجود ہو۔ فرضی تاریخ شامل نہیں کی جاتی۔",
  "Reading real work movement…": "کام کی حقیقی پیش رفت پڑھی جا رہی ہے…",
  "There are no real work records in this selected period. Additional recorded work is required before movement can be shown.": "منتخب مدت میں کام کا کوئی حقیقی ریکارڈ موجود نہیں۔ پیش رفت دکھانے کے لیے مزید ریکارڈ درکار ہے۔",
  "ONE REAL MOVEMENT POINT": "پیش رفت کا صرف ایک حقیقی ریکارڈ",
  "The selected period contains one timestamped movement point. A trend is intentionally not drawn until more real history exists.": "منتخب مدت میں پیش رفت کا صرف ایک وقت درج ریکارڈ ہے۔ مزید حقیقی ریکارڈ آنے تک رجحان نہیں دکھایا جائے گا۔",
  "Work intelligence time range": "کام کی صورتحال کی مدت",
  "Loading work intelligence": "کام کی صورتحال لوڈ ہو رہی ہے",
  "Teams are ordered by completed output, then real taken volume, then recent activity. Individual worker details stay inside each Team Dashboard.": "ٹیموں کی ترتیب مکمل پیداوار، لیے گئے حقیقی کام اور حالیہ سرگرمی کے مطابق ہے۔ کارکنوں کی تفصیلات متعلقہ ٹیم ڈیش بورڈ میں دستیاب ہیں۔",
  "Overview is intentionally team-level. Individual worker records are available inside each Team Dashboard. Slowdown is shown only when current completed output is lower than the previous 7-day period with a non-zero previous baseline.": "یہ جائزہ صرف ٹیم کی سطح پر ہے۔ کارکنوں کا ریکارڈ متعلقہ ٹیم ڈیش بورڈ میں دستیاب ہے۔ رفتار میں کمی صرف اسی وقت دکھائی جاتی ہے جب موجودہ تکمیل گزشتہ 7 دن کے غیر صفر ریکارڈ سے کم ہو۔",
  "Loading Finance Intelligence": "مالی صورتحال لوڈ ہو رہی ہے",
  "Reading all financial layers…": "تمام مالی تفصیلات پڑھی جا رہی ہیں…",
  "Financial intelligence unavailable": "مالی صورتحال دستیاب نہیں",
  "SERVER-AUTHORITATIVE · ALL TEAMS · STAGE 2 + STAGE 3": "سرور سے تصدیق شدہ · تمام ٹیمیں · مرحلہ 2 + مرحلہ 3",
  "Team and worker intelligence could not be loaded.": "ٹیم اور کارکنوں کی صورتحال لوڈ نہیں ہو سکی۔",
  "Intelligence unavailable": "صورتحال دستیاب نہیں",
  "Reading team movement…": "ٹیم کی پیش رفت پڑھی جا رہی ہے",
  "Loading real team and output records.": "ٹیم اور پیداوار کا حقیقی ریکارڈ لوڈ ہو رہا ہے",
  "There are no contractor-owned teams available for business-wide intelligence.": "کاروباری سطح کی صورتحال کے لیے کنٹریکٹر کی کوئی ٹیم دستیاب نہیں۔",
  "Team Name and Team Purpose are required.": "ٹیم کا نام اور مقصد درج کرنا ضروری ہے۔",
  "Unable to create team.": "ٹیم نہیں بنائی جا سکی۔",
  "You are the Team Leader. Your unique numeric Team ID is ready.": "آپ ٹیم لیڈر ہیں۔ آپ کی منفرد عددی ٹیم آئی ڈی تیار ہے۔",
  "Delete could not be completed. Please try again.": "ٹیم حذف نہیں ہو سکی۔ دوبارہ کوشش کریں۔",
  "This team is no longer eligible for deletion. Refresh and try again.": "اب یہ ٹیم حذف کرنے کے قابل نہیں۔ ریفریش کرکے دوبارہ کوشش کریں۔",
  "No worker membership or taken work is attached to it.": "اس ٹیم کے ساتھ کوئی کارکن رکنیت یا لیا گیا کام منسلک نہیں۔",
  "☁ WEATHER · ALLOW LOCATION FOR LIVE CONDITIONS": "☁ موسم · براہِ راست معلومات کے لیے مقام کی اجازت دیں",
  "⚡ WORK SOCIAL · LIVE COMMAND CENTER": "⚡ ورک سوشل · براہِ راست کمانڈ سینٹر",
  "Work intelligence signals": "کام کی صورتحال کے اشارے",
  "Taken work": "لیا گیا کام",
  "Completed output": "مکمل پیداوار",
  "COMPLETION COMPARISON": "تکمیل کا موازنہ",
  "＋ Create a Team": "＋ ٹیم بنائیں",
  "e.g. Stitching Machine Operators": "مثلاً سلائی مشین آپریٹرز",
  "e.g. Manage daily stitching machine operators and production work.": "روزانہ سلائی مشین آپریٹرز اور پیداواری کام کا انتظام کریں۔",
  "Delete": "حذف کریں",
  "WIND": "ہوا",
  "with remaining work": "کا کام باقی ہے",
  "team": "ٹیم",
  "teams": "ٹیمیں",
  "pcs": "عدد",
  "complete": "مکمل",
  "TEAM": "ٹیم",
  "TEAMS": "ٹیمیں",
  "ACTIVE WORKERS": "فعال کارکن",
  "PAYMENT COVERAGE": "ادائیگی کی شرح",
  "RECEIVABLES COVERED": "وصولیاں پوری ہیں",
  "WORK": "کام",
  "HEALTH": "صحت",
  "⚡ WORK": "⚡ کام",
  "◈ FINANCE": "◈ مالیات",
  "♥ HEALTH": "♥ صحت",
  "remaining": "باقی",
  "completed": "مکمل",
  "events": "سرگرمیاں",
  "real events": "حقیقی سرگرمیاں",
  "WIND SPEED": "ہوا کی رفتار",
  "No active attention signal": "توجہ طلب کوئی فعال اشارہ نہیں",
  "Largest open workload": "سب سے زیادہ باقی کام",
  "TODAY": "آج",
  "7 DAYS": "7 دن",
  "30 DAYS": "30 دن",
  "This permanently removes the empty team.": "اس سے خالی ٹیم مستقل طور پر حذف ہو جائے گی۔",
  "Real work movement chart showing taken and completed pieces over the selected period": "منتخب مدت میں لیے گئے اور مکمل کیے گئے کام کا حقیقی چارٹ",
  "Team intelligence": "ٹیم کی صورتحال",
  "Finance Intelligence": "مالی صورتحال",
  "Live digital clock and weather": "براہِ راست گھڑی اور موسم",
  "Team": "ٹیم",
  "active": "فعال",
  "Taken": "لیا گیا",
  "Completed": "مکمل",
  "Connect · Work · Grow": "جڑیں · کام کریں · ترقی کریں",
  "Invite": "دعوت دیں",
  "Invite friends": "دوستوں کو دعوت دیں",
  "Copy Invite Link": "دعوتی لنک کاپی کریں",
  "More Sharing Options": "مزید شیئرنگ کے اختیارات",
  "Exit Inbox and return Home": "ان باکس سے نکل کر ہوم پر جائیں",
  "Open Chat": "چیٹ کھولیں",
  "Chat": "چیٹ",
  "Home": "ہوم",
  "Work Social": "ورک سوشل",
  "Overview": "جائزہ",
  "Dashboard": "ڈیش بورڈ",
  "Finance": "مالیات",
  "Settings": "ترتیبات",
  "Contractor navigation": "کنٹریکٹر نیویگیشن",
  "Team workspace navigation": "ٹیم ورک اسپیس نیویگیشن",
  "Worker navigation": "ورکر نیویگیشن",
  "Contractor Finance": "کنٹریکٹر کے مالیات",
  "Loading Contractor Finance…": "کنٹریکٹر کے مالیات لوڈ ہو رہے ہیں…",
  "Contractor Finance could not be loaded": "کنٹریکٹر کے مالیات لوڈ نہیں ہو سکے",
  "Company → Contractor": "کمپنی → کنٹریکٹر",
  "The payment is recorded as a real Stage 2 contractor finance transaction for this selected team.": "یہ ادائیگی منتخب ٹیم کے لیے مرحلہ 2 کے حقیقی کنٹریکٹر مالیاتی لین دین کے طور پر درج ہوتی ہے۔",
  "Real financial records": "حقیقی مالی ریکارڈ",
  "Payable": "قابلِ ادائیگی",
  "Received": "وصول شدہ",
  "Due": "واجب الادا",
  "Advance": "ایڈوانس",
  "Commission": "کمیشن",
  "Coverage": "ادائیگی کی شرح",
  "Payment Position": "ادائیگی کی صورتحال",
  "Paid against payable": "قابلِ ادائیگی رقم کے مقابل ادا شدہ",
  "Recent Work": "حالیہ کام",
  "No contractor work entries yet.": "ابھی کنٹریکٹر کے کام کا کوئی ریکارڈ موجود نہیں۔",
  "Unassigned": "غیر مختص",
  "Payment History": "ادائیگیوں کی تاریخ",
  "No contractor payments recorded yet.": "ابھی کنٹریکٹر کی کوئی ادائیگی درج نہیں ہوئی۔",
  "All / unassigned": "تمام / غیر مختص",
  "Payment received": "ادائیگی موصول ہوئی",
  "Edit": "ترمیم",
  "Add Received Amount": "وصول شدہ رقم شامل کریں",
  "RECEIVED PAYMENT": "وصول شدہ ادائیگی",
  "Amount": "رقم",
  "Note": "نوٹ",
  "e.g. Company payment received": "مثلاً کمپنی سے ادائیگی موصول ہوئی",
  "Submitting…": "جمع ہو رہا ہے…",
  "Submit Received Amount": "وصول شدہ رقم جمع کریں",
  "Edit Received Payment": "وصول شدہ ادائیگی میں ترمیم",
  "PAYMENT CONTROL": "ادائیگی کا کنٹرول",
  "Paid at": "ادائیگی کا وقت",
  "Optional payment note": "ادائیگی کا اختیاری نوٹ",
  "Saving…": "محفوظ ہو رہا ہے…",
  "Save Payment Changes": "ادائیگی کی تبدیلیاں محفوظ کریں",
  "Delete Payment?": "ادائیگی حذف کریں؟",
  "DANGER ZONE": "خطرے کا علاقہ",
  "Cancel": "منسوخ کریں",
  "Delete Payment": "ادائیگی حذف کریں",
  "View history →": "تاریخ دیکھیں ←",
  "Payable History": "قابلِ ادائیگی رقم کی تاریخ",
  "Received History": "وصول شدہ رقم کی تاریخ",
  "Due History": "واجب الادا رقم کی تاریخ",
  "Advance History": "ایڈوانس کی تاریخ",
  "Commission History": "کمیشن کی تاریخ",
  "Coverage History": "ادائیگی کی شرح کی تاریخ",
  "WORK VALUE": "کام کی مالیت",
  "CASH RECEIVED": "وصول شدہ رقم",
  "OPEN BALANCE": "باقی واجب الادا رقم",
  "ADVANCE POSITION": "ایڈوانس کی صورتحال",
  "CONTRACTOR EARNING": "کنٹریکٹر کی آمدنی",
  "No work history available.": "کام کی تاریخ دستیاب نہیں۔",
  "No payment history available.": "ادائیگیوں کی تاریخ دستیاب نہیں۔",
  "Please enter a valid received amount greater than zero.": "وصول شدہ رقم صفر سے زیادہ اور درست درج کریں۔",
  "Please select the payment date and time.": "ادائیگی کی تاریخ اور وقت منتخب کریں۔",
  "Received amount submitted successfully.": "وصول شدہ رقم کامیابی سے درج ہو گئی۔",
  "Payment updated successfully.": "ادائیگی کامیابی سے اپ ڈیٹ ہو گئی۔",
  "Payment deleted successfully.": "ادائیگی کامیابی سے حذف ہو گئی۔",
  "Unable to submit payment.": "ادائیگی درج نہیں ہو سکی۔",
  "Unable to update payment.": "ادائیگی اپ ڈیٹ نہیں ہو سکی۔",
  "Unable to delete payment.": "ادائیگی حذف نہیں ہو سکی۔",
  "optional": "اختیاری",
  "Add": "شامل کریں",
  "CONTRACTOR FINANCE": "کنٹریکٹر کے مالیات",
  "Open": "کھولیں",
  "history": "تاریخ",
  "Real contractor work entries contributing to the selected team payable.": "منتخب ٹیم کی قابلِ ادائیگی رقم میں شامل حقیقی کنٹریکٹر کام کا ریکارڈ۔",
  "Real company-to-contractor payments recorded for this team.": "اس ٹیم کے لیے کمپنی سے کنٹریکٹر کو کی گئی حقیقی ادائیگیوں کا ریکارڈ۔",
  "Current payable less payments received against payable.": "موجودہ قابلِ ادائیگی رقم میں سے موصول شدہ ادائیگی منہا کرنے کے بعد باقی رقم۔",
  "Real payment activity represented as advance/excess position.": "ایڈوانس یا اضافی رقم کی صورت میں ظاہر ہونے والی حقیقی ادائیگیوں کی صورتحال۔",
  "Commission is an earning metric, not a payment transaction.": "کمیشن آمدنی کا پیمانہ ہے، ادائیگی کی ٹرانزیکشن نہیں۔",
  "How much of the selected team payable has been covered by received payments.": "منتخب ٹیم کی قابلِ ادائیگی رقم کا کتنا حصہ موصول شدہ ادائیگیوں سے پورا ہوا۔",
  "This removes the payment from the active Stage 2 finance history for the selected team. The accounting record is voided, not physically destroyed.": "اس سے منتخب ٹیم کی فعال مرحلہ 2 مالی تاریخ سے ادائیگی ہٹا دی جائے گی۔ حسابی ریکارڈ منسوخ ہوگا، جسمانی طور پر حذف نہیں ہوگا۔",
  "update the real payment record": "حقیقی ادائیگی کا ریکارڈ اپ ڈیٹ کریں",
  "Authenticated contractor identity is unavailable.": "کنٹریکٹر کی تصدیق شدہ شناخت دستیاب نہیں۔",
  "The selected team context is invalid.": "منتخب ٹیم کی معلومات درست نہیں۔",
  "The selected team context is unavailable or unauthorized.": "منتخب ٹیم کی معلومات دستیاب نہیں یا اس کی اجازت نہیں۔",
};

function translateContractorUrdu(source: string): string | undefined {
  if (contractorUrdu[source]) return contractorUrdu[source];
  const remainingWork = source.match(/^(\d+) teams? with remaining work$/i);
  if (remainingWork) return remainingWork[1] + (remainingWork[1] === '1' ? ' ٹیم کا کام باقی ہے' : ' ٹیموں کا کام باقی ہے');
  const priority = source.match(/^Largest open workload: Team (\d+) · (.+)\.$/);
  if (priority) return 'سب سے زیادہ باقی کام: ٹیم ' + priority[1] + ' · ' + priority[2];
  const due = source.match(/^(PKR [\d,.]+) remains due$/);
  if (due) return `${due[1]} ابھی واجب الادا ہے`;
  const events = source.match(/^(\d[\d,]*) real events · 7d$/);
  if (events) return `${events[1]} حقیقی سرگرمیاں · 7 دن`;
  const coverage = source.match(/^(\d+(?:\.\d+)?%) payment coverage across all teams\.$/);
  if (coverage) return coverage[1] + ' تمام ٹیموں میں ادائیگی کی شرح';
  const dueAndWorker = source.match(/^(PKR [\d,.]+) receivable remains due and (PKR [\d,.]+) worker obligations remain open\.$/);
  if (dueAndWorker) return dueAndWorker[1] + ' وصولی اور ' + dueAndWorker[2] + ' کارکنوں کی واجبات باقی ہیں';
  const openPieces = source.match(/^(\d[\d,]*) pcs open$/);
  if (openPieces) return openPieces[1] + ' عدد کھلے ہیں';
  const remainingPieces = source.match(/^(\d[\d,]*) pcs remain$/);
  if (remainingPieces) return remainingPieces[1] + ' عدد باقی ہیں';
  const active = source.match(/^(\d[\d,]*) active team workers$/);
  if (active) return active[1] + ' فعال ٹیم کارکن';
  const workers = source.match(/^(\d[\d,]*) active workers$/);
  if (workers) return workers[1] + ' فعال کارکن';
  const contribution = source.match(/^(\d+(?:\.\d+)?)% of completed output across your teams\.$/);
  if (contribution) return 'آپ کی تمام ٹیموں کی مکمل پیداوار کا ' + contribution[1] + '%';
  const receivableDue = source.match(/^(PKR [\d,.]+) remains due on contractor receivables\.$/);
  if (receivableDue) return receivableDue[1] + ' کنٹریکٹر کی وصولیوں میں ابھی واجب الادا ہے';
  const workerDue = source.match(/^(PKR [\d,.]+) remains due across team worker payables\.$/);
  if (workerDue) return workerDue[1] + ' ٹیم کے کارکنوں کی ادائیگیوں میں واجب الادا ہے';
  const collection = source.match(/^(\d+(?:\.\d+)?%) collection coverage$/);
  if (collection) return collection[1] + ' وصولی کی شرح';
  const payment = source.match(/^(\d+(?:\.\d+)?%) payment coverage$/);
  if (payment) return payment[1] + ' ادائیگی کی شرح';
  const remainingTeams = source.match(/^(\d+) (TEAM|TEAMS) WITH REMAINING WORK$/);
  if (remainingTeams) return remainingTeams[1] + (remainingTeams[1] === '1' ? ' ٹیم کا کام باقی ہے' : ' ٹیموں کا کام باقی ہے');
  const progress = source.match(/^(\d+) \/ (\d+) in progress$/);
  if (progress) return progress[1] + ' / ' + progress[2] + ' جاری';
  const ticker = source
    .replace(/(\d[\d,]*) TAKEN/g, '$1 لیا گیا')
    .replace(/(\d[\d,]*) COMPLETED/g, '$1 مکمل')
    .replace(/(\d[\d,]*) REMAINING/g, '$1 باقی')
    .replace(/(\d+\/\d+) TEAMS IN PROGRESS/g, '$1 ٹیمیں جاری')
    .replace(/(\d+) ACTIVE WORKERS/g, '$1 فعال کارکن')
    .replace(/(PKR [\d,]+) RECEIVABLE DUE/g, '$1 وصولی باقی')
    .replace(/(PKR [\d,]+) WORKER DUE/g, '$1 کارکنوں کی واجبات')
    .replace(/(\d+(?:\.\d+)?%) COLLECTION COVERAGE/g, '$1 وصولی کی شرح')
    .replace(/(\d+(?:\.\d+)?%) PAYMENT COVERAGE/g, '$1 ادائیگی کی شرح')
    .replace(/(PKR [\d,]+) CASH IN/g, '$1 نقد آمد')
    .replace(/(PKR [\d,]+) CASH OUT/g, '$1 نقد ادائیگی')
    .replace(/(PKR [\d,]+) NET CASH FLOW/g, '$1 خالص نقد بہاؤ')
    .replace(/(\d[\d,]*) REMAINING/g, '$1 باقی')
    .replace(/(\d[\d,]*) pcs COMPLETED/g, '$1 عدد مکمل')
    .replace(/(\d[\d,]*) pcs open/g, '$1 عدد باقی')
    .replace(/(\d[\d,]*) pcs remain/g, '$1 عدد باقی')
    .replace(/(\d[\d,]*) PCS OPEN/g, '$1 عدد باقی')
    .replace(/(\d[\d,]*) LIVE SIGNALS/g, '$1 براہِ راست اشارے')
    .replace(/(PKR [\d,.]+) COLLECTION PRESSURE/g, '$1 وصولی کا دباؤ')
    .replace(/RECEIVABLES COVERED/g, 'وصولیاں پوری ہیں')
    .replace(/(\d[\d,]*) real events/g, '$1 حقیقی سرگرمیاں')
    .replace(/(\d[\d,]*) pcs/g, '$1 عدد');
  if (ticker !== source) return ticker;
  return undefined;
}

/**
 * Locale-specific text catalogs. Keep each language's strings together so a
 * future language is added by registering one catalog and its dynamic rules.
 * English is the source catalog: unknown source text remains readable as-is.
 */
export const contractorCatalogs: Record<Language, Readonly<Record<string, string>>> = {
  en: Object.freeze({}),
  ur: contractorUrdu,
};

const contractorDynamicTranslators: Record<Language, (source: string) => string | undefined> = {
  en: () => undefined,
  ur: translateContractorUrdu,
};

/** Legacy source-text adapter; new UI should prefer stable namespaced keys. */
export function contractorCopy(language: Language, source: string): string {
  return contractorCatalogs[language][source]
    ?? contractorDynamicTranslators[language](source)
    ?? source;
}

export function hasContractorTranslation(language: Language, source: string): boolean {
  return language === 'en'
    || contractorCatalogs[language][source] !== undefined
    || contractorDynamicTranslators[language](source) !== undefined;
}
