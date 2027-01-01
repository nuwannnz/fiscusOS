import { describe, expect, expectTypeOf, it } from "vitest";
import { ApiFailure } from "./api-failure.js";
import { callApi } from "./call-api.js";
import {
  readRoute,
  removeRoute,
  updateRoute,
} from "./test/constants/routes.js";
import { answerWith } from "./test/helpers/answer-with.js";

const update = (id: string, search?: string) =>
  callApi(updateRoute, {
    parameters: { id },
    query: { page: 2, search },
    body: { name: "New" },
  });

const catchFailure = async (call: Promise<unknown>) => {
  const error = await call.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  if (!(error instanceof ApiFailure)) throw new Error("Not an ApiFailure");
  const { code, message, requestId, fields } = error;
  return { code, message, requestId, fields };
};

describe("what callApi sends", () => {
  it("is the method, path, query and body, without a query value that is not set", async () => {
    const sent = answerWith({ name: "New" });

    await update("7");

    expect(sent).toHaveBeenCalledExactlyOnceWith("/v1/samples/7?page=2", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: '{"name":"New"}',
    });
  });

  it("has its path and query values encoded", async () => {
    const sent = answerWith({ name: "New" });

    await update("a/b?c%", "x&y=z #");

    expect(sent.mock.lastCall?.[0]).toBe(
      "/v1/samples/a%2Fb%3Fc%25?page=2&search=x%26y%3Dz+%23",
    );
  });

  it.each(["", ".", ".."])(
    "is nothing when a path value is %j",
    async (value) => {
      const sent = answerWith({ name: "New" });

      const failure = update(value);

      await expect(failure).rejects.toThrow('The path value "id"');
      await expect(failure).rejects.not.toBeInstanceOf(ApiFailure);
      expect(sent).not.toHaveBeenCalled();
    },
  );
});

describe("what callApi returns", () => {
  it("is the checked response, without fields it does not know", async () => {
    answerWith({ name: "Kept", added: "later" });

    expect(await callApi(readRoute)).toStrictEqual({ name: "Kept" });
  });

  it("is nothing for a route without a response", async () => {
    answerWith("", { status: 204 });

    expect(await callApi(removeRoute, { parameters: { id: "7" } })).toBe(
      undefined,
    );
  });
});

describe("how callApi fails", () => {
  it.each(["invalid_request", "a_code_from_the_future"])(
    "reports the API's error with the code %s",
    async (code) => {
      const error = {
        code,
        message: "Check it.",
        requestId: "request-1",
        fields: [{ field: "body.name", message: "Too short" }],
      };
      answerWith(error, { status: 400 });

      expect(await catchFailure(callApi(readRoute))).toStrictEqual(error);
    },
  );

  it("reports an API that cannot be reached", async () => {
    answerWith("").mockRejectedValue(new TypeError("Failed to fetch"));

    expect(await catchFailure(callApi(readRoute))).toStrictEqual({
      code: "unreachable",
      message: expect.stringContaining("could not be reached"),
      requestId: undefined,
      fields: [],
    });
  });

  it.each([
    ["an HTML error", "<h1>Bad gateway</h1>", 502],
    ["an empty error", "", 500],
    ["an error in another format", { error: "Oops" }, 500],
    ["a success that is not JSON", "<div id=root></div>", 200],
    ["a success that does not match", { name: 7 }, 200],
  ])("reports %s as unexpected", async (_name, body, status) => {
    answerWith(body, { status, headers: { "X-Request-Id": "request-2" } });

    expect(await catchFailure(callApi(readRoute))).toStrictEqual({
      code: "unexpected_response",
      message: expect.stringContaining("does not understand"),
      requestId: "request-2",
      fields: [],
    });
  });

  it("reports content from a route that has none as unexpected", async () => {
    answerWith("<div id=root></div>");

    const call = callApi(removeRoute, { parameters: { id: "7" } });

    expect(await catchFailure(call)).toMatchObject({
      code: "unexpected_response",
      requestId: undefined,
    });
  });
});

it("types a call from its description", () => {
  const define = () => {
    const [parameters, query, body] = [{ id: "7" }, { page: 2 }, { name: "" }];
    // @ts-expect-error: the inputs are missing
    void callApi(updateRoute);
    // @ts-expect-error: the body is missing
    void callApi(updateRoute, { parameters, query });
    // @ts-expect-error: a numeric query value is not text
    void callApi(updateRoute, { parameters, query: { page: "2" }, body });
    // @ts-expect-error: this route takes no inputs
    void callApi(readRoute, { body });
  };

  expect(define).toBeTypeOf("function");
  expectTypeOf(callApi<typeof readRoute>).returns.resolves.toEqualTypeOf<{
    name: string;
  }>();
  expectTypeOf(
    callApi<typeof removeRoute>,
  ).returns.resolves.toEqualTypeOf<undefined>();
});
