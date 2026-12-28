window.TEXCEL_TEMPLATES = [
  {
    id: 'budget',
    title: { ru: 'Личный бюджет', en: 'Monthly Budget' },
    desc: { ru: 'Доходы, расходы и живые формулы SUM / IF', en: 'Income, expenses & live SUM / IF formulas' },
    sheets: [{
      name: 'Бюджет',
      cells: {
        A1: { raw: 'Категория', bold: true, bg: '#dcfce7' }, B1: { raw: 'План ($)', bold: true, bg: '#dcfce7' }, C1: { raw: 'Факт ($)', bold: true, bg: '#dcfce7' }, D1: { raw: 'Разница', bold: true, bg: '#dcfce7' }, E1: { raw: 'Статус', bold: true, bg: '#dcfce7' },
        A2: { raw: 'Аренда' }, B2: { raw: '1200', fmt: 'currency' }, C2: { raw: '1200', fmt: 'currency' }, D2: { raw: '=B2-C2', fmt: 'currency' }, E2: { raw: '=IF(D2>=0,"В норме","Перерасход")' },
        A3: { raw: 'Продукты' }, B3: { raw: '450', fmt: 'currency' }, C3: { raw: '410', fmt: 'currency' }, D3: { raw: '=B3-C3', fmt: 'currency' }, E3: { raw: '=IF(D3>=0,"В норме","Перерасход")' },
        A4: { raw: 'Транспорт' }, B4: { raw: '150', fmt: 'currency' }, C4: { raw: '180', fmt: 'currency' }, D4: { raw: '=B4-C4', fmt: 'currency' }, E4: { raw: '=IF(D4>=0,"В норме","Перерасход")' },
        A5: { raw: 'Подписки' }, B5: { raw: '80', fmt: 'currency' }, C5: { raw: '65', fmt: 'currency' }, D5: { raw: '=B5-C5', fmt: 'currency' }, E5: { raw: '=IF(D5>=0,"В норме","Перерасход")' },
        A6: { raw: 'Развлечения' }, B6: { raw: '220', fmt: 'currency' }, C6: { raw: '195', fmt: 'currency' }, D6: { raw: '=B6-C6', fmt: 'currency' }, E6: { raw: '=IF(D6>=0,"В норме","Перерасход")' },
        A7: { raw: 'ИТОГО', bold: true, bg: '#eff6ff' }, B7: { raw: '=SUM(B2:B6)', bold: true, bg: '#eff6ff', fmt: 'currency' }, C7: { raw: '=SUM(C2:C6)', bold: true, bg: '#eff6ff', fmt: 'currency' }, D7: { raw: '=SUM(D2:D6)', bold: true, bg: '#eff6ff', fmt: 'currency' }, E7: { raw: '=IF(D7>=0,"Экономия","Дефицит")', bold: true, bg: '#eff6ff' }
      }
    }]
  },
  {
    id: 'sales',
    title: { ru: 'Трекер продаж 366', en: 'Sales Tracker 366' },
    desc: { ru: 'Квартальные продажи + диаграмма', en: 'Quarterly sales metrics & chart' },
    sheets: [{
      name: 'Продажи',
      cells: {
        A1: { raw: 'Продукт', bold: true, bg: '#dcfce7' }, B1: { raw: 'Q1', bold: true, bg: '#dcfce7' }, C1: { raw: 'Q2', bold: true, bg: '#dcfce7' }, D1: { raw: 'Q3', bold: true, bg: '#dcfce7' }, E1: { raw: 'Q4', bold: true, bg: '#dcfce7' }, F1: { raw: 'Итого', bold: true, bg: '#dcfce7' },
        A2: { raw: 'Terd' }, B2: { raw: '420' }, C2: { raw: '590' }, D2: { raw: '740' }, E2: { raw: '960' }, F2: { raw: '=SUM(B2:E2)', bold: true },
        A3: { raw: 'TeroPoint' }, B3: { raw: '280' }, C3: { raw: '390' }, D3: { raw: '510' }, E3: { raw: '680' }, F3: { raw: '=SUM(B3:E3)', bold: true },
        A4: { raw: 'Texcel' }, B4: { raw: '310' }, C4: { raw: '440' }, D4: { raw: '620' }, E4: { raw: '840' }, F4: { raw: '=SUM(B4:E4)', bold: true },
        A5: { raw: 'Всего', bold: true, bg: '#f0fdf4' }, B5: { raw: '=SUM(B2:B4)', bold: true }, C5: { raw: '=SUM(C2:C4)', bold: true }, D5: { raw: '=SUM(D2:D4)', bold: true }, E5: { raw: '=SUM(E2:E4)', bold: true }, F5: { raw: '=SUM(F2:F4)', bold: true },
        A6: { raw: 'Среднее', bold: true }, B6: { raw: '=ROUND(AVERAGE(B2:B4),1)' }, C6: { raw: '=ROUND(AVERAGE(C2:C4),1)' }, D6: { raw: '=ROUND(AVERAGE(D2:D4),1)' }, E6: { raw: '=ROUND(AVERAGE(E2:E4),1)' }, F6: { raw: '=ROUND(AVERAGE(F2:F4),1)' }
      }
    }]
  },
  {
    id: 'grades',
    title: { ru: 'Ведомость оценок', en: 'Student Gradebook' },
    desc: { ru: 'Средний балл, минимум, максимум', en: 'Average, min, max & pass status' },
    sheets: [{
      name: 'Оценки',
      cells: {
        A1: { raw: 'Студент', bold: true }, B1: { raw: 'Тест 1', bold: true }, C1: { raw: 'Тест 2', bold: true }, D1: { raw: 'Экзамен', bold: true }, E1: { raw: 'Средний', bold: true }, F1: { raw: 'Зачёт', bold: true },
        A2: { raw: 'Алексей' }, B2: { raw: '92' }, C2: { raw: '88' }, D2: { raw: '95' }, E2: { raw: '=ROUND(AVERAGE(B2:D2),1)' }, F2: { raw: '=IF(E2>=60,"Да","Нет")' },
        A3: { raw: 'Мария' }, B3: { raw: '78' }, C3: { raw: '85' }, D3: { raw: '90' }, E3: { raw: '=ROUND(AVERAGE(B3:D3),1)' }, F3: { raw: '=IF(E3>=60,"Да","Нет")' },
        A4: { raw: 'Дмитрий' }, B4: { raw: '55' }, C4: { raw: '62' }, D4: { raw: '58' }, E4: { raw: '=ROUND(AVERAGE(B4:D4),1)' }, F4: { raw: '=IF(E4>=60,"Да","Нет")' }
      }
    }]
  },
  {
    id: 'blank',
    title: { ru: 'Пустая книга', en: 'Blank Workbook' },
    desc: { ru: 'Чистая сетка 50 × 26 с формулами', en: 'Clean 50 × 26 formula spreadsheet' },
    sheets: [{ name: 'Лист 1', cells: {} }]
  }
];
