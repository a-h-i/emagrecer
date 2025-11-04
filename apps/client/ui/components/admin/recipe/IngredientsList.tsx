'use client';

import { IngredientFilter } from '@emagrecer/control';
import { useGetInfiniteIngredientsInfiniteQuery } from '@/lib/redux/api/api-slice';
import { ReactNode, useMemo } from 'react';
import RecipeListSkeleton from '@/ui/components/planner/recipe/list/RecipeListSkeleton';
import { useTranslations } from 'next-intl';
import IngredientListItems from '@/ui/components/ingredient/IngredientListItems';
import IngredientListEmptyState from '@/ui/components/ingredient/IngredientListEmptyState';

interface IngredientsListProps {
  filters: IngredientFilter;
}

export default function IngredientsList(props: IngredientsListProps) {
  const { data, isError, isLoading, fetchNextPage, hasNextPage, isFetching } =
    useGetInfiniteIngredientsInfiniteQuery(props.filters);
  const t = useTranslations('Errors');
  const lastPage = useMemo(() => {
    if (!data) {
      return null;
    }
    if (data.pages.length === 0) {
      return null;
    } else {
      return data.pages[data.pages.length - 1];
    }
  }, [data]);
  let content: ReactNode;
  if (isLoading) {
    content = <RecipeListSkeleton />;
  } else if (isError) {
    content = (
      <div className='text-red-400'>{t('ingredient.list_loading_error')}</div>
    );
  } else if (lastPage == null || lastPage.ingredients.length === 0) {
    content = <IngredientListEmptyState />;
  } else {
    content = <IngredientListItems ingredients={lastPage.ingredients} />;
  }

  return (
    <div className='mt-4'>
      {content}
      {/* Pagination controls */}
      {!isLoading && !isError && (
        <div className='mt-4 flex items-center justify-center'>
          <button
            type='button'
            onClick={() => fetchNextPage()}
            disabled={!hasNextPage || isFetching}
            className='inline-flex items-center rounded-md bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50'
          >
            {isFetching
              ? 'Loading…'
              : hasNextPage
                ? 'Load more'
                : 'No more results'}
          </button>
        </div>
      )}
    </div>
  );
}
