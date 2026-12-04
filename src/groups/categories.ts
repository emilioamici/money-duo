import { Car, BedDouble, MoreHorizontal, PartyPopper, ShoppingBag, Utensils, type LucideIcon } from 'lucide-react'
import { t } from '../i18n'

/** Categorie fisse delle spese di gruppo (nessuna da configurare): l'id sta in `Transaction.categoryId`. */
export interface GroupCategory { id: string; label: () => string; icon: LucideIcon }

export const GROUP_CATEGORIES: GroupCategory[] = [
  { id: 'gc-food', label: () => t('Cibo e bevande'), icon: Utensils },
  { id: 'gc-transport', label: () => t('Trasporti'), icon: Car },
  { id: 'gc-lodging', label: () => t('Alloggio'), icon: BedDouble },
  { id: 'gc-fun', label: () => t('Svago'), icon: PartyPopper },
  { id: 'gc-shopping', label: () => t('Shopping'), icon: ShoppingBag },
  { id: 'gc-other', label: () => t('Altro'), icon: MoreHorizontal },
]

export const groupCategory = (id: string | null | undefined): GroupCategory | null => GROUP_CATEGORIES.find((c) => c.id === id) ?? null
