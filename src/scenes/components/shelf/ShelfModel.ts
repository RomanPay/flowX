import { Model } from '@/engine/Model'
import { ShelfItemTypeId } from './ShelfItemType'
import { ShelfConfiguration, SHELF_CONFIGS, SHELF_LAYOUT } from './ShelfConfigs'
import { inject } from '@/engine/Injection'
import { EventEmitter } from '@/engine'
import Events from '../../../Events'
import { MergeEvents } from '@/components/mechanics/merge/MergeEvents'
import { DragDropEvents } from '@/components/mechanics/dragDrop/DragDropEvents'
import { SHELF_GRID } from './ShelfLayoutConfig'
import { EngineEvents } from '@/engine'
import gsap from 'gsap';

const RANDOM_ITEM_TYPE_IDS = Object.values(ShelfItemTypeId) as ShelfItemTypeId[];

export interface ShelfItem {
    id: string
    typeId: ShelfItemTypeId
    slotIndex: number
}

export interface ShelfCell {
    cellIndex: number
    items: (ShelfItem | null)[]
    isLocked: boolean
    hasKey: boolean
    keyClicked: boolean
    hintEnabled: boolean
    canAcceptItem: (item: ShelfItem, slotIndex: number) => boolean
}

export class ShelfModel extends Model
{
    public readonly TOTAL_CELLS = SHELF_GRID.TOTAL_CELLS;
    public readonly SLOTS_PER_CELL = 3
    
    public cells: ShelfCell[] = []
    public selectedItem: ShelfItem | null = null
    public currentConfiguration: string = 'Custom Layout'
    
    private eventListenersInitialized = false
    private _isTimeOver: boolean = false;
    
    public mergeCount: number = 0
    public readonly MERGE_THRESHOLD = 7
    public readonly TIMEOUT_DURATION = 40

    lastMergedType: ShelfItemTypeId | undefined
    events: EventEmitter
    
    constructor(initialize = true) {
        super()
        this.initializeCells()
        if (initialize)
            this.setupEventListeners()
    }
    
    private setupEventListeners() {
        if (this.eventListenersInitialized) return
        
        const events = inject(EventEmitter)
        events.on(DragDropEvents.DRAG_SUCCESSFUL, (action) => {
            this.handleDragSuccess(action)
        })
        this.events = events;
        this.eventListenersInitialized = true
        
        events.once(EngineEvents.FIRST_CLICK, () => this.onFirstClick() );
    }

    onFirstClick()
    {
        gsap.to(this, {
            duration: this.TIMEOUT_DURATION,
            onComplete: () => this.onTimeOver() 
        })
    }

    onTimeOver()
    {
        this._isTimeOver = true;
        if (this.mergeCount < this.MERGE_THRESHOLD)
        {
            this.emit("cellChanged");
            this.events.emit(EngineEvents.OPEN_STORE_URL);
        }
    }
    
    private handleDragSuccess(action: any) {
        if (action.slot && action.slot.cellIndex !== undefined && action.slot.slotIndex !== undefined) {
            this.checkAndAutoMerge()
        }
    }
    
    private initializeCells()
    {
        for (let i = 0; i < this.TOTAL_CELLS; i++)
        {
            this.cells[i] = {
                cellIndex: i,
                items: [null, null, null],
                isLocked: false,
                hasKey: false,
                keyClicked: false,
                hintEnabled: false,
                canAcceptItem: (item: ShelfItem, slotIndex: number) => {
                    if (!item)
                        console.log('No item', item);
                    return this.cells[i].items[slotIndex] === null
                }
            }
        }
    }
    
    addItem(cellIndex: number, slotIndex: number, typeId: ShelfItemTypeId): ShelfItem | null
    {
        if (!this.isValidPosition(cellIndex, slotIndex)) return null
        
        const cell = this.cells[cellIndex]
        if (cell.items[slotIndex] !== null) return null
        
        const item: ShelfItem = {
            id: `item_${Date.now()}_${Math.random()}`,
            typeId,
            slotIndex
        }
        
        cell.items[slotIndex] = item
        this.emit('cellChanged', cellIndex)
        return item
    }
    
    removeItem(cellIndex: number, slotIndex: number)
    {
        if (!this.isValidPosition(cellIndex, slotIndex)) return null
        
        const cell = this.cells[cellIndex]
        const item = cell.items[slotIndex]
        
        if (item) {
            cell.items[slotIndex] = null
            this.emit('cellChanged', cellIndex)
        }
        
        return item
    }
    
    moveItem(fromCellIndex: number, fromSlotIndex: number, toCellIndex: number, toSlotIndex: number): boolean {
        const item = this.removeItem(fromCellIndex, fromSlotIndex)
        if (!item) return false
        
        if (!this.isValidPosition(toCellIndex, toSlotIndex)) {
            this.cells[fromCellIndex].items[fromSlotIndex] = item
            return false
        }
        
        const targetCell = this.cells[toCellIndex]
        if (targetCell.items[toSlotIndex] !== null) {
            this.cells[fromCellIndex].items[fromSlotIndex] = item
            return false
        }
        
        item.slotIndex = toSlotIndex
        targetCell.items[toSlotIndex] = item
        
        this.emit('cellChanged', fromCellIndex)
        this.emit('cellChanged', toCellIndex)
        
        return true
    }
    
    canMergeCell(cellIndex: number): boolean {
        if (!this.isValidCellIndex(cellIndex)) return false
        
        const cell = this.cells[cellIndex]
        const items = cell.items.filter(item => item !== null) as ShelfItem[]
        
        if (items.length !== 3) return false
        
        const firstType = items[0].typeId
        return items.every(item => item.typeId === firstType)
    }
    
