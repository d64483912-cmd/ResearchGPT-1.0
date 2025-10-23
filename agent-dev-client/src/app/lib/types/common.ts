export type PlainObject = { [Key in string]: any };

export type DBEntity<T extends PlainObject = PlainObject> = { id: string } & T;

export type WOID<T> = Omit<T, 'id'>;

export interface DynamoKey {
  [key: string]: any;
}
