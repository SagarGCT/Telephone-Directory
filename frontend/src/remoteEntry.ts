import { TelephoneDirectoryApp } from "./TelephoneDirectoryApp";
import { TelephoneDirectoryCard } from "./components/TelephoneDirectoryCard";
import plugin from "./index";

const moduleMap: Record<string, () => unknown> = {
  "./plugin": () => ({ default: plugin }),
  "./remoteEntry": () => ({ default: plugin }),
  "./App": () => ({ default: TelephoneDirectoryApp }),
  "./Card": () => ({ default: TelephoneDirectoryCard }),
};

export async function init(_shareScope?: Record<string, unknown>) {}

export async function get(module: string) {
  const factory = moduleMap[module] || moduleMap["./plugin"];
  return factory;
}

const container = {
  init,
  get,
  default: plugin,
  App: TelephoneDirectoryApp,
  Card: TelephoneDirectoryCard,
};

if (typeof window !== "undefined") {
  (window as any)["telephone-directory"] = container;
}

export { TelephoneDirectoryApp as App, TelephoneDirectoryCard as Card };
export default container;