    mergeCell(cellIndex: number): boolean
    {
        if (!this.canMergeCell(cellIndex)) return false
        
        const cell = this.cells[cellIndex]
        const mergedType = cell.items.find(item => item !== null)?.typeId
        
        const globalEvents = inject(EventEmitter)
        globalEvents.emit(MergeEvents.MERGE_STARTED, cellIndex, mergedType)
        
        this.lastMergedType = mergedType;
        
        cell.items = [null, null, null]

        this.mergeCount++
        
        globalEvents.emit(MergeEvents.MERGE_SUCCESSFUL, cellIndex, mergedType, this.mergeCount)
        this.emit('cellChanged', cellIndex)
        
        if (this.mergeCount >= this.MERGE_THRESHOLD) {
            globalEvents.emit(EngineEvents.OPEN_STORE_URL)

            // this.onMergeThresholdReached(cellIndex)
        }
        
        return true
    }
    
    private isValidCellIndex(cellIndex: number): boolean {
        return cellIndex >= 0 && cellIndex < this.TOTAL_CELLS
    }
    
    private isValidSlotIndex(slotIndex: number): boolean {
        return slotIndex >= 0 && slotIndex < this.SLOTS_PER_CELL
    }
    
    private isValidPosition(cellIndex: number, slotIndex: number): boolean {
        return this.isValidCellIndex(cellIndex) && this.isValidSlotIndex(slotIndex)
    }
    
    getItem(cellIndex: number, slotIndex: number): ShelfItem | null {
        if (!this.isValidPosition(cellIndex, slotIndex)) return null
        return this.cells[cellIndex].items[slotIndex]
    }
    
    reset() {
        this.initializeCells()
        this.selectedItem = null
        this.mergeCount = 0
        this.emit('shelfReset')
    }
    
    loadConfiguration(config: ShelfConfiguration)
    {
        this.clearAll();
        this.currentConfiguration = config.name;

        // const emptySlot = { cell: 58, slot: 1 };
        const slotWithItem = [
            { cell: 60, slot: 2, item: ShelfItemTypeId.ICECREAM_2_1 },
            { cell: 71, slot: 0, item: ShelfItemTypeId.ICECREAM_2_1 },
            { cell: 71, slot: 2, item: ShelfItemTypeId.ICECREAM_2_1 },
            { cell: 71, slot: 1, item: null },
            { cell: 70, slot: 0, item: ShelfItemTypeId.CORAL2 },
            { cell: 83, slot: 0, item: ShelfItemTypeId.CORAL2 },
            { cell: 83, slot: 1, item: ShelfItemTypeId.CORAL2 },
            { cell: 83, slot: 2, item: null },
            { cell: 93, slot: 0, item: ShelfItemTypeId.CORAL3 },
            { cell: 93, slot: 1, item: ShelfItemTypeId.BACKPACK2 },
            { cell: 93, slot: 2, item: ShelfItemTypeId.BACKPACK2 },
            { cell: 66, slot: 2, item: ShelfItemTypeId.BACKPACK2 },
        ];

        for (let i = 0; i < this.TOTAL_CELLS; i++)
        {            
            const slots = new Array(3).fill(0);
            for (let j = 0; j < this.SLOTS_PER_CELL; j++)
            {
                // if (i === emptySlot.cell && j === emptySlot.slot ) continue;

                let randomItem = RANDOM_ITEM_TYPE_IDS[Math.floor(Math.random() * RANDOM_ITEM_TYPE_IDS.length)];
   
                if (slotWithItem.find(item => item.cell === i && item.slot === j))
                {
                    randomItem = slotWithItem.find(item => item.cell === i && item.slot === j)!.item;
                    if (randomItem === null) continue;
                }

                else if (Math.random() < 0.1 && slots.find(ch => ch === null) === undefined)
                {
                    slots[j] = null;
                    continue;
                }

                else if (slots[0] === randomItem && slots[1] === randomItem)
                    continue;

                slots[j] = randomItem;
                this.addItem(i, j, randomItem);
            }
        }
        
        this.emit('configurationLoaded', config.name)
        
        const globalEvents = inject(EventEmitter)
        globalEvents.emit(Events.SHELF_ITEMS_UPDATED)
    }
    
    loadPresetConfiguration(configKey: keyof typeof SHELF_CONFIGS) {
        const config = SHELF_CONFIGS[configKey]
        this.loadConfiguration(config)
    }
    
    clearAll() {
        this.cells.forEach(cell => {
            cell.items = [null, null, null]
            cell.isLocked = false
            cell.hasKey = false
            cell.keyClicked = false
            cell.hintEnabled = false
        })
        this.emit('shelfCleared')
        this.emitAllCellsChanged()
    }
    
    private emitAllCellsChanged() {
        for (let i = 0; i < this.TOTAL_CELLS; i++) {
            this.emit('cellChanged', i)
        }
    }

    public canDragItems(fromGsap = false): boolean {
        if (fromGsap) 
            console.log("canDragItems check:", this.mergeCount, this._isTimeOver);
        return this.mergeCount < this.MERGE_THRESHOLD && !this._isTimeOver;
    }

    checkAndAutoMerge(): number {
        let mergedCells = 0
        
        for (let cellIndex = 0; cellIndex < this.TOTAL_CELLS; cellIndex++) {
            if (this.canMergeCell(cellIndex)) {
                if (this.mergeCell(cellIndex)) {
                    mergedCells++
                }
            }
        }
        
        return mergedCells
    }

    isCellLocked(cellIndex: number): boolean {
        if (!this.isValidCellIndex(cellIndex)) return false
        return this.cells[cellIndex].isLocked
    }
} 
