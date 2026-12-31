import { useState } from "react";
import {
  Button,
  Card,
  EntryTable,
  Notice,
  type EntryLine,
} from "../../src/index.js";
import { ACCOUNTS, JOURNAL_LINES } from "../constants/samples.js";
import { sumSamples, tidySample } from "../helpers/sample-amounts.js";

export const EntrySection = () => {
  const [lines, setLines] = useState<readonly EntryLine[]>(JOURNAL_LINES);
  const [added, setAdded] = useState(0);
  const change = (
    lineId: string,
    columnId: string,
    update: (value: string) => string,
  ) =>
    setLines((current) =>
      current.map((line) =>
        line.id === lineId
          ? {
              ...line,
              values: {
                ...line.values,
                [columnId]: update(line.values[columnId] ?? ""),
              },
            }
          : line,
      ),
    );
  const sum = (columnId: string) =>
    sumSamples(lines.map(({ values }) => values[columnId] ?? ""));
  const [debit, credit] = [sum("debit"), sum("credit")];
  const isBalanced = debit.cents === credit.cents;

  return (
    <Card
      title="Journal entry"
      action={
        <Button variant="primary" isDisabled={!isBalanced}>
          Post journal
        </Button>
      }
    >
      <EntryTable
        label="Journal lines"
        columns={[
          {
            id: "account",
            title: "Account",
            kind: "choice",
            options: ACCOUNTS,
            width: "30%",
          },
          {
            id: "description",
            title: "Description",
            kind: "text",
            isWideOnly: true,
          },
          { id: "debit", title: "Debit", kind: "amount", width: "16%" },
          { id: "credit", title: "Credit", kind: "amount", width: "16%" },
        ]}
        lines={lines}
        totals={{ account: "Total", debit: debit.text, credit: credit.text }}
        onChange={(lineId, columnId, value) =>
          change(lineId, columnId, () => value)
        }
        onLeaveCell={(lineId, columnId) => {
          if (columnId !== "description") change(lineId, columnId, tidySample);
        }}
        onAddLine={() => {
          setLines([...lines, { id: `added-${added}`, values: {} }]);
          setAdded(added + 1);
        }}
        onRemoveLine={(lineId) =>
          setLines(lines.filter(({ id }) => id !== lineId))
        }
      />
      <Notice
        tone={isBalanced ? "positive" : "negative"}
        title={
          isBalanced ? "Balanced and ready to post" : "The two sides differ"
        }
      >
        {isBalanced
          ? "Once posted, a journal can’t be edited. You can reverse it at any time."
          : `Debits are ${debit.text} and credits are ${credit.text}. Change a line so they match.`}
      </Notice>
    </Card>
  );
};
