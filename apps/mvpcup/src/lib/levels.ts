// TRL (NASA/ISO 16290, IT edition) and MRL (Market Readiness Level) reference scales.
export type Level = { title: string; en: string; desc: string; criteria: string[]; evidence: string[]; mistake: string };
export type Metric = 'TRL' | 'MRL';

export const TRL: Level[] = [
  { title: 'مشاهده اصول فنی', en: 'Basic principles observed', desc: 'اصول فنی و الگوریتم‌های زیربنای راه‌حل مرور و مستند شده‌اند؛ هنوز کدی نوشته نشده.', criteria: ['مسئله فنی و الگوریتم‌های مرتبط مرور و مستند شده', 'فهرست فناوری‌ها، داده‌ها و محدودیت‌های ممکن تهیه شده', 'گزارش مرور فنی یا مراجع مکتوب موجود است'], evidence: ['لینک مقالات یا مستندات فنی', 'گزارش مرور فنی با فهرست منابع'], mistake: 'فقط ایده شفاهی یا اسلاید بدون منبع فنی' },
  { title: 'تدوین مفهوم و معماری', en: 'Technology concept formulated', desc: 'معماری مفهومی (اجزا، API، جریان داده) و فرضیات فنی نوشته شده است.', criteria: ['معماری مفهومی و حالت‌های کاربرد ترسیم شده', 'ریسک‌های فنی اصلی (مقیاس، امنیت، داده) فهرست شده', 'پشته فناوری و رویکرد انتخاب‌شده با دلیل مستند است'], evidence: ['نمودار معماری و مدل داده', 'وایرفریم و فهرست ریسک‌ها'], mistake: 'وایرفریم بدون معماری و تحلیل فنی' },
  { title: 'اثبات مفهوم (PoC)', en: 'Proof of concept', desc: 'کد یا نوت‌بوک PoC برای قابلیت حیاتی اجرا شده و نتیجه ثبت شده است.', criteria: ['کد PoC برای قابلیت حیاتی اجرا شده', 'آزمون روی داده کوچک با نتایج ثبت‌شده انجام شده', 'مخزن کد بازتولیدپذیر وجود دارد'], evidence: ['مخزن گیت با کامیت‌های تاریخ‌دار', 'خروجی اجرای PoC'], mistake: 'دموی ویدیویی بدون کد قابل بازتولید' },
  { title: 'اعتبارسنجی در محیط توسعه', en: 'Validated in lab', desc: 'ماژول‌های اصلی یکپارچه و با آزمون خودکار در محیط توسعه اجرا می‌شوند.', criteria: ['ماژول‌های اصلی یکپارچه و اجرا می‌شوند', 'آزمون خودکار و معیار عملکرد اندازه‌گیری شده', 'محیط مرتبط (staging) تعریف شده است'], evidence: ['گزارش CI و پوشش کد', 'نمودار تأخیر یا دقت'], mistake: 'آزمون فقط دستی و بدون گزارش' },
  { title: 'اعتبارسنجی در staging', en: 'Validated in relevant environment', desc: 'استقرار در محیط شبیه تولید با داده واقع‌نما و سرویس‌های بیرونی.', criteria: ['استقرار در staging با داده واقع‌نما', 'یکپارچگی با سرویس‌های بیرونی یا سندباکس', 'آزمون بار و امنیت پایه انجام شده'], evidence: ['گزارش آزمون بار', 'گزارش اسکن امنیتی'], mistake: 'آزمون فقط با داده ساختگی ساده' },
  { title: 'نسخه آلفا/بتا', en: 'Prototype in relevant environment', desc: 'نسخه آلفا/بتا با کاربران واقعی محدود؛ مستندات و پایش خطا برقرار است.', criteria: ['بتا با ۵ تا ۲۰ کاربر واقعی', 'مستندات فنی و پایش خطا برقرار است', 'مشکلات کاربران ثبت و رفع شده'], evidence: ['لینک بتا و فهرست کاربران', 'داشبورد لاگ و تیکت‌ها'], mistake: 'نمونه فقط روی رایانه تیم کار می‌کند' },
  { title: 'پایلوت در محیط عملیاتی', en: 'Prototype in operational environment', desc: 'اجرا در تولید واقعی با مشتری مستقل؛ قابلیت‌های کلیدی کامل.', criteria: ['پایلوت با مشتری مستقل در تولید', 'پایش uptime، پشتیبان‌گیری و بازیابی آزموده شده', 'باگ‌های حیاتی رفع شده‌اند'], evidence: ['گزارش uptime با تاریخ', 'قرارداد پایلوت'], mistake: 'پایلوت فقط با آشنایان' },
  { title: 'سامانه کامل و واجد شرایط', en: 'System qualified', desc: 'آزمون پذیرش و امنیت انجام؛ مستندات و CI/CD کامل.', criteria: ['تست نفوذ یا ممیزی امنیت انجام شده', 'مستندات کاربر، API و پشتیبانی کامل است', 'انطباق با الزامات و CI/CD برقرار است'], evidence: ['گزارش تست نفوذ', 'runbook و SLA'], mistake: 'آسیب‌پذیری بحرانی باز' },
  { title: 'اثبات در عملیات واقعی', en: 'Proven in operations', desc: 'استفاده پایدار در تولید با کاربران واقعی حداقل ۳ ماه.', criteria: ['استفاده پایدار حداقل ۳ ماه با شاخص‌های ثبت‌شده', 'مدیریت رخداد و نسخه‌های منظم', 'گزارش عملکرد قابل راستی‌آزمایی است'], evidence: ['داشبورد شاخص‌های ۳ ماهه', 'تاریخچه نسخه‌ها'], mistake: 'کاربران ناچیز یا کوتاه‌مدت' },
];

