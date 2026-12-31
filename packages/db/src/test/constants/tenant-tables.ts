export const ORGANISATION_A = "0b7f6c1e-2a4d-4e8b-9c3f-5d1a7e9b2c40";
export const ORGANISATION_B = "8e2d4a9c-6b1f-4c7a-a5e3-1f0d9b8c7a62";

export const PARENT_A = "3c9a1f7e-5b2d-4a8c-8e6f-2d4b6a8c0e13";
export const PARENT_B = "d4e8b2a6-1c5f-4b9d-b7a3-9e1c3f5a7b24";
export const CHILD_A = "6f1b3d5a-7c9e-4f2a-9d4b-0a8c6e2f4d35";
export const CHILD_B = "a2c4e6f8-9b1d-4e3c-8a5f-7b9d1c3e5a46";
export const NEW_ROW = "f5a7c9e1-3b5d-4a7f-a9c1-4e6a8b0d2f57";

export const CREATE_TENANT_TABLES = `
  CREATE TABLE parent (
    org_id uuid NOT NULL,
    id uuid NOT NULL,
    name text NOT NULL,
    PRIMARY KEY (org_id, id)
  );
  CREATE TABLE child (
    org_id uuid NOT NULL,
    id uuid NOT NULL,
    parent_id uuid NOT NULL,
    PRIMARY KEY (org_id, id),
    FOREIGN KEY (org_id, parent_id) REFERENCES parent (org_id, id)
  );
  SELECT public.protect_tenant_table('parent');
  SELECT public.protect_tenant_table('child');
  GRANT SELECT, INSERT, UPDATE, DELETE ON parent, child TO fiscus_application`;

export const SEED_TENANT_ROWS = `
  DELETE FROM child;
  DELETE FROM parent;
  INSERT INTO parent VALUES
    ('${ORGANISATION_A}', '${PARENT_A}', 'A'),
    ('${ORGANISATION_B}', '${PARENT_B}', 'B');
  INSERT INTO child VALUES
    ('${ORGANISATION_A}', '${CHILD_A}', '${PARENT_A}'),
    ('${ORGANISATION_B}', '${CHILD_B}', '${PARENT_B}')`;

export const READ_PARENTS = "SELECT name FROM parent ORDER BY name";
export const READ_CHILDREN = "SELECT id, parent_id FROM child ORDER BY id";
