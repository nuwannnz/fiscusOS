import { isDeepStrictEqual } from "node:util";
import { EXPECTED_POLICY } from "../constants/isolation-queries.js";
import { PROTECT_REMEDY } from "../constants/isolation-remedies.js";

export type Relation = {
  name: string;
  kind: "r" | "p" | "f" | "v" | "m";
  orgIdType: string | null;
  orgIdRejectsNulls: boolean | null;
  securityEnabled: boolean;
  securityForced: boolean;
  policies: (typeof EXPECTED_POLICY)[];
  privileges: { role: string; privilege: string }[];
  securityInvoker: boolean;
};

const describeOrgId = (relation: Relation): string[] => {
  if (relation.orgIdType === null) {
    return ["has no org_id column. Add org_id uuid NOT NULL."];
  }
  const problems = [];
  if (relation.orgIdType !== "uuid") {
    problems.push(
      `org_id is ${relation.orgIdType}, not uuid. Make it a uuid column.`,
    );
  }
  if (!relation.orgIdRejectsNulls) {
    problems.push(
      "org_id allows nulls. Make it NOT NULL, and validate the constraint.",
    );
  }
  return problems;
};

const describeRowSecurity = (relation: Relation): string[] => {
  const problems = [];
  if (!relation.securityEnabled) {
    problems.push(`row-level security is not enabled. ${PROTECT_REMEDY}`);
  }
  if (!relation.securityForced) {
    problems.push(`row-level security is not forced. ${PROTECT_REMEDY}`);
  }
  return problems;
};

const describePolicies = ({ policies }: Relation): string[] => {
  const problems = [];
  const tenantPolicy = policies.find(
    (policy) => policy.name === EXPECTED_POLICY.name,
  );
  if (!tenantPolicy) {
    problems.push(`has no ${EXPECTED_POLICY.name} policy. ${PROTECT_REMEDY}`);
  } else if (!isDeepStrictEqual(tenantPolicy, EXPECTED_POLICY)) {
    problems.push(
      `the ${EXPECTED_POLICY.name} policy differs from the one protect_tenant_table() creates. Drop it and create it the same way.`,
    );
  }
  const extras = policies.filter((policy) => policy !== tenantPolicy);
  return [
    ...problems,
    ...extras.map(
      (policy) =>
        `has the extra policy ${policy.name}. Drop it, because ${EXPECTED_POLICY.name} must be the only policy.`,
    ),
  ];
};

const describePrivileges = ({ privileges }: Relation): string[] =>
  privileges.map(
    ({ role, privilege }) =>
      `${role} has the ${privilege} privilege. Revoke it from ${role} and PUBLIC.`,
  );

const describeUnprotectable = (kind: string, remedy: string): string =>
  `row-level security cannot protect a ${kind}. ${remedy}, or list it in non-tenant-tables.ts with a reason.`;

const describe = (relation: Relation, isListed: boolean): string[] => {
  // A view reads with its owner's permissions, so listing does not excuse it.
  if (relation.kind === "v") {
    return relation.securityInvoker
      ? []
      : [
          "the view does not set security_invoker, so it reads with its owner's permissions. Create it WITH (security_invoker = true).",
        ];
  }
  if (isListed) {
    return [];
  }
  if (relation.kind === "m") {
    return [
      describeUnprotectable(
        "materialized view",
        "Use a view with security_invoker",
      ),
    ];
  }
  if (relation.kind === "f") {
    return [describeUnprotectable("foreign table", "Remove it")];
  }
  return [
    ...describeOrgId(relation),
    ...describeRowSecurity(relation),
    ...describePolicies(relation),
    ...describePrivileges(relation),
  ];
};

export const describeRelationProblems = (
  relation: Relation,
  isListed: boolean,
): string[] =>
  describe(relation, isListed).map((problem) => `${relation.name}: ${problem}`);
