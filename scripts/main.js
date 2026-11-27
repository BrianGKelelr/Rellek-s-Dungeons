// ct:/main.js
import { system as system2 } from "@minecraft/server";

// ct:./boss_ancient_behavior
import { world, BlockPermutation } from "@minecraft/server";
var TARGET_MOB_ID = "relleks_dungeons:boss_ancient";
var BLOCK_TO_PLACE = "minecraft:web";
world.afterEvents.entityHurt.subscribe((event) => {
  const hurtEntity = event.hurtEntity;
  const damageSource = event.damageSource;
  if (hurtEntity.typeId !== "minecraft:player") {
    return;
  }
  const attacker = damageSource.damagingEntity;
  if (!attacker || attacker.typeId !== TARGET_MOB_ID) {
    return;
  }
  const dimension = hurtEntity.dimension;
  const loc = hurtEntity.location;
  const blockLocation = {
    x: Math.floor(loc.x),
    y: Math.floor(loc.y),
    z: Math.floor(loc.z)
  };
  try {
    const permutation = BlockPermutation.resolve(BLOCK_TO_PLACE);
    for (let i = 0; i <= 3; i++) {
      const randomLocation = getRandomPosition(blockLocation);
      const block = dimension.getBlock(randomLocation);
      if (block.typeId == "minecraft:air") {
        dimension.setBlockPermutation(randomLocation, permutation);
      }
    }
  } catch (error) {
    console.warn("Failed to place block: " + error);
  }
});
function getRandomPosition(blockLocation) {
  return {
    x: blockLocation.x + Math.floor(Math.random() * 4) - 2,
    y: blockLocation.y + Math.floor(Math.random() * 4) - 2,
    z: blockLocation.z + Math.floor(Math.random() * 4) - 2
  };
}

// ct:./vaultComponents
import {
  EquipmentSlot,
  system
} from "@minecraft/server";
var vaultComponent = class {
  constructor() {
    this.onPlayerInteract = this.onPlayerInteract.bind(this);
  }
  onPlayerInteract(arg, params) {
    const player = arg.player;
    if (!player) return;
    const { lootTable, keyItem, maxDrops } = params.params;
    const { dimension, block } = arg;
    const pos = block.location;
    const key = vaultKey(dimension, pos);
    if (player.getDynamicProperty(key) === true) {
      player.onScreenDisplay.setActionBar("\xA77You've already opened this vault.");
      return;
    }
    if (!consumeKey(player, keyItem)) return;
    player.setDynamicProperty(key, true);
    const count = getRandomInt(1, maxDrops);
    spawnLoot(dimension, pos, lootTable, count);
  }
};
function vaultKey(dimension, pos) {
  return `vault:${dimension.id}:${pos.x},${pos.y},${pos.z}`;
}
function spawnLoot(dimension, pos, lootTable, remaining) {
  if (remaining <= 0) return;
  system.runTimeout(() => {
    try {
      dimension.runCommand(
        `loot spawn ${pos.x + 0.5} ${pos.y + 1} ${pos.z + 0.5} loot "${lootTable}"`
      );
    } catch (e) {
      return;
    }
    spawnLoot(dimension, pos, lootTable, remaining - 1);
  }, 20);
}
function consumeKey(player, key) {
  const equippable = player.getComponent("minecraft:equippable");
  if (!equippable) return false;
  for (const slotId of [EquipmentSlot.Mainhand, EquipmentSlot.Offhand]) {
    const slot = equippable.getEquipmentSlot(slotId);
    const item = slot.getItem();
    if (item?.typeId === key) {
      if (item.amount > 1) {
        item.amount--;
        slot.setItem(item);
      } else {
        slot.setItem(void 0);
      }
      return true;
    }
  }
  return false;
}
function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ct:/main.js
system2.beforeEvents.startup.subscribe((initEvent) => {
  initEvent.blockComponentRegistry.registerCustomComponent("relleks_dungeons:vaultComponent", new vaultComponent());
});
