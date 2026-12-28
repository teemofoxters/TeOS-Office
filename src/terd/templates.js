window.TERD_TEMPLATES = [
  {
    id: 'blank',
    cat: 'basic',
    title: { ru: 'Пустой документ', en: 'Blank Document' },
    page: { size: 'A4', orientation: 'portrait', margins: { top: 2, bottom: 2, left: 2, right: 2 } },
    preview: `<div style="background:#fff;height:100%;padding:12px;"></div>`,
    html: `<p><br></p>`
  },
  {
    id: 'facet',
    cat: 'basic',
    title: { ru: 'Facet (Office 2013)', en: 'Facet Design' },
    page: { size: 'A4', orientation: 'portrait', margins: { top: 2, bottom: 2, left: 2, right: 2 } },
    preview: `<div style="background:#fff;height:100%;padding:12px;display:flex;flex-direction:column;justify-content:space-between;font-family:sans-serif;">
      <div><div style="color:#659e24;font-size:18px;font-weight:700;">Title</div><div style="color:#7ab533;font-size:9px;font-weight:600;border-bottom:1.5px solid #a2ce5f;padding-bottom:3px;margin-bottom:8px;">Subtitle</div>
      <div style="height:4px;background:#cbd5e1;margin-bottom:4px;width:90%;"></div><div style="height:4px;background:#cbd5e1;margin-bottom:4px;width:78%;"></div><div style="height:4px;background:#e2e8f0;width:62%;"></div></div>
      <div style="display:flex;gap:3px;"><span style="flex:1;height:10px;background:#7cb342;"></span><span style="flex:1;height:10px;background:#558b2f;"></span><span style="flex:1;height:10px;background:#f9a825;"></span><span style="flex:1;height:10px;background:#ef6c00;"></span><span style="flex:1;height:10px;background:#8d6e63;"></span></div>
    </div>`,
    html: `<h1 style="color:#558b2f;font-size:32pt;margin-bottom:4px;">Заголовок документа</h1>
<p style="color:#7cb342;font-size:14pt;border-bottom:2px solid #9ccc65;padding-bottom:8px;margin-top:0;">Подзаголовок · Tecrosoft Office 366</p>
<p>Этот шаблон вдохновлён классическим стилем <strong>Facet</strong> из Office 2013 и переосмыслен для Terd. Замените этот текст своим содержанием, добавьте таблицы, диаграммы и настройте поля справа.</p>
<h2 style="color:#558b2f;">Ключевые разделы</h2>
<ul>
  <li>Чёткая иерархия заголовков и акцентов</li>
  <li>Автоматическое оглавление на вкладке «Ссылки»</li>
  <li>Экспорт в <code>.docx</code>, <code>.pdf</code> и <code>.terd</code></li>
</ul>
<div style="display:flex;gap:6px;margin-top:28px;height:14px;">
  <span style="flex:1;background:#7cb342;display:block;"></span>
  <span style="flex:1;background:#558b2f;display:block;"></span>
  <span style="flex:1;background:#fbc02d;display:block;"></span>
  <span style="flex:1;background:#f97316;display:block;"></span>
  <span style="flex:1;background:#2b579a;display:block;"></span>
</div>`
  },
  {
    id: 'single-spaced',
    cat: 'basic',
    title: { ru: 'Одинарный интервал', en: 'Single Spaced Clean' },
    page: { size: 'A4', orientation: 'portrait', margins: { top: 1.8, bottom: 1.8, left: 2.2, right: 2.2 } },
    preview: `<div style="background:#fff;height:100%;padding:14px;font-family:sans-serif;">
      <div style="color:#2B579A;font-size:19px;font-weight:800;margin-bottom:10px;">Aa</div>
      <div style="height:3px;background:#94a3b8;margin-bottom:4px;width:95%;"></div>
      <div style="height:3px;background:#cbd5e1;margin-bottom:4px;width:90%;"></div>
      <div style="height:3px;background:#cbd5e1;margin-bottom:4px;width:94%;"></div>
      <div style="height:3px;background:#cbd5e1;margin-bottom:10px;width:65%;"></div>
      <div style="height:3px;background:#94a3b8;margin-bottom:4px;width:92%;"></div>
      <div style="height:3px;background:#cbd5e1;width:82%;"></div>
    </div>`,
    html: `<h1 style="color:#2B579A;margin-bottom:6px;">Заметка</h1>
<p style="line-height:1.15;margin-top:0;">Компактный документ с одинарным межстрочным интервалом, идеально подходящий для конспектов, технических спецификаций и быстрых черновиков.</p>
<p style="line-height:1.15;">Используйте инспектор Apple Pages справа, чтобы мгновенно переключать шрифт, отступы, колонки и фон абзаца.</p>`
  },
  {
    id: 'cv-modern',
    cat: 'cv',
    title: { ru: 'Современное резюме', en: 'Modern Curriculum Vitae' },
    page: { size: 'A4', orientation: 'portrait', margins: { top: 1.6, bottom: 1.6, left: 1.8, right: 1.8 } },
    preview: `<div style="background:#fff;height:100%;font-family:sans-serif;overflow:hidden;">
      <div style="background:#1e3a5f;color:#fff;padding:10px 12px;"><div style="font-size:11px;font-weight:800;">ALEXANDER IVANOV</div><div style="font-size:6px;color:#93c5fd;">PRODUCT DESIGNER</div></div>
      <div style="padding:8px 12px;">
        <div style="font-size:7px;font-weight:700;color:#2B579A;border-bottom:1px solid #cbd5e1;margin-bottom:4px;">EXPERIENCE</div>
        <div style="height:3px;background:#94a3b8;width:80%;margin-bottom:3px;"></div>
        <div style="height:3px;background:#cbd5e1;width:92%;margin-bottom:8px;"></div>
        <div style="font-size:7px;font-weight:700;color:#F97316;border-bottom:1px solid #fed7aa;margin-bottom:4px;">SKILLS</div>
        <div style="display:flex;gap:3px;"><span style="background:#eff6ff;color:#1e40af;font-size:5px;padding:1px 4px;border-radius:3px;">UI/UX</span><span style="background:#fff7ed;color:#c2410c;font-size:5px;padding:1px 4px;border-radius:3px;">Systems</span></div>
      </div>
    </div>`,
    html: `<div style="background:#1e3a5f;color:#ffffff;padding:22px 26px;border-radius:8px;margin-bottom:18px;">
  <h1 style="color:#ffffff;margin:0;font-size:24pt;letter-spacing:0.5px;">Александр Иванов</h1>
  <p style="color:#bfdbfe;margin:4px 0 0;font-size:11pt;">Product Designer &amp; Frontend Engineer · Москва / Remote · hello@tecrosoft.dev</p>
</div>
<h2 style="color:#2B579A;border-bottom:2px solid #dbeafe;padding-bottom:4px;">Опыт работы</h2>
<p><strong>Lead Product Designer — Tecrosoft Studio</strong> <span style="color:#64748b;">(2023 — настоящее время)</span></p>
<ul>
  <li>Спроектировал дизайн-систему Project 366 (Office 2013 + Apple Pages).</li>
  <li>Увеличил скорость работы редактора документов на 42%.</li>
</ul>
<h2 style="color:#2B579A;border-bottom:2px solid #dbeafe;padding-bottom:4px;">Образование</h2>
<p><strong>МГТУ им. Баумана</strong> — Информатика и вычислительная техника, 2019–2023</p>
<h2 style="color:#F97316;border-bottom:2px solid #fed7aa;padding-bottom:4px;">Ключевые навыки</h2>
<p>UI/UX Design · Electron · TypeScript · Typography · Design Systems · OOXML</p>`
  },
  {
    id: 'proposal',
    cat: 'business',
    title: { ru: 'Коммерческое предложение', en: 'Business Proposal' },
    page: { size: 'A4', orientation: 'portrait', margins: { top: 2, bottom: 2, left: 2, right: 2 } },
    preview: `<div style="background:#fff;height:100%;font-family:sans-serif;padding:12px;">
      <div style="border-left:4px solid #2B579A;padding-left:7px;margin-bottom:10px;"><div style="font-size:11px;font-weight:800;color:#1e293b;">Proposal</div><div style="font-size:6px;color:#64748b;">Q1 2027 Strategy</div></div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:3px;margin-top:10px;">
        <div style="background:#eff6ff;height:18px;border-radius:2px;"></div>
        <div style="background:#fff7ed;height:18px;border-radius:2px;"></div>
        <div style="background:#f0fdf4;height:18px;border-radius:2px;"></div>
      </div>
      <div style="margin-top:10px;border:1px solid #e2e8f0;height:28px;"></div>
    </div>`,
    html: `<div style="border-left:5px solid #2B579A;padding-left:16px;margin-bottom:20px;">
  <p style="color:#F97316;font-weight:700;letter-spacing:1.2px;font-size:9pt;margin:0;">TECROSOFT OFFICE 366</p>
  <h1 style="margin:4px 0;color:#0f172a;">Коммерческое предложение</h1>
  <p style="color:#64748b;margin:0;">Подготовлено: Декабрь 2026 · Версия 1.0</p>
</div>
<h2>1. Краткое резюме</h2>
<p>Предлагаем внедрение пакета <strong>Project 366</strong> (Terd, TeroPoint, Texcel) для повышения продуктивности команды при работе с документами, презентациями и отчётами.</p>
<h2>2. План и бюджет</h2>
<table>
  <tr><th>Этап</th><th>Срок</th><th>Стоимость</th></tr>
  <tr><td>Пилотный запуск (Terd)</td><td>2 недели</td><td>$1,200</td></tr>
  <tr><td>Обучение команды</td><td>1 неделя</td><td>$600</td></tr>
  <tr><td>Поддержка 366 дней</td><td>12 месяцев</td><td>$2,400</td></tr>
</table>
<blockquote><strong>Результат:</strong> единый стандарт документов с нативным экспортом в DOCX и PDF.</blockquote>`
  },
  {
    id: 'letter',
    cat: 'letters',
    title: { ru: 'Деловое письмо', en: 'Official Letter' },
    page: { size: 'A4', orientation: 'portrait', margins: { top: 2.2, bottom: 2, left: 2.4, right: 2.2 } },
    preview: `<div style="background:#fff;height:100%;padding:12px;font-family:Georgia,serif;">
      <div style="font-size:8px;font-weight:700;color:#2B579A;border-bottom:2px solid #F97316;padding-bottom:3px;margin-bottom:8px;">TECROSOFT CORP.</div>
      <div style="font-size:6px;color:#64748b;margin-bottom:8px;">28 Dec 2026</div>
      <div style="height:3px;background:#cbd5e1;width:95%;margin-bottom:3px;"></div>
      <div style="height:3px;background:#cbd5e1;width:88%;margin-bottom:3px;"></div>
      <div style="height:3px;background:#cbd5e1;width:72%;margin-bottom:12px;"></div>
      <div style="font-size:6px;color:#334155;font-style:italic;">Sincerely,</div>
    </div>`,
    html: `<p style="color:#2B579A;font-weight:800;font-size:14pt;letter-spacing:1px;border-bottom:2px solid #F97316;padding-bottom:8px;">TECROSOFT CORPORATION</p>
<p style="text-align:right;color:#64748b;">28 декабря 2026 г.</p>
<p><strong>Кому:</strong> Руководителю отдела разработки<br><strong>От:</strong> Команды Project 366</p>
<p>Здравствуйте!</p>
<p>Рады представить первый релиз текстового редактора <strong>Terd 1.0</strong> из нового офисного пакета <em>Tecrosoft Office 366</em>. Мы объединили скорость и знакомую ленту Office 2013 с элегантным инспектором и шаблонами Apple Pages.</p>
<p>Будем рады получить ваши отзывы и предложения для следующих приложений пакета — <strong>TeroPoint</strong> и <strong>Texcel</strong>.</p>
<p style="margin-top:28px;">С уважением,<br><strong>Teemo Foxters</strong><br><span style="color:#64748b;">Project 366 Lead</span></p>`
  },
  {
    id: 'report',
    cat: 'reports',
    title: { ru: 'Годовой отчёт 366', en: 'Annual Report 366' },
    page: { size: 'A4', orientation: 'portrait', margins: { top: 2, bottom: 2, left: 2, right: 2 } },
    preview: `<div style="background:#fff;height:100%;font-family:sans-serif;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#2B579A,#0f2a52);color:#fff;padding:12px;height:44%;">
        <div style="font-size:6px;color:#fdba74;font-weight:700;">ANNUAL REPORT</div>
        <div style="font-size:15px;font-weight:800;line-height:1.05;">2026</div>
      </div>
      <div style="padding:10px 12px;">
        <div style="height:4px;background:#334155;width:60%;margin-bottom:5px;"></div>
        <div style="height:3px;background:#cbd5e1;width:95%;margin-bottom:3px;"></div>
        <div style="height:3px;background:#cbd5e1;width:85%;"></div>
      </div>
    </div>`,
    html: `<div style="background:linear-gradient(135deg,#2B579A,#15305a);color:#ffffff;padding:30px 28px;border-radius:10px;margin-bottom:22px;">
  <p style="color:#fdba74;font-weight:700;letter-spacing:1.6px;margin:0;font-size:9pt;">TECROSOFT OFFICE 366</p>
  <h1 style="color:#ffffff;font-size:30pt;margin:6px 0;">Годовой отчёт 2026</h1>
  <p style="color:#dbeafe;margin:0;">Итоги развития экосистемы, метрики и планы на следующий год</p>
</div>
<h2>Основные показатели</h2>
<table>
  <tr><th>Метрика</th><th>Q1</th><th>Q2</th><th>Q3</th><th>Q4</th></tr>
  <tr><td>Активные пользователи</td><td>12 400</td><td>28 900</td><td>47 300</td><td>74 800</td></tr>
  <tr><td>Создано документов</td><td>84 000</td><td>210 000</td><td>390 000</td><td>640 000</td></tr>
  <tr><td>Экспорт в DOCX / PDF</td><td>92%</td><td>95%</td><td>97%</td><td>99%</td></tr>
</table>
<h2>Стратегические цели</h2>
<ol>
  <li>Выпуск <strong>TeroPoint</strong> (презентации) в Q1 2027.</li>
  <li>Выпуск <strong>Texcel</strong> (электронные таблицы) в Q2 2027.</li>
  <li>Облачная синхронизация профилей и стилей с TeOS 1.0.</li>
</ol>`
  },
  {
    id: 'newsletter',
    cat: 'newsletters',
    title: { ru: 'Информационный бюллетень', en: 'Editorial Newsletter' },
    page: { size: 'A4', orientation: 'portrait', margins: { top: 1.8, bottom: 1.8, left: 1.8, right: 1.8 } },
    preview: `<div style="background:#fff;height:100%;font-family:sans-serif;overflow:hidden;">
      <div style="background:#134e4a;color:#fff;padding:8px 10px;">
        <div style="font-size:9px;font-weight:800;">Newsletter Title</div>
        <div style="font-size:5px;color:#99f6e4;">Issue #12 · December</div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:8px 10px;">
        <div><div style="height:3px;background:#64748b;margin-bottom:3px;"></div><div style="height:3px;background:#cbd5e1;margin-bottom:3px;"></div><div style="height:3px;background:#cbd5e1;"></div></div>
        <div><div style="height:3px;background:#64748b;margin-bottom:3px;"></div><div style="height:3px;background:#cbd5e1;margin-bottom:3px;"></div><div style="height:3px;background:#cbd5e1;"></div></div>
      </div>
    </div>`,
    html: `<div style="background:#115e59;color:#ffffff;padding:20px 24px;border-radius:8px;margin-bottom:18px;">
  <h1 style="color:#ffffff;margin:0;font-size:24pt;">Вестник Project 366</h1>
  <p style="color:#99f6e4;margin:4px 0 0;">Выпуск №12 · Декабрь 2026</p>
</div>
<h2>Главное событие месяца</h2>
<p>Запущена первая программа офисного пакета <strong>Terd</strong>. Гибридный интерфейс позволяет комфортно работать тем, кто вырос на Microsoft Office 2013, и поклонникам минимализма Apple Pages.</p>
<blockquote>«Лучший дизайн объединяет функциональную плотность с визуальным спокойствием.»</blockquote>
<h2>Коротко о новом</h2>
<ul>
  <li>Нативная работа с файлами <code>.docx</code>, <code>.pdf</code> и <code>.terd</code></li>
  <li>12 готовых шаблонов в меню запуска</li>
  <li>Интерактивный инспектор с переключением стилей и параметров страницы</li>
</ul>`
  },
  {
    id: 'certificate',
    cat: 'certificates',
    title: { ru: 'Сертификат отличия', en: 'Certificate of Excellence' },
    page: { size: 'A4', orientation: 'landscape', margins: { top: 1.5, bottom: 1.5, left: 1.5, right: 1.5 } },
    preview: `<div style="background:#fff;height:100%;padding:8px;font-family:sans-serif;display:flex;align-items:center;justify-content:center;">
      <div style="border:3px solid #0284c7;width:100%;height:100%;padding:6px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;">
        <div style="background:#0f172a;color:#fff;font-size:5px;padding:2px 8px;margin-bottom:5px;">RECIPIENT NAME</div>
        <div style="color:#0284c7;font-size:10px;font-weight:800;letter-spacing:0.6px;">CONGRATULATIONS</div>
        <div style="width:45%;height:2px;background:#cbd5e1;margin-top:6px;"></div>
      </div>
    </div>`,
    html: `<div style="border:6px double #0284c7;padding:42px 36px;text-align:center;border-radius:10px;background:#f8fcff;">
  <p style="letter-spacing:2.4px;color:#0369a1;font-size:10pt;font-weight:700;margin:0;">СЕРТИФИКАТ ОТЛИЧИЯ</p>
  <div style="background:#0f172a;color:#ffffff;display:inline-block;padding:10px 36px;margin:20px 0 16px;font-size:18pt;font-weight:700;border-radius:4px;">ИМЯ ПОЛУЧАТЕЛЯ</div>
  <h1 style="color:#0284c7;font-size:34pt;letter-spacing:2px;margin:6px 0;">ПОЗДРАВЛЯЕМ!</h1>
  <p style="font-size:13pt;color:#334155;max-width:560px;margin:12px auto 26px;">За выдающийся вклад в развитие проекта <strong>Tecrosoft Office 366</strong> и безупречное мастерство.</p>
  <p style="color:#64748b;font-size:10pt;">Дата: 28 декабря 2026 &nbsp;&nbsp;•&nbsp;&nbsp; Подпись: ______________________</p>
</div>`
  },
  {
    id: 'invitation',
    cat: 'cards',
    title: { ru: 'Приглашение на событие', en: 'Event Invitation' },
    page: { size: 'A5', orientation: 'portrait', margins: { top: 2, bottom: 2, left: 1.8, right: 1.8 } },
    preview: `<div style="background:linear-gradient(160deg,#e0f2fe,#fff7ed);height:100%;padding:12px;display:flex;flex-direction:column;justify-content:flex-end;font-family:Georgia,serif;">
      <div style="font-size:11px;font-weight:700;color:#0f172a;">You're<br>Invited</div>
      <div style="font-size:5px;color:#475569;margin-top:4px;">Tecrosoft Keynote</div>
    </div>`,
    html: `<div style="text-align:center;padding:42px 24px;border:2px solid #fdba74;border-radius:16px;background:linear-gradient(160deg,#fff7ed,#f0f9ff);">
  <p style="color:#ea580c;letter-spacing:2px;font-size:9pt;font-weight:700;margin:0;">СПЕЦИАЛЬНОЕ ПРИГЛАШЕНИЕ</p>
  <h1 style="font-family:Georgia,serif;font-size:32pt;color:#0f172a;margin:18px 0 8px;">Вы приглашены!</h1>
  <p style="font-size:12pt;color:#334155;margin-bottom:24px;">Презентация экосистемы <strong>Tecrosoft Office 366</strong></p>
  <p style="font-size:11pt;color:#1e293b;"><strong>Дата:</strong> 15 января 2027, 18:00<br><strong>Место:</strong> Онлайн-трансляция &amp; Штаб-квартира Project 366</p>
  <p style="color:#64748b;margin-top:28px;font-style:italic;">Будем рады видеть вас!</p>
</div>`
  },
  {
    id: 'meeting-notes',
    cat: 'business',
    title: { ru: 'Протокол встречи', en: 'Project Meeting Notes' },
    page: { size: 'A4', orientation: 'portrait', margins: { top: 2, bottom: 2, left: 2, right: 2 } },
    preview: `<div style="background:#fff;height:100%;padding:12px;font-family:sans-serif;">
      <div style="font-size:9px;font-weight:800;color:#2B579A;margin-bottom:6px;">Meeting Notes</div>
      <div style="border-top:2px solid #F97316;margin-bottom:6px;"></div>
      <div style="border:1px solid #cbd5e1;height:40px;background:#f8fafc;"></div>
    </div>`,
    html: `<h1 style="color:#2B579A;border-bottom:3px solid #F97316;padding-bottom:8px;">Протокол встречи</h1>
<p><strong>Дата:</strong> 28.12.2026 &nbsp;|&nbsp; <strong>Участники:</strong> Teemo Foxters, Команда дизайнеров, Разработка</p>
<h2>Повестка</h2>
<ol>
  <li>Финализация дизайна Terd (Office 2013 + Apple Pages)</li>
  <li>Проверка экспорта в DOCX и PDF</li>
  <li>План старта TeroPoint</li>
</ol>
<h2>Задачи</h2>
<table>
  <tr><th>Задача</th><th>Ответственный</th><th>Срок</th><th>Статус</th></tr>
  <tr><td>Шаблоны Terd v1.0</td><td>Design</td><td>30.12.2026</td><td>Готово</td></tr>
  <tr><td>Прототип TeroPoint</td><td>Core Team</td><td>15.01.2027</td><td>В плане</td></tr>
</table>`
  },
  {
    id: 'book-chapter',
    cat: 'books',
    title: { ru: 'Глава книги', en: 'Book Chapter' },
    page: { size: 'A5', orientation: 'portrait', margins: { top: 2, bottom: 2.2, left: 2, right: 1.8 } },
    preview: `<div style="background:#fffcf7;height:100%;padding:14px;font-family:Georgia,serif;text-align:center;">
      <div style="font-size:5px;letter-spacing:1.5px;color:#9a3412;margin-bottom:3px;">CHAPTER I</div>
      <div style="font-size:10px;font-weight:700;color:#1c1917;margin-bottom:10px;">The Beginning</div>
      <div style="text-align:left;font-size:5px;color:#44403c;line-height:1.5;"><span style="float:left;font-size:16px;font-weight:700;line-height:0.85;margin-right:3px;color:#c2410c;">O</span>nce upon a time in the era of evolution…</div>
    </div>`,
    html: `<p style="text-align:center;letter-spacing:3px;color:#9a3412;font-size:9pt;margin-bottom:4px;">ГЛАВА I</p>
<h1 style="text-align:center;font-family:Georgia,serif;font-size:26pt;color:#1c1917;margin-top:0;margin-bottom:24px;">Начало эволюции</h1>
<p class="terd-drop-cap" style="font-family:Georgia,serif;font-size:11.5pt;line-height:1.65;text-align:justify;">Однажды инженеры и дизайнеры решили объединить лучшие черты классических офисных инструментов с лёгкостью и выразительностью современного софта. Так появился пакет Project 366 — пространство, где документ снова становится удовольствием.</p>
<p style="font-family:Georgia,serif;font-size:11.5pt;line-height:1.65;text-align:justify;">Каждая деталь здесь продумана до пикселя: тёплый акцент Apple Pages, выверенная строгость ленты Office 2013 и поддержка привычных форматов файлов.</p>`
  }
];