export const MRL: Level[] = [
  { title: 'شناسایی نیاز بازار', en: 'Market need hypothesized', desc: 'مشکل و مخاطب هدف فرضیه‌سازی و تحقیق ثانویه انجام شده است.', criteria: ['مشکل و مخاطب هدف مکتوب شده', 'تحقیق ثانویه و مرور رقبا انجام شده'], evidence: ['گزارش تحقیق بازار', 'جدول رقبا'], mistake: 'برآورد TAM به‌تنهایی اعتبارسنجی نیست' },
  { title: 'اعتبارسنجی مسئله', en: 'Problem validated', desc: 'مسئله با گفت‌وگوی مستقیم با کاربران تأیید شده است.', criteria: ['حداقل ۱۰ مصاحبه ثبت‌شده', 'الگوی تکرارشونده مشکل مستند شده'], evidence: ['یادداشت مصاحبه‌ها با نام و تاریخ'], mistake: 'مصاحبه با دوستان' },
  { title: 'تعریف مشتری و ارزش', en: 'Value proposition defined', desc: 'بخش مشتری، ارزش پیشنهادی و تفاوت با رقبا مشخص شده است.', criteria: ['بخش مشتری و پرسونا تعریف شده', 'ارزش پیشنهادی و فرضیه قیمت نوشته شده'], evidence: ['بوم ارزش پیشنهادی', 'جدول مقایسه قیمت رقبا'], mistake: 'ارزش پیشنهادی کلی' },
  { title: 'آزمون با کاربران اولیه', en: 'Early adopter testing', desc: 'MVP به چند کاربر اولیه رسیده و بازخورد اعمال شده است.', criteria: ['MVP به حداقل ۵ کاربر هدف رسیده', 'بازخورد ثبت و تغییرات اعمال شده'], evidence: ['گزارش بازخورد', 'داده استفاده از MVP'], mistake: 'کاربران فقط دوستان تیم' },
  { title: 'نشانه تناسب محصول-بازار', en: 'Early PMF signals', desc: 'استفاده تکرارشونده و تمایل به پرداخت با شواهد.', criteria: ['استفاده تکرارشونده اندازه‌گیری شده', 'نامه همکاری یا پیش‌فروش وجود دارد'], evidence: ['نمودار بازگشت هفتگی', 'نامه همکاری'], mistake: 'نامه علاقه بدون تعهد مالی' },
  { title: 'اولین مشتریان پرداخت‌کننده', en: 'First paying customers', desc: 'اولین فروش یا پایلوت پولی انجام شده است.', criteria: ['حداقل یک مشتری پرداخت‌کننده', 'قیمت آزموده و درآمد ثبت شده'], evidence: ['فاکتور یا قرارداد'], mistake: 'مشتری فقط از شبکه شخصی' },
  { title: 'ورود به بازار', en: 'Market entry', desc: 'کانال فروش، مدل درآمد و CAC مشخص و اندازه‌گیری شده است.', criteria: ['کانال فروش و مدل درآمد با داده تأیید شده', 'نرخ تبدیل و CAC اندازه‌گیری شده'], evidence: ['گزارش CRM', 'محاسبه CAC'], mistake: 'فروش فقط توسط مؤسسان' },
  { title: 'تقاضای تکرارشونده', en: 'Repeatable demand', desc: 'رشد MRR، churn و LTV/CAC مستند شده است.', criteria: ['MRR با رشد ۳ ماه متوالی', 'churn و LTV/CAC اندازه‌گیری شده'], evidence: ['نمودار MRR و cohort'], mistake: 'رشد یک‌ماهه' },
  { title: 'جذب گسترده', en: 'Broad adoption', desc: 'مشتریان متنوع، شرکای توزیع و رشد پایدار بیش از ۶ ماه.', criteria: ['مشتریان متنوع در چند بخش', 'شرکای توزیع فعال و رشد پایدار'], evidence: ['قرارداد شرکا'], mistake: 'مشتریان از یک بخش' },
  { title: 'موقعیت تثبیت‌شده', en: 'Established position', desc: 'درآمد پایدار و موقعیت رقابتی دفاع‌پذیر.', criteria: ['درآمد پایدار با شواهد مالی', 'موقعیت رقابتی و گسترش مستند'], evidence: ['گزارش مالی قابل راستی‌آزمایی'], mistake: 'رشد مبتنی بر تخفیف' },
];

