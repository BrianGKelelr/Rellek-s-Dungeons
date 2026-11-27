import { system } from "@minecraft/server";

import "./boss_ancient_behavior";
import "./vaultComponents";
import { vaultComponent } from "./vaultComponents";

system.beforeEvents.startup.subscribe((initEvent) => {
  // block
  initEvent.blockComponentRegistry.registerCustomComponent("relleks_dungeons:vaultComponent", new vaultComponent());
});