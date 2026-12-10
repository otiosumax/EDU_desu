import type { PlanDiscipline } from '../domain/structure'

// Учебные планы: часы по видам и темы с относительными весами (ARCHITECTURE §8.1).

export const plans: Record<string, PlanDiscipline[]> = {
  'p-1': [
    {
      id: 'disc-bd',
      name: 'Базы данных',
      code: 'БД-01',
      hours: { lecture: 18, seminar: 18, practice: 18, independent: 36 },
      topics: [
        { name: 'Реляционная модель', weight: 2 },
        { name: 'Язык SQL', weight: 3 },
        { name: 'Нормализация', weight: 1 },
        { name: 'Транзакции', weight: 2 },
      ],
    },
    {
      id: 'disc-asd',
      name: 'Алгоритмы и структуры данных',
      code: 'АСД-02',
      hours: { lecture: 18, seminar: 18, practice: 0, independent: 36 },
      topics: [
        { name: 'Сортировки', weight: 2 },
        { name: 'Графы', weight: 1 },
        { name: 'Динамическое программирование', weight: 2 },
      ],
    },
  ],
  'p-3': [
    {
      id: 'disc-kr',
      name: 'Криптография',
      code: 'КР-01',
      hours: { lecture: 16, seminar: 16, practice: 8, independent: 24 },
      topics: [
        { name: 'Симметричные шифры', weight: 2 },
        { name: 'Асимметричные шифры', weight: 2 },
        { name: 'Хэш-функции', weight: 1 },
      ],
    },
    {
      id: 'disc-sb',
      name: 'Сетевая безопасность',
      code: 'СБ-02',
      hours: { lecture: 14, seminar: 14, practice: 6, independent: 20 },
      topics: [
        { name: 'Межсетевые экраны', weight: 2 },
        { name: 'Обнаружение вторжений', weight: 1 },
        { name: 'VPN', weight: 1 },
      ],
    },
  ],
  'p-6': [
    {
      id: 'disc-bi',
      name: 'Бизнес-информатика',
      code: 'БИ-01',
      hours: { lecture: 10, seminar: 10, practice: 0, independent: 20 },
      topics: [
        { name: 'Процессы', weight: 2 },
        { name: 'Данные', weight: 2 },
        { name: 'Модели', weight: 1 },
      ],
    },
  ],
  'p-4': [
    {
      id: 'disc-dm',
      name: 'Дискретная математика',
      code: 'ДМ-01',
      hours: { lecture: 18, seminar: 18, practice: 0, independent: 36 },
      topics: [
        { name: 'Множества', weight: 1 },
        { name: 'Отношения', weight: 2 },
        { name: 'Графы', weight: 2 },
        { name: 'Комбинаторика', weight: 1 },
      ],
    },
    {
      id: 'disc-ta',
      name: 'Теория алгоритмов',
      code: 'ТА-02',
      hours: { lecture: 16, seminar: 16, practice: 16, independent: 32 },
      topics: [
        { name: 'Сложность', weight: 2 },
        { name: 'Рекурсия', weight: 1 },
        { name: 'Жадные алгоритмы', weight: 2 },
      ],
    },
  ],
}
