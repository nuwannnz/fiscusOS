import { LABELS } from "../constants/labels.js";
import { useTheme, type Theme } from "../helpers/use-theme.js";
import { Button } from "./button.js";

export interface ThemeButtonProps {
  /** Runs after the switch, so the choice can be saved. */
  readonly onChange?: (theme: Theme) => void;
}

export const ThemeButton = ({ onChange }: ThemeButtonProps) => {
  const [theme, setTheme] = useTheme();
  const other = theme === "dark" ? "light" : "dark";
  return (
    <Button
      icon={`${other}-theme`}
      label={other === "dark" ? LABELS.darkTheme : LABELS.lightTheme}
      onPress={() => {
        setTheme(other);
        onChange?.(other);
      }}
    />
  );
};
