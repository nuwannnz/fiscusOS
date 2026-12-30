import { BREAKING_FOOTER, COMMIT_HEADER } from "../constants/release.mjs";

export const parseCommit = (message) => {
  const [header, ...body] = message.split("\n");
  const match = COMMIT_HEADER.exec(header);
  return {
    type: match?.groups.type,
    breaking: Boolean(
      match && (match.groups.breaking || BREAKING_FOOTER.test(body.join("\n"))),
    ),
  };
};
