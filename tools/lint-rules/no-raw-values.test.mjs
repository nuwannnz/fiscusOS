import assert from "node:assert/strict";
import { test } from "node:test";
import { NO_RAW_VALUES } from "./constants/rule-ids.mjs";
import { IMPORT_MONEY } from "./constants/sample-code.mjs";
import {
  APPLICATION_FILE,
  APPLICATION_VALUE_OBJECT_FILE,
  CORE_FILE,
  DOMAIN_FILE,
  HTTP_FILE,
  INFRASTRUCTURE_FILE,
  NESTED_VALUE_OBJECT_FILE,
  VALUE_OBJECT_FILE,
  WEB_FILE,
} from "./constants/sample-paths.mjs";
import {
  assertSampleAccepted,
  assertSampleRejected,
} from "./helpers/assert-sample.mjs";
import { lintSampleMessages } from "./helpers/lint-sample.mjs";

const rejects = (...samples) =>
  assertSampleRejected(NO_RAW_VALUES, DOMAIN_FILE, ...samples);
const accepts = (...samples) => assertSampleAccepted(DOMAIN_FILE, ...samples);

test("rejects each of the three raw types as a parameter, return type and property", async () => {
  for (const filePath of [DOMAIN_FILE, APPLICATION_FILE]) {
    for (const raw of ["string", "number", "bigint"]) {
      await assertSampleRejected(
        NO_RAW_VALUES,
        filePath,
        `export function post(value: ${raw}): void { void value; }`,
        `export declare function total(): ${raw};`,
        `export class Entry { declare value: ${raw}; }`,
        `export interface Entry { value: ${raw} }`,
      );
    }
  }
});

test("names the rule and suggests a concrete type", async () => {
  const [message] = await lintSampleMessages(
    "export interface Entry { total: bigint }",
    DOMAIN_FILE,
  );
  assert.match(message.message, /no-raw-values.*'bigint'.*Money/);
});

test("rejects raw types nested in arrays, unions, promises, generics and object types", () =>
  rejects(
    "export declare function load(): Promise<string>;",
    "export interface Entry { lines: number[] }",
    "export interface Entry { memo: string | null }",
    "export declare function sum(): { total: number };",
    "export declare function flags(): Map<string, boolean>;",
    'export declare function sum(): Readonly<Record<"net", number>>;',
    "export declare function each(callback: (line: number) => void): void;",
    "export declare function first<Value extends string>(value: Value): void;",
    "export interface Lookup { [key: string]: boolean }",
    "export declare function pair(): [boolean, bigint];",
    "export type Totals = { [Key in 'net' | 'tax']: number };",
  ));

test("rejects a local alias of a raw type", () =>
  rejects(
    "type Memo = string; export declare function post(memo: Memo): void;",
    "interface Line { total: number } export declare function post(line: Line): void;",
    "export type InvoiceNumber = string;",
  ));

test("rejects an inferred raw return type", () =>
  rejects(
    "export const count = () => 1 + Math.random();",
    'export async function name() { return String("memo"); }',
    "export class Entry { total() { return BigInt(1); } }",
  ));

test("rejects a raw constructor parameter", () =>
  rejects(
    "export class Entry { constructor(total: bigint) { void total; } }",
    "export class Entry { constructor(private readonly total: bigint) {} }",
  ));

test("rejects an open union", () =>
  rejects(
    "export declare function post(status: 'draft' | string): void;",
    "export declare function post(status: 'draft' | (string & {})): void;",
    "export declare function post(code: `INV-${string}`): void;",
  ));

test("rejects functions exported by name or by default", () =>
  rejects(
    "function post(memo: string): void { void memo; } export { post };",
    "export default function (memo: string): void { void memo; }",
    "export default (memo: string): void => { void memo; };",
  ));

test("rejects every use of the same raw type", async () => {
  const messages = await lintSampleMessages(
    "export declare function post(memos: string[]): void;\nexport declare function send(memos: string[]): void;",
    DOMAIN_FILE,
  );
  assert.deepEqual(
    messages.map((message) => message.line),
    [1, 2],
  );
});

test("rejects a raw setter and static method", () =>
  rejects(
    "export class Entry { set memo(value: string) { void value; } }",
    "export class Entry { static parse(text: string): void { void text; } }",
  ));

test("accepts a concrete type, boolean, and a closed union of string literals", () =>
  accepts(
    `${IMPORT_MONEY} export declare function post(amount: Money): Promise<Money[]>;`,
    "export declare function isPosted(draft: boolean): boolean;",
    "export declare function post(status: 'draft' | 'posted'): void;",
    'type AccountId = string & { readonly brand: "AccountId" }; export declare function find(id: AccountId): AccountId;',
    "export interface Tree { children: Tree[] }",
    "export type Nested<Item> = { child?: Nested<Item[]> };",
  ));

test("reads the types of imported value objects", () =>
  rejects(
    `${IMPORT_MONEY} export const minor = (money: Money) => money.minorUnits;`,
  ));

