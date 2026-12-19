import { world, system, ItemStack } from "@minecraft/server";

// ==================== НАСТРОЙКИ ====================
const LOCK_TIME_MS = 120 * 1000;
const VANISH_TIME_MS = 120 * 1000;
const activeTrees = new Map();

// ==================== ~70 ЦЕННЫХ ПРЕДМЕТОВ ====================
const SHULKER_LOOT = [
  "minecraft:netherite_ingot", "minecraft:netherite_block", "minecraft:netherite_scrap",
  "minecraft:ancient_debris", "minecraft:netherite_sword", "minecraft:netherite_pickaxe",
  "minecraft:netherite_axe", "minecraft:netherite_shovel", "minecraft:netherite_hoe",
  "minecraft:netherite_helmet", "minecraft:netherite_chestplate", "minecraft:netherite_leggings",
  "minecraft:netherite_boots",
  "minecraft:diamond_block", "minecraft:diamond", "minecraft:diamond_sword",
  "minecraft:diamond_pickaxe", "minecraft:diamond_axe", "minecraft:diamond_shovel",
  "minecraft:diamond_hoe", "minecraft:diamond_helmet", "minecraft:diamond_chestplate",
  "minecraft:diamond_leggings", "minecraft:diamond_boots", "minecraft:diamond_horse_armor",
  "minecraft:emerald_block", "minecraft:emerald",
  "minecraft:gold_block", "minecraft:gold_ingot", "minecraft:golden_apple",
  "minecraft:enchanted_golden_apple", "minecraft:iron_block", "minecraft:iron_ingot",
  "minecraft:copper_block", "minecraft:copper_ingot",
  "minecraft:nether_star", "minecraft:elytra", "minecraft:dragon_egg", "minecraft:dragon_breath",
  "minecraft:beacon", "minecraft:conduit", "minecraft:totem_of_undying", "minecraft:shulker_box",
  "minecraft:end_crystal", "minecraft:trident", "minecraft:enchanted_book", "minecraft:heart_of_the_sea",
  "minecraft:nautilus_shell", "minecraft:shulker_shell", "minecraft:ghast_tear",
  "minecraft:lapis_block", "minecraft:redstone_block", "minecraft:quartz_block",
  "minecraft:amethyst_block", "minecraft:echo_shard", "minecraft:blaze_rod",
  "minecraft:ender_pearl", "minecraft:ender_eye", "minecraft:magma_cream", "minecraft:phantom_membrane",
  "minecraft:ender_chest", "minecraft:obsidian", "minecraft:crying_obsidian", "minecraft:glowstone",
  "minecraft:sea_lantern", "minecraft:end_stone", "minecraft:end_portal_frame", "minecraft:enchanting_table"
];

function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ==================== 1. ПРИВЕТСТВИЕ ====================
world.afterEvents.playerSpawn.subscribe((eventData) => {
  if (eventData.initialSpawn) {
    eventData.player.sendMessage("§a[Система] Мод «Дерево Хаоса» загружен!");
    eventData.player.sendMessage("§eКрафт: положи 3 незеритовых слитка, 1 маяк, 2 шалкера, 3 золота и поставь ЛЮБОЙ блок (или используй предмет).");
  }
});

// ==================== 2. КРАФТ (ОБЩАЯ ФУНКЦИЯ) ====================
function tryCraftChaosTree(player) {
  const inv = player.getComponent("inventory").container;
  let netherite = 0, beacon = 0, shulker = 0, gold = 0;

  for (let i = 0; i < inv.size; i++) {
    const it = inv.getItem(i);
    if (!it) continue;
    if (it.typeId === "minecraft:netherite_ingot") netherite += it.amount;
    if (it.typeId === "minecraft:beacon") beacon += it.amount;
    if (it.typeId === "minecraft:shulker_box") shulker += it.amount;
    if (it.typeId === "minecraft:gold_ingot") gold += it.amount;
  }

  // Дебаг (всегда пишем, что видит скрипт)
  player.sendMessage(`§7[Дебаг] Незерит: ${netherite}, Маяк: ${beacon}, Шалкер: ${shulker}, Золото: ${gold}`);

  if (netherite >= 3 && beacon >= 1 && shulker >= 2 && gold >= 3) {
    removeItemById(inv, "minecraft:netherite_ingot", 3);
    removeItemById(inv, "minecraft:beacon", 1);
    removeItemById(inv, "minecraft:shulker_box", 2);
    removeItemById(inv, "minecraft:gold_ingot", 3);

    const beaconItem = new ItemStack("minecraft:beacon", 1);
    beaconItem.nameTag = "§6Вызов Хаоса Дерева";
    beaconItem.setLore([
      "§7Поставь на землю, чтобы вырастить дерево!",
      "§0crafted_chaos_tree"
    ]);

    try {
      inv.addItem(beaconItem);
      player.sendMessage("§a[Крафт] Успешно! Ты получил «Вызов Хаоса Дерева».");
    } catch (e) {
      player.dimension.spawnItem(beaconItem, player.location);
      player.sendMessage("§cИнвентарь полон, предмет выпал на землю.");
    }
  }
}

