import { useAuth } from '../context/AuthContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'

export default function UserHome() {
  const { user } = useAuth()

  return (
    <div className="mx-auto max-w-2xl space-y-8 lg:space-y-10">
      <PageHeader
        eyebrow="Workspace"
        title="Welcome"
        description="Your personal dashboard for the automation workspace."
      />

      <Card>
        <CardHeader>
          <CardTitle>Signed in</CardTitle>
          <CardDescription>You are connected and can manage your account security.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm leading-relaxed text-slate-600">
          <p>
            Signed in as <span className="font-medium text-slate-900">{user?.email}</span>
          </p>
          <p>
            Use <strong className="font-medium text-slate-900">Profile</strong> in the sidebar to update your password
            anytime.
          </p>
          <div className="rounded-2xl border border-slate-200/90 bg-slate-50/90 p-4 text-slate-600 shadow-sm">
            Admin tools (uploads, templates, sending) are only available to administrators. If you need access, contact
            your admin.
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
