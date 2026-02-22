import { Container, jsx, Sprite } from '@/engine/jsx'
import { AssetKeys } from '@/assets/AssetKeys'
import { EventEmitter, inject } from '@/engine'
import Events from '@/Events'
import gsap from 'gsap'
import { ShelfModel, ShelfItem, ShelfCell } from '@/scenes/components/shelf/ShelfModel'
import { SHELF_LAYOUT } from '@/scenes/components/shelf/ShelfConfigs'
import { Texture } from 'pixi.js'
import { GlowFilter } from 'pixi-filters'
import { MergeEvents } from '@/components/mechanics/merge/MergeEvents'
import { ShelfLayoutConfig } from '@/scenes/components/shelf/ShelfLayoutConfig'
import { c } from 'vite/dist/node/moduleRunnerTransport.d-DJ_mE5sf'

interface HintTarget {
    sourceItem: ShelfItem // предмет который нужно перетащить
    sourceCell: ShelfCell // ячейка источника
    targetCell: ShelfCell // ячейка назначения
    itemType: string // тип предмета
    sourceSlotIndex: number // индекс слота источника
    targetSlotIndex: number // индекс слота назначения
}

export class DragDropHint {
    private eventBus: EventEmitter
    private shelfModel: ShelfModel
    private container: Container
    private handSprite: Sprite
    private itemCopySprite: Sprite
    private glowFilter: GlowFilter
    
    // private _currentHint: HintTarget | null = null
    private isActive = false
    private isAnimating = false
    private hintTimer: gsap.core.Tween | null = null
    private timeline: GSAPTimeline | null = null
    
    private readonly HINT_DELAY = 1800;
    private readonly FIRST_HINT_DELAY = 500;
    private isTapHinting = false
    private isFirstHint = true
    
    // Оверлейные предметы для подсветки
    private overlayItems: Map<string, Sprite> = new Map()
    private overlayContainer: Container
    private isFirstMerge = true
    // private currentHintTarget: HintTarget | null = null
    
    // Отслеживание перетаскиваемого предмета
    private draggedItemPosition: { cellIndex: number, slotIndex: number } | null = null

    constructor() {
        this.eventBus = inject(EventEmitter)
        this.shelfModel = inject(ShelfModel)
        
        // Создаем glow фильтр как в системе drag and drop
        this.glowFilter = new GlowFilter({
            color: 0xf1e791,
            innerStrength: 0,
            outerStrength: 5,
            distance: 10,
        })
        
        // Создаем контейнер для оверлейных предметов
        this.overlayContainer = (
            <Container 
                label="OverlayItemsContainer"
                visible={false}
                zIndex={9999}
            />
        ) as Container

        this.container = (
            <Container 
                label="DragDropHintContainer"
                visible={false}
                zIndex={10000}
            >
                <Sprite 
                    ref={(sprite: Sprite) => this.itemCopySprite = sprite}
                    anchor={{ x: 0.5, y: 0.5 }}
                    visible={false}
                    filters={[this.glowFilter]}
                />
                <Sprite 
                    ref={(sprite: Sprite) => this.handSprite = sprite}
                    asset={AssetKeys.UI_HAND}
                    anchor={{ x: 0.5, y: 0.05 }}
                    scale={{ x: 1, y: 1 }}
                    angle={-35}
                    visible={false}
                />
            </Container>
        ) as Container

        this.setupEventListeners()
    }

    public getContainer(): Container {
        return this.container
    }

    public getOverlayContainer(): Container {
        return this.overlayContainer
    }

    private setupEventListeners() {
        this.eventBus.on(Events.START_DRAGDROP_HINT, this.startHintSystem)
        this.eventBus.on(Events.STOP_DRAGDROP_HINT, this.stopHintSystem)
        this.eventBus.on(Events.PLAYER_STARTED_DRAGGING, this.onPlayerStartedDragging)
        this.eventBus.on(Events.PLAYER_STOPPED_DRAGGING, this.onPlayerStoppedDragging)
        this.eventBus.on(Events.SHELF_UI_OPENED, this.onShelfOpened)
        this.eventBus.on(MergeEvents.MERGE_SUCCESSFUL, this.onFirstMerge)
        // Слушаем события drag and drop через shelfModel
        this.shelfModel.on('dragStarted', this.onItemPickedUp)
        this.shelfModel.on('dragCancelled', this.onItemDropped)
        this.shelfModel.on('dragDropped', this.onItemDropped)
        
        // Слушаем изменения в модели шкафа
        this.shelfModel.on('cellChanged', this.onShelfChanged)
    }

    private startHintSystem = () => {
        this.isActive = true
        this.isFirstHint = true
        this.scheduleNextHint()
        
        // Показываем оверлейные предметы сразу при старте системы подсказок
        if (this.isFirstMerge) {
            // Небольшая задержка чтобы система успела инициализироваться
            gsap.delayedCall(0.1, () => {
                this.createOverlayItemsForCurrentHint()
            })
        }
    }

    private stopHintSystem = () => {
        this.isActive = false
        this.clearHintTimer()
        if (!this.isTapHinting) {
            this.hideCurrentHint()
        }
    }

    private onPlayerStartedDragging = () => {
        this.clearHintTimer()
        
        if (!this.isTapHinting) {
            this.hideCurrentHint()
        }
    }

    private onPlayerStoppedDragging = () => {
        if (this.isActive) {
            this.scheduleNextHint()
        }
    }

