import { NewsBox } from '@/components/NewsBox'
import { Page } from '@/components/Page'
import { QuietLink } from '@/components/ui'

export function NewsScreen() {
  return (
    <Page back title="What’s the news?" foot={<QuietLink to="/add">Add someone instead</QuietLink>}>
      <p className="mt-2 text-soft">One sentence is enough.</p>
      <NewsBox example="Sadia had a girl, Inaya" />
    </Page>
  )
}
