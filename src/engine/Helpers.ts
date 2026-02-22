import { Assets, Container, PointData, Texture } from 'pixi.js'
import { inject, ServiceNames } from './Injection'

export type NodeConstructor = (
	props: any,
	children: any[],
	refs: any,
) => Container

export function getTexture(id: string): Texture {
	const result = Assets.get(id)

	if (!result) {
		console.warn(`Texture "${id}" not found or not ready yet!`)
		return Texture.WHITE
	}

	return result
}

export function isClass(func: any): boolean {
	return (
		typeof func === 'function' &&
		func.prototype &&
		Object.getOwnPropertyDescriptor(func, 'prototype')?.writable === false
	)
}

export function lerpColor(a: string, b: string, amount: number) {
	var ah = parseInt(a.replace(/#/g, ''), 16),
		ar = ah >> 16,
		ag = ah >> 8 & 0xff,
		ab = ah & 0xff,
		bh = parseInt(b.replace(/#/g, ''), 16),
		br = bh >> 16,
		bg = bh >> 8 & 0xff,
		bb = bh & 0xff,
		rr = ar + amount * (br - ar),
		rg = ag + amount * (bg - ag),
		rb = ab + amount * (bb - ab)
	return '#' +
		((1 << 24) + (rr << 16) + (rg << 8) + rb | 0).toString(16).slice(1)
}

export function lerp(a: number, b: number, alpha: number) {
	return a + alpha * (b - a)
}

export function randomInRange(min: number, max: number): number {
	return Math.random() * (max - min) + min
}

export function normalize(val: number, min: number, max: number): number {
	return (val - min) / (max - min)
}

export function checkAABB(a: Container, b: Container) {
	const bounds1 = a.getBounds()
	const bounds2 = b.getBounds()

	return (
		bounds1.x < bounds2.x + bounds2.width &&
		bounds1.x + bounds1.width > bounds2.x &&
		bounds1.y < bounds2.y + bounds2.height &&
		bounds1.y + bounds1.height > bounds2.y
	)
}

export function distance(p1: PointData, p2: PointData) {
	const a = p1.x - p2.x
	const b = p1.y - p2.y

	return Math.sqrt(a * a + b * b)
}

export function quadraticBezier(
	t: number,
	startPoint: PointData,
	controlPoint: PointData,
	endPoint: PointData,
	resultPoint: PointData,
) {
	resultPoint.x = (1 - t) * (1 - t) * startPoint.x +
		2 * (1 - t) * t * controlPoint.x + t * t * endPoint.x
	resultPoint.y = (1 - t) * (1 - t) * startPoint.y +
		2 * (1 - t) * t * controlPoint.y + t * t * endPoint.y
}

export function cubicBezierPoint(
	t: number,
	p0: PointData,
	p1: PointData,
	p2: PointData,
	p3: PointData,
): PointData {
	const oneMinusT = 1 - t

	const x = Math.pow(oneMinusT, 3) * p0.x +
		3 * Math.pow(oneMinusT, 2) * t * p1.x +
		3 * oneMinusT * Math.pow(t, 2) * p2.x +
		Math.pow(t, 3) * p3.x

	const y = Math.pow(oneMinusT, 3) * p0.y +
		3 * Math.pow(oneMinusT, 2) * t * p1.y +
		3 * oneMinusT * Math.pow(t, 2) * p2.y +
		Math.pow(t, 3) * p3.y

	return { x, y }
}

export function sampleCubicBezier(
	p0: PointData,
	p1: PointData,
	p2: PointData,
	p3: PointData,
	numSamples: number,
): PointData[] {
	const points: PointData[] = []

	for (let i = 0; i <= numSamples; i++) {
		const t = i / numSamples
		points.push(cubicBezierPoint(t, p0, p1, p2, p3))
	}

	return points
}

export function findChildren(node: Container, array: Container[]) {
	node.children.forEach((child) => {
		array.push(child)
		findChildren(child, array)
	})
}

export function clamp(min: number, max: number, val: number) {
	return Math.min(Math.max(val, min), max)
}

export function fitRectInto(source: PointData, target: PointData): PointData {
	const sourceAspectRatio = source.x / source.y
	const targetAspectRatio = target.x / target.y

	let newWidth: number
	let newHeight: number

	if (sourceAspectRatio > targetAspectRatio) {
		// Source is wider relative to the target, so fit to target width
		newWidth = target.x
		newHeight = target.x / sourceAspectRatio
	} else {
		// Source is taller (or equal aspect ratio), so fit to target height
		newHeight = target.y
		newWidth = target.y * sourceAspectRatio
	}

	return {
		x: newWidth,
		y: newHeight,
	}
}

export function getRef<T>(label: string): T {
	const stage: Container = inject(ServiceNames.STAGE)
	const node = stage.getChildByLabel(label, true)

	if (!node) {
		throw new Error(`Can't find reference to node "${label}"`)
	}

	return node as T
}
