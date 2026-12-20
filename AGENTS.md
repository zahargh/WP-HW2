# AGENTS
- اجرا: `npm install`, `npm run dev`, `npm run typecheck`, `npm run build`
- ممنوع: any، as، @ts-ignore، وابستگی جدید بدون دلیل، منطق لایتنر داخل کامپوننت.
- منطق خالص در src/leitner.ts و src/cloze.ts؛ ورودی ناشناخته فقط با type guard در storage.ts.
- خطاهای تکراری: تایمر بدون cleanup، ثبت دوباره‌ی پاسخ، ذخیره‌ی نتیجه‌ی فیلتر در state.