    private scheduleNextHint() {
        this.clearHintTimer()
        
        if (!this.isActive) return

        const delay = this.isFirstHint ? this.FIRST_HINT_DELAY : this.HINT_DELAY
        this.isFirstHint = false

        this.hintTimer = gsap.delayedCall(delay / 1000, () => {
            this.eventBus.emit(Events.CHECK_CELLS_FOR_DRAGDROP);
            setTimeout(() => {
                this.findAndShowHint()
            }, 50);
        })
    }

    private clearHintTimer() {
        if (this.hintTimer) {
            this.hintTimer.kill()
            this.hintTimer = null
        }
    }

    public findAndShowHint()
    {
        const hintTarget = this.findHintTarget()
        if (hintTarget)
            this.showHint(hintTarget)
        else
            console.log('[DragDropHint] No available moves found')
    }

    private findHintTarget(): HintTarget | null
    {
        const itemsByType = new Map<string, Array<{ item: ShelfItem, cellIndex: number, slotIndex: number, isLocked: boolean, hintEnabled: boolean }>>()
        
        this.shelfModel.cells.forEach((cell: ShelfCell, cellIndex: number) => {
            cell.items.forEach((item, slotIndex) => {
                if (item !== null) {
                    if (!itemsByType.has(item.typeId)) {
                        itemsByType.set(item.typeId, [])
                    }
                    itemsByType.get(item.typeId)!.push({ 
                        item, 
                        cellIndex, 
                        slotIndex, 
                        isLocked: cell.isLocked,
                        hintEnabled: cell.hintEnabled
                    })
                }
            })
        })

        // Собираем все возможные ходы с их приоритетами
        const allHints: Array<{ hint: HintTarget, priority: number }> = []

        // Сначала ищем сценарии для объединения предметов
        for (const [typeId, items] of itemsByType)
        {
            if (items.length >= 3) {
                
                const hint1 = this.findHintScenario1(typeId, items)
                if (hint1) allHints.push({ hint: hint1, priority: 1 })
                
                const hint2 = this.findHintScenario2(typeId, items)
                if (hint2) allHints.push({ hint: hint2, priority: 2 }) // Понижен приоритет
                
                const hint3 = this.findHintScenario3(typeId, items)
                if (hint3) allHints.push({ hint: hint3, priority: 3 }) // Понижен приоритет
            }
        }

        const hint4 = this.findHintScenario4()
        if (hint4) allHints.push({ hint: hint4, priority: 2 })

        // Новый сценарий: убрать лишний предмет из ячейки с 2+1
        const hint5 = this.findHintScenario5()
        if (hint5) allHints.push({ hint: hint5, priority: 2 }) // Высший приоритет

        // Fallback сценарии - ищем любые доступные ходы
        const fallbackHint1 = this.findFallbackScenario1()
        if (fallbackHint1) allHints.push({ hint: fallbackHint1, priority: 3 })

        const fallbackHint2 = this.findFallbackScenario2()
        if (fallbackHint2) allHints.push({ hint: fallbackHint2, priority: 4 })

        const fallbackHint3 = this.findFallbackScenario3()
        if (fallbackHint3) allHints.push({ hint: fallbackHint3, priority: 5 })

        // Последний fallback - ищем любой возможный ход, даже если он не оптимален
        const emergencyHint = this.findEmergencyHint()
        if (emergencyHint) allHints.push({ hint: emergencyHint, priority: 6 })

        // Выбираем лучший ход на основе приоритета и позиции
        if (allHints.length > 0) {
            // Сортируем по приоритету (меньше = лучше)
            allHints.sort((a, b) => {
                if (a.priority !== b.priority) {
                    return a.priority - b.priority
                }
                
                // Если приоритеты равны, предпочитаем ходы в конец (для объединения)
                const aTargetIndex = this.shelfModel.cells.indexOf(a.hint.targetCell)
                const bTargetIndex = this.shelfModel.cells.indexOf(b.hint.targetCell)
                
                // Для ходов с приоритетом 1-2 (объединение и оптимизация) предпочитаем конец
                if (a.priority <= 2 && b.priority <= 2) {
                    return bTargetIndex - aTargetIndex // Больший индекс = ближе к концу
                }
                
                // Для остальных ходов предпочитаем начало
                return aTargetIndex - bTargetIndex
            })
            
            return allHints[0].hint
        }

        return null
    }

    // Fallback сценарий 1: Переместить предмет из заполненной ячейки в ячейку с тем же типом
    private findFallbackScenario1(): HintTarget | null {
        const allHints: HintTarget[] = []
        
        // Ищем все возможные ходы
        for (let cellIndex = 0; cellIndex < this.shelfModel.cells.length; cellIndex++) {
            const cell = this.shelfModel.cells[cellIndex]
            
            if (!cell.hintEnabled) continue
            
            const items = cell.items.filter(item => item !== null) as ShelfItem[]
            
            // Ищем заполненную ячейку (3 предмета)
            if (items.length === 3) {
                for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
                    const item = items[itemIndex]
                    const slotIndex = cell.items.indexOf(item)
                    
                    // Ищем все ячейки с тем же типом предмета
                    for (let targetCellIndex = 0; targetCellIndex < this.shelfModel.cells.length; targetCellIndex++) {
                        if (targetCellIndex === cellIndex) continue
                        
                        const targetCell = this.shelfModel.cells[targetCellIndex]
                        if (!targetCell.hintEnabled) continue
                        
                        const targetItems = targetCell.items.filter(i => i !== null) as ShelfItem[]
                        const hasSameType = targetItems.some(i => i.typeId === item.typeId)
                        const freeSlotIndex = targetCell.items.findIndex(i => i === null)
                        
                        if (hasSameType && freeSlotIndex !== -1) {
                            allHints.push({
                                sourceItem: item,
                                sourceCell: cell,
                                targetCell: targetCell,
                                itemType: item.typeId,
                                sourceSlotIndex: slotIndex,
                                targetSlotIndex: freeSlotIndex
                            })
                        }
                    }
                }
            }
        }
        
