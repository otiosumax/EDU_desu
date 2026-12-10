import { http, HttpResponse } from 'msw'
import { pollJob } from './jobs'

export const jobHandlers = [
  http.get('/api/jobs/:id', ({ params }) => {
    const snapshot = pollJob(String(params.id))
    if (!snapshot) return HttpResponse.json({ message: 'not found' }, { status: 404 })
    return HttpResponse.json(snapshot)
  }),
]
