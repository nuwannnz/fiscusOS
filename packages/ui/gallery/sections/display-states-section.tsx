import {
  Button,
  Card,
  DataTable,
  EntryTable,
  Icon,
  InitialsTile,
  Menu,
  Notice,
  StatusChip,
  TextLink,
} from "../../src/index.js";
import { BUTTON_VARIANTS } from "../../src/constants/button-classes.js";
import { ICONS } from "../../src/constants/icons.js";
import {
  CHIP_TONES,
  NOTICE_TONES,
  TILE_COLORS,
} from "../../src/constants/tones.js";
import { ENTRY_COLUMNS, ENTRY_LINES, MENU_ITEMS } from "../constants/states.js";
import { namesOf } from "../helpers/names-of.js";

const ignore = () => undefined;

export const DisplayStatesSection = () => (
  <>
    <Card title="Buttons">
      {namesOf(BUTTON_VARIANTS).map((variant) => (
        <div key={variant} className="flex flex-wrap items-center gap-2">
          <Button variant={variant}>{variant}</Button>
          <Button variant={variant} icon="add">
            With an icon
          </Button>
          <Button variant={variant} isPending>
            Saving
          </Button>
          <Button variant={variant} isDisabled>
            Disabled
          </Button>
        </div>
      ))}
    </Card>
    <Card
      title="Menu"
      action={
        <Menu
          trigger={<Button icon="more" label="More actions" />}
          items={MENU_ITEMS.map((item) =>
            "href" in item ? item : { ...item, onSelect: ignore },
          )}
        />
      }
    >
      <p>The button on the right opens a menu with every kind of item.</p>
    </Card>
    <Card title="Notices">
      {namesOf(NOTICE_TONES).map((tone) => (
        <Notice key={tone} tone={tone} title={`A ${tone} notice`}>
          Say what happened and what to do next.{" "}
          <TextLink href="#states">Read more</TextLink>
        </Notice>
      ))}
    </Card>
    <Card title="Statuses and tiles">
      <div className="flex flex-wrap items-center gap-2">
        {namesOf(CHIP_TONES).map((tone) => (
          <StatusChip key={tone} tone={tone}>
            {tone}
          </StatusChip>
        ))}
        {namesOf(TILE_COLORS).map((color) => (
          <InitialsTile
            key={color}
            name={`${color} tile`}
            color={color}
            size="large"
          />
        ))}
      </div>
    </Card>
    <Card title="Icons">
      <ul className="flex flex-wrap gap-4">
        {namesOf(ICONS).map((name) => (
          <li key={name} className="flex items-center gap-1.5">
            <Icon name={name} />
            <span className="text-label text-muted">{name}</span>
          </li>
        ))}
      </ul>
    </Card>
    <Card title="Table states">
      <DataTable
        label="Empty table"
        columns={[{ id: "number", title: "Number", render: ({ id }) => id }]}
        rows={[]}
        rowName={({ id }) => id}
        emptyMessage="No invoices yet. Create one to see it here."
      />
    </Card>
    <Card title="Entry table states">
      <EntryTable
        label="Lines with an error"
        columns={ENTRY_COLUMNS}
        lines={ENTRY_LINES}
        onChange={ignore}
        onAddLine={ignore}
        onRemoveLine={ignore}
      />
      <EntryTable
        label="Read-only lines"
        columns={ENTRY_COLUMNS}
        lines={ENTRY_LINES.slice(0, 1)}
        onChange={ignore}
        onAddLine={ignore}
        onRemoveLine={ignore}
        isReadOnly
      />
    </Card>
  </>
);
