import { AssetKeys } from '@/assets/AssetKeys'

export enum ShelfItemTypeId {
    BACKPACK1 = "backpack1",
    BACKPACK2 = "backpack2",
    BACKPACK3 = "backpack3",
    CHOCOLATE1 = "chocolate1",
    CHOCOLATE2 = "chocolate2",
    CHOCOLATE3 = "chocolate3",
    COCKTAIL1 = "cocktail1",
    COCKTAIL2 = "cocktail2",
    COCKTAIL3 = "cocktail3",
    COFFE1 = "coffe1",
    COFFE2 = "coffe2",
    COFFE3 = "coffe3",
    CORAL1 = "coral1",
    CORAL2 = "coral2",
    CORAL3 = "coral3",
    CREAM1 = "cream1",
    CREAM2 = "cream2",
    CREAM3 = "cream3",
    FISH1 = "fish1",
    FISH2 = "fish2",
    FISH3 = "fish3",
    FLIPFLOP1 = "flipflop1",
    FLIPFLOP2 = "flipflop2",
    FLIPFLOP3 = "flipflop3",
    ICECREAM_1  = "icecream_1",
    ICECREAM_2  = "icecream_2",
    ICECREAM_3  = "icecream_3",
    ICECREAM_2_1  = "icecream_2_1",
    ICECREAM_2_2  = "icecream_2_2",
    ICECREAM_2_3  = "icecream_2_3",
    OCTOPUS_1 = "octopus_1",
    OCTOPUS_2 = "octopus_2",
    OCTOPUS_3 = "octopus_3",
    SODA_1 = "soda_1",
    SODA_2 = "soda_2",
    SODA_3 = "soda_3",
    SUITCASE_1 = "suitcase_1",
    SUITCASE_2 = "suitcase_2",
    SUITCASE_3 = "suitcase_3",
    SUITCASE_2_1 = "suitcase_2_1",
    SUITCASE_2_2 = "suitcase_2_2",
    SUITCASE_2_3 = "suitcase_2_3"
}

