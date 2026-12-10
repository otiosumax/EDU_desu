import type { CatalogItem, CatalogKind } from '../api/types'

// Синтетические справочники: реальных выгрузок из деканата пока нет.
export const demoCatalogs: Record<CatalogKind, CatalogItem[]> = {
  disciplines: [
    { id: 'd-1', name: 'Базы данных', code: 'БД-01', semester: 4 },
    { id: 'd-2', name: 'Алгоритмы и структуры данных', code: 'АСД-02', semester: 3 },
    { id: 'd-3', name: 'Операционные системы', code: 'ОС-03', semester: 5 },
    { id: 'd-4', name: 'Машинное обучение', code: 'МО-04', semester: 6 },
    { id: 'd-5', name: 'Компьютерные сети', code: 'КС-05', semester: 5 },
    { id: 'd-6', name: 'Теория вероятностей', code: 'ТВ-06', semester: 2 },
  ],
  teachers: [
    { id: 't-1', name: 'Иванов Иван Петрович', position: 'доцент', rate: 1, availability: ['mon-1', 'mon-2', 'wed-3'] },
    { id: 't-2', name: 'Смирнова Анна Сергеевна', position: 'профессор', rate: 1, availability: ['tue-1', 'tue-2', 'thu-4'] },
    { id: 't-3', name: 'Кузнецов Пётр Олегович', position: 'старший преподаватель', rate: 0.75, availability: ['mon-4', 'fri-2'] },
    { id: 't-4', name: 'Попова Мария Викторовна', position: 'доцент', rate: 0.5, availability: ['wed-1', 'wed-2', 'sat-1'] },
    { id: 't-5', name: 'Соколов Дмитрий Андреевич', position: 'ассистент', rate: 0.25, availability: ['thu-1'] },
    { id: 't-6', name: 'Лебедева Ольга Игоревна', position: 'доцент', rate: 1, availability: ['tue-5', 'fri-3', 'fri-4'] },
    { id: 't-7', name: 'Новиков Артём Валерьевич', position: 'старший преподаватель', rate: 0.75, availability: ['mon-6', 'wed-6'] },
    { id: 't-8', name: 'Морозова Елена Дмитриевна', position: 'профессор', rate: 1, availability: ['thu-2', 'thu-3'] },
  ],
  groups: [
    { id: 'g-1', name: 'ПИ-21-1', direction: '09.03.03', course: 2, size: 28 },
    { id: 'g-2', name: 'ПИ-21-2', direction: '09.03.03', course: 2, size: 26 },
    { id: 'g-3', name: 'ПИ-22-1', direction: '09.03.04', course: 1, size: 30 },
    { id: 'g-4', name: 'ИБ-20-1', direction: '10.03.01', course: 3, size: 22 },
  ],
  rooms: [
    { id: 'r-1', name: 'А-101', campus: 'А', capacity: 40, computers: 0 },
    { id: 'r-2', name: 'А-215', campus: 'А', capacity: 28, computers: 28 },
    { id: 'r-3', name: 'Б-120', campus: 'Б', capacity: 60, computers: 0 },
    { id: 'r-4', name: 'Б-204', campus: 'Б', capacity: 24, computers: 24 },
    { id: 'r-5', name: 'А-305', campus: 'А', capacity: 18, computers: 18 },
    { id: 'r-6', name: 'Б-310', campus: 'Б', capacity: 120, computers: 0 },
  ],
  'time-slots': [
    { id: 's-1', index: 1, startsAt: '09:00', endsAt: '10:30' },
    { id: 's-2', index: 2, startsAt: '10:40', endsAt: '12:10' },
    { id: 's-3', index: 3, startsAt: '12:40', endsAt: '14:10' },
    { id: 's-4', index: 4, startsAt: '14:20', endsAt: '15:50' },
    { id: 's-5', index: 5, startsAt: '16:00', endsAt: '17:30' },
    { id: 's-6', index: 6, startsAt: '17:40', endsAt: '19:10' },
    { id: 's-7', index: 7, startsAt: '19:20', endsAt: '20:50' },
  ],
}
