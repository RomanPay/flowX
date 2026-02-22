import { ShelfItemTypeId } from './ShelfItemType'

export const SHELF_LAYOUT = {
    AREA_WIDTH: 3700, 
    AREA_HEIGHT: 3430,
    COLS: 11,
    ROWS: 15,
    SCALE: 0.95,
    ANIMATION: {
        SHOW_DURATION: 0.3,
        SCALE_UP_DURATION: 0.4,
        SCALE_UP_EASE: "back.out(1.7)",

        HIDE_DURATION: 0.3,
        SCALE_DOWN_DURATION: 0.2,
        SCALE_DOWN_EASE: "power2.in"
    }
}

export interface ShelfCellConfiguration {
    cellIndex: number
    items: Array<ShelfItemTypeId | null>
    isLocked?: boolean
    hintEnabled?: boolean // Новый флаг для контроля системы подсказок
}

export interface ShelfConfiguration {
    name: string
    description: string
    cells: ShelfCellConfiguration[]
}

export const SHELF_CONFIGS = {
    CUSTOM_LAYOUT: {
        name: "Custom Layout",
        description: "Custom",
        cells: [ ]
    } as ShelfConfiguration
}

export class ShelfConfigRegistry {
    static getDefaultConfig(): ShelfConfiguration {
        return SHELF_CONFIGS.CUSTOM_LAYOUT
    }
    
    static getConfigByName(name: string): ShelfConfiguration | null {
        return name === 'Custom Layout' ? SHELF_CONFIGS.CUSTOM_LAYOUT : null
    }
} 