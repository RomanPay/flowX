import { AnimatedSprite, Container, jsx, Graphics } from '@/engine/jsx/index.ts'
import { EventListener } from '@/components/EventListener.ts'
import Events from '@/Events.ts'
import { EventEmitter, EngineEvents } from '@/engine/index.ts'
import { inject, ServiceNames } from '@/engine/Injection.ts'
import { ShelfModel } from './ShelfModel.ts'
import { ShelfView } from './ShelfView.tsx'
import { AnimationStates } from '../../states/AnimationStates.ts'
import { SHELF_LAYOUT } from './ShelfConfigs.ts'
import { ShelfLayoutConfig } from './ShelfLayoutConfig.ts'
import { DragDropHint } from '@/components/mechanics/dragDrop/DragDropHint'
import gsap from 'gsap'
import { Ticker, Sprite as PixiSprite } from 'pixi.js'

declare module 'pixi.js' {
	interface Container {
		zIndexLocked?: boolean
	}
}

export function ShelfOverlay()
{
    let OverlayContainer!: Container
    let shelfContainer!: Container
    let hintContainer!: Container
    let overlayContainer!: Container
    let darkeningLayer!: Graphics
    const events = inject(EventEmitter)
    const shelfModel = inject(ShelfModel)
    const stage = inject<Container>(ServiceNames.STAGE, { optional: true })
    const dragDropHint = new DragDropHint()
    
    // Для центрирования относительно экрана, а не мира
    let worldContainer: Container | null = null
    let isTickerActive = false
    let isFirstMerge = true
    let isFirstHint = true

    const Root: Container = (
        <Container ref = { OverlayContainer} zIndex = { Number.MAX_SAFE_INTEGER}  visible = { false } alpha = { 0 }>
            <Container ref = { (container: Container) => shelfContainer = container } x = { 0 } y = { 0 }>
                <ShelfView 
                    x={0}
                    y={0}
                    width={SHELF_LAYOUT.AREA_WIDTH}
                    height={SHELF_LAYOUT.AREA_HEIGHT}
                    interactive={true}
                />
            </Container>

            <Container ref = { (container: Container) => overlayContainer = container } x = { 0 } y = { 0 } zIndex = { 10001 }>
                { dragDropHint.getOverlayContainer() }
            </Container>

            <Container ref={(container: Container) => hintContainer = container} x={0} y={0} zIndex={10002} >
                {dragDropHint.getContainer()}
            </Container>

            <Graphics ref={(graphics: Graphics) => darkeningLayer = graphics} x={0} y={0} alpha={1} visible={false} eventMode="passive"/>

            <EventListener
                bus='global'
                map={{
                    [Events.CHECK_CELLS_FOR_DRAGDROP]: () => {
                        checkCellsVisibility()
                    },
                    [Events.SHOW_SHELF_BACKGROUND]: () => {
                        showShelf()
                    },
                    [EngineEvents.RESIZED]: (width: number, height: number) => {
                        console.log(`Resized to ${width}x${height}`);
                        updateLayout(width, height)
                    },
                }}
            />
        </Container>
    )

    Root.zIndexLocked = true

    function playDropEffect(cellIndex: number, slotIndex: number)
    {
        const { effectX, effectY } = getEffectPosition(cellIndex, slotIndex);
        setExplosiveEffect(effectX, effectY, overlayContainer);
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

    function setExplosiveEffect(effectX: number, effectY: number, parent: Container)
    {
        const explosionConfig = AnimationStates['explosion_particles_small']
        const explosionEffect = (
            <AnimatedSprite
                animationName={explosionConfig.realName}
                animationSpeed={explosionConfig.animationSpeed}
                loop={explosionConfig.loop}
                anchor={explosionConfig.anchor}
                scale={explosionConfig.scale}
                zIndex={-1}
                onComplete={() => {
                    explosionEffect.destroy();
                }}
            />
        ) as AnimatedSprite
        
        if (explosionConfig.startFrame) {
            explosionEffect.relativeSeek = explosionConfig.startFrame / 66;
        }
    
        explosionEffect.x = effectX;
        explosionEffect.y = effectY;
        parent.addChild(explosionEffect);
        parent.setChildIndex(explosionEffect, 0);
    }

    function findWorldContainer()
    {
        if (worldContainer) return worldContainer;
        
        let current = OverlayContainer.parent;
        while (current)
        {
            if (current.label === 'World')
            {
                worldContainer = current;
                return worldContainer;
            }
            current = current.parent;
        }

        return null;
    }

    function findViewportLayer(): Container | null {
        let current = OverlayContainer.parent;
        while (current) {
            if (current.label === 'Viewport') {
                return current;
            }
            current = current.parent;
        }
        return null;
    }

    function onTick() {
        if (OverlayContainer.visible) {
            updateLayout();
        }
    }

    function startTicker() {
        if (!isTickerActive) {
            isTickerActive = true;
            Ticker.shared.add(onTick);
        }
    }

    function stopTicker() {
        if (isTickerActive) {
            isTickerActive = false;
            Ticker.shared.remove(onTick);
        }
    }

    function checkCellsVisibility()
    {
        const screenRight = globalThis.innerWidth;
        const screenBottom = globalThis.innerHeight;

        if (shelfContainer && shelfModel.cells.length)
        {
            const shelfViewRoot = shelfContainer.children.find(child => Array.isArray(child.children));
            const cellsContainer = shelfViewRoot?.children.find(child => Array.isArray(child.children) && child.children.length === shelfModel.cells.length);

            if (cellsContainer && Array.isArray(cellsContainer.children) && cellsContainer.children.length)
            {
                const cells = cellsContainer.children as any[];

                const hudLayer = stage?.getChildByLabel?.('HudLayer', true);
                const logoDisplay = hudLayer?.getChildByLabel?.('Logo', true);
                const logoBounds =  logoDisplay!.getBounds();

                for (const cellDisplay of cells)
                {
                    const bounds = (cellDisplay as any).getBounds();

                    const isWithinScreen = bounds.left > 0 && bounds.right < screenRight && bounds.bottom < screenBottom && bounds.top > 0;
                    const intersectsLogo = !!logoBounds &&
                        bounds.left < logoBounds.right &&
                        bounds.right > logoBounds.left &&
                        bounds.top < logoBounds.bottom &&
                        bounds.bottom > logoBounds.top;

                    const shouldEnableHint = isWithinScreen && !intersectsLogo && !cellDisplay.cell.isLocked;

                    cellDisplay.cell.hintEnabled = shouldEnableHint;
                }
            }
        }
    }

    function updateLayout(_width?: number, _height?: number)
    {
        let cameraX = 0;
        let cameraY = 0;
        
        const viewport = findViewportLayer() as any;
        const world = findWorldContainer();
        let finalScale = SHELF_LAYOUT.SCALE;

        // Позиционируем оверлей по камере, только если есть все необходимые компоненты
        if (viewport && viewport.currentCamera && world)
        {
            const cameraPos = viewport.currentCamera.getGlobalPosition();
            const localPos = world.toLocal(cameraPos);
            cameraX = localPos.x;
            cameraY = localPos.y;
        }
        
        finalScale = Math.max(finalScale, 0.1);
        const displayScale = finalScale * 0.97;

        if (shelfContainer)
        {
            shelfContainer.x = cameraX;
            shelfContainer.y = cameraY;
            shelfContainer.pivot.set(SHELF_LAYOUT.AREA_WIDTH / 2, SHELF_LAYOUT.AREA_HEIGHT / 2)
            shelfContainer.scale.set(displayScale);
        }

        // Синхронизируем позицию контейнера хинта с шкафом
        if (hintContainer) {
            hintContainer.x = cameraX;
            hintContainer.y = cameraY;
            hintContainer.pivot.set(SHELF_LAYOUT.AREA_WIDTH / 2, SHELF_LAYOUT.AREA_HEIGHT / 2)
            hintContainer.scale.set(displayScale);
        }
        
        if (overlayContainer) {
            overlayContainer.x = cameraX;
            overlayContainer.y = cameraY;
            overlayContainer.pivot.set(SHELF_LAYOUT.AREA_WIDTH / 2, SHELF_LAYOUT.AREA_HEIGHT / 2)
            overlayContainer.scale.set(displayScale);
        }

        if (darkeningLayer) {
            darkeningLayer.clear()
            darkeningLayer.beginFill(0x000000)
            
            const screenSize = 4000
            darkeningLayer.drawRect(
                cameraX - screenSize / 2,
                cameraY - screenSize / 2,
                screenSize,
                screenSize
            )
            darkeningLayer.endFill()
        }
    }

    function showShelf()
    {
        if (shelfModel.cells.every(cell => cell.items.every(item => item === null)))
            {
            shelfModel.loadPresetConfiguration('CUSTOM_LAYOUT')
        }
        
        events.emit(Events.START_DRAGDROP_HINT)
        
        
        OverlayContainer.visible = true
        startTicker()
        
        updateLayout()
        
        if (isFirstMerge) {
            showDarkeningLayer()
        }
        
        const finalScale = SHELF_LAYOUT.SCALE;
        
        gsap.timeline()
            .set(overlayContainer?.scale || {}, { x: finalScale * 0.4, y: finalScale * 0.4 }, 0)
            .to(OverlayContainer, { 
                alpha: 1, 
                duration: SHELF_LAYOUT.ANIMATION.SHOW_DURATION,
                ease: "power2.out"
            })
    }

    function showDarkeningLayer() {
        if (darkeningLayer) {
            darkeningLayer.visible = true
            gsap.fromTo(darkeningLayer, 
                { alpha: 0 }, 
                { 
                    alpha: 0.6, 
                    duration: 0.3,
                    ease: "power2.out"
                }
            )
        }
    }

    function hideDarkeningLayer() {
        if (darkeningLayer) {
            gsap.to(darkeningLayer, {
                alpha: 0,
                duration: 0.3,
                ease: "power2.in",
                onComplete: () => {
                    darkeningLayer.visible = false
                }
            })
        }
    }

    function hideFirstHintElements() {
        if (isFirstHint || isFirstMerge) {
            isFirstHint = false
            hideDarkeningLayer()
            events.emit('hideFirstHintElements')
        }
    }

    const onHintShown = () => {
    }

    const onHintHidden = () => {
        if (isFirstHint) {
            gsap.delayedCall(1, () => {
                hideFirstHintElements()
            })
        }
    }

    events.on(Events.HINT_SHOWN, onHintShown)
    events.on(Events.HINT_HIDDEN, onHintHidden)
    
    shelfModel.on('dragCompleted', (_item: any, _fromCell: number, _fromSlot: number, toCell: number, toSlot: number) => {
        playDropEffect(toCell, toSlot)
    })

    shelfModel.on('dragStarted', () => {
        hideFirstHintElements()
    })

    Root.on('removed', () => {
        stopTicker()
        dragDropHint.cleanup()
        
        events.off(Events.HINT_SHOWN, onHintShown)
        events.off(Events.HINT_HIDDEN, onHintHidden)
        shelfModel.off('dragCompleted')
        shelfModel.off('dragStarted')
    })



    return Root
} 

