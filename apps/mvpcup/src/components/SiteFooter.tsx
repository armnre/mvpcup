import { Link } from '@tanstack/react-router';
import { LogoMark } from './Logo';

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-white/[0.06]">
      <div className="container mx-auto grid gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2 text-lg font-black" dir="ltr"><LogoMark size={30} />MVP<span className="grad-text">Cup</span>.ir</div>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">رقابت استارتاپ‌ها با معیار مشترک آمادگی فناوری (TRL) و آمادگی بازار (MRL)؛ از ایده تا ارائه روی سن.</p>
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <Link to="/register" className="text-muted-foreground hover:text-foreground">پیش‌ثبت‌نام</Link>
          <Link to="/track" className="text-muted-foreground hover:text-foreground">پیگیری وضعیت</Link>
          <Link to="/teams" className="text-muted-foreground hover:text-foreground">گالری تیم‌ها</Link>
          <Link to="/guide" className="text-muted-foreground hover:text-foreground">راهنمای داوری</Link>
          <Link to="/program" className="text-muted-foreground hover:text-foreground">برنامه رویداد</Link>
          <Link to="/results" className="text-muted-foreground hover:text-foreground">نتایج</Link>
        </div>
        <p className="text-sm text-muted-foreground md:text-left">© ۱۴۰۵ MVPCup — همه حقوق محفوظ است.</p>
      </div>
    </footer>
  );
}
