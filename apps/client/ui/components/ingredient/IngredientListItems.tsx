'use client';

import { IngredientSchemaType } from '@emagrecer/storage';
import IngredientRow from '@/ui/components/ingredient/IngredientRow';

interface IngredientListItemsProps {
  ingredients: IngredientSchemaType[];
}

export default function IngredientListItems(props: IngredientListItemsProps) {
  return (
    <>
      {props.ingredients.map((ingredient) => {
        return <IngredientRow key={ingredient.id} ingredient={ingredient} />;
      })}
    </>
  );
}
