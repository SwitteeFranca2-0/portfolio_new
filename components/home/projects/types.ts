// Shape accepted by the homepage projects section. Matches ProjectModel.shape()
// (and the demo data in lib/data.ts), keeping only what the book/stack render.
export type HomeProject = {
  id: number
  slug: string
  title: string
  type: string
  category?: string
  year: number
  description: string
  outcome?: string
  imageUrl?: string
  liveUrl?: string
  repoUrl?: string
  featured: boolean
  showOnHomepage: boolean
  hidden?: boolean
  order: number
  stack: string[]
  media?: { type: string; url: string; caption?: string }[]
}

// What a page / card needs, resolved once on the server.
export type BookItem = {
  id: number
  slug: string
  title: string
  kind: string
  color: string
  description: string
  outcome?: string
  stack: string[]
  liveUrl?: string
  repoUrl?: string
  image?: string
  cap: string
  year: number
}
