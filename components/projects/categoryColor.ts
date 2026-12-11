// Accent colour for a project category, picked by the category's position in
// the DB-defined category order (software → teal, automation → pink, …).
const PALETTE = ['var(--acc3)', 'var(--acc2)', '#B9A3E0', 'var(--acc)'] as const

export function categoryColor(categoryId: string, categoryIds: string[]): string {
  const i = categoryIds.indexOf(categoryId)
  return PALETTE[(i < 0 ? 0 : i) % PALETTE.length]
}
