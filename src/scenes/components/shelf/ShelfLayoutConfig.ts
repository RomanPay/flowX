
export interface CellOffset {
    x: number
    y: number
}

export const SHELF_GRID = {
    COLUMNS: 11,
    ROWS: 15,
    TOTAL_CELLS: 165
}

export const ROW_OFFSETS: CellOffset[] = [
    { x: 0, y: -15 },
    { x: 0, y: -5 },
    { x: 0, y: 0 },
    { x: 0, y: -10 }
]

export const COLUMN_OFFSETS: CellOffset[] = [
    { x: 0, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: 0 }
]

export class ShelfLayoutConfig {
    static getCellOffset(cellIndex: number): CellOffset {
        const row = Math.floor(cellIndex / SHELF_GRID.COLUMNS)
        const column = cellIndex % SHELF_GRID.COLUMNS
        
        const rowOffset = ROW_OFFSETS[row] || { x: 0, y: 0 }
        const columnOffset = COLUMN_OFFSETS[column] || { x: 0, y: 0 }
        
        return {
            x: rowOffset.x + columnOffset.x,
            y: rowOffset.y + columnOffset.y
        }
    }
    
    static getRowOffset(row: number): CellOffset {
        return ROW_OFFSETS[row] || { x: 0, y: 0 }
    }
    
    static getColumnOffset(column: number): CellOffset {
        return COLUMN_OFFSETS[column] || { x: 0, y: 0 }
    }
    
    static getCellPosition(cellIndex: number): { row: number, column: number, isTopRow: boolean, isBottomRow: boolean, isLeftColumn: boolean, isRightColumn: boolean } {
        const row = Math.floor(cellIndex / SHELF_GRID.COLUMNS)
        const column = cellIndex % SHELF_GRID.COLUMNS
        
        return {
            row,
            column,
            isTopRow: row === 0,
            isBottomRow: row === SHELF_GRID.ROWS - 1,
            isLeftColumn: column === 0,
            isRightColumn: column === SHELF_GRID.COLUMNS - 1
        }
    }
} 