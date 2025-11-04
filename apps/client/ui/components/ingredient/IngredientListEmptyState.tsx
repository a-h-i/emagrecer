'use client';
import { useTranslations } from 'next-intl';

export default function IngredientListEmptyState() {
  const t = useTranslations('Planner');
  return (
    <div className='rounded-2xl border border-dashed border-neutral-200 p-6 text-center text-sm text-neutral-500'>
      {t('panel.no_ingredients')}
    </div>
  );
}
