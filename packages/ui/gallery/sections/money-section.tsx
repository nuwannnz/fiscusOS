import { Card, Figure, MoneyBar, ProgressBar } from "../../src/index.js";
import { OWED_PARTS } from "../constants/samples.js";

export const MoneySection = () => (
  <div className="grid gap-3 xl:grid-cols-2">
    <Card title="Money coming in">
      <Figure label="Customers owe you" amount="$10,850.00" />
      <MoneyBar parts={OWED_PARTS} />
    </Card>
    <Card title="What this did to your books">
      <div className="grid gap-2 sm:grid-cols-3">
        <Figure variant="tile" label="added to your income" amount="4,800.00" />
        <Figure variant="tile" label="set aside for tax" amount="480.00" />
        <Figure variant="tile" label="arrived in your bank" amount="2,000.00" />
      </div>
      <ProgressBar
        title="6 lines left"
        note="5 of 11 matched"
        value={5}
        total={11}
      />
      <ProgressBar
        title="All matched"
        note="11 of 11 matched"
        value={11}
        total={11}
      />
    </Card>
  </div>
);
