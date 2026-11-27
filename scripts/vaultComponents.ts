import {
    BlockComponentPlayerInteractEvent,
    BlockCustomComponent,
    CustomComponentParameters,
    Dimension,
    EquipmentSlot,
    Player,
    Vector3,
    system,
} from "@minecraft/server";

export class vaultComponent implements BlockCustomComponent {
    constructor() {
        this.onPlayerInteract = this.onPlayerInteract.bind(this);
    }

    onPlayerInteract(arg: BlockComponentPlayerInteractEvent, params: CustomComponentParameters) {
        const player = arg.player;
        if (!player) return;

        const { lootTable, keyItem, minDrops, maxDrops } = params.params;
        const { dimension, block } = arg;
        const pos = block.location;
        const key = vaultKey(dimension, pos);

        //already opened by this player
        if (player.getDynamicProperty(key) === true) {
            player.onScreenDisplay.setActionBar("§7You've already opened this vault.");
            return;
        }

        if (!consumeKey(player, keyItem)) return;

        //mark immediately so spam-clicking can't open it twice
        player.setDynamicProperty(key, true);

        const count = getRandomInt(minDrops, maxDrops);
        spawnLoot(dimension, pos, lootTable, count);
    }
}

function vaultKey(dimension: Dimension, pos: Vector3): string {
    return `vault:${dimension.id}:${pos.x},${pos.y},${pos.z}`;
}

function spawnLoot(dimension: Dimension, pos: Vector3, lootTable: string, remaining: number) {
    if (remaining <= 0) return;

    system.runTimeout(() => {
        try {
            dimension.runCommand(
                `loot spawn ${pos.x + 0.5} ${pos.y + 1.0} ${pos.z + 0.5} loot "${lootTable}"`
            );
        } catch (e) {
            return; //chunk unloaded, etc.
        }
        spawnLoot(dimension, pos, lootTable, remaining - 1);
    }, 20);
}

function consumeKey(player: Player, key: string): boolean {
    const equippable = player.getComponent("minecraft:equippable");
    if (!equippable) return false;

    for (const slotId of [EquipmentSlot.Mainhand, EquipmentSlot.Offhand]) {
        const slot = equippable.getEquipmentSlot(slotId);
        const item = slot.getItem(); //undefined if empty
        if (item?.typeId === key) {
            if (item.amount > 1) {
                item.amount--;
                slot.setItem(item);
            } else {
                slot.setItem(undefined);
            }
            return true;
        }
    }
    return false;
}

function getRandomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}