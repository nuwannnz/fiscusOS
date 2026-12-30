import { useState } from "react";
import {
  Button,
  CalendarDate,
  Card,
  Checkbox,
  DateField,
  Dialog,
  SearchSelectField,
  SelectField,
  TextField,
} from "../../src/index.js";
import { ACCOUNTS, TERMS } from "../constants/samples.js";

export const FormsSection = () => {
  const [amount, setAmount] = useState("3,280.00");
  const [email, setEmail] = useState("accounts@");
  const [date, setDate] = useState<CalendarDate | null>(
    new CalendarDate(2026, 12, 4),
  );
  const [account, setAccount] = useState<string | null>("6300");
  const [terms, setTerms] = useState("30");
  const [isReceipt, setReceipt] = useState(true);

  return (
    <Card
      title="Record a payment"
      action={
        <Dialog
          title="Reverse this payment?"
          trigger={<Button variant="danger">Reverse entry</Button>}
          actions={(close) => (
            <>
              <Button onPress={close}>Keep it</Button>
              <Button variant="primary" onPress={close}>
                Reverse it
              </Button>
            </>
          )}
        >
          <p>
            A new entry will cancel it out. The original stays in your history.
          </p>
        </Dialog>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <TextField
          label="Amount received"
          value={amount}
          onChange={setAmount}
          isAmount
          help="Leaves nothing owing"
        />
        <DateField
          label="Payment date"
          value={date}
          onChange={setDate}
          earliest={new CalendarDate(2026, 12, 1)}
          help="November is closed"
        />
        <SearchSelectField
          label="Account"
          options={ACCOUNTS}
          value={account}
          onChange={setAccount}
          help="Type a name or a number"
        />
        <SelectField
          label="Payment terms"
          options={TERMS}
          value={terms}
          onChange={setTerms}
        />
        <TextField
          label="Send receipt to"
          type="email"
          value={email}
          onChange={setEmail}
          error="Add the part after the @, such as example.com."
        />
        <TextField
          label="Reference"
          value="Paid by card"
          onChange={() => undefined}
          isDisabled
        />
      </div>
      <Checkbox isSelected={isReceipt} onChange={setReceipt}>
        Email a receipt
      </Checkbox>
    </Card>
  );
};
