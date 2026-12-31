import { useState } from "react";
import {
  Card,
  Checkbox,
  DateField,
  SearchSelectField,
  SelectField,
  TextField,
  type CalendarDate,
  type TextFieldProps,
} from "../../src/index.js";
import { ACCOUNTS, TERMS } from "../constants/samples.js";
import { FIELD_STATES, TEXT_FIELDS } from "../constants/states.js";

const TextExample = ({
  value: initial,
  ...field
}: Omit<TextFieldProps, "onChange">) => {
  const [value, setValue] = useState(initial);
  return <TextField {...field} value={value} onChange={setValue} />;
};

const ChoiceExample = ({ name, props }: (typeof FIELD_STATES)[number]) => {
  const [terms, setTerms] = useState<string | null>(null);
  const [account, setAccount] = useState<string | null>(null);
  const [date, setDate] = useState<CalendarDate | null>(null);
  return (
    <div role="group" aria-label={name} className="flex flex-col gap-2.5">
      <span className="text-label text-muted">{name}</span>
      <SelectField
        label="Terms"
        options={TERMS}
        value={terms}
        onChange={setTerms}
        {...props}
      />
      <SearchSelectField
        label="Account"
        options={ACCOUNTS}
        value={account}
        onChange={setAccount}
        {...props}
      />
      <DateField label="Date" value={date} onChange={setDate} {...props} />
    </div>
  );
};

export const FieldStatesSection = () => {
  const [isSelected, setSelected] = useState(false);
  return (
    <>
      <Card title="Text field states">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {FIELD_STATES.map(({ name, props }) => (
            <TextExample key={name} label={name} value="" {...props} />
          ))}
          {TEXT_FIELDS.map((field) => (
            <TextExample key={field.label} {...field} />
          ))}
        </div>
      </Card>
      <Card title="Choice field states">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {FIELD_STATES.map((state) => (
            <ChoiceExample key={state.name} {...state} />
          ))}
        </div>
      </Card>
      <Card title="Checkbox states">
        <div className="flex flex-wrap gap-4">
          <Checkbox isSelected={isSelected} onChange={setSelected}>
            Press to change
          </Checkbox>
          <Checkbox isSelected isDisabled onChange={() => undefined}>
            Selected and disabled
          </Checkbox>
          <Checkbox isSelected={false} isDisabled onChange={() => undefined}>
            Disabled
          </Checkbox>
        </div>
      </Card>
    </>
  );
};
