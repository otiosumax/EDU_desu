import { Table } from 'antd'
import type { TableColumnsType } from 'antd'
import { useTranslation } from 'react-i18next'
import type { Topic } from '../../api/types'

interface TopicTableProps {
  topics: Topic[]
  editable: boolean
  onChange: (topicId: string, patch: Partial<Topic>) => void
}

export function TopicTable({ topics, editable, onChange }: TopicTableProps) {
  const { t } = useTranslation('structure')

  const numberCell = (topic: Topic, field: 'weight' | 'lecture' | 'seminar' | 'practice') => {
    if (!editable) return <span className="topic-table__num">{topic[field]}</span>
    return (
      <input
        className="input input--cell input--num"
        type="number"
        min={field === 'weight' ? 1 : 0}
        value={topic[field]}
        aria-label={`${topic.name}: ${t(`columns.${field}`)}`}
        onChange={(event) => {
          const raw = Number(event.target.value)
          const value = Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 0
          onChange(topic.id, { [field]: field === 'weight' ? Math.max(1, value) : value })
        }}
      />
    )
  }

  const columns: TableColumnsType<Topic> = [
    {
      title: t('columns.topic'),
      dataIndex: 'name',
      render: (_value, topic) => <span className="topic-table__name">{topic.name}</span>,
    },
    { title: t('columns.weight'), dataIndex: 'weight', width: 84, render: (_v, topic) => numberCell(topic, 'weight') },
    { title: t('columns.lecture'), dataIndex: 'lecture', width: 84, render: (_v, topic) => numberCell(topic, 'lecture') },
    { title: t('columns.seminar'), dataIndex: 'seminar', width: 84, render: (_v, topic) => numberCell(topic, 'seminar') },
    { title: t('columns.practice'), dataIndex: 'practice', width: 84, render: (_v, topic) => numberCell(topic, 'practice') },
    {
      title: t('columns.independent'),
      dataIndex: 'independent',
      width: 92,
      render: (value: number) => <span className="topic-table__num">{value}</span>,
    },
    {
      title: t('columns.hours'),
      dataIndex: 'hours',
      width: 88,
      render: (value: number) => <span className="topic-table__num topic-table__hours">{value}</span>,
    },
    {
      title: t('columns.source'),
      dataIndex: 'source',
      width: 104,
      render: (value: string) => <span className="topic-table__source">{t(`sources.${value}`)}</span>,
    },
  ]

  return (
    <div className="table-skin">
      <Table<Topic>
        rowKey="id"
        size="middle"
        pagination={false}
        dataSource={topics}
        columns={columns}
        scroll={{ x: 720 }}
      />
    </div>
  )
}
