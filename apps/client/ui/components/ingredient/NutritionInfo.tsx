'use client';

import { NutritionInfoSchemaType } from '@emagrecer/storage';
import { useTranslations } from 'next-intl';

interface NutritionInfoProps {
  nutrition_per_100g: NutritionInfoSchemaType;
}

export default function NutritionInfo(props: NutritionInfoProps) {
  const t = useTranslations('Nutrition');
  return (
    <div className='mt-2'>
      <h4 className='text-sm font-medium text-neutral-900'>
        {t('nutrition_per_100g')}
      </h4>
      <div className='grid grid-cols-4 gap-1.5'>
        {Object.entries(props.nutrition_per_100g).map(([key, value]) => (
          <div key={key} className='flex flex-col'>
            <span className='text-xs text-neutral-500'>{t(`${key}`)}</span>
            <span className='text-sm font-medium text-neutral-900'>
              {value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
