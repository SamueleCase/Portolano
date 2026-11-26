import type { ClosableProps } from "../../app/features";
import { PreferencesPage } from "./PreferencesPage";

/** The preferences at the hook point `preferences` of the window: a page, applied at once. */
export function PreferencesFeature({ onClose }: ClosableProps) {
  return <PreferencesPage onClose={onClose} />;
}