        // Выбираем лучший ход - предпочитаем конец для объединения
        if (allHints.length > 0) {
            allHints.sort((a, b) => {
                const aTargetIndex = this.shelfModel.cells.indexOf(a.targetCell)
                const bTargetIndex = this.shelfModel.cells.indexOf(b.targetCell)
                return bTargetIndex - aTargetIndex // Больший индекс = ближе к концу
            })
            return allHints[0]
        }
        
        return null
    }

    // Fallback сценарий 2: Переместить предмет в ячейку с тем же типом или пустую ячейку
    private findFallbackScenario2(): HintTarget | null {
        const allHints: HintTarget[] = []
        
        // Ищем все возможные ходы
        for (let cellIndex = 0; cellIndex < this.shelfModel.cells.length; cellIndex++) {
            const cell = this.shelfModel.cells[cellIndex]
            
            if (!cell.hintEnabled) continue
            
            const items = cell.items.filter(item => item !== null) as ShelfItem[]
            
            // Ищем ячейку с 2-3 предметами
            if (items.length >= 2) {
                for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
                    const item = items[itemIndex]
                    const slotIndex = cell.items.indexOf(item)
                    
                    // Ищем все ячейки с тем же типом предмета
                    for (let targetCellIndex = 0; targetCellIndex < this.shelfModel.cells.length; targetCellIndex++) {
                        if (targetCellIndex === cellIndex) continue
                        
                        const targetCell = this.shelfModel.cells[targetCellIndex]
                        if (!targetCell.hintEnabled) continue
                        
                        const targetItems = targetCell.items.filter(i => i !== null) as ShelfItem[]
                        const hasSameType = targetItems.some(i => i.typeId === item.typeId)
                        const freeSlotIndex = targetCell.items.findIndex(i => i === null)
                        
                        if (hasSameType && freeSlotIndex !== -1) {
                            allHints.push({
                                sourceItem: item,
                                sourceCell: cell,
                                targetCell: targetCell,
                                itemType: item.typeId,
                                sourceSlotIndex: slotIndex,
                                targetSlotIndex: freeSlotIndex
                            })
                        }
                    }
                    
                    // Ищем все пустые ячейки
                    for (let targetCellIndex = 0; targetCellIndex < this.shelfModel.cells.length; targetCellIndex++) {
                        if (targetCellIndex === cellIndex) continue
                        
                        const targetCell = this.shelfModel.cells[targetCellIndex]
                        if (!targetCell.hintEnabled) continue
                        
                        const targetItems = targetCell.items.filter(i => i !== null) as ShelfItem[]
                        
                        if (targetItems.length === 0) {
                            allHints.push({
                                sourceItem: item,
                                sourceCell: cell,
                                targetCell: targetCell,
                                itemType: item.typeId,
                                sourceSlotIndex: slotIndex,
                                targetSlotIndex: 0
                            })
                        }
                    }
                }
            }
        }
        
        // Выбираем лучший ход - предпочитаем ячейки с тем же типом, затем конец
        if (allHints.length > 0) {
            allHints.sort((a, b) => {
                const aTargetIndex = this.shelfModel.cells.indexOf(a.targetCell)
                const bTargetIndex = this.shelfModel.cells.indexOf(b.targetCell)
                
                // Сначала предпочитаем ячейки с тем же типом (они уже отсортированы первыми)
                const aHasSameType = this.shelfModel.cells[aTargetIndex].items.some(i => i?.typeId === a.itemType)
                const bHasSameType = this.shelfModel.cells[bTargetIndex].items.some(i => i?.typeId === b.itemType)
                
                if (aHasSameType && !bHasSameType) return -1
                if (!aHasSameType && bHasSameType) return 1
                
                // Если оба имеют или не имеют тот же тип, предпочитаем конец
                return bTargetIndex - aTargetIndex
            })
            return allHints[0]
        }
        
        return null
    }

    // Fallback сценарий 3: Переместить любой предмет в любую доступную ячейку
    private findFallbackScenario3(): HintTarget | null {
        // Сначала ищем с начала, затем с конца для лучшего покрытия
        const searchOrders = [
            // Обычный порядок (с начала)
            Array.from({ length: this.shelfModel.cells.length }, (_, i) => i),
            // Обратный порядок (с конца)
            Array.from({ length: this.shelfModel.cells.length }, (_, i) => this.shelfModel.cells.length - 1 - i)
        ]

        for (const searchOrder of searchOrders) {
            for (const cellIndex of searchOrder) {
                const cell = this.shelfModel.cells[cellIndex]
                
                if (!cell.hintEnabled) continue
                
                const items = cell.items.filter(item => item !== null) as ShelfItem[]
                
                if (items.length > 0) {
                    const item = items[0]
                    const slotIndex = cell.items.indexOf(item)
                    
                    // Ищем любую ячейку с свободным местом
                    for (const targetSearchOrder of searchOrders) {
                        for (const targetCellIndex of targetSearchOrder) {
                            if (targetCellIndex === cellIndex) continue
                            
                            const targetCell = this.shelfModel.cells[targetCellIndex]
                            if (!targetCell.hintEnabled) continue
                            
                            const freeSlotIndex = targetCell.items.findIndex(i => i === null)
                            
                            if (freeSlotIndex !== -1) {
                                return {
                                    sourceItem: item,
                                    sourceCell: cell,
                                    targetCell: targetCell,
                                    itemType: item.typeId,
                                    sourceSlotIndex: slotIndex,
                                    targetSlotIndex: freeSlotIndex
                                }
                            }
                        }
                    }
                }
            }
        }
        
        return null
    }

    private findHintScenario4(): HintTarget | null {
        // Сначала ищем с начала, затем с конца для лучшего покрытия
        const searchOrders = [
            // Обычный порядок (с начала)
            Array.from({ length: this.shelfModel.cells.length }, (_, i) => i),
            // Обратный порядок (с конца)
            Array.from({ length: this.shelfModel.cells.length }, (_, i) => this.shelfModel.cells.length - 1 - i)
        ]

        for (const searchOrder of searchOrders) {
            for (const cellIndex of searchOrder) {
                const cell = this.shelfModel.cells[cellIndex]
                
                if (!cell.hintEnabled) continue
                
                const items = cell.items.filter(item => item !== null) as ShelfItem[]
                
                if (items.length === 3) {
                    const itemTypes = new Map<string, ShelfItem[]>()
                    items.forEach(item => {
                        if (!itemTypes.has(item.typeId)) {
                            itemTypes.set(item.typeId, [])
                        }
                        itemTypes.get(item.typeId)!.push(item)
                    })
                    
                    let dominantType: string | null = null
                    let minorityItem: ShelfItem | null = null
                    
                    for (const [typeId, typeItems] of itemTypes) {
                        if (typeItems.length === 2) {
                            dominantType = typeId
                        } else if (typeItems.length === 1) {
                            minorityItem = typeItems[0]
                        }
                    }
                    
                    if (dominantType && minorityItem) {
                        
                        const targetCell = this.findPlaceForItem(minorityItem, cellIndex)
                        
                        if (targetCell) {
                            const minoritySlotIndex = cell.items.indexOf(minorityItem)
                            
                            return {
                                sourceItem: minorityItem,
                                sourceCell: cell,
                                targetCell: targetCell.cell,
                                itemType: minorityItem.typeId,
                                sourceSlotIndex: minoritySlotIndex,
                                targetSlotIndex: targetCell.slotIndex
                            }
                        }
                    }
                }
            }
        }
        
        return null
    }

    private findPlaceForItem(item: ShelfItem, excludeCellIndex: number): { cell: ShelfCell, slotIndex: number } | null {
        // Сначала ищем с начала, затем с конца для лучшего покрытия
        const searchOrders = [
            // Обычный порядок (с начала)
            Array.from({ length: this.shelfModel.cells.length }, (_, i) => i),
            // Обратный порядок (с конца)
            Array.from({ length: this.shelfModel.cells.length }, (_, i) => this.shelfModel.cells.length - 1 - i)
        ]

        // Сначала ищем ячейки с тем же типом предмета
        for (const searchOrder of searchOrders) {
            for (const cellIndex of searchOrder) {
                if (cellIndex === excludeCellIndex) continue
                
                const cell = this.shelfModel.cells[cellIndex]
                if (!cell.hintEnabled) continue
                
                const items = cell.items.filter(i => i !== null) as ShelfItem[]
                const hasSameType = items.some(i => i.typeId === item.typeId)
                const freeSlotIndex = cell.items.findIndex(i => i === null)
                
                if (hasSameType && freeSlotIndex !== -1) {
                    return { cell, slotIndex: freeSlotIndex }
                }
            }
        }
        
        // Затем ищем любые ячейки с свободным местом
        for (const searchOrder of searchOrders) {
            for (const cellIndex of searchOrder) {
                if (cellIndex === excludeCellIndex) continue
                
                const cell = this.shelfModel.cells[cellIndex]
                if (!cell.hintEnabled) continue
                
                const freeSlotIndex = cell.items.findIndex(i => i === null)
                
                if (freeSlotIndex !== -1) {
                    return { cell, slotIndex: freeSlotIndex }
                }
            }
        }
        
        return null
    }

    private findHintScenario1(typeId: string, items: Array<{ item: ShelfItem, cellIndex: number, slotIndex: number, isLocked: boolean, hintEnabled: boolean }>): HintTarget | null
    {
        const cellsWithItems = new Map<number, Array<{ item: ShelfItem, slotIndex: number, isLocked: boolean, hintEnabled: boolean }>>()
        
        items.forEach(({ item, cellIndex, slotIndex, isLocked, hintEnabled }) => {
            if (!cellsWithItems.has(cellIndex)) {
                cellsWithItems.set(cellIndex, [])
            }
            cellsWithItems.get(cellIndex)!.push({ item, slotIndex, isLocked, hintEnabled })
        });

        const allHints: HintTarget[] = []

        for (const [cellIndex, cellItems] of cellsWithItems)
        {
            if (cellItems.length === 2)
            {
                const cell = this.shelfModel.cells[cellIndex];
                
                if (!cell.hintEnabled) continue
                
                const freeSlotIndex = cell.items.findIndex((item: ShelfItem | null) => item === null)
                
                if (freeSlotIndex !== -1) {
                    const sourceItems = items.filter(({ cellIndex: otherCellIndex, hintEnabled }) => 
                        otherCellIndex !== cellIndex && hintEnabled
                    )
                    
                    for (const sourceItem of sourceItems) {
                        allHints.push({
                            sourceItem: sourceItem.item,
                            sourceCell: this.shelfModel.cells[sourceItem.cellIndex],
                            targetCell: cell,
                            itemType: typeId,
                            sourceSlotIndex: sourceItem.slotIndex,
                            targetSlotIndex: freeSlotIndex
                        })
                    }
                }
            }
        }
        
        // Выбираем лучший ход - предпочитаем конец для объединения
        if (allHints.length > 0) {
            allHints.sort((a, b) => {
                const aTargetIndex = this.shelfModel.cells.indexOf(a.targetCell)
                const bTargetIndex = this.shelfModel.cells.indexOf(b.targetCell)
                return bTargetIndex - aTargetIndex // Больший индекс = ближе к концу
            })
            return allHints[0]
        }
        
        return null
    }

    private findHintScenario2(typeId: string, items: Array<{ item: ShelfItem, cellIndex: number, slotIndex: number, isLocked: boolean, hintEnabled: boolean }>): HintTarget | null {
        const cellsWithItems = new Map<number, Array<{ item: ShelfItem, slotIndex: number, isLocked: boolean, hintEnabled: boolean }>>()
        
        items.forEach(({ item, cellIndex, slotIndex, isLocked, hintEnabled }) => {
            if (!cellsWithItems.has(cellIndex)) {
                cellsWithItems.set(cellIndex, [])
            }
            cellsWithItems.get(cellIndex)!.push({ item, slotIndex, isLocked, hintEnabled })
        })

        for (const [cellIndex, cellItems] of cellsWithItems) {
            if (cellItems.length === 1) {
                const cell = this.shelfModel.cells[cellIndex]
                
                if (!cell.hintEnabled) continue
                
                const freeSlots = cell.items.map((item, index) => item === null ? index : -1).filter(index => index !== -1)
                
                if (freeSlots.length >= 2) {
                    const availableItems = items.filter(({ cellIndex: otherCellIndex, hintEnabled }) => 
                        otherCellIndex !== cellIndex && hintEnabled
                    )
                    
                    if (availableItems.length >= 2) {
                        const sourceItem = availableItems[0]
                        return {
                            sourceItem: sourceItem.item,
                            sourceCell: this.shelfModel.cells[sourceItem.cellIndex],
                            targetCell: cell,
                            itemType: typeId,
                            sourceSlotIndex: sourceItem.slotIndex,
                            targetSlotIndex: freeSlots[0]
                        }
                    }
                }
            }
        }
        
        return null
    }

    private findHintScenario3(typeId: string, items: Array<{ item: ShelfItem, cellIndex: number, slotIndex: number, isLocked: boolean, hintEnabled: boolean }>): HintTarget | null {
        for (let cellIndex = 0; cellIndex < this.shelfModel.cells.length; cellIndex++) {
            const cell = this.shelfModel.cells[cellIndex]
            
            if (!cell.hintEnabled) continue
            
            const isEmpty = cell.items.every(item => item === null)
            
            if (isEmpty) {
                const availableItems = items.filter(({ hintEnabled }) => hintEnabled)
                
                if (availableItems.length >= 3) {
                    const sourceItem = availableItems[0]
                    return {
                        sourceItem: sourceItem.item,
                        sourceCell: this.shelfModel.cells[sourceItem.cellIndex],
                        targetCell: cell,
                        itemType: typeId,
                        sourceSlotIndex: sourceItem.slotIndex,
                        targetSlotIndex: 0
                    }
                }
            }
        }
        
        return null
    }

    // Сценарий 5: Убрать лишний предмет из ячейки с 2+1 для освобождения места
    private findHintScenario5(): HintTarget | null {
        const allHints: HintTarget[] = []
        
        // Ищем все ячейки с 3 предметами
        for (let cellIndex = 0; cellIndex < this.shelfModel.cells.length; cellIndex++) {
            const cell = this.shelfModel.cells[cellIndex]
            
            if (!cell.hintEnabled) continue
            
            const items = cell.items.filter(item => item !== null) as ShelfItem[]
            
            if (items.length === 3) {
                // Группируем предметы по типам
                const itemsByType = new Map<string, ShelfItem[]>()
                items.forEach(item => {
                    if (!itemsByType.has(item.typeId)) {
                        itemsByType.set(item.typeId, [])
                    }
                    itemsByType.get(item.typeId)!.push(item)
                })
                
                // Ищем ситуацию 2+1 (два предмета одного типа + один другого)
                for (const [typeId, typeItems] of itemsByType) {
                    if (typeItems.length === 2) {
                        // Нашли доминирующий тип, ищем minority item
                        for (const [otherTypeId, otherTypeItems] of itemsByType) {
                            if (otherTypeId !== typeId && otherTypeItems.length === 1) {
                                const minorityItem = otherTypeItems[0]
                                const minoritySlotIndex = cell.items.indexOf(minorityItem)
                                
                                // Ищем место для minority item
                                const targetPlace = this.findPlaceForItem(minorityItem, cellIndex)
                                
                                if (targetPlace) {
                                    allHints.push({
                                        sourceItem: minorityItem,
                                        sourceCell: cell,
                                        targetCell: targetPlace.cell,
                                        itemType: minorityItem.typeId,
                                        sourceSlotIndex: minoritySlotIndex,
                                        targetSlotIndex: targetPlace.slotIndex
                                    })
                                }
                            }
                        }
                    }
                }
            }
        }
        
        // Выбираем лучший ход - предпочитаем конец для объединения
        if (allHints.length > 0) {
            allHints.sort((a, b) => {
                const aTargetIndex = this.shelfModel.cells.indexOf(a.targetCell)
                const bTargetIndex = this.shelfModel.cells.indexOf(b.targetCell)
                return bTargetIndex - aTargetIndex // Больший индекс = ближе к концу
            })
            return allHints[0]
        }
        
        return null
    }

    private showHint(hintTarget: HintTarget)
    {
        if (this.isAnimating) return

        this.isAnimating = true

        // НЕ пересоздаем оверлейные предметы при каждом хинте
        // Они должны оставаться видимыми постоянно до первого мержа

        const sourceCellIndex = this.shelfModel.cells.indexOf(hintTarget.sourceCell)
        const targetCellIndex = this.shelfModel.cells.indexOf(hintTarget.targetCell)
        
        const sourcePos = this.getLocalPositionForSlot(sourceCellIndex, hintTarget.sourceSlotIndex)
        const targetPos = this.getLocalPositionForSlot(targetCellIndex, hintTarget.targetSlotIndex)

        if (!sourcePos || !targetPos) {
            this.isAnimating = false
            return
        }

        this.setupItemCopy(hintTarget.sourceItem)

        this.container.visible = true

        this.eventBus.emit(Events.HINT_SHOWN)

        this.createHintAnimation(sourcePos, targetPos)
    }

    private getLocalPositionForSlot(cellIndex: number, slotIndex: number): { x: number, y: number } | null {
        const cellPos = this.calculateCellPosition(cellIndex)
        const slotPos = this.calculateSlotPosition(slotIndex, cellPos, cellIndex)
        
        const HAND_Y_OFFSET = 50        
        const adjustedPos = {
            x: slotPos.x,
            y: slotPos.y + HAND_Y_OFFSET
        }
        
        return adjustedPos
    }

    private calculateCellPosition(cellIndex: number): { x: number, y: number, width: number, height: number } {
        const col = cellIndex % SHELF_LAYOUT.COLS
        const row = Math.floor(cellIndex / SHELF_LAYOUT.COLS)
        
        const cellWidth = SHELF_LAYOUT.AREA_WIDTH / SHELF_LAYOUT.COLS
        const cellHeight = SHELF_LAYOUT.AREA_HEIGHT / SHELF_LAYOUT.ROWS
        
        return {
            x: col * cellWidth,
            y: row * cellHeight,
            width: cellWidth,
            height: cellHeight
        }
    }

    private calculateSlotPosition(slotIndex: number, cellPos: { x: number, y: number, width: number, height: number }, cellIndex: number): { x: number, y: number } {
        // Используем ту же логику что и в ShelfCellView
        const cellOffset = ShelfLayoutConfig.getCellOffset(cellIndex)
        
        const slotSpacing = cellPos.width / 3.25
        const slotBottomOffset = cellPos.height / 5.5 + cellOffset.y
        const slotHorizontalOffset = cellOffset.x
        
        const slotPositions = [
            { x: -slotSpacing + slotHorizontalOffset, y: slotBottomOffset },
            { x: 0 + slotHorizontalOffset, y: slotBottomOffset },
            { x: slotSpacing + slotHorizontalOffset, y: slotBottomOffset }
        ]
        
        const slotPos = slotPositions[slotIndex] || slotPositions[0]
        
        return { 
            x: cellPos.x + cellPos.width / 2 + slotPos.x, 
            y: cellPos.y + cellPos.height / 2 + slotPos.y 
        }
    }

    private setupItemCopy(sourceItem: ShelfItem)
    {
        const assetKey = getAssetKeyForItemType(sourceItem.typeId)
        
        if (assetKey) {
            this.itemCopySprite.texture = Texture.from(assetKey)
        } else {
            this.itemCopySprite.texture = Texture.EMPTY
        }
        
        this.itemCopySprite.anchor.set(0.5, 0.9)
        this.itemCopySprite.scale.set(1, 1)
        this.itemCopySprite.visible = true
    }

    private createHintAnimation(sourcePos: { x: number, y: number }, targetPos: { x: number, y: number }) {
        gsap.set(this.handSprite, {
            x: sourcePos.x,
            y: sourcePos.y,
            alpha: 0,
            visible: true
        })
        gsap.set(this.itemCopySprite, {
            x: sourcePos.x,
            y: sourcePos.y,
            alpha: 0,
            visible: false
        })

        this.timeline = gsap.timeline({
            onComplete: () => {
                this.hideCurrentHint()
                if (this.isActive) {
                    this.scheduleNextHint()
                }
            }
        })

        this.timeline
            .to(this.handSprite, {
                alpha: 1,
                duration: 0.3
            })

        this.timeline
            .to(this.handSprite.scale, {
                x: 0.85,
                y: 0.85,
                duration: 0.15
            })

        this.timeline
            .set(this.itemCopySprite, { visible: true, alpha: 0 })
            .to(this.itemCopySprite, {
                alpha: 0.75,
                duration: 0.2
            })

        this.timeline
            .to([this.handSprite, this.itemCopySprite], {
                x: targetPos.x,
                y: targetPos.y,
                duration: 1.0,
                ease: "power2.inOut"
            })

        this.timeline
        .to(this.handSprite.scale, {
            x: 1,
            y: 1,
                duration: 0.15
            })
            .to([this.handSprite, this.itemCopySprite], {
                alpha: 0,
                duration: 0.3
            })
    }

    private hideCurrentHint() {
        if (this.isTapHinting) {
            return
        }

        if (this.timeline) {
            this.timeline.kill()
            this.timeline = null
        }

        gsap.set([this.handSprite, this.itemCopySprite], {
            alpha: 0,
            visible: false
        })

        this.container.visible = false
        this.handSprite.visible = false
        this.itemCopySprite.visible = false
        // this.currentHintTarget = null
        this.isAnimating = false

        this.eventBus.emit(Events.HINT_HIDDEN)
    }

    public cleanup() {
        this.stopHintSystem()
        this.clearOverlayItems()
        this.eventBus.off(Events.START_DRAGDROP_HINT, this.startHintSystem)
        this.eventBus.off(Events.STOP_DRAGDROP_HINT, this.stopHintSystem)
        this.eventBus.off(Events.PLAYER_STARTED_DRAGGING, this.onPlayerStartedDragging)
        this.eventBus.off(Events.PLAYER_STOPPED_DRAGGING, this.onPlayerStoppedDragging)
        this.eventBus.off(Events.SHELF_UI_OPENED, this.onShelfOpened)
        this.eventBus.off(MergeEvents.MERGE_SUCCESSFUL, this.onFirstMerge)
        this.shelfModel.off('dragStarted', this.onItemPickedUp)
        this.shelfModel.off('dragCancelled', this.onItemDropped)
        this.shelfModel.off('dragDropped', this.onItemDropped)
        this.shelfModel.off('cellChanged', this.onShelfChanged)
    }

    public stopTapHint() {
        this.isTapHinting = false
        
        if (this.timeline) {
            this.timeline.kill()
            this.timeline = null
        }

        gsap.set([this.handSprite, this.itemCopySprite], {
            alpha: 0,
            visible: false
        })

        this.container.visible = false
        this.handSprite.visible = false
        this.itemCopySprite.visible = false
        this.isAnimating = false
    }

    // Emergency сценарий - ищем любой возможный ход
    private findEmergencyHint(): HintTarget | null {
        // Сначала ищем с начала, затем с конца для лучшего покрытия
        const searchOrders = [
            // Обычный порядок (с начала)
            Array.from({ length: this.shelfModel.cells.length }, (_, i) => i),
            // Обратный порядок (с конца)
            Array.from({ length: this.shelfModel.cells.length }, (_, i) => this.shelfModel.cells.length - 1 - i)
        ]

        // Ищем любой предмет в любой ячейке
        for (const searchOrder of searchOrders) {
            for (const cellIndex of searchOrder) {
                const cell = this.shelfModel.cells[cellIndex]
                
                if (!cell.hintEnabled) continue
                
                const items = cell.items.filter(item => item !== null) as ShelfItem[]
                
                if (items.length > 0) {
                    const item = items[0]
                    const slotIndex = cell.items.indexOf(item)
                    
                    // Ищем любую другую ячейку с свободным местом
                    for (const targetSearchOrder of searchOrders) {
                        for (const targetCellIndex of targetSearchOrder) {
                            if (targetCellIndex === cellIndex) continue
                            
                            const targetCell = this.shelfModel.cells[targetCellIndex]
                            if (!targetCell.hintEnabled) continue
                            
                            const freeSlotIndex = targetCell.items.findIndex(i => i === null)
                            
                            if (freeSlotIndex !== -1) {
                                return {
                                    sourceItem: item,
                                    sourceCell: cell,
                                    targetCell: targetCell,
                                    itemType: item.typeId,
                                    sourceSlotIndex: slotIndex,
                                    targetSlotIndex: freeSlotIndex
                                }
                            }
                        }
                    }
                }
            }
        }
        
        return null
    }

    // Методы для управления оверлейными предметами
    private onShelfOpened = () => {
        // Оверлейные предметы создаются в startHintSystem
        // Здесь ничего не делаем чтобы избежать дублирования
    }

    private onFirstMerge = () => {
        if (this.isFirstMerge) {
            this.clearOverlayItems()
            this.isFirstMerge = false
        }
    }

    private onItemPickedUp = (item: ShelfItem, cellIndex: number, slotIndex: number) => {
        
        // Сохраняем позицию перетаскиваемого предмета
        this.draggedItemPosition = { cellIndex, slotIndex }
        
        // Скрываем соответствующий оверлейный предмет
        if (this.isFirstMerge) {
            this.hideOverlayItem(cellIndex, slotIndex)
        }
    }

    private onItemDropped = () => {
        // Показываем оверлейный предмет обратно и обновляем
        if (this.draggedItemPosition && this.isFirstMerge) {
            this.showOverlayItem(this.draggedItemPosition.cellIndex, this.draggedItemPosition.slotIndex)
        }
        
        // Сбрасываем информацию о перетаскиваемом предмете
        this.draggedItemPosition = null
        
        // Обновляем оверлейные предметы после окончания перетаскивания
        if (this.isFirstMerge && this.overlayContainer.visible) {
            // Небольшая задержка чтобы модель успела обновиться
            gsap.delayedCall(0.1, () => {
                this.createOverlayItemsForCurrentHint()
            })
        }
    }

    private onShelfChanged = () => {
        // Обновляем оверлейные предметы при изменении шкафа
        if (this.overlayContainer.visible) {
            // Небольшая задержка чтобы модель успела обновиться
            gsap.delayedCall(0.05, () => {
                this.createOverlayItemsForCurrentHint()
            })
        }
    }

    private createOverlayItemsForCurrentHint() {
        this.clearOverlayItems()
        
        // Находим текущую подсказку
        const currentHint = this.findHintTarget()
        if (!currentHint) {
            this.overlayContainer.visible = false
            return
        }
        
        // Находим все предметы того же типа что и в подсказке (максимум 3)
        const targetTypeId = currentHint.sourceItem.typeId
        let itemCount = 0
        
        this.shelfModel.cells.forEach((cell, cellIndex) => {
            cell.items.forEach((item, slotIndex) => {
                if (item !== null && item.typeId === targetTypeId && itemCount < 3) {
                    itemCount++
                }
            })
        })

        this.overlayContainer.visible = true
    }

    private clearOverlayItems() {
        this.overlayItems.forEach(sprite => {
            if (sprite.parent) {
                sprite.parent.removeChild(sprite)
            }
            sprite.destroy()
        })
        this.overlayItems.clear()
        this.overlayContainer.visible = false
    }

    // Методы для управления видимостью оверлейных предметов

    private hideOverlayItem(cellIndex: number, slotIndex: number) {
        const itemKey = `${cellIndex}_${slotIndex}`
        const overlaySprite = this.overlayItems.get(itemKey)
        if (overlaySprite) {
            overlaySprite.visible = false
        }
    }

    private showOverlayItem(cellIndex: number, slotIndex: number) {
        const itemKey = `${cellIndex}_${slotIndex}`
        const overlaySprite = this.overlayItems.get(itemKey)
        if (overlaySprite) {
            overlaySprite.visible = true
        }
    }
}

