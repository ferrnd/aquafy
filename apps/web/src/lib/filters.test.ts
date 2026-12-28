import { expect, it } from 'vitest';
import { catalogueQuery, pageWindow, without } from './filters';

it('keeps known parameters, joins repeated ones and drops defaults', () => {
  const query = catalogueQuery({ water: ['FRESH', 'SALT'], q: ' neon ', sort: 'popularity', page: '1', evil: 'x', diet: '' });
  expect(Object.fromEntries(query)).toEqual({ q: 'neon', water: 'FRESH,SALT' });
});

it('turns the chip of extinct animals into the filter of the API', () => {
  expect(catalogueQuery({ group: 'EXTINCT' }).toString()).toBe('extinct=true');
  expect(catalogueQuery({ group: 'MAMMAL' }).toString()).toBe('group=MAMMAL');
});

it('removes one value of a list and returns to the first page', () => {
  const query = new URLSearchParams('water=FRESH,SALT&page=3');
  expect(without(query, 'water', 'SALT').toString()).toBe('water=FRESH');
  expect(without(query, 'water').toString()).toBe('');
});

it('shows the ends and the neighbours of the current page', () => {
  expect(pageWindow(1, 1)).toEqual([1]);
  expect(pageWindow(4, 9)).toEqual([1, 2, 3, 4, 5, null, 9]);
  expect(pageWindow(50, 100)).toEqual([1, null, 49, 50, 51, null, 100]);
});
