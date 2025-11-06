import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import {
  IngredientSchemaType,
  recipeTagSchema,
  RecipeTagSchemaType,
} from '@emagrecer/storage';
import {
  IngredientFilter,
  IngredientSearchResults,
  ingredientSearchResultsSchema,
  RecipeFilters,
  RecipeSearchResults,
  recipeSearchResultsSchema,
} from '@emagrecer/control';
import { z } from 'zod';

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: '/api' }),
  tagTypes: ['Recipe', 'RecipeTags', 'Ingredient'],
  endpoints: (builder) => ({
    getInfiniteRecipes: builder.infiniteQuery<
      RecipeSearchResults,
      RecipeFilters,
      string | null
    >({
      infiniteQueryOptions: {
        initialPageParam: null,
        getNextPageParam: (lastPage) => {
          if (lastPage.next_page_token == null) {
            return undefined;
          } else {
            return lastPage.next_page_token;
          }
        },
        getPreviousPageParam: (firstPage, allPages) => {
          return allPages.length <= 1
            ? undefined
            : allPages[allPages.length - 2].next_page_token;
        },
      },
      query({ queryArg, pageParam }) {
        const params = new URLSearchParams();
        if (pageParam != null) {
          params.set('next_page_token', pageParam);
        }
        for (const key in queryArg) {
          const value = queryArg[key as keyof typeof queryArg];
          if (value != null) {
            if (Array.isArray(value)) {
              for (const item of value) {
                params.append(key, item);
              }
            } else {
              params.set(key, value);
            }
          }
        }
        return `/recipe?${params.toString()}`;
      },
      rawResponseSchema: recipeSearchResultsSchema,
      providesTags: (data) => {
        if (data == null) {
          return [];
        }
        return data.pages.flatMap((page) =>
          page.recipes.map((recipe) => ({ type: 'Recipe', id: recipe.id })),
        );
      },
    }),
    getRecipeTags: builder.query<RecipeTagSchemaType[], void>({
      query: () => '/recipe/tags',
      providesTags: ['RecipeTags'],
      rawResponseSchema: z.array(recipeTagSchema),
    }),
    getInfiniteIngredients: builder.infiniteQuery<
      IngredientSearchResults,
      IngredientFilter,
      string | null
    >({
      infiniteQueryOptions: {
        initialPageParam: null,
        getNextPageParam: (lastPage) => {
          if (lastPage.next_page_token == null) {
            return undefined;
          } else {
            return lastPage.next_page_token;
          }
        },
        getPreviousPageParam: (firstPage, allPages) => {
          return allPages.length <= 1
            ? undefined
            : allPages[allPages.length - 2].next_page_token;
        },
      },
      query({ queryArg, pageParam }) {
        const params = new URLSearchParams();
        if (pageParam != null) {
          params.set('next_page_token', pageParam);
        }
        for (const key in queryArg) {
          const value = queryArg[key as keyof typeof queryArg];
          if (value != null) {
            if (Array.isArray(value)) {
              for (const item of value) {
                params.append(key, item);
              }
            } else {
              params.set(key, value);
            }
          }
        }
        return `/ingredient?${params.toString()}`;
      },
      rawResponseSchema: ingredientSearchResultsSchema,
      providesTags: (data) => {
        if (data == null) {
          return [];
        }
        return data.pages.flatMap((page) =>
          page.ingredients.map((ingredient) => ({
            type: 'Ingredient',
            id: ingredient.id,
          })),
        );
      },
    }),
    createIngredient: builder.mutation<void, IngredientSchemaType>({
      query: (data) => ({
        url: '/ingredient',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Ingredient'],
    }),
    createRecipeTag: builder.mutation<void, RecipeTagSchemaType>({
      query: (data) => ({
        url: '/recipe/tags',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['RecipeTags'],
    }),
  }),
});

export const {
  useGetInfiniteRecipesInfiniteQuery,
  useGetRecipeTagsQuery,
  useGetInfiniteIngredientsInfiniteQuery,
} = apiSlice;
