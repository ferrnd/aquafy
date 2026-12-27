import { expect, it } from 'vitest';
import en from '../../messages/en.json';
import pt from '../../messages/pt-BR.json';

type Tree = { [key: string]: string | Tree };
const flatten = (tree: Tree, prefix = ''): [string, string][] =>
  Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string' ? [[prefix + key, value]] : flatten(value, `${prefix}${key}.`),
  );
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)[,}]/g)].map((match) => match[1]).sort();

it('has the same messages and placeholders in both languages', () => {
  const english = new Map(flatten(en));
  const portuguese = new Map(flatten(pt));
  expect([...portuguese.keys()].sort()).toEqual([...english.keys()].sort());
  for (const [key, text] of english) {
    expect(new Set(placeholders(portuguese.get(key)!)), key).toEqual(new Set(placeholders(text)));
  }
});
