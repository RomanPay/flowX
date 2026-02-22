import { jsx, Sprite, Container } from '@/engine/jsx'
import { ShelfItem, ShelfModel } from './ShelfModel'
import { ShelfItemTypeRegistry } from './ShelfItemType'
import { Draggable } from '@/components/mechanics/dragDrop'
import { inject } from '@/engine/Injection'
import { GlowFilter } from 'pixi-filters'

const extractWorldScale = (target: Container) => {
    const { a, b, c, d } = target.worldTransform
    return {
        x: Math.hypot(a, b) || 1,
        y: Math.hypot(c, d) || 1
    }
}

interface ShelfItemViewProps {
    item: ShelfItem
    x: number
    y: number
    scale?: number
    interactive?: boolean
    onPointerDown?: (event: any) => void
    onPointerUp?: (event: any) => void
    onPointerMove?: (event: any) => void
    cellIndex: number
    slotIndex: number
    enableDragDrop?: boolean
}

export function ShelfItemView({
    item, 
    x, 
    y, 
    scale = 1,
    interactive = false,
    onPointerDown,
    onPointerUp,
    onPointerMove,
    cellIndex,
    slotIndex,
    enableDragDrop = true
}: ShelfItemViewProps) {
    const typeConfig = ShelfItemTypeRegistry.getType(item.typeId)
    const shelfModel = inject(ShelfModel)
    
    const finalScale = {
        x: (typeConfig.scale?.x || 1) * scale,
        y: (typeConfig.scale?.y || 1) * scale
    }
    
    const itemOffset = ShelfItemTypeRegistry.getOffset(item.typeId)

    const glowFilter = new GlowFilter({
        color: 0xf1e791,
        innerStrength: 0,
        outerStrength: 5,
        distance: 10,
    })

    let itemContainer!: Container

    const handleDragStart = (action: any) => {
        if (shelfModel.isCellLocked(cellIndex)) {
            return false
        }
        
        itemContainer.alpha = 0
        
        const containerScale = extractWorldScale(itemContainer)
        const baseScale = { x: finalScale.x, y: finalScale.y }

        const dragVisual = (
            <Sprite
                asset={typeConfig.texture}
                scale={{
                    x: baseScale.x * containerScale.x,
                    y: baseScale.y * containerScale.y
                }}
                anchor={{ x: 0.5, y: 0.5 }}
                x={itemOffset.x}
                y={itemOffset.y - 20}
                alpha={1}
                filters={[glowFilter]}
            />
        )

        action.visual = dragVisual
        action.data = {
            item,
            cellIndex,
            slotIndex,
            baseScale,
            containerScale: { ...containerScale }
        }

        shelfModel.emit('dragStarted', item, cellIndex, slotIndex)
        
        return true
    }

    const handleDragEnd = (action: any) => {
        if (!action.isSuccess) {
            itemContainer.alpha = 1
            shelfModel.emit('dragCancelled', item, cellIndex, slotIndex)
            console.log('Drag cancelled, item returned to original position')
        }
    }

    return (
        <Container 
            ref={(r: Container) => itemContainer = r}
            x={x} 
            y={y}
            onpointerdown={onPointerDown}
            onpointerup={onPointerUp}
            onpointermove={onPointerMove}
            interactive={interactive}
            eventMode={interactive ? "static" : "passive"}
        >
            <Sprite
                asset={typeConfig.texture}
                scale={finalScale}
                anchor={{ x: 0.5, y: 0.5 }}
                x={itemOffset.x}
                y={itemOffset.y - 20}
                interactive={false}
                eventMode="passive"
            />
            
            {enableDragDrop && (
                <Draggable
                    onDrag={handleDragStart}
                    onDrop={handleDragEnd}
                />
            )}
        </Container>
    )
} 