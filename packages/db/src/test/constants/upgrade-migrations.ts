export const FIRST_MIGRATION = {
  when: 1000,
  sql: "CREATE TABLE first (id int)",
};

export const SECOND_MIGRATION = {
  when: 2000,
  sql: "CREATE TABLE second (id int)",
};

export const ADDED_MIGRATION = {
  when: 3000,
  sql: "CREATE TABLE added (id int)",
};
