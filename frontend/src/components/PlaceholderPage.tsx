import { EmptyState, PageHeader } from './ui'

interface Props {
  title: string
  subtitle?: string
  phase: string
}

export default function PlaceholderPage({ title, subtitle, phase }: Props) {
  return (
    <div>
      <PageHeader title={title} subtitle={subtitle} />
      <EmptyState
        title="This module is planned for a later phase"
        message={`Backend and AI integration for this feature arrives in ${phase}. The navigation and access controls are already in place.`}
      />
    </div>
  )
}
