import type { components } from './api-types';

type Schemas = components['schemas'];
export type FishCard = Schemas['FishCard'];
export type FishDetail = Schemas['FishDetail'];
export type Image = Schemas['Image'];
export type Legend = Schemas['Legend'];
export type QuizQuestion = Schemas['QuizQuestion'];

/** Browser-side read of the public API. */
export async function clientApi<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1${path}`, { signal });
  if (!response.ok) throw new Error(`The API answered ${response.status}`);
  return ((await response.json()) as { data: T }).data;
}
