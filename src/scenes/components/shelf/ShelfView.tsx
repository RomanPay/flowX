import { jsx, Container, Sprite } from '@/engine/jsx'
import { inject } from '@/engine/Injection'
import { ShelfModel, ShelfItem, ShelfCell } from './ShelfModel'
import { ShelfCellView } from './ShelfCellView'
import { EventListener } from '@/components/EventListener'
import Events from '@/Events'
import { SHELF_LAYOUT } from './ShelfConfigs'
import { DragDropManager, DragDropModel } from '@/components/mechanics/dragDrop'
import { Graphics, Texture } from 'pixi.js'
import gsap from 'gsap'
import { AssetKeys } from '@/assets/AssetKeys'
import { ShelfLayoutConfig } from './ShelfLayoutConfig'
import { getAssetKeyForItemType } from '@/components/mechanics/dragDrop/DragDropHint'
import { MergeEvents } from '@/components/mechanics/merge/MergeEvents'
import { EventEmitter } from '@/engine'

interface ShelfViewProps {
    x: number
    y: number
    width: number
    height: number
    interactive?: boolean
}

export function ShelfView({ x, y, width, height,interactive = true }: ShelfViewProps)
{
    const shelfModel = inject(ShelfModel)
    let cellsContainer: Container | undefined
    let viewContainer: Container | undefined
    const previouslyEmptyCells = new Map<number, boolean>()
    const isMergedCells = new Map<number, boolean>()

    const COLS = SHELF_LAYOUT.COLS
    const ROWS = SHELF_LAYOUT.ROWS
    
    const cellWidth = width / COLS
    const cellHeight = height / ROWS
    
    const handleItemClick = (item: ShelfItem, cellIndex: number, slotIndex: number) => {
        if (shelfModel.canMergeCell(cellIndex)) {
            shelfModel.mergeCell(cellIndex)
        }
    }
    
    const view = (
        <Container x={x} y={y} ref={(container: Container) => {
            viewContainer = container
            if (viewContainer) {
                viewContainer.label = 'ShelfViewRoot'
            }
        }}>
            <DragDropManager />
            
            <Container ref={(container: Container) => {
                cellsContainer = container
                if (cellsContainer) {
                    cellsContainer.label = 'ShelfCellsContainer'
                }
            }}>

            </Container>
            
            <EventListener
                bus='global'
                map={{
                    [Events.SHELF_ITEMS_UPDATED]: () => {
                        createCells()
                    },
                    [Events.SHOW_SHELF_BACKGROUND]: () => {
                        createCells()
                    },
                    [MergeEvents.MERGE_STARTED]: (cellIndex, mergedType) => {
                        isMergedCells.set(cellIndex, true)
                    },
                }}
            />
        </Container>
    )
    
    let createCellsTimeout: gsap.core.Tween | null = null
    const debouncedCreateCells = () => {
        if (createCellsTimeout) {
            createCellsTimeout.kill()
        }
        createCellsTimeout = gsap.delayedCall(0, () => {
            actualCreateCells()
        })
    }

    const actualCreateCells = () => {
        const dragDropModel = inject(DragDropModel);
        dragDropModel.slots.clear()
        
        cellsContainer!.removeChildren();
        
        shelfModel.cells.forEach((cell, index) => {
            const col = index % COLS
            const row = Math.floor(index / COLS)
            
            const cellX = col * cellWidth + cellWidth / 2
            const cellY = row * cellHeight + cellHeight / 2
            
            const cellView = (
                <ShelfCellView
                    cell={cell}
                    x={cellX}
                    y={cellY}
                    cellWidth={cellWidth}
                    cellHeight={cellHeight}
                    onItemClick={interactive ? handleItemClick : undefined}
                />
            )
            
            cellsContainer!.addChild(cellView)
            cellsContainer!.setChildIndex(cellView, 0);

            const isEmpty = cell.items.every(item => item === null)
            const wasMerged = isMergedCells.get(index) ?? false
        
            if (isEmpty && wasMerged)
                setShut(cellView, index, cell);
        });
    }

    const setShut = (cellView: Container, cellIndex: number, cell: ShelfCell) => {
        const shutBase = new Sprite()
        shutBase.texture = Texture.from(AssetKeys.SHUT_BASE);
        shutBase.anchor.set(0.5, 0.5);
        shutBase.x = 0;
        const finalY = 20;
        shutBase.y = -cellHeight * 1.1;
        shutBase.y = finalY;
        cellView!.addChild(shutBase);
        
        const g = new Graphics();
        g.roundRect( -cellWidth * 0.5 + 5, -cellHeight * 0.5 + 20, cellWidth - 10, cellHeight - 10, 10);
        g.fill({ color: 0xFF00FF, alpha: 0.7 });
        cellView.addChild(g);
        shutBase.mask = g;

        const shutSign = new Sprite()
        shutSign.texture = Texture.from(AssetKeys.SHUT_SIGN);
        shutSign.anchor.set(0.5, 0);
        shutSign.x = 0;
        shutSign.y = -100;
        shutSign.alpha = 1;
        shutBase!.addChild(shutSign);

        const wasEmpty = previouslyEmptyCells.get(cellIndex) ?? false
        if (!wasEmpty)
        {
            animsMergeItems(cellIndex);
            const events = inject(EventEmitter)

            shutBase.y = -cellHeight * 1.1;
            shutSign.alpha = 1;
            gsap.to({ }, { duration: 0.25,
                onComplete: () => {
                    events.emit(Events.SHUT_DOWN);
                }
            })
            gsap.timeline()
                .to(shutBase, { delay: 0.3, y: finalY, duration: 0.2, ease: "none" })
                .to(shutBase, { y: finalY - 10, duration: 0.1, ease: "none"})
                .to(shutBase, { y: finalY, duration: 0.05, ease: "sine.out" })
                .to(shutSign, { angle: 6, duration: 0.1, ease: "sine" }, "-=0.15" )                    
                .to(shutSign, { angle: 0, duration: 1.45, ease: "elastic.out(1, 0.5)" })                    
        }    

        cell.isLocked = true
        cell.hintEnabled = false

        previouslyEmptyCells.set(cellIndex, true);
    }

    function animsMergeItems(cellIndex: number)
    {
        const type = shelfModel.lastMergedType;

        const spriteKey = getAssetKeyForItemType(type);

        for (let i = 0; i < 3; i++)
        {
            const { effectX, effectY } = getEffectPosition(cellIndex, i);

            const item = new Sprite();
            item.texture = Texture.from(spriteKey!);
            item.anchor.set(0.5, 1)
            item.scale.set(1, 1)
            item.visible = true            
            item.position.set(effectX, effectY + 65);
            viewContainer!.addChild(item);

            gsap.to(item.scale, {
                x: 0,
                y: 0,
                duration: 0.4,
                ease: "back.in(2)",
                onComplete: () => {
                }
            });
        }
    }

    function getEffectPosition(cellIndex: number, slotIndex: number)
        {
            const col = cellIndex % SHELF_LAYOUT.COLS;
            const row = Math.floor(cellIndex / SHELF_LAYOUT.COLS);
            
            const cellWidth = SHELF_LAYOUT.AREA_WIDTH / SHELF_LAYOUT.COLS;
            const cellHeight = SHELF_LAYOUT.AREA_HEIGHT / SHELF_LAYOUT.ROWS;
            
            const centerX = col * cellWidth + cellWidth / 2;
            const centerY = row * cellHeight + cellHeight / 2;
            
            const cellOffset = ShelfLayoutConfig.getCellOffset(cellIndex)
            
            const slotSpacing = cellWidth / 3.25
            const slotBottomOffset = cellHeight / 5.5 + cellOffset.y
            const slotHorizontalOffset = cellOffset.x
            
            const slotPositions = [
                { x: -slotSpacing + slotHorizontalOffset, y: slotBottomOffset },
                { x: 0 + slotHorizontalOffset, y: slotBottomOffset },
                { x: slotSpacing + slotHorizontalOffset, y: slotBottomOffset }
            ];
            
            const slotPosition = slotPositions[slotIndex];
            const effectX = centerX + slotPosition.x;
            const effectY = centerY + slotPosition.y;
            
            return { effectX, effectY };
        }
    
    const createCells = debouncedCreateCells
    
    setTimeout(() => {
        createCells()
        
        shelfModel.on('cellChanged', (cellIndex: number) => {
            createCells()
        })
        
        shelfModel.on('dragCompleted', (item: ShelfItem, fromCell: number, fromSlot: number, toCell: number, toSlot: number) => {
            console.log('Drag completed:', { item, fromCell, fromSlot, toCell, toSlot })
            const mergedCells = shelfModel.checkAndAutoMerge()
            if (mergedCells > 0)
                createCells()
        })
    }, 0.1)
    
    return view
} 