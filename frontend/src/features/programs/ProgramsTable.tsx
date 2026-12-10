import { Table } from 'antd'
import { Link } from 'react-router'
import type { TableColumnsType } from 'antd'
import { useTranslation } from 'react-i18next'
import type { Program } from '../../api/types'
import { StatusText, VersionTag } from '../../shared/Surfaces'
import { isScheduleStale } from './state'

const dateFormat = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  year: '2-digit',
})

export function ProgramsTable({ items }: { items: Program[] }) {
  const { t } = useTranslation('programs')
  const { t: tc } = useTranslation()

  const columns: TableColumnsType<Program> = [
    {
      title: t('columns.program'),
      dataIndex: 'title',
      render: (_value, program) => (
        <div className="row-title">
          <span className="row-title__name">
            <Link className="row-link" to={`/programs/${program.id}/structure`}>
              {program.title}
            </Link>
          </span>
          <span className="row-title__meta">{program.direction}</span>
        </div>
      ),
    },
    {
      title: t('columns.year'),
      dataIndex: 'year',
      width: 90,
      className: 'mono-cell',
      responsive: ['md'],
    },
    {
      title: t('columns.structure'),
      dataIndex: 'structure',
      width: 160,
      render: (_value, program) =>
        program.structure ? (
          <VersionTag state={program.structure.state} label={tc(`version.${program.structure.state}`)} />
        ) : (
          <span className="cell-empty">{t('none')}</span>
        ),
    },
    {
      title: t('columns.schedule'),
      dataIndex: 'schedule',
      width: 160,
      responsive: ['md'],
      render: (_value, program) => {
        if (!program.schedule) return <span className="cell-empty">{t('none')}</span>
        if (isScheduleStale(program)) return <StatusText tone="hard">{t('stale')}</StatusText>
        return <VersionTag state={program.schedule.state} label={tc(`version.${program.schedule.state}`)} />
      },
    },
    {
      title: t('columns.updated'),
      dataIndex: 'updatedAt',
      width: 140,
      className: 'mono-cell',
      responsive: ['lg'],
      render: (value: string) => dateFormat.format(new Date(value)),
    },
  ]

  return (
    <div className="table-skin">
      <Table<Program>
        rowKey="id"
        size="middle"
        dataSource={items}
        columns={columns}
        pagination={false}
        scroll={{ x: 760 }}
      />
    </div>
  )
}