// ==================== 3. ТРИГГЕР ПРИ ПОСТАНОВКЕ БЛОКА ====================
world.afterEvents.playerPlaceBlock.subscribe((eventData) => {
  const player = eventData.player;
  const block = eventData.block;

  // Если ставится маяк — это активация, а не крафт
  if (block.typeId === "minecraft:beacon") return;

  tryCraftChaosTree(player);
});

// ==================== 4. ТРИГГЕР ПРИ ИСПОЛЬЗОВАНИИ ПРЕДМЕТА (ПКМ) ====================
world.afterEvents.itemUse.subscribe((eventData) => {
  const player = eventData.source;
  // При использовании любого предмета тоже пробуем крафт (кроме маяка)
  if (eventData.itemStack && eventData.itemStack.typeId !== "minecraft:beacon") {
    tryCraftChaosTree(player);
  }
});

// ==================== 5. АКТИВАЦИЯ ДЕРЕВА (ПОСТАНОВКА МАЯКА) ====================
world.afterEvents.playerPlaceBlock.subscribe((eventData) => {
  const player = eventData.player;
  const block = eventData.block;

  if (block.typeId !== "minecraft:beacon") return;

  const item = player.getComponent("inventory").container.getItem(player.selectedSlotIndex);
  if (!item) return;

  let lore = [];
  try { lore = item.getLore() || []; } catch (e) {}

  const isCrafted = (item.nameTag === "§6Вызов Хаоса Дерева") && lore.some(line => line.includes("crafted_chaos_tree"));
  if (!isCrafted) return;

  block.setType("minecraft:air");
  const inv = player.getComponent("inventory").container;
  const slot = player.selectedSlotIndex;
  const cur = inv.getItem(slot);
  if (cur) {
    if (cur.amount > 1) { cur.amount -= 1; inv.setItem(slot, cur); }
    else inv.setItem(slot, undefined);
  }

  system.run(() => spawnChaosTree({ x: block.x, y: block.y, z: block.z }));
});

// ==================== СПАВН ДЕРЕВА ====================
function spawnChaosTree(location) {
  const overworld = world.getDimension("overworld");
  const { x, y, z } = location;

  for (let dy = 0; dy < 4; dy++) {
    const log = overworld.getBlock({ x, y: y + dy, z });
    if (log) log.setType("minecraft:oak_log");
  }
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      for (let dy = 3; dy <= 4; dy++) {
        const leaf = overworld.getBlock({ x: x + dx, y: y + dy, z: z + dz });
        if (leaf && leaf.typeId === "minecraft:air") leaf.setType("minecraft:oak_leaves");
      }
    }
  }

  const offsets = [
    { dx: 2, dz: 0 }, { dx: -2, dz: 0 }, { dx: 0, dz: 2 }, { dx: 0, dz: -2 }
  ];
  const shulkers = [];

  for (const off of offsets) {
    const sx = x + off.dx, sz = z + off.dz;
    let sy = y;
    for (let scanY = y; scanY >= y - 5; scanY--) {
      const b = overworld.getBlock({ x: sx, y: scanY, z: sz });
      if (b && b.typeId === "minecraft:air") { sy = scanY; break; }
    }

    const shulkerBlock = overworld.getBlock({ x: sx, y: sy, z: sz });
    if (shulkerBlock) {
      shulkerBlock.setType("minecraft:shulker_box");
      shulkers.push({ x: sx, y: sy, z: sz });

      system.run(() => {
        const c = overworld.getBlock({ x: sx, y: sy, z: sz })?.getComponent("inventory")?.container;
        if (!c) return;
        for (let i = 0; i < 27; i++) c.setItem(i, undefined);

        const shuffled = [...SHULKER_LOOT].sort(() => 0.5 - Math.random());
        const count = getRandomInt(24, 27);
        for (let i = 0; i < count && i < shuffled.length; i++) {
          const itemId = shuffled[i];
          const amount = getRandomInt(1, 12);
          try { c.setItem(i, new ItemStack(itemId, amount)); } catch (e) {}
        }
      });
    }
  }

  const key = `${x},${y},${z}`;
  activeTrees.set(key, {
    shulkers,
    lockTime: Date.now() + LOCK_TIME_MS,
    vanishTime: null,
    exploded: false
  });

  world.sendMessage(`§6[Дерево Хаоса] §eДерево Хаоса появилось на координатах: X=${x}, Y=${y}, Z=${z}!`);
  world.sendMessage(`§cШалкеры заблокированы на 2 минуты! Не подходите близко!`);
}

