window.TEROPOINT_TEMPLATES = [
  {
    id: 'keynote-obsidian',
    title: { ru: 'Keynote Obsidian Pitch', en: 'Keynote Obsidian Pitch' },
    previewBg: 'linear-gradient(135deg,#0f172a,#1e293b)',
    previewAccent: '#f97316',
    aspect: '16:9',
    slides: [
      {
        bg: '#0f172a',
        transition: 'fade',
        notes: 'Вступительный слайд презентации Project 366.',
        elements: [
          { id: 'el1', type: 'shape', shape: 'rounded', x: 7, y: 14, w: 9, h: 1.4, fill: '#f97316', color: '#fff', text: '', fontSize: 12, radius: 99 },
          { id: 'el2', type: 'text', x: 7, y: 20, w: 86, h: 18, fill: 'transparent', color: '#ffffff', text: 'Project 366 Keynote', fontSize: 66, bold: true, align: 'left' },
          { id: 'el3', type: 'text', x: 7, y: 40, w: 78, h: 14, fill: 'transparent', color: '#cbd5e1', text: 'Tecrosoft Office 366 — гибрид PowerPoint 2013 и Apple Keynote', fontSize: 28, align: 'left' },
          { id: 'el4', type: 'text', x: 7, y: 80, w: 50, h: 8, fill: 'transparent', color: '#fb923c', text: 'Декабрь 2026 · Teemo Foxters', fontSize: 20, bold: true, align: 'left' }
        ]
      },
      {
        bg: '#111827',
        transition: 'slide',
        notes: 'Рассказать о трёх приложениях пакета.',
        elements: [
          { id: 's2t', type: 'text', x: 7, y: 9, w: 80, h: 12, fill: 'transparent', color: '#f8fafc', text: 'Единая экосистема', fontSize: 48, bold: true, align: 'left' },
          { id: 's2a', type: 'shape', shape: 'rounded', x: 7, y: 31, w: 26, h: 48, fill: '#2B579A', color: '#ffffff', text: 'Terd\n\nДокументы\n.terd · .docx · .pdf', fontSize: 26, bold: true, align: 'center', radius: 22 },
          { id: 's2b', type: 'shape', shape: 'rounded', x: 37, y: 31, w: 26, h: 48, fill: '#D24726', color: '#ffffff', text: 'TeroPoint\n\nПрезентации\n.terp · .pptx · .pdf', fontSize: 26, bold: true, align: 'center', radius: 22 },
          { id: 's2c', type: 'shape', shape: 'rounded', x: 67, y: 31, w: 26, h: 48, fill: '#217346', color: '#ffffff', text: 'Texcel\n\nТаблицы\n.texc · .xlsx · .csv', fontSize: 26, bold: true, align: 'center', radius: 22 }
        ]
      },
      {
        bg: '#0b192c',
        transition: 'zoom',
        notes: 'Ключевая цитата.',
        elements: [
          { id: 's3q', type: 'text', x: 10, y: 28, w: 80, h: 28, fill: 'transparent', color: '#ffffff', text: '«Классическая мощь Office 2013 встречает эстетику Apple Office.»', fontSize: 44, bold: true, align: 'center' },
          { id: 's3s', type: 'text', x: 20, y: 66, w: 60, h: 10, fill: 'transparent', color: '#38bdf8', text: 'Спасибо за внимание!', fontSize: 26, align: 'center' }
        ]
      }
    ]
  },
  {
    id: 'tecrosoft-366',
    title: { ru: 'Office 366 Deck', en: 'Office 366 Deck' },
    previewBg: 'linear-gradient(135deg,#D24726,#f97316)',
    previewAccent: '#ffffff',
    aspect: '16:9',
    slides: [
      {
        bg: '#ffffff',
        transition: 'fade',
        notes: '',
        elements: [
          { id: 'o1bar', type: 'shape', shape: 'rect', x: 0, y: 0, w: 28, h: 100, fill: '#D24726', color: '#fff', text: '', fontSize: 12, radius: 0 },
          { id: 'o1t', type: 'text', x: 35, y: 24, w: 58, h: 28, fill: 'transparent', color: '#111827', text: 'Годовой обзор\nTecrosoft 366', fontSize: 56, bold: true, align: 'left' },
          { id: 'o1s', type: 'text', x: 35, y: 58, w: 54, h: 12, fill: 'transparent', color: '#64748b', text: 'План развития и ключевые результаты Q4', fontSize: 26, align: 'left' }
        ]
      },
      {
        bg: '#f8fafc',
        transition: 'slide',
        notes: '',
        elements: [
          { id: 'o2h', type: 'text', x: 7, y: 9, w: 80, h: 12, fill: 'transparent', color: '#D24726', text: 'Ключевые показатели', fontSize: 44, bold: true, align: 'left' },
          { id: 'o2k1', type: 'shape', shape: 'rounded', x: 7, y: 31, w: 26, h: 42, fill: '#eff6ff', color: '#2B579A', text: '+148%\n\nРост аудитории', fontSize: 30, bold: true, align: 'center', radius: 18 },
          { id: 'o2k2', type: 'shape', shape: 'rounded', x: 37, y: 31, w: 26, h: 42, fill: '#fff7ed', color: '#D24726', text: '18 тем\n\nЭпохи TeOS', fontSize: 30, bold: true, align: 'center', radius: 18 },
          { id: 'o2k3', type: 'shape', shape: 'rounded', x: 67, y: 31, w: 26, h: 42, fill: '#f0fdf4', color: '#217346', text: '4 apps\n\nОтдельные проги', fontSize: 30, bold: true, align: 'center', radius: 18 }
        ]
      }
    ]
  },
  {
    id: 'oceanic',
    title: { ru: 'Oceanic Gradient', en: 'Oceanic Gradient' },
    previewBg: 'linear-gradient(135deg,#0c4a6e,#0284c7)',
    previewAccent: '#7dd3fc',
    aspect: '16:9',
    slides: [
      {
        bg: '#0c4a6e',
        transition: 'zoom',
        notes: '',
        elements: [
          { id: 'oc1', type: 'text', x: 10, y: 28, w: 80, h: 18, fill: 'transparent', color: '#ffffff', text: 'Чистая презентация', fontSize: 58, bold: true, align: 'center' },
          { id: 'oc2', type: 'text', x: 14, y: 50, w: 72, h: 16, fill: 'transparent', color: '#bae6fd', text: 'Перетаскивайте элементы, редактируйте двойным кликом и запускайте показ (F5)', fontSize: 26, align: 'center' }
        ]
      }
    ]
  },
  {
    id: 'blank',
    title: { ru: 'Пустая презентация', en: 'Blank Presentation' },
    previewBg: '#ffffff',
    previewAccent: '#D24726',
    aspect: '16:9',
    slides: [
      {
        bg: '#ffffff',
        transition: 'fade',
        notes: '',
        elements: [
          { id: 'bl1', type: 'text', x: 10, y: 30, w: 80, h: 18, fill: 'transparent', color: '#111827', text: 'Заголовок слайда', fontSize: 56, bold: true, align: 'center' },
          { id: 'bl2', type: 'text', x: 15, y: 52, w: 70, h: 12, fill: 'transparent', color: '#64748b', text: 'Подзаголовок презентации', fontSize: 26, align: 'center' }
        ]
      }
    ]
  }
];