test("accepts private and protected members and local variables", () =>
  accepts(
    "export class Entry { private memo = ''; protected total = 1; #lines = 1n; private add(value: number): number { return value + this.#lines.toString().length; } }",
    "export const isEmpty = (): boolean => { const count: number = 0; return count === 0; };",
    "function local(memo: string): string { return memo; } export const flag = (): boolean => local('') === '';",
    "export class Entry { private constructor(total: bigint) { void total; } }",
    "class Service { private post = (memo: string): void => { void memo; }; } export const service = new Service();",
  ));

test("accepts members inherited from a library class", () =>
  accepts("export class PeriodClosedError extends Error {}"));

test("accepts a raw value in a value object file", () =>
  assertSampleAccepted(
    VALUE_OBJECT_FILE,
    "export class Money { constructor(readonly minorUnits: bigint) {} }",
  ));

test("exempts no value-objects folder but the domain one", async () => {
  for (const filePath of [
    APPLICATION_VALUE_OBJECT_FILE,
    NESTED_VALUE_OBJECT_FILE,
  ]) {
    await assertSampleRejected(
      NO_RAW_VALUES,
      filePath,
      "export declare function post(memo: string): void;",
    );
  }
});

test("ignores files outside domain and application", async () => {
  for (const filePath of [
    CORE_FILE,
    INFRASTRUCTURE_FILE,
    HTTP_FILE,
    WEB_FILE,
  ]) {
    await assertSampleAccepted(
      filePath,
      "export function post(memo: string): string { return memo; }",
    );
  }
});

test("rejects an exported alias that names a library mapped type", () =>
  rejects(
    "export type Totals = Record<'net', number>;",
    "export type Flags = Record<string, boolean>;",
    "interface Line { total: number } export type Total = Pick<Line, 'total'>;",
    "interface Line { total: number; ok: boolean } export type Total = Omit<Line, 'ok'>;",
  ));

test("rejects a function that shares its name with an exported type", () =>
  rejects(
    "export interface Post { ok: boolean } export function Post(memo: string): void { void memo; }",
    "type Id = string & { readonly brand: 'Id' }; export type PostId = Id; export const PostId = (memo: string): boolean => memo === '';",
  ));

test("rejects functions exported through an object or a namespace", () =>
  rejects(
    "export const service = { post(memo: string): void { void memo; } };",
    "export const handlers = { post: (total: number): boolean => total > 0 };",
    "export const handlers = { ledger: { post: (total: number): boolean => total > 0 } };",
    "export default { post(memo: string): void { void memo; } };",
    "export namespace Ledger { export function post(memo: string): void { void memo; } }",
    "export namespace Ledger { export namespace Entry { export const post = (memo: string): void => { void memo; }; } }",
  ));

test("rejects functions exported through mapped, indexed or nullable values", () =>
  rejects(
    "export const handlers: Record<'post', (memo: string) => void> = { post: () => {} };",
    "export const handlers: Record<string, (memo: Date) => string> = {};",
    "export const handlers = [(memo: string): void => { void memo; }];",
    "export const handlers = [(memo: string): void => { void memo; }, (date: Date, flag: boolean): void => {}];",
    "export let post: ((memo: string) => void) | undefined;",
    "export let service: { post(memo: string): void } | null;",
  ));

test("rejects raw type arguments of a base type", () =>
  rejects(
    "export class Rates extends Map<string, number> {}",
    "export class Lines extends Array<string> {}",
    "export interface Lines extends Array<number> {}",
    "export interface Names extends Set<string> {}",
  ));

test("rejects raw types behind conditional and indexed access types", () =>
  rejects(
    "export declare function get<Item>(item: Item): Item extends true ? string : number;",
    "export type Get<Item> = Item extends true ? string : number;",
    "export interface Entry<Item> { value: Item extends true ? string : boolean }",
    "export type Get<Item> = Item extends true ? Item : string;",
    "export declare function get<Item extends { a: string }>(): Item['a'];",
  ));

test("accepts a named tuple of concrete types", () =>
  accepts(
    `${IMPORT_MONEY} export type Lines = [Money, Money, ...Money[]];`,
    `${IMPORT_MONEY} type Lines = readonly [Money, Money, ...Money[]]; export class Entry { constructor(readonly lines: Lines) {} }`,
  ));

test("rejects raw properties declared in another file", () =>
  rejects(
    `${IMPORT_MONEY} export const snapshot = (money: Money) => ({ ...money });`,
    `${IMPORT_MONEY} export const copy = (money: Money) => { const { ...rest } = money; return rest; };`,
    `${IMPORT_MONEY} export declare function post(amount: Pick<Money, 'minorUnits'>): void;`,
    `${IMPORT_MONEY} export declare function post(amount: Readonly<Money>): void;`,
    `${IMPORT_MONEY} export interface Entry { amount: Pick<Money, 'minorUnits'> }`,
    `${IMPORT_MONEY} export interface Entry extends Pick<Money, 'minorUnits'> {}`,
  ));

test("accepts concrete properties copied by a spread or a mapped type", () =>
  accepts(
    `${IMPORT_MONEY} export const snapshot = (line: { amount: Money }) => ({ ...line });`,
    `${IMPORT_MONEY} export declare function post(line: Readonly<{ amount: Money }>): void;`,
  ));