export function getAssetKeyForItemType(typeId: string): string | null {
    const assetMapping: { [key: string]: string } = {
        'backpack1': AssetKeys.ELEMENT_BACKPACK_1_1,
        'backpack2': AssetKeys.ELEMENT_BACKPACK_1_2,
        'backpack3': AssetKeys.ELEMENT_BACKPACK_1_3,
        'chocolate1': AssetKeys.ELEMENT_CHOCOLATE_1_1,
        'chocolate2': AssetKeys.ELEMENT_CHOCOLATE_1_2,
        'chocolate3': AssetKeys.ELEMENT_CHOCOLATE_1_3,
        'cocktail1': AssetKeys.ELEMENT_COCKTAIL_1_1,
        'cocktail2': AssetKeys.ELEMENT_COCKTAIL_1_2,
        'cocktail3': AssetKeys.ELEMENT_COCKTAIL_1_3,
        'coffe1': AssetKeys.ELEMENT_COFFEE_1_1,
        'coffe2': AssetKeys.ELEMENT_COFFEE_1_2,
        'coffe3': AssetKeys.ELEMENT_COFFEE_1_3,
        'coral1': AssetKeys.ELEMENT_CORAL_1_1,
        'coral2': AssetKeys.ELEMENT_CORAL_1_2,
        'coral3': AssetKeys.ELEMENT_CORAL_1_3,
        'cream1': AssetKeys.ELEMENT_CREAM_1_1,
        'cream2': AssetKeys.ELEMENT_CREAM_1_2,
        'cream3': AssetKeys.ELEMENT_CREAM_1_3,
        'fish1': AssetKeys.ELEMENT_FISH_1_1,
        'fish2': AssetKeys.ELEMENT_FISH_1_2,
        'fish3': AssetKeys.ELEMENT_FISH_1_3,
        'flipflop1': AssetKeys.ELEMENT_FLIPFLOP_1_1,
        'flipflop2': AssetKeys.ELEMENT_FLIPFLOP_1_2,
        'flipflop3': AssetKeys.ELEMENT_FLIPFLOP_1_3,
        'icecream_1': AssetKeys.ELEMENT_ICECREAM_1_1,
        'icecream_2': AssetKeys.ELEMENT_ICECREAM_1_2,
        'icecream_3': AssetKeys.ELEMENT_ICECREAM_1_3,
        'icecream_2_1': AssetKeys.ELEMENT_ICECREAM_2_1,
        'icecream_2_2': AssetKeys.ELEMENT_ICECREAM_2_2,
        'icecream_2_3': AssetKeys.ELEMENT_ICECREAM_2_3,
        'octopus_1': AssetKeys.ELEMENT_OCTOPUS_1_1,
        'octopus_2': AssetKeys.ELEMENT_OCTOPUS_1_2,
        'octopus_3': AssetKeys.ELEMENT_OCTOPUS_1_3,
        'soda_1': AssetKeys.ELEMENT_SODA_1_1,
        'soda_2': AssetKeys.ELEMENT_SODA_1_2,
        'soda_3': AssetKeys.ELEMENT_SODA_1_3,
        'suitcase_1': AssetKeys.ELEMENT_SUITCASE_1_1,
        'suitcase_2': AssetKeys.ELEMENT_SUITCASE_1_2,
        'suitcase_3': AssetKeys.ELEMENT_SUITCASE_1_3,
        'suitcase_2_1': AssetKeys.ELEMENT_SUITCASE_2_1,
        'suitcase_2_2': AssetKeys.ELEMENT_SUITCASE_2_2,
        'suitcase_2_3': AssetKeys.ELEMENT_SUITCASE_2_3,
    }
    
    return assetMapping[typeId] || null
}