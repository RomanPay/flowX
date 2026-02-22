import { jsx, Container, Sprite } from '@/engine/jsx'
import { inject } from '@/engine/Injection'
import { ShelfModel, ShelfCell, ShelfItem } from './ShelfModel'
import { ShelfItemView } from './ShelfItemView'
import { DropSlot } from '@/components/mechanics/dragDrop'
import { ShelfLayoutConfig } from './ShelfLayoutConfig'
import { AssetKeys } from '@/assets/AssetKeys'
import { get } from 'https'

function createDropSlot(cellIndex: number, slotIndex: number, canDrop: any, onDrop: any) {
    const dropSlot = new DropSlot(cellIndex, slotIndex)
    dropSlot.canDrop = canDrop
    dropSlot.onDrop = onDrop
    dropSlot.width = 150
    dropSlot.height = 150
    return dropSlot
}

interface ShelfCellViewProps {
    cell: ShelfCell
    x: number
    y: number
    cellWidth: number
    cellHeight: number
    onItemClick?: (item: ShelfItem, cellIndex: number, slotIndex: number) => void
}

export function ShelfCellView({ 
    cell, 
    x, 
    y, 
    cellWidth, 
    cellHeight,
    onItemClick 
}: ShelfCellViewProps) {
    const shelfModel = inject(ShelfModel)
    
    const cellOffset = ShelfLayoutConfig.getCellOffset(cell.cellIndex)
    
    const slotSpacing = cellWidth / 3.25
    const slotBottomOffset = cellHeight / 5.5 + cellOffset.y
    const slotHorizontalOffset = cellOffset.x
    const slotPositions = [
        { x: -slotSpacing + slotHorizontalOffset, y: slotBottomOffset },
        { x: 0 + slotHorizontalOffset, y: slotBottomOffset},
        { x: slotSpacing + slotHorizontalOffset, y: slotBottomOffset }
    ]
    
    const handleItemPointerDown = (item: ShelfItem, slotIndex: number) => {
        return (event: any) => {
            event.stopPropagation()
            if (!cell.isLocked) {
                onItemClick?.(item, cell.cellIndex, slotIndex)
            }
        }
    }
    
    const handleDropSlotDrop = (slotIndex: number) => {
        return (action: any) => {
            if (action.data && action.data.item) {
                const dragData = action.data
                if (shelfModel.isCellLocked(dragData.cellIndex) || cell.isLocked) {
                    return false
                }
                
                const success = shelfModel.moveItem(
                    dragData.cellIndex, 
                    dragData.slotIndex, 
                    cell.cellIndex, 
                    slotIndex
                )
                
                if (success) {
                    shelfModel.emit('dragCompleted', dragData.item, dragData.cellIndex, dragData.slotIndex, cell.cellIndex, slotIndex)
                }
                
                return success
            }
            return false
        }
    }
    
    const canDropInSlot = (slotIndex: number) => {
        return (action: any) => {
            if (!action.data || !action.data.item) {
                return false
            }
            
            const dragData = action.data
            
            if (cell.cellIndex < 0 || cell.cellIndex >= shelfModel.TOTAL_CELLS || slotIndex < 0 || slotIndex >= shelfModel.SLOTS_PER_CELL) {
                return false
            }
            
            if (cell.isLocked) {
                return false
            }
            
            // Проверяем возможность перетаскивания
            if (!shelfModel.canDragItems()) {
                return false
            }
            
            if (dragData.cellIndex !== undefined && shelfModel.isCellLocked(dragData.cellIndex)) {
                return false
            }
            
            if (cell.cellIndex === dragData.cellIndex && slotIndex === dragData.slotIndex) {
                return false
            }
            
            return cell.items[slotIndex] === null
        }
    }
    
    const view = (
        <Container x = { x } y = { y }>
            <Sprite asset = { AssetKeys.SHELFLIGHT } />
            {cell.items[0] ? (
                <ShelfItemView
                    item={cell.items[0]}
                    x={slotPositions[0].x}
                    y={slotPositions[0].y}
                    scale={1}
                    interactive={!cell.isLocked && shelfModel.canDragItems()}
                    onPointerDown={!cell.isLocked && shelfModel.canDragItems() ? handleItemPointerDown(cell.items[0], 0) : undefined}
                    cellIndex={cell.cellIndex}
                    slotIndex={0}
                    enableDragDrop={!cell.isLocked && shelfModel.canDragItems()}
                />
            ) : (
                <Container 
                    x={slotPositions[0].x} 
                    y={slotPositions[0].y}
                    width={150}
                    height={150}
                    interactive={!cell.isLocked && shelfModel.canDragItems()}
                    eventMode={!cell.isLocked && shelfModel.canDragItems() ? "static" : "passive"}
                >
                    {!cell.isLocked && shelfModel.canDragItems() && createDropSlot(cell.cellIndex, 0, canDropInSlot(0), handleDropSlotDrop(0))}
                </Container>
            )}
            
            {cell.items[1] ? (
                <ShelfItemView
                    item={cell.items[1]}
                    x={slotPositions[1].x}
                    y={slotPositions[1].y}
                    scale={1}
                    interactive={!cell.isLocked && shelfModel.canDragItems()}
                    onPointerDown={!cell.isLocked && shelfModel.canDragItems() ? handleItemPointerDown(cell.items[1], 1) : undefined}
                    cellIndex={cell.cellIndex}
                    slotIndex={1}
                    enableDragDrop={!cell.isLocked && shelfModel.canDragItems()}
                />
            ) : (
                <Container 
                    x={slotPositions[1].x} 
                    y={slotPositions[1].y}
                    width={150}
                    height={150}
                    interactive={!cell.isLocked && shelfModel.canDragItems()}
                    eventMode={!cell.isLocked && shelfModel.canDragItems() ? "static" : "passive"}
                >
                    {!cell.isLocked && shelfModel.canDragItems() && createDropSlot(cell.cellIndex, 1, canDropInSlot(1), handleDropSlotDrop(1))}
                </Container>
            )}
            
            {cell.items[2] ? (
                <ShelfItemView
                    item={cell.items[2]}
                    x={slotPositions[2].x}
                    y={slotPositions[2].y}
                    scale={1}
                    interactive={!cell.isLocked && shelfModel.canDragItems()}
                    onPointerDown={!cell.isLocked && shelfModel.canDragItems() ? handleItemPointerDown(cell.items[2], 2) : undefined}
                    cellIndex={cell.cellIndex}
                    slotIndex={2}
                    enableDragDrop={!cell.isLocked && shelfModel.canDragItems()}
                />
            ) : (
                <Container 
                    x={slotPositions[2].x} 
                    y={slotPositions[2].y}
                    width={150}
                    height={150}
                    interactive={!cell.isLocked && shelfModel.canDragItems()}
                    eventMode={!cell.isLocked && shelfModel.canDragItems() ? "static" : "passive"}
                >
                    {!cell.isLocked && shelfModel.canDragItems() && createDropSlot(cell.cellIndex, 2, canDropInSlot(2), handleDropSlotDrop(2))}
                </Container>
            )}
        </Container>
    )
    
    const handleCellUpdate = () => {
    }
    
    shelfModel.on('cellChanged', (cellIndex: number) => {
        if (cellIndex === cell.cellIndex) {
            handleCellUpdate()
        }
    })
    
    return view
} 