export const SCALES: Record<Metric, Level[]> = { TRL, MRL };
export const METRIC_NAMES: Record<Metric, string> = { TRL: 'آمادگی فناوری', MRL: 'آمادگی بازار' };

export const RULES = [
  'سطح هر معیار = بالاترین سطحی که همه سنجه‌های آن و سطوح پایین‌تر با شاهد تأیید شده باشد.',
  'اگر فقط بخشی از سنجه‌های یک سطح محقق شده، آن سطح کامل حساب نمی‌شود.',
  'شاهد باید قابل راستی‌آزمایی باشد: لینک، گزارش، لاگ یا قرارداد با تاریخ.',
  'TRL و MRL مستقل‌اند و جداگانه ارزیابی می‌شوند.',
  'داور ابتدا مستقل ارزیابی می‌کند و سپس خودارزیابی تیم را می‌بیند؛ هر تغییر بعدی ثبت می‌شود.',
  'MRL یعنی آمادگی بازار: شاهد باید از مشتری یا بازار واقعی باشد.',
];

export const DOMAINS = ['فین‌تک', 'سلامت', 'آموزش', 'کشاورزی', 'هوش مصنوعی', 'لجستیک', 'انرژی', 'گردشگری'];

export const parseChecks = (s?: string | null): string[] => {
  try { const v = JSON.parse(s || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
};
export const totalCriteria = (m: Metric) => SCALES[m].reduce((a, l) => a + l.criteria.length, 0);
/** Points of each criterion, keyed "level.index" (0-based). Missing = 1 point. */
export type Weights = Partial<Record<Metric, Record<string, number>>>;
export const parseWeights = (s?: string | null): Weights => {
  try { const v = JSON.parse(s || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
};
export const weightOf = (w: Weights | undefined, m: Metric, k: string) => { const v = w?.[m]?.[k]; return typeof v === 'number' && v >= 0 ? v : 1; };
export const totalPoints = (m: Metric, w?: Weights) => SCALES[m].reduce((a, l, i) => a + l.criteria.reduce((b, _, j) => b + weightOf(w, m, `${i}.${j}`), 0), 0);
export const pointsOf = (m: Metric, checks: string[], w?: Weights) =>
  [...new Set(checks)].reduce((a, k) => { const [l, i] = k.split('.').map(Number); return SCALES[m][l]?.criteria[i] !== undefined ? a + weightOf(w, m, k) : a; }, 0);
export const pctOf = (m: Metric, checks: string[], w?: Weights) => { const t = totalPoints(m, w); return t ? (pointsOf(m, checks, w) / t) * 100 : 0; };
export const levelOf = (m: Metric, checks: string[]) => {
  const set = new Set(checks);
  let lv = 0;
  for (let l = 0; l < SCALES[m].length; l++) {
    if (SCALES[m][l].criteria.every((_, i) => set.has(`${l}.${i}`))) lv = l + 1; else break;
  }
  return lv;
};

export const fa = (n: number | null | undefined, digits = 1) =>
  Number(n ?? 0).toLocaleString('fa-IR', { maximumFractionDigits: digits });
export const faDate = (iso?: string | null) =>
  iso ? new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Tehran' }).format(new Date(iso)) : '—';
export const trackCode = (n?: number | null) => `PR-${1000 + (n ?? 0)}`;

export type PhaseStatus = 'soon' | 'open' | 'closed';
export const phaseStatus = (p: { start?: string | null; end?: string | null; manualStatus?: string | null }, now = Date.now()): PhaseStatus => {
  if (p.manualStatus === 'open' || p.manualStatus === 'closed') return p.manualStatus;
  if (p.start && now < +new Date(p.start)) return 'soon';
  if (p.end && now > +new Date(p.end)) return 'closed';
  return 'open';
};
export const STATUS_LABEL: Record<string, string> = { pending: 'در انتظار بررسی', approved: 'تأیید شده', waitlist: 'لیست انتظار', rejected: 'رد شده' };