export interface ShelfItemTypeConfig {
    id: ShelfItemTypeId
    texture: AssetKeys
    scale?: { x: number, y: number }
    anchor?: { x: number, y: number }
    offset?: { x: number, y: number }
    tint?: number
    canMerge: boolean
}

		
export const SHELF_ITEM_TYPES: Record<ShelfItemTypeId, ShelfItemTypeConfig> = {
    [ShelfItemTypeId.BACKPACK1]: {
        id: ShelfItemTypeId.BACKPACK1,
        texture: AssetKeys.ELEMENT_BACKPACK_1_1,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -5 },
        canMerge: true,
    },
    [ShelfItemTypeId.BACKPACK2]: {
        id: ShelfItemTypeId.BACKPACK2,
        texture: AssetKeys.ELEMENT_BACKPACK_1_2,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -5 },
        canMerge: true,
    },
    [ShelfItemTypeId.BACKPACK3]: {
        id: ShelfItemTypeId.BACKPACK3,
        texture: AssetKeys.ELEMENT_BACKPACK_1_3,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -5 },
        canMerge: true,
    },
    [ShelfItemTypeId.CHOCOLATE1]: {
        id: ShelfItemTypeId.CHOCOLATE1, 
        texture: AssetKeys.ELEMENT_CHOCOLATE_1_1,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.CHOCOLATE2]: {
        id: ShelfItemTypeId.CHOCOLATE2, 
        texture: AssetKeys.ELEMENT_CHOCOLATE_1_2,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.CHOCOLATE3]: {
        id: ShelfItemTypeId.CHOCOLATE3, 
        texture: AssetKeys.ELEMENT_CHOCOLATE_1_3,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.COCKTAIL1]: {
        id: ShelfItemTypeId.COCKTAIL1,
        texture: AssetKeys.ELEMENT_COCKTAIL_1_1,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -8 },
        canMerge: true,
    },
    [ShelfItemTypeId.COCKTAIL2]: {
        id: ShelfItemTypeId.COCKTAIL2,
        texture: AssetKeys.ELEMENT_COCKTAIL_1_2,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -8 },
        canMerge: true,
    },
    [ShelfItemTypeId.COCKTAIL3]: {
        id: ShelfItemTypeId.COCKTAIL3,
        texture: AssetKeys.ELEMENT_COCKTAIL_1_3,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -8 },
        canMerge: true,
    },
    [ShelfItemTypeId.COFFE1]: {
        id: ShelfItemTypeId.COFFE1,
        texture: AssetKeys.ELEMENT_COFFEE_1_1,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.COFFE2]: {
        id: ShelfItemTypeId.COFFE2,
        texture: AssetKeys.ELEMENT_COFFEE_1_2,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.COFFE3]: {
        id: ShelfItemTypeId.COFFE3,
        texture: AssetKeys.ELEMENT_COFFEE_1_3,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.CORAL1]: {
        id: ShelfItemTypeId.CORAL1,
        texture: AssetKeys.ELEMENT_CORAL_1_1,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.CORAL2]: {
        id: ShelfItemTypeId.CORAL2,
        texture: AssetKeys.ELEMENT_CORAL_1_2,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.CORAL3]: {
        id: ShelfItemTypeId.CORAL3,
        texture: AssetKeys.ELEMENT_CORAL_1_3,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.CREAM1]: {
        id: ShelfItemTypeId.CREAM1,
        texture: AssetKeys.ELEMENT_CREAM_1_1,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: 0 },
        canMerge: true,
    },
    [ShelfItemTypeId.CREAM2]: {
        id: ShelfItemTypeId.CREAM2,
        texture: AssetKeys.ELEMENT_CREAM_1_2,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: 0 },
        canMerge: true,
    },
    [ShelfItemTypeId.CREAM3]: {
        id: ShelfItemTypeId.CREAM3,
        texture: AssetKeys.ELEMENT_CREAM_1_3,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: 0 },
        canMerge: true,
    },
    [ShelfItemTypeId.FISH1]: {
        id: ShelfItemTypeId.FISH1,
        texture: AssetKeys.ELEMENT_FISH_1_1,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -5 },
        canMerge: true,
    },
    [ShelfItemTypeId.FISH2]: {
        id: ShelfItemTypeId.FISH2,
        texture: AssetKeys.ELEMENT_FISH_1_2,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -5 },
        canMerge: true,
    },
    [ShelfItemTypeId.FISH3]: {
        id: ShelfItemTypeId.FISH3,
        texture: AssetKeys.ELEMENT_FISH_1_3,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -5 },
        canMerge: true,
    },
    [ShelfItemTypeId.FLIPFLOP1]: {
        id: ShelfItemTypeId.FLIPFLOP1,
        texture: AssetKeys.ELEMENT_FLIPFLOP_1_1,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -15 },
        canMerge: true,
    },
    [ShelfItemTypeId.FLIPFLOP2]: {
        id: ShelfItemTypeId.FLIPFLOP2,
        texture: AssetKeys.ELEMENT_FLIPFLOP_1_2,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -15 },
        canMerge: true,
    },
    [ShelfItemTypeId.FLIPFLOP3]: {
        id: ShelfItemTypeId.FLIPFLOP3,
        texture: AssetKeys.ELEMENT_FLIPFLOP_1_3,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -15 },
        canMerge: true,
    },
    [ShelfItemTypeId.ICECREAM_1]: {
        id: ShelfItemTypeId.ICECREAM_1,
        texture: AssetKeys.ELEMENT_ICECREAM_1_1,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.ICECREAM_2]: {
        id: ShelfItemTypeId.ICECREAM_2,
        texture: AssetKeys.ELEMENT_ICECREAM_1_2,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.ICECREAM_3]: {
        id: ShelfItemTypeId.ICECREAM_3,
        texture: AssetKeys.ELEMENT_ICECREAM_1_3,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.ICECREAM_2_1]: {
        id: ShelfItemTypeId.ICECREAM_2_1,
        texture: AssetKeys.ELEMENT_ICECREAM_2_1,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.ICECREAM_2_2]: {
        id: ShelfItemTypeId.ICECREAM_2_2,
        texture: AssetKeys.ELEMENT_ICECREAM_2_2,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.ICECREAM_2_3]: {
        id: ShelfItemTypeId.ICECREAM_2_3,
        texture: AssetKeys.ELEMENT_ICECREAM_2_3,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.OCTOPUS_1]: {
        id: ShelfItemTypeId.OCTOPUS_1,
        texture: AssetKeys.ELEMENT_OCTOPUS_1_1,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -5 },
        canMerge: true,
    },
    [ShelfItemTypeId.OCTOPUS_2]: {
        id: ShelfItemTypeId.OCTOPUS_2,
        texture: AssetKeys.ELEMENT_OCTOPUS_1_2,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -5 },
        canMerge: true,
    },
    [ShelfItemTypeId.OCTOPUS_3]: {
        id: ShelfItemTypeId.OCTOPUS_3,
        texture: AssetKeys.ELEMENT_OCTOPUS_1_3,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -5 },
        canMerge: true,
    },
    [ShelfItemTypeId.SODA_1]: {
        id: ShelfItemTypeId.SODA_1,
        texture: AssetKeys.ELEMENT_SODA_1_1,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.SODA_2]: {
        id: ShelfItemTypeId.SODA_2,
        texture: AssetKeys.ELEMENT_SODA_1_2,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.SODA_3]: {
        id: ShelfItemTypeId.SODA_3,
        texture: AssetKeys.ELEMENT_SODA_1_3,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.SUITCASE_1]: {
        id: ShelfItemTypeId.SUITCASE_1,
        texture: AssetKeys.ELEMENT_SUITCASE_1_1,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.SUITCASE_2]: {
        id: ShelfItemTypeId.SUITCASE_2,
        texture: AssetKeys.ELEMENT_SUITCASE_1_2,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.SUITCASE_3]: {
        id: ShelfItemTypeId.SUITCASE_3,
        texture: AssetKeys.ELEMENT_SUITCASE_1_3,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.SUITCASE_2_1]: {
        id: ShelfItemTypeId.SUITCASE_2_1,
        texture: AssetKeys.ELEMENT_SUITCASE_2_1,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.SUITCASE_2_2]: {
        id: ShelfItemTypeId.SUITCASE_2_2,
        texture: AssetKeys.ELEMENT_SUITCASE_2_2,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
    [ShelfItemTypeId.SUITCASE_2_3]: {
        id: ShelfItemTypeId.SUITCASE_2_3,
        texture: AssetKeys.ELEMENT_SUITCASE_2_3,
        scale: { x: 1, y: 1 },
        offset: { x: 0, y: -10 },
        canMerge: true,
    },
}

export class ShelfItemTypeRegistry {
    static getType(id: ShelfItemTypeId): ShelfItemTypeConfig {
        return SHELF_ITEM_TYPES[id]
    }
    
    static getAllTypes(): ShelfItemTypeConfig[] {
        return Object.values(SHELF_ITEM_TYPES)
    }
    
    static getRandomType(): ShelfItemTypeConfig {
        const types = this.getAllTypes()
        const randomIndex = Math.floor(Math.random() * types.length)
        return types[randomIndex]
    }
    
    static canMerge(typeId: ShelfItemTypeId): boolean {
        return this.getType(typeId).canMerge
    }
    
    static getOffset(typeId: ShelfItemTypeId): { x: number, y: number } {
        const type = this.getType(typeId)
        const offset = type.offset || { x: 0, y: 0 }
        return offset
    }
} 