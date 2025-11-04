'use client';

import { IngredientSchemaType } from '@emagrecer/storage';
import { useLocale, useTranslations } from 'next-intl';
import NutritionInfo from '@/ui/components/ingredient/NutritionInfo';

export interface IngredientRowProps {
  ingredient: IngredientSchemaType;
}

export default function IngredientRow(props: IngredientRowProps) {
  const locale = useLocale() as 'en' | 'pt';
  const t = useTranslations();
  const localizedName = props.ingredient[`name_${locale}`];
  return (
    <div>
      <div className='text-lg font-medium text-neutral-900'>
        {localizedName}
      </div>
      <div className='flex flex-col'>
        <h3 className='text-sm font-medium text-neutral-900'>
          {t('Allergens.allergens')}
        </h3>
        <ul
          className={
            'flex list-none flex-wrap gap-2.5 text-sm text-neutral-500'
          }
        >
          {props.ingredient.allergens.map((allergen) => (
            <li
              key={allergen}
              className='rounded-md bg-neutral-200 px-2 py-1 text-neutral-700'
            >
              {t(`Allergens.${allergen}`)}
            </li>
          ))}
        </ul>
      </div>
      <NutritionInfo nutrition_per_100g={props.ingredient.nutrition_per_100g} />
    </div>
  );
}
