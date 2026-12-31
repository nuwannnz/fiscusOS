import { useState } from "react";
import { Button, SideMenu, ThemeButton, TopBar } from "../src/index.js";
import { SECTIONS, TABS } from "./constants/samples.js";
import { BasicsSection } from "./sections/basics-section.js";
import { DisplayStatesSection } from "./sections/display-states-section.js";
import { EntrySection } from "./sections/entry-section.js";
import { FieldStatesSection } from "./sections/field-states-section.js";
import { FormsSection } from "./sections/forms-section.js";
import { MoneySection } from "./sections/money-section.js";
import { TablesSection } from "./sections/tables-section.js";

export const Gallery = () => {
  const [isFolded, setFolded] = useState(false);
  return (
    <div className="min-h-dvh md:flex">
      <SideMenu
        items={SECTIONS}
        current="tables"
        isFolded={isFolded}
        onFoldChange={setFolded}
      />
      <div className="min-w-0 flex-1">
        <TopBar
          title="Design system"
          tabs={TABS}
          current="components"
          businessName="Harbour Studio"
        >
          <Button icon="search" label="Search" />
          <ThemeButton />
        </TopBar>
        <main className="flex flex-col gap-3 p-5 max-md:p-3">
          <h1 className="sr-only">fiscusOS design system</h1>
          <div id="tables">
            <TablesSection />
          </div>
          <div id="entry">
            <EntrySection />
          </div>
          <div id="forms">
            <FormsSection />
          </div>
          <div id="money">
            <MoneySection />
          </div>
          <div id="basics">
            <BasicsSection />
          </div>
          <div id="states" className="flex flex-col gap-3">
            <FieldStatesSection />
            <DisplayStatesSection />
          </div>
        </main>
      </div>
    </div>
  );
};