// ==================== ТИКЕР ====================
system.runInterval(() => {
  const overworld = world.getDimension("overworld");
  const now = Date.now();

  for (const [key, tree] of activeTrees.entries()) {
    const [tx, ty, tz] = key.split(",").map(Number);

    if (!tree.exploded && now >= tree.lockTime) {
      tree.exploded = true;
      tree.vanishTime = now + VANISH_TIME_MS;

      for (const p of world.getPlayers()) {
        const dx = p.location.x - tx;
        const dy = p.location.y - ty;
        const dz = p.location.z - tz;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

        if (dist <= 5) {
          p.applyDamage(8);
          p.sendMessage("§c[Дерево Хаоса] Взрыв шалкеров задел тебя!");
        }
        if (dist <= 50) {
          p.addEffect("glowing", 600, { amplifier: 0 });
          p.sendMessage("§e[Дерево Хаоса] Ты светишься 30 секунд!");
        }
      }

      world.sendMessage(`§c[Дерево Хаоса] Шалкеры открылись! Взрыв! У вас 2 минуты, чтобы забрать лут!`);
    }

    if (tree.vanishTime && now >= tree.vanishTime) {
      for (const s of tree.shulkers) {
        const b = overworld.getBlock({ x: s.x, y: s.y, z: s.z });
        if (b) b.setType("minecraft:air");
      }

      for (let dy = 0; dy < 5; dy++) {
        const b = overworld.getBlock({ x: tx, y: ty + dy, z: tz });
        if (b) b.setType("minecraft:air");
      }
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          for (let dy = 3; dy <= 4; dy++) {
            const b = overworld.getBlock({ x: tx + dx, y: ty + dy, z: tz + dz });
            if (b) b.setType("minecraft:air");
          }
        }
      }

      activeTrees.delete(key);
      world.sendMessage(`§7[Дерево Хаоса] Время вышло! Дерево и шалкеры исчезли.`);
    }
  }
}, 20);

// ==================== ЗАЩИТА ДО ВЗРЫВА ====================
world.beforeEvents.playerBreakBlock.subscribe((eventData) => {
  const { block, player } = eventData;
  const now = Date.now();

  for (const [key, tree] of activeTrees.entries()) {
    if (!tree.exploded && now < tree.lockTime) {
      for (const s of tree.shulkers) {
        if (block.x === s.x && block.y === s.y && block.z === s.z) {
          eventData.cancel = true;
          player.sendMessage("§cШалкер заблокирован до взрыва!");
          return;
        }
      }

      const [tx, ty, tz] = key.split(",").map(Number);
      for (let dy = 0; dy < 5; dy++) {
        if (block.x === tx && block.y === ty + dy && block.z === tz) {
          eventData.cancel = true;
          player.sendMessage("§cДерево нельзя сломать до взрыва!");
          return;
        }
      }
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          for (let dy = 3; dy <= 4; dy++) {
            if (block.x === tx + dx && block.y === ty + dy && block.z === tz + dz) {
              eventData.cancel = true;
              player.sendMessage("§cДерево нельзя сломать до взрыва!");
              return;
            }
          }
        }
      }
    }
  }
});

// ==================== ЗАПРЕТ ОТКРЫТИЯ ====================
world.beforeEvents.playerInteractWithBlock.subscribe((eventData) => {
  const { block, player } = eventData;
  const now = Date.now();

  for (const [key, tree] of activeTrees.entries()) {
    if (!tree.exploded && now < tree.lockTime) {
      for (const s of tree.shulkers) {
        if (block.x === s.x && block.y === s.y && block.z === s.z) {
          eventData.cancel = true;
          player.sendMessage("§cШалкер ещё заблокирован! Подожди взрыва.");
          return;
        }
      }
    }
  }
});

// ==================== ВСПОМОГАТЕЛЬНЫЕ ====================
function removeItemById(inventory, typeId, amount) {
  let remaining = amount;
  for (let i = 0; i < inventory.size && remaining > 0; i++) {
    const item = inventory.getItem(i);
    if (item && item.typeId === typeId) {
      if (item.amount > remaining) {
        item.amount -= remaining;
        inventory.setItem(i, item);
        remaining = 0;
      } else {
        remaining -= item.amount;
        inventory.setItem(i, undefined);
      }
    }
  }
}
