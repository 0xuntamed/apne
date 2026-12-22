import type { PartnerStatus, RelationshipType } from '@/models'

/** The five links you can make by hand. Everything else is worked out. */
export const LINK_KINDS = ['parent', 'child', 'partner', 'sibling', 'friend'] as const
export type LinkKind = (typeof LINK_KINDS)[number]

/** "`personId` is the <kind> of `otherId`", as the stored link. */
export function linkDraft(
  kind: LinkKind,
  personId: string,
  otherId: string,
  status: PartnerStatus = 'married',
): { type: RelationshipType; fromId: string; toId: string; status?: PartnerStatus } {
  if (kind === 'parent') return { type: 'parent', fromId: personId, toId: otherId }
  if (kind === 'child') return { type: 'parent', fromId: otherId, toId: personId }
  return {
    type: kind,
    fromId: personId,
    toId: otherId,
    status: kind === 'partner' ? status : undefined,
  }
}
