import { Plugin } from 'vite'
import ts from 'typescript'

// Transform `ref={x}` into `ref={r => x = r}`
export function viteJsxRefTransformer(): Plugin {
	return {
		name: 'viteJsxRefTransformer',
		enforce: 'pre',
		transform(code, id) {
			if (!id.endsWith('.tsx')) return

			// Parse the TypeScript code into an AST
			const sourceFile = ts.createSourceFile(
				id,
				code,
				ts.ScriptTarget.Latest,
				true,
				ts.ScriptKind.TSX,
			)

			// Create a printer for printing the AST back into code
			const printer = ts.createPrinter()

			// Visit only relevant nodes: `ref={x}` expressions in JSX attributes
			function visit(node: ts.Node): ts.Node {
				if (
					ts.isJsxAttribute(node) &&
					node.name.text === 'ref' &&
					node.initializer &&
					ts.isJsxExpression(node.initializer) &&
					node.initializer.expression &&
					ts.isIdentifier(node.initializer.expression)
				) {
					// Transform `ref={x}` into `ref={r => x = r}`
					const varName = node.initializer.expression
					const arrowFunc = ts.factory.createArrowFunction(
						undefined, // Modifiers
						undefined, // Type Parameters
						[ts.factory.createParameterDeclaration(
							undefined,
							undefined,
							'r',
						)], // Parameters
						undefined, // Return type
						ts.factory.createToken(ts.SyntaxKind.EqualsGreaterThanToken),
						ts.factory.createBinaryExpression(
							varName,
							ts.factory.createToken(ts.SyntaxKind.EqualsToken),
							ts.factory.createIdentifier('r'),
						),
					)

					return ts.factory.updateJsxAttribute(
						node,
						node.name,
						ts.factory.createJsxExpression(undefined, arrowFunc),
					)
				}
				// Continue traversing the children of the node
				return ts.visitEachChild(node, visit, undefined)
			}

			// Apply the transformation only to the relevant nodes
			const transformed = ts.visitNode(sourceFile, visit) as ts.SourceFile

			// Print the transformed AST back to code
			const transformedCode = printer.printFile(transformed)

			return {
				code: transformedCode,
				map: null, // Vite handles sourcemaps
			}
		},
	}
}
