import {
  Button,
  ButtonLink,
  Card,
  Figure,
  KeyHint,
  Logo,
  Notice,
  StatusChip,
} from "../../src/index.js";

export const BasicsSection = () => (
  <div className="grid items-start gap-3 xl:grid-cols-2">
    <Card title="Buttons and statuses">
      <div className="flex flex-wrap items-center gap-2">
        <ButtonLink href="#basics" variant="primary" icon="add">
          New invoice
        </ButtonLink>
        <Button>Send reminder</Button>
        <Button variant="danger">Reverse entry</Button>
        <Button isDisabled>Post journal</Button>
        <Button icon="search" label="Search" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <StatusChip tone="positive">Paid</StatusChip>
        <StatusChip tone="info">Part paid</StatusChip>
        <StatusChip tone="warning">Needs approval</StatusChip>
        <StatusChip tone="negative">Overdue 9 days</StatusChip>
        <StatusChip>Draft</StatusChip>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Logo />
        <KeyHint keys={["↑", "↓"]}>Move</KeyHint>
        <KeyHint keys={["M"]}>Match</KeyHint>
        <Figure
          variant="medium"
          label="Kestrel Cycles 1040"
          amount="2,460.00"
        />
      </div>
    </Card>
    <Notice
      tone="warning"
      title="This payment is not in your books yet"
      action={<Button>Record it</Button>}
    >
      It arrived in the bank on 18 Dec 2026. Record it to match the line.
    </Notice>
  </div>
);
